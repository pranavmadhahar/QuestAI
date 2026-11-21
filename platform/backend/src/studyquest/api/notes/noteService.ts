/** Provides database operations for creating, retrieving, updating, and deleting personal notes. */

import pool from "../../../config/database.js";


// Create a note
export async function createNote(
    userId: number,
    title: string,
    content: string
) {
    const result = await pool.query(
        `
        INSERT INTO studyquest.notes (
            user_id,
            title,
            content
        )
        VALUES ($1, $2, $3)
        RETURNING
            id,
            user_id,
            title,
            content,
            created_at,
            updated_at
        `,
        [userId, title, content]
    );

    return result.rows[0];
}


// Get all notes for a user
export async function getNotes(
    userId: number
) {
    const result = await pool.query(
        `
        SELECT
            id,
            user_id,
            title,
            content,
            created_at,
            updated_at
        FROM studyquest.notes
        WHERE user_id = $1
        ORDER BY updated_at DESC
        `,
        [userId]
    );

    return result.rows;
}


// Get one note
export async function getNote(
    userId: number,
    noteId: number
) {
    const result = await pool.query(
        `
        SELECT
            id,
            user_id,
            title,
            content,
            created_at,
            updated_at
        FROM studyquest.notes
        WHERE id = $1
          AND user_id = $2
        `,
        [noteId, userId]
    );

    if (result.rows.length === 0) {
        return null;
    }

    return result.rows[0];
}


// Update a note
export async function updateNote(
    userId: number,
    noteId: number,
    title: string,
    content: string
) {
    const result = await pool.query(
        `
        UPDATE studyquest.notes
        SET
            title = $1,
            content = $2,
            updated_at = NOW()
        WHERE id = $3
          AND user_id = $4
        RETURNING
            id,
            user_id,
            title,
            content,
            created_at,
            updated_at
        `,
        [title, content, noteId, userId]
    );

    if (result.rows.length === 0) {
        return null;
    }

    return result.rows[0];
}


// Delete a note
export async function deleteNote(
    userId: number,
    noteId: number
) {
    const result = await pool.query(
        `
        DELETE FROM studyquest.notes
        WHERE id = $1
          AND user_id = $2
        RETURNING id, title
        `,
        [noteId, userId]
    );

    if (result.rows.length === 0) {
        return null;
    }

    return result.rows[0];
}