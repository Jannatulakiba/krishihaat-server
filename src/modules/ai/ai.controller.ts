import type { Request, Response } from "express";
import * as service from "./ai.service.js";
import { AppError } from "../../utils/AppError.js";

export const chat = async (req: Request, res: Response) => {
  const message = String(req.body?.message ?? "").trim();
  if (!message) throw new AppError(400, "Message is required");
  res.json({ reply: await service.chat(message.slice(0, 2000)) });
};
