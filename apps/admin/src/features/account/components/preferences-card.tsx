import { LanguagesIcon, PaletteIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LanguageSelect } from "./language-select";
import { SettingRow } from "./setting-row";
import { ThemeSelect } from "./theme-select";

export function PreferencesCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Preferences</CardTitle>
        <CardDescription>How the admin panel looks and reads for you.</CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        <SettingRow
          icon={LanguagesIcon}
          title="Language"
          description="Used for the admin panel. Untranslated text shows in English."
          action={<LanguageSelect />}
        />
        <SettingRow
          icon={PaletteIcon}
          title="Theme"
          description="Light, dark, or follow your system setting. Saved in this browser."
          action={<ThemeSelect />}
        />
      </CardContent>
    </Card>
  );
}
