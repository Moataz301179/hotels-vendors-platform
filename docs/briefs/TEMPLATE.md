# Brief: <short title>

## Task

<What must be done, and why. State the user-visible outcome in one or two sentences.>

## Owner

<Owner name, role, and how to reach them. One owner is accountable for this brief.>

## Branch

<Exact branch name. Base it on origin/main at a recorded sha. Push branches only.>

## Worktree

<Absolute worktree path. Do not reuse or overwrite another owner's worktree.>

## Scope

<In scope: files, behaviour, and surfaces this work may change.>

<Out of scope: anything not listed above. Do not expand scope without the owner.>

## Forbidden paths

<Paths this work must never modify. At minimum, list the application and data paths
that are owned by another task, for example app/, components/, lib/, prisma/, mobile/.>

## Standing rules

- No fee, commission, rate or tier wording on hotel-facing surfaces; the only fee is
  the 1.00 percent supplier-only fee.
- Palette only #0A090C, #0A7517, #DAD8D8, #473F50; never blue or indigo.
- Never name or compare HotelsVendors with another platform.
- No invented dates, facts or claims.
- The reviewer must not be the builder.
- Push branches only; never force-push; never merge to main without the integrator.
- No secrets in briefs, docs or messages.
- Back up before edits.
- Deletes only by exact path with the owner's quoted instruction.

## Deliverable

<Exact files or artefacts to produce, including the report file path.>

## Verification

<Commands to run, expected output, and the checks that prove the deliverable works.
Include the repo's own checks (for example npx tsc --noEmit and npm test) when available.>

## Report format

<How the builder must report: per item DONE or BLOCKED, files added or changed,
verification command and output, anything not verified, and the commit hashes.
State that success must not be claimed from an exit code alone.>
