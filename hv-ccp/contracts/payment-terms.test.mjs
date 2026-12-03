import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('NET_45 enum and additive migration agree; existing connector terms remain', () => {
  const schema = readFileSync(new URL('../../prisma/schema.prisma', import.meta.url), 'utf8');
  const terms = schema.match(/enum PaymentTermsCode \{([^}]+)\}/)[1];
  for (const term of ['NET_45', 'NET_7', 'NET_15', 'COD']) assert.match(terms, new RegExp(`\\b${term}\\b`));
  const sql = readFileSync(new URL('../../prisma/migrations/20261203000100_payment_terms_net45/migration.sql', import.meta.url), 'utf8');
  assert.equal(sql.trim(), `ALTER TYPE "PaymentTermsCode" ADD VALUE IF NOT EXISTS 'NET_45';`);
});
