import type { CardFeatureKey } from "@ember/contracts";
import { syncCardImages } from "./card-images.js";

/**
 * Optional server-side reactions to a card feature being saved (value is null when it's removed).
 * Most features need none: the data is validated and stored generically. Add one when saving has side
 * effects, like claiming uploaded files.
 */
type CardFeatureHooks = { afterSave?: (cardId: string, value: unknown) => Promise<void> };

export const cardFeatureHooks: Partial<Record<CardFeatureKey, CardFeatureHooks>> = {
  description: { afterSave: (cardId, value) => syncCardImages(cardId, typeof value === "string" ? value : null) },
};
