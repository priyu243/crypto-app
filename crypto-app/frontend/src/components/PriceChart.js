import React from "react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, BarChart, Bar,
} from "recharts";

const fmtTime = (ts) => {
  if (!ts) return "";
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--bg3)", border: "1px solid var(--border2)",
      borderRadius: 6, padding: "8px 12px", fontFamily: "var(--font-mono)", fontSize: 12,
    }}>
      <div style={{ color: "var(--text2)", marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {typeof p.value === "number" ? p.value.toLocaleString("en-US", { maximumFractionDigits: 4 }) : p.value}
        </div>
      ))}
    </div>
  );
};

export default function PriceChart({ history, symbol }) {
  if (!history?.length) {
    return (
      <div style={styles.empty}>
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--text3)", fontSize: 12 }}>
          No history data for {symbol}
        </span>
      </div>
    );
  }

  const data = history.map((h) => ({
    time: fmtTime(h.timestamp),
    price: h.price,
    volume: h.volume,
  }));

  const prices = data.map((d) => d.price);
  const minP = Math.min(...prices) * 0.999;
  const maxP = Math.max(...prices) * 1.001;
  const isUp = prices[prices.length - 1] >= prices[0];
  const lineColor = isUp ? "#00e676" : "#ff4444";
  const gradId = `grad-${symbol}`;

  return (
    <div style={styles.wrapper}>
      <div style={styles.label}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 2, color: "var(--text2)" }}>
          PRICE — {symbol}
        </span>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={lineColor} stopOpacity={0.25} />
              <stop offset="95%" stopColor={lineColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1e2a38" strokeDasharray="3 3" />
          <XAxis dataKey="time" tick={{ fill: "#4d6070", fontSize: 10, fontFamily: "Space Mono" }} interval="preserveStartEnd" />
          <YAxis domain={[minP, maxP]} tick={{ fill: "#4d6070", fontSize: 10, fontFamily: "Space Mono" }} width={70}
            tickFormatter={(v) => v > 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="price" stroke={lineColor} strokeWidth={2} fill={`url(#${gradId})`} dot={false} />
        </AreaChart>
      </ResponsiveContainer>

      <div style={{ ...styles.label, marginTop: 12 }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 2, color: "var(--text2)" }}>
          VOLUME — {symbol}
        </span>
      </div>
      <ResponsiveContainer width="100%" height={100}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#1e2a38" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="time" hide />
          <YAxis tick={{ fill: "#4d6070", fontSize: 10, fontFamily: "Space Mono" }} width={70}
            tickFormatter={(v) => v > 1e9 ? `${(v / 1e9).toFixed(1)}B` : v > 1e6 ? `${(v / 1e6).toFixed(0)}M` : v} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="volume" fill="#00d4ff33" stroke="#00d4ff66" strokeWidth={1} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const styles = {
  wrapper: { background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, padding: 16 },
  empty: { background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, padding: 40, display: "flex", alignItems: "center", justifyContent: "center" },
  label: { marginBottom: 8 },
};
