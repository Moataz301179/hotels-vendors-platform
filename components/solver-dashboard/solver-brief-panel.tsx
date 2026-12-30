"use client";

import { useCallback, useEffect, useState } from "react";
import { requestJson } from "@/lib/v2-http";
import styles from "./solver-dashboard.module.css";

/**
 * Read-only Solver briefs panel.
 *
 * Integrates the three existing read-only APIs:
 *   GET /api/v2/intelligence/solver
 *   GET /api/v2/intelligence/solver/suppliers
 *   GET /api/v2/intelligence/solver/budget
 *
 * These endpoints only summarise recorded tenant data. They are not an
 * optimization engine and expose no approval, scheduling or execution action —
 * the panel therefore renders no such control.
 */

type SolverBrief = {
  entityId: string;
  orderReference: string;
  orderStatus: string;
  supplierRank: string;
  evidence: string[];
  brief: string;
  suggestedNext: string;
};
type SolverSurface = { generatedAt: string; briefs: SolverBrief[]; unavailableReasons: string[] };

type SupplierBrief = {
  supplierId: string;
  supplierName: string;
  dataStatus: string;
  confidence: string;
  evidence: string[];
  brief: string;
  suggestedNext: string;
};
type SupplierSurface = {
  generatedAt: string;
  hotelId: string | null;
  scope: "HOTEL" | "TENANT";
  suppliers: SupplierBrief[];
  unavailableReasons: string[];
};

type BudgetBrief = {
  departmentId: string;
  departmentName: string;
  departmentCode: string | null;
  budget: number | null;
  committed: number;
  available: number | null;
  utilisationPct: number | null;
  currency: string | null;
  urgency: string;
  evidence: string[];
  brief: string;
  suggestedNext: string;
  confidence: string;
};
type BudgetSurface = {
  generatedAt: string;
  hotelId: string | null;
  briefs: BudgetBrief[];
  unallocatedCommitments: number;
  unavailableReasons: string[];
};

type Resource<T> =
  | { status: "loading" }
  | { status: "error"; forbidden: boolean; message: string }
  | { status: "ready"; data: T };

const MAX_ITEMS = 8;

function errorState(error: unknown): Resource<never> {
  const status = (error as { status?: number } | null)?.status;
  if (status === 403) {
    return {
      status: "error",
      forbidden: true,
      message:
        "Access denied: this account is not permitted to read the Solver briefs (HOTEL or ADMIN role required).",
    };
  }
  return {
    status: "error",
    forbidden: false,
    message: `The Solver brief service is unavailable${status ? ` (HTTP ${status})` : ""}. This is an availability error, not an empty result.`,
  };
}

const fmt = (value: number | null | undefined) =>
  value === null || typeof value === "undefined" ? "—" : Number(value).toLocaleString("en-EG", { maximumFractionDigits: 2 });

function generatedAtLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="ops-empty" role="status" aria-live="polite">
      <strong>{label}</strong>
    </div>
  );
}

function ErrorState({ resource, onRetry }: { resource: Extract<Resource<unknown>, { status: "error" }>; onRetry: () => void }) {
  return (
    <div className="ops-empty" role="alert">
      <strong>{resource.forbidden ? "Permission denied" : "Service unavailable"}</strong>
      <p>{resource.message}</p>
      {resource.forbidden ? null : (
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

function Reasons({ reasons }: { reasons?: string[] }) {
  if (!reasons || reasons.length === 0) return null;
  return (
    <ul className={styles.noticeList}>
      {reasons.map((reason) => (
        <li key={reason}>{reason}</li>
      ))}
    </ul>
  );
}

export function SolverBriefPanel() {
  const [briefs, setBriefs] = useState<Resource<SolverSurface>>({ status: "loading" });
  const [suppliers, setSuppliers] = useState<Resource<SupplierSurface>>({ status: "loading" });
  const [budget, setBudget] = useState<Resource<BudgetSurface>>({ status: "loading" });

  const fetchAll = useCallback(async () => {
    const settle = async <T,>(url: string, apply: (resource: Resource<T>) => void) => {
      try {
        const data = await requestJson<T>(url);
        apply({ status: "ready", data });
      } catch (error) {
        apply(errorState(error));
      }
    };

    await Promise.all([
      settle<SolverSurface>("/api/v2/intelligence/solver", setBriefs),
      settle<SupplierSurface>("/api/v2/intelligence/solver/suppliers", setSuppliers),
      settle<BudgetSurface>("/api/v2/intelligence/solver/budget", setBudget),
    ]);
  }, []);

  const reload = useCallback(() => {
    setBriefs({ status: "loading" });
    setSuppliers({ status: "loading" });
    setBudget({ status: "loading" });
    void fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    // Initial state is already "loading"; the asynchronous fetch settles it.
    void fetchAll();
  }, [fetchAll]);

  return (
    <div data-testid="solver-briefs" className={styles.briefGrid}>
      <p className={styles.freshness}>
        These three endpoints return read-only briefs computed from recorded tenant data. They are not an optimization
        engine and carry no approval, scheduling or execution operation.
      </p>

      <div className={styles.briefToolbar}>
        <h3 className={styles.briefGroupTitle}>Decision briefs</h3>
        <button type="button" className="btn btn-ghost" onClick={() => reload()}>
          Reload briefs
        </button>
      </div>
      {briefs.status === "loading" ? <LoadingState label="Loading decision briefs…" /> : null}
      {briefs.status === "error" ? <ErrorState resource={briefs} onRetry={() => reload()} /> : null}
      {briefs.status === "ready" ? (
        <>
          <p className={styles.briefMeta}>
            Generated {generatedAtLabel(briefs.data.generatedAt)} · {briefs.data.briefs.length} brief
            {briefs.data.briefs.length === 1 ? "" : "s"}
          </p>
          {briefs.data.briefs.length === 0 ? (
            <div className="ops-empty" role="status">
              <strong>No decision briefs in scope</strong>
              <p>Briefs appear once the tenant has recorded orders, wastage entries or funder assignments.</p>
              <Reasons reasons={briefs.data.unavailableReasons} />
            </div>
          ) : (
            briefs.data.briefs.slice(0, MAX_ITEMS).map((brief) => (
              <article key={brief.entityId} className={styles.brief}>
                <h4 className={styles.briefTitle}>
                  {brief.orderReference} · {brief.orderStatus.replaceAll("_", " ").toLowerCase()}
                </h4>
                <p className={styles.briefBody}>{brief.brief}</p>
                <p className={styles.briefMeta}>Suggested next: {brief.suggestedNext}</p>
                <p className={styles.briefMeta}>
                  Supplier verification rank: {brief.supplierRank} · {brief.evidence.length} evidence record
                  {brief.evidence.length === 1 ? "" : "s"}
                </p>
              </article>
            ))
          )}
          {briefs.data.briefs.length > MAX_ITEMS ? (
            <p className={styles.briefMeta}>
              Showing {MAX_ITEMS} of {briefs.data.briefs.length} briefs.
            </p>
          ) : null}
          <Reasons reasons={briefs.data.unavailableReasons} />
        </>
      ) : null}

      <h3 className={styles.briefGroupTitle}>Supplier performance briefs</h3>
      {suppliers.status === "loading" ? <LoadingState label="Loading supplier performance briefs…" /> : null}
      {suppliers.status === "error" ? <ErrorState resource={suppliers} onRetry={() => reload()} /> : null}
      {suppliers.status === "ready" ? (
        <>
          <p className={styles.briefMeta}>
            Generated {generatedAtLabel(suppliers.data.generatedAt)} · scope{" "}
            {suppliers.data.scope === "HOTEL" ? "this hotel property" : "whole tenant"} · {suppliers.data.suppliers.length}{" "}
            supplier brief{suppliers.data.suppliers.length === 1 ? "" : "s"}
          </p>
          {suppliers.data.suppliers.length === 0 ? (
            <div className="ops-empty" role="status">
              <strong>No supplier performance brief in scope</strong>
              <p>Briefs appear once the tenant has recorded delivered orders or issued invoices.</p>
              <Reasons reasons={suppliers.data.unavailableReasons} />
            </div>
          ) : (
            suppliers.data.suppliers.slice(0, MAX_ITEMS).map((supplier) => (
              <article key={supplier.supplierId} className={styles.brief}>
                <h4 className={styles.briefTitle}>{supplier.supplierName}</h4>
                <p className={styles.briefBody}>{supplier.brief}</p>
                <p className={styles.briefMeta}>Suggested next: {supplier.suggestedNext}</p>
                <p className={styles.briefMeta}>
                  Evidence status: {supplier.dataStatus.replaceAll("_", " ").toLowerCase()} · confidence:{" "}
                  {supplier.confidence.toLowerCase()} · {supplier.evidence.length} evidence record
                  {supplier.evidence.length === 1 ? "" : "s"}
                </p>
              </article>
            ))
          )}
          {suppliers.data.suppliers.length > MAX_ITEMS ? (
            <p className={styles.briefMeta}>
              Showing {MAX_ITEMS} of {suppliers.data.suppliers.length} supplier briefs.
            </p>
          ) : null}
          <Reasons reasons={suppliers.data.unavailableReasons} />
        </>
      ) : null}

      <h3 className={styles.briefGroupTitle}>Budget and commitment briefs</h3>
      {budget.status === "loading" ? <LoadingState label="Loading budget briefs…" /> : null}
      {budget.status === "error" ? <ErrorState resource={budget} onRetry={() => reload()} /> : null}
      {budget.status === "ready" ? (
        <>
          <p className={styles.briefMeta}>
            Generated {generatedAtLabel(budget.data.generatedAt)} · {budget.data.briefs.length} department brief
            {budget.data.briefs.length === 1 ? "" : "s"}
            {budget.data.unallocatedCommitments > 0
              ? ` · ${fmt(budget.data.unallocatedCommitments)} commitment without a department`
              : ""}
          </p>
          {budget.data.briefs.length === 0 ? (
            <div className="ops-empty" role="status">
              <strong>No department budget brief in scope</strong>
              <p>Briefs appear once departments and an active budget are recorded for the property or tenant.</p>
              <Reasons reasons={budget.data.unavailableReasons} />
            </div>
          ) : (
            budget.data.briefs.slice(0, MAX_ITEMS).map((brief) => (
              <article key={brief.departmentId} className={styles.brief}>
                <h4 className={styles.briefTitle}>
                  {brief.departmentName}
                  {brief.departmentCode ? ` · ${brief.departmentCode}` : ""}
                </h4>
                <p className={styles.briefBody}>{brief.brief}</p>
                <p className={styles.briefMeta}>Suggested next: {brief.suggestedNext}</p>
                <p className={styles.briefMeta}>
                  {brief.budget === null
                    ? "No budget established"
                    : `${fmt(brief.available)} ${brief.currency ?? ""} available of ${fmt(brief.budget)} ${brief.currency ?? ""} · ${fmt(brief.utilisationPct)}% committed`}
                  {" · "}
                  {brief.urgency.replaceAll("_", " ").toLowerCase()} · confidence: {brief.confidence.toLowerCase()}
                </p>
              </article>
            ))
          )}
          {budget.data.briefs.length > MAX_ITEMS ? (
            <p className={styles.briefMeta}>
              Showing {MAX_ITEMS} of {budget.data.briefs.length} department briefs.
            </p>
          ) : null}
          <Reasons reasons={budget.data.unavailableReasons} />
        </>
      ) : null}
    </div>
  );
}
