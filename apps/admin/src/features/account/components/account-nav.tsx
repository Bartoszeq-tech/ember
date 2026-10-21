"use client";

import { SubNav } from "@/components/layout/sub-nav";
import { accountNavigation } from "@/config/navigation";

// The nav items hold icon components, which can't be passed from the server layout, so they're read here
export function AccountNav() {
  return <SubNav label="Account" items={accountNavigation} />;
}
