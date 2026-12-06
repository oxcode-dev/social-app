import { describe, expect, it } from "vitest";
import {
    authDelete,
    authGet,
    authPost,
    authPut,
    createTestPost,
    registerTestUser,
} from "../helpers/social.ts";

describe("Comments", () => {
    it("adds and lists comments", async () => {
        const account = await registerTestUser("commenter");
        const post = await createTestPost(account.token, "Commentable post");

        const created = await authPost(account.token, `/api/posts/${post._id}/comments`, {
            text: "This is a comment",
        });

        expect(created.status).toBe(200);

        const listed = await authGet(account.token, `/api/posts/${post._id}/comments`);
        expect(listed.status).toBe(200);
        expect(listed.body.comments).toHaveLength(1);
        expect(listed.body.comments[0].text).toBe("This is a comment");
    });

    it("rejects comments that are too short", async () => {
        const account = await registerTestUser("shortcomment");
        const post = await createTestPost(account.token, "Post");

        const response = await authPost(account.token, `/api/posts/${post._id}/comments`, { text: "x" });
        expect(response.status).toBe(400);
    });

    it("likes, unlikes and deletes a comment", async () => {
        const account = await registerTestUser("commentowner");
        const post = await createTestPost(account.token, "Post for comment");

        const created = await authPost(account.token, `/api/posts/${post._id}/comments`, {
            text: "My comment",
        });

        const commentId = created.body.comment._id;

        const liked = await authPut(account.token, `/api/comments/${commentId}/like`);
        expect(liked.status).toBe(200);

        const unliked = await authPut(account.token, `/api/comments/${commentId}/unlike`);
        expect(unliked.status).toBe(200);

        const deleted = await authDelete(account.token, `/api/comments/${commentId}`);
        expect(deleted.status).toBe(200);
    });

    it("creates and lists comment replies", async () => {
        const account = await registerTestUser("replier");
        const post = await createTestPost(account.token, "Reply post");

        const created = await authPost(account.token, `/api/posts/${post._id}/comments`, {
            text: "Parent comment",
        });

        const commentId = created.body.comment._id;

        const reply = await authPost(account.token, `/api/comments/${commentId}/replies`, {
            text: "This is a reply",
        });
        expect(reply.status).toBe(200);

        const replies = await authGet(account.token, `/api/comments/${commentId}/replies`);
        expect(replies.status).toBe(200);
        expect(replies.body.replies).toHaveLength(1);
    });

    it("prevents deleting another user's comment", async () => {
        const owner = await registerTestUser("commentowner2");
        const stranger = await registerTestUser("commentstranger");
        const post = await createTestPost(owner.token, "Private comment post");

        const created = await authPost(owner.token, `/api/posts/${post._id}/comments`, {
            text: "Owned comment",
        });

        const deleted = await authDelete(stranger.token, `/api/comments/${created.body.comment._id}`);
        expect(deleted.status).toBe(404);
    });

    it("returns 404 when the post does not exist", async () => {
        const account = await registerTestUser("missingcommentpost");
        const response = await authPost(account.token, "/api/posts/507f1f77bcf86cd799439011/comments", {
            text: "Comment text",
        });
        expect(response.status).toBe(404);
    });
});
