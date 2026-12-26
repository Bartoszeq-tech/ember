import Link from "next/link";
import { SquareKanbanIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { boardsPath } from "@/config/navigation";

export function BoardNotFound() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SquareKanbanIcon />
        </EmptyMedia>
        <EmptyTitle>Board not found</EmptyTitle>
        <EmptyDescription>It may have been deleted, or you&apos;re not a member of it.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link href={boardsPath} />}>
          Back to boards
        </Button>
      </EmptyContent>
    </Empty>
  );
}
