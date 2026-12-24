import type { Request, Response } from "express";
import * as service from "./batch.service.js";

export const list = async (req: Request, res: Response) => {
  res.json(await service.list(req.query));
};
export const getOne = async (req: Request, res: Response) => {
  res.json(await service.getOne(String(req.params.id)));
};
export const mine = async (req: Request, res: Response) => {
  res.json(await service.mine(req.user.email, req.query));
};
export const create = async (req: Request, res: Response) => {
  res.status(201).json(await service.create(req.body, req.user));
};
export const update = async (req: Request, res: Response) => {
  res.json(await service.update(String(req.params.id), req.body, req.user.email));
};
export const remove = async (req: Request, res: Response) => {
  await service.remove(String(req.params.id), req.user.email);
  res.json({ message: "Batch deleted" });
};
export const changeStatus = async (req: Request, res: Response) => {
  res.json(await service.changeStatus(String(req.params.id), req.body.status, req.user.email));
};