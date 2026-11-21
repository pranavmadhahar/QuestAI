import express, { Router } from "express";

import { userOrServiceAuth, userOrGuestAuth, internalServiceAuth } from "../../../auth/middleware/userAuth.js";

import {
    createNoteController,
    getNotesController,
    getNoteController,
    updateNoteController,
    deleteNoteController,
    createNoteDownloadController,
    downloadNotePdfController
} from "./noteController.js";


// Defines personal note management and temporary PDF download endpoints.
const router = Router();


// Create note
router.post(
    "/",
    userOrServiceAuth,
    createNoteController
);


// Get all notes
router.get(
    "/",
    userOrServiceAuth,
    getNotesController
);


// Get one note
router.get(
    "/:noteId",
    userOrServiceAuth,
    getNoteController
);


// Update note
router.patch(
    "/:noteId",
    userOrServiceAuth,
    updateNoteController
);


// Delete note
router.delete(
    "/:noteId",
    userOrServiceAuth,
    deleteNoteController
);


// MCP uploads a generated PDF for temporary storage.
router.post(
    "/downloads",
    internalServiceAuth,
    express.raw({
        type: "application/pdf",
        limit: "10mb"
    }),
    createNoteDownloadController
);

// Authenticated browser downloads its PDF.
router.get(
    "/downloads/:downloadId",
    userOrGuestAuth,
    downloadNotePdfController
);


export default router;