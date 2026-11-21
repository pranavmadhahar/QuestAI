/** Handles file retrieval, uploads, copying, deletion, and search within user domains. */

import type { Request, Response } from "express";
import { sendToUser } from "../../../websocket.js";
import {
    getDomainFiles,
    uploadFile,
    copyFileToDomain,
    deleteStudyQuestFile,
    listDomainContents,
    searchFile
} from "./fileService.js";

import { publishRagJob } from "../../../messaging/rag-publisher.js";

// Get files inside a StudyQuest domain.
export async function getDomainFilesController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.query.domainId);

        if (!Number.isInteger(domainId) || domainId <= 0) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }

        const files = await getDomainFiles(userId, domainId);

        return res.status(200).json({ files });
    } catch (error) {
        console.error("Get domain files error:", error);

        return res.status(500).json({
            message: "Failed to get domain files"
        });
    }
}

// Upload a file to a domain or subdomain.
export async function uploadFileController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.body.domainId);

        if (!Number.isInteger(domainId) || domainId <= 0) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "File is required"
            });
        }

        let subdomainId: number | null = null;

        if (
            req.body.subdomainId !== undefined &&
            req.body.subdomainId !== null &&
            req.body.subdomainId !== ""
        ) {
            subdomainId = Number(req.body.subdomainId);

            if (!Number.isInteger(subdomainId) || subdomainId <= 0) {
                return res.status(400).json({
                    message: "Invalid subdomain ID"
                });
            }
        }

        const file = await uploadFile(
            userId,
            domainId,
            {
                originalname: req.file.originalname,
                buffer: req.file.buffer
            },
            subdomainId
        );

        if (!file) {
            return res.status(404).json({
                message: "Domain or subdomain not found"
            });
        }

        // Publish only after the file and its database metadata exist.
        await publishRagJob(file.id, file.storage_path, file.name, userId);

        sendToUser(userId, {
            type: "file_uploaded",
            data: {
                file_id: file.id,
                file_name: req.file.originalname,
                domain_id: domainId,
                subdomain_id: subdomainId,
            },
        });

        return res.status(201).json({
            message: "File uploaded successfully",
            file
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "Unsupported file type"
        ) {
            return res.status(400).json({
                message: error.message
            });
        }

        console.error("Upload file error:", error);

        return res.status(500).json({
            message: "Failed to upload file"
        });
    }
}

// Copy an existing file into a domain or subdomain.
export async function copyFileController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;

        const {
            domainId,
            sourcePath,
            fileName,
            subdomainId: rawSubdomainId
        } = req.body;

        const parsedDomainId = Number(domainId);

        if (
            !Number.isInteger(parsedDomainId) ||
            parsedDomainId <= 0
        ) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }

        if (
            typeof sourcePath !== "string" ||
            !sourcePath.trim()
        ) {
            return res.status(400).json({
                message: "Source path is required"
            });
        }

        if (
            fileName !== undefined &&
            (
                typeof fileName !== "string" ||
                !fileName.trim()
            )
        ) {
            return res.status(400).json({
                message: "Invalid file name"
            });
        }

        let subdomainId: number | null = null;

        if (
            rawSubdomainId !== undefined &&
            rawSubdomainId !== null &&
            rawSubdomainId !== ""
        ) {
            subdomainId = Number(rawSubdomainId);

            if (!Number.isInteger(subdomainId) || subdomainId <= 0) {
                return res.status(400).json({
                    message: "Invalid subdomain ID"
                });
            }
        }

        const file = await copyFileToDomain(
            userId,
            parsedDomainId,
            sourcePath,
            fileName,
            subdomainId
        );

        if (!file) {
            return res.status(404).json({
                message: "Domain or subdomain not found"
            });
        }

        // Publish copied files to the RAG pipeline as well.
        await publishRagJob(file.id, file.storage_path, file.name, userId);

        return res.status(201).json({
            message: "File copied successfully",
            file
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "Unsupported file type"
        ) {
            return res.status(400).json({
                message: error.message
            });
        }

        console.error("Copy file error:", error);

        return res.status(500).json({
            message: "Failed to copy file"
        });
    }
}

// Delete a StudyQuest file.
export async function deleteFileController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const fileId = Number(req.params.fileId);

        if (!Number.isInteger(fileId) || fileId <= 0) {
            return res.status(400).json({
                message: "Invalid file ID"
            });
        }

        const file = await deleteStudyQuestFile(userId, fileId);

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

// List a domain's files and nested subdomains.
export async function listDomainContentsController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.query.domainId);

        if (!Number.isInteger(domainId) || domainId <= 0) {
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

        return res.status(200).json({ contents });
    } catch (error) {
        console.error("List domain contents error:", error);

        return res.status(500).json({
            message: "Failed to list domain contents"
        });
    }
}

// Search a user's file by name.
export async function searchFileController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const fileName = String(req.query.name ?? "").trim();

        if (!fileName) {
            return res.status(400).json({
                message: "File name is required"
            });
        }

        const file = await searchFile(userId, fileName);

        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        return res.status(200).json({ file });
    } catch (error) {
        console.error("Search file error:", error);

        return res.status(500).json({
            message: "Failed to search file"
        });
    }
}
