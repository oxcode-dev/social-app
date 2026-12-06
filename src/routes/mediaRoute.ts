import express from "express";
import multer from "multer";
import { auth } from "../middlewares/authMiddleware.ts";
import { uploadMedia } from "../services/mediaService.ts";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/")) {
      callback(null, true);
    } else {
      callback(new Error("Only image and video uploads are allowed"));
    }
  },
});

router.post("/upload", auth, upload.single("file"), async (req: express.Request | any, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file provided" });
    }

    const media = await uploadMedia(req.file, `users/${req.user.id}`);
    res.status(201).json({ success: true, media });
  } catch (error) {
    next(error);
  }
});

export { router as mediaRouter };
