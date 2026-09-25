import "dotenv/config";

import express from "express";
import pool from "./config/database.js";
import authRouter from "./auth/routes/authRoutes.js";
import userRouter from "./auth/routes/userRoutes.js";
import oauthRouter from "./auth/routes/oauthRoutes.js";
import cookieParser from "cookie-parser";
import cors from "cors";

const app = express();

const PORT = process.env.PORT || 4000;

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

console.log("GOOGLE_CLIENT_ID:", process.env.GOOGLE_CLIENT_ID);
console.log("GOOGLE_CALLBACK_URL:", process.env.GOOGLE_CALLBACK_URL);

// start the server after connecting db
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});

