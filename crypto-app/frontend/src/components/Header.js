import React from "react";
import { RefreshCw, Wifi } from "lucide-react";

export default function Header({ onRefresh, refreshing, lastUpdated }) {
  return (
    <header style={styles.header}>
      <div style={styles.brand}>
        <div style={styles.logo}>◈</div>
        <div>
          {/* <div style={styles.title}>CRYPTOLENS</div> */}
          {/* <div style={styles.sub}>Market Intelligence Terminal</div> */}
          <div style={styles.title}>CRYPTOLENS</div>
          <div style={styles.sub}>Crypto Market Analytics Platform</div>
        </div>
      </div>

      <div style={styles.right}>
        {lastUpdated && (
          <span style={styles.ts}>
            <Wifi size={10} color="var(--green)" style={{ marginRight: 5 }} />
            {new Date(lastUpdated).toLocaleTimeString()}
          </span>
        )}
        <button style={{ ...styles.refreshBtn, opacity: refreshing ? 0.5 : 1 }} onClick={onRefresh} disabled={refreshing}>
          <RefreshCw size={13} style={{ animation: refreshing ? "spin 1s linear infinite" : "none" }} />
          {refreshing ? "SYNCING" : "SYNC"}
        </button>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </header>
  );
}

const styles = {
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 24px", background: "var(--bg2)", borderBottom: "1px solid var(--border)", position: "sticky", top: 0, zIndex: 50 },
  brand: { display: "flex", alignItems: "center", gap: 12 },
  logo: { fontSize: 28, color: "var(--accent)", lineHeight: 1 },
  title: { fontFamily: "var(--font-head)", fontWeight: 800, fontSize: 20, letterSpacing: 3, color: "var(--text)" },
  sub: { fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: 2, color: "var(--text3)", marginTop: 2 },
  right: { display: "flex", alignItems: "center", gap: 14 },
  ts: { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", display: "flex", alignItems: "center" },
  refreshBtn: { display: "flex", alignItems: "center", gap: 6, background: "var(--bg3)", border: "1px solid var(--border2)", color: "var(--text2)", borderRadius: 6, padding: "7px 14px", fontFamily: "var(--font-mono)", fontSize: 11, cursor: "pointer", letterSpacing: 1 },
};
