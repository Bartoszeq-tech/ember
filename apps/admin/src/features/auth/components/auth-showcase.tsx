import { cn } from "@/lib/utils";
import { BracketArt } from "./bracket-art";

// Visual half of the auth screen. Swap the art for a <Image> here to use a photo instead.
export function AuthShowcase({ className }: { className?: string }) {
  return (
    <aside
      // Always dark so it reads as an image regardless of the active theme
      className={cn("dark relative flex-col justify-between overflow-hidden bg-background p-8 text-foreground", className)}
    >
      <div aria-hidden className="absolute inset-0 bg-grid opacity-60" />
      <div aria-hidden className="absolute -top-24 -right-24 size-96 rounded-full bg-primary/30 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 -left-16 size-80 rounded-full bg-chart-3/20 blur-3xl" />

      <div className="relative flex flex-1 items-center py-6">
        <BracketArt className="w-full" />
      </div>

      <div className="relative space-y-3">
        <h2 className="font-heading text-2xl leading-tight font-bold tracking-wide uppercase">
          Run the bracket.
          <br />
          <span className="text-primary">Own the stage.</span>
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Tournaments managed from one place.
        </p>
      </div>
    </aside>
  );
}
