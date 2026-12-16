import { z } from "zod";
import { defineCardFeature, LOCAL_ID_PATTERN } from "./define.js";

export const CHECKLIST_MAX_ITEMS = 100;
export const CHECKLIST_ITEM_MAX_LENGTH = 500;
export const CHECKLIST_NAME_MAX_LENGTH = 100;
export const MAX_CHECKLISTS = 10;

const item = z.object({
  id: z.string().regex(LOCAL_ID_PATTERN),
  text: z.string().trim().min(1).max(CHECKLIST_ITEM_MAX_LENGTH),
  done: z.boolean(),
});

const checklistsShape = z.object({
  lists: z
    .array(
      z.object({
        id: z.string().regex(LOCAL_ID_PATTERN),
        name: z.string().trim().min(1).max(CHECKLIST_NAME_MAX_LENGTH),
        items: z.array(item).max(CHECKLIST_MAX_ITEMS, `A checklist can have at most ${CHECKLIST_MAX_ITEMS} items`),
      }),
    )
    .max(MAX_CHECKLISTS, `A card can have at most ${MAX_CHECKLISTS} checklists`),
});

// Earlier versions stored a single unnamed checklist as { items }; it reads as one checklist named "Checklist"
const upgradeSingle = (value: unknown) =>
  value && typeof value === "object" && "items" in value && !("lists" in value)
    ? { lists: [{ id: "checklist", name: "Checklist", items: (value as { items: unknown }).items }] }
    : value;

// Named checklists of steps to tick off. The front shows progress across all of them
export const checklist = defineCardFeature({
  schema: z.preprocess(upgradeSingle, checklistsShape),
  face: ({ lists }) => {
    const items = lists.flatMap((list) => list.items);
    return items.length ? { done: items.filter((entry) => entry.done).length, total: items.length } : null;
  },
});
