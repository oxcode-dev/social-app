import express from 'express';
import { auth } from '../middlewares/authMiddleware.ts';
import { approveFollowRequest, followUser, getUserFollowers, getUserFollowings, rejectFollowRequest, unfollowUser } from '../controllers/FollowerController.ts';

const router = express.Router();

router.put('/:id/follow', auth, followUser as any)

router.put('/:id/unfollow', auth, unfollowUser as any)

router.get('/:id/followers', auth, getUserFollowers)

router.get('/:id/followings', auth, getUserFollowings)

router.put('/requests/:id/approve', auth, approveFollowRequest as any)
router.put('/requests/:id/reject', auth, rejectFollowRequest as any)


export { router as followingsRouter };

