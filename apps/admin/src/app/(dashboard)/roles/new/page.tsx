import type { Metadata } from "next";
import { RoleEditor } from "@/features/access/components/role-editor";

export const metadata: Metadata = { title: "New role" };

export default function NewRolePage() {
  return <RoleEditor />;
}
