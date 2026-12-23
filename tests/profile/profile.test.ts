import { describe, expect, it } from "vitest";
import {
    authDelete,
    authGet,
    authPost,
    authPut,
    registerTestUser,
} from "../helpers/social.ts";

describe("Profile operations", () => {
    it("updates profile fields", async () => {
        const account = await registerTestUser("profileupdate");

        const response = await authPut(account.token, "/api/profile", {
            first_name: "Updated",
            last_name: "Person",
            username: "updated_profile_user",
            email: account.payload.email,
            bio: "Updated bio",
        });

        expect(response.status).toBe(201);
        expect(response.body.user.first_name).toBe("Updated");
        expect(response.body.user.bio).toBe("Updated bio");
    });

    it("rejects invalid profile values", async () => {
        const account = await registerTestUser("badprofile");

        const response = await authPut(account.token, "/api/profile", {
            first_name: "",
            last_name: "Person",
            username: "valid_username",
            email: "not-an-email",
        });

        expect(response.status).toBe(400);
    });

    it("changes password and rejects mismatched confirmation", async () => {
        const account = await registerTestUser("passwordchange");

        const mismatch = await authPost(account.token, "/api/profile/change-password", {
            current_password: "Password123!",
            password: "NewPassword123!",
            confirm_password: "Different123!",
        });
        expect(mismatch.status).toBe(400);

        const changed = await authPost(account.token, "/api/profile/change-password", {
            current_password: "Password123!",
            password: "NewPassword123!",
            confirm_password: "NewPassword123!",
        });
        expect(changed.status).toBe(201);

        const login = await authPost(account.token, "/api/auth/login", {
            email: account.payload.email,
            password: "NewPassword123!",
        });
        expect(login.status).toBe(201);
    });

    it("rejects account deletion with an incorrect password", async () => {
        const account = await registerTestUser("baddelete");

        const response = await authDelete(account.token, "/api/profile/delete-account", {
            password: "WrongPassword123!",
        });

        expect(response.status).toBe(400);
    });

    it("deletes an account with the correct password", async () => {
        const account = await registerTestUser("deleteprofile");

        const response = await authDelete(account.token, "/api/profile/delete-account", {
            password: account.payload.password,
        });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
    });

    it("lists and searches public users", async () => {
        const account = await registerTestUser("searchperson");

        const all = await authGet(account.token, "/api/users");
        expect(all.status).toBe(200);
        expect(all.body.users.length).toBeGreaterThan(0);

        const search = await authGet(account.token, `/api/users/search?search=${account.payload.first_name}`);
        expect(search.status).toBe(200);
        expect(search.body.users.length).toBeGreaterThan(0);

        const missingQuery = await authGet(account.token, "/api/users/search");
        expect(missingQuery.status).toBe(400);
    });

    it("returns suggested users without the authenticated user", async () => {
        const account = await registerTestUser("suggestions1");
        await registerTestUser("suggestions2");

        const response = await authGet(account.token, "/api/users/suggestions?page=1&perPage=20");
        expect(response.status).toBe(200);
        expect(response.body.users.some((user: any) => user._id === account.user.id)).toBe(false);
    });

    it("retrieves a public user profile by ID", async () => {
        const account = await registerTestUser("publicprofile");

        const response = await authGet(account.token, `/api/users/${account.user.id}`);
        expect(response.status).toBe(200);
        expect(response.body.user.username).toBe(account.payload.username);
    });

    it("hides private profiles until a follow request is approved", async () => {
        const owner = await registerTestUser("privateowner");
        const viewer = await registerTestUser("privateviewer");

        const privateProfile = await authPut(owner.token, "/api/profile", {
            first_name: owner.payload.first_name,
            last_name: owner.payload.last_name,
            username: owner.payload.username,
            email: owner.payload.email,
            isPrivate: true,
        });
        expect(privateProfile.status).toBe(201);
        const post = await authPost(owner.token, "/api/posts", { caption: "Private post" });
        expect(post.status).toBe(201);

        const hidden = await authGet(viewer.token, `/api/users/${owner.user.id}`);
        expect(hidden.status).toBe(404);
        const hiddenPosts = await authGet(viewer.token, `/api/posts/user/${owner.user.id}`);
        expect(hiddenPosts.status).toBe(404);

        const request = await authPut(viewer.token, `/api/followings/${owner.user.id}/follow`, {});
        expect(request.status).toBe(202);

        const approved = await authPut(owner.token, `/api/followings/requests/${viewer.user.id}/approve`, {});
        expect(approved.status).toBe(200);

        const visible = await authGet(viewer.token, `/api/users/${owner.user.id}`);
        expect(visible.status).toBe(200);
        const visiblePosts = await authGet(viewer.token, `/api/posts/user/${owner.user.id}`);
        expect(visiblePosts.status).toBe(200);
        expect(visiblePosts.body.posts).toHaveLength(1);
    });
});
