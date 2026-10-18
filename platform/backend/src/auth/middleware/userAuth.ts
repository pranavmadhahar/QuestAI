import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from "express";


// Middleware that verifies the JWT stored in the request cookie.
const userAuth = (req: Request, res: Response, next: NextFunction) => {

    const {token} = req.cookies;

    // Reject the request if no authentication token is present.
    if(!token){
        return res.json({success: false, message: 'Not Authorized. Login Again'});
    };

    try {
        // Verify the token and decode its payload using the JWT secret.
        const JWT_SECRET = process.env.JWT_SECRET

        if(!JWT_SECRET){
            throw new Error("JWT_SECRET is not defined");
        };

        const tokenDecode = jwt.verify(token, JWT_SECRET);

        if (
            typeof tokenDecode === "object" &&
            tokenDecode !== null &&
            "id" in tokenDecode &&
            typeof tokenDecode.id === "number"
        ) {
            req.user = { id: tokenDecode.id }
        } else {
            return res.json({
                success: false,
                message: "Not Authorized. Login Again"
            });
        }

        // Continue to the next middleware/controller.
        next(); 

        
    } catch (error) {
        // Token is invalid, expired, or verification failed.
        return res.json({success: false, message: error instanceof Error ? error.message : "Something went wrong"});
        
    }

};

export default userAuth;

