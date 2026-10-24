import { RequirePermission } from "@/features/access/components/require-permission";

export default function RolesLayout({ children }: { children: React.ReactNode }) {
  return <RequirePermission permission="roles.view">{children}</RequirePermission>;
}
