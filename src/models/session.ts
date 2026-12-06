import mongoose, { Schema } from "mongoose";

export interface IUserSession {
  user: mongoose.Types.ObjectId;
  refreshTokenHash: string;
  familyId: string;
  userAgent?: string;
  ipAddress?: string;
  revokedAt?: Date;
  expiresAt: Date;
}

const sessionSchema = new Schema<IUserSession>(
  {
    user: { type: Schema.Types.ObjectId, ref: "social_user", required: true, index: true },
    refreshTokenHash: { type: String, required: true, unique: true },
    familyId: { type: String, required: true, index: true },
    userAgent: { type: String },
    ipAddress: { type: String },
    revokedAt: { type: Date },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model<IUserSession>("social_sessions", sessionSchema);
