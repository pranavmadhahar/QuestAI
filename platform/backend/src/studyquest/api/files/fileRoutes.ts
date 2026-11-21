import { Router } from "express";
import multer from "multer";

import {
    userOrServiceAuth,
    internalServiceAuth
} from "../../../auth/middleware/userAuth.js";

import {
    getDomainFilesController,
    uploadFileController,
    copyFileController,
    deleteFileController,
    listDomainContentsController,
    searchFileController
} from "./fileController.js";

// Defines file management endpoints and their authentication requirements.
const router = Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024,
    },
});

// Get files inside a domain.
router.get(
    "/",
    userOrServiceAuth,
    getDomainFilesController
);

// Get a domain's files and nested subdomains.
router.get(
    "/contents",
    userOrServiceAuth,
    listDomainContentsController
);

// Upload a file to a domain or subdomain.
router.post(
    "/",
    userOrServiceAuth,
    upload.single("file"),
    uploadFileController
);

// Copy a file into a domain or subdomain.
router.post(
    "/copy",
    internalServiceAuth,
    copyFileController
);

// Delete a file.
router.delete(
    "/:fileId",
    userOrServiceAuth,
    deleteFileController
);

// Search files by name.
router.get(
    "/search",
    userOrServiceAuth,
    searchFileController
);

export default router;