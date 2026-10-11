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

export type DeviceInfo = {
  label: string;
  mobile: boolean;
};

export function describeUserAgent(userAgent?: string | null): DeviceInfo {
  if (!userAgent) {
    return { label: "Unknown device", mobile: false };
  }

  const browser = match(userAgent, browsers);
  const system = match(userAgent, systems);
  const label = browser && system ? `${browser} on ${system}` : (browser ?? system ?? "Unknown device");

  return { label, mobile: /Mobi|Android|iPhone|iPad/.test(userAgent) };
}
