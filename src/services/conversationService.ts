import { Chat } from "../models/chat.ts";
import { Conversation } from "../models/conversation.ts";
import { User } from "../models/user.ts";
import { usersAreBlocked } from "./relationshipService.ts";

export const storeMessage = async (userId: string, recipientId: string, text: string) => {
    if (userId === recipientId) {
        throw Object.assign(new Error("You cannot message yourself"), { statusCode: 400 });
    }
    if (!(await User.exists({ _id: recipientId })) || await usersAreBlocked(userId, recipientId)) {
        throw Object.assign(new Error("Recipient not found"), { statusCode: 404 });
    }
    const participantKey = [userId, recipientId].sort().join(":");
    let conversation = await Conversation.findOneAndUpdate(
        {
            $or: [
                { participantKey },
                { recipients: [userId, recipientId] },
                { recipients: [recipientId, userId] },
            ],
        },
        { $set: { participantKey, latestMessage: text, lastActivity: new Date() } },
        { returnDocument: "after" }
    );

    if (!conversation) {
        try {
            conversation = await Conversation.findOneAndUpdate(
            { participantKey },
            {
                $set: { latestMessage: text, lastActivity: new Date() },
                $setOnInsert: { recipients: [userId, recipientId], participantKey },
            },
            { returnDocument: "after", upsert: true }
            );
        } catch (error: any) {
            if (error.code !== 11000) throw error;
            conversation = await Conversation.findOneAndUpdate(
                { participantKey },
                { $set: { latestMessage: text, lastActivity: new Date() } },
                { returnDocument: "after" }
            );
            if (!conversation) throw error;
        }
    }

    if (!conversation) {
        throw new Error("Conversation could not be created");
    }

    const chat = new Chat({
        conversation: conversation._id,
        sender: userId,
        receiver: recipientId,
        content: text,
    });

    await chat.save();

    return chat;
}

export const fetchAllConversations = async (userId: string) => {
    return await Conversation.find({
        recipients: {
            $in: [userId]
        }
    })
    .populate({
        path: "recipients",
        select: "username id first_name last_name avatar",
        options: { limit: 2 }
    })
    .sort({
        lastActivity: -1
    })
    .exec();
}

export const fetchConversationById = async (conversationId: string, userId?: string) => {
    const filter: any = { _id: conversationId };
    if (userId) {
        filter.recipients = userId;
    }

    return await Conversation.findOne(filter)
        .populate("recipients", "username avatar first_name last_name avatar")
        .sort({ lastActivity: -1 })
        .exec();
}

export const fetchConversationChats = async (conversationId: string) => {
    return await Chat.find({
        conversation: conversationId
    })
    .populate("receiver", "username avatar first_name last_name avatar")
    .populate("sender", "username avatar first_name last_name avatar");
}

export const deleteConversationById = async(conversationId: string, userId: string) => {
    const conversation = await Conversation.findOneAndDelete({
        _id: conversationId,
        recipients: userId,
    });

    if (!conversation) {
        return null;
    }

    await Chat.deleteMany({ conversation: conversationId });
    return conversation;
}

export const deleteChatById = async(chatId: string, userId: string) => {
    return await Chat.findOneAndDelete({
        _id: chatId,
        sender: userId,
    })
}

export const markConversationChatsAsRead = async (conversationId: string, userId: string) => {
    await Chat.updateMany(
        {
            conversation: conversationId,
            sender: { $ne: userId },
            isRead: false
        },
        {
            isRead: true
        }
    );
}

export const deleteChatsByUserId = async (userId: string) => {
    await Promise.all([
        Chat.deleteMany({
            $or: [{ sender: userId }, { receiver: userId }]
        }),
        Conversation.deleteMany({
            recipients: userId
        })
    ])
}