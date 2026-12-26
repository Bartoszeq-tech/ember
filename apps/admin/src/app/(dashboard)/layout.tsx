import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TimeZoneSync } from "@/features/reminders/time-zone-sync";
import { authRoutes } from "@/lib/auth/routes";
import { getSession } from "@/lib/auth/session";

// Written by the shadcn sidebar when it is toggled
const SIDEBAR_COOKIE = "sidebar_state";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session) {
    redirect(authRoutes.login);
  }

  const cookieStore = await cookies();
  const sidebarOpen = cookieStore.get(SIDEBAR_COOKIE)?.value !== "false";

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <TimeZoneSync />
      <AppSidebar user={session.user} />
      {/* min-w-0 keeps wide content (like a board's rows of lists) scrolling inside itself instead of widening the page */}
      <SidebarInset className="min-w-0">
        <AppHeader />
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8">{children}</div>
        <AppFooter />
      </SidebarInset>
    </SidebarProvider>
  );
}
