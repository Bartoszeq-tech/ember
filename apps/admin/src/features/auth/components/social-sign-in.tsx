"use client";

import { useState } from "react";
import type { OAuthProvider } from "@ember/contracts";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/client";
import { homeRoute } from "@/lib/auth/routes";
import { cn } from "@/lib/utils";
import { oauthProviders } from "../providers";

type SocialSignInProps = {
  providers: OAuthProvider[];
  // Where a failed sign-in comes back to, with `?error=` added
  errorPath: string;
  disabled?: boolean;
  onStart?: () => void | Promise<void>;
  onError: (message: string) => void;
};

export function SocialSignIn({ providers, errorPath, disabled, onStart, onError }: SocialSignInProps) {
  const [pending, setPending] = useState<OAuthProvider | null>(null);

  async function signIn(provider: OAuthProvider) {
    setPending(provider);
    try {
      await onStart?.();
      const { error } = await authClient.signIn.social({ provider, callbackURL: homeRoute, errorCallbackURL: errorPath });
      // On success the browser is already leaving for the provider, so the button keeps its spinner
      if (!error) return;
      onError(error.message ?? "Sign in failed");
    } catch {
      onError("Could not reach the server. Try again.");
    }
    setPending(null);
  }

  return (
    <div className={cn("grid gap-2", providers.length > 1 && "sm:grid-cols-2")}>
      {providers.map((id, index) => {
        const { label, icon: Icon } = oauthProviders[id];
        const alone = providers.length % 2 === 1 && index === providers.length - 1;
        return (
          <Button
            key={id}
            type="button"
            variant="outline"
            size="lg"
            className={cn(alone && providers.length > 1 && "sm:col-span-2")}
            disabled={disabled || pending !== null}
            onClick={() => signIn(id)}
          >
            {pending === id ? <Spinner /> : <Icon />}
            {providers.length === 1 ? `Continue with ${label}` : label}
          </Button>
        );
      })}
    </div>
  );
}
