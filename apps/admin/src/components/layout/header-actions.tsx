"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export const HEADER_ACTIONS_ID = "app-header-actions";

// Puts page-specific controls in the top-right corner of the app header, e.g. a board's view switch
export function HeaderActions({ children }: { children: React.ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => setTarget(document.getElementById(HEADER_ACTIONS_ID)), []);
  return target ? createPortal(children, target) : null;
}
