"use client";

import { useRef, useState } from "react";
import { CARD_FEATURE_KEYS, CARD_TITLE_MAX_LENGTH, type CardFeatureKey, type CardFeatureValue } from "@ember/contracts";
import { ArchiveIcon, ArchiveRestoreIcon, CheckIcon, ChevronDownIcon, CircleCheckIcon, MoreHorizontalIcon, Settings2Icon, SparklesIcon, Trash2Icon, XIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { CardReminders } from "@/features/reminders/card-reminders";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { hasErrorCode } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { labelPaint } from "../card-features/colors";
import { cardFeatureUIs } from "../card-features/registry";
import type { CardBasics, CardFeatureUI } from "../card-features/types";
import { CardViewers, EditingTag } from "../live/presence";
import { CardComments } from "../comments/card-comments";
import { useBoardContent } from "./board-content-provider";
import { DeleteCardPopover } from "./delete-card-popover";
import { FeaturePicker } from "./feature-picker";
import { InlineEditor, useEditorFromMenu } from "./inline-editor";

// The registry is keyed by feature, so each entry's types line up; inside a loop they need this one cast
const uiOf = (key: CardFeatureKey) => cardFeatureUIs[key] as unknown as CardFeatureUI<CardFeatureKey>;

// The hooks features use to decide whether they show without a value, and what "Add" does for them.
// Called for every feature in a fixed order, so it's a valid hook
function useFeatureAvailability(cardId: string) {
  const alwaysShown = new Set<CardFeatureKey>();
  const addActions = new Map<CardFeatureKey, (() => void) | null>();
  for (const key of CARD_FEATURE_KEYS) {
    const ui = uiOf(key);
    if (ui.useAlwaysShown?.(cardId)) alwaysShown.add(key);
    if (ui.useAddAction) addActions.set(key, ui.useAddAction());
  }
  return { alwaysShown, addActions };
}

type FeatureProps = {
  featureKey: CardFeatureKey;
  value: unknown;
  canEdit: boolean;
  onSave: (value: unknown, base?: unknown) => void;
  onRemove: () => void;
  onDiscard: () => void;
  card: CardBasics;
};

const sectionProps = ({ value, canEdit, onSave, onRemove, onDiscard, card }: FeatureProps) => ({
  value: value as never,
  canEdit,
  save: onSave as never,
  remove: onRemove,
  discard: onDiscard,
  card,
});

// One row of the Details panel: name, value, and a remove button that shows on hover
function PropertyRow(props: FeatureProps) {
  const { label, icon: Icon, Section, ownRows } = uiOf(props.featureKey);
  if (ownRows) return <Section {...sectionProps(props)} />;
  return (
    <div className="group/row contents">
      <dt className="flex min-h-8 items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4 shrink-0" /> {label}
      </dt>
      <dd className="min-w-0">
        <Section {...sectionProps(props)} />
      </dd>
      {props.canEdit && props.value !== null ? (
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Remove ${label.toLowerCase()}`}
          title={`Remove ${label.toLowerCase()}`}
          className="self-center text-muted-foreground opacity-0 group-hover/row:opacity-100 hover:text-destructive focus-visible:opacity-100"
          onClick={props.onRemove}
        >
          <Trash2Icon />
        </Button>
      ) : (
        <span />
      )}
    </div>
  );
}

// Moves the card to another list, picked from the board's sections. It goes to the bottom of that list
function ListPicker({ cardId, list, section }: { cardId: string; list: { id: string; name: string }; section: string }) {
  const { boardId, canEdit, actions } = useBoardContent();
  const utils = trpc.useUtils();
  const content = trpc.boards.content.useQuery({ id: boardId }).data;
  const [open, setOpen] = useState(false);

  const label = (
    <>
      <span className="font-medium text-foreground">{list.name}</span>
      {section && <span className="text-foreground"> · {section}</span>}
    </>
  );
  if (!canEdit || !content) return <span>In {label}</span>;

  function move(toListId: string) {
    setOpen(false);
    if (!content || toListId === list.id) return;
    const card = content.sections.flatMap((entry) => entry.lists).flatMap((entry) => entry.cards).find((entry) => entry.id === cardId);
    if (!card) return;
    const next = {
      sections: content.sections.map((entry) => ({
        ...entry,
        lists: entry.lists.map((target) => {
          const cards = target.cards.filter((item) => item.id !== cardId);
          return target.id === toListId ? { ...target, cards: [...cards, card] } : { ...target, cards };
        }),
      })),
    };
    const index = (next.sections.flatMap((entry) => entry.lists).find((target) => target.id === toListId)?.cards.length ?? 1) - 1;
    void actions.moveCard(cardId, toListId, index, next).then(() => utils.cards.byId.invalidate({ id: cardId }));
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<button type="button" title="Move to another list" className="-mx-1 inline-flex items-center gap-1 rounded px-1 hover:bg-muted" />}
      >
        In {label}
        <ChevronDownIcon className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-[60svh] w-72 overflow-y-auto p-1.5">
        <p className="px-2 py-1 text-xs font-semibold text-muted-foreground">Move to list</p>
        {content.sections.map((entry) => (
          <div key={entry.id} className="grid">
            <p className="px-2 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{entry.name}</p>
            {entry.lists.map((target) => (
              <button
                key={target.id}
                type="button"
                onClick={() => move(target.id)}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted"
              >
                <span className="min-w-0 flex-1 truncate">{target.name}</span>
                {target.id === list.id ? <CheckIcon className="size-4 text-primary" /> : <span className="text-xs text-muted-foreground tabular-nums">{target.cards.length}</span>}
              </button>
            ))}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

// Each feature is a full-width section of the window: a tinted header strip over its content
function FeatureSection(featureProps: FeatureProps) {
  const { featureKey, value, canEdit, onRemove } = featureProps;
  const { label, icon: Icon, Section, Actions } = uiOf(featureKey);
  const props = sectionProps(featureProps);
  return (
    <section aria-label={label}>
      <header className="flex h-8 items-center gap-2 border-y bg-muted/70 pr-1 pl-4">
        <Icon className="size-4 text-muted-foreground" />
        <h3 className="flex-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</h3>
        <EditingTag target={featureKey} within />
        {Actions && <Actions {...props} />}
        {canEdit && value !== null && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${label.toLowerCase()}`}
            title={`Remove ${label.toLowerCase()}`}
            className="text-muted-foreground hover:text-destructive"
            onClick={onRemove}
          >
            <Trash2Icon />
          </Button>
        )}
      </header>
      <div className="px-4 py-3">
        <Section {...props} />
      </div>
    </section>
  );
}

// The card's status, next to Add. Observers see it without being able to change it
function DoneButton({ done, onChange }: { done: boolean; onChange?: (done: boolean) => void }) {
  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={done}
      disabled={!onChange}
      onClick={() => onChange?.(!done)}
      className={cn(
        "disabled:opacity-100",
        done && "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200",
      )}
    >
      <CircleCheckIcon />
      {done ? "Done" : "Mark as done"}
    </Button>
  );
}

function CardTitle({ title, canEdit, onSave }: { title: string; canEdit: boolean; onSave: (title: string, base: string) => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <InlineEditor
        initial={title}
        multiline
        size="lg"
        submitLabel="Save title"
        editing="title"
        maxLength={CARD_TITLE_MAX_LENGTH}
        onSubmit={onSave}
        onClose={() => setEditing(false)}
      />
    );
  }
  return (
    <DialogTitle
      onClick={() => canEdit && setEditing(true)}
      className={cn("-mx-1 rounded-md px-1 font-heading text-xl leading-snug font-semibold wrap-anywhere", canEdit && "cursor-text hover:bg-muted/60")}
    >
      {title}
    </DialogTitle>
  );
}

function CardWindow({ cardId }: { cardId: string }) {
  const { canEdit: canEditBoard, actions, closeCard, openFeatureSettings } = useBoardContent();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const actionsRef = useRef<HTMLButtonElement>(null);
  // The menu must not take focus back from the popover it opens, which would close it
  const { fromMenu, menuProps } = useEditorFromMenu();
  const card = trpc.cards.byId.useQuery({ id: cardId }, { retry: false });
  const { alwaysShown, addActions } = useFeatureAvailability(cardId);
  // Features being added: shown in the window, but nothing saved until the first save
  const [drafts, setDrafts] = useState<Set<CardFeatureKey>>(new Set());

  if (card.error) {
    return hasErrorCode(card.error, "NOT_FOUND") ? (
      <div className="grid gap-4 p-6">
        <DialogTitle>Card not found</DialogTitle>
        <DialogDescription>It may have been deleted, or moved to a board you can&apos;t open.</DialogDescription>
        <Button className="justify-self-end" onClick={closeCard}>
          Close
        </Button>
      </div>
    ) : (
      <div className="p-6">
        <ErrorAlert error={card.error} />
      </div>
    );
  }
  if (!card.data) {
    return (
      <div className="grid gap-3 p-4">
        <DialogTitle className="sr-only">Loading card</DialogTitle>
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  const data = card.data;
  // Archived cards can be looked at, but have to be restored before they're changed
  const canEdit = canEditBoard && !data.archivedAt;
  const setDraft = (key: CardFeatureKey, on: boolean) =>
    setDrafts((previous) => {
      const next = new Set(previous);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  // Changes are made to what's shown now, unless the feature says it started from something earlier
  const save = <K extends CardFeatureKey>(key: K, value: CardFeatureValue<K> | null, base?: CardFeatureValue<K> | null) => {
    setDraft(key, false);
    void actions.setCardFeature(data.id, key, value, base === undefined ? ((data.features[key] as CardFeatureValue<K> | undefined) ?? null) : base);
  };

  const shown = CARD_FEATURE_KEYS.filter((key) => data.features[key] !== undefined || drafts.has(key) || alwaysShown.has(key));
  const addable = CARD_FEATURE_KEYS.filter((key) => !shown.includes(key) && addActions.get(key) !== null);
  const properties = shown.filter((key) => uiOf(key).property);
  const sections = shown.filter((key) => !uiOf(key).property);
  const featureProps = (key: CardFeatureKey): FeatureProps => ({
    featureKey: key,
    value: data.features[key] ?? null,
    canEdit,
    onSave: (value, base) => save(key, value as never, base as never),
    onRemove: () => save(key, null),
    onDiscard: () => setDraft(key, false),
    card: { id: data.id, done: data.done, listId: data.list.id },
  });

  const cover = data.features.cover;

  return (
    <>
      {cover && <div aria-hidden className={cn("h-16 shrink-0 rounded-t-xl", labelPaint(cover.color).solid.className)} style={labelPaint(cover.color).solid.style} />}
      {data.archivedAt && (
        <div className={cn("flex flex-wrap items-center gap-2 border-b bg-muted px-4 py-2", !cover && "rounded-t-xl")}>
          <ArchiveIcon className="size-4 shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 text-sm">Archived {formatRelative(new Date(data.archivedAt))}</p>
          {canEditBoard && (
            <>
              <Button variant="outline" size="sm" onClick={() => void actions.restoreCard(data.id)}>
                <ArchiveRestoreIcon /> Restore
              </Button>
              <DeleteCardPopover
                card={data}
                onDeleted={closeCard}
                trigger={
                  <Button variant="destructive" size="sm">
                    <Trash2Icon /> Delete
                  </Button>
                }
              />
            </>
          )}
        </div>
      )}
      <div className="grid gap-2.5 px-4 pt-4 pb-3">
        <div className="flex items-start gap-2">
          <div className="grid min-w-0 flex-1 gap-1">
            <CardTitle title={data.title} canEdit={canEdit} onSave={(title, base) => void actions.updateCard(data.id, title, base)} />
            <EditingTag target="title" className="justify-self-start" />
            <DialogDescription render={<div />}>
              {data.archivedAt ? (
                <span>{data.list.name ? `Was in ${data.list.name}` : "Its list was deleted"}</span>
              ) : (
                <ListPicker cardId={data.id} list={data.list} section={data.section.name} />
              )}
            </DialogDescription>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <CardViewers cardId={data.id} />
            {canEdit && (
              <DropdownMenu>
                <DropdownMenuTrigger ref={actionsRef} render={<Button variant="ghost" size="icon-sm" aria-label="Card actions" />}>
                  <MoreHorizontalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40" {...menuProps}>
                  <DropdownMenuItem
                    onClick={() => {
                      closeCard();
                      void actions.archiveCard(data.id);
                    }}
                  >
                    <ArchiveIcon /> Archive card
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={fromMenu(() => setConfirmingDelete(true))}>
                    <Trash2Icon /> Delete card
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {canEdit && (
              <DeleteCardPopover card={data} anchor={actionsRef} open={confirmingDelete} onOpenChange={setConfirmingDelete} onDeleted={closeCard} />
            )}
            <DialogClose render={<Button variant="ghost" size="icon-sm" aria-label="Close" />}>
              <XIcon />
            </DialogClose>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && <FeaturePicker available={addable} onPick={(key) => (addActions.get(key) ?? (() => setDraft(key, true)))()} />}
          <DoneButton done={data.done} onChange={canEdit ? (done) => void actions.setCardDone(data.id, done) : undefined} />
          {!data.archivedAt && <CardReminders card={data} />}
        </div>
      </div>

      {/* Details and conversation side by side, each scrolling on its own; one below the other on small screens */}
      <div className="-mt-px lg:grid lg:min-h-0 lg:flex-auto lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[minmax(0,1fr)]">
        <div className="min-w-0 lg:min-h-96 lg:overflow-y-auto lg:[scrollbar-width:thin]">
          {properties.length > 0 && (
            <section aria-label="Details">
              <header className="flex h-8 items-center gap-2 border-y bg-muted/70 pr-1 pl-4">
                <h3 className="flex-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Details</h3>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Labels and fields of this board"
                  title="Labels & fields of this board"
                  className="text-muted-foreground"
                  onClick={() => openFeatureSettings()}
                >
                  <Settings2Icon />
                </Button>
              </header>
              <dl className="grid grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 px-4 py-3">
                {properties.map((key) => (
                  <PropertyRow key={key} {...featureProps(key)} />
                ))}
              </dl>
            </section>
          )}
          {sections.map((key) => (
            <FeatureSection key={key} {...featureProps(key)} />
          ))}
          {shown.length === 0 && (
            <div className="flex flex-col items-center gap-1 border-t px-4 py-6 text-center">
              <SparklesIcon className="size-5 text-muted-foreground" />
              <p className="text-sm font-medium">Just a title for now</p>
              <p className="text-sm text-muted-foreground">
                {canEdit ? "Use Add to give it labels, people, a description, checklists and more." : "Nothing else has been added to this card."}
              </p>
            </div>
          )}
        </div>
        <CardComments cardId={data.id} canComment={canEdit} className="lg:border-l" />
      </div>
    </>
  );
}

// The window of the card named in the URL (?card=…). Keyed by card, so its state resets per card
export function CardDialog() {
  const { openCardId, closeCard } = useBoardContent();
  return (
    <Dialog open={openCardId !== null} onOpenChange={(open) => !open && closeCard()}>
      <DialogContent showCloseButton={false} className="flex max-h-[90svh] flex-col gap-0 overflow-y-auto p-0 sm:max-w-3xl lg:max-w-5xl lg:overflow-hidden">
        {openCardId && <CardWindow key={openCardId} cardId={openCardId} />}
      </DialogContent>
    </Dialog>
  );
}
