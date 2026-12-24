"use client";
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ReferenceArea, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { anomalyColor } from "@/lib/format";

const AXIS = { fontSize: 11, fill: "#666" };
const GRID = <CartesianGrid stroke="#eee" vertical={false} />;
const TT = { contentStyle: { fontSize: 12, borderRadius: 8, border: "1px solid #ddd" } };

/** Dekadal rainfall bars vs long-term mean line. */
export function RainfallVsNormal({ data, height = 260 }: { data: { label: string; value: number; baseline: number | null }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        {GRID}
        <XAxis dataKey="label" tick={AXIS} interval="preserveStartEnd" minTickGap={24} />
        <YAxis tick={AXIS} unit="" />
        <Tooltip {...TT} formatter={(v) => [`${Number(v).toFixed(2)} mm`]} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar isAnimationActive={false} dataKey="value" name="Rainfall estimate (mm)" fill="var(--series-1)" radius={[3, 3, 0, 0]} />
        <Line isAnimationActive={false} dataKey="baseline" name="1991–2020 mean (mm)" stroke="var(--baseline)" strokeDasharray="4 3" dot={false} strokeWidth={2} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** Horizontal bars of % of normal, coloured by anomaly class. */
export function PercentOfNormalBars({ rows, height }: { rows: { name: string; pct: number | null }[]; height?: number }) {
  const data = rows.map((r) => ({ ...r, pct: r.pct == null ? null : Math.round(r.pct) }));
  return (
    <ResponsiveContainer width="100%" height={height ?? Math.max(200, rows.length * 24)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 16, bottom: 0 }}>
        <CartesianGrid stroke="#eee" horizontal={false} />
        <XAxis type="number" tick={AXIS} unit="%" domain={[0, (max: number) => Math.max(150, Math.ceil(max / 25) * 25)]} />
        <YAxis type="category" dataKey="name" tick={AXIS} width={88} />
        <Tooltip {...TT} formatter={(v) => [`${Number(v).toFixed(0)}% of normal`]} />
        <ReferenceLine x={100} stroke="#444" strokeDasharray="3 3" />
        <Bar isAnimationActive={false} dataKey="pct" radius={[0, 3, 3, 0]} barSize={14}>
          {data.map((r) => <Cell key={r.name} fill={anomalyColor(r.pct)} stroke="#999" strokeWidth={0.5} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** ONI with El Niño / La Niña thresholds. */
export function OniChart({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        {GRID}
        <XAxis dataKey="label" tick={AXIS} minTickGap={20} />
        <YAxis tick={AXIS} domain={[-2, 2]} />
        <Tooltip {...TT} formatter={(v) => [`${v} °C`, "ONI"]} />
        <ReferenceArea y1={-0.5} y2={0.5} fill="#f3f3f3" />
        <ReferenceLine y={0.5} stroke="#ec4647" strokeDasharray="3 3" label={{ value: "El Niño", fontSize: 10, fill: "#ec4647", position: "insideTopLeft" }} />
        <ReferenceLine y={-0.5} stroke="#257de0" strokeDasharray="3 3" label={{ value: "La Niña", fontSize: 10, fill: "#257de0", position: "insideBottomLeft" }} />
        <Bar isAnimationActive={false} dataKey="value" radius={[2, 2, 2, 2]}>
          {data.map((d) => <Cell key={d.label} fill={d.value >= 0.5 ? "#ec4647" : d.value <= -0.5 ? "#257de0" : "#b5b5b5"} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** River level with thresholds; forecast dashed. */
export function RiverLevelChart({ data, moderate, high, bankfull }: { data: { label: string; observed: number | null; forecast: number | null }[]; moderate: number; high: number; bankfull: number }) {
  const max = Math.max(bankfull + 0.5, ...data.map((d) => d.observed ?? d.forecast ?? 0));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 56, left: -16, bottom: 0 }}>
        {GRID}
        <XAxis dataKey="label" tick={AXIS} minTickGap={30} />
        <YAxis tick={AXIS} domain={[0, Math.ceil(max)]} />
        <Tooltip {...TT} formatter={(v, n) => [`${v} m`, n]} />
        <ReferenceLine y={moderate} stroke="#f2a600" strokeDasharray="4 3" label={{ value: "Moderate", fontSize: 10, fill: "#9a6a00", position: "right" }} />
        <ReferenceLine y={high} stroke="#ec4647" strokeDasharray="4 3" label={{ value: "High", fontSize: 10, fill: "#b32b2c", position: "right" }} />
        <ReferenceLine y={bankfull} stroke="#7a1010" label={{ value: "Bankfull", fontSize: 10, fill: "#7a1010", position: "right" }} />
        <Line isAnimationActive={false} dataKey="observed" name="Observed level" stroke="var(--series-1)" strokeWidth={2} dot={false} connectNulls={false} />
        <Line isAnimationActive={false} dataKey="forecast" name="Forecast level" stroke="var(--series-1)" strokeWidth={2} strokeDasharray="5 4" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DailyForecastBars({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        {GRID}
        <XAxis dataKey="label" tick={AXIS} />
        <YAxis tick={AXIS} />
        <Tooltip {...TT} formatter={(v) => [`${v} mm`, "Forecast rainfall"]} />
        <Bar isAnimationActive={false} dataKey="value" fill="#6a4ce2" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const SERIES = ["#257de0", "#f47230", "#00b894"];
/** Up to three areas compared over time (one indicator, one axis). */
export function MultiLineChart({ data, keys, unit, height = 320 }: { data: Record<string, string | number | null>[]; keys: string[]; unit: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
        {GRID}
        <XAxis dataKey="label" tick={AXIS} minTickGap={30} />
        <YAxis tick={AXIS} />
        <Tooltip {...TT} formatter={(v, n) => [`${v} ${unit}`, n]} />
        {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {keys.map((k, i) => (
          <Line isAnimationActive={false} key={k} dataKey={k} stroke={SERIES[i]} strokeWidth={2} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function PopulationBars({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        {GRID}
        <XAxis dataKey="label" tick={AXIS} />
        <YAxis tick={AXIS} tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} />
        <Tooltip {...TT} formatter={(v) => [Number(v).toLocaleString("en-GB"), "People in phase 3+"]} />
        <Bar isAnimationActive={false} dataKey="value" fill="#e67800" radius={[3, 3, 0, 0]} barSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}
