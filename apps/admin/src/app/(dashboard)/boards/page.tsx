import type { Metadata } from "next";
import { FileUpIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { BoardsGrid } from "@/features/boards/components/boards-grid";
import { CreateBoardDialog } from "@/features/boards/components/create-board-dialog";
import { ImportBoardDialog } from "@/features/boards/transfer/import-board-dialog";

export const metadata: Metadata = { title: "Boards" };

export default function BoardsPage() {
  return (
    <>
      <PageHeader
        title="Boards"
        description="Open a board or create a new one."
        actions={
          <>
            <ImportBoardDialog trigger={<Button variant="outline" />}>
              <FileUpIcon />
              Import
            </ImportBoardDialog>
            <CreateBoardDialog trigger={<Button />}>
              <PlusIcon />
              New board
            </CreateBoardDialog>
          </>
        }
      />
      <BoardsGrid />
    </>
  );
}
