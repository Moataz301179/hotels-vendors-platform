"use client";

/** Print the close pack as the weekly PDF / month-end pack; the browser's print dialog saves it as PDF. */
export function PilotPrintButton() {
  return <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Print / save as PDF</button>;
}
