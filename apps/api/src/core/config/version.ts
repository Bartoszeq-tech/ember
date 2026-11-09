import { readFileSync } from "node:fs";
import { env } from "./env.js";

// Same depth from src/ and dist/: core/config -> apps/api -> repo root
const ROOT_PACKAGE = new URL("../../../../../package.json", import.meta.url);

function readRootVersion() {
  try {
    const version = JSON.parse(readFileSync(ROOT_PACKAGE, "utf8")).version;
    return typeof version === "string" ? version : null;
  } catch {
    return null;
  }
}

export const release = Object.freeze({
  version: env.APP_VERSION ?? readRootVersion(),
  commit: env.APP_COMMIT?.slice(0, 12) ?? null,
});
