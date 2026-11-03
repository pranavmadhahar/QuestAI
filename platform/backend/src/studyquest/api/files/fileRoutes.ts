import { Router } from "express";
import multer from "multer";

import {
    userOrGuestAuth,
    userOrServiceAuth
} from "../../../auth/middleware/userAuth.js";

import {
    getDomainFilesController,
    uploadFileController,
    copyFileController,
    deleteFileController,
    listDomainContentsController,
    searchFileController
} from "./fileController.js";

const router = Router();

const upload = multer({
    storage: multer.memoryStorage()
});

// Get files inside a domain.
router.get(
    "/",
    userOrGuestAuth,
    getDomainFilesController
);

// Get a domain's files and nested subdomains.
router.get(
    "/contents",
    userOrGuestAuth,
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
    userOrServiceAuth,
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