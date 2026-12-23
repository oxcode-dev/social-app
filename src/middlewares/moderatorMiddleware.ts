import type express from "express";

export const moderatorOnly = (req: express.Request | any, res: express.Response, next: express.NextFunction) => {
  if (!["admin", "moderator"].includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: "Moderator access required" });
  }
  next();
};