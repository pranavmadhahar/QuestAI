import mime from "mime-types";
import path from 'path';
import pool from "../../../config/database.js";
import { saveFile, copyFile, deleteFile, listFiles } from "../../../fileStorage.js";


// Get all files inside a domain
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


// Upload a file to a StudyQuest domain
export async function uploadFile(
    userId: number,
    domainId: number,
    file: {
        originalname: string;
        mimetype: string;
        buffer: Buffer;
    }
) {

    // Find the domain and verify ownership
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


    const domainName = domainResult.rows[0].name;


    // Save the physical file
    const savedFile = await saveFile(
        userId,
        domainName,
        file.originalname,
        file.buffer
    );


    // Save file metadata
    const result = await pool.query(
        `
        INSERT INTO studyquest.files (
            user_id,
            domain_id,
            name,
            file_type,
            storage_path
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
            id,
            user_id,
            domain_id,
            name,
            file_type,
            storage_path,
            created_at,
            updated_at
        `,
        [
            userId,
            domainId,
            file.originalname,
            file.mimetype,
            savedFile.relativePath
        ]
    );


    return result.rows[0];
}



// Upload/Copy an existing file into a StudyQuest domain
export async function copyFileToDomain(
    userId: number,
    domainId: number,
    sourcePath: string,
    fileName?: string
) {

    // Verify domain ownership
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


    const domainName = domainResult.rows[0].name;


    // Use custom filename if provided,
    // otherwise use the original filename
    const finalFileName = fileName ?? path.basename(sourcePath);


    // Determine the MIME type
    const fileType = mime.lookup(finalFileName) || "application/octet-stream";

    // Copy the physical file
    const copiedFile = await copyFile(
        userId,
        sourcePath,
        domainName,
        fileName
    );


    // Save file metadata
    const result = await pool.query(
        `
        INSERT INTO studyquest.files (
            user_id,
            domain_id,
            name,
            file_type,
            storage_path
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
            id,
            user_id,
            domain_id,
            name,
            file_type,
            storage_path,
            created_at,
            updated_at
        `,
        [
            userId,
            domainId,
            finalFileName,
            fileType,
            copiedFile.relativePath
        ]
    );


    return result.rows[0];
}


// Delete a StudyQuest file
export async function deleteStudyQuestFile(
    userId: number,
    fileId: number
) {

    // Find the file and verify ownership
    const fileResult = await pool.query(
        `
        SELECT
            id,
            name,
            domain_id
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


    // Get the domain name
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


    // Delete the physical file
    await deleteFile(
        userId,
        domainName,
        file.name
    );


    // Delete file metadata
    await pool.query(
        `
        DELETE FROM studyquest.files
        WHERE id = $1
          AND user_id = $2
        `,
        [fileId, userId]
    );


    return file;
}


// list domains, subdomains and files
export async function listDomainContents(
    userId: number,
    domainId: number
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

    const domainName = domainResult.rows[0].name;

    const contents = await listFiles(
        userId,
        domainName
    );

    return {
        domainId,
        domainName,
        ...contents
    };
}

// search file by name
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