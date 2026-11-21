
import "dotenv/config";

// Retrieve a required environment variable and reject missing or empty values.
function required(name: string): string {
    const value = process.env[name]?.trim();

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
}
// Parse and validate a TCP port, using a fallback when provided.
function parsePort(name: string, fallback?: number): number {
    const rawValue = process.env[name]?.trim();

    if (!rawValue && fallback !== undefined) {
        return fallback;
    }

    const value = Number(rawValue);

    if (
        !Number.isInteger(value) ||
        value < 1 ||
        value > 65535
    ) {
        throw new Error(`Invalid port configuration: ${name}`);
    }

    return value;
}
// Determine the application environment and validate the supported values.
const nodeEnv = process.env.NODE_ENV?.trim() || "development";

if (!["development", "test", "production"].includes(nodeEnv)) {
    throw new Error(`Invalid NODE_ENV: ${nodeEnv}`);
}
// Centralize validated environment configuration and prevent runtime modification.
export const env = Object.freeze({
    NODE_ENV: nodeEnv as "development" | "test" | "production",

    PORT: parsePort("PORT", 4000),

    // PostgreSQL
    DB_HOST: required("DB_HOST"),
    DB_PORT: parsePort("DB_PORT"),
    DB_NAME: required("DB_NAME"),
    DB_USER: required("DB_USER"),
    DB_PASSWORD: required("DB_PASSWORD"),

    // Authentication
    JWT_SECRET: required("JWT_SECRET"),
    INTERNAL_SERVICE_TOKEN: required("INTERNAL_SERVICE_TOKEN"),

    // Google OAuth
    GOOGLE_CLIENT_ID: required("GOOGLE_CLIENT_ID"),
    GOOGLE_CLIENT_SECRET: required("GOOGLE_CLIENT_SECRET"),
    GOOGLE_CALLBACK_URL: required("GOOGLE_CALLBACK_URL"),

    // GitHub OAuth
    GITHUB_CLIENT_ID: required("GITHUB_CLIENT_ID"),
    GITHUB_CLIENT_SECRET: required("GITHUB_CLIENT_SECRET"),
    GITHUB_CALLBACK_URL: required("GITHUB_CALLBACK_URL"),

    // Email
    SMTP_USER: required("SMTP_USER"),
    SMTP_PASS: required("SMTP_PASS"),
    SENDER_EMAIL: required("SENDER_EMAIL"),

    // Application
    FRONTEND_URL: required("FRONTEND_URL"),
    STUDYQUEST_STORAGE_ROOT: required("STUDYQUEST_STORAGE_ROOT"),

    // External services
    AI_SERVICE_URL:
        process.env.AI_SERVICE_URL?.trim() || "http://127.0.0.1:8000",

    RABBITMQ_URL:
        process.env.RABBITMQ_URL?.trim() || "amqp://localhost:5672",
});
