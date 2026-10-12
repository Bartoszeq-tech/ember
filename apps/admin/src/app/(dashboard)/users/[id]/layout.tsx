import { UserBoundary } from "@/features/access/components/user-boundary";

export default async function UserLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <UserBoundary userId={id}>{children}</UserBoundary>;
}
