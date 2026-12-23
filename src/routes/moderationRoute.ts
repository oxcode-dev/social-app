import express from "express";
import { auth } from "../middlewares/authMiddleware.ts";
import { blockUser, unblockUser, muteUser, unmuteUser, createReport, listReports, updateReportStatus } from "../controllers/moderationController.ts";
import { moderatorOnly } from "../middlewares/moderatorMiddleware.ts";

const router = express.Router();

router.post("/blocks/:id", auth, blockUser);
router.delete("/blocks/:id", auth, unblockUser);
router.post("/mutes/:id", auth, muteUser);
router.delete("/mutes/:id", auth, unmuteUser);
router.post("/reports", auth, createReport);
router.get("/reports", auth, moderatorOnly, listReports);
router.patch("/reports/:reportId", auth, moderatorOnly, updateReportStatus);

export { router as moderationRouter };
