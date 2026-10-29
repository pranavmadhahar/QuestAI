import pool from "../../config/database.js";
import jwt from "jsonwebtoken";
import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

// Middleware for normal browser requests using the JWT cookie.
const userAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { token } = req.cookies ?? {};

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not Authorized. Login Again",
    });
  }

  try {
    const JWT_SECRET = process.env.JWT_SECRET;

    if (!JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }

    const tokenDecode = jwt.verify(token, JWT_SECRET);

    if (
      typeof tokenDecode === "object" &&
      tokenDecode !== null &&
      "id" in tokenDecode &&
      typeof tokenDecode.id === "number" &&
      Number.isSafeInteger(tokenDecode.id) &&
      tokenDecode.id > 0
    ) {
      req.user = { id: tokenDecode.id };
      return next();
    }

    return res.status(401).json({
      success: false,
      message: "Not Authorized. Login Again",
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }
};


export async function userOrGuestAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const guestToken = req.headers["x-guest-token"];

  // No guest token? Keep the existing login flow.
  if (guestToken === undefined) {
    return userAuth(req, res, next);
  }

  if (typeof guestToken !== "string") {
    return res.status(401).json({
      success: false,
      message: "Invalid guest session",
    });
  }

  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not defined");
    }

    const decoded = jwt.verify(guestToken, secret);

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      decoded.guest !== true ||
      typeof decoded.id !== "number" ||
      !Number.isSafeInteger(decoded.id) ||
      decoded.id <= 0
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid guest session",
      });
    }

    // A valid JWT alone isn't enough: confirm the guest still exists
    // and the session hasn't expired.
    const result = await pool.query(
      `
      SELECT id
      FROM common.users
      WHERE id = $1
        AND is_guest = TRUE
        AND guest_expires_at > NOW()
      `,
      [decoded.id],
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Guest session expired",
      });
    }

    req.user = { id: decoded.id };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired guest token",
      });
    }

    console.error("Guest authentication failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to authenticate guest session",
    });
  }
}


// Middleware for browser requests or trusted internal service requests.
export function userOrServiceAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const serviceToken = req.headers["x-internal-service-token"];

  // No internal service token: use normal browser authentication.
  if (serviceToken === undefined) {
    return userOrGuestAuth(req, res, next);
  }

  const userIdHeader = req.headers["x-user-id"];
  const expectedToken = process.env.INTERNAL_SERVICE_TOKEN;

  // Reject missing or invalid server configuration.
  if (!expectedToken || typeof serviceToken !== "string") {
    return res.status(401).json({
      success: false,
      message: "Unauthorized internal request",
    });
  }

  const providedBuffer = Buffer.from(serviceToken);
  const expectedBuffer = Buffer.from(expectedToken);

  const tokenMatches =
    providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer);

  const userId =
    typeof userIdHeader === "string" &&
    /^\d+$/.test(userIdHeader)
      ? Number(userIdHeader)
      : NaN;

  if (
    !tokenMatches ||
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized internal request",
    });
  }

  req.user = { id: userId };
  return next();
}

export default userAuth;
