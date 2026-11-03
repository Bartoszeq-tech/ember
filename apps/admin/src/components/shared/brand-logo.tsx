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

// The original artwork has white "Any" text, so light mode uses a recoloured copy
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <>
      <Image
        src="/brand/logo-full-light.png"
        alt="AnyMatch"
        width={1768}
        height={357}
        priority
        className={cn("dark:hidden", className)}
      />
      <Image
        src="/brand/logo-full.png"
        alt="AnyMatch"
        width={1768}
        height={357}
        priority
        className={cn("hidden dark:block", className)}
      />
    </>
  );
}
