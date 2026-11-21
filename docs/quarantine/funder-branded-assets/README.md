# Quarantined funder-branded assets

These files (`oliv-logo.png`, `oliv-logo-white.png`, `oliv-qr.svg`) were tracked in
`public/`, which served them to anonymous visitors. They were moved here, not
deleted, so existing work is preserved.

Reason: the platform discloses funder identity only after explicit, consented
handoff at the authorized stage (AGENTS.md marketplace boundary; security VETO
S4; fintech referral-only ruling). No active source references these assets.

Do not move them back into `public/` or any client bundle without an explicit
owner + CRO authorized-stage disclosure ruling. This move is reversible with
`git mv`.
