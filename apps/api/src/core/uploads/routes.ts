import multipart from "@fastify/multipart";
import type { FastifyInstance, FastifyReply } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { MAX_UPLOAD_BYTES, objectId, uploadPurpose, type UploadResult } from "@ember/contracts";
import { auth } from "../auth/index.js";
import { env } from "../config/env.js";
import { identifyRequest } from "../request-log.js";
import { assetUrl } from "./assets.js";
import { InvalidImageError } from "./image.js";
import { getUploadPurpose } from "./purposes.js";
import { storeImage } from "./store.js";

const uploadQuery = z.object({ purpose: uploadPurpose, target: objectId });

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
      identifyRequest(request, session.user);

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

      try {
        const asset = await storeImage(input, { purpose: purpose.key, targetId: query.data.target, userId: session.user.id });
        return { id: String(asset._id), url: assetUrl(asset)! } satisfies UploadResult;
      } catch (error) {
        if (error instanceof InvalidImageError) {
          return fail(reply, 415, "UNSUPPORTED_MEDIA_TYPE", error.message);
        }
        throw error;
      }
    });
  });
}
