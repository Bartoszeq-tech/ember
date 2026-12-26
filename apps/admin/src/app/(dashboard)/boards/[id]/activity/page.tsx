import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { objectIdPattern } from "@ember/contracts";
import { BoardActivity } from "@/features/activity/components/board-activity";

export const metadata: Metadata = { title: "Board activity" };

export default async function BoardActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!objectIdPattern.test(id)) {
    notFound();
  }
  return <BoardActivity boardId={id} />;
}
