import { defineGame } from "../../define.js";

export default defineGame({
  id: "generic",
  name: "Other",
  description:
    "Catch-all module for any game without a dedicated one. Brackets and results work, game-specific features don't.",
  tags: ["Any game"],
  version: "1.0.0",
  icon: "/games/generic.svg",
  mark: "/games/generic-mark.svg",
  banner: { from: "#71717a", to: "#3f3f46" },
});
