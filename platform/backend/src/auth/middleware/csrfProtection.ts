import type { NextFunction, Request, Response } from "express";

import { env } from "../../config/env.js";
import { getInternalServiceUserId } from "./userAuth.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Validate the origin of browser requests that can change server state.
export function csrfProtection(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    if (SAFE_METHODS.has(req.method)) {
        return next();
    }

    // Internal service requests are exempt only when their credentials
    // are valid. The route's own authentication middleware still runs.
    if (req.headers["x-internal-service-token"] !== undefined) {
        if (getInternalServiceUserId(req) === null) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized internal request",
            });
        }

        return next();
    }

    const origin = req.get("origin");

    if (origin !== env.FRONTEND_URL) {
        return res.status(403).json({
            success: false,
            message: "Invalid request origin",
        });
    }

    return next();
}
