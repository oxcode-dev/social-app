import mongoose, { Schema } from "mongoose";

const relationshipSchema = new Schema(
  {
    blocker: { type: Schema.Types.ObjectId, ref: "social_user", required: true, index: true },
    blocked: { type: Schema.Types.ObjectId, ref: "social_user", required: true, index: true },
  },
  { timestamps: true }
);
relationshipSchema.index({ blocker: 1, blocked: 1 }, { unique: true });
export const Block = mongoose.model("social_blocks", relationshipSchema);

const muteSchema = new Schema(
  {
    muter: { type: Schema.Types.ObjectId, ref: "social_user", required: true, index: true },
    muted: { type: Schema.Types.ObjectId, ref: "social_user", required: true, index: true },
  },
  { timestamps: true }
);
muteSchema.index({ muter: 1, muted: 1 }, { unique: true });
export const Mute = mongoose.model("social_mutes", muteSchema);

const reportSchema = new Schema(
  {
    reporter: { type: Schema.Types.ObjectId, ref: "social_user", required: true, index: true },
    targetType: { type: String, enum: ["post", "comment", "user"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: ["open", "reviewing", "resolved", "dismissed"], default: "open", index: true },
  },
  { timestamps: true }
);
reportSchema.index({ reporter: 1, targetType: 1, targetId: 1 }, { unique: true });
export const Report = mongoose.model("social_reports", reportSchema);
