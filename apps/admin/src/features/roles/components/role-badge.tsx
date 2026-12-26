import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { rolePaint, type RoleColor } from "../role-colors";

type RoleBadgeProps = {
  role: { name: string; color: RoleColor };
  scope?: string;
  className?: string;
};

export function RoleBadge({ role, scope, className }: RoleBadgeProps) {
  const color = rolePaint(role.color);

  return (
    <Badge variant="outline" className={cn("gap-1.5", color.badge.className, className)} style={color.badge.style}>
      <span aria-hidden className={cn("size-1.5 rounded-full", color.swatch.className)} style={color.swatch.style} />
      {role.name}
      {scope && <span className="font-normal opacity-70">· {scope}</span>}
    </Badge>
  );
}
