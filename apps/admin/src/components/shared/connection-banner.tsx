"use client";

import { useSyncExternalStore } from "react";
import { onlineManager } from "@tanstack/react-query";
import { WifiOffIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Spinner } from "@/components/ui/spinner";

const subscribe = (callback: () => void) => onlineManager.subscribe(callback);

export function ConnectionBanner() {
  const t = useTranslations("connection");
  const online = useSyncExternalStore(subscribe, () => onlineManager.isOnline(), () => true);

  if (online) return null;

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center">
      <div className="h-0.5 w-full bg-destructive" />
      <div className="flex items-center gap-2 rounded-b-lg bg-destructive px-4 py-1.5 text-sm font-medium text-white shadow-lg animate-in fade-in slide-in-from-top-2">
        <WifiOffIcon aria-hidden className="size-4" />
        {t("reconnecting")}
        <Spinner aria-hidden className="size-3.5 opacity-80" />
      </div>
    </div>
  );
}
