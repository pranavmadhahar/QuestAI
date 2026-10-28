
import pool from "../../../config/database.js";
import {
    createDomainStorage,
    renameDomainStorage,
    deleteDomainStorage
} from "../../../fileStorage.js";

type DomainRow = {
    id: number;
    user_id: number;
    name: string;
    created_at: Date;
    updated_at: Date;
};

type SubdomainRow = {
    id: number;
    user_id: number;
    domain_id: number;
    parent_id: number | null;
    name: string;
    created_at: Date;
    updated_at: Date;
};

type FileRow = {
    id: number;
    user_id: number;
    domain_id: number;
    subdomain_id: number | null;
    name: string;
    file_type: string;
    storage_path: string;
    created_at: Date;
    updated_at: Date;
};

type SubdomainNode = SubdomainRow & {
    files: FileRow[];
    subdomains: SubdomainNode[];
};

type DomainTreeNode = DomainRow & {
    files: FileRow[];
    subdomains: SubdomainNode[];
};


// Create a domain
export async function createDomain(
    userId: number,
    domainName: string
) {
    const result = await pool.query(
        `
        INSERT INTO studyquest.domains (user_id, name)
        VALUES ($1, $2)
        RETURNING id, user_id, name, created_at, updated_at
        `,
        [userId, domainName]
    );

    const domain = result.rows[0] as DomainRow;

    await createDomainStorage(userId, domainName);

    return domain;
}

// Get a user's domains
export async function getDomains(userId: number) {
    const result = await pool.query(
        `
        SELECT id, user_id, name, created_at, updated_at
        FROM studyquest.domains
        WHERE user_id = $1
        ORDER BY name ASC
        `,
        [userId]
    );

    return result.rows as DomainRow[];
}

// Get all domains, subdomains, and files as a nested tree
export async function getDomainTree(userId: number) {
    const [domainsResult, subdomainsResult, filesResult] =
        await Promise.all([
            pool.query(
                `
                SELECT id, user_id, name, created_at, updated_at
                FROM studyquest.domains
                WHERE user_id = $1
                ORDER BY name ASC
                `,
                [userId]
            ),
            pool.query(
                `
                SELECT
                    id, user_id, domain_id, parent_id,
                    name, created_at, updated_at
                FROM studyquest.subdomains
                WHERE user_id = $1
                ORDER BY name ASC
                `,
                [userId]
            ),
            pool.query(
                `
                SELECT
                    id, user_id, domain_id, subdomain_id,
                    name, file_type, storage_path,
                    created_at, updated_at
                FROM studyquest.files
                WHERE user_id = $1
                ORDER BY name ASC
                `,
                [userId]
            )
        ]);

    const domains = domainsResult.rows as DomainRow[];
    const subdomains = subdomainsResult.rows as SubdomainRow[];
    const files = filesResult.rows as FileRow[];

    const subdomainNodes = new Map<number, SubdomainNode>();

    // First create a node for every subdomain.
    for (const subdomain of subdomains) {
        subdomainNodes.set(subdomain.id, {
            ...subdomain,
            files: [],
            subdomains: []
        });
    }

    // Attach each subdomain to its parent, or leave it at domain level.
    const rootSubdomains = new Map<number, SubdomainNode[]>();

    for (const subdomain of subdomains) {
        const node = subdomainNodes.get(subdomain.id)!;

        if (subdomain.parent_id !== null) {
            const parent = subdomainNodes.get(subdomain.parent_id);

            // Ignore inconsistent cross-domain relationships.
            if (
                parent &&
                parent.domain_id === subdomain.domain_id
            ) {
                parent.subdomains.push(node);
            }
        } else {
            const roots = rootSubdomains.get(subdomain.domain_id) ?? [];
            roots.push(node);
            rootSubdomains.set(subdomain.domain_id, roots);
        }
    }

    // Attach files to their subdomain, or directly to their domain.
    const domainFiles = new Map<number, FileRow[]>();

    for (const file of files) {
        if (file.subdomain_id !== null) {
            const subdomain = subdomainNodes.get(file.subdomain_id);

            if (
                subdomain &&
                subdomain.domain_id === file.domain_id
            ) {
                subdomain.files.push(file);
            }
        } else {
            const currentFiles = domainFiles.get(file.domain_id) ?? [];
            currentFiles.push(file);
            domainFiles.set(file.domain_id, currentFiles);
        }
    }

    // Return each domain with its direct files and root subdomains.
    return domains.map((domain): DomainTreeNode => ({
        ...domain,
        files: domainFiles.get(domain.id) ?? [],
        subdomains: rootSubdomains.get(domain.id) ?? []
    }));
}

// Create a root or nested subdomain.
// parentId = null creates a root subdomain.
// parentId = another subdomain ID creates a nested subdomain.

export async function createSubdomain(
    userId: number,
    domainId: number,
    name: string,
    parentId: number | null = null
) {
    const domainResult = await pool.query(
        `
        SELECT id
        FROM studyquest.domains
        WHERE id = $1 AND user_id = $2
        `,
        [domainId, userId]
    );

    if (domainResult.rows.length === 0) {
        return {
            error: "domain_not_found" as const,
            subdomain: null
        };
    }

    if (parentId !== null) {
        const parentResult = await pool.query(
            `
            SELECT id
            FROM studyquest.subdomains
            WHERE id = $1
              AND user_id = $2
              AND domain_id = $3
            `,
            [parentId, userId, domainId]
        );

        if (parentResult.rows.length === 0) {
            return {
                error: "parent_not_found" as const,
                subdomain: null
            };
        }
    }

    const result = await pool.query(
        `
        INSERT INTO studyquest.subdomains (
            user_id,
            domain_id,
            parent_id,
            name
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
            id,
            user_id,
            domain_id,
            parent_id,
            name,
            created_at,
            updated_at
        `,
        [userId, domainId, parentId, name]
    );

    return {
        error: null,
        subdomain: {
            ...result.rows[0],
            files: [],
            subdomains: []
        }
    };
}


// Rename a subdomain belonging to a user.
export async function updateSubdomain(
    userId: number,
    domainId: number,
    subdomainId: number,
    name: string
) {
    const result = await pool.query(
        `
        UPDATE studyquest.subdomains
        SET name = $1, updated_at = NOW()
        WHERE id = $2
          AND domain_id = $3
          AND user_id = $4
        RETURNING
            id,
            user_id,
            domain_id,
            parent_id,
            name,
            created_at,
            updated_at
        `,
        [name, subdomainId, domainId, userId]
    );

    return result.rows[0] ?? null;
}


// Delete an empty subdomain belonging to a user.
export async function deleteSubdomain(
    userId: number,
    domainId: number,
    subdomainId: number
) {
    const existingResult = await pool.query(
        `
        SELECT id
        FROM studyquest.subdomains
        WHERE id = $1
          AND domain_id = $2
          AND user_id = $3
        `,
        [subdomainId, domainId, userId]
    );

    if (existingResult.rows.length === 0) {
        return { error: "subdomain_not_found" as const };
    }

    const [childrenResult, filesResult] = await Promise.all([
        pool.query(
            `
            SELECT 1
            FROM studyquest.subdomains
            WHERE parent_id = $1
              AND domain_id = $2
              AND user_id = $3
            LIMIT 1
            `,
            [subdomainId, domainId, userId]
        ),
        pool.query(
            `
            SELECT 1
            FROM studyquest.files
            WHERE subdomain_id = $1
              AND domain_id = $2
              AND user_id = $3
            LIMIT 1
            `,
            [subdomainId, domainId, userId]
        )
    ]);

    if (
        childrenResult.rows.length > 0 ||
        filesResult.rows.length > 0
    ) {
        return { error: "subdomain_not_empty" as const };
    }

    const result = await pool.query(
        `
        DELETE FROM studyquest.subdomains
        WHERE id = $1
          AND domain_id = $2
          AND user_id = $3
        RETURNING id
        `,
        [subdomainId, domainId, userId]
    );

    return result.rows.length > 0
        ? { error: null as null }
        : { error: "subdomain_not_found" as const };
}



// Update a domain name
export async function updateDomain(
    userId: number,
    domainId: number,
    domainName: string
) {
    const existingResult = await pool.query(
        `
        SELECT id, name
        FROM studyquest.domains
        WHERE id = $1 AND user_id = $2
        `,
        [domainId, userId]
    );

    if (existingResult.rows.length === 0) {
        return null;
    }

    const oldDomainName = existingResult.rows[0].name;

    await renameDomainStorage(userId, oldDomainName, domainName);

    const result = await pool.query(
        `
        UPDATE studyquest.domains
        SET name = $1, updated_at = NOW()
        WHERE id = $2 AND user_id = $3
        RETURNING id, user_id, name, created_at, updated_at
        `,
        [domainName, domainId, userId]
    );

    return result.rows[0] as DomainRow;
}

// Delete a domain
export async function deleteDomain(
    userId: number,
    domainId: number
) {
    const existingResult = await pool.query(
        `
        SELECT id, name
        FROM studyquest.domains
        WHERE id = $1 AND user_id = $2
        `,
        [domainId, userId]
    );

    if (existingResult.rows.length === 0) {
        return null;
    }

    const domainName = existingResult.rows[0].name;

    await deleteDomainStorage(userId, domainName);

    await pool.query(
        `
        DELETE FROM studyquest.domains
        WHERE id = $1 AND user_id = $2
        `,
        [domainId, userId]
    );

    return {
        id: domainId,
        name: domainName
    };
}
