"use client";

import { useRef, useState } from "react";
import { ImageUpIcon, InfoIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { UPLOAD_IMAGE_TYPES, uploadPurposeSpec, type UploadPurpose } from "@ember/contracts";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/trpc/errors";
import { formatMegabytes, uploadImage, validateImage } from "@/lib/uploads";
import type { Paint } from "@/lib/colors";
import { cn } from "@/lib/utils";

type ImageUploadProps = {
  purpose: UploadPurpose;
  targetId: string;
  value: string | null;
  // Receives the uploaded asset id, or null when removed; the upload counts as saved once this resolves
  onChange: (assetId: string | null) => Promise<unknown>;
  disabled?: boolean;
  // Background of the drop area while no image is set, e.g. the color the image will sit on
  emptyPaint?: Paint;
  className?: string;
};

export function ImageUpload({ purpose, targetId, value, onChange, disabled, emptyPaint, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const spec = uploadPurposeSpec(purpose);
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

  const browse = () => inputRef.current?.click();

  return (
    <div className={cn("grid gap-2", className)}>
      <button
        type="button"
        disabled={busy}
        onClick={browse}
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
        style={{ aspectRatio: `${spec.width} / ${spec.height}`, ...(!value && emptyPaint?.style) }}
        className={cn(
          "group/upload relative isolate flex w-full items-center justify-center overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10 transition-shadow outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed",
          !value && emptyPaint?.className,
          dragging && "ring-2 ring-primary",
        )}
        aria-label={value ? "Replace image" : "Upload image"}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        ) : (
          // Over a colored placeholder the hint sits on a dimmed, dashed panel so it reads on any color
          <span
            className={cn(
              "absolute inset-2 -z-10 rounded-lg border-2 border-dashed transition-colors",
              emptyPaint
                ? "border-white/60 bg-black/10 group-enabled/upload:group-hover/upload:bg-black/20"
                : "border-foreground/15 group-enabled/upload:group-hover/upload:border-foreground/30",
            )}
          />
        )}

        <span
          className={cn(
            "flex flex-col items-center gap-1.5 text-center text-sm font-medium transition-opacity",
            value || emptyPaint ? "text-white drop-shadow" : "text-muted-foreground",
            value && "opacity-0 group-enabled/upload:group-hover/upload:opacity-100 group-focus-visible/upload:opacity-100",
            (dragging || pending) && "opacity-100",
          )}
        >
          {value ? <UploadIcon className="size-5" /> : <ImageUpIcon className="size-6" />}
          {dragging ? "Drop to upload" : value ? "Replace image" : "Drop an image or click to upload"}
        </span>
        {value && (
          <span className="absolute inset-0 -z-5 bg-black/45 opacity-0 transition-opacity group-enabled/upload:group-hover/upload:opacity-100 group-focus-visible/upload:opacity-100" />
        )}

        {pending && (
          <span className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[1px]">
            <Spinner />
          </span>
        )}
      </button>

      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {spec.width}×{spec.height}
          </span>
          · up to {formatMegabytes(spec.maxBytes)}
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
        <div className="flex shrink-0 gap-1.5">
          {value && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void run(() => onChange(null))}>
              <Trash2Icon /> Remove
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={browse}>
            <UploadIcon /> {value ? "Replace" : "Upload"}
          </Button>
        </div>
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
