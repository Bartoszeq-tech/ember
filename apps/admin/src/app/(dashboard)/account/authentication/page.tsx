import type { Metadata } from "next";
import { AuthenticationOverview } from "@/features/account/components/authentication-overview";

export const metadata: Metadata = { title: "Authentication" };

export default function AuthenticationPage() {
  return <AuthenticationOverview />;
}
