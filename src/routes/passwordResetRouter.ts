import express from 'express';
import { forgotPassword, resetPassword } from '../controllers/PasswordResetController.ts';
import { validateInputData } from '../middlewares/validate.ts';
import { forgotPasswordSchema, resetPasswordSchema } from '../validations/authSchema.ts';
import rateLimit from "express-rate-limit";
import { isTestEnvironment } from "../config/logger.ts";

const router = express.Router();
const resetRateLimit = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 10,
	standardHeaders: true,
	legacyHeaders: false,
	skip: () => isTestEnvironment,
});

router.post('/forgot', resetRateLimit, validateInputData(forgotPasswordSchema), forgotPassword);
router.post('/reset', resetRateLimit, validateInputData(resetPasswordSchema), resetPassword);

export { router as passwordResetRouter };