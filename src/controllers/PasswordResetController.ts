import express from 'express';
import bcrypt from 'bcryptjs';
import { generatePin } from '../helpers/index.ts';
import { PasswordResetMail } from '../config/mails.ts';
import { fetchUserByEmail, updateUserPassword } from '../services/userServices.ts';
import { deleteOtpCodeByEmail, fetchOtpCodeByEmailAndOtp, hashOtpCode, storeOtpCode } from '../services/otpCodeService.ts';
import { revokeAllSessions } from "../services/sessionService.ts";

export const forgotPassword = async (req: express.Request, res: express.Response) => {
    const { email } = req.body;
    const user = await fetchUserByEmail(email);

    if(!user) {
        return res.status(202).json({ status: "success", message: "If the account exists, a password reset code will be sent." });
    }

    await deleteOtpCodeByEmail(user.email);

    const resetCode = generatePin(6);
    const newOtpCodeDetails = {
        code: hashOtpCode(resetCode),
        email: user.email,
        expires_at: new Date(Date.now() + 15 * 60 * 1000) // OTP expires in 15 minutes
    }

    const otpCode = await storeOtpCode(newOtpCodeDetails);

    await PasswordResetMail(user.email, resetCode);

    let data = {
        status: "success",
        message: "If the account exists, a password reset code will be sent.",
    }

    return res.status(202).send(data);
}

export const resetPassword = async (req: express.Request, res: express.Response) => {
    const { email, otp, new_password } = req.body as { email: string, otp: string, new_password: string };

    const user = await fetchUserByEmail(email);

    if(!user) {
        return res.status(400).json({ message: "Invalid or expired password reset code" });
    }

    const otpCode = await fetchOtpCodeByEmailAndOtp(email, otp);

    if(!otpCode) {
        return res.status(400).json({ message: "Invalid or expired password reset code" });
    }

    if(otpCode.expires_at < new Date()) {
        await deleteOtpCodeByEmail(email);
        return res.status(400).json({ message: "Invalid or expired password reset code" });
    }
    
    const hashedPassword = await bcrypt.hash(new_password, 12);

    await updateUserPassword(user._id, { password: hashedPassword })
    await revokeAllSessions(user.id);

    await deleteOtpCodeByEmail(user.email);

    let data = {
        status: "success",
        message: "Password reset successfully! Please login with your new password.",
    }

    return res.status(200).send(data);
}
