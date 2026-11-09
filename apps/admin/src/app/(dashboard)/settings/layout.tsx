import { RequirePermission } from "@/features/access/components/require-permission";
import { InstanceSettingsLayout } from "@/features/instance/components/instance-settings-layout";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequirePermission permission="instance.settings.manage">
      <InstanceSettingsLayout>{children}</InstanceSettingsLayout>
    </RequirePermission>
  );
}
