import { describe, expect, it } from "vitest";
import {
    authDelete,
    authGet,
    authPost,
    registerTestUser,
} from "../helpers/social.ts";

describe("Conversations", () => {
    it("creates a conversation and retrieves conversations", async () => {
        const sender = await registerTestUser("sender");
        const receiver = await registerTestUser("receiver");

        const sent = await authPost(sender.token, "/api/conversations", {
            recipient: receiver.user.id,
            text: "Hello from the test",
        });

        expect(sent.status).toBe(201);

        const conversations = await authGet(sender.token, "/api/conversations");
        expect(conversations.status).toBe(200);
        expect(conversations.body.conversations).toHaveLength(1);

        const conversationId = conversations.body.conversations[0]._id;

        const chats = await authGet(sender.token, `/api/conversations/${conversationId}/chats`);
        expect(chats.status).toBe(200);
        expect(chats.body.messages).toHaveLength(1);
    });

    it("rejects empty messages", async () => {
        const sender = await registerTestUser("emptysender");
        const receiver = await registerTestUser("emptyreceiver");

        const response = await authPost(sender.token, "/api/conversations", {
            recipient: receiver.user.id,
            text: "   ",
        });

        expect(response.status).toBe(400);
    });

    it("marks conversation chats as read for a participant", async () => {
        const sender = await registerTestUser("readsender");
        const receiver = await registerTestUser("readreceiver");

        await authPost(sender.token, "/api/conversations", {
            recipient: receiver.user.id,
            text: "Read this",
        });

        const conversations = await authGet(receiver.token, "/api/conversations");
        const conversationId = conversations.body.conversations[0]._id;

        const marked = await authGet(receiver.token, `/api/conversations/${conversationId}/chats/mark-as-read`);
        expect(marked.status).toBe(200);
    });

    it("rejects conversation access for a non-participant", async () => {
        const sender = await registerTestUser("privatesender");
        const receiver = await registerTestUser("privatereceiver");
        const stranger = await registerTestUser("chatstranger");

        await authPost(sender.token, "/api/conversations", {
            recipient: receiver.user.id,
            text: "Private message",
        });

        const conversations = await authGet(sender.token, "/api/conversations");
        const conversationId = conversations.body.conversations[0]._id;

        const response = await authGet(stranger.token, `/api/conversations/${conversationId}/chats`);
        expect(response.status).toBe(404);
    });

    it("allows a sender to delete their chat", async () => {
        const sender = await registerTestUser("deletesender");
        const receiver = await registerTestUser("deletereceiver");

        await authPost(sender.token, "/api/conversations", {
            recipient: receiver.user.id,
            text: "Delete this chat",
        });

        const conversations = await authGet(sender.token, "/api/conversations");
        const conversationId = conversations.body.conversations[0]._id;

        const chats = await authGet(sender.token, `/api/conversations/${conversationId}/chats`);
        const chatId = chats.body.messages[0]._id;

        const deleted = await authDelete(sender.token, `/api/conversations/chats/${chatId}/delete`);
        expect(deleted.status).toBe(200);
    });

    it("prevents deleting another participant's chat", async () => {
        const sender = await registerTestUser("chatowner");
        const receiver = await registerTestUser("chatrecipient");

        await authPost(sender.token, "/api/conversations", {
            recipient: receiver.user.id,
            text: "Chat ownership test",
        });

        const conversations = await authGet(sender.token, "/api/conversations");
        const conversationId = conversations.body.conversations[0]._id;

        const chats = await authGet(sender.token, `/api/conversations/${conversationId}/chats`);
        const chatId = chats.body.messages[0]._id;

        const deleted = await authDelete(receiver.token, `/api/conversations/chats/${chatId}/delete`);
        expect(deleted.status).toBe(404);
    });

    it("allows a participant to delete a conversation", async () => {
        const sender = await registerTestUser("conversationowner");
        const receiver = await registerTestUser("conversationreceiver");

        await authPost(sender.token, "/api/conversations", {
            recipient: receiver.user.id,
            text: "Delete conversation",
        });

        const conversations = await authGet(sender.token, "/api/conversations");
        const conversationId = conversations.body.conversations[0]._id;

        const deleted = await authDelete(sender.token, `/api/conversations/${conversationId}`);
        expect(deleted.status).toBe(200);
    });
});
