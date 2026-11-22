import { rateLimit } from "express-rate-limit";

// Create a rate limiter using an in-memory store.
function createLimiter(windowMs: number, limit: number) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: {
            success: false,
            message: "Too many requests. Please try again later.",
        },
    });
}

// General API protection.
export const apiLimiter = createLimiter(
    15 * 60 * 1000,
    300,
);

// Authentication protection.
export const loginLimiter = createLimiter(
    15 * 60 * 1000,
    10,
);

export const registerLimiter = createLimiter(
    60 * 60 * 1000,
    5,
);

// OTP generation and verification.
export const sendVerifyOtpLimiter = createLimiter(
    15 * 60 * 1000,
    3,
);

export const verifyEmailLimiter = createLimiter(
    15 * 60 * 1000,
    5,
);

export const sendResetOtpLimiter = createLimiter(
    15 * 60 * 1000,
    3,
);

export const resetPasswordLimiter = createLimiter(
    15 * 60 * 1000,
    10,
);

// Guest session creation.
export const guestSessionLimiter = createLimiter(
    15 * 60 * 1000,
    10,
);

// OAuth initiation.
export const oauthLimiter = createLimiter(
    15 * 60 * 1000,
    20,
);

// HTTP endpoints that trigger AI operations.
export const aiRequestLimiter = createLimiter(
    15 * 60 * 1000,
    30,
);