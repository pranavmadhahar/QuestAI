import type { Request, Response } from "express";
import pool from "../../config/database.js";


/**
 * Retrieve the authenticated user's profile information for the frontend.
 */
export const getUserData = async (req: Request, res: Response) => {

    try {

        // userAuth middleware attaches the authenticated user's ID to req.
        const userId = req.user!.id; 

        const user = await pool.query(
            `
            SELECT
                id,
                name,
                is_account_verified,
                password_hash IS NOT NULL AS has_password
            FROM common.users
            WHERE id = $1
            `,
            [userId]
        );

        if((user.rowCount ?? 0) === 0){
            return res.json({success: false, message: "User not found"});
        };

        // Return only the user fields needed by the frontend.
        // Avoid sending sensitive fields such as the password or OTPs.
        res.json({
            success: true,
            userData: {
                name: user.rows[0].name,
                isAccountVerified: user.rows[0].is_account_verified,
                hasPassword: user.rows[0].has_password
            }
        });
        
    } catch (error) {
        console.error("Failed to fetch user data:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch user data",
        });
    }
};

