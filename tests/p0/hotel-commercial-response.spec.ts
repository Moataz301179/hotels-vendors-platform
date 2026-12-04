import { expect, it } from 'vitest';
import { hotelCheckoutTotals, hotelAcceptedOrder } from '@/lib/procurement/hotel-commercial-response';

it('preview exposes quoted amounts, including supplier delivery, without platform fields', () => {
  const internal = { productSubtotal: 1000, deliveryFee: 50, taxAmount: 140, orderTotal: 1190, biddingFee: 10, biddingFeeRate: 1, supplierFeeAmount: 10 };
  expect(hotelCheckoutTotals(internal)).toEqual({ productSubtotal: 1000, deliveryFee: 50, taxAmount: 140, orderTotal: 1190 });
});

it('acceptance removes supplier identity and platform remuneration without increasing the hotel total', () => {
  expect(hotelAcceptedOrder({ id:'sample-order', total:1190, subtotal:1000, supplierId:'private', feeBase:1000, appliedFeeRate:1, feeAmount:10 }))
    .toEqual({ id:'sample-order', total:1190, subtotal:1000 });
});
