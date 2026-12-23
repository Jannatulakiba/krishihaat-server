import { Router } from "express";
import * as c from "./crop.controller.js";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.js";

const router = Router();
router.get("/", c.list);
router.post("/", verifyToken, verifyAdmin, c.create);
router.patch("/:id", verifyToken, verifyAdmin, c.update);
router.delete("/:id", verifyToken, verifyAdmin, c.remove);
export default router;