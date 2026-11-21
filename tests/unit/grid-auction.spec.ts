/**
 * Inventory + Cashflow — Part A unit tests.
 */
import { auctionRound1, rfqQueue, type AuctionHotel, type AuctionSupplier } from "@/lib/procurement/grid-auction";

const suppliers: AuctionSupplier[] = [
  { supplierId: "s1", c: 10, q: 3, k: 1, historicalPrice: null, classWeight: 1 },
  { supplierId: "s2", c: 9, q: 5, k: 1, historicalPrice: null, classWeight: 1 },
];

test("round 1 picks the max-score supplier per hotel", () => {
  const hotels: AuctionHotel[] = [{ hotelId: "h1", h: 2 }];
  const result = auctionRound1(hotels, suppliers);
  expect(result[0].supplierId).toBe("s2");
});

test("hotel with higher demand picks the higher-q supplier", () => {
  const hotels: AuctionHotel[] = [{ hotelId: "h1", h: 10 }];
  const result = auctionRound1(hotels, suppliers);
  expect(result[0].supplierId).toBe("s2");
});

test("rfqQueue returns top-3 by expected uplift", () => {
  const queue = rfqQueue([
    { supplierId: "a", expectedUplift: 50 },
    { supplierId: "b", expectedUplift: 30 },
    { supplierId: "c", expectedUplift: 20 },
    { supplierId: "d", expectedUplift: 10 },
  ]);
  expect(queue.map((q) => q.supplierId)).toEqual(["a", "b", "c"]);
});
