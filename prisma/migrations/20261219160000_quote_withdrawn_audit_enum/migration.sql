-- Additive enum expansion: existing audit rows remain unchanged.
-- WITHDRAWN records a supplier's own action of pulling back a still-open
-- submitted quote (app/api/v2/quotes/route.ts DELETE).
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'WITHDRAWN';
