import { Router } from "express";
import {
  handleGetConversations,
  handleGetUnreadCount,
  handleSendMessage,
  handleMarkRead,
} from "../controllers/chat.controller";
import { authenticate, requireConsent } from "../middleware/auth";

const router = Router();

// Chat requires a logged-in user who accepted the current terms.
router.use(authenticate, requireConsent);

router.get("/conversations", handleGetConversations);
router.get("/unread", handleGetUnreadCount);
router.post("/conversations/:conversationId/messages", handleSendMessage);
router.post("/conversations/:conversationId/read", handleMarkRead);

export default router;
