"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row as TableRowData,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, TableIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { CardData } from "@/trpc/types";
import { AvatarStack, useMemberLookup } from "../card-features/assignees";
import { dateFieldValue, FieldValueChip, fieldText, useCustomFields } from "../card-features/custom-fields";
import { dueKey } from "../card-features/dates";
import { DueLabel } from "../card-features/due-date";
import { LabelChip } from "../card-features/labels";
import { useFeatureSettings } from "../content/use-board-data";
import { isTemp, useBoardContent } from "../content/board-content-provider";
import { DoneToggle } from "../content/done-toggle";
import { useBoardFilter } from "../filter/board-filter";

// Orders date columns by their key; cards without a date come after those with one
const byDate = (a: TableRowData<Row>, b: TableRowData<Row>, id: string) => {
  const x = a.getValue<string>(id), y = b.getValue<string>(id);
  return x === y ? 0 : !x ? 1 : !y ? -1 : x < y ? -1 : 1;
};

type Row = CardData & { list: string; section: string; listOrder: number };

// Every card of the board in one sortable, searchable table. Clicking a row opens the card
export function BoardTable() {
  const { boardId, canEdit, actions, openCard } = useBoardContent();
  const content = trpc.boards.content.useQuery({ id: boardId }).data;
  const fields = useCustomFields();
  const [labelSettings] = useFeatureSettings("labels");
  const labels = useMemo(() => new Map((labelSettings?.labels ?? []).map((label) => [label.id, label])), [labelSettings]);
  const members = useMemberLookup();
  const [sorting, setSorting] = useState<SortingState>([]);
  const { matches } = useBoardFilter();

  const rows = useMemo<Row[]>(() => {
    let order = 0;
    return (content?.sections ?? []).flatMap((section) =>
      section.lists.flatMap((list) => list.cards.map((card) => ({ ...card, list: list.name, section: section.name, listOrder: order++ }))),
    );
  }, [content]);
  const shown = useMemo(() => rows.filter((row) => matches(row, row)), [rows, matches]);

  const columns = useMemo<ColumnDef<Row>[]>(() => {
    const base: ColumnDef<Row>[] = [
      {
        id: "title",
        header: "Card",
        accessorFn: (row) => row.title,
        cell: ({ row }) => (
          <span className="flex items-start gap-2">
            <DoneToggle
              done={row.original.done}
              onChange={canEdit && !isTemp(row.original.id) ? (done) => void actions.setCardDone(row.original.id, done) : undefined}
              className="mt-0.5"
            />
            <span className={cn("min-w-48 font-medium wrap-anywhere whitespace-normal", row.original.done && "text-muted-foreground line-through")}>{row.original.title}</span>
          </span>
        ),
      },
      { id: "list", header: "List", accessorFn: (row) => row.list, cell: ({ row }) => <span className="text-muted-foreground">{row.original.list}</span> },
      { id: "section", header: "Section", accessorFn: (row) => row.section, cell: ({ row }) => <span className="text-muted-foreground">{row.original.section}</span> },
      {
        id: "labels",
        header: "Labels",
        accessorFn: (row) => [...labels.values()].flatMap((label) => (row.faces.labels?.includes(label.id) ? label.name : [])).join(" "),
        cell: ({ row }) => (
          <span className="flex max-w-64 flex-wrap gap-1">
            {[...labels.values()]
              .filter((label) => row.original.faces.labels?.includes(label.id))
              .map((label) => (
                <LabelChip key={label.id} label={label} size="sm" />
              ))}
          </span>
        ),
      },
      {
        id: "assignees",
        header: "Assignees",
        accessorFn: (row) => (row.faces.assignees ?? []).map((id) => members.get(id)?.name ?? "").join(" "),
        cell: ({ row }) => {
          const people = (row.original.faces.assignees ?? []).flatMap((id) => members.get(id) ?? []);
          return people.length ? <AvatarStack people={people} max={4} size="size-6" /> : null;
        },
      },
      {
        id: "due",
        header: "Due",
        accessorFn: (row) => (row.faces.dueDate ? dueKey(row.faces.dueDate) : ""),
        sortUndefined: "last",
        sortingFn: byDate,
        cell: ({ row }) => {
          const due = row.original.faces.dueDate;
          return due ? <DueLabel due={due} done={row.original.done} /> : null;
        },
      },
      {
        id: "checklist",
        header: "Progress",
        accessorFn: (row) => (row.faces.checklist ? row.faces.checklist.done / row.faces.checklist.total : -1),
        cell: ({ row }) => {
          const progress = row.original.faces.checklist;
          if (!progress) return null;
          const percent = Math.round((progress.done / progress.total) * 100);
          return (
            <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                <span className={cn("block h-full rounded-full", percent === 100 ? "bg-emerald-500" : "bg-primary")} style={{ width: `${percent}%` }} />
              </span>
              {progress.done}/{progress.total}
            </span>
          );
        },
      },
    ];
    const custom: ColumnDef<Row>[] = fields.map((field) => ({
      id: `field:${field.id}`,
      header: field.name,
      accessorFn: (row) => {
        const value = row.faces.customFields?.[field.id];
        if (field.type === "date") {
          const date = dateFieldValue(field, value);
          return date ? dueKey(date) : "";
        }
        return field.type === "number" && typeof value === "number" ? value : fieldText(field, value);
      },
      ...(field.type === "date" && { sortingFn: byDate }),
      cell: ({ row }) => <FieldValueChip field={field} value={row.original.faces.customFields?.[field.id]} compact />,
    }));
    return [...base.slice(0, 3), ...custom, ...base.slice(3)];
  }, [fields, labels, members, canEdit, actions]);

  const table = useReactTable({
    data: shown,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (!content) return <Skeleton className="h-72 rounded-xl" />;

  const visible = table.getRowModel().rows;
  return (
    <div className="grid gap-3">
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="bg-muted/50 hover:bg-muted/50">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const Icon = sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ArrowUpDownIcon;
                  return (
                    <TableHead key={header.id} aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}>
                      <button type="button" onClick={header.column.getToggleSortingHandler()} className="-mx-1 flex items-center gap-1 rounded px-1 whitespace-nowrap hover:text-foreground">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <Icon className={cn("size-3.5", !sorted && "opacity-40")} />
                      </button>
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {visible.map((row) => (
              <TableRow
                key={row.id}
                tabIndex={0}
                onClick={(event) => !(event.target as HTMLElement).closest("button") && openCard(row.original.id)}
                onKeyDown={(event) => event.key === "Enter" && event.target === event.currentTarget && openCard(row.original.id)}
                className="cursor-pointer"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="align-top">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  <TableIcon className="mx-auto mb-2 size-5" />
                  {rows.length ? "No cards match the filter." : "This board has no cards yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
