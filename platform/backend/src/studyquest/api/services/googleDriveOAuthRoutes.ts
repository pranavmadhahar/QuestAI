

import { Router } from "express";
import type { Request, Response } from "express";
import { userOrGuestAuth } from "../../../auth/middleware/userAuth.js";


const router = Router();

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ?? "http://127.0.0.1:8000";

const INTERNAL_SERVICE_TOKEN =
  process.env.INTERNAL_SERVICE_TOKEN;

const FRONTEND_URL =
  process.env.FRONTEND_URL ?? "http://localhost:5173";


async function callOAuthService(
  path: string,
  method: string,
  userId?: number,
  body?: object
) {
  if (!INTERNAL_SERVICE_TOKEN) {
    throw new Error("Internal service token is not configured.");
  }

  const headers: Record<string, string> = {
    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
    "Content-Type": "application/json",
  };

  if (userId !== undefined) {
    headers["x-user-id"] = String(userId);
  }

  const response = await fetch(
    `${AI_SERVICE_URL}/ai-service/oauth/google-drive${path}`,
    {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {}),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail ?? "Google Drive OAuth request failed."
    );
  }

  return data;
}


// Start Google Drive authorization
router.post(
  "/google-drive/start",
  userOrGuestAuth,
  async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          error: "Authentication required.",
        });
      }

      const data = await callOAuthService(
        "/start",
        "POST",
        userId
      );

      return res.json(data);

    } catch (error) {
      console.error("Google Drive OAuth start failed:", error);

      return res.status(502).json({
        error: "Unable to start Google Drive authorization.",
      });
    }
  }
);


// OAuth callback from Team Mode
// This endpoint is intentionally not behind userOrGuestAuth.
// The SDK-generated state identifies the pending flow.
router.get(
  "/google-drive/callback",
  async (req: Request, res: Response) => {
    try {
      const { code, state, error } = req.query;

      if (error) {
        const redirectUrl = new URL("/chat", FRONTEND_URL);
        redirectUrl.searchParams.set("drive", "error");

        return res.redirect(redirectUrl.toString());
      }

      if (
        typeof code !== "string" ||
        typeof state !== "string"
      ) {
        return res.status(400).send(
          "Invalid Google Drive OAuth callback."
        );
      }

      await callOAuthService(
        "/callback",
        "POST",
        undefined,
        { code, state }
      );

      const redirectUrl = new URL("/chat", FRONTEND_URL);
      redirectUrl.searchParams.set("drive", "connected");

      return res.redirect(redirectUrl.toString());

    } catch (error) {
      console.error("Google Drive OAuth callback failed:", error);

      const redirectUrl = new URL("/chat", FRONTEND_URL);
      redirectUrl.searchParams.set("drive", "error");

      return res.redirect(redirectUrl.toString());
    }
  }
);


// Disconnect Google Drive
router.delete(
  "/google-drive",
  userOrGuestAuth,
  async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          error: "Authentication required.",
        });
      }

      const data = await callOAuthService(
        "",
        "DELETE",
        userId
      );

      return res.json(data);

    } catch (error) {
      console.error("Google Drive disconnect failed:", error);

      return res.status(502).json({
        error: "Unable to disconnect Google Drive.",
      });
    }
  }
);


export default router;
