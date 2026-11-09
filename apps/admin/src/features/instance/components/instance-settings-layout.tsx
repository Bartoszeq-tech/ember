"use client";

import { PageHeader } from "@/components/layout/page-header";
import { SubNav } from "@/components/layout/sub-nav";
import { instanceSettingsNavigation } from "@/config/navigation";

export function InstanceSettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader title="Settings" description="Configure how this AnyMatch instance works." />
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <SubNav label="Instance settings" items={instanceSettingsNavigation} />
        </aside>
        <div className="grid max-w-3xl min-w-0 content-start gap-6 [&_[data-slot=card-description]]:text-xs">
          {children}
        </div>
      </div>
    </>
  );
}
