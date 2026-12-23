import express from 'express';
import { getAllUsers, getSuggestedUsers, searchUsers } from '../controllers/userController.ts';
import { auth } from '../middlewares/authMiddleware.ts';
import { handlePagination } from '../middlewares/handlePagination.ts';
import { getUserDetails } from '../controllers/profileController.ts';
import { optionalAuth } from '../middlewares/optionalAuthMiddleware.ts';

const router = express.Router();

router.route('/')
    .get(getAllUsers)

router.get("/suggestions", auth, handlePagination as any, getSuggestedUsers);

router.get("/search", auth, handlePagination as any, searchUsers);

router.get('/:id', optionalAuth, getUserDetails as any)


export { router as userRouter };