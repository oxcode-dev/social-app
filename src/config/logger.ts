import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";
export const isTestEnvironment = process.env.NODE_ENV === "test" || process.env.VITEST === "true";

const isTest = isTestEnvironment;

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
      "res.headers.set-cookie",
      "set-cookie",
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
