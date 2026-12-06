import crypto from "crypto";
import path from "path";
import fs from "fs/promises";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env.ts";

const uploadsDirectory = path.resolve(process.cwd(), "uploads");

const s3 = env.AWS_REGION && env.AWS_S3_BUCKET
  ? new S3Client({ region: env.AWS_REGION })
  : null;

export const uploadMedia = async (
  file: { originalname: string; mimetype: string; buffer: Buffer },
  folder = "social"
) => {
  if (!file.mimetype.startsWith("image/") && !file.mimetype.startsWith("video/")) {
    throw new Error("Only image and video uploads are allowed");
  }

  const extension = path.extname(file.originalname).toLowerCase() || ".bin";
  const key = `${folder}/${crypto.randomUUID()}${extension}`;

  if (s3 && env.AWS_S3_BUCKET) {
    await s3.send(new PutObjectCommand({
      Bucket: env.AWS_S3_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }));

    return {
      key,
      url: `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${key}`,
      mimetype: file.mimetype,
    };
  }

  await fs.mkdir(uploadsDirectory, { recursive: true });
  await fs.writeFile(path.join(uploadsDirectory, path.basename(key)), file.buffer);

  return {
    key,
    url: `/uploads/${path.basename(key)}`,
    mimetype: file.mimetype,
  };
};

export const deleteMedia = async (key: string) => {
  if (s3 && env.AWS_S3_BUCKET) {
    await s3.send(new DeleteObjectCommand({ Bucket: env.AWS_S3_BUCKET, Key: key }));
    return;
  }

  await fs.unlink(path.join(uploadsDirectory, path.basename(key))).catch(() => undefined);
};
