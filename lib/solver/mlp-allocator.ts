export type SolverInput = { sku: string; quantity: number; maxUnitPrice?: number };
export type SolverCandidate = { supplierId: string; supplierName: string; unitPrice: number; leadTimeDays: number; reliability: number; availableQty: number };
export type SolverAllocation = { supplierId: string; supplierName: string; allocatedQty: number; unitPrice: number; score: number; rationale: string };
function sigmoid(x:number){ return 1/(1+Math.exp(-x)); }
export function allocateWithMLP(input: SolverInput, candidates: SolverCandidate[]): { allocations: SolverAllocation[]; unmetQty: number } {
  const scored = candidates
    .filter(c => c.availableQty > 0 && (input.maxUnitPrice ? c.unitPrice <= input.maxUnitPrice : true))
    .map(c => {
      const price = 1 - Math.min(c.unitPrice / Math.max(input.maxUnitPrice || c.unitPrice, 1), 2) / 2;
      const lead = 1 - Math.min(c.leadTimeDays / 14, 1);
      const rel = Math.max(0, Math.min(c.reliability, 1));
      const stock = Math.min(c.availableQty / Math.max(input.quantity,1), 1);
      const h1 = sigmoid(2.2*price + 1.1*rel + 0.8*stock - 1.2*lead);
      const h2 = sigmoid(1.4*rel + 1.2*price + 0.6*stock - 0.5);
      const score = 0.65*h1 + 0.35*h2;
      return { ...c, score };
    }).sort((a,b)=>b.score-a.score);
  let remaining = input.quantity;
  const allocations: SolverAllocation[] = [];
  for (const c of scored) {
    if (remaining <= 0) break;
    const allocatedQty = Math.min(remaining, c.availableQty);
    remaining -= allocatedQty;
    allocations.push({ supplierId:c.supplierId, supplierName:c.supplierName, allocatedQty, unitPrice:c.unitPrice, score:Number(c.score.toFixed(4)), rationale:`score=${c.score.toFixed(3)} price=${c.unitPrice} lead=${c.leadTimeDays}d reliability=${c.reliability} stock=${c.availableQty}` });
  }
  return { allocations, unmetQty: remaining };
}
