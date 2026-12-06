import express from "express";
import { auth } from "../middlewares/authMiddleware.ts";
import { blockUser, unblockUser, muteUser, unmuteUser, createReport } from "../controllers/moderationController.ts";

const router = express.Router();

router.post("/blocks/:id", auth, blockUser);
router.delete("/blocks/:id", auth, unblockUser);
router.post("/mutes/:id", auth, muteUser);
router.delete("/mutes/:id", auth, unmuteUser);
router.post("/reports", auth, createReport);

export { router as moderationRouter };
