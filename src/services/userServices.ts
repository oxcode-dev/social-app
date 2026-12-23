import { User } from "../models/user.ts";
import type { IUser } from "../types/index.ts";


export const fetchUserByEmail = async (email: string) => {
    return await User.findOne({ email });
}

export const fetchUserByEmailOrUsername = async (email: string, username: string) => {
    return await User.find({ $or: [{ email: email }, { username: username }] });
}

export const fetchUserByEmailForAuth = async (email: string) => {
    return await User.findOne({ email }).select('+password');
}

export const fetchUserById = async (id: string) => {
    return await User.findById(id).select('+password');
}

export const updateUserPassword = async (id: string, userData: Pick<IUser, 'password'>) => {
    return await User.findByIdAndUpdate(id, userData, { returnDocument: "after" });
} 

export const updateUserDetails = async (id: string, userData: Partial<IUser>) => {
    return await User.findByIdAndUpdate(id, userData, { returnDocument: "after" });
}

export const storeUser = async (user: Omit<IUser, '_id' | 'id' |'posts' | 'saved' | 'followers' | 'followings'>) => {

    const newUser = new User(user);

    return await newUser.save();
}

export const fetchUserByIdAndFollowerId = async (userId: string, followerId: string) => {
    return await User.find({
        _id: userId,
        followers: followerId,
    });
}


export const followUserSystem = async (userIdToFollow: string, followerId: string) => {
    await Promise.all([
        User.findByIdAndUpdate(
            userIdToFollow,
            { $addToSet: { followers: followerId } }
        ),
        User.findByIdAndUpdate(
            followerId,
            { $addToSet: { followings: userIdToFollow } }
        ),
    ]);
}

export const unfollowUserSystem = async (userIdToUnfollow: string, followerId: string) => {
    await Promise.all([
        User.findByIdAndUpdate(
            userIdToUnfollow,
            { $pull: { followers: followerId } }
        ),
        User.findByIdAndUpdate(
            followerId,
            { $pull: { followings: userIdToUnfollow } }
        ),
    ]);
}

export const fetchUserAndFollowingsById = async (userId: string) => {
    return await User.findById(userId)
        .populate({
            path: "followings",
            select: "username id first_name last_name avatar",
        })
        .populate({
            path: "followers",
            select: "username id first_name last_name avatar",
        })
}

export const unfollowUserSystemByDeletedUser = async (userId: string) => {
    await Promise.all([
        User.updateMany(
            { followers: userId },
            { $pull: { followers: userId } }
        ),
        User.updateMany(
            { followings: userId },
            { $pull: { followings: userId } }
        ),
        User.updateMany(
            { saved: { $exists: true } },
            { $pull: { saved: null } }
        )
    ]);
}

export const deleteUserById = async (userId: string) => {
    return await User.findByIdAndDelete(userId);
}

export const deleteAllUsers = async () => {
    await User.deleteMany({});
}