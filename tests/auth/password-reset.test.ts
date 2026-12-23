import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../../src/index.ts";
import { OtpCode } from "../../src/models/otpCode.ts";
import { hashOtpCode } from "../../src/services/otpCodeService.ts";
import { registerTestUser } from "../helpers/social.ts";

vi.mock("../../src/config/mails.ts", () => ({
    PasswordResetMail: vi.fn().mockResolvedValue(undefined),
}));

describe("Password reset", () => {
    it("rejects forgot-password requests for unknown emails", async () => {
        const response = await request(app)
            .post("/api/password/forgot")
            .send({ email: "missing@example.com" });

        expect(response.status).toBe(202);
    });

    it("rejects invalid reset OTPs", async () => {
        const account = await registerTestUser("badotp");

        const response = await request(app)
            .post("/api/password/reset")
            .send({
                email: account.payload.email,
                otp: 9999,
                new_password: "ResetPassword123!",
            });

        expect(response.status).toBe(400);
    });

    it("rejects expired reset OTPs", async () => {
        const account = await registerTestUser("expiredotp");

        await OtpCode.create({
            email: account.payload.email,
            code: hashOtpCode("123456"),
            expires_at: new Date(Date.now() - 60_000),
        });

        const response = await request(app)
            .post("/api/password/reset")
            .send({
                email: account.payload.email,
                otp: "123456",
                new_password: "ResetPassword123!",
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid or expired password reset code");
    });

    it("resets the password using a valid OTP", async () => {
        const account = await registerTestUser("validotp");

        await OtpCode.create({
            email: account.payload.email,
            code: hashOtpCode("432109"),
            expires_at: new Date(Date.now() + 15 * 60 * 1000),
        });

        const reset = await request(app)
            .post("/api/password/reset")
            .send({
                email: account.payload.email,
                otp: "432109",
                new_password: "ResetPassword123!",
            });

        expect(reset.status).toBe(200);

        const login = await request(app)
            .post("/api/auth/login")
            .send({
                email: account.payload.email,
                password: "ResetPassword123!",
            });

        expect(login.status).toBe(201);
    });

    it("sends a forgot-password email for registered emails", async () => {
        const account = await registerTestUser("forgotpassword");

        const response = await request(app)
            .post("/api/password/forgot")
            .send({ email: account.payload.email });

        expect(response.status).toBe(202);
        expect(response.body.message).toBe("If the account exists, a password reset code will be sent.");
    });

    it("creates a reset OTP for an existing account", async () => {
        const account = await registerTestUser("forgot");

        const response = await request(app)
            .post("/api/password/forgot")
            .send({ email: account.payload.email });

        expect(response.status).toBe(202);

        const otp = await OtpCode.findOne({ email: account.payload.email });
        expect(otp).not.toBeNull();
        expect(otp?.code).toMatch(/^[a-f0-9]{64}$/);
    });
});
