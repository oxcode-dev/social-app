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
});
