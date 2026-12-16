"use client";

import { useState } from "react";
import { CARD_LINK_TYPES, MAX_CARD_LINKS, type CardLinkType } from "@ember/contracts";
import { CheckIcon, Link2Icon, LinkIcon, OctagonAlertIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import { useBoardContent } from "../content/board-content-provider";
import { useBoardCards, type BoardCardSummary } from "../content/use-board-data";
import { FaceBadge } from "./face-badge";
import { defineCardFeatureUI } from "./types";

// How a link reads from this card, and from the other card's side
const linkTypes: Record<CardLinkType, { label: string; reverse: string }> = {
  relates: { label: "Related to", reverse: "Related to" },
  blocks: { label: "Blocks", reverse: "Blocked by" },
  depends: { label: "Depends on", reverse: "Required by" },
};

type Link = { cardId: string; type: CardLinkType; incoming: boolean };

function CardPicker({ exclude, onPick }: { exclude: Set<string>; onPick: (card: BoardCardSummary) => void }) {
  const cards = useBoardCards();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = [...cards.values()].filter((card) => !exclude.has(card.id) && (card.title.toLowerCase().includes(needle) || card.list.toLowerCase().includes(needle))).slice(0, 50);
  return (
    <div className="grid gap-2">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cards…" aria-label="Search cards" className="pl-8" />
      </div>
      <ul className="grid max-h-72 gap-0.5 overflow-y-auto">
        {shown.map((card) => (
          <li key={card.id}>
            <button type="button" onClick={() => onPick(card)} className="grid w-full rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className={cn("truncate text-sm", card.done && "text-muted-foreground line-through")}>{card.title}</span>
              <span className="truncate text-xs text-muted-foreground">
                {card.section} · {card.list}
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="px-2 py-3 text-center text-sm text-muted-foreground">No cards match.</li>}
      </ul>
    </div>
  );
}

export const linksUI = defineCardFeatureUI<"links">({
  label: "Linked cards",
  icon: Link2Icon,
  description: "Related cards, blockers and dependencies",
  keywords: ["links", "relations", "related", "blocks", "blocked", "depends", "dependency", "cards"],
  Face: function LinksFace({ face }) {
    const cards = useBoardCards();
    // A dependency that isn't done yet is worth flagging on the front
    const waiting = face.filter((link) => link.type === "depends" && cards.get(link.cardId) && !cards.get(link.cardId)!.done).length;
    if (waiting) {
      return (
        <FaceBadge icon={OctagonAlertIcon} label={`Waiting on ${waiting} unfinished ${waiting === 1 ? "card" : "cards"}`} className="bg-amber-500/15 text-amber-800 dark:text-amber-300">
          {waiting}
        </FaceBadge>
      );
    }
    return (
      <FaceBadge icon={LinkIcon} label={`${face.length} linked ${face.length === 1 ? "card" : "cards"}`}>
        {face.length}
      </FaceBadge>
    );
  },
  Section: function LinksSection({ value, card, canEdit, save, remove, discard }) {
    const cards = useBoardCards();
    const { openCard } = useBoardContent();
    const incoming = trpc.cards.byId.useQuery({ id: card.id }).data?.incomingLinks ?? [];
    const outgoing = value ?? [];
    const [open, setOpen] = useState(value === null);
    const [type, setType] = useState<CardLinkType>("relates");
    const links: Link[] = [...outgoing.map((link) => ({ ...link, incoming: false })), ...incoming.map((link) => ({ ...link, incoming: true }))].filter((link) => cards.has(link.cardId));
    const exclude = new Set([card.id, ...outgoing.map((link) => link.cardId)]);
    const typeItems = CARD_LINK_TYPES.map((value) => ({ value, label: linkTypes[value].label }));

    const unlink = (cardId: string) => {
      const next = outgoing.filter((link) => link.cardId !== cardId);
      if (next.length) save(next);
      else remove();
    };

    return (
      <div className="grid gap-1.5">
        {links.length > 0 && (
          <ul className="grid gap-1">
            {links.map((link) => {
              const other = cards.get(link.cardId)!;
              return (
                <li key={`${link.incoming ? "in" : "out"}-${link.cardId}`} className="group/link flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
                  <span className="w-24 shrink-0 text-xs font-medium text-muted-foreground">{link.incoming ? linkTypes[link.type].reverse : linkTypes[link.type].label}</span>
                  {other.done && <CheckIcon className="size-3.5 shrink-0 text-emerald-600" aria-label="Done" />}
                  <button type="button" onClick={() => openCard(other.id)} className="grid min-w-0 flex-1 text-left hover:underline">
                    <span className={cn("truncate text-sm", other.done && "text-muted-foreground line-through")}>{other.title}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {other.section} · {other.list}
                    </span>
                  </button>
                  {canEdit && !link.incoming && (
                    <Button variant="ghost" size="icon-xs" aria-label={`Unlink ${other.title}`} title="Remove link" className="opacity-0 group-hover/link:opacity-100 focus-visible:opacity-100" onClick={() => unlink(link.cardId)}>
                      <XIcon />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {links.length === 0 && value !== null && <p className="text-sm text-muted-foreground">No linked cards.</p>}
        {canEdit && outgoing.length < MAX_CARD_LINKS && (
          <Popover
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next && value === null) discard();
            }}
          >
            <PopoverTrigger render={<Button variant="ghost" size="sm" className="justify-self-start text-muted-foreground" />}>
              <PlusIcon /> Link a card
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80">
              <div className="grid gap-2">
                <Select items={typeItems} value={type} onValueChange={(next) => next && setType(next as CardLinkType)}>
                  <SelectTrigger size="sm" className="w-full" aria-label="Link type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {typeItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <CardPicker
                  exclude={exclude}
                  onPick={(other) => {
                    save([...outgoing, { cardId: other.id, type }]);
                    setOpen(false);
                  }}
                />
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    );
  },
});
