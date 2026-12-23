import { Router } from "express";
import * as c from "./payment.controller.js";
import { verifyToken, verifyUser } from "../../middlewares/auth.js";

const router = Router();
// SSLCommerz calls these, so no token
router.post("/success", c.success);
router.post("/fail", c.fail);
router.post("/cancel", c.cancel);
router.get("/my", verifyToken, verifyUser, c.mine);
export default router;