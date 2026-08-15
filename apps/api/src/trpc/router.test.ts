import { describe, expect, it } from "vitest";
import { appRouter } from "./router.js";

const caller = appRouter.createCaller({ session: null });

describe("appRouter", () => {
  it("health returns ok", async () => {
    await expect(caller.health()).resolves.toEqual({
      ok: true,
      service: "anymatch-api",
    });
  });

  it("hello greets by name", async () => {
    await expect(caller.hello({ name: "AnyMatch" })).resolves.toEqual({
      message: "Hello, AnyMatch",
    });
  });

  it("hello defaults to world", async () => {
    await expect(caller.hello()).resolves.toEqual({
      message: "Hello, world",
    });
  });
});
