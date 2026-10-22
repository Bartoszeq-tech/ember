"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { IconSelect, type IconSelectItem } from "@/components/shared/icon-select";
import { themes, type ThemeOption } from "@/config/themes";
import { cn } from "@/lib/utils";

const items: IconSelectItem<ThemeOption["value"]>[] = themes.map((option) => ({
  value: option.value,
  label: option.label,
  icon: (
    <span className="flex size-6 items-center justify-center rounded-md bg-muted text-muted-foreground">
      <option.icon className="size-3.5" />
    </span>
  ),
}));

export function ThemeSelect({ id, className }: { id?: string; className?: string }) {
  const { theme, setTheme } = useTheme();
  // The stored theme is only known in the browser, so the server renders an empty trigger
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <IconSelect
      id={id}
      items={items}
      value={mounted ? ((theme as ThemeOption["value"] | undefined) ?? "system") : null}
      onValueChange={setTheme}
      disabled={!mounted}
      className={cn("w-44", className)}
    />
  );
}
