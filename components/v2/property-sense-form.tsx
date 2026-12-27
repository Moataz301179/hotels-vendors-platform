"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { PropertySenseContext } from "@/lib/requirements/sense";

/**
 * Act 2 — Sense. The one screen that feeds the requirement plan.
 *
 * The hotel enters what it actually knows: occupancy or guests, a norm per
 * product, opening stock and the period budget. Saving posts to the scoped API,
 * which writes the four tables the plan reads. No planning arithmetic is
 * repeated here; the result is read back on the plan screen.
 */

type Row = { key: string; productId: string; norm: string; openingStock: string; shouldCost: string };
type Basis = "ROOMS" | "GUESTS";
type Recorded = { forecasts: number; guestNorms: number; openingStock: number; budget: number; fxRate: number; inflation: number; shouldCost: number };

const errorText = (code: string | undefined, message: string | undefined, issues?: Array<{ message: string }>) => {
  if (code === "INVALID_SENSE_INPUT") return issues?.[0]?.message ?? "Check the values and try again.";
  if (code === "ROOM_COUNT_REQUIRED") return message ?? "This property has no room count recorded. Record guests per day instead.";
  if (code === "ORDER_CREATE_PERMISSION_REQUIRED") return "Your role cannot record planning inputs. Ask an owner or manager.";
  if (code === "PROPERTY_NOT_FOUND") return "This property is not available to your account.";
  return message ?? "The inputs could not be saved. Try again.";
};

export function PropertySenseForm({ context }: { context: PropertySenseContext }) {
  const router = useRouter();
  const rowCounter = useRef(context.items.length);
  const [basis, setBasis] = useState<Basis>(context.roomCount === null ? "GUESTS" : context.basis);
  const [month, setMonth] = useState(context.month);
  const [occupancyPercent, setOccupancyPercent] = useState(context.occupancyPercent);
  const [seasonalityFactor, setSeasonalityFactor] = useState(context.seasonalityFactor);
  const [guestsPerDay, setGuestsPerDay] = useState(context.guestsPerDay);
  const [rows, setRows] = useState<Row[]>(() => context.items.length > 0
    ? context.items.map((item) => ({ key: `row-${item.productId}`, ...item }))
    : [{ key: "row-new", productId: "", norm: "", openingStock: "", shouldCost: "" }]);
  const [budgetCurrency, setBudgetCurrency] = useState(context.budget.currency);
  const [budgetAvailable, setBudgetAvailable] = useState(context.budget.available);
  const [periodStart, setPeriodStart] = useState(context.budget.periodStart);
  const [periodEnd, setPeriodEnd] = useState(context.budget.periodEnd);
  const [revenueCurrency, setRevenueCurrency] = useState(context.revenueCurrency);
  const [fxFrom, setFxFrom] = useState(context.fxRate.fromCurrency);
  const [fxTo, setFxTo] = useState(context.fxRate.toCurrency);
  const [fxRate, setFxRate] = useState(context.fxRate.rate);
  const [inflationPercent, setInflationPercent] = useState(context.inflation.annualRatePercent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const productById = new Map(context.products.map((product) => [product.id, product]));
  const usedProducts = new Set(rows.map((row) => row.productId).filter(Boolean));
  const canAddProduct = context.products.some((product) => !usedProducts.has(product.id));
  const roomCount = context.roomCount;

  const updateRow = (key: string, patch: Partial<Row>) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    setSaved(null);
  };

  const addRow = () => {
    const next = context.products.find((product) => !usedProducts.has(product.id));
    if (!next) return;
    rowCounter.current += 1;
    setRows((current) => [...current, { key: `row-${rowCounter.current}`, productId: next.id, norm: "", openingStock: "", shouldCost: "" }]);
    setSaved(null);
  };

  const removeRow = (key: string) => {
    setRows((current) => current.length === 1
      ? [{ key: current[0].key, productId: "", norm: "", openingStock: "", shouldCost: "" }]
      : current.filter((row) => row.key !== key));
    setSaved(null);
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(null);

    const items: Array<{ productId: string; norm: number; openingStock?: number; shouldCost?: number }> = [];
    for (const row of rows) {
      if (!row.productId) continue;
      const norm = Number(row.norm);
      if (row.norm.trim() === "" || !Number.isFinite(norm) || norm < 0) {
        setError(`Enter a norm for ${productById.get(row.productId)?.name ?? "every product"}.`);
        return;
      }
      const item: { productId: string; norm: number; openingStock?: number; shouldCost?: number } = { productId: row.productId, norm };
      if (row.openingStock.trim() !== "") {
        const stock = Number(row.openingStock);
        if (!Number.isFinite(stock) || stock < 0) {
          setError("Opening stock must be zero or more.");
          return;
        }
        item.openingStock = stock;
      }
      if (row.shouldCost.trim() !== "") {
        const shouldCost = Number(row.shouldCost);
        if (!Number.isFinite(shouldCost) || shouldCost < 0) {
          setError("Should-cost must be zero or more.");
          return;
        }
        item.shouldCost = shouldCost;
      }
      items.push(item);
    }
    if (items.length === 0) {
      setError("Add at least one product with a norm.");
      return;
    }

    let driver: { occupancyRate: number; seasonalityFactor: number } | { guestsPerDay: number };
    if (basis === "ROOMS") {
      const percent = Number(occupancyPercent);
      if (occupancyPercent.trim() === "" || !Number.isFinite(percent) || percent < 0 || percent > 100) {
        setError("Occupancy must be between 0 and 100 percent.");
        return;
      }
      const factor = Number(seasonalityFactor.trim() === "" ? "1" : seasonalityFactor);
      if (!Number.isFinite(factor) || factor < 0.1 || factor > 10) {
        setError("Season factor must be between 0.1 and 10; use 1 for an ordinary month.");
        return;
      }
      driver = { occupancyRate: percent / 100, seasonalityFactor: factor };
    } else {
      const guests = Number(guestsPerDay);
      if (guestsPerDay.trim() === "" || !Number.isInteger(guests) || guests < 0) {
        setError("Guests per day must be a whole number, zero or more.");
        return;
      }
      driver = { guestsPerDay: guests };
    }

    let budget: { currency: string; available: number; periodStart: string; periodEnd: string } | undefined;
    if (budgetAvailable.trim() !== "") {
      const available = Number(budgetAvailable);
      const currency = budgetCurrency.trim().toUpperCase();
      if (!/^[A-Za-z]{3}$/.test(currency)) {
        setError("Budget currency must be a three-letter code, for example EGP.");
        return;
      }
      if (!Number.isFinite(available) || available < 0) {
        setError("Available budget must be zero or more.");
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(periodStart) || !/^\d{4}-\d{2}-\d{2}$/.test(periodEnd)) {
        setError("Budget period needs a start and an end date.");
        return;
      }
      if (periodEnd < periodStart) {
        setError("Budget period end must be on or after its start.");
        return;
      }
      budget = { currency, available, periodStart, periodEnd };
    }

    const revenue = revenueCurrency.trim().toUpperCase();
    if (revenue !== "" && !/^[A-Z]{3}$/.test(revenue)) {
      setError("Revenue currency must be a three-letter code, for example USD or EGP.");
      return;
    }

    let fx: { fromCurrency: string; toCurrency: string; rate: number; asOfDay: string; source?: string } | undefined;
    if (fxRate.trim() !== "") {
      const from = fxFrom.trim().toUpperCase();
      const to = fxTo.trim().toUpperCase();
      const rate = Number(fxRate);
      if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
        setError("Exchange-rate currencies must be three-letter codes, for example USD and EGP.");
        return;
      }
      if (from === to) {
        setError("Exchange-rate currencies must differ.");
        return;
      }
      if (!Number.isFinite(rate) || rate <= 0) {
        setError("Exchange rate must be greater than zero.");
        return;
      }
      fx = { fromCurrency: from, toCurrency: to, rate, asOfDay: context.today };
    }

    let inflation: { annualRate: number; asOfDay: string } | undefined;
    if (inflationPercent.trim() !== "") {
      const percent = Number(inflationPercent);
      if (!Number.isFinite(percent) || percent < 0 || percent > 500) {
        setError("Inflation must be between 0 and 500 percent a year.");
        return;
      }
      inflation = { annualRate: percent / 100, asOfDay: context.today };
    }

    const payload = {
      month, basis, ...driver, items,
      ...(budget ? { budget } : {}),
      ...(revenue ? { revenueCurrency: revenue } : {}),
      ...(fx ? { fxRate: fx } : {}),
      ...(inflation ? { inflation } : {}),
    };

    setBusy(true);
    try {
      const response = await fetch(`/api/v2/properties/${encodeURIComponent(context.propertyId)}/sense`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null) as
        | { error?: string; message?: string; issues?: Array<{ message: string }>; recorded?: Recorded }
        | null;
      if (!response.ok) {
        setError(errorText(body?.error, body?.message, body?.issues));
        return;
      }
      const recorded = body?.recorded;
      const parts = [
        recorded?.forecasts ? `${recorded.forecasts} monthly forecast${recorded.forecasts === 1 ? "" : "s"}` : null,
        recorded?.guestNorms ? `${recorded.guestNorms} dated guest norm${recorded.guestNorms === 1 ? "" : "s"}` : null,
        recorded?.openingStock ? `${recorded.openingStock} opening stock row${recorded.openingStock === 1 ? "" : "s"}` : null,
        recorded?.shouldCost ? `${recorded.shouldCost} should-cost baseline${recorded.shouldCost === 1 ? "" : "s"}` : null,
        recorded?.budget ? "1 period budget" : null,
        recorded?.fxRate ? "1 exchange rate" : null,
        recorded?.inflation ? "1 inflation index" : null,
      ].filter(Boolean);
      setSaved(`Recorded ${parts.join(", ")}. The requirement plan now reads these inputs.`);
      router.refresh();
    } catch {
      setError("The service is unavailable. The inputs were not saved.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <form className="ops-form" onSubmit={submit} noValidate>
      <fieldset className="ops-form">
        <legend>Driver for the plan</legend>
        <div className="ops-inline-form" role="radiogroup" aria-label="Demand driver">
          <label>
            <input type="radio" name="basis" value="ROOMS" checked={basis === "ROOMS"} disabled={roomCount === null}
              onChange={() => { setBasis("ROOMS"); setSaved(null); }} /> Occupied rooms
          </label>
          <label>
            <input type="radio" name="basis" value="GUESTS" checked={basis === "GUESTS"}
              onChange={() => { setBasis("GUESTS"); setSaved(null); }} /> Guests (PAX)
          </label>
        </div>
        {roomCount === null
          ? <p className="ops-lead">This property has no room count recorded, so rooms cannot drive the plan. Record guests per day instead.</p>
          : null}
      </fieldset>

      <div className="ops-form-grid">
        {basis === "ROOMS" ? <>
          <label className="ops-field">Forecast month
            <input type="month" value={month} onChange={(event) => { setMonth(event.target.value); setSaved(null); }} required />
          </label>
          <label className="ops-field">Occupancy (%)
            <input type="number" inputMode="decimal" min={0} max={100} step={0.1} value={occupancyPercent} placeholder="e.g. 65"
              onChange={(event) => { setOccupancyPercent(event.target.value); setSaved(null); }} required />
          </label>
          <label className="ops-field">Season factor
            <input type="number" inputMode="decimal" min={0.1} max={10} step={0.05} value={seasonalityFactor} placeholder="1 = normal month"
              onChange={(event) => { setSeasonalityFactor(event.target.value); setSaved(null); }} />
          </label>
        </> : <>
          <label className="ops-field">Guests per day
            <input type="number" inputMode="numeric" min={0} step={1} value={guestsPerDay} placeholder="e.g. 240"
              onChange={(event) => { setGuestsPerDay(event.target.value); setSaved(null); }} required />
          </label>
        </>}
      </div>
      <p className="ops-lead">
        {basis === "ROOMS"
          ? `Occupancy comes from the hotel's own forecast${roomCount !== null ? ` for ${roomCount} rooms` : ""}. It applies to every day of the forecast month. The season factor scales the base norm for that month (1.0 ordinary, 1.2 = 20% above base).`
          : `Guests per day comes from the arrival list or front office. It applies to the seven-day plan window starting ${context.today}.`}
      </p>

      <fieldset className="ops-form">
        <legend>Norms and opening stock</legend>
        {rows.map((row, index) => {
          const product = productById.get(row.productId);
          return <div className="ops-form-grid" key={row.key}>
            <label className="ops-field">Product
              <select value={row.productId} aria-label={`Product ${index + 1}`} onChange={(event) => updateRow(row.key, { productId: event.target.value })} required>
                <option value="">Select a product</option>
                {context.products.map((option) => (
                  <option key={option.id} value={option.id} disabled={option.id !== row.productId && usedProducts.has(option.id)}>
                    {option.name} · {option.sku} ({option.unit})
                  </option>
                ))}
              </select>
            </label>
            <label className="ops-field">
              {basis === "ROOMS" ? "Norm per occupied room-night" : "Norm per guest"}
              <input type="number" inputMode="decimal" min={0} step={0.001} value={row.norm} placeholder="units" aria-label={`Norm for product ${index + 1}`}
                onChange={(event) => updateRow(row.key, { norm: event.target.value })} required />
            </label>
            <label className="ops-field">
              Opening stock today{product ? ` (${product.unit})` : ""}
              <input type="number" inputMode="decimal" min={0} step={0.001} value={row.openingStock} placeholder="counted on hand" aria-label={`Opening stock for product ${index + 1}`}
                onChange={(event) => updateRow(row.key, { openingStock: event.target.value })} />
            </label>
            <label className="ops-field">
              Should-cost{product ? ` (${product.currency}/${product.unit})` : ""}
              <input type="number" inputMode="decimal" min={0} step={0.001} value={row.shouldCost} placeholder="reference unit cost" aria-label={`Should-cost for product ${index + 1}`}
                onChange={(event) => updateRow(row.key, { shouldCost: event.target.value })} />
            </label>
            <div className="ops-actions">
              <button type="button" className="btn btn-ghost" onClick={() => removeRow(row.key)} disabled={busy}>Remove</button>
            </div>
          </div>;
        })}
        <div className="ops-actions">
          <button type="button" className="btn btn-ghost" onClick={addRow} disabled={busy || !canAddProduct}>Add product</button>
          <small>Norm: units used per occupied room-night or per guest, from housekeeping or F&amp;B usage records. Opening stock: what the last count found on hand today. Should-cost: the reference unit price finance compares the catalogue price with (in the product&apos;s currency).</small>
        </div>
      </fieldset>

      <fieldset className="ops-form">
        <legend>Period budget (optional)</legend>
        <div className="ops-form-grid">
          <label className="ops-field">Currency
            <input type="text" value={budgetCurrency} maxLength={3} aria-label="Budget currency" onChange={(event) => { setBudgetCurrency(event.target.value); setSaved(null); }} />
          </label>
          <label className="ops-field">Available amount
            <input type="number" inputMode="decimal" min={0} step={0.01} value={budgetAvailable} placeholder="approved balance" aria-label="Available budget"
              onChange={(event) => { setBudgetAvailable(event.target.value); setSaved(null); }} />
          </label>
          <label className="ops-field">Period start
            <input type="date" value={periodStart} aria-label="Budget period start" onChange={(event) => { setPeriodStart(event.target.value); setSaved(null); }} />
          </label>
          <label className="ops-field">Period end
            <input type="date" value={periodEnd} aria-label="Budget period end" onChange={(event) => { setPeriodEnd(event.target.value); setSaved(null); }} />
          </label>
        </div>
        <p className="ops-lead">The period budget comes from the approved monthly budget after commitments. Leave the amount empty if none is approved; the plan will flag the line instead of funding it.</p>
      </fieldset>

      <fieldset className="ops-form">
        <legend>Currency and price ageing</legend>
        <div className="ops-form-grid">
          <label className="ops-field">Revenue currency
            <input type="text" value={revenueCurrency} maxLength={3} placeholder="e.g. USD or EGP" aria-label="Revenue currency"
              onChange={(event) => { setRevenueCurrency(event.target.value); setSaved(null); }} />
          </label>
          <label className="ops-field">Inflation (% per year)
            <input type="number" inputMode="decimal" min={0} max={500} step={0.1} value={inflationPercent} placeholder="e.g. 14.3" aria-label="Annual inflation percent"
              onChange={(event) => { setInflationPercent(event.target.value); setSaved(null); }} />
          </label>
        </div>
        <p className="ops-lead">Revenue currency is what the hotel earns in; the plan states each cost in it when it differs from the budget currency. Inflation ages a catalogue price from the month it was last set to the delivery month. Record the rate and the source you can defend.</p>
        <div className="ops-form-grid">
          <label className="ops-field">Rate from
            <input type="text" value={fxFrom} maxLength={3} aria-label="Exchange rate from currency"
              onChange={(event) => { setFxFrom(event.target.value); setSaved(null); }} />
          </label>
          <label className="ops-field">Rate to
            <input type="text" value={fxTo} maxLength={3} aria-label="Exchange rate to currency"
              onChange={(event) => { setFxTo(event.target.value); setSaved(null); }} />
          </label>
          <label className="ops-field">Rate (1 from = ? to)
            <input type="number" inputMode="decimal" min={0} step={0.0001} value={fxRate} placeholder="e.g. 48.5" aria-label="Exchange rate"
              onChange={(event) => { setFxRate(event.target.value); setSaved(null); }} />
          </label>
        </div>
        <p className="ops-lead">The recorded exchange rate converts a foreign-currency purchase into the budget currency and, when the revenue currency differs, states the cost in the currency the hotel earns. Leave the rate empty until you have a rate you can defend; the plan flags a foreign-currency line that has no recorded rate.</p>
      </fieldset>

      <div className="ops-actions">
        <button type="submit" className="btn btn-blue" disabled={busy}>{busy ? "Saving…" : "Save inputs"}</button>
        <Link className="btn btn-ghost" href={`/properties/${encodeURIComponent(context.propertyId)}/requirements`}>Open requirement plan</Link>
      </div>
      {error ? <p role="alert" className="workspace-status">{error}</p> : null}
      {saved ? <p role="status" className="workspace-status">{saved}</p> : null}
    </form>
  </>;
}
