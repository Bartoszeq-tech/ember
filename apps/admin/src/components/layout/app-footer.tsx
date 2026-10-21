import packageJson from "../../../package.json";

const { version } = packageJson;

export function AppFooter() {
  return (
    <footer className="flex h-12 shrink-0 items-center justify-between gap-4 px-4 text-xs text-muted-foreground md:px-6 lg:px-8">
      <span>Copyright © {new Date().getFullYear()} AnyMatch. All rights reserved.</span>
      <span className="font-mono">v{version}</span>
    </footer>
  );
}
