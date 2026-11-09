import { randomUUID } from "node:crypto";
import multipart from "@fastify/multipart";
import type { FastifyInstance, FastifyReply } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { objectId, UPLOAD_PURPOSES, uploadPurpose, type UploadResult } from "@anymatch/contracts";
import { AssetModel } from "@anymatch/db";
import { auth } from "../auth/index.js";
import { env } from "../config/env.js";
import { storage } from "../storage/index.js";
import { assetUrl } from "./assets.js";
import { InvalidImageError, processImage } from "./image.js";
import { getUploadPurpose } from "./purposes.js";

const uploadQuery = z.object({ purpose: uploadPurpose, target: objectId });

const MAX_UPLOAD_BYTES = Math.max(...Object.values(UPLOAD_PURPOSES).map((spec) => spec.maxBytes));

const allowedOrigins = new Set(
  [env.CORS_ORIGIN, env.BETTER_AUTH_URL].flatMap((url) => (url ? [new URL(url).origin] : [])),
);

const fail = (reply: FastifyReply, status: number, code: string, error: string) =>
  reply.status(status).send({ error, code });

export async function registerUploadRoutes(server: FastifyInstance) {
  await server.register(async (scope) => {
    await scope.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 0, parts: 1 } });

    scope.post("/uploads", async (request, reply) => {
      const origin = request.headers.origin;
      if (origin && !allowedOrigins.has(origin)) {
        return fail(reply, 403, "FORBIDDEN", "Cross-origin uploads are not allowed");
      }

      const query = uploadQuery.safeParse(request.query);
      if (!query.success) {
        return fail(reply, 400, "BAD_REQUEST", "Invalid upload purpose or target");
      }

      const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
      if (!session) {
        return fail(reply, 401, "UNAUTHORIZED", "Not signed in");
      }

      const purpose = getUploadPurpose(query.data.purpose);
      if (!purpose) {
        return fail(reply, 400, "BAD_REQUEST", "Uploads are not enabled for this purpose");
      }
      if (!(await purpose.authorize(session.user, query.data.target))) {
        return fail(reply, 403, "FORBIDDEN", "You don't have permission to upload this");
      }

      let input: Buffer;
      try {
        const file = await request.file({ limits: { fileSize: purpose.maxBytes } });
        if (!file) {
          return fail(reply, 400, "BAD_REQUEST", "No file was uploaded");
        }
        input = await file.toBuffer();
      } catch (error) {
        if (error instanceof scope.multipartErrors.RequestFileTooLargeError) {
          const megabytes = Math.round(purpose.maxBytes / 1024 / 1024);
          return fail(reply, 413, "PAYLOAD_TOO_LARGE", `The file is larger than ${megabytes} MB`);
        }
        if (error instanceof scope.multipartErrors.InvalidMultipartContentTypeError) {
          return fail(reply, 400, "BAD_REQUEST", "Expected a multipart/form-data upload");
        }
        throw error;
      }

      let image;
      try {
        image = await processImage(input, purpose);
      } catch (error) {
        if (error instanceof InvalidImageError) {
          return fail(reply, 415, "UNSUPPORTED_MEDIA_TYPE", error.message);
        }
        throw error;
      }

      const key = `${purpose.key.replaceAll(".", "/")}/${randomUUID()}.${image.extension}`;
      await storage.put(key, image.body, image.contentType);

      try {
        const asset = await AssetModel.create({
          key,
          purpose: purpose.key,
          target: query.data.target,
          contentType: image.contentType,
          size: image.body.length,
          width: image.width,
          height: image.height,
          uploadedBy: session.user.id,
        });
        return { id: String(asset._id), url: assetUrl(asset)! } satisfies UploadResult;
      } catch (error) {
        await storage.delete(key).catch(() => { });
        throw error;
      }
    });
  });
}
