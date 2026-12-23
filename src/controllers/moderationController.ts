import express from "express";
import { Block, Mute, Report } from "../models/moderation.ts";
import { User } from "../models/user.ts";
import { Post } from "../models/post.ts";
import { Comment } from "../models/comment.ts";

export const blockUser = async (req: express.Request | any, res: express.Response) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ success: false, message: "You cannot block yourself" });
  }

  await Block.findOneAndUpdate(
    { blocker: req.user.id, blocked: req.params.id },
    { $setOnInsert: { blocker: req.user.id, blocked: req.params.id } },
    { upsert: true, returnDocument: "after" }
  );

  await User.findByIdAndUpdate(req.user.id, { $pull: { followings: req.params.id } });
  await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.user.id } });
  await User.findByIdAndUpdate(req.user.id, { $pull: { followers: req.params.id, followRequests: req.params.id } });
  await User.findByIdAndUpdate(req.params.id, { $pull: { followings: req.user.id, followRequests: req.user.id } });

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
    { upsert: true, returnDocument: "after" }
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

  const targetExists = targetType === "post"
    ? await Post.exists({ _id: targetId })
    : targetType === "comment"
      ? await Comment.exists({ _id: targetId })
      : await User.exists({ _id: targetId });
  if (!targetExists) {
    return res.status(404).json({ success: false, message: "Reported item not found" });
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

export const listReports = async (req: express.Request | any, res: express.Response) => {
  const status = req.query.status;
  const allowedStatuses = ["open", "reviewing", "resolved", "dismissed"];
  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid report status" });
  }
  const reports = await Report.find(status ? { status } : {})
    .populate("reporter", "username avatar")
    .sort({ createdAt: 1 })
    .limit(100);
  res.status(200).json({ success: true, reports });
};

export const updateReportStatus = async (req: express.Request | any, res: express.Response) => {
  const { status } = req.body;
  if (!["reviewing", "resolved", "dismissed"].includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid report status" });
  }
  const report = await Report.findByIdAndUpdate(
    req.params.reportId,
    { status },
    { returnDocument: "after", runValidators: true }
  );
  if (!report) {
    return res.status(404).json({ success: false, message: "Report not found" });
  }
  res.status(200).json({ success: true, report });
};
