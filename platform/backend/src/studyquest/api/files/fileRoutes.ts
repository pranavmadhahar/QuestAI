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


// Get files inside a domain
router.get(
    "/",
    userAuth,
    getDomainFilesController
);

// list domains,subdomains & files
router.get(
    "/contents",
    userAuth,
    listDomainContentsController
);

// middleware required for upload file
const upload = multer({
    storage: multer.memoryStorage()
});

// upload file to a domain
router.post(
    "/",
    userAuth,
    upload.single("file"),
    uploadFileController
);

// copy an existing file to a domain
router.post(
    "/copy",
    userAuth,
    copyFileController
);

// delete a file from a domain
router.delete(
    "/:fileId",
    userAuth,
    deleteFileController
);

// search files
router.get(
    "/search",
    userAuth,
    searchFileController
);




export default router;