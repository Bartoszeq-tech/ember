import { createReadStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { IMMUTABLE_CACHE_CONTROL, joinUrl, type StorageDriver } from "./driver.js";

export const LOCAL_FILES_PREFIX = "/files";

const CONTENT_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

const SAFE_KEY = /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/i;

function resolveKey(root: string, key: string) {
  if (!SAFE_KEY.test(key) || key.split("/").includes("..")) {
    return null;
  }
  const file = path.resolve(root, key);
  return file.startsWith(root + path.sep) ? file : null;
}

export function createLocalDriver(dir: string, publicUrl = LOCAL_FILES_PREFIX): StorageDriver & { root: string } {
  const root = path.resolve(dir);

  const fileFor = (key: string) => {
    const file = resolveKey(root, key);
    if (!file) {
      throw new Error(`Invalid storage key "${key}"`);
    }
    return file;
  };

  return {
    root,

    async put(key, body) {
      const file = fileFor(key);
      await mkdir(path.dirname(file), { recursive: true });
      // Write then rename so a crash never leaves a half-written file at the final path
      const temp = `${file}.${randomUUID()}.tmp`;
      try {
        await writeFile(temp, body);
        await rename(temp, file);
      } catch (error) {
        await rm(temp, { force: true });
        throw error;
      }
    },

    async get(key) {
      try {
        return await readFile(fileFor(key));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          return null;
        }
        throw error;
      }
    },

    async delete(key) {
      await rm(fileFor(key), { force: true });
    },

    url: (key) => joinUrl(publicUrl, key),
  };
}

export async function registerLocalFileRoutes(server: FastifyInstance, root: string) {
  server.get(`${LOCAL_FILES_PREFIX}/*`, async (request, reply) => {
    const key = (request.params as { "*": string })["*"];
    const file = resolveKey(root, key);
    const contentType = CONTENT_TYPES[path.extname(key).toLowerCase()];
    const info = file && contentType ? await stat(file).catch(() => null) : null;

    if (!file || !info?.isFile()) {
      return reply.status(404).send({ error: "File not found", code: "NOT_FOUND" });
    }

    return reply
      .header("content-type", contentType)
      .header("content-length", info.size)
      .header("cache-control", IMMUTABLE_CACHE_CONTROL)
      .header("x-content-type-options", "nosniff")
      .header("content-security-policy", "default-src 'none'")
      .send(createReadStream(file));
  });
}
