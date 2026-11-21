/** Handles personal note management and generated PDF downloads. */

import type { Request, Response } from "express";

import {
    createNote,
    getNotes,
    getNote,
    updateNote,
    deleteNote
} from "./noteService.js";

import {
    createNoteDownload,
    getNoteDownload
} from "./noteDownloadService.js";


// Create note
export async function createNoteController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;

        const { title, content } = req.body;

        if (!title) {
            return res.status(400).json({
                message: "Note title is required"
            });
        }

        if (!content) {
            return res.status(400).json({
                message: "Note content is required"
            });
        }

        const note = await createNote(
            userId,
            title,
            content
        );

        return res.status(201).json({
            message: "Note created successfully",
            note
        });
    } catch (error) {
        console.error("Create note error:", error);

        return res.status(500).json({
            message: "Failed to create note"
        });
    }
}


// Get all notes
export async function getNotesController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;

        const notes = await getNotes(userId);

        return res.status(200).json({
            notes
        });
    } catch (error) {
        console.error("Get notes error:", error);

        return res.status(500).json({
            message: "Failed to get notes"
        });
    }
}


// Get one note
export async function getNoteController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const noteId = Number(req.params.noteId);

        if (Number.isNaN(noteId)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const note = await getNote(
            userId,
            noteId
        );

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        return res.status(200).json({
            note
        });
    } catch (error) {
        console.error("Get note error:", error);

        return res.status(500).json({
            message: "Failed to get note"
        });
    }
}


// Update note
export async function updateNoteController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const noteId = Number(req.params.noteId);

        const { title, content } = req.body;

        if (Number.isNaN(noteId)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        if (!title) {
            return res.status(400).json({
                message: "Note title is required"
            });
        }

        if (!content) {
            return res.status(400).json({
                message: "Note content is required"
            });
        }

        const note = await updateNote(
            userId,
            noteId,
            title,
            content
        );

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        return res.status(200).json({
            message: "Note updated successfully",
            note
        });
    } catch (error) {
        console.error("Update note error:", error);

        return res.status(500).json({
            message: "Failed to update note"
        });
    }
}


// Delete note
export async function deleteNoteController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const noteId = Number(req.params.noteId);

        if (Number.isNaN(noteId)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const note = await deleteNote(
            userId,
            noteId
        );

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        return res.status(200).json({
            message: "Note deleted successfully"
        });
    } catch (error) {
        console.error("Delete note error:", error);

        return res.status(500).json({
            message: "Failed to delete note"
        });
    }
}


// Accept a generated PDF from the trusted internal MCP service and prepare it for download.
export async function createNoteDownloadController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;

        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            return res.status(400).json({
                message: "A PDF file is required"
            });
        }

        const filename = String(
            req.headers["x-file-name"] ?? "studyquest-note.pdf"
        );

        const result = await createNoteDownload(
            userId,
            filename,
            req.body
        );

        return res.status(201).json(result);
    } catch (error) {
        console.error("Create note download error:", error);

        return res.status(500).json({
            message: "Failed to prepare note download"
        });
    }
}


// Deliver a prepared PDF download after verifying ownership and expiration.
export async function downloadNotePdfController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const downloadId = req.params.downloadId;

        if (typeof downloadId !== "string") {
            return res.status(400).json({
                error: "Invalid download ID",
            });
        }

        const download = getNoteDownload(downloadId, userId);

        if (!download) {
            return res.status(404).json({
                message: "Download not found or expired"
            });
        }

        return res.download(download.filePath, download.filename);
    } catch (error) {
        console.error("Download note PDF error:", error);

        return res.status(500).json({
            message: "Failed to download note"
        });
    }
}