import { describe, expect, it } from "vitest";
import {
    authDelete,
    authGet,
    authPatch,
    authPost,
    authPut,
    createTestPost,
    registerTestUser,
} from "../helpers/social.ts";

describe("Notifications", () => {
    it("creates and lists a follow notification", async () => {
        const follower = await registerTestUser("notificationfollower");
        const target = await registerTestUser("notificationtarget");

        await authPut(follower.token, `/api/followings/${target.user.id}/follow`);

        const notifications = await authGet(target.token, "/api/notifications?page=1&perPage=20");
        expect(notifications.status).toBe(200);
        expect(notifications.body.notifications).toHaveLength(1);
        expect(notifications.body.notifications[0].type).toBe("FOLLOW");
    });

    it("creates like and comment notifications", async () => {
        const owner = await registerTestUser("notificationowner");
        const actor = await registerTestUser("notificationactor");
        const post = await createTestPost(owner.token, "Notify me");

        await authPost(actor.token, `/api/posts/${post._id}/like`);
        await authPost(actor.token, `/api/posts/${post._id}/comments`, { text: "Notify owner" });

        const notifications = await authGet(owner.token, "/api/notifications?page=1&perPage=20");
        expect(notifications.status).toBe(200);
        expect(notifications.body.notifications).toHaveLength(2);
    });

    it("marks a notification read and marks all notifications read", async () => {
        const follower = await registerTestUser("readfollower");
        const target = await registerTestUser("readtarget");

        await authPut(follower.token, `/api/followings/${target.user.id}/follow`);

        const listed = await authGet(target.token, "/api/notifications");
        const notificationId = listed.body.notifications[0]._id;

        const marked = await authPatch(target.token, `/api/notifications/${notificationId}/read`);
        expect(marked.status).toBe(200);

        await authPut(follower.token, `/api/followings/${target.user.id}/unfollow`);
        await authPut(follower.token, `/api/followings/${target.user.id}/follow`);

        const allMarked = await authPatch(target.token, "/api/notifications/read-all");
        expect(allMarked.status).toBe(200);
    });

    it("prevents marking another user's notification read", async () => {
        const follower = await registerTestUser("strangernotif1");
        const target = await registerTestUser("strangernotif2");
        const stranger = await registerTestUser("strangerread");

        await authPut(follower.token, `/api/followings/${target.user.id}/follow`);

        const listed = await authGet(target.token, "/api/notifications");
        const notificationId = listed.body.notifications[0]._id;

        const denied = await authPatch(stranger.token, `/api/notifications/${notificationId}/read`);
        expect(denied.status).toBe(404);
    });

    it("deletes only notifications owned by the recipient", async () => {
        const follower = await registerTestUser("deletenotif1");
        const target = await registerTestUser("deletenotif2");
        const stranger = await registerTestUser("deletenotif3");

        await authPut(follower.token, `/api/followings/${target.user.id}/follow`);

        const listed = await authGet(target.token, "/api/notifications");
        const notificationId = listed.body.notifications[0]._id;

        const denied = await authDelete(stranger.token, `/api/notifications/${notificationId}`);
        expect(denied.status).toBe(404);

        const deleted = await authDelete(target.token, `/api/notifications/${notificationId}`);
        expect(deleted.status).toBe(200);
    });
});
