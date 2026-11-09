"use client";

import { useRef, useState } from "react";
import { ImageUpIcon, InfoIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { UPLOAD_IMAGE_TYPES, UPLOAD_PURPOSES, type UploadPurpose } from "@anymatch/contracts";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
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
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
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
          "group/upload relative flex h-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed",
          value
            ? "ring-1 ring-foreground/10"
            : "border border-dashed border-foreground/20 enabled:hover:border-foreground/40",
          dragging && "border-solid border-foreground/50 bg-muted/60",
          className,
        )}
        aria-label={value ? "Replace image" : "Upload image"}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" className="size-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-enabled/upload:group-hover/upload:opacity-100">
              <UploadIcon className="size-4" />
            </span>
          </>
        ) : (
          <ImageUpIcon className="size-5" />
        )}
        <span className="absolute right-1 bottom-1 rounded bg-background/85 px-1 py-px font-mono text-[0.625rem] leading-tight text-muted-foreground tabular-nums backdrop-blur-sm">
          {spec.width}×{spec.height}
        </span>
        {pending && (
          <span className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Spinner />
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
            {value ? "Replace" : "Upload"}
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => void run(() => onChange(null))}
            >
              Remove
            </Button>
          )}
        </div>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          Drop an image or browse, up to {formatMegabytes(spec.maxBytes)}
          <Popover>
            <PopoverTrigger
              openOnHover
              delay={150}
              aria-label="Image requirements"
              className="flex size-4 items-center justify-center rounded-full outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <InfoIcon className="size-3.5" />
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64">
              <PopoverTitle>Image requirements</PopoverTitle>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
                <dt className="text-muted-foreground">Formats</dt>
                <dd>PNG, JPEG, WebP, GIF, AVIF</dd>
                <dt className="text-muted-foreground">Max size</dt>
                <dd>{formatMegabytes(spec.maxBytes)}</dd>
                <dt className="text-muted-foreground">Saved at</dt>
                <dd className="tabular-nums">
                  {spec.width}×{spec.height} WebP
                </dd>
              </dl>
              <p className="mt-2.5 border-t pt-2.5 text-xs text-muted-foreground">
                {spec.fit === "cover"
                  ? "Images are cropped to fill this size."
                  : "Images are scaled to fit, with transparent padding instead of cropping."}{" "}
                Animated GIFs keep only their first frame.
              </p>
            </PopoverContent>
          </Popover>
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
