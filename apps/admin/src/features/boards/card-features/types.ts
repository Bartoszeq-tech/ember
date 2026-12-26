import type { ComponentType } from "react";
import type {
  CardFeatureFace,
  CardFeatureKey,
  CardFeatureSettings,
  CardFeatureValue,
  CardFeatureWithSettings,
} from "@ember/contracts";
import type { LucideIcon } from "lucide-react";

// What a feature's badge on the card's front knows about the card, besides its own data
export type CardFaceBasics = {
  id: string;
  // The card's one status, shared by all features
  done: boolean;
  // How many comments it has, where that's known
  comments?: number;
};

// What a feature's section in the card window knows about the card
export type CardBasics = CardFaceBasics & { listId: string };

export type CardFeatureSectionProps<K extends CardFeatureKey> = {
  card: CardBasics;
  // The saved data, or null while the feature is being added and nothing is saved yet
  value: CardFeatureValue<K> | null;
  canEdit: boolean;
  // Saves new data. Changes show at once and sync live to everyone viewing the board. Only what differs from
  // `base` is applied, so others' changes stay; it's the current `value` unless editing started from an earlier one
  save: (value: CardFeatureValue<K>, base?: CardFeatureValue<K> | null) => void;
  // Removes the feature from the card, e.g. when its last label is unticked
  remove: () => void;
  // Gives up adding the feature (only does something while `value` is null)
  discard: () => void;
};

export type CardFeatureSettingsProps<K extends CardFeatureWithSettings> = {
  value: CardFeatureSettings<K>;
  save: (value: CardFeatureSettings<K>) => void;
  canEdit: boolean;
};

/**
 * How a card feature looks. The card window puts `Section` in its own section with the icon, label and a
 * remove button, and offers the feature in its searchable "Add" menu while the card doesn't have it.
 * Board-wide settings (the board's labels, its custom fields) read with useFeatureSettings(key), and are
 * edited in the board's "Labels & fields" window, where `Settings` appears as a tab.
 */
export type CardFeatureUI<K extends CardFeatureKey> = {
  label: string;
  icon: LucideIcon;
  // One line under the label in the "Add" menu
  description: string;
  // Other words people might search the "Add" menu with
  keywords?: string[];
  // The feature's part of the card window
  Section: ComponentType<CardFeatureSectionProps<K>>;
  // A short value (labels, people, a date) shown as a row of the window's compact "Details" panel instead of
  // a section of its own. Rows are label | Section | remove
  property?: boolean;
  // For properties that render their own rows (custom fields: one row per field): Section is placed straight
  // into the panel's 3-column grid, so it must lay out its own cells (e.g. with `contents` wrappers)
  ownRows?: boolean;
  // Shows the feature on a card that has no value of its own (the board's fields, links from other cards)
  useAlwaysShown?: (cardId: string) => boolean;
  // Replaces adding the feature from the "Add" menu (null keeps it out of the menu)
  useAddAction?: () => (() => void) | null;
  // Extra buttons in the section's header, next to remove (e.g. "Manage fields")
  Actions?: ComponentType<CardFeatureSectionProps<K>>;
  // A small badge on the front of the card. Needs a `face` in the feature's definition in @ember/contracts
  Face?: ComponentType<{ face: CardFeatureFace<K>; card: CardFaceBasics }>;
  // Adjusts what the badge shows using the rest of the board, also for cards without a value of their own
  useFace?: (cardId: string, face: CardFeatureFace<K> | undefined) => CardFeatureFace<K> | undefined;
  // Where the badge goes: above the title (labels), in the row of badges below it, or at its end (avatars)
  faceSlot?: "top" | "badges" | "end";
  // Board-wide settings, for features defined with `settings`
  Settings?: K extends CardFeatureWithSettings ? ComponentType<CardFeatureSettingsProps<K>> : never;
};

export function defineCardFeatureUI<K extends CardFeatureKey>(ui: CardFeatureUI<K>) {
  return ui;
}
