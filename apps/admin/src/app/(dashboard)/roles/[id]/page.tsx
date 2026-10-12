import type { Metadata } from "next";
import { RoleEditor } from "@/features/access/components/role-editor";

export const metadata: Metadata = { title: "Edit role" };

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoleEditor roleId={id} />;
}
