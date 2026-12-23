import type express from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/index.ts";
import { User } from "../models/user.ts";

export const optionalAuth = async (req: express.Request | any, res: express.Response, next: express.NextFunction) => {
  const authorization = req.headers.authorization;
  if (!authorization) return next();
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Invalid authorization header" });
  }

  try {
    const decoded = jwt.verify(authorization.slice(7), JWT_SECRET) as { id?: string };
    if (!decoded.id) return res.status(401).json({ message: "Invalid authentication token" });
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return res.status(401).json({ message: "User account no longer exists" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid authentication token" });
  }
};