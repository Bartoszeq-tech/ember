// Just enough user-agent parsing to label a session; order matters because UAs name several engines
const browsers: [RegExp, string][] = [
  [/Edg\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const systems: [RegExp, string][] = [
  [/Windows/, "Windows"],
  [/iPhone|iPad|iPod/, "iOS"],
  [/Android/, "Android"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

function match(userAgent: string, patterns: [RegExp, string][]) {
  return patterns.find(([pattern]) => pattern.test(userAgent))?.[1];
}

export type DeviceKind = "desktop" | "mobile" | "tablet";

export type DeviceInfo = {
  label: string;
  browser?: string;
  system?: string;
  kind: DeviceKind;
  mobile: boolean;
};

function detectKind(userAgent: string): DeviceKind {
  // Android tablets drop "Mobile" from their UA, phones keep it
  if (/iPad|Tablet/.test(userAgent) || (/Android/.test(userAgent) && !/Mobile/.test(userAgent))) {
    return "tablet";
  }
  return /Mobi|iPhone|iPod/.test(userAgent) ? "mobile" : "desktop";
}

export function describeUserAgent(userAgent?: string | null): DeviceInfo {
  if (!userAgent) {
    return { label: "Unknown device", kind: "desktop", mobile: false };
  }

  const browser = match(userAgent, browsers);
  const system = match(userAgent, systems);
  const label = browser && system ? `${browser} on ${system}` : (browser ?? system ?? "Unknown device");
  const kind = detectKind(userAgent);

  return { label, browser, system, kind, mobile: kind !== "desktop" };
}
