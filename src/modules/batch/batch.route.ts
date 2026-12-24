import { Router } from "express";
import * as c from "./batch.controller.js";
import { verifyToken, verifyOperator, verifiedOnly } from "../../middlewares/auth.js";

const router = Router();
const operator = [verifyToken, verifyOperator];

router.get("/", c.list);
router.get("/mine", ...operator, c.mine); // /:id er age thakbe
router.get("/:id", c.getOne);
router.post("/", ...operator, verifiedOnly, c.create);
router.patch("/:id", ...operator, verifiedOnly, c.update);
router.patch("/:id/status", ...operator, verifiedOnly, c.changeStatus);
router.delete("/:id", ...operator, verifiedOnly, c.remove);
export default router;