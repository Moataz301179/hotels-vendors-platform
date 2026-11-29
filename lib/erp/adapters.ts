import { ErpConnectorUnconfiguredError } from "./errors";
import { ERP_CONTRACT_VERSION } from "./types";
import type {
  ErpConnector,
  ErpConnectorId,
  ErpOperation,
  InvoicePushRequest,
  InvoicePushResponse,
  OrderPushRequest,
  OrderPushResponse,
  ProductPullRequest,
  ProductPullResponse,
  StockLevelPushRequest,
  StockLevelPushResponse,
  SupplierPullRequest,
  SupplierPullResponse,
} from "./types";

/**
 * Shared offline behaviour. There is deliberately no URL, token, client, or
 * environment lookup here: every method fails before any transport could start.
 */
abstract class OfflineErpStub implements ErpConnector {
  abstract readonly id: ErpConnectorId;
  abstract readonly shape: string;
  readonly status = "OFFLINE_STUB" as const;
  readonly contractVersion = ERP_CONTRACT_VERSION;

  protected fail(operation: ErpOperation): never {
    throw new ErpConnectorUnconfiguredError(this.id, operation);
  }

  async pushOrders(request: OrderPushRequest): Promise<OrderPushResponse> {
    void request;
    return this.fail("PUSH_ORDERS");
  }

  async pushInvoices(request: InvoicePushRequest): Promise<InvoicePushResponse> {
    void request;
    return this.fail("PUSH_INVOICES");
  }

  async pushStockLevels(request: StockLevelPushRequest): Promise<StockLevelPushResponse> {
    void request;
    return this.fail("PUSH_STOCK_LEVELS");
  }

  async pullSuppliers(request: SupplierPullRequest): Promise<SupplierPullResponse> {
    void request;
    return this.fail("PULL_SUPPLIERS");
  }

  async pullProducts(request: ProductPullRequest): Promise<ProductPullResponse> {
    void request;
    return this.fail("PULL_PRODUCTS");
  }
}

/** Offline stub for the Oracle Opera PMS/ERP export shape. */
export class OperaErpStub extends OfflineErpStub {
  readonly id = "OPERA" as const;
  readonly shape = "Oracle Opera PMS/ERP export shape";
}

/** Offline stub for the SAP enterprise ERP export shape. */
export class SapErpStub extends OfflineErpStub {
  readonly id = "SAP" as const;
  readonly shape = "SAP enterprise ERP export shape";
}

export const ERP_CONNECTOR_STUBS: Record<ErpConnectorId, ErpConnector> = {
  OPERA: new OperaErpStub(),
  SAP: new SapErpStub(),
};

export function getErpConnector(id: ErpConnectorId): ErpConnector {
  const connector = ERP_CONNECTOR_STUBS[id];
  if (!connector) {
    throw new Error(`Unknown ERP connector shape: ${String(id)}`);
  }
  return connector;
}
