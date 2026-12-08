"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { state } from "@/lib/state";

const SAMPLE = `name,email,phone,city,tax_id
Asha Rao,asha@mail.com,9876500001,Hyderabad,T100
Asha Roa,asha@mail.com,,Hyderabad,T100
A. Rao,,9876500001,Hyderabad,
Asha Rao,asha.r@corp.com,9000000009,Hyderabad,T555
Nile Traders,sales@nile.in,4023000000,Pune,S20
Nile Trader,sales@nile.in,4023000000,Pune,
Ravi Kumar,ravi@mail.com,9123400000,Delhi,T300`;
const COLS = ["name", "email", "phone", "city", "tax_id"];
type Result = { cluster: number[]; compared: number; metrics: { precision: number; recall: number };
  pairs: { a: number; b: number; score: number; why: number[]; blocked: boolean }[] };

// Small CSV reader that understands quoted commas.
function parse(text: string) {
  const [head, ...lines] = text.trim().split(/\r?\n/).map((l) =>
    l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((c) => c.trim().replace(/^"|"$/g, "").replace(/""/g, '"')));
  const names = head.map((h) => h.toLowerCase());
  return lines.map((l) => Object.fromEntries(COLS.map((c) => [c, l[names.indexOf(c)] ?? ""])));
}

export default function Studio() {
  const [csv, setCsv] = useState(SAMPLE);
  const [threshold, setThreshold] = useState(0.8);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<number[][]>([]);
  const [status, setStatus] = useState("");

  async function run() {
    setStatus("Matching records…");
    try {
      const parsed = parse(csv);
      const res = await fetch("/api/resolve", { method: "POST", body: JSON.stringify({ rows: parsed, threshold }) });
      const data = await res.json();
      if (!res.ok) return setStatus(data.error);
      setRows(parsed); setResult(data); setHistory([]); setStatus("");
      state.burst = 0; // ripple the mercury
    } catch { setStatus("Could not reach the matcher. Check that the server is running and try again."); }
  }
  const split = (i: number) => {
    if (!result) return;
    setHistory([...history, result.cluster]);
    setResult({ ...result, cluster: result.cluster.map((c, j) => (j === i ? rows.length + i : c)) });
  };
  const undo = () => { if (result) setResult({ ...result, cluster: history.at(-1)! }); setHistory(history.slice(0, -1)); };
  const download = () => {
    const quote = (v: unknown) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const out = [["cluster_id", ...COLS], ...rows.map((r, i) => [result!.cluster[i], ...COLS.map((c) => r[c])])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([out.map((l) => l.map(quote).join(",")).join("\n")], { type: "text/csv" }));
    a.download = "mergesafe.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  const groups = result ? [...new Set(result.cluster)].map((c) => rows.map((_, i) => i).filter((i) => result.cluster[i] === c)) : [];
  const button = "rounded-full border border-white/30 px-5 py-2 hover:border-[#c8ff2e]";

  return (
    <section id="studio" data-side="1" className="relative min-h-svh bg-black/70 p-6 backdrop-blur-md md:p-16">
      <h2 className="line text-4xl md:text-6xl">Try it on your records.</h2>
      <p className="my-4 max-w-xl text-neutral-300">Paste or upload a CSV with these columns: {COLS.join(", ")}. Up to 500 rows. Nothing is stored.</p>
      <textarea aria-label="CSV records" data-lenis-prevent value={csv} onChange={(e) => setCsv(e.target.value)}
        className="h-48 w-full rounded-xl border border-white/20 bg-black p-4 font-mono text-sm" />
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <input type="file" accept=".csv" aria-label="Upload CSV" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCsv(await f.text()); }} />
        <label className="flex items-center gap-3">Match threshold {threshold.toFixed(2)}
          <input type="range" min={0.5} max={0.99} step={0.01} value={threshold} onChange={(e) => setThreshold(+e.target.value)} className="accent-[#c8ff2e]" />
        </label>
        <button onClick={run} className="rounded-full bg-[#c8ff2e] px-6 py-2 font-semibold text-black">Find duplicates</button>
      </div>
      <p role="status" className="mt-3 text-[#c8ff2e]">{status}</p>
      {result && (<>
        <p className="mb-4">{rows.length} records became {groups.length} entities after {result.compared} comparisons.
          On synthetic test pairs at this threshold: precision {(result.metrics.precision * 100).toFixed(1)}%, recall {(result.metrics.recall * 100).toFixed(1)}%.</p>
        <div className="mb-6 flex gap-3">
          <button className={button} onClick={undo} disabled={!history.length}>Undo split</button>
          <button className={button} onClick={download}>Download CSV</button>
        </div>
        <div className="grid gap-4 md:grid-cols-3" style={{ perspective: 900 }}>
          {groups.map((g, n) => (
            <motion.div layout key={g[0]} initial={{ opacity: 0, rotateX: -50 }} animate={{ opacity: 1, rotateX: 0 }}
              transition={{ delay: n * 0.07, type: "spring" }} whileHover={{ rotateY: 6, scale: 1.02 }}
              className="rounded-3xl border border-white/20 bg-gradient-to-br from-white/15 to-black p-5">
              {g.map((i) => (
                <div key={i} className="mb-3">
                  <b>{rows[i].name}</b>
                  <div className="text-sm text-neutral-400">{COLS.slice(1).map((c) => rows[i][c]).filter(Boolean).join(", ")}</div>
                  {g.length > 1 && <button onClick={() => split(i)} className="text-sm text-[#c8ff2e] underline">Split out</button>}
                </div>
              ))}
            </motion.div>
          ))}
        </div>
        <h3 className="mb-3 mt-10 text-2xl font-bold">Why each pair scored as it did</h3>
        {result.pairs.slice(0, 8).map((p) => (
          <details key={`${p.a}-${p.b}`} className="border-b border-white/10 py-3">
            <summary>{rows[p.a].name} and {rows[p.b].name}: {(p.score * 100).toFixed(0)}%{p.blocked && " (blocked: conflicting tax IDs)"}</summary>
            {COLS.map((c, i) => (
              <div key={c} className="mt-1 flex items-center gap-3 text-sm"><span className="w-16">{c}</span>
                <motion.span className="h-2 rounded" initial={{ width: 0 }} animate={{ width: Math.min(Math.abs(p.why[i]) * 30, 220) }}
                  style={{ background: p.why[i] < 0 ? "#ff6b5e" : "#c8ff2e" }} />{p.why[i].toFixed(1)}</div>
            ))}
          </details>
        ))}
      </>)}
    </section>
  );
}
