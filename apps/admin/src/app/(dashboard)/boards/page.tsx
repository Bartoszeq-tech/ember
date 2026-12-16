import type { Metadata } from "next";
import { PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { BoardsGrid } from "@/features/boards/components/boards-grid";
import { CreateBoardDialog } from "@/features/boards/components/create-board-dialog";

export const metadata: Metadata = { title: "Boards" };

export default function BoardsPage() {
  return (
    <>
      <PageHeader
        title="Boards"
        description="Boards you're a member of."
        actions={
          <CreateBoardDialog trigger={<Button />}>
            <PlusIcon />
            New board
          </CreateBoardDialog>
        }
      />
      <BoardsGrid />
    </>
  );
}
