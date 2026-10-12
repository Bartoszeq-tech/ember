import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { roleColors, type RoleColor } from "../role-colors";

type RoleBadgeProps = {
  role: { name: string; color: RoleColor };
  // Where the role applies, e.g. a tournament name; omitted when the context makes it obvious
  scope?: string;
  className?: string;
};

export function RoleBadge({ role, scope, className }: RoleBadgeProps) {
  const color = roleColors[role.color];

  return (
    <Badge variant="outline" className={cn("gap-1.5", color.badge, className)}>
      <span aria-hidden className={cn("size-1.5 rounded-full", color.swatch)} />
      {role.name}
      {scope && <span className="font-normal opacity-70">· {scope}</span>}
    </Badge>
  );
}
