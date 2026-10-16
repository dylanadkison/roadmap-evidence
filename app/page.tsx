"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Clipboard, FileSpreadsheet, LoaderCircle, Sparkles, Upload, X } from "lucide-react";
import { parseFeedbackCsv } from "@/lib/csv";
import type { AnalysisResult, ClusterEvidence, FeedbackRecord } from "@/lib/types";

const money = (value?: number) => value === undefined ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: value >= 100000 ? "compact" : "standard", maximumFractionDigits: 0 }).format(value);

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [records, setRecords] = useState<FeedbackRecord[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [selected, setSelected] = useState<ClusterEvidence | null>(null);

  async function readFile(file: File) {
    setError(""); setResult(null);
    if (!file.name.toLowerCase().endsWith(".csv")) return setError("Please choose a .csv file.");
    try { setRecords(parseFeedbackCsv(await file.text())); setFileName(file.name); } catch (e) { setRecords([]); setError(e instanceof Error ? e.message : "We couldn't read this CSV."); }
  }

  async function loadSample() {
    setError("");
    try { const response = await fetch("/sample-data/sample-feedback.csv"); const parsed = parseFeedbackCsv(await response.text()); setRecords(parsed); setFileName("sample-feedback.csv"); setResult(null); } catch { setError("The sample file could not be loaded."); }
  }

  async function analyze() {
    if (!records.length) return setError("Upload a CSV before starting analysis.");
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ records }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");
      setResult(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Analysis failed. Please try again."); } finally { setLoading(false); }
  }

  if (loading) return <Loading />;
  if (result) return <Dashboard result={result} selected={selected} onReset={() => { setResult(null); setRecords([]); setFileName(""); setSelected(null); }} onSelect={setSelected} />;

  return <main className="shell">
    <Header />
    <section className="hero">
      <div className="eyebrow reveal"><span>01</span> Evidence, before opinions</div>
      <h1 className="reveal delay-1">Turn customer feedback<br />into <em>roadmap evidence.</em></h1>
      <p className="lede reveal delay-2">Upload customer feedback and uncover recurring problems, affected accounts, and the customer value behind them.</p>
    </section>
    <section className="upload-card reveal delay-3">
      <div className="upload-topline"><span>NEW ANALYSIS</span><span>CSV / MAX 100 ROWS RECOMMENDED</span></div>
      <div className={`dropzone ${fileName ? "has-file" : ""}`} onClick={() => inputRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) readFile(file); }}>
        <input ref={inputRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
        {fileName ? <><div className="file-icon"><FileSpreadsheet size={24} /></div><div><strong>{fileName}</strong><p>{records.length} valid feedback {records.length === 1 ? "record" : "records"} found</p></div><Check className="file-check" size={20} /></> : <><div className="upload-icon"><Upload size={22} /></div><div><strong>Drop your feedback CSV here</strong><p>or click to browse from your computer</p></div></>}
      </div>
      <div className="fields"><span>SUPPORTED FIELDS</span><code>feedback_id · date · account · arr · source · feedback</code></div>
      {error && <div className="error"><X size={15} />{error}</div>}
      <div className="actions"><button className="sample" onClick={loadSample}>Use sample data <ArrowUpRight size={15} /></button><button className="primary" onClick={analyze} disabled={!records.length}>Analyze Feedback <Sparkles size={16} /></button></div>
    </section>
    <p className="privacy">V0 processes uploaded feedback for this analysis and does not persist datasets to a database.</p>
  </main>;
}

function Header() { return <header><div className="brand"><span className="brandmark">RE</span><span>Roadmap Evidence</span></div><span className="v0">PRIVATE BETA · V0</span></header>; }
function Loading() { return <main className="loading"><div className="scan"><div className="scanline" /><FileSpreadsheet size={42} /></div><p className="eyebrow">ANALYSIS IN PROGRESS</p><h2>Analyzing customer feedback<span>...</span></h2><p>Finding recurring problems and connecting them to customer evidence.</p><div className="loading-steps"><span className="done">CSV parsed</span><span className="active"><LoaderCircle size={14} /> Clustering problems</span><span>Calculating evidence</span></div></main>; }

function Dashboard({ result, selected, onReset, onSelect }: { result: AnalysisResult; selected: ClusterEvidence | null; onReset: () => void; onSelect: (c: ClusterEvidence | null) => void }) {
  return <main className="dashboard shell"><Header /><div className="dash-heading"><div><button className="back" onClick={onReset}><ArrowLeft size={14} /> New analysis</button><p className="eyebrow"><span>02</span> ANALYSIS COMPLETE</p><h1>Customer Problems</h1><p>Ranked by frequency across your uploaded customer feedback.</p></div><div className="mode">{result.mode === "mock" ? "DEMO MODE" : "AI ANALYSIS"}<span /></div></div>
    <section className="stats"><Stat label="FEEDBACK ANALYZED" value={result.totalFeedback} /><Stat label="PROBLEMS IDENTIFIED" value={result.clusters.length} /><Stat label="ACCOUNTS REPRESENTED" value={result.uniqueAccounts} /><Stat label="TOTAL ARR REPRESENTED" value={money(result.totalArr)} /></section>
    <div className="list-label"><span>PRIORITIZED PROBLEMS</span><span>{result.clusters.length} CLUSTERS</span></div>
    <section className="cluster-list">{result.clusters.map((cluster, index) => <article className="cluster" key={cluster.name}><div className="rank">{String(index + 1).padStart(2, "0")}</div><div className="cluster-main"><h2>{cluster.name}</h2><p>{cluster.problem_summary}</p><div className="sources">{Object.entries(cluster.sources).sort((a,b) => b[1]-a[1]).slice(0,3).map(([name,count]) => <span key={name}>{name} <b>{count}</b></span>)}</div></div><div className="metrics"><Metric value={cluster.mentions} label="MENTIONS" /><Metric value={cluster.uniqueAccounts} label="ACCOUNTS" /><Metric value={money(cluster.associatedArr)} label="ASSOC. ARR" /><Metric value={cluster.recentMentions} label="RECENT" /></div><button className="view" onClick={() => onSelect(cluster)}>View evidence <ArrowUpRight size={15} /></button></article>)}</section>
    {result.unclassified_feedback_ids.length > 0 && <p className="unclassified">{result.unclassified_feedback_ids.length} feedback {result.unclassified_feedback_ids.length === 1 ? "item was" : "items were"} left unclassified due to low confidence.</p>}
    <Footer />
    <Detail cluster={null} />
    <DetailHost />
  </main>;

  function DetailHost() { const [copied, setCopied] = useState(false); if (!selected) return null; const close = () => { onSelect(null as unknown as ClusterEvidence); setCopied(false); }; return <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}><aside className="drawer"><button className="drawer-close" onClick={close}><X size={19} /></button><p className="eyebrow">PROBLEM EVIDENCE</p><h2>{selected.name}</h2><p className="summary">{selected.problem_summary}</p><div className="drawer-metrics"><Metric value={selected.mentions} label="MENTIONS" /><Metric value={selected.uniqueAccounts} label="ACCOUNTS" /><Metric value={money(selected.associatedArr)} label="ASSOC. ARR" /><Metric value={selected.recentMentions} label="RECENT" /></div><h3>Source breakdown</h3><div className="breakdown">{Object.entries(selected.sources).map(([source,count]) => <div key={source}><span>{source}</span><i style={{width:`${count/selected.mentions*100}%`}} /><b>{count}</b></div>)}</div><h3>Common themes</h3><div className="theme-list">{selected.themes.map((theme) => <span key={theme}>{theme}</span>)}</div><h3>Customer evidence <small>ACTUAL QUOTES</small></h3><div className="quotes">{selected.records.map((r) => <blockquote key={r.feedback_id}><p>“{r.feedback}”</p><footer><strong>{r.account || "Unknown account"}</strong><span>{[r.source, r.date, money(r.arr)].filter((x) => x && x !== "—").join(" · ")}</span></footer></blockquote>)}</div><div className="jira"><span>JIRA-READY PROBLEM STATEMENT</span><p>{selected.jira_problem_statement}</p><div><button onClick={async () => { await navigator.clipboard.writeText(selected.jira_problem_statement); setCopied(true); }}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? "Copied" : "Copy Problem Statement"}</button><button disabled>Create Jira Ticket</button></div><small>Jira integration coming later</small></div></aside></div>; }
}

function Detail({ cluster }: { cluster: ClusterEvidence | null }) { return cluster ? null : null; }
function Stat({ label, value }: { label: string; value: string | number }) { return <div><span>{label}</span><strong>{value}</strong></div>; }
function Metric({ label, value }: { label: string; value: string | number }) { return <div className="metric"><strong>{value}</strong><span>{label}</span></div>; }
function Footer() { return <footer className="footer"><span>Roadmap Evidence</span><span>DECISIONS, BACKED BY CUSTOMERS.</span></footer>; }
