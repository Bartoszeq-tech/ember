import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

type TournamentPagePlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
};

// Stand-in for tournament pages that are in the nav but not built yet
export function TournamentPagePlaceholder({ title, description, icon: Icon }: TournamentPagePlaceholderProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} description={description} />
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icon />
          </EmptyMedia>
          <EmptyTitle>Nothing here yet</EmptyTitle>
          <EmptyDescription>This page is still being built.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}
