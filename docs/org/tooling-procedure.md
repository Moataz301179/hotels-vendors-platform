# Tooling Procedure

**Owner:** Lauren (AR Manager)  
**Status:** Proposal/operating procedure - staged docs only; nothing installed.

## Procedure
1. **Search (department heads, read-only)**: Every department head may SEARCH GitHub (read-only browsing/search) for skills/tools/dependencies/libraries their team needs. No download, install, clone, or run.
2. **Request**: Each find is recorded using `docs/org/templates/tool-request.md` and queued in the department queue. The request is a proposal only.
3. **R&D technical validation**: R&D reviews licence, maintenance/activity, code, fit for HV, and risk. R&D reads code/dependencies as evidence; no install.
4. **R&D verdict to Mozi**: R&D returns ONE verdict to Mozi: `APPROVED`, `BETTER ALTERNATIVE FOUND` (name it), or `REJECTED`, with evidence (links, licence, last commit date, what was read). Use `docs/org/templates/tool-verdict.md`.
5. **Security second check**: Data Security and Cyber Security does a SECOND CHECK on code and dependencies before any install. Security is read-only/advisory; no credential access, no secret handling.
6. **Approval inbox**: Verdict goes through `docs/org/approval-inbox.md` and waits for Mozi. Approval-gated work does not block other work.
7. **Install gate**: NOTHING installed/downloaded/cloned/run until Mozi says yes. No paid tools/keys without Mozi's yes.

## Boundaries
- No deploy, no push, no send, no spend, no outreach/contact without Mozi's explicit yes.
- No production change. No secrets. No credentials/tokens/personal data in docs.
- Finance and Security agents are read-only and advisory.
