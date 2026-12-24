import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { User } from "../modules/user/user.model.js";
import { AppError } from "../utils/AppError.js";
declare global {
  namespace Express { interface Request { user?: any } }
}

let jwks: ReturnType<typeof createRemoteJWKSet>;

export const verifyToken: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new AppError(401, "Unauthorized");
  jwks ??= createRemoteJWKSet(new URL("/api/auth/jwks", process.env.CLIENT_URL));
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: process.env.CLIENT_URL, audience: process.env.CLIENT_URL,
    });
    req.user = { email: payload.email };
  } catch {
    throw new AppError(401, "Unauthorized");
  }
  next();
};

const requireRole = (role: string | string[]): RequestHandler => async (req, _res, next) => {
  const email = req.user.email;
  const user = await User.findOne({ email }).lean();
  const roles = Array.isArray(role) ? role : [role];
  if (!user || !user.role || !roles.includes(user.role))
    throw new AppError(403, "Forbidden");
  req.user = user;
  next();
};

export const verifyUser = requireRole("user");
export const verifyOperator = requireRole("operator");
export const verifyAdmin = requireRole("admin");
export const verifyStaff = requireRole(["operator", "admin"]);

export const verifiedOnly: RequestHandler = (req, _res, next) => {
  if (!req.user.isVerified) throw new AppError(403, "Your account is not verified yet");
  next();
};