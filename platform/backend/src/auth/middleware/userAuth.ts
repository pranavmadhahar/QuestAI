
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

// Middleware for browser requests or trusted internal service requests.
export function userOrServiceAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const serviceToken = req.headers["x-internal-service-token"];

  // No internal service token: use normal browser authentication.
  if (serviceToken === undefined) {
    return userAuth(req, res, next);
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
