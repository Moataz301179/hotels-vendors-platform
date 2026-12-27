'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

/** Carrier handoff records, on the shared operational primitives. */

type Shipment = {
  id: string;
  corridor: string;
  originHub: string;
  destinationHub: string;
  status: string;
  orderCount: number;
};

const columns: OpsColumn[] = [
  { key: 'corridor', label: 'Corridor' },
  { key: 'pickup', label: 'Pickup' },
  { key: 'destination', label: 'Destination' },
  { key: 'status', label: 'Status' },
  { key: 'orders', label: 'Linked orders', align: 'right' },
];

export function CarrierHandoff() {
  const [shipments, setShipments] = useState<Shipment[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setShipments((await requestJson<{ shipments: Shipment[] }>('/api/v2/shipments')).shipments);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void load().catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : 'Unable to load handoff records.');
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  return (
    <OpsSection
      title="Handoff records"
      count={shipments?.length}
      hint="Movements this carrier has accepted, with the orders they cover."
    >
      {error ? (
        <div className="workspace-status" role="alert">
          {error}{' '}
          <button className="btn btn-ghost" type="button" onClick={() => void load()}>Retry</button>
        </div>
      ) : shipments === null ? (
        <p className="ops-toolbar-summary" role="status">Loading handoff records…</p>
      ) : (
        <OpsTable
          columns={columns}
          rows={shipments.map((shipment) => ({
            key: shipment.id,
            cells: {
              corridor: shipment.corridor,
              pickup: shipment.originHub,
              destination: shipment.destinationHub,
              status: <Chip label={shipment.status} />,
              orders: shipment.orderCount,
            },
          }))}
          empty={
            <OpsEmpty
              title="No handoff records are stored for this carrier"
              hint="A record appears once an assignment is accepted on the carrier desk."
            />
          }
        />
      )}
    </OpsSection>
  );
}
