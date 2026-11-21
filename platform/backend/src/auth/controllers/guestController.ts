import type { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import pool from "../../config/database.js";
import { deleteUserStorage } from "../../fileStorage.js";

import { env } from "../../config/env.js";

// Defines the maximum lifetime of a guest session.
const GUEST_SESSION_HOURS = 24;

// Create a temporary guest account and issue a guest authentication token.
export async function createGuestSession(
    _req: Request,
    res: Response,
) {
    const jwtSecret = env.JWT_SECRET;

    const client = await pool.connect();

    try {
        const expiresAt = new Date(
            Date.now() + GUEST_SESSION_HOURS * 60 * 60 * 1000,
        );

        // Guests need a unique email because common.users requires it.
        const email = `guest-${randomUUID()}@guest.invalid`;

        const result = await client.query(
            `
            INSERT INTO common.users (
                name,
                email,
                is_guest,
                guest_expires_at
            )
            VALUES ('Guest', $1, TRUE, $2)
            RETURNING id
            `,
            [email, expiresAt],
        );

        const userId: number = result.rows[0].id;

        const guestToken = jwt.sign(
            { id: userId, guest: true },
            jwtSecret,
            { expiresIn: "24h" },
        );

        // Clear any existing registered-user authentication cookie.
        res.clearCookie("token", {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: env.NODE_ENV === "production" ? "none" : "strict",
        });

        return res.status(201).json({
            success: true,
            guestToken,
            expiresAt: expiresAt.toISOString(),
        });
    } catch (error) {
        console.error("Guest session creation failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create guest session",
        });
    } finally {
        client.release();
    }
}

// Verify that the authenticated user has an active, unexpired guest session.
export async function validateGuestSession(
    req: Request,
    res: Response,
) {
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    try {
        const result = await pool.query(
            `
            SELECT id
            FROM common.users
            WHERE id = $1
              AND is_guest = TRUE
              AND guest_expires_at > NOW()
            `,
            [userId],
        );

        if (result.rowCount !== 1) {
            return res.status(401).json({
                success: false,
                message: "Guest session is invalid or expired",
            });
        }

        return res.status(200).json({
            success: true,
        });
    } catch (error) {
        console.error("Guest session validation failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to validate guest session",
        });
    }
}

// Terminate the guest session and remove its associated files and database records.
export async function endGuestSession(
    req: Request,
    res: Response,
) {
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    try {
        // Confirm that this user is a guest.
        const result = await pool.query(
            `SELECT id
             FROM common.users
             WHERE id = $1
               AND is_guest = TRUE`,
            [userId],
        );

        if (result.rowCount === 0) {
            return res.status(403).json({
                success: false,
                message: "This session is not a guest session",
            });
        }

        // Remove uploaded files before deleting the database record.
        await deleteUserStorage(userId);

        // Existing foreign-key cascades remove associated database data.
        await pool.query(
            `DELETE FROM common.users
             WHERE id = $1
               AND is_guest = TRUE`,
            [userId],
        );

        return res.status(200).json({
            success: true,
            message: "Guest session ended",
        });
    } catch (error) {
        console.error("Guest session termination failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to end guest session",
        });
    }
}