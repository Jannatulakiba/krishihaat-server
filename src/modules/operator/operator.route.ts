import { Router } from "express";
import * as c from "./operator.controller.js";
import { verifyToken, verifyOperator } from "../../middlewares/auth.js";

const router = Router();
const operator = [verifyToken, verifyOperator];

router.get("/operator/stats", ...operator, c.stats);
router.get("/batches/:id/orders", ...operator, c.batchOrders);
export default router;
