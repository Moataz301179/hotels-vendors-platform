---
name: microinteractions
description: State feedback, transitions and motion for HotelsVendors interfaces, from Dan Saffer's Microinteractions. Use when the UI feels dead, changes are abrupt, or users cannot tell whether an action worked.
---
# Microinteractions

After Dan Saffer, *Microinteractions*: trigger → rules → feedback → loops.

1. **Every action answers.** Saving, submitting, failing each produce visible state
   within 100 ms, honest within 1 s.
2. **Never a silent success.** A quiet confirmation beats none.
3. **Motion explains change**, it does not decorate: 120–200 ms, ease-out.
4. **Respect `prefers-reduced-motion`** — the design gates already require this block.
5. **Errors are specific**: what failed, what to do next, and whether data was lost.
6. **No celebratory animation** on operational screens; this is a B2B tool.
7. **Loops end.** Loading states must resolve to success, empty or error — never spin forever.

Applied here: `Notice`, `ScreenState`, the `workspace-status` block, and the
autopilot's severity chips are the vocabulary. Use them rather than inventing new ones.
