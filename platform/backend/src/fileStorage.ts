
import { constants as fsConstants } from "node:fs";
import "dotenv/config";
import fs from "fs/promises";
import path from "path";

const STORAGE_ROOT = process.env.STUDYQUEST_STORAGE_ROOT;

if (!STORAGE_ROOT) {
    throw new Error("STUDYQUEST_STORAGE_ROOT is not defined");
}

const STORAGE_ROOT_STRING = path.resolve(STORAGE_ROOT);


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


// Copy an existing file into a StudyQuest domain.
export async function copyFile(
    userId: number,
    sourcePath: string,
    domainName: string,
    fileName?: string
) {
    const finalFileName = fileName ?? path.basename(sourcePath);

    validateName(finalFileName, "file name");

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
