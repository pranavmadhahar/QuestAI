import type { Request, Response } from "express";
import pool from "../../../config/database.js";

// Retrieve the authenticated user's conversation history.
export async function listConversations(
    req: Request,
    res: Response,
) {
    try {
        const result = await pool.query(
            `
            SELECT id, title, created_at, updated_at
            FROM studyquest.conversations
            WHERE user_id = $1
            ORDER BY updated_at DESC
            `,
            [req.user!.id],
        );

        return res.json({
            conversations: result.rows,
        });
    } catch (error) {
        console.error("Failed to list conversations:", error);

        return res.status(500).json({
            message: "Failed to load chat history",
        });
    }
}

// Retrieve messages from a conversation after verifying user ownership.
export async function getConversationMessages(
    req: Request,
    res: Response,
) {
    const conversationId = req.params.conversation_id;

    // Validate the UUID before passing it to PostgreSQL.
    if (
        typeof conversationId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)
    ) {
        return res.status(400).json({
            message: "Invalid conversation ID",
        });
    }

    try {
        // First, verify that this conversation belongs to the user.
        const conversation = await pool.query(
            `
            SELECT id
            FROM studyquest.conversations
            WHERE id = $1::uuid AND user_id = $2
            `,
            [conversationId, req.user!.id],
        );

        if (conversation.rowCount !== 1) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        // Retrieve the conversation's messages in their original order.
        const result = await pool.query(
            `
            SELECT id, conversation_id, role, content, response, created_at
            FROM studyquest.conversation_messages
            WHERE conversation_id = $1::uuid
            ORDER BY id ASC
            `,
            [conversationId],
        );

        return res.json({
            messages: result.rows,
        });
    } catch (error) {
        console.error("Failed to load conversation messages:", error);

        return res.status(500).json({
            message: "Failed to load conversation",
        });
    }
}

// Delete a conversation belonging to the authenticated user.
export async function deleteConversation(
    req: Request,
    res: Response,
) {
    const conversationId = req.params.conversation_id;

    // Validate the conversation UUID.
    if (
        typeof conversationId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)
    ) {
        return res.status(400).json({
            message: "Invalid conversation ID",
        });
    }

    try {
        const result = await pool.query(
            `
            DELETE FROM studyquest.conversations
            WHERE id = $1::uuid AND user_id = $2
            RETURNING id
            `,
            [conversationId, req.user!.id],
        );

        if (result.rowCount !== 1) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        return res.json({
            success: true,
            message: "Conversation deleted",
        });
    } catch (error) {
        console.error("Failed to delete conversation:", error);

        return res.status(500).json({
            message: "Failed to delete conversation",
        });
    }
}
