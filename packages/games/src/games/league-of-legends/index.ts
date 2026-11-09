import { defineGame } from "../../define.js";

export default defineGame({
  id: "league-of-legends",
  name: "League of Legends",
  description:
    "Team-based MOBA where two squads of five champions battle to destroy the enemy Nexus on Summoner's Rift.",
  developer: "Riot Games",
  tags: ["MOBA", "Strategy", "5v5"],
  version: "1.0.0",
  icon: "/games/league-of-legends.svg",
  mark: "/games/league-of-legends-mark.svg",
  banner: { from: "#1e6fd9", to: "#0ac8b9" },
});
