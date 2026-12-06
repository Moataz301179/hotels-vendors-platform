# Supplier credit line lane: production residue and test-data notes

Lane branch: `feat/supplier-wizard-on-release-20261206`.
Written 2026-12-06 after the first end-to-end walk of the supplier credit-line
wizard on production and the cleanup that followed.

## Known residue from the 2026-12-06 test walk (leave in place)

The walk created a workspace, walked all six steps, and left a
MEMBER_CONFIRMED_APP readiness check with an approval screenshot. Everything
the walk created was deleted from production on 2026-12-06 except two things,
deliberately:

1. **The Tenant row `cmxbqm4590000creo3j4tdpqe`** ("ZZ TEST - INSTINCT LANE
   20261206 (delete me)") and **its 8 AuditLog rows**.
   Why: `AuditLog."tenantId"` is a foreign key to `Tenant` with
   `ON DELETE CASCADE`, and `AuditLog` carries the trigger
   `hv_reject_audit_mutation`, which raises on every UPDATE and DELETE with no
   exemption. Deleting the tenant therefore cascades into the audit rows and
   the whole transaction aborts.
   Decision (owner, 2026-12-06): leave both. Do **not** disable the trigger,
   not even for one transaction. The append-only guard on the audit trail is
   worth more than a tidy table, and the row is not reachable from any operator
   surface: the admin credit queue reads FunderReadinessCheck, and that table is
   empty for this tenant.
   State after cleanup: tenant row 1, audit rows 8, users 0, suppliers 0,
   roles 0, documents 0, evidence files 0, readiness checks 0.

2. **The Clerk identity `z5rt56@mail.instinct.com`** (Clerk user
   `user_3N66ZQDriTu9nBGYQgqXEwDIcPH`).
   Why: the database row is gone, but the sign-in account lives in Clerk and
   there is no Clerk dashboard credential on the box. Removing it needs a
   dashboard delete. Decision (owner, 2026-12-06): leave it; the address is one
   we control.

If either of these is rediscovered later, it is this residue, not a new
leak. Do not "tidy" it by disabling the audit trigger.

## Evidence and document storage

Uploaded evidence does not live in the database (Prisma cannot round-trip
`bytea`). `FunderEvidenceFile.storagePath` points into
`/srv/hv-evidence/<tenantId>/`. Deleting the row does not delete the file;
the tenant directory must be removed separately. Both files for this walk
(one recorded upload plus one superseded attempt with the same sha256) were
removed with the directory.

## The test-identity guard does not stop this

`lib/v2-test-identity.ts` refuses an onboarding submission only when it looks
like test data **and** the signed-in account is not a recognised test identity
(`mail.instinct.com`, `example.test`, `test.hotelsvendors.com`). The walk used a
recognised test identity, so the guard allowed it. The guard stops test data
written through a real account; it does nothing to keep a test account's
workspace out of production.

End state wanted (owner, 2026-12-06): refuse recognised test identities in
production outright, or mark such a workspace so it never appears in an
operator queue. Parked until after the homepage deploy, because refusing test
identities mid-review could lock a test flow out while it is being used.

## Pre-existing test rows in production (not from this lane, not cleaned)

Found while sweeping for test identities on 2026-12-06. None of these were
touched:

- Test tenants created 2026-10-20: `Hotel Test Alpha`
  (`cmvfzflqr001ycr5gtcxb1dn5`), `Supplier Test Beta`
  (`cmvfzfnij0025cr5gtt4nu15u`), `Factoring Test Gamma`
  (`cmvfzfp8f002ccr5g8ol4f74t`). Plus the `it-hotel-*`, `it-supplier-*` and
  `it-platform-*` fixtures created 2026-10-17.
- Test users, all ACTIVE: five `it-*@example.test` accounts,
  `hotel-test@`, `supplier-test@`, `factoring-test@` and
  `admin-test@test.hotelsvendors.com`.
- Test supplier `Supplier Test Beta`, tax ID `TEST-000-002`.
- Two of the four `platformRole = ADMIN` accounts in production are test
  fixtures: `it-admin-743b47180ca84306b40461e9f009acc4@example.test` and
  `admin-test@test.hotelsvendors.com`. Neither can authenticate: neither has a
  Clerk identity, and `getActor` refuses an unbound row (`clerkUserId` null)
  whose `platformRole` is not HOTEL or SUPPLIER. They are inert rows, not an
  open door, but they should not sit in the admin list.

## Deploy guard

`assemble-release.sh` now builds by default, stamps `.next/HV_BUILD_SHA` with the
commit the build came from, and refuses to package a build whose stamp does not
match `--sha`. Exit 4, loudly, before any files are copied.

## Disk hygiene after deploys (standing rule)

After every deploy on this box, prune `/var/www/hv-out` to the live release plus
one previous, and nothing more. Before deleting any release directory, check
that it is not the live one, not the deep rollback, not a symlink, not any pm2
process's `pm_cwd` or `pm_exec_path`, that no process has its working directory
inside it, that no process argv mentions it, and that no symlink in
`/var/www /etc /usr/local /root /home /srv` targets it. Each release directory
is about 445MB, so three left behind fill a gigabyte.

State after the first cleanup on 2026-12-06: `/var/www/hv-out` holds only the
live release; `/var/www/hv-releases` holds the deep rollback and the two
untouched older releases. Free space went from 7.0G to 9.1G.

Known leftover: the pm2 entry `hv-next-check` still points its working directory
and script at `/var/www/hv-releases/github-f5ee6064...`, a release that no
longer exists. It shows as online with no pid and last logged on port 3011. It
serves nothing; the entry should be removed when someone is happy to touch pm2.

## Getting back into the box after a sandbox rebuild

The host credential for this lane lives only inside the lane's sandboxes. It is
not in a secret store, so a rebuild from a clean base image loses it. Recorded
here so recovery is a procedure, not a hunt.

The box
- Host: hotelsvendors.com, which resolves to 187.77.181.3 (hostname `mail`,
  Debian, root login by key only, port 22). The old 3.141.122.14 no longer
  accepts ssh; that address is the Neon database host.
- Login: `ssh -i <private key> root@hotelsvendors.com`

The credential as it exists today
- Private key in the sandbox at `/home/sandbox/.ssh/hv_vps_ed25519`, mode 600,
  419 bytes, in both of this lane's boxes from the same snapshot.
- Fingerprint `SHA256:YKbKMqbcQEJNByB6w0MEtNFR+0cUXv16qxTK8JZ62Ds`, type ED25519,
  comment `instinct-wizard-lane-20261205`.
- The public half is line 88 of `/root/.ssh/authorized_keys` on the box, exactly:
  `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAID+NaxfMnHCL6xo2RzfrzGJv2/rQT/KIkqJKXlwAdzJv instinct-wizard-lane-20261205`

Ways back in, in order of preference
1. If the sandbox is rebuilt from this lane's snapshot, the key comes back with
   it and nothing needs doing.
2. If it is rebuilt clean, someone who already holds one of the other authorised
   keys appends a new public key to `/root/.ssh/authorized_keys`. The other
   entries on the box are lines 3-5 `hotels-vendors-deploy-20260503` and lines
   83-84 `instinct-task-agent-hv-vps`; the private halves of those are held
   outside this lane, so ask rather than assume.
3. Failing both, the key has to be reissued by whoever administers the host,
   which means asking Mozi for a new one. That is the outcome to avoid.

What a fresh lane needs to be given to get in: the private key material at the
path above (or a new keypair with its public half appended to authorized_keys),
and a seeded known_hosts for hotelsvendors.com, because the box is reached by
hostname and the first connection otherwise prompts.
