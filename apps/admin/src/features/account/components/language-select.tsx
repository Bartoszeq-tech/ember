"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { localeNames, locales, type Locale } from "@anymatch/i18n";
import { IconSelect, type IconSelectItem } from "@/components/shared/icon-select";
import { setLocale } from "@/i18n/actions";
import { cn } from "@/lib/utils";

// SVGs rather than emoji, which Windows renders as plain letters
const localeFlags: Record<Locale, string> = {
  en: "/flags/gb.svg",
  pl: "/flags/pl.svg",
};

export const localeItems: IconSelectItem<Locale>[] = locales.map((locale) => ({
  value: locale,
  label: localeNames[locale],
  icon: (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={localeFlags[locale]} alt="" className="h-3.5 w-5 rounded-[3px] object-cover ring-1 ring-border" />
  ),
}));

export function LanguageSelect({ id, className }: { id?: string; className?: string }) {
  const router = useRouter();
  const locale = useLocale();
  // Shows the new choice straight away while the page re-renders in that language
  const [selected, setSelected] = useOptimistic(locale);
  const [, startTransition] = useTransition();

  function changeLocale(value: Locale) {
    if (value === locale) return;
    startTransition(async () => {
      setSelected(value);
      await setLocale(value);
      // Re-render server components with the new locale
      router.refresh();
    });
  }

  return <IconSelect id={id} items={localeItems} value={selected} onValueChange={changeLocale} className={cn("w-44", className)} />;
}
