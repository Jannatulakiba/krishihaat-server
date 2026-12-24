import type { Request, Response } from "express";
import * as service from "./admin.service.js";

export const stats = async (req: Request, res: Response) => { res.json(await service.stats(req.query.range)); };
export const users = async (req: Request, res: Response) => { res.json(await service.users(req.query)); };
export const verify = async (req: Request, res: Response) => {
  res.json(await service.verify(String(req.params.id), req.body.isVerified === true));
};
export const batches = async (req: Request, res: Response) => { res.json(await service.batches(req.query)); };
export const payments = async (req: Request, res: Response) => { res.json(await service.payments(req.query)); };
export const orders = async (req: Request, res: Response) => { res.json(await service.orders(req.query)); };
export const changeOrderStatus = async (req: Request, res: Response) => {
  res.json(await service.changeOrderStatus(String(req.params.id), req.body.status));
};
export const changeRole = async (req: Request, res: Response) => {
  res.json(await service.changeRole(String(req.params.id), req.body.role, req.user.email));
};
