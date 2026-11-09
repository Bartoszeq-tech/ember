import { defineGame } from "../../define.js";

export default defineGame({
  id: "valorant",
  name: "Valorant",
  description:
    "Character-based tactical shooter mixing precise gunplay with agent abilities, played 5v5 on attack and defense.",
  developer: "Riot Games",
  tags: ["FPS", "Hero shooter", "5v5"],
  version: "1.0.0",
  icon: "/games/valorant.svg",
  mark: "/games/valorant-mark.svg",
  banner: { from: "#ff4655", to: "#ff9a3c" },
});
