import { Router } from "express";
import userAuth from "../../../auth/middleware/userAuth.js";
import {
    callAiService,
    callTestService,
} from "./aiService.js";
import {
    listConversations,
    getConversationMessages,
    deleteConversation,
} from "./conversationController.js";

const router = Router();

router.get("/history", userAuth, listConversations);

router.get(
    "/history/:conversation_id",
    userAuth,
    getConversationMessages,
);

router.post("/:conversation_id", userAuth, callAiService);

router.post(
    "/test/:session_id/answer",
    userAuth,
    callTestService,
);

router.delete(
    "/:conversation_id",
    userAuth,
    deleteConversation,
);

export default router;