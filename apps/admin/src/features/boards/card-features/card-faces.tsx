import { CARD_FEATURE_KEYS, type CardFaces, type CardFeatureKey } from "@ember/contracts";
import { MessageSquareIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FaceBadge } from "./face-badge";
import { cardFeatureUIs } from "./registry";
import type { CardFaceBasics, CardFeatureUI } from "./types";

const uiOf = (key: CardFeatureKey) => cardFeatureUIs[key] as unknown as CardFeatureUI<CardFeatureKey>;

// Goes through the same features in the same order every time, so it can call their hooks
function useSlot(slot: "top" | "badges" | "end", faces: CardFaces, card: CardFaceBasics) {
  return CARD_FEATURE_KEYS.flatMap((key) => {
    const ui = uiOf(key);
    if (!ui.Face || (ui.faceSlot ?? "badges") !== slot) return [];
    const face = ui.useFace ? ui.useFace(card.id, faces[key]) : faces[key];
    if (face === undefined) return [];
    return [<ui.Face key={key} face={face as never} card={card} />];
  });
}

// What features show above a card's title, e.g. its labels
export function CardFacesTop({ faces, card }: { faces: CardFaces; card: CardFaceBasics }) {
  const items = useSlot("top", faces, card);
  return items.length ? <span className="mb-1.5 flex flex-wrap gap-1">{items}</span> : null;
}

// The row under a card's title: badges, then avatars and the like at the end
export function CardFaceBadges({ faces, card, className }: { faces: CardFaces; card: CardFaceBasics; className?: string }) {
  const badges = useSlot("badges", faces, card);
  const end = useSlot("end", faces, card);
  const comments = card.comments ?? 0;
  if (!badges.length && !end.length && !comments) return null;
  return (
    <span className={cn("mt-1.5 flex flex-wrap items-center gap-1", className)}>
      {badges}
      {comments > 0 && (
        <FaceBadge icon={MessageSquareIcon} label={comments === 1 ? "1 comment" : `${comments} comments`}>
          {comments}
        </FaceBadge>
      )}
      {end.length > 0 && <span className="ml-auto flex items-center gap-1">{end}</span>}
    </span>
  );
}
