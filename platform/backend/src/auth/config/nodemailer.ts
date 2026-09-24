import 'dotenv/config';
import nodemailer from "nodemailer";

// Create a reusable SMTP transporter for sending emails.
const transporter = nodemailer.createTransport({

  host: "smtp.gmail.com",

  port: 587,

  // Use STARTTLS to upgrade the connection to TLS.
  secure: false,

  // SMTP credentials are loaded from environment variables.
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },

});

export default transporter;

