"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/client";
import { authRoutes, homeRoute } from "@/lib/auth/routes";
import { DiscordIcon, TwitchIcon } from "./provider-icons";

const providers = [
  { id: "discord", label: "Discord", icon: DiscordIcon },
  { id: "twitch", label: "Twitch", icon: TwitchIcon },
] as const;

type ProviderId = (typeof providers)[number]["id"];

type SocialSignInProps = {
  disabled?: boolean;
  onError: (message: string) => void;
};

export function SocialSignIn({ disabled, onError }: SocialSignInProps) {
  const [pendingProvider, setPendingProvider] = useState<ProviderId | null>(null);

  async function signIn(provider: ProviderId) {
    setPendingProvider(provider);
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: homeRoute,
      errorCallbackURL: authRoutes.login,
    });

    // On success the browser is already navigating to the provider
    if (error) {
      setPendingProvider(null);
      onError(error.message ?? "Sign in failed");
    }
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {providers.map((provider) => (
        <Button
          key={provider.id}
          type="button"
          variant="outline"
          size="lg"
          disabled={disabled || pendingProvider !== null}
          onClick={() => signIn(provider.id)}
        >
          {pendingProvider === provider.id ? <Spinner /> : <provider.icon />}
          {provider.label}
        </Button>
      ))}
    </div>
  );
}
