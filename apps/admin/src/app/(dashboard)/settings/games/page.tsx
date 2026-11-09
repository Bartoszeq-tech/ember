import type { Metadata } from "next";
import { GameModulesSettings } from "@/features/instance/components/game-modules-settings";

export const metadata: Metadata = { title: "Game modules · Settings" };

export default function GameModulesPage() {
  return <GameModulesSettings />;
}
