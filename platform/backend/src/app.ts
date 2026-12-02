import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import multer from "multer";

import { env } from "./config/env.js";

import authRouter from "./auth/routes/authRoutes.js";
import userRouter from "./auth/routes/userRoutes.js";
import oauthRouter from "./auth/routes/oauthRoutes.js";
import { csrfProtection } from "./auth/middleware/csrfProtection.js";
import { apiLimiter } from "./auth/middleware/rateLimiters.js";

import domainRoutes from "./studyquest/api/domains/domainRoutes.js";
import fileRoutes from "./studyquest/api/files/fileRoutes.js";
import noteRoutes from "./studyquest/api/notes/noteRoutes.js";
import serviceRoutes from "./studyquest/api/services/serviceRoutes.js";
import googleDriveOAuthRoutes from "./studyquest/api/services/googleDriveOAuthRoutes.js";

const app = express();

app.set(
    "trust proxy",
    env.NODE_ENV === "production" ? 1 : false,
);

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: env.FRONTEND_URL,
    credentials: true,
}));
app.use("/api", apiLimiter);
app.use("/api", csrfProtection);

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
app.use("/api/oauth", googleDriveOAuthRoutes);

const multerErrorHandler: ErrorRequestHandler = (
    error,
    req,
    res,
    next
) => {
    if (!(error instanceof multer.MulterError)) {
        return next(error);
    }

    if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
            message: "File exceeds the 50 MB upload limit.",
        });
    }

    return res.status(400).json({
        message: "Invalid file upload.",
    });
};

app.use(multerErrorHandler);

export default app;
