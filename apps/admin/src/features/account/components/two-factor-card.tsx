"use client";

import { useState } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  KeyRoundIcon,
  type LucideIcon,
  ScanQrCodeIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { IconTile, SettingRow } from "@/components/shared/setting-row";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import {
  useConfirmTwoFactor,
  useDisableTwoFactor,
  useEnableTwoFactor,
  useHasPassword,
  useRegenerateBackupCodes,
  useTwoFactorEnabled,
} from "../hooks/use-security";

const TOTP_LENGTH = 6;

function useCopy() {
  const [copied, setCopied] = useState(false);

  function copy(text: string, label: string) {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        toast.success(`${label} copied`);
        setTimeout(() => setCopied(false), 2000);
      },
      () => toast.error("Could not copy to the clipboard"),
    );
  }

  return { copied, copy };
}

function downloadBackupCodes(codes: string[]) {
  const text = `${siteConfig.name} backup codes\n\n${codes.join("\n")}\n`;
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "ember-backup-codes.txt" });
  link.click();
  URL.revokeObjectURL(url);
}

function PasswordField({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Current password</FieldLabel>
      <Input
        id={id}
        type="password"
        autoComplete="current-password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        autoFocus
      />
    </Field>
  );
}

function BackupCodesList({ codes }: { codes: string[] }) {
  const { copied, copy } = useCopy();

  return (
    <div className="grid gap-3">
      <ol className="grid grid-cols-2 gap-2">
        {codes.map((code, index) => (
          <li
            key={code}
            className="flex items-center gap-2.5 rounded-lg border bg-muted/30 px-3 py-2.5 transition-colors hover:bg-muted/60"
          >
            <span className="w-4 shrink-0 text-right font-mono text-[0.625rem] text-muted-foreground/60 tabular-nums">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1 truncate text-center font-mono text-sm font-medium tracking-wider select-all">
              {code}
            </span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={() => copy(codes.join("\n"), "Backup codes")}>
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button variant="outline" size="sm" onClick={() => downloadBackupCodes(codes)}>
          <DownloadIcon />
          Download
        </Button>
      </div>
    </div>
  );
}

const setupSteps = ["Scan", "Verify", "Save codes"] as const;

function WizardHeader({
  icon,
  tone = "primary",
  step,
  title,
  description,
}: {
  icon?: LucideIcon;
  tone?: "primary" | "success" | "muted";
  step?: number;
  title: React.ReactNode;
  description: React.ReactNode;
}) {
  return (
    <div className="grid gap-4">
      {icon && (
        <div className="flex items-center gap-3 pr-8">
          <IconTile icon={icon} tone={tone} />
          {step !== undefined && (
            <div className="grid flex-1 gap-1.5">
              <span className="text-[0.625rem] font-semibold tracking-wider text-muted-foreground uppercase">
                Step {step + 1} of {setupSteps.length}
                <span className="text-muted-foreground/50"> · </span>
                <span className="text-foreground">{setupSteps[step]}</span>
              </span>
              <div className="flex gap-1" aria-hidden>
                {setupSteps.map((label, index) => (
                  <span
                    key={label}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors",
                      index <= step ? "bg-primary" : "bg-muted",
                    )}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      <DialogHeader className={icon ? undefined : "pr-8"}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
    </div>
  );
}

function SecretKey({ secret }: { secret: string }) {
  const { copied, copy } = useCopy();
  const grouped = secret.match(/.{1,4}/g)?.join(" ") ?? secret;

  return (
    <div className="flex items-center gap-2 rounded-lg border bg-muted/40 py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 font-mono text-xs tracking-wider break-all select-all">{grouped}</code>
      <Button variant="ghost" size="icon-sm" aria-label="Copy setup key" onClick={() => copy(secret, "Setup key")}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  );
}

function CodeInput({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor="two-factor-code" className="sr-only">
        6-digit code
      </FieldLabel>
      <InputOTP
        id="two-factor-code"
        maxLength={TOTP_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={onChange}
        onComplete={onComplete}
        disabled={disabled}
        aria-invalid={invalid}
        autoFocus
        containerClassName="w-full"
      >
        <InputOTPGroup className="w-full">
          {Array.from({ length: TOTP_LENGTH }, (_, index) => (
            <InputOTPSlot key={index} index={index} aria-invalid={invalid} className="h-12 flex-1 text-lg" />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </Field>
  );
}

type SetupStep = "intro" | "scan" | "verify" | "backup";

function SetupWizard({ requiresPassword, onClose }: { requiresPassword: boolean; onClose: () => void }) {
  const [step, setStep] = useState<SetupStep>("intro");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState(false);
  const enable = useEnableTwoFactor();
  const confirm = useConfirmTwoFactor();

  function start() {
    enable.mutate(requiresPassword ? password : undefined, { onSuccess: () => setStep("scan") });
  }

  function verify(value: string) {
    confirm.mutate(value, {
      onSuccess: () => setStep("backup"),
      onError: () => setCode(""),
    });
  }

  if (step === "intro" || !enable.data) {
    return (
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          start();
        }}
      >
        <WizardHeader
          title="Set up an authenticator app"
          description="Use an app like Google Authenticator, 1Password or Authy. It makes a new sign-in code every 30 seconds."
        />
        {enable.error && <ErrorAlert error={enable.error} />}
        {requiresPassword && (
          <PasswordField id="setup-password" value={password} onChange={setPassword} disabled={enable.isPending} />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={enable.isPending || (requiresPassword && !password)}>
            {enable.isPending && <Spinner />}
            Continue
          </Button>
        </DialogFooter>
      </form>
    );
  }

  const secret = new URL(enable.data.totpURI).searchParams.get("secret") ?? "";

  if (step === "scan") {
    return (
      <div className="grid gap-5">
        <WizardHeader
          icon={ScanQrCodeIcon}
          step={0}
          title="Scan the QR code"
          description="Open your authenticator app and scan this code to add Ember."
        />
        {/* Always white so the code keeps its contrast for cameras in dark mode */}
        <div className="mx-auto rounded-xl bg-white p-3 shadow-xs ring-1 ring-foreground/10">
          <QRCodeSVG
            value={enable.data.totpURI}
            size={176}
            marginSize={0}
            level="M"
            title="Authenticator setup QR code"
          />
        </div>
        <div className="grid gap-2">
          <span className="text-xs text-muted-foreground">Can&apos;t scan it? Enter this setup key instead:</span>
          <SecretKey secret={secret} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => setStep("verify")}>Next</Button>
        </DialogFooter>
      </div>
    );
  }

  if (step === "verify") {
    return (
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (code.length === TOTP_LENGTH) verify(code);
        }}
      >
        <WizardHeader
          icon={SmartphoneIcon}
          step={1}
          title="Enter the code"
          description="Type the 6-digit code your app shows for Ember to finish linking it."
        />
        {confirm.error && (
          <ErrorAlert
            title="Couldn't verify"
            message={getErrorMessage(confirm.error, "That code didn't work. Try the latest one from your app.")}
          />
        )}
        <CodeInput
          value={code}
          onChange={setCode}
          onComplete={verify}
          disabled={confirm.isPending}
          invalid={!!confirm.error}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setStep("scan")} disabled={confirm.isPending}>
            Back
          </Button>
          <Button type="submit" disabled={confirm.isPending || code.length !== TOTP_LENGTH}>
            {confirm.isPending && <Spinner />}
            Verify
          </Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <div className="grid gap-5">
      <WizardHeader
        icon={KeyRoundIcon}
        step={2}
        title="Save your backup codes"
        description="If you lose your phone, each of these signs you in once. Keep them somewhere safe; they won't be shown again."
      />
      <BackupCodesList codes={enable.data.backupCodes} />
      <Field orientation="horizontal">
        <Checkbox id="backup-codes-saved" checked={saved} onCheckedChange={(checked) => setSaved(checked === true)} />
        <FieldLabel htmlFor="backup-codes-saved" className="font-normal">
          I&apos;ve saved my backup codes
        </FieldLabel>
      </Field>
      <DialogFooter>
        <Button
          disabled={!saved}
          onClick={() => {
            toast.success("Two-factor authentication enabled");
            onClose();
          }}
        >
          Done
        </Button>
      </DialogFooter>
    </div>
  );
}

function SetupDialog({
  open,
  onOpenChange,
  requiresPassword,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requiresPassword: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <SetupWizard requiresPassword={requiresPassword} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function RegenerateCodes({ requiresPassword, onClose }: { requiresPassword: boolean; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const regenerate = useRegenerateBackupCodes();

  if (regenerate.data) {
    return (
      <div className="grid gap-5">
        <WizardHeader
          title="Your new backup codes"
          description="Your old codes no longer work. Save these somewhere safe."
        />
        <BackupCodesList codes={regenerate.data.backupCodes} />
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        regenerate.mutate(requiresPassword ? password : undefined);
      }}
    >
      <WizardHeader
        title="Generate new backup codes?"
        description="Your current backup codes will stop working."
      />
      {regenerate.error && <ErrorAlert error={regenerate.error} />}
      {requiresPassword && (
        <PasswordField
          id="regenerate-password"
          value={password}
          onChange={setPassword}
          disabled={regenerate.isPending}
        />
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={regenerate.isPending || (requiresPassword && !password)}>
          {regenerate.isPending && <Spinner />}
          Generate codes
        </Button>
      </DialogFooter>
    </form>
  );
}

function RegenerateCodesDialog({ requiresPassword }: { requiresPassword: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Regenerate
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <RegenerateCodes requiresPassword={requiresPassword} onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function DisableForm({ requiresPassword, onClose }: { requiresPassword: boolean; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const disable = useDisableTwoFactor();

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        disable.mutate(requiresPassword ? password : undefined, {
          onSuccess: () => {
            toast.success("Two-factor authentication turned off");
            onClose();
          },
          onError: (error) => toast.error(getErrorMessage(error, "Could not turn off two-factor authentication")),
        });
      }}
    >
      <AlertDialogHeader>
        <AlertDialogTitle>Turn off two-factor authentication?</AlertDialogTitle>
        <AlertDialogDescription>
          Signing in won&apos;t ask for a code any more, and your backup codes will stop working.
        </AlertDialogDescription>
      </AlertDialogHeader>
      {requiresPassword && (
        <PasswordField id="disable-password" value={password} onChange={setPassword} disabled={disable.isPending} />
      )}
      <AlertDialogFooter>
        <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
        <Button type="submit" variant="destructive" disabled={disable.isPending || (requiresPassword && !password)}>
          {disable.isPending && <Spinner />}
          Turn off
        </Button>
      </AlertDialogFooter>
    </form>
  );
}

function DisableDialog({ requiresPassword }: { requiresPassword: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
        Turn off
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <DisableForm requiresPassword={requiresPassword} onClose={() => setOpen(false)} />
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function EnabledRows({ requiresPassword }: { requiresPassword: boolean }) {
  return (
    <div className="divide-y">
      <SettingRow
        icon={ShieldCheckIcon}
        tone="success"
        title="Authenticator app"
        description="A code from your app is required each time you sign in."
        action={<DisableDialog requiresPassword={requiresPassword} />}
      />
      <SettingRow
        icon={KeyRoundIcon}
        title="Backup codes"
        description="One-time codes for when you can't reach your phone. New codes replace the old ones."
        action={<RegenerateCodesDialog requiresPassword={requiresPassword} />}
      />
    </div>
  );
}

function DisabledRow({ onEnable }: { onEnable: () => void }) {
  return (
    <SettingRow
      icon={SmartphoneIcon}
      tone="primary"
      title="Authenticator app"
      description="Use an app like Google Authenticator, 1Password or Authy to generate sign-in codes."
      action={
        <Button onClick={onEnable}>
          <ScanQrCodeIcon />
          Set up
        </Button>
      }
    />
  );
}

export function TwoFactorCard() {
  const enabled = useTwoFactorEnabled();
  const [setupOpen, setSetupOpen] = useState(false);
  const password = useHasPassword();
  const ready = enabled.isSuccess && password.isSuccess;
  // People who only sign in with a provider have no password to confirm with
  const requiresPassword = password.data ?? true;
  const isOn = enabled.data === true;

  return (
    <Card className="relative overflow-hidden">
      {/* Same wash as the current-session card; turns green once 2FA is protecting the account */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 bg-linear-to-br via-transparent to-transparent transition-colors",
          isOn ? "from-success/10" : "from-primary/10",
        )}
      />
      <CardHeader className="relative">
        <CardTitle className="flex items-center gap-2">
          {isOn ? "Two-factor authentication" : "Set up two-factor authentication"}
          {isOn && <Badge variant="success">On</Badge>}
        </CardTitle>
        <CardDescription>
          {isOn
            ? "Your account asks for a code from your authenticator app each time you sign in."
            : "Add a second step to signing in, so a stolen password isn't enough to get into your account."}
        </CardDescription>
      </CardHeader>
      <CardContent className="relative">
        {enabled.error || password.error ? (
          <ErrorAlert error={enabled.error ?? password.error} />
        ) : !ready ? (
          <Skeleton className="h-10" />
        ) : isOn ? (
          <EnabledRows requiresPassword={requiresPassword} />
        ) : (
          <DisabledRow onEnable={() => setSetupOpen(true)} />
        )}
      </CardContent>
      {ready && <SetupDialog open={setupOpen} onOpenChange={setSetupOpen} requiresPassword={requiresPassword} />}
    </Card>
  );
}
