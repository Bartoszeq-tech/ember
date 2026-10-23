import type { Locale } from "../locales.js";
import enConnection from "./en/connection.json" with { type: "json" };
import enOverview from "./en/overview.json" with { type: "json" };
import plConnection from "./pl/connection.json" with { type: "json" };
import plOverview from "./pl/overview.json" with { type: "json" };

const en = {
  connection: enConnection,
  overview: enOverview,
};

export type Messages = typeof en;

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

const translations: Record<Exclude<Locale, "en">, DeepPartial<Messages>> = {
  pl: {
    connection: plConnection,
    overview: plOverview,
  },
};

type MessageTree = { [key: string]: string | MessageTree };

function mergeMessages(base: MessageTree, override: MessageTree): MessageTree {
  const merged: MessageTree = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const baseValue = base[key];
    merged[key] =
      typeof value === "object" && typeof baseValue === "object" ? mergeMessages(baseValue, value) : value;
  }
  return merged;
}

const cache = new Map<Locale, Messages>();

export function getMessages(locale: Locale): Messages {
  if (locale === "en") return en;

  let messages = cache.get(locale);
  if (!messages) {
    messages = mergeMessages(en, translations[locale] as MessageTree) as Messages;
    cache.set(locale, messages);
  }
  return messages;
}
