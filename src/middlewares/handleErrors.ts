import express from "express";
import { isProduction } from "../config/index.ts";
import { logger } from "../config/logger.ts";


export const handleUnknownRoute = (req: express.Request, res: express.Response) => {
  const requestLogger = (req as any).log || logger;
  requestLogger.warn({ url: req.originalUrl }, "Unknown route");

  res.status(404).json({
    success: false,
    message: `Can't find ${req.originalUrl} on this server!`
  });
};

export const handleError = (err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (res.headersSent) {
    return;
  }

  const requestLogger = (req as any).log || logger;
  requestLogger.error({ err }, "Request failed");

  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e: any) => e.message);
    return res.status(400).json({ success: false, message: "Validation failed", errors });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({ success: false, message: `${field} already in use` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request payload is too large" });
  }

  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    success: false,
    message: status >= 500 && isProduction ? "Internal Server Error" : (err.message || "Server error"),
  });
};