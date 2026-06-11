import { useState, useMemo, useRef } from "react";

const INITIAL_TRADES = [
  {
    id: 1,
    date: "2026-05-10",
    symbol: "AAPL",
    direction: "LONG",
    entry: 182.5,
    exit: 191.3,
    size: 50,
    reason: "Breakout above 180 resistance on high volume. Strong earnings catalyst expected.",
    outcome: "WIN",
    pnl: 440,
    tags: ["Breakout", "Earnings Play"],
    notes: "Held through minor pullback. Exit was clean at prior high.",
    screenshot: null,
    grade: "A",
  },
  {
    id: 2,
    date: "2026-05-14",
    symbol: "TSLA",
    direction: "SHORT",
    entry: 245.0,
    exit: 238.2,
    size: 30,
    reason: "Failed retest of broken support at 248. Bearish momentum divergence on 4H.",
    outcome: "WIN",
    pnl: 204,
    tags: ["Momentum", "Failed Retest"],
    notes: "Clean entry. Covered too early — left another $150 on the table.",
    screenshot: null,
    grade: "B",
  },
  {
    id: 3,
    date: "2026-05-19",
    symbol: "NVDA",
    direction: "LONG",
    entry: 890.0,
    exit: 874.5,
    size: 10,
    reason: "AI sector momentum play. Anticipated continuation after consolidation.",
    outcome: "LOSS",
    pnl: -155,
    tags: ["Momentum", "Sector Play"],
    notes: "Stop was too wide. Sector rotation hit before setup triggered properly.",
    screenshot: null,
    grade: "D",
  },
];

const TAG_COLORS = {
  Breakout: "#c084fc",
  "Earnings Play": "#f472b6",
  Momentum: "#818cf8",
  "Failed Retest": "#fb7185",
  "Sector Play": "#38bdf8",
  "Trend Follow": "#34d399",
  Reversal: "#f97316",
};

function getTagColor(tag) {
  return TAG_COLORS[tag] || "#94a3b8";
}

const GRADE_CONFIG = {
  A: { color: "#7c3aed", bg: "#7c3aed12", border: "#7c3aed44", label: "A — Flawless execution" },
  B: { color: "#db2777", bg: "#db277712", border: "#db277744", label: "B — Good trade, minor flaws" },
  C: { color: "#d97706", bg: "#d9770612", border: "#d9770644", label: "C — Average, room to improve" },
  D: { color: "#ea580c", bg: "#ea580c12", border: "#ea580c44", label: "D — Poor execution" },
  F: { color: "#e11d48", bg: "#e11d4812", border: "#e11d4844", label: "F — Broke all rules" },
};

const EMPTY_TRADE = {
  date: "",
  symbol: "",
  direction: "LONG",
  entry: "",
  exit: "",
  size: "",
  reason: "",
  outcome: "WIN",
  pnl: "",
  tags: [],
  notes: "",
  screenshot: null,
  grade: "A",
};

export default function TradingJournal() {
  const [trades, setTrades] = useState(INITIAL_TRADES);
  const [view, setView] = useState("journal");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_TRADE);
  const [tagInput, setTagInput] = useState("");
  const [filterOutcome, setFilterOutcome] = useState("ALL");
  const [filterGrade, setFilterGrade] = useState("ALL");
  const [expandedId, setExpandedId] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const filtered = useMemo(() => {
    return trades.filter((t) => {
      if (filterOutcome !== "ALL" && t.outcome !== filterOutcome) return false;
      if (filterGrade !== "ALL" && t.grade !== filterGrade) return false;
      return true;
    });
  }, [trades, filterOutcome, filterGrade]);

  const stats = useMemo(() => {
    const wins = trades.filter((t) => t.outcome === "WIN");
    const losses = trades.filter((t) => t.outcome === "LOSS");
    const totalPnl = trades.reduce((s, t) => s + Number(t.pnl), 0);
    const winRate = trades.length ? ((wins.length / trades.length) * 100).toFixed(1) : 0;
    const avgWin = wins.length
      ? (wins.reduce((s, t) => s + Number(t.pnl), 0) / wins.length).toFixed(0)
      : 0;
    const avgLoss = losses.length
      ? (losses.reduce((s, t) => s + Number(t.pnl), 0) / losses.length).toFixed(0)
      : 0;
    const avgWinNum = Number(avgWin);
    const avgLossNum = Number(avgLoss);
    const rr = avgLossNum !== 0 ? Math.abs(avgWinNum / avgLossNum).toFixed(2) : "—";
    return { wins: wins.length, losses: losses.length, totalPnl, winRate, avgWin, avgLoss, rr };
  }, [trades]);

  const gradeStats = useMemo(() => {
    const counts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    trades.forEach((t) => {
      if (counts[t.grade] !== undefined) counts[t.grade]++;
    });
    return counts;
  }, [trades]);

  const tagFreq = useMemo(() => {
    const freq = {};
    trades.forEach((t) =>
      t.tags.forEach((tag) => {
        freq[tag] = (freq[tag] || 0) + 1;
      })
    );
    return Object.entries(freq).sort((a, b) => Number(b[1]) - Number(a[1]));
  }, [trades]);

  function handleFormChange(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function addTag() {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) {
      setForm((f) => ({ ...f, tags: [...f.tags, t] }));
    }
    setTagInput("");
  }

  function removeTag(tag) {
    setForm((f) => ({ ...f, tags: f.tags.filter((t) => t !== tag) }));
  }

  function handleScreenshotFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setForm((f) => ({ ...f, screenshot: e.target.result }));
    };
    reader.readAsDataURL(file);
  }

  function handleFileInput(e) {
    handleScreenshotFile(e.target.files[0]);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    handleScreenshotFile(e.dataTransfer.files[0]);
  }

  function handlePaste(e) {
    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith("image/"));
    if (item) handleScreenshotFile(item.getAsFile());
  }

  function submitTrade() {
    if (!form.symbol || !form.entry || !form.exit || !form.date) return;
    const newTrade = {
      ...form,
      id: Date.now(),
      entry: Number(form.entry),
      exit: Number(form.exit),
      size: Number(form.size),
      pnl: Number(form.pnl),
    };
    setTrades((prev) => [newTrade, ...prev]);
    setForm(EMPTY_TRADE);
    setTagInput("");
    setShowForm(false);
  }

  function deleteTrade(id) {
    setTrades((prev) => prev.filter((t) => t.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  const pnlCurve = useMemo(() => {
    let running = 0;
    return [...trades].reverse().map((t) => {
      running += Number(t.pnl);
      return { symbol: t.symbol, pnl: running };
    });
  }, [trades]);

  const maxCurve = Math.max(...pnlCurve.map((p) => Math.abs(p.pnl)), 1);

  return (
    <div style={styles.root} onPaste={showForm ? handlePaste : undefined}>
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.logo}>
            <span style={styles.logoMark}>◈</span>
            <span style={styles.logoText}>EDGE</span>
            <span style={styles.logoSub}>JOURNAL</span>
          </div>
        </div>
        <nav style={styles.nav}>
          {["journal", "analytics", "strategy"].map((v) => (
            <button key={v} onClick={() => setView(v)} style={{ ...styles.navBtn, ...(view === v ? styles.navBtnActive : {}) }}>
              {v.toUpperCase()}
            </button>
          ))}
        </nav>
        <button onClick={() => setShowForm(true)} style={styles.addBtn}>+ LOG TRADE</button>
      </header>

      <div style={styles.statBar}>
        {[
          { label: "TOTAL P&L", value: `$${stats.totalPnl >= 0 ? "+" : ""}${stats.totalPnl}`, color: stats.totalPnl >= 0 ? "#db2777" : "#e11d48" },
          { label: "WIN RATE", value: `${stats.winRate}%`, color: "#7c3aed" },
          { label: "WINS", value: stats.wins, color: "#059669" },
          { label: "LOSSES", value: stats.losses, color: "#e11d48" },
          { label: "AVG WIN", value: `$${stats.avgWin}`, color: "#059669" },
          { label: "AVG LOSS", value: `$${stats.avgLoss}`, color: "#e11d48" },
          { label: "RISK:REWARD", value: stats.rr, color: "#d97706" },
        ].map((s) => (
          <div key={s.label} style={styles.statItem}>
            <div style={{ ...styles.statValue, color: s.color }}>{s.value}</div>
            <div style={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>

      <main style={styles.main}>
        {view === "journal" && (
          <div>
            <div style={styles.filterRow}>
              {["ALL", "WIN", "LOSS"].map((f) => (
                <button key={f} onClick={() => setFilterOutcome(f)} style={{ ...styles.filterBtn, ...(filterOutcome === f ? styles.filterBtnActive : {}) }}>{f}</button>
              ))}
              <div style={styles.filterDivider} />
              {["ALL", "A", "B", "C", "D", "F"].map((g) => (
                <button key={g} onClick={() => setFilterGrade(g)} style={{
                  ...styles.filterBtn,
                  ...(filterGrade === g ? styles.filterBtnActive : {}),
                  ...(g !== "ALL" && GRADE_CONFIG[g] ? { color: GRADE_CONFIG[g].color, borderColor: filterGrade === g ? GRADE_CONFIG[g].color : undefined } : {}),
                }}>
                  {g === "ALL" ? "ALL GRADES" : g}
                </button>
              ))}
              <span style={styles.filterCount}>{filtered.length} trades</span>
            </div>
            <div style={styles.tradeList}>
              {filtered.map((trade) => (
                <div key={trade.id} style={styles.tradeCard}>
                  <div style={styles.tradeHeader} onClick={() => setExpandedId(expandedId === trade.id ? null : trade.id)}>
                    <div style={styles.tradeLeft}>
                      <span style={{ ...styles.dirBadge, background: trade.direction === "LONG" ? "#dcfce7" : "#fee2e2", color: trade.direction === "LONG" ? "#15803d" : "#b91c1c", borderColor: trade.direction === "LONG" ? "#86efac" : "#fca5a5" }}>
                        {trade.direction === "LONG" ? "▲" : "▼"} {trade.direction}
                      </span>
                      <span style={styles.tradeSymbol}>{trade.symbol}</span>
                      <span style={styles.tradeDate}>{trade.date}</span>
                      {trade.screenshot && <span style={styles.screenshotBadge} title="Has screenshot">📸</span>}
                    </div>
                    <div style={styles.tradeRight}>
                      {trade.grade && GRADE_CONFIG[trade.grade] && (
                        <span style={{ ...styles.gradeBadge, color: GRADE_CONFIG[trade.grade].color, background: GRADE_CONFIG[trade.grade].bg, borderColor: GRADE_CONFIG[trade.grade].border }}>
                          {trade.grade}
                        </span>
                      )}
                      <span style={{ ...styles.pnlBadge, color: trade.pnl >= 0 ? "#059669" : "#e11d48" }}>
                        {trade.pnl >= 0 ? "+" : ""}${trade.pnl}
                      </span>
                      <span style={{ ...styles.outcomeDot, background: trade.outcome === "WIN" ? "#34d399" : "#fb7185" }} />
                      <span style={styles.expandArrow}>{expandedId === trade.id ? "▴" : "▾"}</span>
                    </div>
                  </div>

                  {expandedId === trade.id && (
                    <div style={styles.tradeDetail}>
                      <div style={styles.detailGrid}>
                        {[
                          { label: "ENTRY", value: `$${trade.entry}` },
                          { label: "EXIT", value: `$${trade.exit}` },
                          { label: "SIZE", value: `${trade.size} shares` },
                          { label: "P&L", value: `$${trade.pnl}`, color: trade.pnl >= 0 ? "#059669" : "#e11d48" },
                        ].map((d) => (
                          <div key={d.label} style={styles.detailItem}>
                            <div style={styles.detailLabel}>{d.label}</div>
                            <div style={{ ...styles.detailValue, color: d.color || "#831843" }}>{d.value}</div>
                          </div>
                        ))}
                      </div>
                      {trade.grade && GRADE_CONFIG[trade.grade] && (
                        <div style={{ ...styles.gradeDetailBox, borderColor: GRADE_CONFIG[trade.grade].border, background: GRADE_CONFIG[trade.grade].bg }}>
                          <span style={{ fontSize: 28, fontWeight: 900, color: GRADE_CONFIG[trade.grade].color, marginRight: 14 }}>{trade.grade}</span>
                          <div>
                            <div style={{ fontSize: 11, color: GRADE_CONFIG[trade.grade].color, letterSpacing: 1, fontWeight: 700 }}>TRADE GRADE</div>
                            <div style={{ fontSize: 12, color: "#9d6880", marginTop: 2 }}>{GRADE_CONFIG[trade.grade].label}</div>
                          </div>
                        </div>
                      )}
                      <div style={styles.detailSection}>
                        <div style={styles.detailSectionLabel}>REASON FOR TRADE</div>
                        <div style={styles.detailText}>{trade.reason}</div>
                      </div>
                      {trade.notes && (
                        <div style={styles.detailSection}>
                          <div style={styles.detailSectionLabel}>POST-TRADE NOTES</div>
                          <div style={styles.detailText}>{trade.notes}</div>
                        </div>
                      )}
                      {trade.screenshot && (
                        <div style={styles.detailSection}>
                          <div style={styles.detailSectionLabel}>TRADE SCREENSHOT</div>
                          <img src={trade.screenshot} alt="Trade screenshot" style={styles.screenshotThumb} onClick={() => setLightboxSrc(trade.screenshot)} />
                          <div style={{ fontSize: 10, color: "#d4a0b8", marginTop: 4 }}>Click to enlarge</div>
                        </div>
                      )}
                      <div style={styles.tagRow}>
                        {trade.tags.map((tag) => (
                          <span key={tag} style={{ ...styles.tag, color: getTagColor(tag), borderColor: getTagColor(tag) + "44", background: getTagColor(tag) + "11" }}>{tag}</span>
                        ))}
                      </div>
                      <button onClick={() => deleteTrade(trade.id)} style={styles.deleteBtn}>DELETE TRADE</button>
                    </div>
                  )}
                </div>
              ))}
              {filtered.length === 0 && <div style={styles.empty}>No trades logged yet. Click + LOG TRADE to begin.</div>}
            </div>
          </div>
        )}

        {view === "analytics" && (
          <div style={styles.analyticsGrid}>
            <div style={styles.analysisCard}>
              <div style={styles.cardTitle}>CUMULATIVE P&L CURVE</div>
              <div style={styles.chartArea}>
                {pnlCurve.map((p, i) => {
                  const barH = Math.abs(p.pnl / maxCurve) * 120;
                  const positive = p.pnl >= 0;
                  return (
                    <div key={i} style={styles.barWrapper} title={`${p.symbol}: $${p.pnl}`}>
                      <div style={{ ...styles.bar, height: barH, background: positive ? "#f472b6" : "#fda4af", boxShadow: positive ? "0 0 8px #f472b644" : "0 0 8px #fda4af44" }} />
                      <div style={styles.barLabel}>{p.symbol}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={styles.analysisCard}>
              <div style={styles.cardTitle}>SETUP PATTERNS</div>
              {tagFreq.length === 0 && <div style={styles.empty}>No tags logged.</div>}
              {tagFreq.map(([tag, count]) => (
                <div key={tag} style={styles.tagFreqRow}>
                  <span style={{ ...styles.tag, color: getTagColor(tag), borderColor: getTagColor(tag) + "44", background: getTagColor(tag) + "11" }}>{tag}</span>
                  <div style={styles.freqBar}>
                    <div style={{ ...styles.freqFill, width: `${(Number(count) / trades.length) * 100}%`, background: getTagColor(tag) }} />
                  </div>
                  <span style={styles.freqCount}>{count}×</span>
                </div>
              ))}
            </div>

            <div style={styles.analysisCard}>
              <div style={styles.cardTitle}>WIN / LOSS BREAKDOWN</div>
              <div style={styles.donutWrapper}>
                <svg width="140" height="140" viewBox="0 0 140 140">
                  <circle cx="70" cy="70" r="55" fill="none" stroke="#fce7f3" strokeWidth="20" />
                  {trades.length > 0 && (
                    <circle cx="70" cy="70" r="55" fill="none" stroke="#f472b6" strokeWidth="20"
                      strokeDasharray={`${(stats.wins / trades.length) * 345.6} 345.6`}
                      strokeDashoffset="86.4"
                      style={{ transition: "stroke-dasharray 0.6s ease" }}
                    />
                  )}
                  <text x="70" y="65" textAnchor="middle" fill="#831843" fontSize="22" fontWeight="bold" fontFamily="Georgia">{stats.winRate}%</text>
                  <text x="70" y="84" textAnchor="middle" fill="#d4a0b8" fontSize="10" fontFamily="Georgia">WIN RATE</text>
                </svg>
              </div>
              <div style={styles.donutLegend}>
                <div style={styles.legendItem}><span style={{ ...styles.legendDot, background: "#f472b6" }} /> {stats.wins} Wins</div>
                <div style={styles.legendItem}><span style={{ ...styles.legendDot, background: "#fda4af" }} /> {stats.losses} Losses</div>
              </div>
            </div>

            <div style={{ ...styles.analysisCard, gridColumn: "1 / -1" }}>
              <div style={styles.cardTitle}>GRADE BREAKDOWN</div>
              <div style={styles.gradeBreakdownRow}>
                {Object.entries(GRADE_CONFIG).map(([g, cfg]) => (
                  <div key={g} style={{ ...styles.gradeBreakdownCard, borderColor: cfg.border, background: cfg.bg }}>
                    <div style={{ fontSize: 36, fontWeight: 900, color: cfg.color }}>{g}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#831843", margin: "4px 0" }}>{gradeStats[g] || 0}</div>
                    <div style={{ fontSize: 9, letterSpacing: 2, color: "#d4a0b8" }}>TRADES</div>
                    <div style={{ fontSize: 10, color: "#9d6880", marginTop: 6, textAlign: "center" }}>{cfg.label.split("—")[1]?.trim()}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ ...styles.analysisCard, gridColumn: "1 / -1" }}>
              <div style={styles.cardTitle}>ALL TRADES SUMMARY</div>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {["DATE", "SYMBOL", "DIR", "ENTRY", "EXIT", "SIZE", "P&L", "OUTCOME", "GRADE", "CHART"].map((h) => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trades.map((t) => (
                    <tr key={t.id} style={styles.tr}>
                      <td style={styles.td}>{t.date}</td>
                      <td style={{ ...styles.td, fontWeight: 700, color: "#831843" }}>{t.symbol}</td>
                      <td style={{ ...styles.td, color: t.direction === "LONG" ? "#15803d" : "#b91c1c" }}>{t.direction}</td>
                      <td style={styles.td}>${t.entry}</td>
                      <td style={styles.td}>${t.exit}</td>
                      <td style={styles.td}>{t.size}</td>
                      <td style={{ ...styles.td, color: t.pnl >= 0 ? "#059669" : "#e11d48", fontWeight: 700 }}>{t.pnl >= 0 ? "+" : ""}${t.pnl}</td>
                      <td style={{ ...styles.td, color: t.outcome === "WIN" ? "#059669" : "#e11d48" }}>{t.outcome}</td>
                      <td style={styles.td}>
                        {t.grade && GRADE_CONFIG[t.grade] ? (
                          <span style={{ ...styles.gradeBadge, color: GRADE_CONFIG[t.grade].color, background: GRADE_CONFIG[t.grade].bg, borderColor: GRADE_CONFIG[t.grade].border }}>{t.grade}</span>
                        ) : "—"}
                      </td>
                      <td style={styles.td}>
                        {t.screenshot ? (
                          <img src={t.screenshot} alt="chart" style={styles.tableThumb} onClick={() => setLightboxSrc(t.screenshot)} />
                        ) : (
                          <span style={{ color: "#f9c8dc", fontSize: 11 }}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === "strategy" && (
          <div style={styles.strategyGrid}>
            <div style={styles.strategyCard}>
              <div style={styles.cardTitle}>📊 PERFORMANCE INSIGHTS</div>
              <div style={styles.insightList}>
                {Number(stats.winRate) >= 50 ? (
                  <div style={styles.insight}>✅ Win rate of <strong>{stats.winRate}%</strong> is above 50% — your edge is showing. Maintain consistency.</div>
                ) : (
                  <div style={{ ...styles.insight, borderLeftColor: "#fda4af" }}>⚠️ Win rate of <strong>{stats.winRate}%</strong> is below 50%. Review setups with losses and tighten entry criteria.</div>
                )}
                {Number(stats.rr) >= 1.5 && (
                  <div style={styles.insight}>✅ Risk-to-reward ratio of <strong>{stats.rr}</strong> is healthy. Avg wins outpace losses.</div>
                )}
                {Number(stats.rr) < 1.5 && stats.rr !== "—" && (
                  <div style={{ ...styles.insight, borderLeftColor: "#fcd34d" }}>⚠️ R:R of <strong>{stats.rr}</strong> needs improvement. Consider tightening stops or widening targets.</div>
                )}
                {tagFreq[0] && (
                  <div style={styles.insight}>📌 Most frequent setup: <strong>{tagFreq[0][0]}</strong> ({tagFreq[0][1]}× used). Analyze if this is your strongest pattern.</div>
                )}
              </div>
            </div>
            <div style={styles.strategyCard}>
              <div style={styles.cardTitle}>🎯 STRATEGIC ADJUSTMENTS</div>
              <div style={styles.insightList}>
                <div style={styles.insight}><strong>Position Sizing</strong><br /><span style={{ color: "#9d6880", fontSize: 13 }}>Risk no more than 1-2% of capital per trade. Review your largest losses and ensure stops are pre-defined.</span></div>
                <div style={styles.insight}><strong>Entry Discipline</strong><br /><span style={{ color: "#9d6880", fontSize: 13 }}>Only enter trades that match your pre-defined criteria. Avoid FOMO entries after large moves.</span></div>
                <div style={styles.insight}><strong>Exit Management</strong><br /><span style={{ color: "#9d6880", fontSize: 13 }}>Use partial exits at key levels to lock in profits while letting winners run further.</span></div>
                <div style={styles.insight}><strong>Review Cadence</strong><br /><span style={{ color: "#9d6880", fontSize: 13 }}>Conduct weekly performance reviews using the Analytics tab to spot patterns in your setups.</span></div>
              </div>
            </div>
            <div style={styles.strategyCard}>
              <div style={styles.cardTitle}>📋 TRADING RULES CHECKLIST</div>
              {["Pre-defined entry criteria met", "Stop loss placed before entry", "Position size calculated (≤2% risk)", "Reward:Risk ≥ 1.5:1", "No trading during news events", "Trade logged with reason", "Post-trade notes added"].map((rule, i) => (
                <div key={i} style={styles.checkRow}>
                  <span style={styles.checkBox}>◻</span>
                  <span style={styles.checkText}>{rule}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {lightboxSrc && (
        <div style={styles.lightboxOverlay} onClick={() => setLightboxSrc(null)}>
          <div style={styles.lightboxClose}>✕ CLOSE</div>
          <img src={lightboxSrc} alt="Trade chart" style={styles.lightboxImg} onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      {showForm && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div style={styles.modalTitle}>LOG NEW TRADE</div>
              <button onClick={() => { setShowForm(false); setForm(EMPTY_TRADE); }} style={styles.closeBtn}>✕</button>
            </div>
            <div style={styles.formGrid}>
              {[
                { label: "DATE", field: "date", type: "date" },
                { label: "SYMBOL", field: "symbol", type: "text", placeholder: "e.g. AAPL" },
                { label: "ENTRY PRICE", field: "entry", type: "number", placeholder: "0.00" },
                { label: "EXIT PRICE", field: "exit", type: "number", placeholder: "0.00" },
                { label: "SHARES / SIZE", field: "size", type: "number", placeholder: "0" },
                { label: "P&L ($)", field: "pnl", type: "number", placeholder: "0" },
              ].map(({ label, field, type, placeholder }) => (
                <div key={field} style={styles.formField}>
                  <label style={styles.label}>{label}</label>
                  <input type={type} value={form[field]} onChange={(e) => handleFormChange(field, e.target.value)} placeholder={placeholder} style={styles.input} />
                </div>
              ))}
              <div style={styles.formField}>
                <label style={styles.label}>DIRECTION</label>
                <select value={form.direction} onChange={(e) => handleFormChange("direction", e.target.value)} style={styles.input}>
                  <option>LONG</option>
                  <option>SHORT</option>
                </select>
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>OUTCOME</label>
                <select value={form.outcome} onChange={(e) => handleFormChange("outcome", e.target.value)} style={styles.input}>
                  <option>WIN</option>
                  <option>LOSS</option>
                  <option>BREAK EVEN</option>
                </select>
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>TRADE GRADE</label>
                <select value={form.grade} onChange={(e) => handleFormChange("grade", e.target.value)} style={{ ...styles.input, color: GRADE_CONFIG[form.grade]?.color || "#831843", fontWeight: 700, fontSize: 14 }}>
                  {Object.entries(GRADE_CONFIG).map(([g, cfg]) => (
                    <option key={g} value={g}>{g} — {cfg.label.split("—")[1]?.trim()}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={styles.formFull}>
              <label style={styles.label}>REASON FOR TRADE</label>
              <textarea value={form.reason} onChange={(e) => handleFormChange("reason", e.target.value)} style={styles.textarea} placeholder="Why did you take this trade? What was your thesis?" rows={3} />
            </div>
            <div style={styles.formFull}>
              <label style={styles.label}>POST-TRADE NOTES</label>
              <textarea value={form.notes} onChange={(e) => handleFormChange("notes", e.target.value)} style={styles.textarea} placeholder="What went well? What would you do differently?" rows={2} />
            </div>

            <div style={styles.formFull}>
              <label style={styles.label}>TRADE SCREENSHOT</label>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileInput} style={{ display: "none" }} />
              {!form.screenshot ? (
                <div
                  style={{ ...styles.dropZone, ...(dragOver ? styles.dropZoneActive : {}) }}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current.click()}
                >
                  <div style={styles.dropIcon}>📸</div>
                  <div style={styles.dropText}>Drop screenshot here, click to browse, or paste (Ctrl+V)</div>
                  <div style={styles.dropSub}>PNG, JPG, WebP supported</div>
                </div>
              ) : (
                <div style={styles.screenshotPreviewWrap}>
                  <img src={form.screenshot} alt="Preview" style={styles.screenshotPreview} />
                  <button onClick={() => setForm((f) => ({ ...f, screenshot: null }))} style={styles.removeScreenshotBtn}>✕ REMOVE</button>
                </div>
              )}
            </div>

            <div style={styles.formFull}>
              <label style={styles.label}>TAGS / SETUPS</label>
              <div style={styles.tagInputRow}>
                <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTag()} placeholder="e.g. Breakout, Momentum..." style={{ ...styles.input, flex: 1 }} />
                <button onClick={addTag} style={styles.tagAddBtn}>ADD</button>
              </div>
              <div style={styles.tagRow}>
                {form.tags.map((tag) => (
                  <span key={tag} style={{ ...styles.tag, color: getTagColor(tag), borderColor: getTagColor(tag) + "44", background: getTagColor(tag) + "11", cursor: "pointer" }} onClick={() => removeTag(tag)}>
                    {tag} ✕
                  </span>
                ))}
              </div>
            </div>

            <button onClick={submitTrade} style={styles.submitBtn}>SAVE TRADE</button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  root: { fontFamily: "'Georgia', 'Times New Roman', serif", background: "#fdf4f7", minHeight: "100vh", color: "#6b4c5e", backgroundImage: "radial-gradient(ellipse at 10% 0%, #fce7f3 0%, transparent 50%), radial-gradient(ellipse at 90% 100%, #ede9fe 0%, transparent 50%)" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 28px", borderBottom: "1px solid #f9c8dc", background: "rgba(255,255,255,0.85)", backdropFilter: "blur(10px)", position: "sticky", top: 0, zIndex: 100, boxShadow: "0 1px 12px #f0abcb22" },
  headerLeft: { display: "flex", alignItems: "center", gap: 12 },
  logo: { display: "flex", alignItems: "baseline", gap: 6 },
  logoMark: { fontSize: 22, color: "#db2777" },
  logoText: { fontSize: 18, fontWeight: 700, color: "#831843", letterSpacing: 4, fontFamily: "'Georgia', serif" },
  logoSub: { fontSize: 10, color: "#db2777", letterSpacing: 6 },
  nav: { display: "flex", gap: 4 },
  navBtn: { background: "none", border: "none", color: "#c084a8", padding: "6px 16px", cursor: "pointer", letterSpacing: 2, fontSize: 11, borderRadius: 20, transition: "all 0.15s", fontFamily: "inherit" },
  navBtnActive: { color: "#db2777", background: "#fce7f3", borderBottom: "2px solid #db2777" },
  addBtn: { background: "linear-gradient(135deg, #f472b6, #c084fc)", color: "#fff", border: "none", padding: "8px 20px", borderRadius: 20, cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 11, letterSpacing: 1, boxShadow: "0 2px 10px #f472b644" },
  statBar: { display: "flex", gap: 0, borderBottom: "1px solid #fce7f3", overflowX: "auto", background: "rgba(255,255,255,0.7)" },
  statItem: { padding: "12px 24px", borderRight: "1px solid #fce7f3", minWidth: 100, flexShrink: 0 },
  statValue: { fontSize: 20, fontWeight: 700, marginBottom: 2 },
  statLabel: { fontSize: 9, letterSpacing: 2, color: "#d4a0b8" },
  main: { padding: "24px 28px", maxWidth: 1200, margin: "0 auto" },
  filterRow: { display: "flex", gap: 8, alignItems: "center", marginBottom: 16, flexWrap: "wrap" },
  filterBtn: { background: "#fff", border: "1px solid #f9c8dc", color: "#c084a8", padding: "5px 14px", borderRadius: 20, cursor: "pointer", fontFamily: "inherit", fontSize: 11, letterSpacing: 1, boxShadow: "0 1px 4px #f0abcb18" },
  filterBtnActive: { borderColor: "#db2777", color: "#db2777", background: "#fce7f3" },
  filterCount: { fontSize: 11, color: "#d4a0b8", marginLeft: 8 },
  filterDivider: { width: 1, height: 20, background: "#f9c8dc", margin: "0 4px" },
  gradeBadge: { fontSize: 13, fontWeight: 900, padding: "2px 10px", borderRadius: 10, border: "1px solid", letterSpacing: 1 },
  gradeDetailBox: { display: "flex", alignItems: "center", border: "1px solid", borderRadius: 12, padding: "12px 18px", marginBottom: 14 },
  gradeBreakdownRow: { display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 },
  gradeBreakdownCard: { border: "1px solid", borderRadius: 12, padding: "16px 12px", display: "flex", flexDirection: "column", alignItems: "center", background: "#fff" },
  tradeList: { display: "flex", flexDirection: "column", gap: 10 },
  tradeCard: { background: "#fff", border: "1px solid #f9c8dc", borderRadius: 12, overflow: "hidden", boxShadow: "0 2px 10px #f0abcb14" },
  tradeHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", cursor: "pointer" },
  tradeLeft: { display: "flex", alignItems: "center", gap: 14 },
  dirBadge: { fontSize: 10, fontWeight: 700, padding: "3px 10px", borderRadius: 10, border: "1px solid", letterSpacing: 1 },
  tradeSymbol: { fontSize: 16, fontWeight: 700, color: "#831843", letterSpacing: 2 },
  tradeDate: { fontSize: 11, color: "#d4a0b8" },
  screenshotBadge: { fontSize: 13 },
  tradeRight: { display: "flex", alignItems: "center", gap: 12 },
  pnlBadge: { fontSize: 15, fontWeight: 700 },
  outcomeDot: { width: 8, height: 8, borderRadius: "50%" },
  expandArrow: { fontSize: 10, color: "#d4a0b8" },
  tradeDetail: { padding: "0 18px 18px", borderTop: "1px solid #fce7f3" },
  detailGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, margin: "14px 0" },
  detailItem: { background: "#fdf4f7", borderRadius: 8, padding: "10px 14px", border: "1px solid #fce7f3" },
  detailLabel: { fontSize: 9, letterSpacing: 2, color: "#d4a0b8", marginBottom: 4 },
  detailValue: { fontSize: 16, fontWeight: 700 },
  detailSection: { marginBottom: 12 },
  detailSectionLabel: { fontSize: 9, letterSpacing: 2, color: "#d4a0b8", marginBottom: 6 },
  detailText: { fontSize: 13, color: "#9d6880", lineHeight: 1.6 },
  screenshotThumb: { width: "100%", maxWidth: 480, borderRadius: 8, border: "1px solid #fce7f3", cursor: "zoom-in", display: "block" },
  tagRow: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 },
  tag: { fontSize: 10, padding: "3px 12px", borderRadius: 12, border: "1px solid", letterSpacing: 1 },
  deleteBtn: { marginTop: 14, background: "none", border: "1px solid #fda4af", color: "#e11d48", padding: "5px 14px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 10, letterSpacing: 1 },
  empty: { color: "#d4a0b8", textAlign: "center", padding: 40, fontSize: 13 },
  analyticsGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 },
  analysisCard: { background: "#fff", border: "1px solid #fce7f3", borderRadius: 12, padding: "20px 22px", boxShadow: "0 2px 10px #f0abcb14" },
  cardTitle: { fontSize: 10, letterSpacing: 3, color: "#d4a0b8", marginBottom: 18, borderBottom: "1px solid #fce7f3", paddingBottom: 10 },
  chartArea: { display: "flex", alignItems: "flex-end", gap: 8, height: 140, paddingTop: 10 },
  barWrapper: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flex: 1 },
  bar: { width: "100%", borderRadius: "4px 4px 0 0", minHeight: 4 },
  barLabel: { fontSize: 8, color: "#d4a0b8", letterSpacing: 1 },
  tagFreqRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 10 },
  freqBar: { flex: 1, height: 5, background: "#fce7f3", borderRadius: 2, overflow: "hidden" },
  freqFill: { height: "100%", borderRadius: 2 },
  freqCount: { fontSize: 11, color: "#d4a0b8", minWidth: 20, textAlign: "right" },
  donutWrapper: { display: "flex", justifyContent: "center", margin: "10px 0" },
  donutLegend: { display: "flex", justifyContent: "center", gap: 20 },
  legendItem: { display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#9d6880" },
  legendDot: { width: 8, height: 8, borderRadius: "50%", display: "inline-block" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 12 },
  th: { textAlign: "left", padding: "8px 12px", fontSize: 9, letterSpacing: 2, color: "#d4a0b8", borderBottom: "1px solid #fce7f3" },
  tr: { borderBottom: "1px solid #fdf4f7" },
  td: { padding: "10px 12px", color: "#9d6880" },
  tableThumb: { width: 48, height: 32, objectFit: "cover", borderRadius: 5, border: "1px solid #fce7f3", cursor: "zoom-in" },
  strategyGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  strategyCard: { background: "#fff", border: "1px solid #fce7f3", borderRadius: 12, padding: "20px 22px", boxShadow: "0 2px 10px #f0abcb14" },
  insightList: { display: "flex", flexDirection: "column", gap: 12 },
  insight: { borderLeft: "3px solid #f472b6", paddingLeft: 14, fontSize: 13, color: "#9d6880", lineHeight: 1.6 },
  checkRow: { display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #fce7f3" },
  checkBox: { color: "#f9a8d4", fontSize: 14 },
  checkText: { fontSize: 12, color: "#9d6880" },
  overlay: { position: "fixed", inset: 0, background: "#9d688066", backdropFilter: "blur(6px)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 },
  modal: { background: "#fff", border: "1px solid #fce7f3", borderRadius: 16, padding: 28, width: "100%", maxWidth: 640, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 8px 40px #f0abcb44" },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 13, letterSpacing: 3, color: "#db2777" },
  closeBtn: { background: "none", border: "none", color: "#d4a0b8", cursor: "pointer", fontSize: 16 },
  formGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 },
  formField: { display: "flex", flexDirection: "column", gap: 6 },
  formFull: { marginBottom: 12 },
  label: { fontSize: 9, letterSpacing: 2, color: "#d4a0b8" },
  input: { background: "#fdf4f7", border: "1px solid #f9c8dc", borderRadius: 8, padding: "8px 12px", color: "#831843", fontFamily: "inherit", fontSize: 13, outline: "none" },
  textarea: { background: "#fdf4f7", border: "1px solid #f9c8dc", borderRadius: 8, padding: "8px 12px", color: "#831843", fontFamily: "inherit", fontSize: 13, outline: "none", width: "100%", resize: "vertical", boxSizing: "border-box" },
  dropZone: { border: "2px dashed #f9c8dc", borderRadius: 10, padding: "28px 20px", textAlign: "center", cursor: "pointer", transition: "all 0.2s", background: "#fdf4f7" },
  dropZoneActive: { borderColor: "#db2777", background: "#fce7f3" },
  dropIcon: { fontSize: 28, marginBottom: 8 },
  dropText: { fontSize: 12, color: "#c084a8", marginBottom: 4 },
  dropSub: { fontSize: 10, color: "#f9a8d4", letterSpacing: 1 },
  screenshotPreviewWrap: { position: "relative", display: "inline-block", width: "100%" },
  screenshotPreview: { width: "100%", borderRadius: 8, border: "1px solid #fce7f3", display: "block" },
  removeScreenshotBtn: { marginTop: 8, background: "none", border: "1px solid #fda4af", color: "#e11d48", padding: "4px 12px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", fontSize: 10, letterSpacing: 1 },
  tagInputRow: { display: "flex", gap: 8, marginBottom: 8 },
  tagAddBtn: { background: "#fce7f3", border: "1px solid #f9a8d4", color: "#db2777", padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", fontSize: 11, letterSpacing: 1 },
  submitBtn: { width: "100%", background: "linear-gradient(135deg, #f472b6, #c084fc)", color: "#fff", border: "none", padding: "12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 12, letterSpacing: 2, marginTop: 8, boxShadow: "0 4px 14px #f472b644" },
  lightboxOverlay: { position: "fixed", inset: 0, background: "#83184388", backdropFilter: "blur(8px)", zIndex: 300, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 20 },
  lightboxClose: { color: "#fce7f3", fontSize: 11, letterSpacing: 2, marginBottom: 16, cursor: "pointer" },
  lightboxImg: { maxWidth: "90vw", maxHeight: "80vh", borderRadius: 10, border: "1px solid #fce7f3", cursor: "default", boxShadow: "0 0 60px #83184344" },
};