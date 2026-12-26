"use client";

import { useState } from "react";
import { CARD_LINK_TYPES, MAX_CARD_LINKS, type CardFeatureValue, type CardLinkType } from "@ember/contracts";
import { ArrowLeftRightIcon, ArrowRightIcon, CheckIcon, Link2Icon, LinkIcon, OctagonAlertIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { isTemp, useBoardContent } from "../content/board-content-provider";
import { useBoardCards, useIncomingLinks, useLinksOf, type BoardCardSummary } from "../content/use-board-data";
import { FaceBadge } from "./face-badge";
import { defineCardFeatureUI } from "./types";

// How a link reads from this card, and from the other card's side
const linkTypes: Record<CardLinkType, { label: string; reverse: string }> = {
  relates: { label: "Related to", reverse: "Related to" },
  blocks: { label: "Blocks", reverse: "Blocked by" },
  depends: { label: "Depends on", reverse: "Required by" },
};

// What a link from another card means when it's put as a link from this one
const mirrored: Record<CardLinkType, CardLinkType> = { relates: "relates", blocks: "depends", depends: "blocks" };

type CardLinks = CardFeatureValue<"links">;

// Leaves out what this card's own links already say, for when both cards were linked to each other by hand
const withoutRepeats = (incoming: CardLinks, own: CardLinks) =>
  incoming.filter((link) => !own.some((mine) => mine.cardId === link.cardId && mine.type === mirrored[link.type]));

function CardPicker({ exclude, onPick }: { exclude: Set<string>; onPick: (card: BoardCardSummary) => void }) {
  const cards = useBoardCards();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = [...cards.values()].filter((card) => !exclude.has(card.id) && !isTemp(card.id) && (card.title.toLowerCase().includes(needle) || card.list.toLowerCase().includes(needle))).slice(0, 50);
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
  useAlwaysShown: (cardId) => useIncomingLinks(cardId).length > 0,
  // Counts links from both sides, and only to cards that are still on the board
  useFace: (cardId, face = []) => {
    const cards = useBoardCards();
    const incoming = withoutRepeats(useIncomingLinks(cardId), face).map((link) => ({ cardId: link.cardId, type: mirrored[link.type] }));
    const links = [...face, ...incoming].filter((link) => cards.has(link.cardId));
    return links.length ? links : undefined;
  },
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
    const { openCard, actions } = useBoardContent();
    const allIncoming = useIncomingLinks(card.id);
    const linksOf = useLinksOf();
    const outgoing = value ?? [];
    const incoming = withoutRepeats(allIncoming, outgoing);
    // Opens by itself when the feature was just added, not when it's only here because of another card's link
    const [open, setOpen] = useState(value === null && incoming.length === 0);
    const [bothSides, setBothSides] = useState(true);
    const [type, setType] = useState<CardLinkType>("relates");
    const links = [...outgoing.map((link) => ({ ...link, incoming: false })), ...incoming.map((link) => ({ ...link, incoming: true }))].filter((link) => cards.has(link.cardId));
    const exclude = new Set([card.id, ...outgoing.map((link) => link.cardId), ...incoming.map((link) => link.cardId)]);
    const typeItems = CARD_LINK_TYPES.map((value) => ({ value, label: linkTypes[value].label }));

    // Removes the link on both cards, whichever of them it's stored on
    const unlink = (cardId: string) => {
      if (outgoing.some((link) => link.cardId === cardId)) {
        const next = outgoing.filter((link) => link.cardId !== cardId);
        if (next.length) save(next);
        else remove();
      }
      if (allIncoming.some((link) => link.cardId === cardId)) {
        const theirs = linksOf(cardId);
        const next = theirs.filter((link) => link.cardId !== card.id);
        void actions.setCardFeature(cardId, "links", next.length ? next : null, theirs);
      }
    };
    const toggleOneWay = (cardId: string) =>
      save(outgoing.map((link) => (link.cardId === cardId ? { cardId, type: link.type, ...(!link.oneWay && { oneWay: true as const }) } : link)));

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
                  {!link.incoming && (canEdit || link.oneWay) && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={!canEdit}
                      aria-label={`Show on ${other.title} too`}
                      aria-pressed={!link.oneWay}
                      title={link.oneWay ? "Only on this card" : "On both cards"}
                      className={cn("text-muted-foreground", !link.oneWay && "opacity-0 group-hover/link:opacity-100 focus-visible:opacity-100")}
                      onClick={() => toggleOneWay(link.cardId)}
                    >
                      {link.oneWay ? <ArrowRightIcon /> : <ArrowLeftRightIcon />}
                    </Button>
                  )}
                  {canEdit && (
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
                <label className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  Show “{linkTypes[type].reverse}” on the other card
                  <Switch checked={bothSides} onCheckedChange={setBothSides} />
                </label>
                <CardPicker
                  exclude={exclude}
                  onPick={(other) => {
                    save([...outgoing, { cardId: other.id, type, ...(!bothSides && { oneWay: true as const }) }]);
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
