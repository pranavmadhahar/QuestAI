import "dotenv/config";

import express from "express";
import pool from "./config/database.js";
import authRouter from "./auth/routes/authRoutes.js";
import userRouter from "./auth/routes/userRoutes.js";
import oauthRouter from "./auth/routes/oauthRoutes.js";

const app = express();

const PORT = process.env.PORT || 4000;

// API Endpoints
app.get("/", (req, res) => res.send("QuestAI backend is running"));
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/oauth', oauthRouter);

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

// start the server after connecting db
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});

