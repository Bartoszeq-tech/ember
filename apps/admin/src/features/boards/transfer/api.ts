import { BOARD_ARCHIVE_CONTENT_TYPE, BOARD_ARCHIVE_EXTENSION, type BoardImportResult } from "@ember/contracts";

// The API answers errors as { error, code }; Fastify's own (e.g. a body that's too large) as { message }
async function errorOf(response: Response, fallback: string) {
  const data = await response.json().catch(() => null);
  if (response.status === 413) {
    return new Error("The file is too large to import");
  }
  return new Error(data?.error ?? data?.message ?? fallback);
}

function fileNameOf(response: Response) {
  const match = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "");
  return match?.[1] ?? `board${BOARD_ARCHIVE_EXTENSION}`;
}

// Fetched rather than linked, so a failure shows as a message instead of a page of JSON
export async function downloadBoard(boardId: string, { images }: { images: boolean }) {
  const response = await fetch(`/transfer/boards/${boardId}?images=${images ? 1 : 0}`, { credentials: "include" });
  if (!response.ok) {
    throw await errorOf(response, "Export failed");
  }
  const url = URL.createObjectURL(await response.blob());
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileNameOf(response);
    document.body.append(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function importBoard(file: File, { restoreMembers }: { restoreMembers: boolean }): Promise<BoardImportResult> {
  const response = await fetch(`/transfer/boards?members=${restoreMembers ? 1 : 0}`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": BOARD_ARCHIVE_CONTENT_TYPE },
    body: file,
  });
  if (!response.ok) {
    throw await errorOf(response, "Import failed");
  }
  return response.json();
}
