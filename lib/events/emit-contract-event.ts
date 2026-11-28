import type { ContractEvent } from './contract-events';

type PrismaLike = {
  contractEvent: {
    create: (args: any) => Promise<any>;
  };
};

export async function emitContractEvent(prisma: PrismaLike, event: ContractEvent): Promise<{ inserted: boolean; eventId: string }> {
  try {
    await prisma.contractEvent.create({
      data: {
        eventId: event.eventId,
        version: event.version,
        type: event.type,
        orderId: event.orderId,
        hotelOrgId: event.hotelOrgId,
        supplierOrgId: event.supplierOrgId,
        carrierOrgId: event.carrierOrgId,
        actorRole: event.actorRole,
        occurredAt: new Date(event.occurredAt),
        payload: event.payload as any,
      },
    });
    return { inserted: true, eventId: event.eventId };
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return { inserted: false, eventId: event.eventId };
    }
    throw error;
  }
}
