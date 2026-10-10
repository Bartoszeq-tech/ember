import { redirect } from "next/navigation";
import { authRoutes } from "@/lib/auth/routes";

export default function AuthIndexPage() {
  redirect(authRoutes.login);
}
