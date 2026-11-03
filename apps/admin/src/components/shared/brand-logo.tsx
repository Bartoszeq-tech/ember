import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/logo.png"
      alt="AnyMatch"
      width={32}
      height={32}
      priority
      className={cn("size-8 shrink-0 object-contain", className)}
    />
  );
}
