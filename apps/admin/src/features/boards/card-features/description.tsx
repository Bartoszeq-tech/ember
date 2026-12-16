"use client";

import { useState } from "react";
import { DESCRIPTION_MAX_LENGTH } from "@ember/contracts";
import { TextIcon } from "lucide-react";
import { Markdown } from "@/components/shared/markdown";
import { FaceBadge } from "./face-badge";
import { MarkdownEditor } from "./markdown-editor";
import { defineCardFeatureUI } from "./types";

export const descriptionUI = defineCardFeatureUI<"description">({
  label: "Description",
  icon: TextIcon,
  description: "Formatted notes with links, lists and images",
  keywords: ["notes", "details", "text", "about", "markdown", "images", "links", "pictures"],
  Face: () => <FaceBadge icon={TextIcon} label="This card has a description" />,
  Section: function DescriptionSection({ value, canEdit, save, discard, card }) {
    const [editing, setEditing] = useState(false);

    if (value === null || editing) {
      return (
        <MarkdownEditor
          initial={value ?? ""}
          cardId={card.id}
          placeholder="Add more detail… Markdown works, and images can be pasted in."
          maxLength={DESCRIPTION_MAX_LENGTH}
          onSave={save}
          onClose={() => {
            setEditing(false);
            discard();
          }}
        />
      );
    }
    return (
      <div
        onClick={(event) => {
          // Links and images open; clicking anywhere else edits
          if (canEdit && !(event.target as HTMLElement).closest("a")) setEditing(true);
        }}
        title={canEdit ? "Click to edit" : undefined}
        className={canEdit ? "-mx-2 cursor-text rounded-md px-2 py-1 hover:bg-muted/50" : undefined}
      >
        <Markdown>{value}</Markdown>
      </div>
    );
  },
});
