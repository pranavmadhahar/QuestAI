import express from 'express';
import { isAuthenticated, login, logout, register, resetPassword, sendResetOtp, sendVerifyOtp, verifyEmail } from '../controllers/authController.js';
import userAuth from '../middleware/userAuth.js';


const authRouter = express.Router();

// Authentication routes → controller functions.
authRouter.post('/register', register);

authRouter.post('/login', login);

authRouter.post('/logout', logout);

// Protected routes require a valid JWT before reaching the controller.
authRouter.post('/send-verify-otp', userAuth, sendVerifyOtp);

authRouter.post('/verify-account', userAuth, verifyEmail);

authRouter.get('/is-auth', userAuth, isAuthenticated);

// Password reset routes do not require the user to already be authenticated.
authRouter.post('/send-reset-otp', sendResetOtp);

authRouter.post('/reset-password', resetPassword);


export default authRouter;

