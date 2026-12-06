import { describe, expect, it } from "vitest";
import {
    authGet,
    authPut,
    registerTestUser,
} from "../helpers/social.ts";

describe("Follows", () => {
    it("follows and unfollows another user", async () => {
        const follower = await registerTestUser("follower");
        const target = await registerTestUser("target");

        const followed = await authPut(follower.token, `/api/followings/${target.user.id}/follow`);
        expect(followed.status).toBe(200);

        const followers = await authGet(follower.token, `/api/followings/${target.user.id}/followers`);
        expect(followers.status).toBe(200);
        expect(followers.body.followers).toHaveLength(1);

        const followings = await authGet(follower.token, `/api/followings/${follower.user.id}/followings`);
        expect(followings.status).toBe(200);
        expect(followings.body.followings).toHaveLength(1);

        const unfollowed = await authPut(follower.token, `/api/followings/${target.user.id}/unfollow`);
        expect(unfollowed.status).toBe(200);
    });

    it("rejects following the same account twice", async () => {
        const follower = await registerTestUser("follower2");
        const target = await registerTestUser("target2");

        await authPut(follower.token, `/api/followings/${target.user.id}/follow`);
        const duplicate = await authPut(follower.token, `/api/followings/${target.user.id}/follow`);

        expect(duplicate.status).toBe(409);
    });

    it("rejects following yourself", async () => {
        const account = await registerTestUser("selffollow");

        const response = await authPut(account.token, `/api/followings/${account.user.id}/follow`);
        expect(response.status).toBe(400);
    });

    it("returns 404 for a nonexistent target", async () => {
        const account = await registerTestUser("missingtarget");

        const response = await authPut(account.token, "/api/followings/507f1f77bcf86cd799439011/follow");
        expect(response.status).toBe(404);
    });
});
