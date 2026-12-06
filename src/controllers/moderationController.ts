import express from "express";
import { Block, Mute, Report } from "../models/moderation.ts";
import { User } from "../models/user.ts";

export const blockUser = async (req: express.Request | any, res: express.Response) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ success: false, message: "You cannot block yourself" });
  }

  await Block.findOneAndUpdate(
    { blocker: req.user.id, blocked: req.params.id },
    { $setOnInsert: { blocker: req.user.id, blocked: req.params.id } },
    { upsert: true, new: true }
  );

  await User.findByIdAndUpdate(req.user.id, { $pull: { followings: req.params.id } });
  await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.user.id } });

  res.status(200).json({ success: true, message: "User blocked" });
};

export const unblockUser = async (req: express.Request | any, res: express.Response) => {
  await Block.findOneAndDelete({ blocker: req.user.id, blocked: req.params.id });
  res.status(200).json({ success: true, message: "User unblocked" });
};

export const muteUser = async (req: express.Request | any, res: express.Response) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ success: false, message: "You cannot mute yourself" });
  }

  await Mute.findOneAndUpdate(
    { muter: req.user.id, muted: req.params.id },
    { $setOnInsert: { muter: req.user.id, muted: req.params.id } },
    { upsert: true, new: true }
  );

  res.status(200).json({ success: true, message: "User muted" });
};

export const unmuteUser = async (req: express.Request | any, res: express.Response) => {
  await Mute.findOneAndDelete({ muter: req.user.id, muted: req.params.id });
  res.status(200).json({ success: true, message: "User unmuted" });
};

export const createReport = async (req: express.Request | any, res: express.Response) => {
  const { targetType, targetId, reason } = req.body;

  if (!["post", "comment", "user"].includes(targetType) || !targetId || !reason?.trim()) {
    return res.status(400).json({ success: false, message: "targetType, targetId and reason are required" });
  }

  try {
    await Report.create({
      reporter: req.user.id,
      targetType,
      targetId,
      reason: reason.trim(),
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "You already reported this item" });
    }
    throw error;
  }

  res.status(201).json({ success: true, message: "Report submitted" });
};
