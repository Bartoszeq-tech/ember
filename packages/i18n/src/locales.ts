export const locales = ["en", "pl"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

// Shown in the language picker, each in its own language
export const localeNames: Record<Locale, string> = {
  en: "English",
  pl: "Polski",
};

export const LOCALE_COOKIE = "locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

// Picks the best supported locale from an Accept-Language header, e.g. "pl-PL,pl;q=0.9,en;q=0.8"
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const quality = params.find((param) => param.trim().startsWith("q="));
      return { language: tag.split("-")[0]!.toLowerCase(), q: quality ? Number(quality.trim().slice(2)) : 1 };
    })
    .filter(({ language, q }) => language && q > 0)
    .sort((a, b) => b.q - a.q);

  return preferred.map(({ language }) => language).find(isLocale) ?? defaultLocale;
}
