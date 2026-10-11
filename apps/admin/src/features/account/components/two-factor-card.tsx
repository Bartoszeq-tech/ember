"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  useConfirmTwoFactor,
  useDisableTwoFactor,
  useEnableTwoFactor,
  useHasPassword,
  useRegenerateBackupCodes,
  useTwoFactorEnabled,
} from "../hooks/use-security";

// Bare-bones setup for development; meant to be replaced by a designed flow (QR code etc.)

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">
        Save these backup codes. Each one signs you in once if you lose your authenticator. They won't be shown again.
      </p>
      <pre className="border bg-muted p-3 font-mono text-sm">{codes.join("\n")}</pre>
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() =>
          navigator.clipboard.writeText(codes.join("\n")).then(
            () => toast.success("Backup codes copied"),
            () => toast.error("Could not copy"),
          )
        }
      >
        Copy codes
      </Button>
    </div>
  );
}

function PasswordInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Field>
      <FieldLabel htmlFor="two-factor-password">Current password</FieldLabel>
      <Input
        id="two-factor-password"
        type="password"
        autoComplete="current-password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

function SetupFlow({ requiresPassword }: { requiresPassword: boolean }) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const enable = useEnableTwoFactor();
  const confirm = useConfirmTwoFactor();

  if (!enable.data) {
    return (
      <div className="grid gap-4">
        {enable.error && <ErrorAlert error={enable.error} />}
        {requiresPassword && <PasswordInput value={password} onChange={setPassword} />}
        <Button
          className="justify-self-start"
          disabled={enable.isPending || (requiresPassword && !password)}
          onClick={() => enable.mutate(requiresPassword ? password : undefined)}
        >
          {enable.isPending && <Spinner />}
          Set up authenticator
        </Button>
      </div>
    );
  }

  const secret = new URL(enable.data.totpURI).searchParams.get("secret");

  return (
    <div className="grid gap-4">
      <Field>
        <FieldLabel>Secret key</FieldLabel>
        <code className="border bg-muted p-2 font-mono text-sm break-all select-all">{secret}</code>
        <FieldDescription>
          Add it to your authenticator app manually, or open the URI below on a device with one installed.
        </FieldDescription>
        <code className="border bg-muted p-2 font-mono text-xs break-all text-muted-foreground select-all">
          {enable.data.totpURI}
        </code>
      </Field>

      <BackupCodes codes={enable.data.backupCodes} />

      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          confirm.mutate(code.trim(), {
            onSuccess: () => toast.success("Two-factor authentication enabled"),
          });
        }}
      >
        {confirm.error && <ErrorAlert error={confirm.error} />}
        <Field>
          <FieldLabel htmlFor="two-factor-confirm">Code from the app</FieldLabel>
          <Input
            id="two-factor-confirm"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className="max-w-40 font-mono"
          />
        </Field>
        <Button type="submit" className="justify-self-start" disabled={confirm.isPending || code.trim().length !== 6}>
          {confirm.isPending && <Spinner />}
          Verify and enable
        </Button>
      </form>
    </div>
  );
}

function ManageFlow({ requiresPassword }: { requiresPassword: boolean }) {
  const [password, setPassword] = useState("");
  const regenerate = useRegenerateBackupCodes();
  const disable = useDisableTwoFactor();
  const error = regenerate.error ?? disable.error;
  const blocked = requiresPassword && !password;
  const passwordArg = requiresPassword ? password : undefined;

  return (
    <div className="grid gap-4">
      {error && <ErrorAlert error={error} />}
      {requiresPassword && <PasswordInput value={password} onChange={setPassword} />}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={blocked || regenerate.isPending}
          onClick={() => {
            disable.reset();
            regenerate.mutate(passwordArg);
          }}
        >
          {regenerate.isPending && <Spinner />}
          Regenerate backup codes
        </Button>
        <Button
          variant="destructive"
          disabled={blocked || disable.isPending}
          onClick={() => {
            regenerate.reset();
            disable.mutate(passwordArg, { onSuccess: () => toast.success("Two-factor authentication disabled") });
          }}
        >
          {disable.isPending && <Spinner />}
          Disable 2FA
        </Button>
      </div>
      {regenerate.data && <BackupCodes codes={regenerate.data.backupCodes} />}
    </div>
  );
}

function TwoFactorCardBody() {
  const enabled = useTwoFactorEnabled();
  const hasPassword = useHasPassword();

  if (enabled.isPending || hasPassword.isPending) {
    return (
      <CardContent>
        <Skeleton className="h-9" />
      </CardContent>
    );
  }

  if (enabled.isError || hasPassword.isError) {
    return (
      <CardContent>
        <ErrorAlert error={enabled.error ?? hasPassword.error} />
      </CardContent>
    );
  }

  return (
    <CardContent>
      {enabled.data ? (
        <ManageFlow requiresPassword={hasPassword.data} />
      ) : (
        <SetupFlow requiresPassword={hasPassword.data} />
      )}
    </CardContent>
  );
}

export function TwoFactorCard() {
  const enabled = useTwoFactorEnabled();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-factor authentication</CardTitle>
        <CardDescription>Require a code from an authenticator app after signing in.</CardDescription>
        {enabled.data !== undefined && (
          <CardAction>
            <Badge variant={enabled.data ? "default" : "outline"}>{enabled.data ? "On" : "Off"}</Badge>
          </CardAction>
        )}
      </CardHeader>
      <TwoFactorCardBody />
    </Card>
  );
}
