// Create model SupplierStock for supplier stock uploads (supplier-scoped, tenant-isolated)

model SupplierStock {
  id          String   @id @default(cuid())
  tenantId    String
  supplierId  String
  productId   String?
  sku         String
  barcode     String?
  gtin        String?
  supplierSku String
  unspsc      String?
  quantity    Int
  unitOfMeasure String
  location    String?
  remarks     String?
  source      String   @default("EXCEL")
  status      String   @default("VERIFIED")
  capturedAt  DateTime @default(now())
  deletedAt   DateTime?

  supplier Supplier @relation(fields: [supplierId], references: [id], onDelete: Cascade)
  product  Product? @relation(fields: [productId], references: [id], onDelete: Cascade)
  tenant   Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, supplierSku])
  @@index([tenantId, supplierId])
  @@index([tenantId, sku])
  @@index([deletedAt])
}
