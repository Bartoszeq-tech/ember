import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { getMessages, isLocale, LOCALE_COOKIE, negotiateLocale } from "@ember/i18n";

export default getRequestConfig(async () => {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : negotiateLocale((await headers()).get("accept-language"));

  return { locale, messages: getMessages(locale) };
});
