
import { constants as fsConstants } from "node:fs";
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "node:crypto";

import { env } from "./config/env.js";


const STORAGE_ROOT_STRING = path.resolve(env.STUDYQUEST_STORAGE_ROOT);

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

// Validate directory names and file names.
function validateName(value: string, label: string): void {
    if (
        !value ||
        value === "." ||
        value === ".." ||
        value.includes("/") ||
        value.includes("\\") ||
        value.includes("\0")
    ) {
        throw new Error(`Invalid ${label}`);
    }
}


export type DomainStorageBackup = {
    userId: number;
    domainId: number;
    domainName: string;
    backupPath: string;
};

// Move a domain directory into temporary backup storage.
export async function createDomainStorageBackup(
    userId: number,
    domainId: number,
    domainName: string
): Promise<DomainStorageBackup> {
    if (!Number.isSafeInteger(userId) || userId <= 0) {
        throw new Error("Invalid user ID");
    }

    if (!Number.isSafeInteger(domainId) || domainId <= 0) {
        throw new Error("Invalid domain ID");
    }

    validateName(domainName, "domain name");

    const trashPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        ".trash"
    );

    await fs.mkdir(trashPath, { recursive: true });

    const backupPath = path.join(
        trashPath,
        `domain-${domainId}-${randomUUID()}`
    );

    await fs.mkdir(backupPath);

    const backup: DomainStorageBackup = {
        userId,
        domainId,
        domainName,
        backupPath
    };

    try {
        await fs.writeFile(
            path.join(backupPath, "metadata.json"),
            JSON.stringify(backup),
            { flag: "wx" }
        );

        await fs.rename(
            getDomainPath(userId, domainName),
            path.join(backupPath, "domain")
        );
    } catch (error) {
        await fs.rm(backupPath, {
            recursive: true,
            force: true
        }).catch(() => {});

        throw error;
    }

    return backup;
}


// Restore a domain directory from its temporary backup.
export async function restoreDomainStorageBackup(
    backup: DomainStorageBackup
): Promise<void> {
    const originalPath = getDomainPath(
        backup.userId,
        backup.domainName
    );

    const backupDomainPath = path.join(
        backup.backupPath,
        "domain"
    );

    // Check whether a path exists.
    async function pathExists(targetPath: string): Promise<boolean> {
        try {
            await fs.access(targetPath);
            return true;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                return false;
            }

            throw error;
        }
    }

    const originalExists = await pathExists(originalPath);
    const backupExists = await pathExists(backupDomainPath);

    // Both exist: never overwrite either directory.
    if (originalExists && backupExists) {
        throw new Error(
            "Both original and backup domain directories exist"
        );
    }

    // Backup is already restored, or the backup was never created.
    if (originalExists && !backupExists) {
        await removeDomainStorageBackup(backup.backupPath);
        return;
    }

    // Neither directory exists: the original data cannot be recovered.
    if (!originalExists && !backupExists) {
        throw new Error(
            "Neither original nor backup domain directory exists"
        );
    }

    // Backup exists and original is missing: restore it.
    await fs.mkdir(path.dirname(originalPath), {
        recursive: true
    });

    await fs.rename(backupDomainPath, originalPath);

    // Remove the now-empty backup container and its metadata.
    await removeDomainStorageBackup(backup.backupPath);
}


// Remove a backup after a successful database deletion.
export async function removeDomainStorageBackup(
    backupPath: string
): Promise<void> {
    await fs.rm(backupPath, {
        recursive: true,
        force: true
    });
}



// Build a path inside a user's domain directory.
function getDomainPath(
    userId: number,
    domainName: string
): string {
    validateName(domainName, "domain name");

    if (!Number.isInteger(userId) || userId <= 0) {
        throw new Error("Invalid user ID");
    }

    return path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains",
        domainName
    );
}


// Create the user's root storage directory.
export async function createUserStorage(userId: number) {
    if (!Number.isInteger(userId) || userId <= 0) {
        throw new Error("Invalid user ID");
    }

    const userPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId)
    );

    await fs.mkdir(userPath, { recursive: true });

    return userPath;
}


// Delete a user's entire storage directory.
export async function deleteUserStorage(userId: number) {
    if (!Number.isInteger(userId) || userId <= 0) {
        throw new Error("Invalid user ID");
    }

    const userPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
    );

    await fs.rm(userPath, {
        recursive: true,
        force: true,
    });

    return userPath;
}


// Create the Domains directory for a user.
export async function createDomainsStorage(userId: number) {
    const userPath = await createUserStorage(userId);

    const domainsPath = path.join(userPath, "Domains");

    await fs.mkdir(domainsPath, { recursive: true });

    return domainsPath;
}


// Create a specific domain directory.
export async function createDomainStorage(
    userId: number,
    domainName: string
) {
    const domainsPath = await createDomainsStorage(userId);

    validateName(domainName, "domain name");

    const domainPath = path.join(domainsPath, domainName);

    await fs.mkdir(domainPath, { recursive: true });

    return domainPath;
}


// Save a file inside a domain.
export async function saveFile(
    userId: number,
    domainName: string,
    fileName: string,
    fileData: Buffer
) {
    validateName(fileName, "file name");

    if (fileData.byteLength > MAX_FILE_SIZE_BYTES) {
        throw new Error("File exceeds the 50 MB size limit");
    }

    const domainPath = await createDomainStorage(
        userId,
        domainName
    );

    const filePath = path.join(domainPath, fileName);

    // Avoid overwriting an existing file.
    await fs.writeFile(filePath, fileData, { flag: "wx" });

    const relativePath = path.relative(
        STORAGE_ROOT_STRING,
        filePath
    );

    return {
        filePath,
        relativePath
    };
}


// Copy an existing file into a user's domain storage.
export async function copyFile(
    userId: number,
    sourcePath: string,
    domainName: string,
    fileName?: string
) {
    const finalFileName = fileName ?? path.basename(sourcePath);

    validateName(finalFileName, "file name");

    const sourceStats = await fs.stat(sourcePath);

    if (!sourceStats.isFile()) {
        throw new Error("Source path is not a file");
    }

    if (sourceStats.size > MAX_FILE_SIZE_BYTES) {
        throw new Error("File exceeds the 50 MB size limit");
    }

    const domainPath = await createDomainStorage(
        userId,
        domainName
    );

    const destinationPath = path.join(
        domainPath,
        finalFileName
    );

    // Do not overwrite an existing destination file.
    await fs.copyFile(
        sourcePath,
        destinationPath,
        fsConstants.COPYFILE_EXCL
    );

    const relativePath = path.relative(
        STORAGE_ROOT_STRING,
        destinationPath
    );

    return {
        filePath: destinationPath,
        relativePath
    };
}


// Delete a file from a domain.
export async function deleteFile(
    userId: number,
    domainName: string,
    fileName: string
) {
    validateName(fileName, "file name");

    const filePath = path.join(
        getDomainPath(userId, domainName),
        fileName
    );

    await fs.unlink(filePath);

    return filePath;
}


// List files and directories inside a domain.
// PostgreSQL remains the source of truth for subdomain relationships.
export async function listFiles(
    userId: number,
    domainName: string
) {
    const domainPath = getDomainPath(userId, domainName);

    const entries = await fs.readdir(
        domainPath,
        { withFileTypes: true }
    );

    const files = entries
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name);

    const subdomains = entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);

    return {
        files,
        subdomains
    };
}


// Rename a domain directory.
export async function renameDomainStorage(
    userId: number,
    oldDomainName: string,
    newDomainName: string
) {
    validateName(newDomainName, "domain name");

    const oldPath = getDomainPath(userId, oldDomainName);
    const newPath = getDomainPath(userId, newDomainName);

    // Do not rename over an existing destination.
    await fs.stat(oldPath);
    await fs.mkdir(path.dirname(newPath), { recursive: true });

    // The destination must not already exist.
    await fs.access(newPath).then(
        () => {
            throw new Error("Destination domain already exists");
        },
        (error: NodeJS.ErrnoException) => {
            if (error.code !== "ENOENT") {
                throw error;
            }
        }
    );

    await fs.rename(oldPath, newPath);

    return newPath;
}


// Delete a domain directory and everything inside it.
export async function deleteDomainStorage(
    userId: number,
    domainName: string
) {
    const domainPath = getDomainPath(userId, domainName);

    await fs.rm(domainPath, {
        recursive: true,
        force: true
    });

    return domainPath;
}

// Discover and validate stored domain backups for recovery.
export async function listDomainStorageBackups(): Promise<DomainStorageBackup[]> {
    const backups: DomainStorageBackup[] = [];

    let userEntries;

    try {
        userEntries = await fs.readdir(STORAGE_ROOT_STRING, {
            withFileTypes: true,
        });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return backups;
        }

        throw error;
    }

    for (const userEntry of userEntries) {
        if (!userEntry.isDirectory() || !/^[1-9]\d*$/.test(userEntry.name)) {
            continue;
        }

        const userId = Number(userEntry.name);
        if (!Number.isSafeInteger(userId)) continue;

        const trashPath = path.join(
            STORAGE_ROOT_STRING,
            userEntry.name,
            ".trash"
        );

        let backupEntries;

        try {
            backupEntries = await fs.readdir(trashPath, {
                withFileTypes: true,
            });
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
            throw error;
        }

        for (const entry of backupEntries) {
            if (!entry.isDirectory() || !/^domain-\d+-[0-9a-f-]+$/i.test(entry.name)) {
                continue;
            }

            const backupPath = path.join(trashPath, entry.name);
            const metadataPath = path.join(backupPath, "metadata.json");

            try {
                const rawMetadata = await fs.readFile(metadataPath, "utf8");
                const metadata: unknown = JSON.parse(rawMetadata);

                if (
                    typeof metadata !== "object" ||
                    metadata === null ||
                    !("userId" in metadata) ||
                    typeof metadata.userId !== "number" ||
                    !Number.isSafeInteger(metadata.userId) ||
                    metadata.userId !== userId ||
                    !("domainId" in metadata) ||
                    !("domainName" in metadata) ||
                    typeof metadata.domainId !== "number" ||
                    !Number.isSafeInteger(metadata.domainId) ||
                    metadata.domainId <= 0 ||
                    typeof metadata.domainName !== "string"
                ) {
                    continue;
                }

                validateName(metadata.domainName, "domain name");

                if (entry.name.split("-")[1] !== String(metadata.domainId)) {
                    continue;
                }

                backups.push({
                    userId,
                    domainId: metadata.domainId,
                    domainName: metadata.domainName,
                    backupPath,
                });
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;

                // Invalid metadata should not stop recovery of other backups.
                if (error instanceof SyntaxError) continue;

                throw error;
            }
        }
    }

    return backups;
}