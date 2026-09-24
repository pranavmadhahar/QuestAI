import "dotenv/config";

import express from "express";
import pool from "./config/database.js";

const app = express();

const PORT = process.env.PORT || 4000;

app.get("/", (req, res) => {
    res.send("QuestAI backend is running");
});

app.get("/db-test", async (req, res) => {
    const result = await pool.query("SELECT NOW()");

    res.json({
        message: "Database connected",
        time: result.rows[0].now,
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});