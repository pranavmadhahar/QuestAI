import "dotenv/config";

import { createServer } from "node:http";
import { WebSocketServer } from "ws";

import express from "express";

import { startRagProgressConsumer } from "./messaging/rag-progress-consumer.js";
import pool from "./config/database.js";
import authRouter from "./auth/routes/authRoutes.js";
import userRouter from "./auth/routes/userRoutes.js";
import oauthRouter from "./auth/routes/oauthRoutes.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import domainRoutes from "./studyquest/api/domains/domainRoutes.js";
import fileRoutes from "./studyquest/api/files/fileRoutes.js";
import noteRoutes from "./studyquest/api/notes/noteRoutes.js";
import serviceRoutes from "./studyquest/api/services/serviceRoutes.js";
import { deleteUserStorage } from "./fileStorage.js";

import {
    requestAiServiceStream,
    requestTestService,
} from "./studyquest/api/services/aiService.js";

const app = express();
const httpServer = createServer(app);
const wsServer = new WebSocketServer({ server: httpServer });

const userConnections = new Map<number, Set<import("ws").WebSocket>>();

const PORT = Number(process.env.PORT) || 4000;

app.use(express.json());
app.use(cookieParser());
app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    }),
);

// API endpoints
app.get("/", (req, res) =>
    res.send("QuestAI backend is running"),
);
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/oauth", oauthRouter);
app.use("/api/studyquest/domains", domainRoutes);
app.use("/api/studyquest/files", fileRoutes);
app.use("/api/studyquest/notes", noteRoutes);
app.use("/api/studyquest/chat", serviceRoutes);

// Connect to PostgreSQL
const connectDB = async () => {
    try {
        await pool.query("SELECT 1");
        console.log("PostgreSQL connected");
    } catch (error) {
        console.error("PostgreSQL connection failed:", error);
        process.exit(1);
    }
};

import jwt from "jsonwebtoken";
import type { IncomingMessage } from "node:http";


async function getWebSocketUserId(
    req: IncomingMessage,
): Promise<number | null> {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not defined");
    }

    // Registered users continue to authenticate through their cookie.
    const cookieHeader = req.headers.cookie;
    const tokenCookie = cookieHeader
        ?.split(";")
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith("token="));

    if (tokenCookie) {
        const token = decodeURIComponent(
            tokenCookie.slice("token=".length),
        );

        const decoded = jwt.verify(token, secret);

        if (
            typeof decoded !== "object" ||
            decoded === null ||
            !("id" in decoded) ||
            typeof decoded.id !== "number"
        ) {
            throw new Error("Invalid authentication token");
        }

        return decoded.id;
    }

    // Guest tokens arrive as a WebSocket subprotocol.
    const offeredProtocols = req.headers["sec-websocket-protocol"]
        ?.split(",")
        .map((protocol) => protocol.trim());

    const guestProtocol = offeredProtocols?.find(
        (protocol) => protocol.startsWith("guest."),
    );

    // Preserve existing anonymous WebSocket behavior.
    if (!guestProtocol) return null;

    const guestToken = guestProtocol.slice("guest.".length);
    const decoded = jwt.verify(guestToken, secret);

    if (
        typeof decoded !== "object" ||
        decoded === null ||
        !("id" in decoded) ||
        typeof decoded.id !== "number" ||
        !Number.isSafeInteger(decoded.id) ||
        !("guest" in decoded) ||
        decoded.guest !== true
    ) {
        throw new Error("Invalid guest authentication token");
    }

    // A valid JWT alone is insufficient: the guest session must
    // still exist and must not have expired.
    const result = await pool.query(
        `
        SELECT id
        FROM common.users
        WHERE id = $1
          AND is_guest = TRUE
          AND guest_expires_at > NOW()
        `,
        [decoded.id],
    );

    if (result.rowCount !== 1) {
        throw new Error("Guest session is invalid or expired");
    }

    return decoded.id;
}



async function saveConversation(
    conversationId: string,
    userId: number,
    query: string,
) {
    const result = await pool.query(
        `
        INSERT INTO studyquest.conversations (
            id,
            user_id,
            title
        )
        VALUES ($1::uuid, $2, $3)
        ON CONFLICT (id) DO UPDATE
        SET updated_at = NOW()
        WHERE studyquest.conversations.user_id = EXCLUDED.user_id
        RETURNING id
        `,
        [
            conversationId,
            userId,
            query.trim().slice(0, 80),
        ],
    );

    if (result.rowCount !== 1) {
        throw new Error(
            "Conversation not found or access denied",
        );
    }
}



wsServer.on("connection", async (ws, req) => {
    let userId: number | null;

    try {
        userId = await getWebSocketUserId(req);
    } catch {
        ws.close(1008, "Invalid authentication");
        return;
    }

    if (userId !== null) {
        let connections = userConnections.get(userId);

        if (!connections) {
            connections = new Set();
            userConnections.set(userId, connections);
        }

        connections.add(ws);
    }

    console.log("WebSocket client connected");

    ws.on("message", async (message) => {
        let data: {
            type?: string;
            query?: string;
            conversation_id?: string;
            session_id?: string;
            answer?: string;
        };

        // Parse and validate the incoming WebSocket message
        try {
            data = JSON.parse(message.toString());

            if (
                typeof data !== "object" ||
                data === null ||
                Array.isArray(data)
            ) {
                ws.send(
                    JSON.stringify({
                        type: "error",
                        message: "Message must be a JSON object",
                    }),
                );
                return;
            }
        } catch {
            if (ws.readyState !== ws.OPEN) return;

            ws.send(
                JSON.stringify({
                    type: "error",
                    message: "Invalid JSON message",
                }),
            );
            return;
        }

        // Handle chat requests
        if (data.type === "chat") {
            if (
                typeof data.query !== "string" ||
                !data.query.trim() ||
                typeof data.conversation_id !== "string" ||
                ! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                    data.conversation_id,
                )

            ) {
                if (ws.readyState !== ws.OPEN) return;

                ws.send(
                    JSON.stringify({
                        type: "error",
                        message: "A chat query and conversation_id are required",
                    }),
                );
                return;
            }

            const query = data.query;
            const conversationId = data.conversation_id;

            try {

                if (userId !== null) {
                    await saveConversation(
                        conversationId,
                        userId,
                        query,
                    );

                    await saveUserMessage(
                        conversationId,
                        userId,
                        query,
                    );
                }

                const result = await requestAiServiceStream(
                    query,
                    conversationId,
                    userId,
                    (text) => {
                        if (ws.readyState !== ws.OPEN) return;

                        ws.send(
                            JSON.stringify({
                                type: "chat_delta",
                                conversation_id: conversationId,
                                data: { text },
                            }),
                        );
                    },
                );

                if (userId !== null) {
                    await saveAssistantMessage(
                        conversationId,
                        userId,
                        result,
                    );
                }

                if (ws.readyState !== ws.OPEN) return;

                ws.send(
                    JSON.stringify({
                        type: "chat_response",
                        conversation_id: conversationId,
                        data: result,
                    }),
                );
            } catch (error) {
                console.error("AI streaming request failed:", error);

                if (ws.readyState !== ws.OPEN) return;

                ws.send(
                    JSON.stringify({
                        type: "error",
                        message: "Failed to get AI response",
                    }),
                );
            }

        }

        // Handle test-answer submissions
        else if (data.type === "test_answer") {
            if (
                typeof data.answer !== "string" ||
                !data.answer.trim() ||
                typeof data.session_id !== "string" ||
                !data.session_id.trim() ||
                typeof data.conversation_id !== "string" ||
                !data.conversation_id.trim()
            ) {
                ws.send(
                    JSON.stringify({
                        type: "error",
                        message:
                            "An answer, session_id, and conversation_id are required",
                    }),
                );
                return;
            }

            try {
                const result = await requestTestService(
                    data.answer,
                    data.session_id,
                    data.conversation_id,
                );

                // Verify the AI service returned the expected test session
                if (
                    typeof result.session_id !== "string" ||
                    result.session_id !== data.session_id
                ) {
                    console.error("Test session ID mismatch:", {
                        requested: data.session_id,
                        returned: result.session_id,
                    });

                    if (ws.readyState !== ws.OPEN) return;

                    ws.send(
                        JSON.stringify({
                            type: "error",
                            message:
                                "Test session mismatch. Please try again.",
                        }),
                    );
                    return;
                }

                if (ws.readyState !== ws.OPEN) return;

                // Forward the validated AI service response
                ws.send(
                    JSON.stringify({
                        type: "test_response",
                        session_id: result.session_id,
                        conversation_id: data.conversation_id,
                        data: result,
                    }),
                );
            } catch (error) {
                console.error(
                    "Test answer request failed:",
                    error,
                );

                if (ws.readyState !== ws.OPEN) return;

                ws.send(
                    JSON.stringify({
                        type: "error",
                        message: "Failed to submit test answer",
                    }),
                );
            }
        }

        // Handle unsupported message types
        else {
            if (ws.readyState !== ws.OPEN) return;

            ws.send(
                JSON.stringify({
                    type: "error",
                    message: "Unsupported message type",
                }),
            );
        }
    });

    ws.on("close", () => {
        if (userId === null) return;

        const connections = userConnections.get(userId);
        if (!connections) return;

        connections.delete(ws);

        if (connections.size === 0) {
            userConnections.delete(userId);
        }

        console.log("WebSocket connection closed");
    });

    ws.on("error", (error) => {
        console.error("WebSocket error:", error);
    });
});


async function saveUserMessage(
    conversationId: string,
    userId: number,
    content: string,
) {
    const result = await pool.query(
        `
        INSERT INTO studyquest.conversation_messages (
            conversation_id,
            role,
            content,
            response
        )
        SELECT id, 'user', $3, NULL
        FROM studyquest.conversations
        WHERE id = $1::uuid AND user_id = $2
        RETURNING id
        `,
        [conversationId, userId, content],
    );

    if (result.rowCount !== 1) {
        throw new Error("Conversation not found or access denied");
    }
}


async function saveAssistantMessage(
    conversationId: string,
    userId: number,
    response: unknown,
) {
    const result = await pool.query(
        `
        INSERT INTO studyquest.conversation_messages (
            conversation_id,
            role,
            content,
            response
        )
        SELECT id, 'assistant', NULL, $3::jsonb
        FROM studyquest.conversations
        WHERE id = $1::uuid AND user_id = $2
        RETURNING id
        `,
        [
            conversationId,
            userId,
            JSON.stringify(response),
        ],
    );

    if (result.rowCount !== 1) {
        throw new Error("Conversation not found or access denied");
    }

    await pool.query(
        `
        UPDATE studyquest.conversations
        SET updated_at = NOW()
        WHERE id = $1::uuid AND user_id = $2
        `,
        [conversationId, userId],
    );
}


let guestCleanupRunning = false;

async function cleanupExpiredGuestSessions() {
    if (guestCleanupRunning) return;

    guestCleanupRunning = true;

    try {
        const result = await pool.query<{ id: number }>(
            `
            SELECT id
            FROM common.users
            WHERE is_guest = TRUE
              AND guest_expires_at <= NOW()
            ORDER BY guest_expires_at ASC
            `,
        );

        for (const guest of result.rows) {
            try {
                // Delete uploaded files before deleting the user.
                await deleteUserStorage(guest.id);

                // Foreign-key cascades remove associated database data.
                const deleted = await pool.query(
                    `
                    DELETE FROM common.users
                    WHERE id = $1
                      AND is_guest = TRUE
                      AND guest_expires_at <= NOW()
                    `,
                    [guest.id],
                );

                if (deleted.rowCount === 1) {
                    console.log(
                        `Cleaned up expired guest session: ${guest.id}`,
                    );
                }
            } catch (error) {
                // Keep the user record so a later run can retry.
                console.error(
                    `Guest cleanup failed for user ${guest.id}:`,
                    error,
                );
            }
        }
    } catch (error) {
        console.error("Expired guest session cleanup failed:", error);
    } finally {
        guestCleanupRunning = false;
    }
}


connectDB().then(async () => {
    await cleanupExpiredGuestSessions();

    setInterval(() => {
        void cleanupExpiredGuestSessions();
    }, 15 * 60 * 1000);

    await startRagProgressConsumer((event) => {
        const connections = userConnections.get(event.user_id);
        if (!connections) return;

        const payload = JSON.stringify({
            type: "rag_progress",
            data: {
                file_id: event.file_id,
                stage: event.stage,
                status: event.status,
                message: event.message,
            },
        });

        for (const client of connections) {
            if (client.readyState === client.OPEN) {
                client.send(payload);
            }
        }
    });

    httpServer.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}).catch((error) => {
    console.error("Backend startup failed:", error);
    process.exit(1);
});