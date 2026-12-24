import type { Request, Response } from "express";
import * as service from "./user.service.js";

export const stats = async (req: Request, res: Response) => {
  res.json(await service.stats(req.user.email, req.query.range));
};
