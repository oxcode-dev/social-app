import type { Server, Socket } from 'socket.io';
import { logger } from './logger.ts';
import { storeMessage } from "../services/conversationService.ts";
import { createNotification } from "../services/notificationService.ts";

export const SocketServer = (socket: Socket, io: Server) => {
    const userId = String(socket.data.userId);
    socket.join(`user:${userId}`);
    logger.info({ socketId: socket.id, userId }, "Authenticated socket connected");

    socket.on("send-message", async (data: unknown, acknowledge?: (result: unknown) => void) => {
        try {
            if (!data || typeof data !== "object") {
                acknowledge?.({ success: false, message: "Invalid message payload" });
                return;
            }

            const { recipientId, content } = data as { recipientId?: unknown; content?: unknown };
            if (typeof recipientId !== "string" || typeof content !== "string" || !content.trim() || content.length > 5000) {
                acknowledge?.({ success: false, message: "recipientId and content (1-5000 characters) are required" });
                return;
            }

            const chat = await storeMessage(userId, recipientId, content.trim());
            io.to(`user:${recipientId}`).emit("receive-message", chat);
            await createNotification({
                io,
                recipient: recipientId,
                sender: userId,
                type: "CHAT",
                post: null,
                comment: null,
                chat: String(chat._id),
                message: "You received a new message.",
            });
            acknowledge?.({ success: true, message: chat });
        } catch (error) {
            logger.warn({ err: error, userId }, "Socket message rejected");
            acknowledge?.({ success: false, message: "Message could not be sent" });
        }
    });

    socket.on("disconnect", () => {
        logger.info({ socketId: socket.id, userId }, "Socket disconnected");
    });
};