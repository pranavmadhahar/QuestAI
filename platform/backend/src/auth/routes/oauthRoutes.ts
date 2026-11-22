import { env } from "../../config/env.js";

import jwt from 'jsonwebtoken'; 
import express from 'express';
import passport from '../config/passport.js';

import { oauthLimiter } from "../middleware/rateLimiters.js";

// Defines the Google and GitHub OAuth authentication endpoints.
const oauthRouter = express.Router();

// Google OAuth
oauthRouter.get(
    '/google',
    oauthLimiter,
    passport.authenticate('google', { 
        scope: ["profile", "email"],
        session: false 
    })
);

oauthRouter.get(
    '/google/callback',
    passport.authenticate('google', { session: false }),
    (req, res) => {

        try {

            const user = req.user;

            if (!user) {
                return res.status(401).json({success: false, message: 'Authentication failed'});
            }

            // Create a JWT containing the user's ID for subsequent authenticated requests.
            const token = jwt.sign(
                { id: user.id },
                env.JWT_SECRET,
                { expiresIn: "7d" }
            );

            // Store the JWT in an HTTP-only cookie so client-side JavaScript cannot access it.
            res.cookie('token', token, {
                httpOnly: true, 
                secure: env.NODE_ENV === 'production',
                sameSite: env.NODE_ENV === 'production' ? 'none' : 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            return res.redirect(new URL("/chat", env.FRONTEND_URL).toString());
            
        } catch (error) {

            res.json({success:false, message: error instanceof Error ? error.message : "Something went wrong"});
            
        }

    }
);



// GitHub OAuth
oauthRouter.get(
    '/github',
    oauthLimiter,
    passport.authenticate('github', { 
        scope: ['user:email'],
        session: false 
    })
);

// Handle GitHub's OAuth callback, establish the application session, and redirect to the chat.
oauthRouter.get(
    '/github/callback',
    passport.authenticate('github', { session: false }),
    (req, res) => {

        try {

            const user = req.user;

            if (!user) {
                return res.status(401).json({success: false, message: 'Authentication failed'});
            }

            // Create a JWT containing the user's ID for subsequent authenticated requests.
            const token = jwt.sign(
                { id: user.id },
                env.JWT_SECRET,
                { expiresIn: "7d" }
            );

            // Store the JWT in an HTTP-only cookie so client-side JavaScript cannot access it.
            res.cookie('token', token, {
                httpOnly: true, 
                secure: env.NODE_ENV === 'production',
                sameSite: env.NODE_ENV === 'production' ? 'none' : 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            return res.redirect(new URL("/chat", env.FRONTEND_URL).toString());
            
        } catch (error) {

            res.json({success:false, message: error instanceof Error ? error.message : "Something went wrong"});
            
        }
        
    }
);

export default oauthRouter;