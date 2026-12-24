import { Router } from "express";
import * as c from "./ai.controller.js";
import { verifyToken } from "../../middlewares/auth.js";

const router = Router();

router.post("/chat", verifyToken, c.chat);
export default router;
