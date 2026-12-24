import type { Request, Response } from "express";
import * as service from "./admin.service.js";

export const stats = async (_req: Request, res: Response) => { res.json(await service.stats()); };
export const users = async (req: Request, res: Response) => { res.json(await service.users(req.query)); };
export const verify = async (req: Request, res: Response) => {
  res.json(await service.verify(String(req.params.id), req.body.isVerified === true));
};
export const batches = async (req: Request, res: Response) => { res.json(await service.batches(req.query)); };
export const payments = async (req: Request, res: Response) => { res.json(await service.payments(req.query)); };
