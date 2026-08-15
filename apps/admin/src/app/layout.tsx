import "./globals.css";
import type { Metadata } from "next";
import { TRPCProvider } from "@/trpc/provider";
import { Inter, Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geistHeading = Geist({subsets:['latin'],variable:'--font-heading'});

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "AnyMatch Admin",
  description: "AnyMatch tournament platform admin",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={cn("dark font-sans", inter.variable, geistHeading.variable)}
      style={{ colorScheme: "dark" }}
    >
      <body className="min-h-screen bg-background text-foreground antialiased">
        <TRPCProvider>{children}</TRPCProvider>
      </body>
    </html>
  );
}
