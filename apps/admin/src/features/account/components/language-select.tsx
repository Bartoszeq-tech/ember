"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { isLocale, localeNames, locales, type Locale } from "@anymatch/i18n";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setLocale } from "@/i18n/actions";
import { cn } from "@/lib/utils";

// SVGs rather than emoji, which Windows renders as plain letters
const localeFlags: Record<Locale, string> = {
  en: "/flags/gb.svg",
  pl: "/flags/pl.svg",
};

const items = locales.map((locale) => ({ value: locale, label: localeNames[locale] }));

function LocaleOption({ locale }: { locale: Locale }) {
  return (
    <span className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={localeFlags[locale]}
        alt=""
        className="h-3.5 w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-border"
      />
      {localeNames[locale]}
    </span>
  );
}

export function LanguageSelect({ id, className }: { id?: string; className?: string }) {
  const router = useRouter();
  const locale = useLocale();
  // Shows the new choice straight away while the page re-renders in that language
  const [selected, setSelected] = useOptimistic(locale);
  const [, startTransition] = useTransition();

  function changeLocale(value: unknown) {
    if (!isLocale(value) || value === locale) return;
    startTransition(async () => {
      setSelected(value);
      await setLocale(value);
      // Re-render server components with the new locale
      router.refresh();
    });
  }

  return (
    <Select items={items} value={selected} onValueChange={changeLocale}>
      <SelectTrigger id={id} className={cn("w-40", className)}>
        <SelectValue>{(value: Locale) => <LocaleOption locale={value} />}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {locales.map((option) => (
          <SelectItem key={option} value={option}>
            <LocaleOption locale={option} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
