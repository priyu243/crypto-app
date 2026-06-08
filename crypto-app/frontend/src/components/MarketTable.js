import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

const fmt = (n, d = 2) =>
  n == null ? "—" : Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
const fmtPct = (n) =>
  n == null ? "—" : `${n >= 0 ? "+" : ""}${Number(n).toFixed(2)}%`;

export default function MarketTable({ assets, onSelect, selectedSymbol }) {
  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <span style={styles.headerLabel}>LIVE MARKETS</span>
        <span style={{ ...styles.badge, background: "#00d4ff22", color: "#00d4ff" }}>
          TOP 10
        </span>
      </div>
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              {["#", "Asset", "Price (USD)", "24h %", "Volume", "Mkt Cap"].map((h) => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assets.map((a, i) => {
              const pct = a.price_change_pct_24h ?? a.price_change_pct;
              const up = pct > 0;
              const selected = a.symbol === selectedSymbol;
              return (
                <tr
                  key={a.symbol}
                  style={{
                    ...styles.row,
                    background: selected ? "#00d4ff10" : "transparent",
                    borderLeft: selected ? "2px solid #00d4ff" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                  onClick={() => onSelect(a.symbol)}
                >
                  <td style={{ ...styles.td, ...styles.rank }}>{i + 1}</td>
                  <td style={styles.td}>
                    <div style={styles.assetCell}>
                      <div style={styles.ticker}>{a.symbol}</div>
                      <div style={styles.name}>{a.name}</div>
                    </div>
                  </td>
                  <td style={{ ...styles.td, fontFamily: "var(--font-mono)", fontSize: 13 }}>
                    ${fmt(a.price, a.price > 100 ? 2 : 4)}
                  </td>
                  <td style={styles.td}>
                    <span style={{ color: pct == null ? "var(--text3)" : up ? "var(--green)" : "var(--red)", display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                      {pct == null ? <Minus size={12} /> : up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {fmtPct(pct)}
                    </span>
                  </td>
                  <td style={{ ...styles.td, color: "var(--text2)", fontSize: 12, fontFamily: "var(--font-mono)" }}>
                    ${fmt(a.volume, 0)}
                  </td>
                  <td style={{ ...styles.td, color: "var(--text2)", fontSize: 12, fontFamily: "var(--font-mono)" }}>
                    ${fmt(a.market_cap, 0)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  wrapper: { background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid var(--border)", background: "var(--bg3)" },
  headerLabel: { fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 2, color: "var(--text2)" },
  badge: { borderRadius: 4, padding: "2px 8px", fontSize: 11, fontFamily: "var(--font-mono)" },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { padding: "10px 14px", textAlign: "left", fontSize: 10, letterSpacing: 1.5, color: "var(--text3)", fontFamily: "var(--font-mono)", borderBottom: "1px solid var(--border)", background: "var(--bg3)", whiteSpace: "nowrap" },
  row: { transition: "background 0.15s", borderLeft: "2px solid transparent" },
  td: { padding: "11px 14px", fontSize: 13, borderBottom: "1px solid var(--border)" },
  rank: { color: "var(--text3)", fontFamily: "var(--font-mono)", fontSize: 11, width: 32 },
  assetCell: { display: "flex", flexDirection: "column", gap: 2 },
  ticker: { fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 700, color: "var(--accent)" },
  name: { fontSize: 11, color: "var(--text2)" },
};
