"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);

    const { error: signInError } = await authClient.signIn.email({
      email,
      password,
    });

    setPending(false);

    if (signInError) {
      setError(signInError.message ?? "Sign in failed");
      return;
    }

    router.replace("/");
    router.refresh();
  }

  async function onDiscord() {
    setError(null);
    await authClient.signIn.social({
      provider: "discord",
      callbackURL: "/",
      errorCallbackURL: "/auth/login",
    });
  }

  async function onTwitch() {
    setError(null);
    await authClient.signIn.social({
      provider: "twitch",
      callbackURL: "/",
      errorCallbackURL: "/auth/login",
    });
  }

  return (
    <>
      {(error || oauthError) && (
        <p className="mt-4 text-sm text-destructive">
          {error ??
            (oauthError === "signup_disabled"
              ? "No matching account. Discord login is only allowed for existing admins with a verified matching email."
              : `Sign in failed: ${oauthError}`)}
        </p>
      )}

      <form className="mt-8 flex flex-col gap-3" onSubmit={onSubmit}>
        <input
          className="border border-input bg-background px-3 py-2"
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="border border-input bg-background px-3 py-2"
          type="password"
          placeholder="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button
          type="submit"
          className="bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
          disabled={pending}
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
        <div className="h-px flex-1 bg-border" />
        or
        <div className="h-px flex-1 bg-border" />
      </div>

      <button
        type="button"
        onClick={onDiscord}
        className="border border-border px-3 py-2"
      >
        Continue with Discord
      </button>
      <button
        type="button"
        onClick={onTwitch}
        className="border border-border px-3 py-2"
      >
        Continue with Twitch
      </button>
    </>
  );
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">AnyMatch Admin</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sign in to continue</p>
      <Suspense fallback={<p className="mt-8 text-sm text-muted-foreground">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
