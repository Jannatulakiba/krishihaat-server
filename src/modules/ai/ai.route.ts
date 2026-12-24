import { Router } from "express";
import * as service from "./ai.service.js";
import { verifyToken } from "../../middlewares/auth.js";
import { AppError } from "../../utils/AppError.js";

const router = Router();

router.post("/chat", verifyToken, async (req, res) => {
  const message = String(req.body?.message ?? "").trim();
  if (!message) throw new AppError(400, "Message is required");
  res.json({ reply: await service.chat(message.slice(0, 2000)) });
});
export default router;
