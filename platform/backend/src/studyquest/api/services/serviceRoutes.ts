import { Router } from "express";
import { userOrGuestAuth } from "../../../auth/middleware/userAuth.js";
import { aiRequestLimiter } from "../../../auth/middleware/rateLimiters.js";
import {
    callAiService,
    callTestService,
} from "./aiService.js";
import {
    listConversations,
    getConversationMessages,
    deleteConversation,
} from "./conversationController.js";

// Defines chat, conversation history, and test-answer endpoints.
const router = Router();

router.get("/history", userOrGuestAuth, listConversations);

router.get(
    "/history/:conversation_id",
    userOrGuestAuth,
    getConversationMessages,
);

router.post(
    "/:conversation_id",
    aiRequestLimiter,
    userOrGuestAuth,
    callAiService,
);

router.post(
    "/test/:session_id/answer",
    aiRequestLimiter,
    userOrGuestAuth,
    callTestService,
);

router.delete(
    "/:conversation_id",
    userOrGuestAuth,
    deleteConversation,
);

export default router;