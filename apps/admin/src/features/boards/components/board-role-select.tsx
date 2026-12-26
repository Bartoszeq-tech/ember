"use client";

import { BOARD_ROLES, type BoardRole } from "@ember/contracts";
import { EyeIcon, ShieldIcon, UserIcon } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { boardRoles } from "../board-styles";

// Most access first, the order roles are listed and members are sorted in
export const ROLES_BY_ACCESS = [...BOARD_ROLES].reverse();
const roleItems = ROLES_BY_ACCESS.map((role) => ({ value: role, label: boardRoles[role].label }));
export const roleIcons: Record<BoardRole, typeof ShieldIcon> = { admin: ShieldIcon, member: UserIcon, observer: EyeIcon };

// Picks what someone can do on a board
export function BoardRoleSelect({
  value,
  onChange,
  disabled,
  label,
  title,
  size = "default",
}: {
  value: BoardRole;
  onChange: (role: BoardRole) => void;
  disabled?: boolean;
  label: string;
  // Explains why the select is disabled, when it is
  title?: string;
  // "default" matches the height of inputs next to it; "sm" fits inside member rows
  size?: "sm" | "default";
}) {
  return (
    <Select items={roleItems} value={value} onValueChange={(next) => next && onChange(next as BoardRole)} disabled={disabled}>
      <SelectTrigger size={size} className="w-32 shrink-0" aria-label={label} title={title}>
        <SelectValue />
      </SelectTrigger>
      {/* Opens below the trigger, wider than it, so each role's description fits on its own line */}
      <SelectContent alignItemWithTrigger={false} align="end" className="w-72">
        {roleItems.map((item) => {
          const Icon = roleIcons[item.value];
          return (
            <SelectItem key={item.value} value={item.value} className="h-auto items-start py-2">
              <span className="flex gap-2.5 whitespace-normal">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="grid gap-0.5">
                  <span className="font-medium">{item.label}</span>
                  <span className="text-xs text-muted-foreground">{boardRoles[item.value].description}</span>
                </span>
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
