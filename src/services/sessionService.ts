import crypto from "crypto";
import { v4 as uuid } from "uuid";
import { Session } from "../models/session.ts";

export const hashRefreshToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const createSession = async (
  userId: string,
  refreshToken: string,
  metadata: { userAgent?: string; ipAddress?: string } = {}
) => {
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  return Session.create({
    user: userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    familyId: uuid(),
    userAgent: metadata.userAgent,
    ipAddress: metadata.ipAddress,
    expiresAt,
  });
};

export const findActiveSession = async (refreshToken: string) => {
  const hash = hashRefreshToken(refreshToken);
  return Session.findOne({
    refreshTokenHash: hash,
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  });
};

export const rotateSession = async (
  refreshToken: string,
  nextRefreshToken: string,
  metadata: { userAgent?: string; ipAddress?: string } = {}
) => {
  const current = await findActiveSession(refreshToken);
  if (!current) return null;

  current.revokedAt = new Date();
  await current.save();

  return Session.create({
    user: current.user,
    refreshTokenHash: hashRefreshToken(nextRefreshToken),
    familyId: current.familyId,
    userAgent: metadata.userAgent || current.userAgent,
    ipAddress: metadata.ipAddress || current.ipAddress,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
};

export const revokeSession = async (refreshToken: string) => {
  const hash = hashRefreshToken(refreshToken);
  await Session.updateOne(
    { refreshTokenHash: hash, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } }
  );
};

export const revokeAllSessions = async (userId: string) => {
  await Session.updateMany(
    { user: userId, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } }
  );
};
