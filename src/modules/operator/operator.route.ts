import { Router } from "express";
import * as service from "./operator.service.js";
import { verifyToken, verifyOperator } from "../../middlewares/auth.js";

const router = Router();
const operator = [verifyToken, verifyOperator];

router.get("/operator/stats", ...operator, async (req, res) => {
  res.json(await service.stats(req.user.email));
});
router.get("/batches/:id/orders", ...operator, async (req, res) => {
  res.json(await service.batchOrders(String(req.params.id), req.user.email));
});
export default router;