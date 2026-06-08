import React from "react";
import { TrendingUp, TrendingDown, Activity, Zap } from "lucide-react";

const fmt = (n, d = 2) =>
  n == null ? "—" : `${n >= 0 ? "+" : ""}${Number(n).toFixed(d)}%`;

const Cell = ({ label, value, color, icon }) => (
  <div style={styles.cell}>
    <div style={styles.cellLabel}>{icon} {label}</div>
    <div style={{ ...styles.cellValue, color: color || "var(--text)" }}>{value}</div>
  </div>
);

export default function AnalyticsPanel({ analytics }) {
  if (!analytics?.length) return null;

  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <span style={styles.headerLabel}>ANALYTICS</span>
        <span style={{ ...styles.badge }}>LIVE</span>
      </div>
      <div style={styles.grid}>
        {analytics.map((a) => {
          const pUp = a.price_change_pct > 0;
          const mUp = a.momentum > 0;
          return (
            <div key={a.symbol} style={styles.card}>
              <div style={styles.cardTop}>
                <span style={styles.sym}>{a.symbol}</span>
                <span style={{ fontSize: 10, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>
                  #{a.rank}
                </span>
              </div>
              <div style={styles.cardGrid}>
                <Cell
                  label="Δ Price"
                  value={fmt(a.price_change_pct)}
                  color={a.price_change_pct == null ? "var(--text3)" : pUp ? "var(--green)" : "var(--red)"}
                  icon={pUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                />
                <Cell
                  label="Δ Volume"
                  value={fmt(a.volume_change_pct)}
                  color={a.volume_change_pct == null ? "var(--text3)" : a.volume_change_pct > 0 ? "var(--green)" : "var(--red)"}
                  icon={<Activity size={10} />}
                />
                <Cell
                  label="Momentum"
                  value={fmt(a.momentum)}
                  color={a.momentum == null ? "var(--text3)" : mUp ? "var(--accent)" : "var(--orange)"}
                  icon={<Zap size={10} />}
                />
                <Cell
                  label="Volatility"
                  value={a.volatility == null ? "—" : `${Number(a.volatility).toFixed(2)}%`}
                  color="var(--yellow)"
                  icon={<Activity size={10} />}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  wrapper: { background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid var(--border)", background: "var(--bg3)" },
  headerLabel: { fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 2, color: "var(--text2)" },
  badge: { borderRadius: 4, padding: "2px 8px", fontSize: 10, fontFamily: "var(--font-mono)", background: "#00e67622", color: "var(--green)", animation: "pulse 2s infinite" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 1, padding: 1, background: "var(--border)" },
  card: { background: "var(--bg2)", padding: 14 },
  cardTop: { display: "flex", justifyContent: "space-between", marginBottom: 10 },
  sym: { fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 700, color: "var(--accent)" },
  cardGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  cell: { display: "flex", flexDirection: "column", gap: 3 },
  cellLabel: { display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: "var(--text3)", fontFamily: "var(--font-mono)", letterSpacing: 0.5 },
  cellValue: { fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700 },
};
