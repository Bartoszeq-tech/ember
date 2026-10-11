"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ShieldCheckIcon, TimerOffIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/client";
import { authRoutes, homeRoute } from "@/lib/auth/routes";
import { AuthHeading } from "./auth-heading";

const TOTP_LENGTH = 6;
const expiredChallengeCodes = new Set(["INVALID_TWO_FACTOR_COOKIE", "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE"]);

type Method = "totp" | "backup";
type VerifyError = { code?: string; message?: string; status?: number };

function describeError(error: VerifyError, method: Method) {
  if (error.status === 429 && error.code !== "ACCOUNT_TEMPORARILY_LOCKED") {
    return "Too many attempts. Wait a few seconds and try again.";
  }
  if (error.code === "INVALID_CODE") {
    return "That code didn't work. Check your authenticator app and try the latest one.";
  }
  if (error.code === "INVALID_BACKUP_CODE") {
    return "That backup code is invalid or has already been used.";
  }
  return error.message ?? (method === "totp" ? "Could not verify your code" : "Could not verify your backup code");
}

function ExpiredChallenge() {
  return (
    <div className="flex flex-col gap-6">
      <AuthHeading
        icon={<TimerOffIcon />}
        title="Sign-in expired"
        description="Your verification step timed out or had too many attempts. Sign in again to get a new one."
      />
      <Button size="lg" className="w-full" nativeButton={false} render={<Link href={authRoutes.login} />}>
        Back to sign in
      </Button>
    </div>
  );
}

export function TwoFactorForm() {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("totp");
  const [code, setCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmedCode = code.trim();
  const canSubmit = method === "totp" ? trimmedCode.length === TOTP_LENGTH : trimmedCode.length > 0;

  async function verify(value: string) {
    if (isSubmitting) {
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const { error: verifyError } =
      method === "totp"
        ? await authClient.twoFactor.verifyTotp({ code: value, trustDevice })
        : await authClient.twoFactor.verifyBackupCode({ code: value, trustDevice });

    if (verifyError) {
      setIsSubmitting(false);
      if (verifyError.code && expiredChallengeCodes.has(verifyError.code)) {
        setExpired(true);
        return;
      }
      setError(describeError(verifyError, method));
      setCode("");
      return;
    }

    router.replace(homeRoute);
    router.refresh();
  }

  function switchMethod() {
    setMethod((current) => (current === "totp" ? "backup" : "totp"));
    setCode("");
    setError(null);
  }

  if (expired) {
    return <ExpiredChallenge />;
  }

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading
        icon={<ShieldCheckIcon />}
        title="Two-factor"
        description={
          method === "totp"
            ? "Enter the 6-digit code from your authenticator app."
            : "Enter one of the backup codes you saved when you set up two-factor authentication."
        }
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) verify(trimmedCode);
        }}
        noValidate
      >
        <FieldGroup>
          {error && <ErrorAlert title="Couldn't verify" message={error} />}

          {method === "totp" ? (
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="totp-code" className="sr-only">
                Authentication code
              </FieldLabel>
              <InputOTP
                id="totp-code"
                maxLength={TOTP_LENGTH}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={setCode}
                onComplete={verify}
                disabled={isSubmitting}
                aria-invalid={!!error}
                autoFocus
                containerClassName="w-full"
              >
                <InputOTPGroup className="w-full">
                  {Array.from({ length: TOTP_LENGTH }, (_, index) => (
                    <InputOTPSlot key={index} index={index} aria-invalid={!!error} className="h-12 flex-1 text-lg" />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </Field>
          ) : (
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="backup-code">Backup code</FieldLabel>
              <Input
                id="backup-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="xxxxx-xxxxx"
                className="font-mono"
                disabled={isSubmitting}
                aria-invalid={!!error}
                autoFocus
              />
              <FieldDescription>Each backup code works only once.</FieldDescription>
            </Field>
          )}

          <Field orientation="horizontal">
            <Checkbox
              id="trust-device"
              checked={trustDevice}
              onCheckedChange={(checked) => setTrustDevice(checked === true)}
              disabled={isSubmitting}
            />
            <FieldLabel htmlFor="trust-device" className="font-normal">
              Trust this device for 30 days
            </FieldLabel>
          </Field>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !canSubmit}>
            {isSubmitting && <Spinner />}
            {isSubmitting ? "Verifying…" : "Verify"}
          </Button>

          <div className="flex items-center justify-between gap-2 text-sm">
            <button
              type="button"
              onClick={switchMethod}
              disabled={isSubmitting}
              className="text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none"
            >
              {method === "totp" ? "Use a backup code" : "Use authenticator app"}
            </button>
            <Link href={authRoutes.login} className="text-muted-foreground transition-colors hover:text-foreground">
              Back to sign in
            </Link>
          </div>
        </FieldGroup>
      </form>
    </div>
  );
}
