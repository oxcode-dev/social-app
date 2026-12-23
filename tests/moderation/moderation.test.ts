import { describe, expect, it } from "vitest";
import { User } from "../../src/models/user.ts";
import { Report } from "../../src/models/moderation.ts";
import { authGet, authPatch, authPost, registerTestUser } from "../helpers/social.ts";

describe("Moderation workflows", () => {
    it("restricts report review to moderators and admins", async () => {
        const reporter = await registerTestUser("reporter");
        const target = await registerTestUser("reported");
        const response = await authPost(reporter.token, "/api/moderation/reports", {
            targetType: "user",
            targetId: target.user.id,
            reason: "Impersonation",
        });
        expect(response.status).toBe(201);

        const denied = await authGet(reporter.token, "/api/moderation/reports");
        expect(denied.status).toBe(403);

        await User.findByIdAndUpdate(reporter.user.id, { role: "moderator" });
        const queue = await authGet(reporter.token, "/api/moderation/reports?status=open");
        expect(queue.status).toBe(200);
        expect(queue.body.reports).toHaveLength(1);

        const report = await Report.findOne({ reporter: reporter.user.id });
        const update = await authPatch(reporter.token, `/api/moderation/reports/${report?._id}`, { status: "resolved" });
        expect(update.status).toBe(200);
        expect(update.body.report.status).toBe("resolved");
    });
});
