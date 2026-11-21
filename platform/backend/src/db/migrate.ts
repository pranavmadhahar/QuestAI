
import fs from "node:fs/promises";
import path from "node:path";

import pool from "../config/database.js";

// Resolve the directory containing the ordered SQL migration files.
const migrationsDir = path.resolve(
    process.cwd(),
    "../database/migrations"
);

// Apply pending database migrations and record successfully applied files.
async function migrate() {
    const client = await pool.connect();

    try {

        await client.query(`
            CREATE TABLE IF NOT EXISTS public.schema_migrations (
                filename TEXT PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);

        // Load SQL migration files in sorted order to preserve migration sequence.
        const files = (await fs.readdir(migrationsDir))
            .filter((file) => file.endsWith(".sql"))
            .sort();

        for (const file of files) {
            const result = await client.query(
                "SELECT 1 FROM public.schema_migrations WHERE filename = $1",
                [file]
            );

            if (result.rowCount && result.rowCount > 0) {
                console.log(`Skipping ${file}`);
                continue;
            }

            console.log(`Running ${file}`);

            const sql = await fs.readFile(
                path.join(migrationsDir, file),
                "utf-8"
            );
            // Apply each migration and record it atomically so failed migrations can be retried.
            await client.query("BEGIN");

            try {
                await client.query(sql);

                await client.query(
                    "INSERT INTO public.schema_migrations (filename) VALUES ($1)",
                    [file]
                );

                await client.query("COMMIT");

                console.log(`Applied ${file}`);
            } catch (error) {
                await client.query("ROLLBACK");
                throw error;
            }
        }

        console.log("Migrations complete");
    } finally {
        client.release();
    }
}
// Run migrations, exit on failure, and close the database connection pool.
migrate()
    .catch((error) => {
        console.error("Migration failed:", error);
        process.exit(1);
    })
    .finally(() => pool.end());