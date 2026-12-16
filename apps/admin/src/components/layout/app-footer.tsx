import { siteConfig } from "@/config/site";
import rootPackage from "../../../../../package.json";

// Server component, so the overrides are read at runtime, matching what the API reports in Settings
const version = process.env.APP_VERSION?.trim() || rootPackage.version;
const commit = process.env.APP_COMMIT?.trim().slice(0, 7);

export function AppFooter() {
  return (
    <footer className="flex h-12 shrink-0 items-center justify-between gap-4 px-4 text-xs text-muted-foreground md:px-6 lg:px-8">
      <span>Copyright © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.</span>
      <span className="font-mono" title={commit ? `Commit ${commit}` : undefined}>
        v{version}
        {commit && <span className="text-muted-foreground/70"> ({commit})</span>}
      </span>
    </footer>
  );
}
