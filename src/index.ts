import express, { type Application } from "express";
import connectDB from "./config/DB.ts";
import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import routes from "./routes/index.ts";
import rateLimiter from "express-rate-limit";
import http from "http";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import { pinoHttp } from "pino-http";
import { randomUUID } from "crypto";
import { SocketServer } from "./config/socket.ts";
import { Server } from "socket.io";
import { pathToFileURL } from "url";
import { handleError, handleUnknownRoute } from "./middlewares/handleErrors.ts";
import { logger, isTestEnvironment } from "./config/logger.ts";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./config/index.ts";
import { User } from "./models/user.ts";
import mongoose from "mongoose";
import { httpRequestDuration } from "./config/metrics.ts";
import { closeRedis } from "./config/redis.ts";

const app: Application = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: (process.env.CLIENT_URL || "http://localhost:3000").split(','),
    credentials: true,
  },
});

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (typeof token !== "string" || !token) {
    return next(new Error("Authentication required"));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id?: string };
    if (!decoded.id || !(await User.exists({ _id: decoded.id }))) {
      return next(new Error("Invalid authentication token"));
    }
    socket.data.userId = decoded.id;
    next();
  } catch {
    next(new Error("Invalid authentication token"));
  }
});

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.set("io", io);

app.use(pinoHttp({
  logger,
  genReqId(req, res) {
    const incoming = req.headers["x-request-id"];
    const requestId = typeof incoming === "string" && incoming.trim()
      ? incoming.trim()
      : randomUUID();

    res.setHeader("x-request-id", requestId);
    return requestId;
  },
  customLogLevel(_req, res, err) {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  customSuccessMessage(req, res) {
    return `${req.method} ${req.url} completed`;
  },
  customErrorMessage(req, res, err) {
    return `${req.method} ${req.url} failed: ${err.message}`;
  },
  quietReqLogger: true,
  autoLogging: !isTestEnvironment,
}));

app.use((req, res, next) => {
  const startedAt = process.hrtime.bigint();
  res.once("finish", () => {
    const durationSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
    const route = (req.route as { path?: string } | undefined)?.path || "unmatched";
    httpRequestDuration.observe({ method: req.method, route, status_code: String(res.statusCode) }, durationSeconds);
  });
  next();
});

app.use(compression());
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(bodyParser.json({ limit: "1mb" }));
app.use(bodyParser.urlencoded({ extended: false, limit: "1mb" }));

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(',')
  .map((origin) => origin.trim());

app.use(cors({
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept"],
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Origin not allowed by CORS"));
    }
  },
}));

app.use(rateLimiter({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/health",
}));

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", uptime: process.uptime() });
});

app.get("/readyz", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({
    status: ready ? "ready" : "not-ready",
    dependencies: { mongodb: ready ? "connected" : "disconnected" },
  });
});

app.use("/uploads", express.static("uploads", { maxAge: "7d", immutable: true }));

routes(app);
app.use(handleUnknownRoute);
app.use(handleError);

io.on("connection", (socket) => {
  SocketServer(socket, io);
});

export const startServer = async () => {
  await connectDB();

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Graceful shutdown started");
    await new Promise<void>((resolve) => io.close(() => resolve()));
    await Promise.all([mongoose.disconnect(), closeRedis()]);
    process.exit(0);
  };
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));

  const PORT: number = Number(process.env.PORT) || 8888;
  return httpServer.listen(PORT, "0.0.0.0", () => {
    logger.info(`🟢 Server running on port ${PORT}`);
  });

  // console.log(`WebSocket Server is running on ${baseUrl.replace('http', 'ws')}/ws`);
};

const isDirectRun = process.argv[1]
  ? import.meta.url === pathToFileURL(process.argv[1]).href
  : false;

if (isDirectRun) {
  startServer().catch((error) => {
    logger.error({ err: error }, "Failed to start server");
    process.exitCode = 1;
  });
}

export { httpServer, io };
export default app;








