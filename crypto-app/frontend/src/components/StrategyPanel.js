import React, { useState } from "react";
import { Play, ChevronDown, AlertCircle, TrendingUp, TrendingDown, Minus } from "lucide-react";

const SIGNAL_CONFIG = {
  BUY:     { color: "#00e676", bg: "#00e67610", border: "#00e67640", icon: <TrendingUp  size={14} />, label: "BUY"     },
  SELL:    { color: "#ff4444", bg: "#ff444410", border: "#ff444440", icon: <TrendingDown size={14} />, label: "SELL"    },
  HOLD:    { color: "#ffcc00", bg: "#ffcc0010", border: "#ffcc0040", icon: <Minus        size={14} />, label: "NEUTRAL" },
};

export default function StrategyPanel({ strategies, onRun, results, running }) {
  const [selected, setSelected] = useState(strategies[0] || "moving_average_crossover");
  const [open, setOpen]         = useState(false);
  const [ran, setRan]           = useState(false);

  const handleRun = async () => {
    setRan(false);
    await onRun(selected);
    setRan(true);
  };

  const buys    = results.filter(r => r.signal === "BUY").length;
  const sells   = results.filter(r => r.signal === "SELL").length;
  const holds   = results.filter(r => r.signal === "HOLD").length;

  return (
    <div style={styles.page}>

      {/* ── Top Control Bar ── */}
      <div style={styles.controlBar}>
        <div style={styles.controlLeft}>
          <div style={styles.pageTitle}>Strategy Engine</div>
          <div style={styles.pageSubtitle}>
            Trading signals — BUY / SELL / NEUTRAL
          </div>
        </div>

        <div style={styles.controlRight}>
          {/* Dropdown */}
          <div style={styles.selectWrap}>
            <div style={styles.selectBox} onClick={() => setOpen(!open)}>
              <div style={styles.selectInner}>
                <div style={styles.selectDot} />
                <span style={styles.selectText}>{selected}</span>
              </div>
              <ChevronDown
                size={14}
                color="#8899aa"
                style={{ transform: open ? "rotate(180deg)" : "none", transition: "0.2s" }}
              />
            </div>
            {open && (
              <div style={styles.dropdown}>
                {strategies.map((s) => (
                  <div
                    key={s}
                    style={{
                      ...styles.dropItem,
                      background: s === selected ? "#00d4ff15" : "transparent",
                      color:      s === selected ? "#00d4ff" : "#000000",
                      borderLeft: s === selected ? "2px solid #00d4ff" : "2px solid transparent",
                    }}
                    onClick={() => { setSelected(s); setOpen(false); }}
                  >
                    {s}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Run Button */}
          <button
            style={{ ...styles.runBtn, opacity: running ? 0.6 : 1 }}
            onClick={handleRun}
            disabled={running || !selected}
          >
            {running
              ? <><span style={styles.spinner} /> RUNNING…</>
              : <><Play size={13} fill="#000" /> RUN STRATEGY</>
            }
          </button>
        </div>
      </div>

      {/* ── Summary Stats ── */}
      {ran && results.length > 0 && (
        <div style={styles.statsRow}>
          <StatBox count={buys}  label="BUY Signals"  color="#00e676" bg="#00e67612" />
          <StatBox count={sells} label="SELL Signals" color="#ff4444" bg="#ff444412" />
          <StatBox count={holds} label="NEUTRAL Signals" color="#ffcc00" bg="#ffcc0012" />
          <StatBox count={results.length} label="Total Analysed" color="#00d4ff" bg="#00d4ff12" />
        </div>
      )}

      {/* ── Empty / Hint States ── */}
      {!ran && !running && (
        <div style={styles.hintBox}>
          <div style={styles.hintIcon}>⚡</div>
          <div>
            <div style={styles.hintTitle}>Ready to analyse</div>
            <div style={styles.hintDesc}>
              Select a strategy from the dropdown and click <strong style={{ color: "#00d4ff" }}>RUN STRATEGY</strong> to generate BUY / SELL / NEUTRAL signals for all coins.
            </div>
          </div>
        </div>
      )}

      {ran && results.length === 0 && (
        <div style={styles.emptyBox}>
          <AlertCircle size={20} color="#ffcc00" />
          <div>
            <div style={styles.hintTitle}>No data available</div>
            <div style={styles.hintDesc}>
              Go to <strong>Markets tab</strong> → click <strong style={{ color: "#00d4ff" }}>SYNC</strong> → come back and run strategy again.
            </div>
          </div>
        </div>
      )}

      {/* ── Results Grid ── */}
      {ran && results.length > 0 && (
        <>
          <div style={styles.sectionLabel}>
            SIGNALS — <span style={{ color: "#00d4ff" }}>{selected}</span>
            <span style={styles.sectionCount}>{results.length} assets</span>
          </div>

          <div style={styles.grid}>
            {results.map((r, i) => {
              const cfg = SIGNAL_CONFIG[r.signal] || SIGNAL_CONFIG.HOLD;
              const conf = Math.min((r.confidence || 0) * 100, 100);
              return (
                <div
                  key={r.symbol}
                  style={{
                    ...styles.card,
                    border: `1px solid ${cfg.border}`,
                    animationDelay: `${i * 40}ms`,
                  }}
                  className="fade-in"
                >
                  {/* Card Header */}
                  <div style={styles.cardHeader}>
                    <div style={styles.cardSymbolWrap}>
                      <div style={{
                        ...styles.cardSymbolIcon,
                        background: cfg.bg,
                        color: cfg.color,
                      }}>
                        {r.symbol.slice(0, 2)}
                      </div>
                      <div>
                        <div style={styles.cardSymbol}>{r.symbol}</div>
                      </div>
                    </div>
                    <div style={{
                      ...styles.signalBadge,
                      color:      cfg.color,
                      background: cfg.bg,
                      border:     `1px solid ${cfg.border}`,
                    }}>
                      {cfg.icon}
                      {cfg.label}
                    </div>
                  </div>

                  {/* Confidence */}
                  <div style={styles.confSection}>
                    <div style={styles.confLabelRow}>
                      <span style={styles.confText}>Confidence</span>
                      <span style={{ ...styles.confPct, color: cfg.color }}>
                        {conf.toFixed(0)}%
                      </span>
                    </div>
                    <div style={styles.confTrack}>
                      <div style={{
                        ...styles.confFill,
                        width: `${conf}%`,
                        background: `linear-gradient(90deg, ${cfg.color}99, ${cfg.color})`,
                        boxShadow: `0 0 8px ${cfg.color}66`,
                      }} />
                    </div>
                  </div>

                  {/* Reasoning */}
                  <div style={styles.reasoningBox}>
                    <div style={styles.reasoningLabel}>ANALYSIS</div>
                    <div style={styles.reasoningText}>{r.reasoning}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/* ── Small helper component ── */
function StatBox({ count, label, color, bg }) {
  return (
    <div style={{ ...styles.statBox, background: bg, border: `1px solid ${color}30` }}>
      <div style={{ ...styles.statCount, color }}>{count}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  );
}

/* ── Styles ── */
const styles = {
  page: {
    display: "flex",
    flexDirection: "column",
    gap: 20,
  },

  /* Control bar */
  controlBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "var(--bg2)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: "20px 24px",
    flexWrap: "wrap",
    gap: 16,
  },
  controlLeft: { display: "flex", flexDirection: "column", gap: 4 },
  pageTitle: {
    fontFamily: "var(--font-head)",
    fontSize: 20,
    fontWeight: 800,
    color: "var(--text)",
    letterSpacing: 0.5,
  },
  pageSubtitle: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--text3)",
    letterSpacing: 0.5,
  },
  controlRight: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },

  /* Dropdown */
  selectWrap: { position: "relative", minWidth: 260 },
  selectBox: {
    background: "var(--bg3)",
    border: "1px solid var(--border2)",
    borderRadius: 8,
    padding: "10px 14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    cursor: "pointer",
    userSelect: "none",
    gap: 10,
  },
  selectInner: { display: "flex", alignItems: "center", gap: 8 },
  selectDot: {
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: "#00d4ff",
    boxShadow: "0 0 6px #00d4ff",
  },
  selectText: {
    fontFamily: "var(--font-mono)",
    fontSize: 12,
    color: "var(--text)",
  },
  dropdown: {
    position: "absolute",
    top: "calc(100% + 6px)",
    left: 0,
    right: 0,
    background: "var(--bg3)",
    border: "1px solid var(--border2)",
    borderRadius: 8,
    zIndex: 100,
    overflow: "hidden",
    boxShadow: "0 8px 24px #00000066",
  },
  dropItem: {
    padding: "12px 16px",
    fontFamily: "var(--font-mono)",
    fontSize: 12,
    cursor: "pointer",
    transition: "background 0.15s",
  },

  /* Run button */
  runBtn: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    background: "linear-gradient(135deg, #00d4ff, #0099bb)",
    color: "#000",
    border: "none",
    borderRadius: 8,
    padding: "11px 22px",
    fontFamily: "var(--font-mono)",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    letterSpacing: 1,
    transition: "opacity 0.15s, transform 0.1s",
    boxShadow: "0 4px 16px #00d4ff44",
  },
  spinner: {
    width: 10,
    height: 10,
    border: "2px solid #00000033",
    borderTop: "2px solid #000",
    borderRadius: "50%",
    display: "inline-block",
    animation: "spin 0.8s linear infinite",
  },

  /* Stats row */
  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 12,
  },
  statBox: {
    borderRadius: 10,
    padding: "16px 20px",
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  statCount: {
    fontFamily: "var(--font-mono)",
    fontSize: 32,
    fontWeight: 700,
    lineHeight: 1,
  },
  statLabel: {
    fontFamily: "var(--font-mono)",
    fontSize: 10,
    color: "var(--text3)",
    letterSpacing: 1,
  },

  /* Hint / empty */
  hintBox: {
    display: "flex",
    alignItems: "flex-start",
    gap: 16,
    background: "#00d4ff08",
    border: "1px solid #00d4ff22",
    borderRadius: 12,
    padding: "20px 24px",
  },
  emptyBox: {
    display: "flex",
    alignItems: "flex-start",
    gap: 16,
    background: "#ffcc0008",
    border: "1px solid #ffcc0030",
    borderRadius: 12,
    padding: "20px 24px",
  },
  hintIcon: { fontSize: 24, lineHeight: 1 },
  hintTitle: {
    fontFamily: "var(--font-head)",
    fontSize: 14,
    fontWeight: 700,
    color: "var(--text)",
    marginBottom: 6,
  },
  hintDesc: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--text2)",
    lineHeight: 1.7,
  },

  /* Section label */
  sectionLabel: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: 2,
    color: "var(--text3)",
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  sectionCount: {
    marginLeft: "auto",
    background: "var(--bg3)",
    border: "1px solid var(--border)",
    borderRadius: 20,
    padding: "2px 10px",
    fontSize: 10,
    color: "var(--text2)",
  },

  /* Signal cards */
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
    gap: 14,
  },
  card: {
    background: "var(--bg2)",
    borderRadius: 12,
    padding: 18,
    display: "flex",
    flexDirection: "column",
    gap: 14,
    transition: "transform 0.15s",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardSymbolWrap: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  cardSymbolIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    fontWeight: 700,
  },
  cardSymbol: {
    fontFamily: "var(--font-mono)",
    fontSize: 15,
    fontWeight: 700,
    color: "var(--text)",
  },
  signalBadge: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    fontWeight: 700,
    padding: "5px 12px",
    borderRadius: 20,
    letterSpacing: 1,
  },

  /* Confidence */
  confSection: { display: "flex", flexDirection: "column", gap: 6 },
  confLabelRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  confText: {
    fontFamily: "var(--font-mono)",
    fontSize: 10,
    color: "var(--text3)",
    letterSpacing: 1,
  },
  confPct: {
    fontFamily: "var(--font-mono)",
    fontSize: 12,
    fontWeight: 700,
  },
  confTrack: {
    height: 5,
    background: "var(--border)",
    borderRadius: 3,
    overflow: "hidden",
  },
  confFill: {
    height: "100%",
    borderRadius: 3,
    transition: "width 0.6s cubic-bezier(0.4,0,0.2,1)",
  },

  /* Reasoning */
  reasoningBox: {
    background: "var(--bg3)",
    borderRadius: 8,
    padding: "10px 12px",
    display: "flex",
    flexDirection: "column",
    gap: 5,
  },
  reasoningLabel: {
    fontFamily: "var(--font-mono)",
    fontSize: 9,
    letterSpacing: 2,
    color: "var(--text3)",
  },
  reasoningText: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    color: "var(--text2)",
    lineHeight: 1.6,
  },
};