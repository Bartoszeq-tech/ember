import type { Metadata } from "next";
import { RequirePermission } from "@/features/access/components/require-permission";
import { AccessSettings } from "@/features/instance/components/access/access-settings";

export const metadata: Metadata = { title: "Access · Settings" };

export default function AccessSettingsPage() {
  return (
    <RequirePermission permission="instance.access.manage">
      <AccessSettings />
    </RequirePermission>
  );
}
