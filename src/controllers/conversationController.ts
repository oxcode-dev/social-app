import express from "express"
import {
    deleteConversationById, fetchAllConversations, fetchConversationChats, fetchConversationById, storeMessage, 
    deleteChatById,
    markConversationChatsAsRead
} from "../services/conversationService.ts";
import { createNotification } from "../services/notificationService.ts";

export const sendMessage = async (req: any, res: express.Response) => {
    const auth = req?.user;
    const { recipient, text } = req.body;

    if (!recipient || typeof text !== "string" || !text.trim() || text.length > 5000) {
        return res.status(400).json({ success: false, message: "Recipient and text (1-5000 characters) are required." });
    }

    const chat = await storeMessage(auth.id, recipient, text.trim());
    req.app.get("io").to(`user:${recipient}`).emit("receive-message", chat);

    await createNotification({
        io: req.app.get("io"),
        recipient,
        sender: auth.id,
        type: "CHAT",
        post: null,
        chat: chat._id,
        comment: null,
        message: `${auth.username} sent you a chat.`
    });

    res.status(201).json({ success: true, message: "Message sent", chat });
}

export const getConversations = async (req: any, res: express.Response) => {
    const auth = req?.user;

    const conversations = await fetchAllConversations(auth?._id);

    res.status(200).json({
        success: true,
        conversations
    });
}

export const getConversationById = async (req: express.Request | any, res: express.Response) => {
    const conversationId = req.params.conversationId as string;

    const conversation = await fetchConversationById(conversationId, req.user.id);

    if (!conversation) {
        return res.status(404).json({ success: false, message: "Conversation not found or access denied" });
    }

    res.status(200).json({
        conversation,
        recipients: conversation.recipients,
        status: "success",
        message: "Conversation fetched successfully!!!",
    });
}

export const deleteConversation = async (req: any, res: express.Response) => {
    const auth = req?.user;
    const conversationId = req.params.conversationId as string;

    const deleted = await deleteConversationById(conversationId, auth.id);

    if (!deleted) {
        return res.status(404).json({ success: false, message: "Conversation not found or access denied" });
    }

    res.status(200).json({
        success: true,
        message: "Conversation deleted successfully",
    });
}

export const getConversationChats = async (req: any, res: express.Response) => {
    const conversation = await fetchConversationById(req.params.conversationId, req.user.id);

    if (!conversation) {
        return res.status(404).json({ success: false, message: "Conversation not found or access denied" });
    }

    const messages = await fetchConversationChats(req.params.conversationId);

    res.status(200).json({
        success: true,
        messages,
        message: "Conversation chats fetched successfully"
    });
}

export const deleteChat = async (req: express.Request | any, res: express.Response) => {
    const chatId = req.params.chatId as string;

    const deleted = await deleteChatById(chatId, req.user.id);

    if (!deleted) {
        return res.status(404).json({ success: false, message: "Chat not found or access denied" });
    }

    res.status(200).json({
        success: true,
        message: "Chats deleted successfully"
    });
}

export const markAsRead = async (req: express.Request | any, res: express.Response) => {
    const conversationId = req.params.conversationId as string;
    const auth = req?.user;

    const conversation = await fetchConversationById(conversationId, auth.id);
    if (!conversation) {
        return res.status(404).json({ success: false, message: "Conversation not found or access denied" });
    }

    await markConversationChatsAsRead(conversationId, auth.id);

    res.json({
        success: true,
        message: "Chats marked as read successfully"
    });
}

export const readChat = async (req: express.Request, res: express.Response) => {

}
