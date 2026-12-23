import type { Request, Response } from "express";
import * as service from "./order.service.js";

export const create = async (req: Request, res: Response) => {
  res.status(201).json(await service.create(req.body, req.user));
};
export const mine = async (req: Request, res: Response) => {
  res.json(await service.mine(req.user.email, req.query.status as string | undefined));
};
export const byTran = async (req: Request, res: Response) => {
  res.json(await service.byTran(String(req.params.tranId), req.user.email));
};