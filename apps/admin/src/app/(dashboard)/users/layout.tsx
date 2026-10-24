import { RequirePermission } from "@/features/access/components/require-permission";

export default function UsersLayout({ children }: { children: React.ReactNode }) {
  return <RequirePermission permission="users.view">{children}</RequirePermission>;
}
