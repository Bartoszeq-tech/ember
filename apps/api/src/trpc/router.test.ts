import { describe, expect, it } from "vitest";
import type { Context } from "./context.js";
import { appRouter } from "./router.js";

const publicCaller = appRouter.createCaller({ session: null });

function callerWithUsername(username: string) {
  return appRouter.createCaller({
    session: {
      user: { username },
      session: {},
    } as Context["session"],
  });
}

describe("appRouter", () => {
  it("health returns ok", async () => {
    await expect(publicCaller.health()).resolves.toEqual({
      ok: true,
      service: "anymatch-api",
    });
  });

  it("hello greets by username", async () => {
    await expect(callerWithUsername("admin").hello()).resolves.toEqual({
      message: "hello admin",
    });
  });

  it("hello falls back without a session", async () => {
    await expect(publicCaller.hello()).resolves.toEqual({
      message: "hello",
    });
  });

  it("rejects creating a tournament without a session", async () => {
    await expect(
      publicCaller.tournaments.create({ name: "Cup", slug: "cup" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
