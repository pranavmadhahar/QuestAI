
import { Router } from "express";
import multer from "multer";

import userAuth from "../../../auth/middleware/userAuth.js";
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
    userAuth,
    getDomainFilesController
);

// Get a domain's files and nested subdomains.
router.get(
    "/contents",
    userAuth,
    listDomainContentsController
);

// Upload a file to a domain or subdomain.
// Multipart fields: domainId, optional subdomainId, and file.
router.post(
    "/",
    userAuth,
    upload.single("file"),
    uploadFileController
);

// Copy a file into a domain or subdomain.
// Body: domainId, sourcePath, optional fileName and subdomainId.
router.post(
    "/copy",
    userAuth,
    copyFileController
);

// Delete a file.
router.delete(
    "/:fileId",
    userAuth,
    deleteFileController
);

// Search files by name.
router.get(
    "/search",
    userAuth,
    searchFileController
);

export default router;
