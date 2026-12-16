import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { objectIdPattern } from "@ember/contracts";
import { BoardView } from "@/features/boards/components/board-view";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Board" };

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!objectIdPattern.test(id)) {
    notFound();
  }
  const session = await getSession();
  return <BoardView boardId={id} meId={session!.user.id} />;
}
