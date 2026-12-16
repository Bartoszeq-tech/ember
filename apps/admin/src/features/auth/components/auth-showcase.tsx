import { cn } from "@/lib/utils";

const columns = [
  { title: "To do", cards: [{ width: "w-4/5", tag: "bg-chart-2" }, { width: "w-3/5" }, { width: "w-2/3", tag: "bg-chart-4" }] },
  { title: "Doing", cards: [{ width: "w-3/4", tag: "bg-primary", active: true }, { width: "w-1/2" }] },
  { title: "Done", cards: [{ width: "w-2/3", tag: "bg-chart-4" }, { width: "w-4/5" }, { width: "w-1/2" }] },
];

// A tiny, decorative board: three lists of placeholder cards
function BoardPreview() {
  return (
    <div aria-hidden className="grid w-full grid-cols-3 gap-3">
      {columns.map((column, index) => (
        <div
          key={column.title}
          className={cn("grid content-start gap-2 rounded-xl bg-foreground/5 p-2.5 ring-1 ring-foreground/5", index === 1 && "translate-y-3")}
        >
          <span className="px-0.5 text-[0.6875rem] font-medium text-muted-foreground">{column.title}</span>
          {column.cards.map((card, cardIndex) => (
            <div
              key={cardIndex}
              className={cn(
                "grid gap-1.5 rounded-lg bg-card p-2.5 shadow-sm ring-1 ring-foreground/5",
                "active" in card && "-rotate-2 shadow-lg ring-primary/40",
              )}
            >
              {"tag" in card && <span className={cn("h-1.5 w-6 rounded-full", card.tag)} />}
              <span className={cn("h-1.5 rounded-full bg-foreground/15", card.width)} />
              <span className="h-1.5 w-2/5 rounded-full bg-foreground/10" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function AuthShowcase({ className }: { className?: string }) {
  return (
    <aside
      className={cn("dark relative flex-col justify-between overflow-hidden bg-background p-8 text-foreground", className)}
    >
      <div aria-hidden className="absolute inset-0 bg-dots opacity-50" />
      <div aria-hidden className="absolute -top-24 -right-24 size-96 rounded-full bg-primary/30 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 -left-16 size-80 rounded-full bg-chart-3/20 blur-3xl" />

      <div className="relative flex flex-1 items-center py-6">
        <BoardPreview />
      </div>

      <div className="relative space-y-3">
        <h2 className="font-heading text-3xl leading-tight font-bold tracking-tight">
          Keep the work glowing.
          <br />
          <span className="text-primary">One card at a time.</span>
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">Boards, lists and cards for everything your team is doing.</p>
      </div>
    </aside>
  );
}
