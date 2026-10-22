import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { getMessages, isLocale, LOCALE_COOKIE, negotiateLocale } from "@anymatch/i18n";

// The locale lives in a cookie rather than the URL; first visits fall back to the browser's language
export default getRequestConfig(async () => {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : negotiateLocale((await headers()).get("accept-language"));

  return { locale, messages: getMessages(locale) };
});
