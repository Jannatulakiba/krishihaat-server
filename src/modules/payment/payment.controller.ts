import type { Request, Response } from "express";
import * as service from "./payment.service.js";

const go = (res: Response, path: string) => res.redirect(303, `${process.env.CLIENT_URL}${path}`);

export const success = async (req: Request, res: Response) => {
  go(res, await service.success(req.body));
};
export const fail = async (req: Request, res: Response) => {
  go(res, await service.unsuccessful(req.body, "FAILED"));
};
export const cancel = async (req: Request, res: Response) => {
  go(res, await service.unsuccessful(req.body, "CANCELLED"));
};
export const mine = async (req: Request, res: Response) => {
  res.json(await service.mine(req.user.email, req.query));
};