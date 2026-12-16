"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { CardData } from "@/trpc/types";
import { fieldText, useCustomFields } from "../card-features/custom-fields";
import { useMemberLookup } from "../card-features/assignees";
import { useFeatureSettings } from "../content/use-board-data";

export type BoardFilter = {
  text: string;
  labels: string[];
  assignees: string[];
  // Dropdown fields: field id -> the option ids to show
  fields: Record<string, string[]>;
  status: "all" | "open" | "done";
};

export const emptyFilter: BoardFilter = { text: "", labels: [], assignees: [], fields: {}, status: "all" };

type Where = { list: string; section: string };

type BoardFilterContextValue = {
  filter: BoardFilter;
  setFilter: (update: (filter: BoardFilter) => BoardFilter) => void;
  clear: () => void;
  // Whether anything is filtered out; moving cards and lists is paused meanwhile
  active: boolean;
  matches: (card: CardData, where: Where) => boolean;
};

const BoardFilterContext = createContext<BoardFilterContextValue | null>(null);

export function useBoardFilter() {
  const context = useContext(BoardFilterContext);
  if (!context) throw new Error("useBoardFilter must be used inside BoardFilterProvider");
  return context;
}

/**
 * What the board's views (board, table, calendar) show, shared so switching views keeps it.
 * Within one kind (labels, people, a field's options) any choice matches; different kinds must all match.
 */
export function BoardFilterProvider({ children }: { children: React.ReactNode }) {
  const [filter, setState] = useState<BoardFilter>(emptyFilter);
  const fields = useCustomFields();
  const [labelSettings] = useFeatureSettings("labels");
  const members = useMemberLookup();

  const setFilter = useCallback((update: (filter: BoardFilter) => BoardFilter) => setState(update), []);
  const clear = useCallback(() => setState(emptyFilter), []);

  const value = useMemo<BoardFilterContextValue>(() => {
    const labels = new Map((labelSettings?.labels ?? []).map((label) => [label.id, label]));
    const needle = filter.text.trim().toLowerCase();
    const fieldFilters = Object.entries(filter.fields).filter(([, options]) => options.length);
    const active = Boolean(needle || filter.labels.length || filter.assignees.length || fieldFilters.length || filter.status !== "all");

    const matches = (card: CardData, where: Where) => {
      if (filter.status === "open" && card.done) return false;
      if (filter.status === "done" && !card.done) return false;
      const cardLabels = card.faces.labels ?? [];
      if (filter.labels.length && !filter.labels.some((id) => cardLabels.includes(id))) return false;
      const people = card.faces.assignees ?? [];
      if (filter.assignees.length && !filter.assignees.some((id) => people.includes(id))) return false;
      const values = card.faces.customFields ?? {};
      for (const [fieldId, options] of fieldFilters) {
        const value = values[fieldId];
        if (typeof value !== "string" || !options.includes(value)) return false;
      }
      if (!needle) return true;
      const haystack = [
        card.title,
        where.list,
        where.section,
        ...cardLabels.map((id) => labels.get(id)?.name ?? ""),
        ...people.map((id) => members.get(id)?.name ?? ""),
        ...fields.map((field) => fieldText(field, values[field.id])),
      ];
      return haystack.some((text) => text.toLowerCase().includes(needle));
    };
    return { filter, setFilter, clear, active, matches };
  }, [filter, setFilter, clear, labelSettings, members, fields]);

  return <BoardFilterContext.Provider value={value}>{children}</BoardFilterContext.Provider>;
}
