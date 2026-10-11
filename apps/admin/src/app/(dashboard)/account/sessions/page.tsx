import type { Metadata } from "next";
import { SessionsOverview } from "@/features/account/components/sessions-overview";

export const metadata: Metadata = { title: "Sessions" };

export default function SessionsPage() {
  return <SessionsOverview />;
}
