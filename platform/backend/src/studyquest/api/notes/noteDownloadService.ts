import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// Store temporary PDF downloads in the operating system's temporary directory.
const DOWNLOAD_DIR = path.join(tmpdir(), "questai-note-downloads");
// Keep generated downloads available for 15 minutes.
const DOWNLOAD_TTL = 15 * 60 * 1000;

interface NoteDownload {
    userId: number;
    filename: string;
    filePath: string;
    expiresAt: number;
}

// Track temporary downloads, their owners, and their expiration times.
const downloads = new Map<string, NoteDownload>();

// Save a generated PDF temporarily and register an owner-specific download.
export async function createNoteDownload(
    userId: number,
    filename: string,
    pdfBuffer: Buffer
) {
    await mkdir(DOWNLOAD_DIR, { recursive: true });

    const downloadId = randomUUID();
    const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = path.join(DOWNLOAD_DIR, `${downloadId}.pdf`);

    await writeFile(filePath, pdfBuffer);

    downloads.set(downloadId, {
        userId,
        filename: safeFilename.endsWith(".pdf")
            ? safeFilename
            : `${safeFilename}.pdf`,
        filePath,
        expiresAt: Date.now() + DOWNLOAD_TTL
    });

    return {
        downloadId,
        filename: downloads.get(downloadId)!.filename
    };
}

// Retrieve a download only if it exists, has not expired, and belongs to the requesting user.
export function getNoteDownload(downloadId: string, userId: number) {
    const download = downloads.get(downloadId);

    if (!download) return null;

    if (download.expiresAt <= Date.now()) {
        void deleteNoteDownload(downloadId);
        return null;
    }

    if (download.userId !== userId) return null;

    return download;
}

// Remove a download from the registry and delete its temporary file.
export async function deleteNoteDownload(downloadId: string) {
    const download = downloads.get(downloadId);

    if (!download) return;

    downloads.delete(downloadId);

    try {
        await unlink(download.filePath);
    } catch (error) {
        console.error("Temporary note PDF cleanup failed:", error);
    }
}

// Periodically remove expired files.
const cleanupTimer = setInterval(() => {
    const now = Date.now();

    for (const [downloadId, download] of downloads) {
        if (download.expiresAt <= now) {
            void deleteNoteDownload(downloadId);
        }
    }
}, 60_000);

cleanupTimer.unref();