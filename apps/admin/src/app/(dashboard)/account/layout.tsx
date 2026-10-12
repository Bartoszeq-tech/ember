import { PageHeader } from "@/components/layout/page-header";
import { SubNav } from "@/components/layout/sub-nav";
import { accountNavigation } from "@/config/navigation";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader title="Account" description="Manage your profile and how you sign in." />
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <SubNav label="Account" items={accountNavigation} />
        </aside>
        <div className="min-w-0 max-w-3xl">{children}</div>
      </div>
    </>
  );
}
