import { PageHeader } from "@/components/layout/page-header";
import { AccountNav } from "@/features/account/components/account-nav";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHeader title="Account" description="Manage your profile and how you sign in." />
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <AccountNav />
        </aside>
        <div className="min-w-0 max-w-3xl">{children}</div>
      </div>
    </>
  );
}
