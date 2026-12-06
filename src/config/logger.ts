import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test" || process.env.VITEST === "true";

export const logger = pino({
  name: "social-node",
  level: process.env.LOG_LEVEL || (isProduction ? "info" : "debug"),
  base: {
    service: "social-node",
    environment: process.env.NODE_ENV || "development",
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "authorization",
      "password",
      "confirm_password",
      "new_password",
      "refresh_token",
      "access_token",
      "token",
    ],
    censor: "[REDACTED]",
  },
  serializers: {
    err: pino.stdSerializers.err,
  },
  ...(!isProduction && !isTest
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            singleLine: false,
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
});
