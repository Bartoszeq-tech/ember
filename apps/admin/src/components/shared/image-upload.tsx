"use client";

import { useRef, useState } from "react";
import { ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { UPLOAD_IMAGE_TYPES, UPLOAD_PURPOSES, type UploadPurpose } from "@anymatch/contracts";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/trpc/errors";
import { formatMegabytes, uploadImage, validateImage } from "@/lib/uploads";
import { cn } from "@/lib/utils";

type ImageUploadProps = {
  purpose: UploadPurpose;
  targetId: string;
  value: string | null;
  // Receives the uploaded asset id, or null when removed; the upload counts as saved once this resolves
  onChange: (assetId: string | null) => Promise<unknown>;
  disabled?: boolean;
  className?: string;
};

export function ImageUpload({ purpose, targetId, value, onChange, disabled, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const spec = UPLOAD_PURPOSES[purpose];
  const busy = disabled || pending;

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    try {
      await action();
    } catch (error) {
      toast.error(getErrorMessage(error, "Upload failed"));
    } finally {
      setPending(false);
    }
  }

  function handleFile(file: File | undefined) {
    if (!file || busy) {
      return;
    }
    const problem = validateImage(file, purpose);
    if (problem) {
      toast.error(problem);
      return;
    }
    void run(async () => {
      const asset = await uploadImage(purpose, targetId, file);
      await onChange(asset.id);
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFile(event.dataTransfer.files[0]);
        }}
        style={{ aspectRatio: `${spec.width} / ${spec.height}` }}
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted text-muted-foreground transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:hover:border-foreground/20 disabled:cursor-not-allowed",
          dragging && "border-foreground/40 bg-muted/60",
          className,
        )}
        aria-label={value ? "Replace image" : "Upload image"}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-5" />
        )}
        {pending && (
          <span className="absolute inset-0 flex items-center justify-center bg-background/60">
            <Spinner />
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
            {value ? "Replace" : "Upload"}
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void run(() => onChange(null))}>
              Remove
            </Button>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          PNG, JPEG, WebP, GIF or AVIF, up to {formatMegabytes(spec.maxBytes)}. Saved at {spec.width}×{spec.height}.
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={UPLOAD_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </div>
  );
}
