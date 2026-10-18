import { Router } from "express";
import userAuth from "../../../auth/middleware/userAuth.js";
import { callAiService, callTestService } from "./aiService.js";



const router = Router();

// Call chat service
router.post(
    "/:conversation_id",
    userAuth,
    callAiService
);

// Call test service
router.post("/test/:session_id/answer", userAuth, callTestService);

export default router;