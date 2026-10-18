import "dotenv/config";

import { createServer } from "node:http";
import { WebSocketServer } from "ws";

import express from "express";
import pool from "./config/database.js";
import authRouter from "./auth/routes/authRoutes.js";
import userRouter from "./auth/routes/userRoutes.js";
import oauthRouter from "./auth/routes/oauthRoutes.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import domainRoutes from "./studyquest/api/domains/domainRoutes.js";
import fileRoutes from "./studyquest/api/files/fileRoutes.js";
import noteRoutes from "./studyquest/api/notes/noteRoutes.js";
import serviceRoutes from "./studyquest/api/services/serviceRoutes.js"

import { requestAiService, requestTestService } from "./studyquest/api/services/aiService.js"


const app = express();
const httpServer = createServer(app);
const wsServer = new WebSocketServer({ server: httpServer });

const PORT = Number(process.env.PORT) || 4000;

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

// API Endpoints
app.get("/", (req, res) => res.send("QuestAI backend is running"));
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/oauth', oauthRouter);
app.use("/api/studyquest/domains", domainRoutes);
app.use("/api/studyquest/files", fileRoutes);
app.use("/api/studyquest/notes", noteRoutes);
app.use("/api/studyquest/chat", serviceRoutes);


// connect db
const connectDB = async () => {
    try {
        await pool.query("SELECT 1");
        console.log("PostgreSQL connected");
    } catch (error) {
        console.error("PostgreSQL connection failed:", error);
        process.exit(1);
    }
};


wsServer.on("connection", (ws) => {
    console.log("WebSocket client connected");

    ws.on("message", async (message) => {
        let data: {
            type?: string;
            query?: string;
            conversation_id?: string;
            session_id?: string;
            answer?: string;
        };

        try {
            data = JSON.parse(message.toString());
            if (
                typeof data !== "object" ||
                data === null ||
                Array.isArray(data)
            ) {
                ws.send(JSON.stringify({
                    type: "error",
                    message: "Message must be a JSON object",
                }));
                return;
            }
        } catch {
            if (ws.readyState !== ws.OPEN) return;

            ws.send(JSON.stringify({
                type: "error",
                message: "Invalid JSON message",
            }));
            return;
        }

        if (data.type === "chat") {
            if (
                typeof data.query !== "string" ||
                !data.query.trim() ||
                typeof data.conversation_id !== "string" ||
                !data.conversation_id.trim()
            ) {
                ws.send(JSON.stringify({
                    type: "error",
                    message: "A chat query and conversation_id are required",
                }));
                return;
            }

            try {
                const result = await requestAiService(
                    data.query,
                    data.conversation_id
                );

                if (ws.readyState !== ws.OPEN) return;

                ws.send(JSON.stringify({
                    type: "chat_response",
                    conversation_id: data.conversation_id,
                    data: result,
                }));
            } catch (error) {
                console.error("AI request failed:", error);

                if (ws.readyState !== ws.OPEN) return;

                ws.send(JSON.stringify({
                    type: "error",
                    message: "Failed to get AI response",
                }));
            }
        } else if (data.type === "test_answer") {
            if (
                typeof data.answer !== "string" ||
                !data.answer.trim() ||
                typeof data.session_id !== "string" ||
                !data.session_id.trim()
            ) {
                ws.send(JSON.stringify({
                    type: "error",
                    message: "An answer and session_id are required",
                }));
                return;
            }

            try {
                const result = await requestTestService(
                    data.answer,
                    data.session_id
                );

                if (ws.readyState !== ws.OPEN) return;

                ws.send(JSON.stringify({
                    type: "test_response",
                    session_id: data.session_id,
                    data: result,
                }));
            } catch (error) {
                console.error("Test answer request failed:", error);

                if (ws.readyState !== ws.OPEN) return;

                ws.send(JSON.stringify({
                    type: "error",
                    message: "Failed to submit test answer",
                }));
            }
        } else {
            if (ws.readyState !== ws.OPEN) return;

            ws.send(JSON.stringify({
                type: "error",
                message: "Unsupported message type",
            }));
        }
    });

    ws.on("close", () => {
        console.log("WebSocket connection closed");
    });

    ws.on("error", (error) => {
        console.error("WebSocket error:", error);
    });
});


connectDB().then(() => {
    httpServer.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});





    
    
