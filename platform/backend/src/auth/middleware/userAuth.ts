import jwt, { type JwtPayload } from "jsonwebtoken";
import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import pool from "../../config/database.js";

const GUEST_IDLE_TIMEOUT_MINUTES = 30;

type GuestToken = JwtPayload & {
  id: number;
  type: "guest";
  guestSessionId: string;
};

function isGuestToken(value: string | JwtPayload): value is GuestToken {
  return (
    typeof value === "object" &&
    value !== null &&
    value.type === "guest" &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.guestSessionId === "string"
  );
}

// Normal users authenticate with the HTTP-only cookie. Guest tabs use their
// per-tab token in Authorization so opening another tab cannot replace it.
const userAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authorization = req.headers.authorization;
  const bearerToken =
    typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length)
      : null;

  const token = bearerToken ?? req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Start a session or log in.",
    });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not defined");

    const decoded = jwt.verify(token, secret);

    if (bearerToken !== null) {
      if (!isGuestToken(decoded)) {
        return res.status(401).json({
          success: false,
          message: "Invalid guest session token",
        });
      }

      // A signed token is not sufficient on its own: the server-side session
      // must still exist and be unexpired. Valid activity extends idle expiry.
      const activeSession = await pool.query(
        `
        UPDATE common.users
        SET guest_expires_at = NOW() + ($3 * INTERVAL '1 minute')
        WHERE id = $1
          AND is_guest = TRUE
          AND guest_session_id = $2::uuid
          AND guest_expires_at > NOW()
        RETURNING id
        `,
        [decoded.id, decoded.guestSessionId, GUEST_IDLE_TIMEOUT_MINUTES],
      );

      if (activeSession.rowCount !== 1) {
        return res.status(401).json({
          success: false,
          message: "Guest session expired. Start a new guest session.",
        });
      }

      req.user = {
        id: decoded.id,
        type: "guest",
        guestSessionId: decoded.guestSessionId,
      };
      return next();
    }

    // Backward-compatible validation for existing registered-user cookies.
    if (
      typeof decoded === "object" &&
      decoded !== null &&
      "id" in decoded &&
      typeof decoded.id === "number" &&
      Number.isSafeInteger(decoded.id) &&
      decoded.id > 0 &&
      (!("type" in decoded) || decoded.type === "user")
    ) {
      req.user = { id: decoded.id, type: "user" };
      return next();
    }

    return res.status(401).json({
      success: false,
      message: "Not authorized. Log in again.",
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }
};

// Middleware for browser requests or trusted internal service requests.
export function userOrServiceAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const serviceToken = req.headers["x-internal-service-token"];

  if (serviceToken === undefined) {
    return userAuth(req, res, next);
  }

  const userIdHeader = req.headers["x-user-id"];
  const expectedToken = process.env.INTERNAL_SERVICE_TOKEN;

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
    typeof userIdHeader === "string" && /^\\d+$/.test(userIdHeader)
      ? Number(userIdHeader)
      : NaN;

  if (!tokenMatches || !Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized internal request",
    });
  }

  req.user = { id: userId, type: "user" };
  return next();
}

export default userAuth;
