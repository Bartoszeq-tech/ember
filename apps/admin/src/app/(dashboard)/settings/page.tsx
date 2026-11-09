import type { Metadata } from "next";
import { InstanceOverview } from "@/features/instance/components/instance-overview";

export const metadata: Metadata = { title: "Overview · Settings" };

export default function SettingsOverviewPage() {
  return <InstanceOverview />;
}
