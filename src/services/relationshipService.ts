import { Block, Mute } from "../models/moderation.ts";
import { User } from "../models/user.ts";

export const usersAreBlocked = async (firstUserId: string, secondUserId: string) => {
  if (!firstUserId || !secondUserId) return false;
  return Boolean(await Block.exists({
    $or: [
      { blocker: firstUserId, blocked: secondUserId },
      { blocker: secondUserId, blocked: firstUserId },
    ],
  }));
};

export const getVisibleFeedAuthorIds = async (userId: string, includePublic = false) => {
  const user = await User.findById(userId).select("followings");
  if (!user) return [];

  const candidateIds = new Set([userId, ...user.followings.map((id) => id.toString())]);
  if (includePublic) {
    const publicUsers = await User.find({ isPrivate: false }).select("_id").lean();
    for (const publicUser of publicUsers) candidateIds.add(publicUser._id.toString());
  }
  const visibleCandidates = [...candidateIds];
  const blocked = await Block.find({
    $or: [
      { blocker: userId, blocked: { $in: visibleCandidates } },
      { blocked: userId, blocker: { $in: visibleCandidates } },
    ],
  }).select("blocker blocked");
  const hiddenIds = new Set<string>();
  for (const relation of blocked) {
    hiddenIds.add(relation.blocker.toString() === userId ? relation.blocked.toString() : relation.blocker.toString());
  }

  const muted = await Mute.find({ muter: userId, muted: { $in: visibleCandidates } }).select("muted");
  for (const relation of muted) hiddenIds.add(relation.muted.toString());

  return visibleCandidates.filter((id) => id === userId || !hiddenIds.has(id));
};

export const canViewUserContent = async (authorId: string, viewerId: string) => {
  if (authorId === viewerId) return true;
  if (await usersAreBlocked(authorId, viewerId)) return false;

  const author = await User.findById(authorId).select("isPrivate");
  if (!author) return false;
  if (!author.isPrivate) return true;

  return Boolean(await User.exists({ _id: authorId, followers: viewerId }));
};