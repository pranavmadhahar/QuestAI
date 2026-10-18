import type { Request, Response } from "express";
import { 
    getDomainFiles, 
    uploadFile, 
    copyFileToDomain, 
    deleteStudyQuestFile, 
    listDomainContents,
    searchFile } from "./fileService.js";

import { publishRagJob } from "../../../messaging/rag-publisher.js";

// Get files inside a StudyQuest domain
export async function getDomainFilesController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;
        const domainId = Number(req.query.domainId);


        if (Number.isNaN(domainId)) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }


        const files = await getDomainFiles(
            userId,
            domainId
        );


        return res.status(200).json({
            files
        });

    } catch (error) {

        console.error("Get domain files error:", error);

        return res.status(500).json({
            message: "Failed to get domain files"
        });
    }
}


// Upload a file to a StudyQuest domain
export async function uploadFileController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;
        const domainId = Number(req.body.domainId);


        if (Number.isNaN(domainId)) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }


        if (!req.file) {
            return res.status(400).json({
                message: "File is required"
            });
        }


        const file = await uploadFile(
            userId,
            domainId,
            {
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                buffer: req.file.buffer
            }
        );

        if (!file) {
            return res.status(404).json({
                message: "Domain not found"
            });
        }

        // Send file to RAG pipeline
        await publishRagJob(
            file.id,
            file.storage_path
        );

        return res.status(201).json({
            message: "File uploaded successfully",
            file
        });

    } catch (error) {

        console.error("Upload file error:", error);

        return res.status(500).json({
            message: "Failed to upload file"
        });
    }
}


// Copy an existing file into a StudyQuest domain
export async function copyFileController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;

        const {
            domainId,
            sourcePath,
            fileName
        } = req.body;


        const parsedDomainId = Number(domainId);


        if (Number.isNaN(parsedDomainId)) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }


        if (!sourcePath) {
            return res.status(400).json({
                message: "Source path is required"
            });
        }


        const file = await copyFileToDomain(
            userId,
            parsedDomainId,
            sourcePath,
            fileName
        );


        if (!file) {
            return res.status(404).json({
                message: "Domain not found"
            });
        }


        return res.status(201).json({
            message: "File copied successfully",
            file
        });

    } catch (error) {

        console.error("Copy file error:", error);

        return res.status(500).json({
            message: "Failed to copy file"
        });
    }
}


// Delete a StudyQuest file
export async function deleteFileController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;
        const fileId = Number(req.params.fileId);


        if (Number.isNaN(fileId)) {
            return res.status(400).json({
                message: "Invalid file ID"
            });
        }


        const file = await deleteStudyQuestFile(
            userId,
            fileId
        );


        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }


        return res.status(200).json({
            message: "File deleted successfully"
        });

    } catch (error) {

        console.error("Delete file error:", error);

        return res.status(500).json({
            message: "Failed to delete file"
        });
    }
}


// list domains,subdomains & files
export async function listDomainContentsController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.query.domainId);

        if (Number.isNaN(domainId)) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }

        const contents = await listDomainContents(
            userId,
            domainId
        );

        if (!contents) {
            return res.status(404).json({
                message: "Domain not found"
            });
        }

        return res.status(200).json({
            contents
        });
    } catch (error) {
        console.error("List domain contents error:", error);

        return res.status(500).json({
            message: "Failed to list domain contents"
        });
    }
}

// search file by name
export async function searchFileController(
    req: Request,
    res: Response
) {
    try {

        const userId = req.user!.id;
        const fileName = String(req.query.name || "");

        if (!fileName) {
            return res.status(400).json({
                message: "File name is required"
            });
        }

        const file = await searchFile(
            userId,
            fileName
        );

        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        return res.status(200).json(file);

    } catch (error) {

        console.error("Search file error:", error);

        return res.status(500).json({
            message: "Failed to search file"
        });
    }
}