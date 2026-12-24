import { Router } from "express";
import * as c from "./admin.controller.js";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.js";

const router = Router();
router.use(verifyToken, verifyAdmin);
router.get("/stats", c.stats);
router.get("/users", c.users);
router.patch("/users/:id/verify", c.verify);
router.patch("/users/:id/role", c.changeRole);
router.get("/batches", c.batches);
router.get("/payments", c.payments);
router.get("/orders", c.orders);
router.patch("/orders/:id/status", c.changeOrderStatus);
export default router;