
import mime from "mime-types";
import path from "path";
import pool from "../../../config/database.js";
import {
    saveFile,
    copyFile,
    deleteFile
} from "../../../fileStorage.js";


// Validate the file extension and determine its MIME type.
function getFileType(fileName: string): string {
    const extension = path.extname(fileName).toLowerCase();

    const allowedExtensions = [".pdf", ".docx", ".txt", ".md"];

    if (!allowedExtensions.includes(extension)) {
        throw new Error("Unsupported file type");
    }

    return mime.lookup(extension) || "application/octet-stream";
}


export type FileRow = {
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

export type SubdomainNode = {
    id: number;
    user_id: number;
    domain_id: number;
    parent_id: number | null;
    name: string;
    created_at: Date;
    updated_at: Date;
    files: FileRow[];
    subdomains: SubdomainNode[];
};

// Get all files inside a domain, including files assigned to subdomains.
export async function getDomainFiles(
    userId: number,
    domainId: number
) {
    const result = await pool.query(
        `
        SELECT
            id,
            user_id,
            domain_id,
            subdomain_id,
            name,
            file_type,
            storage_path,
            created_at,
            updated_at
        FROM studyquest.files
        WHERE user_id = $1
          AND domain_id = $2
        ORDER BY name ASC
        `,
        [userId, domainId]
    );

    return result.rows;
}

// Validate domain ownership and optional subdomain placement.
async function getDomainAndValidateSubdomain(
    userId: number,
    domainId: number,
    subdomainId: number | null
) {
    const domainResult = await pool.query(
        `
        SELECT id, name
        FROM studyquest.domains
        WHERE id = $1
          AND user_id = $2
        `,
        [domainId, userId]
    );

    if (domainResult.rows.length === 0) {
        return null;
    }

    if (subdomainId !== null) {
        const subdomainResult = await pool.query(
            `
            SELECT id
            FROM studyquest.subdomains
            WHERE id = $1
              AND user_id = $2
              AND domain_id = $3
            `,
            [subdomainId, userId, domainId]
        );

        if (subdomainResult.rows.length === 0) {
            return null;
        }
    }

    return domainResult.rows[0] as {
        id: number;
        name: string;
    };
}

// Upload a file to a domain or one of its subdomains.
export async function uploadFile(
    userId: number,
    domainId: number,
    file: {
        originalname: string;
        buffer: Buffer;
    },
    subdomainId: number | null = null
) {
    const domain = await getDomainAndValidateSubdomain(
        userId,
        domainId,
        subdomainId
    );

    if (!domain) {
        return null;
    }

    const fileType = getFileType(file.originalname);

    // Physical files remain stored directly inside the domain directory.
    const savedFile = await saveFile(
        userId,
        domain.name,
        file.originalname,
        file.buffer
    );

    try {
        const result = await pool.query(
            `
            INSERT INTO studyquest.files (
                user_id,
                domain_id,
                subdomain_id,
                name,
                file_type,
                storage_path
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING
                id,
                user_id,
                domain_id,
                subdomain_id,
                name,
                file_type,
                storage_path,
                created_at,
                updated_at
            `,
            [
                userId,
                domainId,
                subdomainId,
                file.originalname,
                fileType,
                savedFile.relativePath
            ]
        );

        return result.rows[0];
    } catch (error) {
        // Avoid leaving an uploaded file behind if metadata insertion fails.
        await deleteFile(
            userId,
            domain.name,
            file.originalname
        ).catch((cleanupError) => {
            console.error(
                "Failed to clean up uploaded file:",
                cleanupError
            );
        });

        throw error;
    }
}

// Copy a file into a domain or one of its subdomains.
export async function copyFileToDomain(
    userId: number,
    domainId: number,
    sourcePath: string,
    fileName?: string,
    subdomainId: number | null = null
) {
    const domain = await getDomainAndValidateSubdomain(
        userId,
        domainId,
        subdomainId
    );

    if (!domain) {
        return null;
    }

    const finalFileName = fileName ?? path.basename(sourcePath);
    const fileType = getFileType(finalFileName);

    const copiedFile = await copyFile(
        userId,
        sourcePath,
        domain.name,
        finalFileName
    );

    try {
        const result = await pool.query(
            `
            INSERT INTO studyquest.files (
                user_id,
                domain_id,
                subdomain_id,
                name,
                file_type,
                storage_path
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING
                id,
                user_id,
                domain_id,
                subdomain_id,
                name,
                file_type,
                storage_path,
                created_at,
                updated_at
            `,
            [
                userId,
                domainId,
                subdomainId,
                finalFileName,
                fileType,
                copiedFile.relativePath
            ]
        );

        return result.rows[0];
    } catch (error) {
        await deleteFile(
            userId,
            domain.name,
            finalFileName
        ).catch((cleanupError) => {
            console.error(
                "Failed to clean up copied file:",
                cleanupError
            );
        });

        throw error;
    }
}

// Delete a StudyQuest file.
export async function deleteStudyQuestFile(
    userId: number,
    fileId: number
) {
    const fileResult = await pool.query(
        `
        SELECT
            id,
            name,
            domain_id,
            subdomain_id,
            storage_path
        FROM studyquest.files
        WHERE id = $1
          AND user_id = $2
        `,
        [fileId, userId]
    );

    if (fileResult.rows.length === 0) {
        return null;
    }

    const file = fileResult.rows[0];

    const domainResult = await pool.query(
        `
        SELECT name
        FROM studyquest.domains
        WHERE id = $1
          AND user_id = $2
        `,
        [file.domain_id, userId]
    );

    if (domainResult.rows.length === 0) {
        return null;
    }

    const domainName = domainResult.rows[0].name;

    // Remove the metadata first so a filesystem failure does not
    // leave a record pointing to a file that no longer exists.
    await pool.query(
        `
        DELETE FROM studyquest.files
        WHERE id = $1
          AND user_id = $2
        `,
        [fileId, userId]
    );

    try {
        await deleteFile(
            userId,
            domainName,
            file.name
        );
    } catch (error) {
        // The file is already absent, so deletion is effectively complete.
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return file;
        }

        console.error(
            "File metadata was deleted, but physical file cleanup failed:",
            error
        );

        throw error;
    }

    return file;
}

// List a domain's direct files and nested subdomains from PostgreSQL.
export async function listDomainContents(
    userId: number,
    domainId: number
) {
    const domainResult = await pool.query(
        `
        SELECT id, user_id, name, created_at, updated_at
        FROM studyquest.domains
        WHERE id = $1
          AND user_id = $2
        `,
        [domainId, userId]
    );

    if (domainResult.rows.length === 0) {
        return null;
    }

    const [subdomainsResult, filesResult] = await Promise.all([
        pool.query(
            `
            SELECT
                id, user_id, domain_id, parent_id,
                name, created_at, updated_at
            FROM studyquest.subdomains
            WHERE user_id = $1
              AND domain_id = $2
            ORDER BY name ASC
            `,
            [userId, domainId]
        ),
        pool.query(
            `
            SELECT
                id, user_id, domain_id, subdomain_id,
                name, file_type, storage_path,
                created_at, updated_at
            FROM studyquest.files
            WHERE user_id = $1
              AND domain_id = $2
            ORDER BY name ASC
            `,
            [userId, domainId]
        )
    ]);

    const domain = domainResult.rows[0];
    const subdomains = subdomainsResult.rows;
    const files = filesResult.rows;



    const nodes = new Map<number, SubdomainNode>();

    for (const subdomain of subdomains) {
        nodes.set(subdomain.id, {
            ...subdomain,
            files: [],
            subdomains: []
        });
    }

    const rootSubdomains: SubdomainNode[] = [];

    for (const subdomain of subdomains) {
        const node = nodes.get(subdomain.id)!;

        if (subdomain.parent_id === null) {
            rootSubdomains.push(node);
            continue;
        }

        const parent = nodes.get(subdomain.parent_id);

        if (parent && parent.domain_id === domainId) {
            parent.subdomains.push(node);
        }
    }

    const directFiles = [];

    for (const file of files) {
        if (file.subdomain_id === null) {
            directFiles.push(file);
            continue;
        }

        const node = nodes.get(file.subdomain_id);

        if (node && node.domain_id === domainId) {
            node.files.push(file);
        }
    }

    return {
        domain,
        files: directFiles,
        subdomains: rootSubdomains
    };
}

// Search for a user's file by name.
export async function searchFile(
    userId: number,
    fileName: string
) {
    const result = await pool.query(
        `
        SELECT
            id,
            user_id,
            domain_id,
            subdomain_id,
            name,
            file_type,
            storage_path,
            created_at,
            updated_at
        FROM studyquest.files
        WHERE user_id = $1
          AND name = $2
        ORDER BY created_at DESC
        LIMIT 1
        `,
        [userId, fileName]
    );

    return result.rows[0] ?? null;
}
