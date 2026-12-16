import { useId } from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

// The ember mark: a flame with a glowing core on an orange tile. Also used, as SVG, for the favicon (src/app/icon.svg)
export function BrandLogo({ className }: { className?: string }) {
  const id = useId();

  return (
    <svg viewBox="0 0 32 32" role="img" aria-label={siteConfig.name} className={cn("size-8 shrink-0", className)}>
      <defs>
        <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${id}-tile)`} />
      <path
        d="M16 5.5c.9 3.3 3.6 5 5.1 7.5 1.3 2.2 1.6 4.8.6 7.1-1.1 2.7-3.7 4.4-5.7 4.4s-4.9-1.6-6-4.2c-.9-2.2-.6-4.7.6-6.6.3 1.5 1.1 2.7 2.3 3.4-.3-2.2.3-4.3 1.6-6C15.4 9.7 15.8 7.7 16 5.5Z"
        fill="#fff7ed"
      />
      <ellipse cx="16" cy="20" rx="2.6" ry="3.1" fill="#f97316" />
    </svg>
  );
}

export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandLogo className="aspect-square h-full w-auto" />
      <span className="font-heading text-xl leading-none font-bold tracking-tight lowercase">{siteConfig.name}</span>
    </span>
  );
}
