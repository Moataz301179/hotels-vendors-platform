import { hashProjectionPayload, type ConsoleProjectionRecord } from "./console_projection.ts";
import { formatConsoleAmount } from "./console_money.ts";

export const STATUS_MAP: Record<string, string> = {
  FEASIBLE_CERTIFIED: "Certified, feasible",
  GAP_EXCEEDS_TOLERANCE: "Gap exceeds tolerance",
  EXPLORATORY_NON_CERTIFIED: "Exploratory, not certified",
};

const GAP = new Intl.NumberFormat("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const SLACK = new Intl.NumberFormat("en-US");

export function fmtStatus(v: string | null | undefined): string {
  if (!v) return "—";
  return STATUS_MAP[v] ?? v;
}

export function fmtGap(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const n = typeof v === "number" ? v : Number(v);
  if (Number.isFinite(n)) return GAP.format(n * 100) + "%";
  return String(v);
}

export function fmtFamilyName(name: string): string {
  return name.replace(/_/g, " ");
}

export function fmtEngineUnits(v: number | string | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const n = typeof v === "number" ? v : Number(v);
  if (Number.isFinite(n)) return `${SLACK.format(n)} engine units`;
  return `${String(v)} engine units`;
}

export { formatConsoleAmount };

export const CONSOLE_CSS = `
:root{--hv-ground:#EFEAE1;--hv-surface:#F6F2EA;--hv-surface-2:#EFEAE1;--hv-dark:#151215;--hv-ink:#262027;--hv-muted:#6B5D6B;--hv-line:#C4C4C4;--hv-accent:#A67C1E;--hv-mauve:#C8BECA;--hv-mauve-2:#D9CFDB;}
.solver-console{min-height:100vh;background:var(--hv-ground);color:var(--hv-ink);padding:48px 20px 72px;font-family:"Iowan Old Style","Palatino Linotype","Book Antiqua",Georgia,serif;overflow-x:hidden;}
.sc-shell{max-width:1180px;margin:0 auto;min-width:0;}
.sc-head{max-width:760px;padding:8px 0 40px;border-bottom:1px solid var(--hv-line);}
.sc-eyebrow,.sc-kicker,.sc-section-k,.sc-meta-k,.sc-label span,.sc-status,.sc-label-small,.sc-capture-k{font-family:"Helvetica Neue",Arial,sans-serif;font-size:13px;line-height:1.2;letter-spacing:.02em;text-transform:none;color:var(--hv-muted);}
.sc-title{margin:18px 0 0;font-size:clamp(36px,5.2vw,56px);line-height:.98;letter-spacing:-.03em;font-weight:500;max-width:13ch;}
.sc-lede{margin:24px 0 0;max-width:42rem;font-size:18px;line-height:1.7;color:var(--hv-ink);}
.sc-form{display:flex;gap:16px;align-items:end;margin-top:32px;flex-wrap:wrap;}
.sc-label{display:flex;flex-direction:column;gap:10px;flex:1;min-width:260px;}
.sc-input{background:var(--hv-surface);border:1px solid var(--hv-line);color:var(--hv-ink);padding:14px 16px;font:15px/1.4 "Helvetica Neue",Arial,sans-serif;outline:none;min-width:0;max-width:100%;}.sc-readonly{border:0;background:transparent;padding:0;color:var(--hv-ink);font:15px/1.4 "Helvetica Neue",Arial,sans-serif;word-break:break-all;}
.sc-input:focus{border-color:var(--hv-accent);}
.sc-readonly{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.sc-run{background:var(--hv-dark);color:var(--hv-surface);border:1px solid var(--hv-dark);padding:14px 20px;font:13px/1.2 "Helvetica Neue",Arial,sans-serif;letter-spacing:.01em;text-transform:none;cursor:pointer;}
.sc-run:disabled{opacity:.45;cursor:default;}
.sc-capture-note{margin:0;max-width:28rem;font:13px/1.6 "Helvetica Neue",Arial,sans-serif;color:var(--hv-muted);}
.sc-capture{margin-top:24px;padding:16px 0;border-bottom:1px solid var(--hv-line);max-width:760px;}
.sc-capture-text{margin:8px 0 0;font:14px/1.7 "Helvetica Neue",Arial,sans-serif;color:var(--hv-ink);}
.sc-status{margin-top:18px;color:var(--hv-accent);}
.sc-status-error{color:var(--hv-ink);}.sc-status-blocked{color:var(--hv-muted);}.sc-status-loading{color:var(--hv-muted);}
.sc-state{margin-top:28px;padding:28px 0;border-bottom:1px solid var(--hv-line);}
.sc-state-title{margin:0;font-size:28px;line-height:1.2;}.sc-state-detail{margin:10px 0 0;color:var(--hv-muted);font:14px/1.6 "Helvetica Neue",Arial,sans-serif;}
.sc-state-error .sc-state-title{color:var(--hv-ink);}
.sc-hero{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:40px;padding:52px 0 44px;border-bottom:1px solid var(--hv-line);}
.sc-hero-main,.sc-hero-side,.sc-support-col{min-width:0;}
.sc-number{margin:14px 0 0;font-size:clamp(56px,10vw,132px);line-height:.88;letter-spacing:-.055em;font-weight:500;overflow-wrap:anywhere;}
.sc-egp{font-size:.28em;letter-spacing:.04em;vertical-align:.45em;margin-right:.18em;color:var(--hv-muted);}
.sc-hero-meta{display:flex;gap:28px 40px;flex-wrap:wrap;margin-top:30px;}
.sc-hero-meta>div{display:flex;flex-direction:column;gap:8px;min-width:120px;}
.sc-meta-v{font:18px/1.3 "Helvetica Neue",Arial,sans-serif;color:var(--hv-ink);overflow-wrap:anywhere;}
.sc-hash{margin:30px 0 0;font:13px/1.6 "Helvetica Neue",Arial,sans-serif;color:var(--hv-muted);overflow-wrap:anywhere;}
.sc-hash code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--hv-ink);background:transparent;overflow-wrap:anywhere;word-break:break-word;}
.sc-hash-code{display:inline-block;max-width:100%;white-space:normal;overflow-wrap:anywhere;vertical-align:bottom;}
.sc-hero-side{padding-top:18px;border-top:1px solid var(--hv-mauve);}
.sc-side-line{display:flex;justify-content:space-between;gap:20px;padding:14px 0;border-bottom:1px solid var(--hv-line);margin:0;font:13px/1.4 "Helvetica Neue",Arial,sans-serif;color:var(--hv-muted);}
.sc-side-line strong{color:var(--hv-ink);font-weight:500;text-align:right;overflow-wrap:anywhere;}
.sc-support{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:56px;padding-top:40px;}
.sc-section-k{margin:0 0 16px;}.sc-gap-top{margin-top:36px;}
.sc-lines{display:flex;flex-direction:column;}
.sc-line{display:flex;justify-content:space-between;gap:24px;padding:12px 0;border-bottom:1px solid rgba(196,196,196,.55);margin:0;font:14px/1.5 "Helvetica Neue",Arial,sans-serif;}
.sc-line span{min-width:0;overflow-wrap:anywhere;}
.sc-line span:last-child{text-align:right;color:var(--hv-muted);}
.sc-line-accent span:last-child{color:var(--hv-accent);}
.sc-line-muted span:last-child{color:var(--hv-muted);}
.sc-lines-small .sc-line{font-size:13px;padding:10px 0;}
.sc-quiet{margin:0;color:var(--hv-muted);font:14px/1.7 "Helvetica Neue",Arial,sans-serif;}
.sc-prose{margin:16px 0 0;font:14px/1.7 Georgia,serif;color:var(--hv-ink);max-width:38rem;overflow-wrap:anywhere;}
@media (max-width:900px){.sc-hero,.sc-support{grid-template-columns:1fr;gap:28px;}.sc-hero-side{padding-top:0;}}
@media (max-width:640px){.solver-console{padding:32px 16px 56px;}.sc-title{max-width:12ch;}.sc-number{font-size:clamp(52px,16vw,84px);}.sc-form{flex-direction:column;align-items:stretch;}.sc-run{width:100%;}.sc-hero-meta{gap:20px;}.sc-hero-meta>div{min-width:0;flex:1 1 100%;}.sc-side-line,.sc-line{flex-direction:column;align-items:flex-start;gap:6px;}.sc-side-line strong,.sc-line span:last-child{text-align:left;}}
`;

function esc(s: unknown): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function noteDetails(n: Record<string, unknown>): string {
  const entries = Object.entries(n).filter(([k]) => k !== "code");
  if (entries.length === 0) return "—";
  return entries.map(([k, v]) => `${esc(k)}: ${esc(String(v))}`).join(" · ");
}

function toBase64Utf8(s: string): string {
  if (typeof Buffer !== "undefined") return Buffer.from(s, "utf8").toString("base64");
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64Utf8(b64: string): string {
  if (typeof Buffer !== "undefined") return Buffer.from(b64, "base64").toString("utf8");
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function renderConsoleHtml(record: ConsoleProjectionRecord, projectionSha256: string): string {
  const p = record.payload;
  const status = fmtStatus(p.status);
  const gap = fmtGap(p.certificate.gap);
  const bound = formatConsoleAmount(p.certificate.bound_p, "piastres");
  const obj = formatConsoleAmount(p.objective_p, "piastres");
  const best = p.candidateGap.bestAlternative;
  const notes = p.refusals.notes;
  const payloadJson = JSON.stringify(p);
  const payloadB64 = toBase64Utf8(payloadJson);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Solver console export</title>
<style>${CONSOLE_CSS}</style>
</head>
<body>
<main class="solver-console" data-state="recorded" data-projection-sha256="${esc(projectionSha256)}">
  <section class="sc-shell">
    <header class="sc-head">
      <p class="sc-eyebrow">Solver console</p>
      <h1 class="sc-title">The certified plan, before any action is taken.</h1>
      <p class="sc-lede">This screen records a buyer-safe projection of the solver result. It shows the certified number and the evidence behind it. It does not show supplier identities or private commercial data.</p>
      <div class="sc-capture" role="status">
        <p class="sc-capture-k">Recorded capture</p>
        <p class="sc-capture-text">This is a recorded capture of a completed run for input snapshot <code>${esc(record.solverRunId)}</code>. This page cannot run anything.</p>
      </div>
      <div class="sc-form">
        <label class="sc-label">
          <span>Approved input snapshot ID</span>
          <div class="sc-readonly" title="${esc(record.solverRunId)}">${esc(record.solverRunId)}</div>
        </label>
        <p class="sc-capture-note">Use this ID to look the run up in the audit log.</p>
      </div>
      <p class="sc-status sc-status-recorded">Recorded, requires review</p>
    </header>

    <article class="sc-hero">
      <div class="sc-hero-main">
        <p class="sc-kicker">Certified objective</p>
        <p class="sc-number">${esc(obj)}</p>
        <div class="sc-hero-meta">
          <div><span class="sc-meta-k">Certificate verdict</span><span class="sc-meta-v">${esc(p.certificate.verdict ?? "—")}</span></div>
          <div><span class="sc-meta-k">Gap</span><span class="sc-meta-v">${esc(gap)}</span></div>
          <div><span class="sc-meta-k">Bound</span><span class="sc-meta-v">${esc(bound)}</span></div>
        </div>
        <p class="sc-hash"><span>Artifact hash</span> <code class="sc-hash-code" title="${esc(p.artifactHash)}">${esc(p.artifactHashShort)}</code></p>
        <p class="sc-hash"><span>Projection sha256</span> <code class="sc-hash-code" title="${esc(projectionSha256)}">${esc(projectionSha256)}</code></p>
      </div>
      <aside class="sc-hero-side">
        <p class="sc-side-line"><span>Status</span><strong>${esc(status)}</strong></p>
        <p class="sc-side-line"><span>Violations</span><strong>${esc(p.certificate.violation_count ?? "—")}</strong></p>
        <p class="sc-side-line"><span>Objective match</span><strong>${esc(p.certificate.objective_match === null ? "—" : p.certificate.objective_match ? "true" : "false")}</strong></p>
      </aside>
    </article>

    <section class="sc-support">
      <div class="sc-support-col">
        <p class="sc-section-k">Best alternative strategy the engine ran</p>
        ${best ? `<div class="sc-lines">
          <p class="sc-line"><span>${esc(best.candidate)}</span><span>${esc(formatConsoleAmount(best.objective_p, "piastres"))}</span></p>
          <p class="sc-line sc-line-accent"><span>Delta from chosen plan</span><span>${esc(formatConsoleAmount(p.candidateGap.deltaP, "piastres"))}</span></p>
        </div>` : `<p class="sc-quiet">No alternative strategy was recorded in this run.</p>`}

        <p class="sc-section-k sc-gap-top">What squeezed the plan</p>
        <div class="sc-lines">
          ${p.tightFamilies.slice(0, 4).map((f) => `<p class="sc-line"><span>${esc(fmtFamilyName(f.name))}</span><span>min slack ${esc(fmtEngineUnits(f.min_slack))}</span></p>`).join("")}
          ${p.headroomFamilies.slice(0, 2).map((f) => `<p class="sc-line sc-line-muted"><span>${esc(fmtFamilyName(f.name))}</span><span>min slack ${esc(fmtEngineUnits(f.min_slack))}</span></p>`).join("")}
          ${p.families.length === 0 ? `<p class="sc-quiet">No binding-family data was recorded.</p>` : ""}
        </div>
      </div>

      <div class="sc-support-col">
        <p class="sc-section-k">Engine's own report</p>
        <p class="sc-quiet sc-label-small">Engine code</p>
        ${notes.length > 0 ? `<div class="sc-lines">
          ${notes.map((n) => `<p class="sc-line"><span>${esc(String(n.code ?? "note"))}</span><span>${noteDetails(n)}</span></p>`).join("")}
        </div>` : `<p class="sc-quiet">No refusal notes were reported by the engine.</p>`}
        ${p.refusals.explanation ? `<p class="sc-prose">${esc(p.refusals.explanation)}</p>` : ""}

        <p class="sc-section-k sc-gap-top">Runtime pin</p>
        <div class="sc-lines sc-lines-small">
          <p class="sc-line"><span>python</span><span>${esc(p.runtimePin.python ?? "—")}</span></p>
          <p class="sc-line"><span>highspy</span><span>${esc(p.runtimePin.highspy ?? "—")}</span></p>
          <p class="sc-line"><span>threads / seed</span><span>${esc(p.runtimePin.threads ?? "—")} / ${esc(p.runtimePin.random_seed ?? "—")}</span></p>
          <p class="sc-line"><span>exact gap</span><span>${esc(String(p.runtimePin.exact_subproblem_gap ?? "—"))}</span></p>
          <p class="sc-line"><span>fixture</span><span>${esc(p.fixture.hotels ?? "—")}h · ${esc(p.fixture.skus ?? "—")}s · ${esc(p.fixture.periods ?? "—")}p · seed ${esc(p.fixture.seed ?? "—")}</span></p>
        </div>
      </div>
    </section>
  </section>
</main>
<script id="projection-payload" type="application/json" data-sha256="${esc(projectionSha256)}">${payloadB64}</script>
</body>
</html>`;
}

export function extractProjectionPayloadFromHtml(html: string): { payload: unknown; sha256: string | null } {
  const m = html.match(/<script id="projection-payload"[^>]*data-sha256="([a-f0-9]{64})"[^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return { payload: null, sha256: null };
  const sha256 = m[1].toLowerCase();
  const b64 = m[2].trim();
  const json = fromBase64Utf8(b64);
  return { payload: JSON.parse(json), sha256 };
}
