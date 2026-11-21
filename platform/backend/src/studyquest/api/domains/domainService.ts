import pool from "../../../config/database.js";
import {
    createDomainStorage,
    renameDomainStorage,
    createDomainStorageBackup,
    restoreDomainStorageBackup,
    removeDomainStorageBackup,
    listDomainStorageBackups,
    type DomainStorageBackup
} from "../../../fileStorage.js";

type DomainRow = {
    id: number;
    user_id: number;
    name: string;
    created_at: Date;
    updated_at: Date;
};

type SubdomainRow = {
    id: number;
    user_id: number;
    domain_id: number;
    parent_id: number | null;
    name: string;
    created_at: Date;
    updated_at: Date;
};

type FileRow = {
    id: number;
    user_id: number;
    domain_id: number;
    subdomain_id: number | null;
    name: string;
    file_type: string;
    storage_path: string;
    created_at: Date;
    updated_at: Date;
};

type SubdomainNode = SubdomainRow & {
    files: FileRow[];
    subdomains: SubdomainNode[];
};

type DomainTreeNode = DomainRow & {
    files: FileRow[];
    subdomains: SubdomainNode[];
};

// Track domain deletions currently running in this process.
const activeDomainDeletions = new Set<string>();

// Generate a unique key for identifying a user's domain deletion operation.
function getDomainDeletionKey(userId: number, domainId: number): string {
    return `${userId}:${domainId}`;
}


// Create a domain
export async function createDomain(
    userId: number,
    domainName: string
) {
    const result = await pool.query(
        `
        INSERT INTO studyquest.domains (user_id, name)
        VALUES ($1, $2)
        RETURNING id, user_id, name, created_at, updated_at
        `,
        [userId, domainName]
    );

    const domain = result.rows[0] as DomainRow;

    try {
        await createDomainStorage(userId, domainName);
    } catch (storageError) {
        try {
            await pool.query(
                `
                DELETE FROM studyquest.domains
                WHERE id = $1 AND user_id = $2
                `,
                [domain.id, userId]
            );
        } catch (cleanupError) {
            console.error(
                "Failed to roll back domain creation after storage failure:",
                cleanupError
            );
        }

        throw storageError;
    }

    return domain;
}

// Get a user's domains
export async function getDomains(userId: number) {
    const result = await pool.query(
        `
        SELECT id, user_id, name, created_at, updated_at
        FROM studyquest.domains
        WHERE user_id = $1
        ORDER BY name ASC
        `,
        [userId]
    );

    return result.rows as DomainRow[];
}

// Get all domains, subdomains, and files as a nested tree
export async function getDomainTree(userId: number) {
    const [domainsResult, subdomainsResult, filesResult] =
        await Promise.all([
            pool.query(
                `
                SELECT id, user_id, name, created_at, updated_at
                FROM studyquest.domains
                WHERE user_id = $1
                ORDER BY name ASC
                `,
                [userId]
            ),
            pool.query(
                `
                SELECT
                    id, user_id, domain_id, parent_id,
                    name, created_at, updated_at
                FROM studyquest.subdomains
                WHERE user_id = $1
                ORDER BY name ASC
                `,
                [userId]
            ),
            pool.query(
                `
                SELECT
                    id, user_id, domain_id, subdomain_id,
                    name, file_type, storage_path,
                    created_at, updated_at
                FROM studyquest.files
                WHERE user_id = $1
                ORDER BY name ASC
                `,
                [userId]
            )
        ]);

    const domains = domainsResult.rows as DomainRow[];
    const subdomains = subdomainsResult.rows as SubdomainRow[];
    const files = filesResult.rows as FileRow[];

    const subdomainNodes = new Map<number, SubdomainNode>();

    // First create a node for every subdomain.
    for (const subdomain of subdomains) {
        subdomainNodes.set(subdomain.id, {
            ...subdomain,
            files: [],
            subdomains: []
        });
    }

    // Attach each subdomain to its parent, or leave it at domain level.
    const rootSubdomains = new Map<number, SubdomainNode[]>();

    for (const subdomain of subdomains) {
        const node = subdomainNodes.get(subdomain.id)!;

        if (subdomain.parent_id !== null) {
            const parent = subdomainNodes.get(subdomain.parent_id);

            // Ignore inconsistent cross-domain relationships.
            if (
                parent &&
                parent.domain_id === subdomain.domain_id
            ) {
                parent.subdomains.push(node);
            }
        } else {
            const roots = rootSubdomains.get(subdomain.domain_id) ?? [];
            roots.push(node);
            rootSubdomains.set(subdomain.domain_id, roots);
        }
    }

    // Attach files to their subdomain, or directly to their domain.
    const domainFiles = new Map<number, FileRow[]>();

    for (const file of files) {
        if (file.subdomain_id !== null) {
            const subdomain = subdomainNodes.get(file.subdomain_id);

            if (
                subdomain &&
                subdomain.domain_id === file.domain_id
            ) {
                subdomain.files.push(file);
            }
        } else {
            const currentFiles = domainFiles.get(file.domain_id) ?? [];
            currentFiles.push(file);
            domainFiles.set(file.domain_id, currentFiles);
        }
    }

    // Return each domain with its direct files and root subdomains.
    return domains.map((domain): DomainTreeNode => ({
        ...domain,
        files: domainFiles.get(domain.id) ?? [],
        subdomains: rootSubdomains.get(domain.id) ?? []
    }));
}

// Create a root or nested subdomain.
// parentId = null creates a root subdomain.
// parentId = another subdomain ID creates a nested subdomain.

export async function createSubdomain(
    userId: number,
    domainId: number,
    name: string,
    parentId: number | null = null
) {
    const domainResult = await pool.query(
        `
        SELECT id
        FROM studyquest.domains
        WHERE id = $1 AND user_id = $2
        `,
        [domainId, userId]
    );

    if (domainResult.rows.length === 0) {
        return {
            error: "domain_not_found" as const,
            subdomain: null
        };
    }

    if (parentId !== null) {
        const parentResult = await pool.query(
            `
            SELECT id
            FROM studyquest.subdomains
            WHERE id = $1
              AND user_id = $2
              AND domain_id = $3
            `,
            [parentId, userId, domainId]
        );

        if (parentResult.rows.length === 0) {
            return {
                error: "parent_not_found" as const,
                subdomain: null
            };
        }
    }

    const result = await pool.query(
        `
        INSERT INTO studyquest.subdomains (
            user_id,
            domain_id,
            parent_id,
            name
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
            id,
            user_id,
            domain_id,
            parent_id,
            name,
            created_at,
            updated_at
        `,
        [userId, domainId, parentId, name]
    );

    return {
        error: null,
        subdomain: {
            ...result.rows[0],
            files: [],
            subdomains: []
        }
    };
}


// Rename a subdomain belonging to a user.
export async function updateSubdomain(
    userId: number,
    domainId: number,
    subdomainId: number,
    name: string
) {
    const result = await pool.query(
        `
        UPDATE studyquest.subdomains
        SET name = $1, updated_at = NOW()
        WHERE id = $2
          AND domain_id = $3
          AND user_id = $4
        RETURNING
            id,
            user_id,
            domain_id,
            parent_id,
            name,
            created_at,
            updated_at
        `,
        [name, subdomainId, domainId, userId]
    );

    return result.rows[0] ?? null;
}


// Delete an empty subdomain belonging to a user.
export async function deleteSubdomain(
    userId: number,
    domainId: number,
    subdomainId: number
) {
    const existingResult = await pool.query(
        `
        SELECT id
        FROM studyquest.subdomains
        WHERE id = $1
          AND domain_id = $2
          AND user_id = $3
        `,
        [subdomainId, domainId, userId]
    );

    if (existingResult.rows.length === 0) {
        return { error: "subdomain_not_found" as const };
    }

    const [childrenResult, filesResult] = await Promise.all([
        pool.query(
            `
            SELECT 1
            FROM studyquest.subdomains
            WHERE parent_id = $1
              AND domain_id = $2
              AND user_id = $3
            LIMIT 1
            `,
            [subdomainId, domainId, userId]
        ),
        pool.query(
            `
            SELECT 1
            FROM studyquest.files
            WHERE subdomain_id = $1
              AND domain_id = $2
              AND user_id = $3
            LIMIT 1
            `,
            [subdomainId, domainId, userId]
        )
    ]);

    if (
        childrenResult.rows.length > 0 ||
        filesResult.rows.length > 0
    ) {
        return { error: "subdomain_not_empty" as const };
    }

    const result = await pool.query(
        `
        DELETE FROM studyquest.subdomains
        WHERE id = $1
          AND domain_id = $2
          AND user_id = $3
        RETURNING id
        `,
        [subdomainId, domainId, userId]
    );

    return result.rows.length > 0
        ? { error: null as null }
        : { error: "subdomain_not_found" as const };
}



// Update a domain name
export async function updateDomain(
    userId: number,
    domainId: number,
    domainName: string
) {
    const existingResult = await pool.query(
        `
        SELECT id, name
        FROM studyquest.domains
        WHERE id = $1 AND user_id = $2
        `,
        [domainId, userId]
    );

    if (existingResult.rows.length === 0) {
        return null;
    }

    const oldDomainName = existingResult.rows[0].name;

    // Nothing to rename.
    if (oldDomainName === domainName) {
        return existingResult.rows[0];
    }

    await renameDomainStorage(userId, oldDomainName, domainName);

    try {
        const result = await pool.query(
            `
            UPDATE studyquest.domains
            SET name = $1, updated_at = NOW()
            WHERE id = $2 AND user_id = $3
            RETURNING id, user_id, name, created_at, updated_at
            `,
            [domainName, domainId, userId]
        );

        if (result.rows.length === 0) {
            throw new Error("Domain disappeared during rename");
        }

        return result.rows[0] as DomainRow;
    } catch (databaseError) {
        try {
            await renameDomainStorage(
                userId,
                domainName,
                oldDomainName
            );
        } catch (rollbackError) {
            console.error(
                "Failed to restore domain storage after database rename failure:",
                rollbackError
            );
        }

        throw databaseError;
    }
}

// Delete a domain
export async function deleteDomain(
    userId: number,
    domainId: number
) {
    const client = await pool.connect();

    let transactionOpen = false;
    let commitAttempted = false;
    let clientReleased = false;

    let backup: DomainStorageBackup | null = null;
    let domainName: string = "";

    let deletionKey: string | null = null;

    try {
        await client.query("BEGIN");
        transactionOpen = true;

        // Lock the domain row to prevent concurrent modifications.
        const existingResult = await client.query(
            `
            SELECT id, name
            FROM studyquest.domains
            WHERE id = $1 AND user_id = $2
            FOR UPDATE
            `,
            [domainId, userId]
        );

        if (existingResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionOpen = false;
            return null;
        }

        domainName = existingResult.rows[0].name;

        if (typeof domainName !== "string" || !domainName) {
            throw new Error("Invalid domain name in database");
        }

        deletionKey = getDomainDeletionKey(userId, domainId);
        activeDomainDeletions.add(deletionKey);

        // Move the directory into temporary backup storage.
        backup = await createDomainStorageBackup(
            userId,
            domainId,
            domainName
        );

        // Delete the database record and its cascading children.
        const deleteResult = await client.query(
            `
            DELETE FROM studyquest.domains
            WHERE id = $1 AND user_id = $2
            RETURNING id
            `,
            [domainId, userId]
        );

        if (deleteResult.rowCount !== 1) {
            throw new Error("Domain deletion affected an unexpected number of rows");
        }

        // Commit the database deletion.
        commitAttempted = true;
        await client.query("COMMIT");
        transactionOpen = false;

        // The database deletion is confirmed.
        // Backup cleanup failure must not undo the successful deletion.
        try {
            await removeDomainStorageBackup(backup.backupPath);
        } catch (cleanupError) {
            console.error(
                "Domain deleted, but backup cleanup failed:",
                cleanupError
            );
        }

        return {
            id: domainId,
            name: domainName
        };

    } catch (error) {

        // COMMIT may have succeeded even if its response was lost.
        if (commitAttempted) {
            client.release(
                error instanceof Error
                    ? error
                    : new Error(String(error))
            );
            clientReleased = true;

            try {
                // Use a fresh database connection to determine the outcome.
                const result = await pool.query(
                    `
                    SELECT 1
                    FROM studyquest.domains
                    WHERE id = $1 AND user_id = $2
                    `,
                    [domainId, userId]
                );

                if (result.rows.length === 0) {
                    // The deletion committed successfully.
                    try {
                        if (backup) {
                            await removeDomainStorageBackup(backup.backupPath);
                        }
                    } catch (cleanupError) {
                        console.error(
                            "Domain deletion committed, but backup cleanup failed:",
                            cleanupError
                        );
                    }

                    return {
                        id: domainId,
                        name: domainName
                    };
                }

                // The domain still exists, so restore its directory.
                if (backup) {
                    await restoreDomainStorageBackup(backup);
                }

            } catch (recoveryError) {
                // Database state or restoration could not be confirmed.
                // Preserve the backup for startup recovery.
                console.error(
                    "Could not reconcile domain deletion backup:",
                    recoveryError
                );
            }

            throw error;
        }

        // COMMIT was never attempted. Roll back before restoring storage.
        if (transactionOpen) {
            try {
                await client.query("ROLLBACK");
                transactionOpen = false;
            } catch (rollbackError) {
                console.error(
                    "Domain deletion rollback failed; preserving backup:",
                    rollbackError
                );

                client.release(
                    rollbackError instanceof Error
                        ? rollbackError
                        : new Error(String(rollbackError))
                );
                clientReleased = true;

                throw error;
            }
        }

        if (backup) {
            try {
                await restoreDomainStorageBackup(backup);
            } catch (restoreError) {
                // Leave the backup for startup recovery.
                console.error(
                    "Could not restore domain storage after deletion failure:",
                    restoreError
                );
            }
        }

        throw error;

    } finally {
        if (deletionKey) {
            activeDomainDeletions.delete(deletionKey);
        }

        if (!clientReleased) {
            client.release();
        }
    }
}


// Recover domain storage backups left by interrupted deletions.
export async function recoverDomainStorageBackups(): Promise<void> {
    const backups = await listDomainStorageBackups();

    for (const backup of backups) {
        const deletionKey = getDomainDeletionKey(
            backup.userId,
            backup.domainId
        );

        if (activeDomainDeletions.has(deletionKey)) {
            continue;
        }

        const client = await pool.connect();
        let transactionOpen = false;

        try {
            await client.query("BEGIN");
            transactionOpen = true;

            // Lock the domain row to coordinate with concurrent deletions.
            const result = await client.query(
                `
                SELECT 1
                FROM studyquest.domains
                WHERE id = $1 AND user_id = $2
                FOR UPDATE
                `,
                [backup.domainId, backup.userId]
            );

            if (result.rows.length > 0) {
                // Domain still exists: restore its directory.
                await restoreDomainStorageBackup(backup);
            } else {
                // Domain was deleted: remove its backup.
                await removeDomainStorageBackup(backup.backupPath);
            }

            await client.query("COMMIT");
            transactionOpen = false;

        } catch (error) {
            if (transactionOpen) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error(
                        "Backup recovery rollback failed:",
                        rollbackError
                    );
                }
            }

            console.error(
                `Could not recover domain backup ${backup.backupPath}:`,
                error
            );

        } finally {
            client.release();
        }
    }
}