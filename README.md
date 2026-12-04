# HotelsVendors

Hospitality sourcing and procurement platform. Repository-owned context for
product rules, release state, and handovers lives in `AGENTS.md` and `docs/`.

## Builder self-verification

A builder must never report success on an exit code alone. Exit code 0 only means
a command ran to completion; it does not prove that the commit exists, that the
report was written, that forbidden paths were left alone, or that the output is
truthful. Always inspect the branch, the artefact, and the actual command output.

Run the deliverable check before claiming a task is done:

```bash
node scripts/verify-deliverable.mjs --branch <branch> --report <report-path>
```

It fails when the branch has no commits ahead of its base, the report is missing
or empty, or the branch touched a forbidden path. Treat each FAIL line as the
specific missing item, not as something to talk around.
