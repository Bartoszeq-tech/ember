"use client";

import { useId, useState } from "react";
import { DEFAULT_GITLAB_URL, saveOAuthProviderInput, type OAuthProvider } from "@ember/contracts";
import { CheckIcon, CopyIcon, ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { oauthProviders } from "@/features/auth/providers";
import { useRemoveProvider, useSaveProvider, type AccessProvider } from "./use-access";

// What to do on the provider's side, and where. GitLab's address depends on the server that's typed in
const setup: Record<OAuthProvider, { text: string; link: string; href: (url: string) => string }> = {
  google: {
    text: "Create an OAuth client of the type “Web application” and add this address as an authorised redirect URI.",
    link: "Google Cloud credentials",
    href: () => "https://console.cloud.google.com/apis/credentials",
  },
  microsoft: {
    text: "Register an app for accounts in your organisation, add this address as a “Web” redirect URI, then create a client secret.",
    link: "Microsoft Entra app registrations",
    href: () => "https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade",
  },
  github: {
    text: "Create an OAuth app and use this address as its authorization callback URL.",
    link: "GitHub developer settings",
    href: () => "https://github.com/settings/developers",
  },
  gitlab: {
    text: "Add an application with the “read_user” scope and this address as its redirect URI.",
    link: "GitLab applications",
    href: (url) => `${url.trim().replace(/\/+$/, "") || DEFAULT_GITLAB_URL}/-/user_settings/applications`,
  },
  discord: {
    text: "Create an application and add this address as a redirect under OAuth2.",
    link: "Discord developer portal",
    href: () => "https://discord.com/developers/applications",
  },
};

type ProviderValues = { clientId: string; clientSecret: string; tenantId: string; url: string };

function CallbackUrl({ url }: { url: string }) {
  const id = useId();
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(url).then(
      () => {
        setCopied(true);
        toast.success("Callback address copied");
        setTimeout(() => setCopied(false), 2000);
      },
      () => toast.error("Could not copy to the clipboard"),
    );
  }

  return (
    <Field>
      <FieldLabel htmlFor={id}>Callback address</FieldLabel>
      <div className="flex gap-2">
        <Input id={id} value={url} readOnly className="font-mono text-xs md:text-xs" onFocus={(event) => event.target.select()} />
        <Button type="button" variant="outline" size="icon-lg" aria-label="Copy callback address" onClick={copy}>
          {copied ? <CheckIcon /> : <CopyIcon />}
        </Button>
      </div>
    </Field>
  );
}

type RemoveDialogProps = {
  provider: AccessProvider;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRemoved: () => void;
};

function RemoveDialog({ provider, open, onOpenChange, onRemoved }: RemoveDialogProps) {
  const { label } = oauthProviders[provider.id];
  const remove = useRemoveProvider();
  const { connectedUsers } = provider;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {label}?</AlertDialogTitle>
          <AlertDialogDescription>
            Its client ID and secret are deleted
            {connectedUsers > 0 &&
              `, and ${connectedUsers} ${connectedUsers === 1 ? "person is" : "people are"} disconnected from ${label}`}
            . To pause it instead, just switch it off.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {remove.error && <ErrorAlert title="Couldn't remove it" error={remove.error} />}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(
                { provider: provider.id },
                {
                  onSuccess: () => {
                    toast.success(`${label} removed`);
                    onRemoved();
                  },
                },
              )
            }
          >
            {remove.isPending && <Spinner />}
            Remove
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ProviderForm({ provider, onClose }: { provider: AccessProvider; onClose: () => void }) {
  const { label } = oauthProviders[provider.id];
  const { config } = provider;
  const { text, link, href } = setup[provider.id];
  const [removing, setRemoving] = useState(false);
  const save = useSaveProvider();

  const form = useForm<ProviderValues>({
    defaultValues: {
      clientId: config?.clientId ?? "",
      clientSecret: "",
      tenantId: config?.tenantId ?? "",
      url: config?.url ?? (provider.id === "gitlab" ? DEFAULT_GITLAB_URL : ""),
    },
  });
  const url = form.watch("url");
  const serverChanges = !!config && provider.id === "gitlab" && url.trim().replace(/\/+$/, "") !== (config.url ?? DEFAULT_GITLAB_URL);
  const keepsSecret = !!config?.secretReadable;

  function onSubmit(values: ProviderValues) {
    const input = saveOAuthProviderInput.safeParse({
      provider: provider.id,
      enabled: config?.enabled ?? true,
      clientId: values.clientId,
      clientSecret: values.clientSecret || (keepsSecret ? undefined : ""),
      tenantId: provider.id === "microsoft" ? values.tenantId : undefined,
      url: provider.id === "gitlab" ? values.url || undefined : undefined,
    });
    if (!input.success) {
      for (const issue of input.error.issues.reverse()) {
        form.setError(issue.path[0] as keyof ProviderValues, { message: issue.message }, { shouldFocus: true });
      }
      return;
    }
    save.mutate(input.data, {
      onSuccess: () => {
        toast.success(config ? `${label} saved` : `People can now sign in with ${label}`);
        onClose();
      },
    });
  }

  return (
    <>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-5">
        <DialogHeader className="pr-8">
          <DialogTitle>{config ? `${label} sign-in` : `Set up ${label} sign-in`}</DialogTitle>
          <DialogDescription>
            {text}{" "}
            <a href={href(url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">
              {link}
              <ExternalLinkIcon className="size-3" />
            </a>
          </DialogDescription>
        </DialogHeader>

        <FieldGroup>
          {save.error && <ErrorAlert title="Couldn't save" error={save.error} />}
          <CallbackUrl url={provider.callbackUrl} />
          {provider.id === "gitlab" && (
            <FormInput
              control={form.control}
              name="url"
              label="GitLab address"
              placeholder={DEFAULT_GITLAB_URL}
              autoComplete="off"
              description={
                serverChanges && provider.connectedUsers > 0
                  ? "Changing the server disconnects everyone who connected their GitLab account."
                  : "Change this if you run your own GitLab server."
              }
            />
          )}
          {provider.id === "microsoft" && (
            <FormInput
              control={form.control}
              name="tenantId"
              label="Directory (tenant) ID"
              placeholder="00000000-0000-0000-0000-000000000000"
              autoComplete="off"
              className="font-mono"
              description="Only people from this organisation can sign in."
            />
          )}
          <FormInput
            control={form.control}
            name="clientId"
            label={provider.id === "gitlab" ? "Application ID" : "Client ID"}
            autoComplete="off"
            spellCheck={false}
            className="font-mono"
          />
          <FormInput
            control={form.control}
            name="clientSecret"
            label={provider.id === "gitlab" ? "Secret" : "Client secret"}
            type="password"
            // Browsers ignore "off" here and would offer the administrator's own password
            autoComplete="new-password"
            placeholder={keepsSecret ? "Saved. Leave empty to keep it" : undefined}
            className="font-mono placeholder:font-sans"
            description="Stored encrypted and never shown again."
          />
        </FieldGroup>

        <DialogFooter>
          {config && (
            <Button type="button" variant="destructive" className="sm:mr-auto" onClick={() => setRemoving(true)}>
              <Trash2Icon />
              Remove
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {config ? "Save" : "Turn on"}
          </Button>
        </DialogFooter>
      </form>
      <RemoveDialog provider={provider} open={removing} onOpenChange={setRemoving} onRemoved={onClose} />
    </>
  );
}

type ProviderDialogProps = {
  provider: AccessProvider;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ProviderDialog({ provider, open, onOpenChange }: ProviderDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <ProviderForm provider={provider} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
