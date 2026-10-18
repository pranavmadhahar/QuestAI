import { Router } from "express";

import userAuth from "../../../auth/middleware/userAuth.js";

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
    userAuth,
    createNoteController
);


// Get all notes
router.get(
    "/",
    userAuth,
    getNotesController
);


// Get one note
router.get(
    "/:noteId",
    userAuth,
    getNoteController
);


// Update note
router.patch(
    "/:noteId",
    userAuth,
    updateNoteController
);


// Delete note
router.delete(
    "/:noteId",
    userAuth,
    deleteNoteController
);

export default router;