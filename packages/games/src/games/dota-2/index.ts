import { defineGame } from "../../define.js";

export default defineGame({
  id: "dota-2",
  name: "Dota 2",
  description:
    "Deep, mechanically rich MOBA where two teams of five heroes fight to bring down the opposing Ancient.",
  developer: "Valve",
  tags: ["MOBA", "Strategy", "5v5"],
  version: "1.0.0",
  icon: "/games/dota-2.svg",
  mark: "/games/dota-2-mark.svg",
  banner: { from: "#d0402c", to: "#6e1a12" },
});
