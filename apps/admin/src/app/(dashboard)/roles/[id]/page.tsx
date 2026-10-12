import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoleEditor } from "@/features/access/components/role-editor";

export const metadata: Metadata = { title: "Edit role" };

// Matches the API's objectId validator, so malformed ids 404 instead of failing input validation
const objectIdPattern = /^[a-f\d]{24}$/i;

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!objectIdPattern.test(id)) {
    notFound();
  }
  return <RoleEditor roleId={id} />;
}
