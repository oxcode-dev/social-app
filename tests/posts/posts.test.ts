import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../../src/index.ts";
import {
    authDelete,
    authGet,
    authPost,
    authPut,
    createTestPost,
    registerTestUser,
} from "../helpers/social.ts";

describe("Posts", () => {
    it("rejects unauthenticated post creation", async () => {
        const response = await request(app).post("/api/posts").send({ caption: "Hello" });
        expect(response.status).toBe(401);
    });

    it("creates and retrieves a post", async () => {
        const account = await registerTestUser("post");
        const post = await createTestPost(account.token, "A complete post");

        expect(post.caption).toBe("A complete post");

        const response = await authGet(account.token, `/api/posts/${post._id}`);
        expect(response.status).toBe(200);
        expect(response.body.post.caption).toBe("A complete post");
    });

    it("rejects posts without text or image", async () => {
        const account = await registerTestUser("emptypost");
        const response = await authPost(account.token, "/api/posts", {});
        expect(response.status).toBe(400);
    });

    it("lists posts with pagination metadata", async () => {
        const account = await registerTestUser("pagination");
        await createTestPost(account.token, "First post");
        await createTestPost(account.token, "Second post");

        const response = await authGet(account.token, "/api/posts?page=1&perPage=20");
        expect(response.status).toBe(200);
        expect(response.body.posts).toHaveLength(2);
        expect(response.body.metadata.totalCount).toBe(2);
    });

    it("rejects invalid pagination", async () => {
        const account = await registerTestUser("badpagination");
        const response = await authGet(account.token, "/api/posts?page=0&perPage=-1");
        expect(response.status).toBe(400);
    });

    it("updates only posts owned by the authenticated user", async () => {
        const owner = await registerTestUser("owner");
        const stranger = await registerTestUser("stranger");
        const post = await createTestPost(owner.token, "Original");

        const authorized = await authPut(owner.token, `/api/posts/${post._id}`, { caption: "Updated" });
        expect(authorized.status).toBe(200);
        expect(authorized.body.post.caption).toBe("Updated");

        const denied = await authPut(stranger.token, `/api/posts/${post._id}`, { caption: "Hijacked" });
        expect(denied.status).toBe(404);
    });

    it("deletes only posts owned by the authenticated user", async () => {
        const owner = await registerTestUser("deleteowner");
        const stranger = await registerTestUser("deletestranger");
        const post = await createTestPost(owner.token, "Delete me");

        const denied = await authDelete(stranger.token, `/api/posts/${post._id}`);
        expect(denied.status).toBe(404);

        const deleted = await authDelete(owner.token, `/api/posts/${post._id}`);
        expect(deleted.status).toBe(200);

        const missing = await authGet(owner.token, `/api/posts/${post._id}`);
        expect(missing.status).toBe(404);
    });

    it("likes, unlikes and returns a post's likes", async () => {
        const owner = await registerTestUser("likeowner");
        const liker = await registerTestUser("liker");
        const post = await createTestPost(owner.token, "Like this");

        const liked = await authPost(liker.token, `/api/posts/${post._id}/like`);
        expect(liked.status).toBe(200);

        const likes = await authGet(liker.token, `/api/posts/${post._id}/likes`);
        expect(likes.status).toBe(200);
        expect(likes.body.likes).toHaveLength(1);

        const unliked = await authDelete(liker.token, `/api/posts/${post._id}/unlike`);
        expect(unliked.status).toBe(200);

        const likesAgain = await authGet(liker.token, `/api/posts/${post._id}/likes`);
        expect(likesAgain.body.likes).toHaveLength(0);
    });

    it("saves and unsaves a post", async () => {
        const account = await registerTestUser("saver");
        const post = await createTestPost(account.token, "Save this");

        const saved = await authPost(account.token, `/api/posts/${post._id}/save`);
        expect(saved.status).toBe(200);

        const unsaved = await authDelete(account.token, `/api/posts/${post._id}/unsave`);
        expect(unsaved.status).toBe(200);
    });

    it("returns 404 for nonexistent posts", async () => {
        const account = await registerTestUser("missingpost");
        const response = await authGet(account.token, "/api/posts/507f1f77bcf86cd799439011");
        expect(response.status).toBe(404);
    });
});
