import type { Locale, Messages } from "@anymatch/i18n";

// Types translation keys and locales from the English messages, so typos fail type-checking
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
