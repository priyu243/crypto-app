import React, { useState, useEffect, useCallback } from "react";
import Header from "./components/Header";
import MarketTable from "./components/MarketTable";
import PriceChart from "./components/PriceChart";
import AnalyticsPanel from "./components/AnalyticsPanel";
import StrategyPanel from "./components/StrategyPanel";
import {
  fetchMarkets, fetchHistory, fetchAnalytics,
  listStrategies, runStrategy, triggerIngest,
} from "./utils/api";

const TABS = ["Markets", "Analytics", "Strategy"];

export default function App() {
  const [tab, setTab] = useState("Markets");
  const [assets, setAssets] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [stratResults, setStratResults] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stratRunning, setStratRunning] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);

  const loadAll = useCallback(async (ingest = false) => {
    setRefreshing(true);
    setError(null);
    try {
      if (ingest) await triggerIngest();
      const [mkt, anlt, strats] = await Promise.all([
        fetchMarkets(),
        fetchAnalytics(),
        listStrategies(),
      ]);
      setAssets(mkt.data || []);
      setAnalytics(anlt.data || []);
      setStrategies((strats.strategies || []).map((s) => s.name));
      setLastUpdated(new Date());

      // Auto-select first asset
      if (!selectedSymbol && mkt.data?.length) {
        const sym = mkt.data[0].symbol;
        setSelectedSymbol(sym);
        const hist = await fetchHistory(sym);
        setHistory(hist.data || []);
      }
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || "Failed to load data. Is the backend running?");
    } finally {
      setRefreshing(false);
    }
  }, [selectedSymbol]);

  useEffect(() => { loadAll(false); }, []);

  const handleSelectSymbol = async (sym) => {
    setSelectedSymbol(sym);
    try {
      const hist = await fetchHistory(sym);
      setHistory(hist.data || []);
    } catch { setHistory([]); }
  };

  const handleRunStrategy = async (stratName) => {
    setStratRunning(true);
    try {
      const res = await runStrategy(stratName);
      setStratResults(res.results || []);
    } catch (e) {
      setError(e?.response?.data?.detail || "Strategy run failed.");
    } finally {
      setStratRunning(false);
    }
  };

  return (
    <div style={styles.app}>
      <Header onRefresh={() => loadAll(true)} refreshing={refreshing} lastUpdated={lastUpdated} />

      {/* Tabs */}
      <div style={styles.tabBar}>
        {TABS.map((t) => (
          <button
            key={t}
            style={{ ...styles.tab, ...(tab === t ? styles.tabActive : {}) }}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {error && (
        <div style={styles.error}>
          ⚠ {error}
        </div>
      )}

      <main style={styles.main}>
        {tab === "Markets" && (
          <div style={styles.marketsLayout} className="fade-in">
            <div style={styles.tableCol}>
              <MarketTable
                assets={assets}
                onSelect={handleSelectSymbol}
                selectedSymbol={selectedSymbol}
              />
            </div>
            <div style={styles.chartCol}>
              <PriceChart history={history} symbol={selectedSymbol || "—"} />
              {selectedSymbol && (
                <div style={styles.statRow}>
                  {assets.filter((a) => a.symbol === selectedSymbol).map((a) => (
                    <React.Fragment key={a.symbol}>
                      <StatCard label="PRICE" value={`$${Number(a.price).toLocaleString("en-US", { maximumFractionDigits: 4 })}`} />
                      <StatCard label="24H CHANGE" value={`${a.price_change_pct_24h >= 0 ? "+" : ""}${Number(a.price_change_pct_24h || 0).toFixed(2)}%`} color={a.price_change_pct_24h >= 0 ? "var(--green)" : "var(--red)"} />
                      <StatCard label="VOLUME" value={`$${Number(a.volume / 1e9).toFixed(2)}B`} />
                      <StatCard label="MKT CAP" value={`$${Number(a.market_cap / 1e9).toFixed(2)}B`} />
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "Analytics" && (
          <div className="fade-in">
            <AnalyticsPanel analytics={analytics} />
          </div>
        )}

        {tab === "Strategy" && (
          <div className="fade-in">
            <StrategyPanel
              strategies={strategies}
              onRun={handleRunStrategy}
              results={stratResults}
              running={stratRunning}
            />
          </div>
        )}
      </main>

      <footer style={styles.footer}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text3)", letterSpacing: 1 }}>
          CRYPTOLENS © {new Date().getFullYear()} · Real-Time Cryptocurrency Analytics Platform
        </span>
      </footer>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div style={statStyles.card}>
      <div style={statStyles.label}>{label}</div>
      <div style={{ ...statStyles.value, color: color || "var(--text)" }}>{value}</div>
    </div>
  );
}

const statStyles = {
  card: { background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, padding: "12px 16px", flex: 1, minWidth: 100 },
  label: { fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: 1.5, color: "var(--text3)", marginBottom: 6 },
  value: { fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700 },
};

const styles = {
  app: { minHeight: "100vh", display: "flex", flexDirection: "column" },
  tabBar: { display: "flex", gap: 2, padding: "0 24px", background: "var(--bg2)", borderBottom: "1px solid var(--border)" },
  tab: { background: "none", border: "none", borderBottom: "2px solid transparent", padding: "12px 20px", fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 2, color: "var(--text3)", cursor: "pointer", transition: "all 0.15s" },
  tabActive: { color: "var(--accent)", borderBottom: "2px solid var(--accent)" },
  error: { margin: "16px 24px 0", background: "#ff444418", border: "1px solid #ff444444", borderRadius: 6, padding: "10px 16px", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--red)" },
  main: { flex: 1, padding: 24, display: "flex", flexDirection: "column", gap: 16 },
  marketsLayout: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  tableCol: { display: "flex", flexDirection: "column", gap: 12 },
  chartCol: { display: "flex", flexDirection: "column", gap: 12 },
  statRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  footer: { borderTop: "1px solid var(--border)", padding: "12px 24px", textAlign: "center", background: "var(--bg2)" },
};
