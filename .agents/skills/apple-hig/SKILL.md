---
name: apple-hig
description: iOS interaction and layout rules for HOVIN, from Apple's Human Interface Guidelines. Use when a mobile screen feels off, targets are too small, gestures are unclear, or the app must pass App Store review.
---
# Apple HIG — what this app must obey

1. **44×44 pt minimum touch target**; 8pt spacing grid.
2. **Safe areas respected**; nothing under the notch or home indicator.
3. **One primary action per screen.** Destructive actions are separated and confirmed.
4. **Content first**: chrome recedes; no decorative gradients behind text.
5. **Feedback within 100 ms** of any tap; if work takes longer, show progress.
6. **Dynamic Type**: never hard-code a font size that ignores scaling; allow 1.5×.
7. **Dark mode is a first-class appearance**, not an inverted light mode.
8. **In-app account deletion** is required (5.1.1(v)) — implemented at `DELETE /api/v2/me`.
9. **Privacy strings must be truthful** and match what the app actually touches.

HOVIN palette is fixed (purple/black/ivory). Apple review judges clarity, not taste.
