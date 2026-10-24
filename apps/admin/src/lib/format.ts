const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const timeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

export function formatRelative(date: Date) {
  const seconds = (date.getTime() - Date.now()) / 1000;
  const [unit, size] = timeUnits.find(([, size]) => Math.abs(seconds) >= size) ?? ["minute", 60];
  return relativeTime.format(Math.round(seconds / size), unit);
}
