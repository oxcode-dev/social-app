import express from 'express';
import { User } from '../models/user.ts';
import { type RequestWithUser, type PaginationType } from '../types/index.ts';

export const getAllUsers = async (_req: any, res: express.Response) => {

    const users = await User.find()
        .select("first_name last_name username avatar bio email");

    res.status(200).json({
        users,
        message: 'Users fetched succesfully!'
    });
}

export const searchUsers = async (req: any, res: express.Response) => {

    const searchQuery = String(req.query?.search || '').trim();

    if (!searchQuery) {
        return res.status(400).json({ msg: "Please enter a search query." });
    }

    const safeSearchTerm = searchQuery.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(safeSearchTerm, 'i');

    const users = await User.find({
        $or: [
            { username: { $regex: regex } },
            { first_name: { $regex: regex } },
            { last_name: { $regex: regex } },
        ]
    })
        .select("first_name last_name username avatar bio")
        .limit(50);

    res.status(200).json({
        users,
        message: 'Users fetched succesfully!'
    });
}

export const getSuggestedUsers = async (req: any, res: express.Response) => {

    const { page, limit, skip } = req as PaginationType;

    const excludedUsers = [...req.user.followings, req.user._id];

    const totalCount = await User.countDocuments({
        _id: { $nin: excludedUsers },
    })

    const users = await User.find({
            _id: { $nin: excludedUsers },
        })
        .select("first_name last_name username avatar bio")
        .sort({ followersCount: -1 })
        .skip(skip)
        .limit(limit);

    return res.json({
        status: "success",
        users,
        message: "Suggested users retrieved successfully!!!",
        metadata: {
            page: page,
            perPage: limit,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
        }
    });
}