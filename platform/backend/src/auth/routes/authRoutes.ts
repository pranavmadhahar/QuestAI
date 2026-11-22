import express from 'express';
import {
    isAuthenticated,
    login, logout,
    register,
    resetPassword,
    sendResetOtp,
    sendVerifyOtp,
    verifyEmail
} from '../controllers/authController.js';
import userAuth, { userOrGuestAuth } from '../middleware/userAuth.js';
import {
    registerLimiter,
    loginLimiter,
    sendVerifyOtpLimiter,
    verifyEmailLimiter,
    sendResetOtpLimiter,
    resetPasswordLimiter,
    guestSessionLimiter,
} from "../middleware/rateLimiters.js";
import {
    createGuestSession,
    validateGuestSession,
    endGuestSession,
} from "../controllers/guestController.js";


// Defines the application's authentication and guest-session endpoints.
const authRouter = express.Router();

// Authentication routes → controller functions.
authRouter.post("/register", registerLimiter, register);
authRouter.post("/login", loginLimiter, login);

authRouter.post('/logout', logout);

// Protected routes require a valid JWT before reaching the controller.
authRouter.post("/send-verify-otp", sendVerifyOtpLimiter, userAuth, sendVerifyOtp);
authRouter.post("/verify-account", verifyEmailLimiter, userAuth, verifyEmail);

authRouter.get('/is-auth', userAuth, isAuthenticated);

// Password recovery endpoints are accessible without an active authenticated session.
authRouter.post("/send-reset-otp", sendResetOtpLimiter, sendResetOtp);
authRouter.post("/reset-password", resetPasswordLimiter, resetPassword);

authRouter.post("/guest-session", guestSessionLimiter, createGuestSession);

authRouter.get(
    "/guest-session",
    userOrGuestAuth,
    validateGuestSession,
);

authRouter.delete(
    "/guest-session",
    userOrGuestAuth,
    endGuestSession,
);


export default authRouter;

