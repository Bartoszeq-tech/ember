"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { createInvitationInput, type CreateInvitationInput } from "@ember/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { SendIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorAlert } from "@/components/shared/error-alert";
import { FormInput } from "@/components/shared/form-input";
import { IconSelect } from "@/components/shared/icon-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { invitationsPath, usersPath } from "@/config/navigation";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { localeItems } from "@/features/account/components/language-select";
import { RoleChecklist } from "@/features/roles/components/role-checklist";
import { hasErrorCode } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import { InviteBoards } from "./invite-boards";
import { InvitationLinkDialog } from "./invitation-link-dialog";

const FORM_ID = "invite-user-form";

export function InviteUserForm() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const locale = useLocale();
  const { allowed: canAssignRoles } = usePermission("roles.manage");
  const [link, setLink] = useState<{ url: string; emailFailed: boolean } | null>(null);

  const form = useForm<CreateInvitationInput>({
    resolver: zodResolver(createInvitationInput),
    defaultValues: { email: "", username: "", name: "", locale, roleIds: [], boards: [], sendEmail: true },
  });

  const create = trpc.invitations.create.useMutation({
    onSuccess: async ({ url, emailSent }, input) => {
      await utils.invitations.list.invalidate();
      if (emailSent) {
        toast.success(`Invitation sent to ${input.email}`);
        router.push(invitationsPath);
      } else {
        setLink({ url, emailFailed: input.sendEmail });
      }
    },
    onError: (error) => {
      if (hasErrorCode(error, "CONFLICT")) {
        const field = /username/i.test(error.message) ? "username" : "email";
        form.setError(field, { message: error.message }, { shouldFocus: true });
      }
    },
  });

  const formError = create.error && !hasErrorCode(create.error, "CONFLICT") ? create.error : null;

  return (
    <form
      id={FORM_ID}
      onSubmit={form.handleSubmit((values) => create.mutate(values))}
      noValidate
      className="flex flex-col gap-6"
    >
      <PageHeader
        title="Invite user"
        description="They'll get a link to set up how they sign in and finish their profile."
      />

      <div className="grid max-w-3xl gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>They can change their display name when accepting.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              {formError && <ErrorAlert error={formError} />}

              <FormInput
                control={form.control}
                name="email"
                label="Email"
                type="email"
                placeholder="player@example.com"
                autoComplete="off"
                autoFocus
              />
              <FormInput
                control={form.control}
                name="username"
                label="Username"
                placeholder="jdoe"
                autoComplete="off"
              />
              <FormInput
                control={form.control}
                name="name"
                label="Display name"
                placeholder="Jane Doe"
                autoComplete="off"
                />
              <Controller
                control={form.control}
                name="locale"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="invite-locale">Language</FieldLabel>
                    <IconSelect id="invite-locale" items={localeItems} value={field.value} onValueChange={field.onChange} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="sendEmail"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <Checkbox
                      id="invite-send-email"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor="invite-send-email" className="font-normal">
                        Email the invitation
                      </FieldLabel>
                      <FieldDescription className="text-xs">
                        Untick to get a link you can share yourself, or use to set up the account.
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        {canAssignRoles && (
          <Card>
            <CardHeader>
              <CardTitle>Roles</CardTitle>
              <CardDescription>Granted as soon as they accept. You can change them later from their profile.</CardDescription>
            </CardHeader>
            <CardContent>
              <Controller
                control={form.control}
                name="roleIds"
                render={({ field }) => (
                  <RoleChecklist value={field.value} onChange={field.onChange} disabled={create.isPending} />
                )}
              />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Boards</CardTitle>
            <CardDescription>They join these as soon as they accept. You can pick from the boards you manage.</CardDescription>
          </CardHeader>
          <CardContent>
            <Controller
              control={form.control}
              name="boards"
              render={({ field, fieldState }) => (
                <InviteBoards value={field.value} onChange={field.onChange} disabled={create.isPending} error={fieldState.error?.message ?? fieldState.error?.root?.message} />
              )}
            />
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button variant="outline" nativeButton={false} render={<Link href={usersPath} />}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? <Spinner /> : <SendIcon />}
            Invite
          </Button>
        </div>
      </div>

      <InvitationLinkDialog
        url={link?.url ?? null}
        title="Invitation created"
        description={
          link?.emailFailed
            ? "We couldn't send the email, so share this link instead. It works once and expires in 7 days."
            : "Share this link, or open it to set up the account yourself. It works once and expires in 7 days."
        }
        onClose={() => {
          setLink(null);
          router.push(invitationsPath);
        }}
      />
    </form>
  );
}
