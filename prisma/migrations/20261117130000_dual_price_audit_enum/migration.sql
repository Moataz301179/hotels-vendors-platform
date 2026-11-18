-- Dual-price factoring gate: audit actions for released/blocked decisions.
-- Additive only — existing audit rows remain unchanged.
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'FACTORING_RELEASED';
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'FACTORING_BLOCKED';