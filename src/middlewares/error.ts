import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/AppError.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500, message = "Something went wrong";
  if (err instanceof AppError) ({ status, message } = err);
  else if (err.name === "ValidationError") { status = 400; message = err.message; }
  else if (err.name === "CastError") { status = 404; message = "Not found"; }
  else if (err.code === 11000) { status = 409; message = "Already exists"; }
  else console.error(err);
  res.status(status).json({ message });
};