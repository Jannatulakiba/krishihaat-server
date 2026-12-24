import { Router } from "express";
import * as c from "./user.controller.js";
import { verifyToken, verifyUser } from "../../middlewares/auth.js";

const router = Router();

router.get("/stats", verifyToken, verifyUser, c.stats);
export default router;
