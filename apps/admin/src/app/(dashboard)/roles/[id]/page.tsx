import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { objectIdPattern } from "@ember/contracts";
import { RoleEditor } from "@/features/roles/components/role-editor";

export const metadata: Metadata = { title: "Edit role" };

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!objectIdPattern.test(id)) {
    notFound();
  }
  return <RoleEditor roleId={id} />;
}
