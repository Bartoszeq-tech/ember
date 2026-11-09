import { defineGame } from "../../define.js";

export default defineGame({
  id: "cs2",
  name: "Counter-Strike 2",
  description:
    "Tactical round-based shooter where two teams of five trade attack and defense across a best-of map series.",
  developer: "Valve",
  tags: ["FPS", "Tactical", "5v5"],
  version: "1.0.0",
  icon: "/games/cs2.svg",
  mark: "/games/cs2-mark.svg",
  banner: { from: "#ea7a1e", to: "#f2b134" },
});
