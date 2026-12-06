import express from 'express';
import { fetchUserAndFollowingsById, fetchUserById, fetchUserByIdAndFollowerId, followUserSystem, unfollowUserSystem } from "../services/userServices.ts";
import { type RequestWithUser } from '../types/index.ts';
import { createNotification } from '../services/notificationService.ts';

export const followUser = async (req: RequestWithUser, res: express.Response) => {
    const auth = req?.user;
    const userIdToFollow = String(req?.params?.id || '');

    if (userIdToFollow === auth?.id) {
        return res.status(400).json({ msg: "You cannot follow yourself." });
    }

    const targetUser = await fetchUserById(userIdToFollow);

    if (!targetUser) {
        return res.status(404).json({ msg: "User not found." });
    }

    const alreadyFollowing = await fetchUserByIdAndFollowerId(userIdToFollow, auth?.id);

    if (alreadyFollowing.length > 0) {
        return res.status(409).json({ msg: "You are already following this user." });
    }

    await followUserSystem(userIdToFollow, auth?.id);

    await createNotification({
        io: true,
        recipient: userIdToFollow,
        sender: auth?._id,
        type: "FOLLOW",
        post: null,
        comment: null,
        chat: null,
        message: `${auth?.username} started following you.`
    });

    res.json({
        status: 'success',
        message: 'User followed successful'
    });
}

export const unfollowUser = async (req: RequestWithUser, res: express.Response) => {
    const auth = req?.user;
    const userIdToUnfollow = String(req?.params?.id || '');

    await unfollowUserSystem(userIdToUnfollow, auth?.id);

    res.json({
        status: 'success',
        message: 'User unfollowed successful'
    });
}

export const getUserFollowers = async (req: any, res: express.Response) => {
    const user_id = req.params.id

    const user = await fetchUserAndFollowingsById(user_id)

    if (!user) {
        res.status(400).json({ msg: "User does not exist." });
    }

    let data = {
        status: "success",
        message: "User followers retrieved successfully",
        followers: user?.followers || [],
        totalFollowers: user?.followers?.length || 0,
    }

    res.status(200).json(data);
}

export const getUserFollowings = async (req: any, res: express.Response) => {
    const user_id = req.params.id

    const user = await fetchUserAndFollowingsById(user_id);

    if (!user) {
        res.status(400).json({ msg: "User does not exist." });
    }

    let data = {
        status: "success",
        message: "User followings retrieved successfully",
        followings: user?.followings || [],
        totalFollowings: user?.followings?.length || 0,
    }

    res.status(200).json(data);
}