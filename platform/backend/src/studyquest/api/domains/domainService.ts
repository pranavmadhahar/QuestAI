import pool from "../../../config/database.js";
import {createDomainStorage, renameDomainStorage, deleteDomainStorage} from "../../../fileStorage.js";


// Create a new StudyQuest domain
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

    const domain = result.rows[0];

    await createDomainStorage(
        userId,
        domainName
    );

    return domain;
}

// Get all StudyQuest domains for a user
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

    return result.rows;
}



// Update a StudyQuest domain
export async function updateDomain(
    userId: number,
    domainId: number,
    domainName: string
) {

    // Get the existing domain
    const existingResult = await pool.query(
        `
        SELECT id, name
        FROM studyquest.domains
        WHERE id = $1
          AND user_id = $2
        `,
        [domainId, userId]
    );


    if (existingResult.rows.length === 0) {
        return null;
    }


    const oldDomainName = existingResult.rows[0].name;


    // Rename the physical directory
    await renameDomainStorage(
        userId,
        oldDomainName,
        domainName
    );


    // Update the database
    const result = await pool.query(
        `
        UPDATE studyquest.domains
        SET name = $1,
            updated_at = NOW()
        WHERE id = $2
          AND user_id = $3
        RETURNING id, user_id, name, created_at, updated_at
        `,
        [domainName, domainId, userId]
    );


    return result.rows[0];
}


// Delete a StudyQuest domain
export async function deleteDomain(
    userId: number,
    domainId: number
) {

    // Find the domain first
    const existingResult = await pool.query(
        `
        SELECT id, name
        FROM studyquest.domains
        WHERE id = $1
          AND user_id = $2
        `,
        [domainId, userId]
    );


    if (existingResult.rows.length === 0) {
        return null;
    }


    const domainName = existingResult.rows[0].name;


    // Delete the physical domain directory
    await deleteDomainStorage(
        userId,
        domainName
    );


    // Delete the database record
    await pool.query(
        `
        DELETE FROM studyquest.domains
        WHERE id = $1
          AND user_id = $2
        `,
        [domainId, userId]
    );


    return {
        id: domainId,
        name: domainName
    };
}
