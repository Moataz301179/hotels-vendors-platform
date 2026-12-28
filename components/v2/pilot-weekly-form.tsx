"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PilotWeeklyInput } from "@/lib/pilot/weekly";

type Existing = { week: number; data: PilotWeeklyInput };
type Suggested = { matchRate48h?: number | null; calculatedOpportunities?: number; alerts?: number };

const percent = (value: number | undefined) => (value === undefined || value === null ? "" : String(Number((value * 100).toFixed(2))));
const text = (value: number | undefined) => (value === undefined || value === null ? "" : String(value));

function stateFromWeek(week: number, existing: Existing[], suggested?: Suggested) {
  const row = existing.find((entry) => entry.week === week)?.data;
  return {
    capture: percent(row?.invoiceCaptureRate),
    match: row ? percent(row.invoiceMatchRate48h) : suggested?.matchRate48h != null ? percent(suggested.matchRate48h) : "",
    truePositive: percent(row?.exceptionTruePositiveRate),
    alerts: row ? text(row.exceptionAlertsPerWeek) : suggested?.alerts !== undefined ? String(suggested.alerts) : "",
    openDays: text(row?.queueOpenDays),
    repeats: text(row?.repeatOrders),
    opportunities: row ? text(row.calculatedOpportunities) : suggested?.calculatedOpportunities !== undefined ? String(suggested.calculatedOpportunities) : "",
    changed: text(row?.ordersChangedByRecord),
    disputes: text(row?.unadjudicatedDisputesOver48h),
    whatsappWeeks: text(row?.whatsappOnlyWeeks),
    personDays: text(row?.hvPersonDaysToFirstReconciliation),
    asksReturned: row?.asksReturned === true,
    varianceFound: row?.priceVarianceAtLeast3Pct === true,
    firstPo: row?.firstPoPlaced === true,
    neutrality: row?.neutralityDemandPersists === true,
  };
}

const CRITERIA_LABELS = ["invoiceCapture", "reconciliationIntegrity", "exceptionQuality", "habit", "repeatBehaviour", "value"] as const;

/**
 * Weekly scorecard input for one property. The automated inputs are prefilled
 * from the close pack where the pack can measure them; counts that only the
 * field operator knows (total category invoices, asks) are typed. The saved
 * week feeds lib/pilot/scorecard.ts.
 */
export function PilotWeeklyForm({ propertyId, existing, suggested }: { propertyId: string; existing: Existing[]; suggested?: Suggested }) {
  const router = useRouter();
  const initialWeek = existing.length > 0 ? existing[existing.length - 1].week : 1;
  const [week, setWeek] = useState(initialWeek);
  const [fields, setFields] = useState(() => stateFromWeek(initialWeek, existing, suggested));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const set = <K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) => {
    setFields((current) => ({ ...current, [key]: value }));
    setSaved(null);
  };

  function chooseWeek(next: number) {
    setWeek(next);
    setFields(stateFromWeek(next, existing, suggested));
    setSaved(null);
    setError(null);
  }

  const numberOrUndefined = (value: string, label: string, max?: number): number | undefined => {
    if (value.trim() === "") return undefined;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0 || (max !== undefined && parsed > max)) {
      throw new Error(`${label} must be a number between 0 and ${max ?? "above zero"}.`);
    }
    return parsed;
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(null);
    let payload: PilotWeeklyInput;
    try {
      const share = (value: string, label: string) => {
        const raw = numberOrUndefined(value, label, 100);
        return raw === undefined ? undefined : raw / 100;
      };
      payload = {
        week,
        invoiceCaptureRate: share(fields.capture, "Invoice capture"),
        invoiceMatchRate48h: share(fields.match, "Match within 48h"),
        exceptionTruePositiveRate: share(fields.truePositive, "Exception true-positive rate"),
        exceptionAlertsPerWeek: numberOrUndefined(fields.alerts, "Alerts per week"),
        queueOpenDays: numberOrUndefined(fields.openDays, "Queue open days", 7),
        repeatOrders: numberOrUndefined(fields.repeats, "Repeat orders"),
        calculatedOpportunities: numberOrUndefined(fields.opportunities, "Calculated opportunities"),
        ordersChangedByRecord: numberOrUndefined(fields.changed, "Orders changed by the record"),
        unadjudicatedDisputesOver48h: numberOrUndefined(fields.disputes, "Unadjudicated disputes"),
        whatsappOnlyWeeks: numberOrUndefined(fields.whatsappWeeks, "WhatsApp-only weeks", 52),
        hvPersonDaysToFirstReconciliation: numberOrUndefined(fields.personDays, "HV person-days"),
        asksReturned: fields.asksReturned,
        priceVarianceAtLeast3Pct: fields.varianceFound,
        firstPoPlaced: fields.firstPo,
        neutralityDemandPersists: fields.neutrality,
      };
    } catch (validation) {
      setError(validation instanceof Error ? validation.message : "Check the weekly values.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/v2/pilot/properties/${encodeURIComponent(propertyId)}/weekly`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null) as
        | { error?: string; message?: string; issues?: Array<{ message: string }>; score?: { criteria: Record<string, boolean> } }
        | null;
      if (!response.ok) {
        setError(body?.issues?.[0]?.message ?? body?.message ?? body?.error ?? "Could not save the weekly scorecard.");
        return;
      }
      const met = body?.score ? CRITERIA_LABELS.filter((key) => body.score?.criteria?.[key]).length : null;
      setSaved(`Week ${week} saved${met !== null ? ` — ${met} of 6 criteria met so far` : ""}.`);
      router.refresh();
    } catch {
      setError("The service is unavailable. The week was not saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ops-form" onSubmit={submit} noValidate>
      <div className="ops-form-grid">
        <label className="ops-field">Pilot week
          <select value={week} onChange={(event) => chooseWeek(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((option) => (
              <option key={option} value={option}>Week {option}{existing.some((entry) => entry.week === option) ? " (recorded)" : ""}</option>
            ))}
          </select>
        </label>
        <label className="ops-field">Invoice capture (%)
          <input type="number" inputMode="decimal" min={0} max={100} step={0.1} value={fields.capture} placeholder="e.g. 92" onChange={(event) => set("capture", event.target.value)} />
        </label>
        <label className="ops-field">Matched within 48h (%)
          <input type="number" inputMode="decimal" min={0} max={100} step={0.1} value={fields.match} placeholder="from close pack" onChange={(event) => set("match", event.target.value)} />
        </label>
        <label className="ops-field">Exception true-positive (%)
          <input type="number" inputMode="decimal" min={0} max={100} step={0.1} value={fields.truePositive} placeholder="e.g. 85" onChange={(event) => set("truePositive", event.target.value)} />
        </label>
        <label className="ops-field">Alerts per week
          <input type="number" inputMode="numeric" min={0} step={1} value={fields.alerts} onChange={(event) => set("alerts", event.target.value)} />
        </label>
        <label className="ops-field">Queue opened (days this week)
          <input type="number" inputMode="numeric" min={0} max={7} step={1} value={fields.openDays} placeholder="instrumented" onChange={(event) => set("openDays", event.target.value)} />
        </label>
        <label className="ops-field">Repeat orders (weeks 6–8)
          <input type="number" inputMode="numeric" min={0} step={1} value={fields.repeats} onChange={(event) => set("repeats", event.target.value)} />
        </label>
        <label className="ops-field">Calculated opportunities
          <input type="number" inputMode="numeric" min={0} step={1} value={fields.opportunities} onChange={(event) => set("opportunities", event.target.value)} />
        </label>
        <label className="ops-field">Orders changed by the record
          <input type="number" inputMode="numeric" min={0} step={1} value={fields.changed} onChange={(event) => set("changed", event.target.value)} />
        </label>
        <label className="ops-field">Unadjudicated disputes &gt;48h
          <input type="number" inputMode="numeric" min={0} step={1} value={fields.disputes} onChange={(event) => set("disputes", event.target.value)} />
        </label>
        <label className="ops-field">WhatsApp-only weeks
          <input type="number" inputMode="numeric" min={0} max={52} step={1} value={fields.whatsappWeeks} onChange={(event) => set("whatsappWeeks", event.target.value)} />
        </label>
        <label className="ops-field">HV person-days to first close
          <input type="number" inputMode="decimal" min={0} step={0.5} value={fields.personDays} onChange={(event) => set("personDays", event.target.value)} />
        </label>
      </div>
      <div className="ops-inline-form">
        <label><input type="checkbox" checked={fields.asksReturned} onChange={(event) => set("asksReturned", event.target.checked)} /> Four asks returned (week 2)</label>
        <label><input type="checkbox" checked={fields.varianceFound} onChange={(event) => set("varianceFound", event.target.checked)} /> Price variance ≥3% found (week 3)</label>
        <label><input type="checkbox" checked={fields.firstPo} onChange={(event) => set("firstPo", event.target.checked)} /> First PO placed (week 4)</label>
        <label><input type="checkbox" checked={fields.neutrality} onChange={(event) => set("neutrality", event.target.checked)} /> Group demanded rebates / paid ranking</label>
      </div>
      <div className="ops-actions">
        <button type="submit" className="btn btn-blue" disabled={busy}>{busy ? "Saving…" : "Save weekly scorecard"}</button>
        {existing.length > 0 ? <small>Recorded weeks: {existing.map((entry) => entry.week).join(", ")}</small> : null}
      </div>
      {error ? <p role="alert" className="workspace-status">{error}</p> : null}
      {saved ? <p role="status" className="workspace-status">{saved}</p> : null}
    </form>
  );
}
