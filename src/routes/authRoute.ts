import express from 'express';

import { 
    refreshToken,
    userLogin, 
    userLogout, 
    userRegistration,
    logoutAll
} from '../controllers/AuthController.ts';
import { auth } from '../middlewares/authMiddleware.ts';
import { validateInputData } from '../middlewares/validate.ts';
import { loginSchema, registerSchema } from '../validations/authSchema.ts';

const router = express.Router();

router.post('/register', validateInputData(registerSchema), userRegistration);
router.post('/login', validateInputData(loginSchema), userLogin);
router.post('/refresh-token', refreshToken);
router.delete('/logout', auth, userLogout);
router.delete('/logout-all', auth, logoutAll);

export { router as authRouter };