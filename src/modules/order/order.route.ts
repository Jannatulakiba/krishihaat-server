import { Router } from "express";
import * as c from "./order.controller.js";
import { verifyToken, verifyUser, verifyStaff } from "../../middlewares/auth.js";

const router = Router();
router.patch("/:id/status", verifyToken, verifyStaff, c.changeStatus);
router.use(verifyToken, verifyUser);
router.post("/", c.create);
router.get("/my", c.mine);
router.get("/by-tran/:tranId", c.byTran);
export default router;