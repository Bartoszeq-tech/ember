import type { CardFeatureKey } from "@ember/contracts";
import { assigneesUI } from "./assignees";
import { checklistUI } from "./checklist";
import { coverUI } from "./cover";
import { customFieldsUI } from "./custom-fields";
import { descriptionUI } from "./description";
import { dueDateUI } from "./due-date";
import { labelsUI } from "./labels";
import { linksUI } from "./links";
import type { CardFeatureUI } from "./types";

/**
 * The UI of every card feature, keyed like CARD_FEATURES in @ember/contracts. The type demands an entry
 * for each feature defined there, so a new feature can't be forgotten here. The card window lists features
 * in the order of CARD_FEATURES.
 */
export const cardFeatureUIs: { [K in CardFeatureKey]: CardFeatureUI<K> } = {
  labels: labelsUI,
  assignees: assigneesUI,
  dueDate: dueDateUI,
  cover: coverUI,
  customFields: customFieldsUI,
  description: descriptionUI,
  checklist: checklistUI,
  links: linksUI,
};
