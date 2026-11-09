import type { FastifyInstance } from "fastify";
import { env } from "../config/env.js";
import type { StorageDriver } from "./driver.js";
import { createLocalDriver, registerLocalFileRoutes } from "./local.js";
import { createS3Driver } from "./s3.js";

export type { StorageDriver } from "./driver.js";

const localDriver = env.STORAGE_DRIVER === "local" ? createLocalDriver(env.STORAGE_LOCAL_DIR, env.STORAGE_PUBLIC_URL) : null;

export const storage: StorageDriver =
  localDriver ??
  createS3Driver({
    bucket: env.S3_BUCKET!,
    region: env.S3_REGION,
    publicUrl: env.STORAGE_PUBLIC_URL!,
    endpoint: env.S3_ENDPOINT,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  });

// Local files are served by the API itself; S3 files are served by the bucket or a CDN in front of it
export async function registerStorageRoutes(server: FastifyInstance) {
  if (localDriver) {
    await registerLocalFileRoutes(server, localDriver.root);
  }
}
