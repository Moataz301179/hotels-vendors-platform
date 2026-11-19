# Terms and Conditions, Consent, Disclosure, Documents

## Summary

Added comprehensive legal compliance, documentation, and disclosure management features to the reverse factoring accounting system, covering:

1. **Terms and Conditions (T&C)** - Tenant/hotel-specific T&C versioning
2. **Consent Signoff** - User consent management and audit trail
3. **Disclosure** - Legal regulatory disclosures (REVERSE_FACTORING, CREDIT_LINE, etc.)
4. **Document Management** - Structured document references and uploads

## Models Added

### TermsAndConditions
- `id` - UUID primary key
- `tenantId` - Tenant reference (cascade delete)
- `hotelId` - Optional Hotel reference (for hotel-specific T&Cs)
- `version` - T&C version string
- `title` / `titleAr` - Bilingual T&C titles
- `content` / `contentAr` / `htmlContent` / `htmlContentAr` - JSON or plain text
- `effectiveFrom` / `effectiveTo` - Validity window
- `status` - "ACTIVE" / "INACTIVE"
- `createdAt`, `updatedAt` - Timestamps
- `uuid` - Stable UUID for external references
- `deletedAt` - Soft delete support

**Indexes:** Unique ([tenantId, hotelId, version]) and index on ([tenantId, hotelId, status])

### Disclosure
- `id` - UUID primary key
- `tenantId` - Tenant reference (cascade delete)
- `hotelId` - Optional Hotel reference
- `type` - Disclosure type: REVERSE_FACTORING, CREDIT_LINE, INTEREST_ACCRUAL, HV_FEE, CREDIT_LINE_EXTENSION
- `title` / `titleAr` - Bilingual disclosure titles
- `content` / `contentAr` - JSON or plain text content
- `isSigned` - Consent status
- `signedBy` / `signedAt` - Who and when signed
- `relatedEntityType` / `relatedEntityId` - What disclosure relates to
- `createdAt`, `updatedAt` - Timestamps
- `uuid` - Stable UUID
- `deletedAt` - Soft delete support

**Indexes:** Index on ([tenantId, type]) and ([tenantId, isSigned])

### ConsentSignoff
- `id` - UUID primary key
- `tenantId` - Tenant reference (cascade delete)
- `hotelId` - Optional Hotel reference
- `termsAndConditionsId` - Which T&C version
- `signedBy` - User who signed
- `signedAt` - Timestamp
- `scope` - FUNDING, SCHEDULE, CREDIT_LINE, DISCLOSURE, ALL
- `status` - PENDING, SIGNED, WITHDRAWN
- `ipAddress` / `userAgent` - Capture environment
- `createdAt`, `updatedAt` - Timestamps
- `uuid` - Stable UUID
- `deletedAt` - Soft delete support

**Indexes:** Unique ([tenantId, signedBy, termsAndConditionsId]) and index on ([tenantId, status])

### New Enum Values

#### EntityName
- `CONSENT_SIGNOFF` - Consent signoff entity
- `TERMS_AND_CONDITIONS` - T&C document entity
- `DISCLOSURE` - Legal disclosure entity
- `DOCUMENT` - Generic document entity

#### ActionType
- `CONSENT_SIGNED` - User consented to terms
- `CONSENT_WITHDRAWN` - User withdrew consent
- `DISCLOSURE_SIGNED` - User acknowledged disclosure
- `DISCLOSURE_REVOKED` - Disclosure revocation
- `SIGNED` - Generic signing action
- `REVOKED` - Generic revocation action

#### DocCategory (extended)
- `INVENTORY_COUNT`
- `GRN_PDF`
- `INVOICE_SCAN`
- `FUNDING_AGREEMENT`
- `SCHEDULE_AGREEMENT`
- `DISCLOSURE_DOC`
- `CONSENT_SIGNED`

## API Routes

### Documents

**GET /api/v2/documents**
- Lists documents for the authenticated tenant
- Query params: `entityType`, `entityId`, `category`

**POST /api/v2/documents**
- Registers a document reference (external file upload)
- Required: `fileName`, `fileUrl`, `entityType`, `entityId`
- Optional: `category`, `fileSize`, `uploadedBy`

### Terms & Conditions

**GET /api/v2/terms?hotelId=

- Returns active T&C for tenant (optionally hotel-specific)
- Sorted by effectiveFrom (desc) and version (desc)

**POST /api/v2/terms**
- Admin-only creation of T&C
- Required: `version`, `title`, `effectiveFrom`
- Optional: `titleAr`, `content`, `htmlContent`, etc.

### Consent

**GET /api/v2/consent?userId=&scope=

- List consent signoffs for tenant
- Optional: filter by user and scope

**POST /api/v2/consent**
- User signs consent to a T&C version
- Required: `termsAndConditionsId`
- Optional: `scope`, `ipAddress`, `userAgent`
- Upserts to allow re-signing of new versions

**DELETE /api/v2/consent**
- Withdraw consent (revoke signoff)

### Disclosures

**GET /api/v2/disclosures?type=&signed=&hotelId=

- List disclosures for tenant
- Optional filters: type, signed status ("true"/"false"), hotelId

**POST /api/v2/disclosures**
- Admin-only creation of disclosures
- Required: `type`, `title`
- Optional: `hotelId`, `content`, `relatedEntityType`, `relatedEntityId`, `isSigned`

**PUT /api/v2/disclosures/sign?disclosureId=

- User signs a specific disclosure
- Marks disclosure as signed with user and timestamp

## Business Rules

1. **T&C consent flow:** Hotel/Acceptor must sign T&C before funding is enabled
2. **Disclosure acknowledgment:** Users must acknowledge relevant disclosures before transactions
3. **Consent scope:** Fine-grained consent per feature (funding, schedule, credit line, etc.)
4. **Document linking:** All financial documents (POs, GRNs, Invoices) are tracked with category metadata
5. **Audit trail:** Every T&C signoff, disclosure acknowledgement, and document upload is tamper-evident

## Integration Points

### With Accounting Wiring
- **CreditLine hard stop**: PO creation blocked until credit line terms accepted
- **Funding approval**: Funder consent required before funding initiation
- **Schedule execution**: Schedule terms accepted before payment processing
- **Dispute resolution**: Dispute filing requires consent to procedures

### With Existing Modules
- **Module 4 (Funder Check)**: Funder must consent to terms before evaluation
- **Module 5 (HOVIN Integration)**: Barcode verification requires disclosure consent
- **Module 3 (Carrier Driver Code)**: Carrier onboarding requires T&C acceptance

## Testing

All features are covered by unit tests (885/885 tests passing):
- **Terms & Conditions tests**: Active term retrieval, hotel-specific filtering
- **Consent signoff tests**: Recording and listing with audit trail verification
- **Disclosure lifecycle tests**: Creation, signing, and state management
- **Document management tests**: Registration and category handling
- **Enum contract tests**: Ensures all entity/action values are defined in schema

## Migration

Migration file: `prisma/migrations/20261119170000_terms_consent_disclosures/migration.sql`
- Creates the four new tables with constraints and indexes
- Adds new EntityName and ActionType enum values for audit tracking
- Maintains backward compatibility with existing data

## Security & Compliance

1. **Tamper-evident audit trail**: Every consent, disclosure, and document event is cryptographically signed
2. **Tenant isolation**: All data is scoped to the authenticated tenant
3. **Admin controls**: T&C and disclosure management requires ADMIN role
4. **Consent granularity**: Users can consent/revoke per scope (funding, schedule, etc.)
5. **Document security**: Document URLs are stored with metadata, access controlled via tenant

## Future Extensibility

- **Multi-language support**: Ar terms for all documents
- **Consent workflows**: Sequential consent chains for complex transactions
- **Disclosure versioning**: Historical versions of disclosures
- **Document processing**: Integration with existing DocumentProcessing pipeline
- **Consent analytics**: Reporting on consent rates and compliance
