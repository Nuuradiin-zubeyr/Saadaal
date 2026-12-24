export const fmtDate = (s: string) =>
  new Date(s.length === 10 ? s + "T00:00:00Z" : s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const fmtDateLong = (s: string) =>
  new Date(s.length === 10 ? s + "T00:00:00Z" : s).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const fmtUtcDateTime = (s: string) => {
  const d = new Date(s);
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
  return `${date}, ${time} UTC`;
};

export const fmtShort = (s: string) =>
  new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export const fmtNum = (n: number, digits = 0) =>
  n.toLocaleString("en-GB", { maximumFractionDigits: digits, minimumFractionDigits: digits });

export function dekadLabel(start: string) {
  const d = new Date(start + "T00:00:00Z");
  const day = d.getUTCDate();
  const n = day <= 10 ? 1 : day <= 20 ? 2 : 3;
  return `D${n} ${d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })}`;
}

/** Percent of normal (value / baseline). */
export const pctOfNormal = (v: number, b?: number | null) => (b && b > 0.5 ? (v / b) * 100 : null);

// Rainfall anomaly classes: dry (brown) -> neutral (gray) -> wet (blue).
export const ANOMALY_CLASSES = [
  { max: 50, color: "#8c510a", label: "< 50%" },
  { max: 75, color: "#d8a35d", label: "50-75%" },
  { max: 90, color: "#f1dcb4", label: "75-90%" },
  { max: 110, color: "#e6e6e6", label: "90-110%" },
  { max: 125, color: "#9dc8f7", label: "110-125%" },
  { max: Infinity, color: "#1b64be", label: "> 125%" },
];
export const anomalyColor = (pct: number | null) =>
  pct == null ? "#f3f3f3" : ANOMALY_CLASSES.find((c) => pct < c.max)!.color;

// IPC acute food insecurity standard colours.
export const IPC = [
  { phase: 1, name: "Minimal", color: "#cdfacd", text: "#191919" },
  { phase: 2, name: "Stressed", color: "#fae61e", text: "#191919" },
  { phase: 3, name: "Crisis", color: "#e67800", text: "#ffffff" },
  { phase: 4, name: "Emergency", color: "#c80000", text: "#ffffff" },
  { phase: 5, name: "Famine", color: "#640000", text: "#ffffff" },
];
