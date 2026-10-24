import { GlobeIcon, TrophyIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function ScopeBadge({ tournamentScoped }: { tournamentScoped: boolean }) {
  return tournamentScoped ? (
    <Badge variant="outline" className="text-muted-foreground">
      <TrophyIcon /> Tournament
    </Badge>
  ) : (
    <Badge variant="outline" className="text-muted-foreground">
      <GlobeIcon /> Instance
    </Badge>
  );
}
