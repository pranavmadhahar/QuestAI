import "dotenv/config";
import fs from "fs/promises";
import path from "path";

const STORAGE_ROOT = process.env.STUDYQUEST_STORAGE_ROOT;

if (STORAGE_ROOT === undefined) {
    throw new Error("STUDYQUEST_STORAGE_ROOT is not defined");
}

const STORAGE_ROOT_STRING: string = STORAGE_ROOT;


// Create the user's root storage directory
export async function createUserStorage(userId: number) {

    const userPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId)
    );

    await fs.mkdir(userPath, { recursive: true });

    return userPath;
}


// Create the Domains directory for a user
export async function createDomainsStorage(userId: number) {

    const domainsPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains"
    );

    await fs.mkdir(domainsPath, { recursive: true });

    return domainsPath;
}


// Create a specific domain directory
export async function createDomainStorage(
    userId: number,
    domainName: string
) {

    const domainPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains",
        domainName
    );

    await fs.mkdir(domainPath, { recursive: true });

    return domainPath;
}


// Save a file inside a domain
export async function saveFile(
    userId: number,
    domainName: string,
    fileName: string,
    fileData: Buffer
) {

    const domainPath = await createDomainStorage(
        userId,
        domainName
    );

    const filePath = path.join(
        domainPath,
        fileName
    );

    await fs.writeFile(filePath, fileData);

    const relativePath = path.relative(
        STORAGE_ROOT_STRING,
        filePath
    );

    return {
        filePath,
        relativePath
    };
}


// Copy an existing file into a StudyQuest domain
export async function copyFile(
    userId: number,
    sourcePath: string,
    domainName: string,
    fileName?: string
) {

    const domainPath = await createDomainStorage(
        userId,
        domainName
    );

    const finalFileName = fileName ?? path.basename(sourcePath);

    const destinationPath = path.join(
        domainPath,
        finalFileName
    );

    await fs.copyFile(
        sourcePath,
        destinationPath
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


// Delete a file
export async function deleteFile(
    userId: number,
    domainName: string,
    fileName: string
) {

    const filePath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains",
        domainName,
        fileName
    );

    await fs.unlink(filePath);

    return filePath;
}

// List files and subdomains inside a domain
export async function listFiles(
    userId: number,
    domainName: string
) {

    const domainPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains",
        domainName
    );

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


// Rename a domain directory
export async function renameDomainStorage(
    userId: number,
    oldDomainName: string,
    newDomainName: string
) {

    const oldPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains",
        oldDomainName
    );

    const newPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains",
        newDomainName
    );

    await fs.rename(
        oldPath,
        newPath
    );

    return newPath;
}


// Delete a domain directory and everything inside it
export async function deleteDomainStorage(
    userId: number,
    domainName: string
) {

    const domainPath = path.join(
        STORAGE_ROOT_STRING,
        String(userId),
        "Domains",
        domainName
    );

    await fs.rm(
        domainPath,
        { recursive: true, force: true }
    );

    return domainPath;
}
