import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type SettingsFieldProps = {
  label: React.ReactNode;
  description?: React.ReactNode;
  // Points the label at the control; omit for controls that aren't a single input
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
};

// Label and help text on the left, the control on the right; stacks on small screens. Meant for a divide-y list.
export function SettingsField({ label, description, htmlFor, children, className }: SettingsFieldProps) {
  return (
    <div
      className={cn(
        "grid gap-3 py-5 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] md:gap-8",
        !description && "md:items-center",
        className,
      )}
    >
      <div className="grid content-start gap-1">
        {htmlFor ? (
          <Label htmlFor={htmlFor}>{label}</Label>
        ) : (
          <span className="text-sm leading-snug font-medium">{label}</span>
        )}
        {description && <p className="text-xs leading-snug text-muted-foreground/90">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
