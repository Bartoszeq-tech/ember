import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// Counts picked to hit every Polish plural form (one, few, many)
const demoCounts = [1, 3, 5];

export async function I18nDemoCard({ name }: { name: string }) {
  const t = await getTranslations("overview.i18nDemo");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-1.5 text-sm">
        <p>{t("greeting", { name })}</p>
        {demoCounts.map((count) => (
          <p key={count} className="text-muted-foreground">
            {t("tournaments", { count })}
          </p>
        ))}
        <p className="text-muted-foreground">{t("today", { date: new Date() })}</p>
        <p className="text-muted-foreground">{t("prizePool", { amount: 12500 })}</p>
        <p className="text-muted-foreground">{t("fallback")}</p>
      </CardContent>
    </Card>
  );
}
