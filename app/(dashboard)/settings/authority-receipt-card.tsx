"use client";
import { useState } from "react";
export function AuthorityReceiptCard() {
  const [receipt, setReceipt] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const load = async () => {
    const res = await fetch("/api/v1/onboarding/receipt");
    const data = await res.json();
    setReceipt(data?.data?.receipt ?? null);
    setOpen(true);
  };
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
      <h3 className="text-sm font-semibold text-foreground">Authority Receipt</h3>
      <p className="text-xs text-foreground-muted mt-1">View or download your signed onboarding authority receipt.</p>
      <button onClick={load} className="mt-3 text-xs px-3 py-1.5 rounded bg-white/[0.06]">View Receipt</button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="max-w-2xl w-full rounded-xl border border-white/[0.08] bg-background p-5" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3"><h4 className="text-sm font-semibold">Authority Receipt</h4>
              <div className="flex gap-2">
                <button onClick={() => { const blob=new Blob([JSON.stringify(receipt,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`authority-receipt-${String((receipt as any)?.id||"receipt")}.json`; a.click(); }} className="text-[11px] px-2 py-1 rounded bg-white/[0.06]">Download JSON</button>
                <button onClick={()=>setOpen(false)} className="text-[11px] px-2 py-1 rounded bg-white/[0.06]">Close</button>
              </div>
            </div>
            <pre className="text-[11px] overflow-auto max-h-[60vh] text-foreground-muted">{JSON.stringify(receipt, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
