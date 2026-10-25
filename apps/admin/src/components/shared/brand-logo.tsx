import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "dark flex aspect-square size-8 shrink-0 items-center justify-center bg-accent p-1.5 clip-notch",
        className,
      )}
    >
      <Image src="/brand/logo.png" alt="AnyMatch" width={32} height={32} priority className="size-full object-contain" />
    </div>
  );
}
