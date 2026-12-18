"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CaseSensitiveIcon, GlobeIcon, ImageUpIcon } from "lucide-react";
import { toast } from "sonner";
import type { AvatarSource, UpdateAvatarInput } from "@ember/contracts";
import { ImageUpload } from "@/components/shared/image-upload";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { SessionUser } from "@/lib/auth/session";
import { trpc } from "@/trpc/client";
import { getErrorMessage } from "@/trpc/errors";

const sourceOptions: { value: AvatarSource; label: string; icon: typeof GlobeIcon }[] = [
  { value: "initials", label: "Initials", icon: CaseSensitiveIcon },
  { value: "gravatar", label: "Gravatar", icon: GlobeIcon },
  { value: "upload", label: "Custom", icon: ImageUpIcon },
];

function SourceHint({ source, email }: { source: AvatarSource; email: string }) {
  if (source === "gravatar") {
    return (
      <>
        Uses the picture linked to <span className="font-medium text-foreground">{email}</span> on{" "}
        <a href="https://gravatar.com" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
          Gravatar
        </a>
        . Your initials show if there isn&apos;t one.
      </>
    );
  }
  if (source === "upload") {
    return <>A picture of your own, cropped to a square. Saved as soon as it uploads.</>;
  }
  return <>No picture, just the initials of your name.</>;
}

export function AvatarCard({ user }: { user: SessionUser }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const avatar = trpc.me.avatar.useQuery();
  const update = trpc.me.updateAvatar.useMutation();
  // The source picked but not saved yet: "Custom" waits for an upload when there's no picture to use
  const [picked, setPicked] = useState<AvatarSource | null>(null);

  async function save(input: UpdateAvatarInput) {
    const result = await update.mutateAsync(input);
    utils.me.avatar.setData(undefined, result);
    setPicked(null);
    // Avatars elsewhere come from the session or from cached user lists
    router.refresh();
    void utils.invalidate();
    return result;
  }

  function choose(source: AvatarSource) {
    setPicked(source);
    if (source === "upload" && !avatar.data?.uploadUrl) {
      return;
    }
    save({ source }).catch((error) => {
      setPicked(null);
      toast.error(getErrorMessage(error, "Couldn't change your profile picture"));
    });
  }

  async function saveUpload(assetId: string | null) {
    // Removing the custom picture falls back to initials
    await save(assetId ? { source: "upload", upload: assetId } : { source: "initials", upload: null });
    toast.success(assetId ? "Profile picture updated" : "Profile picture removed");
  }

  const source = picked ?? avatar.data?.source ?? "initials";
  const preview =
    source === "gravatar" ? avatar.data?.gravatarUrl : source === "upload" ? avatar.data?.uploadUrl : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile picture</CardTitle>
        <CardDescription>Shown next to your name across the admin panel and on boards.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        {avatar.isPending ? (
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-2xl" />
            <div className="grid flex-1 gap-2">
              <Skeleton className="h-8 w-64 max-w-full" />
              <Skeleton className="h-4 w-80 max-w-full" />
            </div>
          </div>
        ) : avatar.error ? (
          <p className="text-sm text-destructive">{getErrorMessage(avatar.error, "Couldn't load your profile picture")}</p>
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <UserAvatar
                // Remounts on a new picture so a failed Gravatar lookup doesn't stick to the next one
                key={preview ?? "none"}
                user={{ name: user.name, image: preview }}
                className="size-16"
                fallbackClassName="font-heading text-xl font-semibold"
              />
              <div className="grid min-w-0 gap-2">
                <SegmentedControl
                  label="Profile picture source"
                  value={source}
                  onChange={(value) => {
                    if (!update.isPending) choose(value);
                  }}
                  options={sourceOptions}
                  className="w-fit"
                />
                <p className="text-xs text-muted-foreground">
                  <SourceHint source={source} email={user.email} />
                </p>
              </div>
            </div>

            {source === "upload" && (
              <ImageUpload
                purpose="user.avatar"
                targetId={user.id}
                value={avatar.data.uploadUrl}
                onChange={saveUpload}
                disabled={update.isPending}
                className="max-w-xs"
              />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
