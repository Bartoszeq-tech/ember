import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AppBreadcrumbs } from "./app-breadcrumbs";
import { HEADER_ACTIONS_ID } from "./header-actions";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-center" />
      <AppBreadcrumbs />
      {/* Filled by pages through <HeaderActions> */}
      <div id={HEADER_ACTIONS_ID} className="ml-auto flex items-center gap-2" />
    </header>
  );
}
