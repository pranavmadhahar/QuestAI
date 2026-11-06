import nodemailer from "nodemailer";
import { env } from "../../config/env.js";

// Create a reusable SMTP transporter for sending emails.
const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,

    // Use STARTTLS to upgrade the connection to TLS.
    secure: false,

    auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
    },
});

export default transporter;