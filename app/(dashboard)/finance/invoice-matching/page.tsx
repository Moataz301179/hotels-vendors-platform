/**
 * Stream A — read-only exception review.
 *
 * Server-rendered and tenant-scoped. No client-side role state, no mock data,
 * and no rows are rendered when there are no exceptions to review.
 */

import type { Metadata } from "next";
import { getServerSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { buildExceptionReview } from "@/lib/invoice-matching/review";
import {
  createPrismaInvoiceMatchRepository,
  type PrismaLike,
} from "@/lib/invoice-matching/repository";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Invoice exceptions",
  description: "Read-only review of invoice matching exceptions.",
};

export default async function InvoiceExceptionReviewPage() {
  const session = await getServerSession();
  const user = session?.user;

  if (!user) {
    return (
      <main className={styles.page}>
        <h1>Invoice matching exceptions</h1>
        <p className={styles.plain}>Sign in to review invoice exceptions.</p>
      </main>
    );
  }

  let items: ReturnType<typeof buildExceptionReview> = [];
  try {
    await requirePermission(
      {
        userId: user.id,
        tenantId: user.tenantId,
        platformRole: user.platformRole,
      },
      "invoice:read"
    );
    const repository = createPrismaInvoiceMatchRepository(
      prisma as unknown as PrismaLike
    );
    items = buildExceptionReview(await repository.listExceptions(user.tenantId));
  } catch {
    return (
      <main className={styles.page}>
        <h1>Invoice matching exceptions</h1>
        <p className={styles.plain}>
          You do not have permission to review invoice exceptions.
        </p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Finance review</p>
        <h1>Invoice matching exceptions</h1>
        <p className={styles.intro}>
          Documents are listed only when three-way matching found a discrepancy.
        </p>
      </header>

      {items.length === 0 ? (
        <p className={styles.plain}>There are no invoice exceptions to review.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Invoice</th>
                <th scope="col">Purchase order</th>
                <th scope="col">Result</th>
                <th scope="col">Reason</th>
                <th scope="col">Line</th>
                <th scope="col">Expected</th>
                <th scope="col">Actual</th>
                <th scope="col">Delta</th>
              </tr>
            </thead>
            <tbody>
              {items.flatMap((item) =>
                item.discrepancies.map((discrepancy, index) => (
                  <tr
                    key={`${item.invoiceId}:${discrepancy.lineRef}:${discrepancy.field}:${index}`}
                  >
                    <th scope="row">
                      <span className={styles.document}>{item.invoiceNumber}</span>
                      <span className={styles.meta}>{item.invoiceId}</span>
                    </th>
                    <td>
                      <span className={styles.document}>{item.poNumber}</span>
                      <span className={styles.meta}>{item.orderId}</span>
                    </td>
                    <td>
                      <span className={styles.status}>{item.status.replaceAll("_", " ")}</span>
                    </td>
                    <td>
                      <span className={styles.reason}>
                        {discrepancy.reason.replaceAll("_", " ")}
                      </span>
                      <span className={styles.meta}>{discrepancy.message}</span>
                    </td>
                    <td>{discrepancy.lineRef}</td>
                    <td className={styles.number}>{discrepancy.expectedValue}</td>
                    <td className={styles.number}>{discrepancy.actualValue}</td>
                    <td className={styles.number}>{discrepancy.delta}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
