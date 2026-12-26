"use client";

import { CARD_FEATURES_WITH_SETTINGS, type CardFeatureWithSettings } from "@ember/contracts";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cardFeatureUIs } from "../card-features/registry";
import { isSorting } from "../card-features/sortable-list";
import type { CardFeatureSettingsProps } from "../card-features/types";
import { useBoardContent } from "./board-content-provider";
import { useBoardDetail } from "./use-board-data";

// How many things each tab holds, shown beside its name
const settingsCount: Record<CardFeatureWithSettings, (settings: never) => number> = {
  labels: (settings: { labels: unknown[] }) => settings.labels.length,
  customFields: (settings: { fields: unknown[] }) => settings.fields.length,
};

// The board-wide settings of card features (its labels, its custom fields), one tab per feature
export function FeatureSettingsDialog() {
  const { settingsFeature, openFeatureSettings, closeFeatureSettings, canEdit, actions } = useBoardContent();
  const board = useBoardDetail();
  const tab: CardFeatureWithSettings = settingsFeature === true || settingsFeature === null ? CARD_FEATURES_WITH_SETTINGS[0] : settingsFeature;
  const ui = cardFeatureUIs[tab];
  const Settings = ui.Settings as React.ComponentType<CardFeatureSettingsProps<CardFeatureWithSettings>> | undefined;

  return (
    <Dialog open={settingsFeature !== null} onOpenChange={(open) => !open && !isSorting() && closeFeatureSettings()}>
      {/* The header and tabs stay put while the list scrolls */}
      <DialogContent className="flex max-h-[85svh] flex-col gap-0 p-0 sm:max-w-2xl">
        <div className="grid gap-4 border-b p-4">
          <DialogHeader>
            <DialogTitle>Labels &amp; fields</DialogTitle>
            <DialogDescription>
              Shared by every card on this board. Changes save as you make them.
              {!canEdit && " You can look, but only members can change them."}
            </DialogDescription>
          </DialogHeader>
          <SegmentedControl
            label="Setting"
            value={tab}
            onChange={(next) => openFeatureSettings(next)}
            options={CARD_FEATURES_WITH_SETTINGS.map((key) => ({
              value: key,
              label: cardFeatureUIs[key].label,
              icon: cardFeatureUIs[key].icon,
              count: board ? settingsCount[key](board.featureSettings[key] as never) : undefined,
            }))}
            className="justify-self-start"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {Settings && board && (
            <Settings
              key={tab}
              value={board.featureSettings[tab]}
              canEdit={canEdit}
              save={(value) => void actions.setFeatureSettings(tab, value as never, board.featureSettings[tab] as never)}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
