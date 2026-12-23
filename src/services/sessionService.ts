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

  const data: any = {
    user: userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    familyId: uuid(),
    expiresAt,
  };

  if (metadata.userAgent) data.userAgent = metadata.userAgent;
  if (metadata.ipAddress) data.ipAddress = metadata.ipAddress;

  return Session.create(data);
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
  const hash = hashRefreshToken(refreshToken);
  const current = await Session.findOneAndUpdate(
    {
      refreshTokenHash: hash,
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    { $set: { revokedAt: new Date() } },
    { returnDocument: "before" }
  );

  if (!current) {
    const replayed = await Session.findOne({ refreshTokenHash: hash, revokedAt: { $exists: true } });
    if (replayed) {
      await Session.updateMany(
        { familyId: replayed.familyId, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } }
      );
    }
    return null;
  }

  const data: any = {
    user: current.user,
    refreshTokenHash: hashRefreshToken(nextRefreshToken),
    familyId: current.familyId,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  };

  const userAgent = metadata.userAgent || current.userAgent;
  const ipAddress = metadata.ipAddress || current.ipAddress;
  if (userAgent) data.userAgent = userAgent;
  if (ipAddress) data.ipAddress = ipAddress;

  return Session.create(data);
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
