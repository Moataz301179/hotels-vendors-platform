# Verifier re-audit fixes (same branch fix/transaction-path-20261208)

B1 tax flag: the HOTEL ROW tax ID is the gate (user decision). Pending path allows a PENDING tenant whose
hotel row has a taxId, denies when the hotel row has none, regardless of tenant taxId. Do not require tenant
taxId on pending path. Scope the relaxation to HOTEL role.
B2 concurrent submits: re-read the user row inside the transaction AFTER the advisory lock (like the hotel
branch uses tx.hotel.findFirst); current check reads a pre-transaction snapshot.
GAP: no test sets HV_ALLOW_PENDING_TENANT_REQUESTS. Add route-level tests for both flag states + p0 test
for the funder-accounts route.
Also: OWNER role string with roleId pointing elsewhere not recognised as existing owner (second owner
possible); onboarding route carries a duplicate copy of the same five permissions (can drift from owner-role
module); guard requires company row to exist so a deleted company lets a second one through.
No merge until re-audit.

## Next on this branch, after the tests
Funder readiness lane code fixes (patches held by agent-01M99QVNMFNMNC6V3PM0EWJ79M, main to relay):
- components/v2/readiness-wizard.tsx:214 consent step returns early when no check exists, so the
  selection route 409s every hotel (app/api/v2/funding/order-assignment/route.ts:92-97).
- a READY_TO_APPLY record cannot be provisioned.
- cover the 409 case with a test. Commercial side stays out of the code.
