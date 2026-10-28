import { Router } from "express";

import userAuth, { userOrServiceAuth } from "../../../auth/middleware/userAuth.js";

import {
    createNoteController,
    getNotesController,
    getNoteController,
    updateNoteController,
    deleteNoteController
} from "./noteController.js";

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

export default router;