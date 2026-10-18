import 'dotenv/config';

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken'; 
import transporter from '../config/nodemailer.js'
import { EMAIL_VERIFY_TEMPLATE, PASSWORD_RESET_TEMPLATE } from '../config/emailTemplates.js';
import pool from "../../config/database.js";
import type { Request, Response } from "express";


export const register = async (req: Request, res: Response) => {

    const {name, email, password} = req.body;

    if(!name || !email || !password){
        return res.json({success:false, message: 'Missing Details'})
    }

    try {
        const existingUser = await pool.query(
            "SELECT id FROM common.users WHERE EMAIL = $1",
            [email]
        );

        if ((existingUser.rowCount ?? 0) > 0){
            return res.json({success:false, message: 'User already exists'})
        }

        // Never store plain-text passwords; store a one-way hash instead.
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `
            INSERT INTO common.users (name, email, password_hash)
            VALUES ($1, $2, $3)
            RETURNING id
            `,

            [name, email, hashedPassword]
        );

        const userId = result.rows[0].id;

     

        // Create a JWT containing the user's ID for subsequent authenticated requests.
        const JWT_SECRET = process.env.JWT_SECRET;

        if (!JWT_SECRET) {
            throw new Error("JWT_SECRET is not defined");
        }
        const token = jwt.sign({id: userId}, JWT_SECRET, {expiresIn: '7d'}); 

        // Store the JWT in an HTTP-only cookie so client-side JavaScript cannot access it.
        res.cookie('token', token, {
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        // Send a welcome email after successful registration.
        const mailOptions = {
            from:  process.env.SENDER_EMAIL,
            to: email,
            subject: 'Welcome to StudyQuest',
            text: `Welcome to StudyQuest AI. Your account has been created with email id: ${email}`
        }

        await transporter.sendMail(mailOptions);

        return res.json({success: true});

    } catch (error) {
        res.json({success:false, message: error instanceof Error ? error.message : "Something went wrong"});
    };

};

export const login = async (req: Request, res: Response) => {

    const {email, password} = req.body;

    if(!email || !password){
        return res.json({success: false, message: 'Email and password are required'});
    };

    try {
        const user = await pool.query(
            "SELECT id, password_hash FROM common.users WHERE EMAIL = $1",
            [email]
        );

        if((user.rowCount ?? 0) === 0){
            return res.json({success: false, message: 'Invalid email'})
        }

        const hashedPassword = user.rows[0].password_hash;

        // Compare the entered password against the stored hash.
        const isMatch = await bcrypt.compare(password, hashedPassword);

        if(!isMatch){
            return res.json({success: false, message: 'Invalid password'})
        }

        const userId = user.rows[0].id

        const JWT_SECRET = process.env.JWT_SECRET;

        if(!JWT_SECRET){
            throw new Error("JWT_SECRET is not defined");
        };

        // Issue a new JWT after successful authentication.
        const token = jwt.sign({id: userId}, JWT_SECRET, {expiresIn: '7d'}); 

        // Store the JWT in an HTTP-only cookie for authenticated requests.
        res.cookie('token', token, {
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.json({success: true});


    } catch (error) {
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
    };

};


export const logout = async (req: Request, res: Response) => {

    try {
        // Remove the authentication cookie from the browser.
        res.clearCookie('token', {
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict'
        });

        return res.json({success: true, message: 'Logged out successfully'})
        
    } catch (error) {
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
    }
};


// Generate and email an OTP for account verification.
export const sendVerifyOtp = async (req: Request, res: Response) => {
    try {

        // userAuth middleware adds the authenticated user's ID to req.
        const userId = req.user!.id; 
        
        const user = await pool.query(
            "SELECT id, is_account_verified, email FROM common.users WHERE id = $1",
            [userId]
        );

        if((user.rowCount ?? 0) === 0){
            return res.json({success: false, message: "User not found"})
        };

        const isAccountVerified = user.rows[0].is_account_verified;

        if(isAccountVerified){
            return res.json({success: false, message: "Account already verified"})
        }

        const otp = String(Math.floor(100000 + Math.random() * 900000));

        // Set the verification OTP expiration time to 15 minutes from now.
        const verifyOtpExpireAt = new Date(Date.now() + 15 * 60 * 1000);

        await pool.query(
            "UPDATE common.users SET verify_otp = $1, verify_otp_expires_at = $2  WHERE id = $3",
            [otp, verifyOtpExpireAt, userId]
        );

        const userEmail = user.rows[0].email

        const mailOption = {
            from:  process.env.SENDER_EMAIL,
            to: userEmail,
            subject: 'Account Verification OTP',
            // text: `Your OTP is ${otp}. Verify your account using this otp.`, 
            html: EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", userEmail)
        }

        await transporter.sendMail(mailOption);

        res.json({success: true, message: 'Verification OTP sent on email'})

    } catch (error) {
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
    }
};


// Verify the account using the OTP submitted by the authenticated user.
export const verifyEmail = async (req: Request, res: Response) => {

    const userId = req.user!.id; 
    const { otp } = req.body; 

    if(!userId || !otp){
        return res.send({success: false, message: 'Missing Details'});
    };

    try {
        const user = await pool.query(
            "SELECT id, verify_otp, verify_otp_expires_at FROM common.users WHERE id = $1",
            [userId]
        );

        if((user.rowCount ?? 0) === 0){
            return res.json({success: false, message: 'User not found'});
        };

        const verifyOtp = user.rows[0].verify_otp;

        // Check that an OTP exists and matches the submitted OTP.
        if(verifyOtp === '' || verifyOtp !== otp){
            return res.json({success: false, message: 'Invalid OTP'});
        };

        const verifyOtpExpireAt = user.rows[0].verify_otp_expires_at;

        // Reject the OTP once its stored expiration timestamp has passed.
        if(verifyOtpExpireAt < new Date()){
            return res.json({success: false, message: 'OTP Expired'});
        }
        
        // Mark the account as verified and clear the used OTP.
        await pool.query(
            "UPDATE common.users SET is_account_verified = $1, verify_otp = $2, verify_otp_expires_at = $3 WHERE id = $4",
            [true, "", null, userId]

        );


        return res.json({success: true, message: 'Email verified successfully'});

    } catch (error) {
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
        
    }

};


// This route is protected by userAuth, so reaching this controller means the JWT is valid.
export const isAuthenticated = (req: Request, res: Response) => {
    try {
        return res.json({success: true});
        
    } catch (error) {
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
        
    }

};


// Generate and email an OTP for password reset.
export const sendResetOtp = async (req: Request, res: Response) => {
    const { email } = req.body; 

    if(!email){
        return res.json({success: false, message: 'Email is required'});
    };

    try {

        const user = await pool.query(
            "SELECT email FROM common.users WHERE email = $1",
            [email]
        );

        if((user.rowCount ?? 0) === 0){
            return res.json({success: false, message: 'User not found'});
        };

        const otp = String(Math.floor(100000 + Math.random() * 900000));

        // Store the OTP expiration time as a Unix timestamp in milliseconds.
        const resetOtpExpireAt = new Date(Date.now() + 15 * 60 * 1000);

        await pool.query(
            "UPDATE common.users SET reset_otp = $1, reset_otp_expires_at = $2 WHERE email = $3",
            [otp, resetOtpExpireAt, email]
        );

        const userEmail = user.rows[0].email;

        const mailOption = {
            from:  process.env.SENDER_EMAIL,
            to: userEmail,
            subject: 'Password Reset OTP',
            // text: `Your password reset OTP is ${otp}. OTP will expire in next 15 mins!.`
            html: PASSWORD_RESET_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", userEmail)
        };

        // Send the OTP to the user's registered email.
        await transporter.sendMail(mailOption);

        res.json({success: true, message: 'OTP sent to your email'})


        
    } catch (error) {
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
    };
};


// Verify the OTP and replace the user's existing password with a new hash.
export const resetPassword = async (req: Request, res: Response) => {

    const { otp, email, newPassword} = req.body;

    if(!email || !otp || !newPassword){
        return res.json({success: false, message: "Email, otp, and new password is required"});
    };

    try {

        const user = await pool.query(
            "SELECT email, reset_otp, reset_otp_expires_at FROM common.users WHERE email = $1",
            [email]
        )

        if((user.rowCount ?? 0) === 0){
            return res.json({success: false, message: "User not found"});
        };

        const resetOtp = user.rows[0].reset_otp

        // Validate that the submitted OTP exists and matches the stored OTP.
        if(resetOtp === '' || resetOtp !== otp){
            return res.json({success: false, message: "Invalid OTP"});
        };

        const resetOtpExpireAt = user.rows[0].reset_otp_expires_at

        // Check whether the password reset OTP has expired.
        if(resetOtpExpireAt < new Date()){
            return res.json({success: false, message: "OTP Expired"});

        };

        // Hash the new password before storing it in the database.
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        

        await pool.query(
            "UPDATE common.users SET password_hash = $1, reset_otp = $2, reset_otp_expires_at = $3 WHERE email = $4",
            [hashedPassword, "", null, email]
        );


        return res.json({success: true, message: "Password has been reset successfully"});

        
    } catch (error) {
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
        
    };
};

