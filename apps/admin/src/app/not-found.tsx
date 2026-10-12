import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { homeRoute } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col items-center border bg-card p-8 text-center">
        <p className="font-heading text-5xl leading-none font-bold tracking-wide text-primary">404</p>
        <h1 className="mt-4 font-heading text-lg font-semibold tracking-wide uppercase">Page not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist.</p>
        <Button className="mt-6" nativeButton={false} render={<Link href={homeRoute} />}>
          Go to home page
        </Button>
      </div>
    </main>
  );
}
