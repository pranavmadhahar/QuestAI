import express from 'express';
import userAuth from '../middleware/userAuth.js';
import { getUserData } from '../controllers/userController.js';


const userRouter = express.Router();

// Protected user route → JWT is verified before accessing user data.
userRouter.get('/data', userAuth, getUserData);

export default userRouter;
