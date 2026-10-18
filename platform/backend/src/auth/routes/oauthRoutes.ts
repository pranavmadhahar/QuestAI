import 'dotenv/config';

import jwt from 'jsonwebtoken'; 
import express from 'express';
import passport from '../config/passport.js';


const oauthRouter = express.Router();

// Google OAuth
oauthRouter.get(
    '/google',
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
            const JWT_SECRET = process.env.JWT_SECRET;

            if (!JWT_SECRET) {
                throw new Error("JWT_SECRET is not defined");
            }
            const token = jwt.sign({id: user.id}, JWT_SECRET, {expiresIn: '7d'}); 

            // Store the JWT in an HTTP-only cookie so client-side JavaScript cannot access it.
            res.cookie('token', token, {
                httpOnly: true, 
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            return res.redirect("http://localhost:5173/chat");
            
        } catch (error) {

            res.json({success:false, message: error instanceof Error ? error.message : "Something went wrong"});
            
        }

    }
);



// GitHub OAuth
oauthRouter.get(
    '/github',
    passport.authenticate('github', { 
        scope: ['user:email'],
        session: false 
    })
);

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
            const JWT_SECRET = process.env.JWT_SECRET;

            if (!JWT_SECRET) {
                throw new Error("JWT_SECRET is not defined");
            }
            const token = jwt.sign({id: user.id}, JWT_SECRET, {expiresIn: '7d'}); 

            // Store the JWT in an HTTP-only cookie so client-side JavaScript cannot access it.
            res.cookie('token', token, {
                httpOnly: true, 
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            return res.redirect("http://localhost:5173/chat");
            
        } catch (error) {

            res.json({success:false, message: error instanceof Error ? error.message : "Something went wrong"});
            
        }
        
    }
);

export default oauthRouter;