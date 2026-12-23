import express from 'express';
import bcrypt from 'bcryptjs';
import { type RequestWithUser } from '../types/index.ts';
import { 
    deleteUserById, fetchUserById, unfollowUserSystemByDeletedUser, updateUserDetails, updateUserPassword
} from '../services/userServices.ts';
import { deletePostsByUserId } from '../services/PostService.ts';
import { deleteCommentsByUserId } from '../services/commentRepository.ts';
import { deleteNotificationsByUserId } from '../services/notificationService.ts';
import { deleteChatsByUserId } from '../services/conversationService.ts';
import { revokeAllSessions } from '../services/sessionService.ts';
import { canViewUserContent } from "../services/relationshipService.ts";

export const getUserDetails = async (req: RequestWithUser, res: express.Response) => {
    const requestedId = typeof req.params.id === "string" ? req.params.id : undefined;
    const auth = req?.user;

    const userId = requestedId || auth?.id;

    if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }

    const user = await fetchUserById(userId);

    if (!user) {
        return res.status(404).json({ success: false, msg: "User does not exist." });
    }

    if (requestedId && !(await canViewUserContent(userId, String(auth?.id || "")))) {
        return res.status(404).json({ success: false, message: "User does not exist." });
    }

    let data = {
        status: "success",
        message: "Profile retrieved successfully",
        user: {
            id: user.id,
            fullName: user.first_name + ' ' + user.last_name,
            email: requestedId ? undefined : user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            username: user.username,
            avatar: user.avatar,
            bio: user.bio,
        },
    }

    res.status(200).json(data);
}

export const updateUserProfile = async (req: RequestWithUser, res: express.Response) => {
    const auth = req?.user
    
    const user = await fetchUserById(auth?.id)

    if(!user) {
        return res.status(404).json({ message: 'User not found' })
    }

    const { first_name, last_name, email, bio, username } = req.body;

    const updatedUser = await updateUserDetails(user?.id, {
        first_name: first_name,
        last_name: last_name,
        email: email,
        username: username,
        bio: bio || user?.bio,
        isPrivate: typeof (req.body as any).isPrivate === "boolean" ? (req.body as any).isPrivate : user?.isPrivate,
    })

    let data = {
        user: {
            id: updatedUser?.id,
            fullName: updatedUser?.first_name + ' ' + updatedUser?.last_name,
            email: updatedUser?.email,
            first_name: updatedUser?.first_name,
            last_name: updatedUser?.last_name,
            username: updatedUser?.username,
            avatar: updatedUser?.avatar,
            bio: updatedUser?.bio,
        },
        status: "success",
        message: "Profile updated successfully",
    };
    res.status(201).json(data);
}

export const changePassword = async (req: RequestWithUser, res: express.Response) => {
    const auth = req.user;

    const user = await fetchUserById(auth?.id)

    if(!user) {
        return res.status(404).json({ message: 'User not found' })
    }
    
    const { current_password, password } = req.body;

    const currentPasswordMatches = await bcrypt.compare(current_password, user.password);
    if (!currentPasswordMatches) {
        return res.status(400).json({ success: false, message: "Current password is incorrect" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await updateUserPassword(user._id, { password: hashedPassword })
    await revokeAllSessions(user.id);

    let data = {
        status: "success",
        message: "Password changed successfully",
    };
    res.status(201).json(data);
}

export const deleteProfile = async (req: RequestWithUser, res: express.Response) => {

    const userId = req.user.id;
    const { password } = req.body;

    // Get current user
    const user = await fetchUserById(userId);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
        return res.status(400).json({
            success: false,
            message: "Incorrect password"
        });
    }

    await Promise.all([
        // Delete user's posts
        deletePostsByUserId(user.id),

        // Delete user's comments
        deleteCommentsByUserId(user.id),

        // Delete user's notifications
        deleteNotificationsByUserId(user.id),

        // Delete user's chats and conversations
        deleteChatsByUserId(user.id),
        revokeAllSessions(user.id),

        unfollowUserSystemByDeletedUser(userId),

        // Delete user
        deleteUserById(userId)
    ]);


    res.cookie('token', '', {
        expires: new Date(Date.now()),
        httpOnly: true,
    });

    res.status(200).json({
        success: true,
        message: "Account deleted successfully"
    });

};