# Solver Demo — Storyboard

**Deliverable 1 / HotelsVendors**  
**Owner seat:** Lauren (AR Manager) · **Team:** data-visualization-engineer (motion), image-prompt-engineer (frames), ui-designer (visual coherence), frontend-developer (buildability), technical-writer (EN/AR)

## Format and surfaces

| Surface | Use | Duration | Audio | Legibility rule | Caption/text rule |
|---|---|---:|---|---|---|
| WhatsApp (sales send) | Self-contained clip sent to hotel decision maker | 35–45 s | Sound off | Readable on phone at arm's length; minimum on-screen text size equivalent to 28 px at 1080×1920 safe area | Burned-in captions, Arabic primary above English secondary; no voiceover dependency |
| Meeting room | Sales conversation; presenter pauses at proof/approval beats | 45–55 s | Sound off default; presenter narrates | Readable from back of small meeting room on 1080p display | Same caption hierarchy; pause points marked in storyboard |
| Homepage embed | Marketing context after hero; supports replay and reduced motion | 30–45 s auto-loop-safe segment + static end card | Muted by default | Readable at desktop and mobile embed widths; no text inside small moving objects | Captions/subtitles available; static poster frame carries Arabic headline |

**Primary language:** Arabic first, English second, in every frame, caption, and on-screen label.  
**RTL:** Every scene has an RTL layout note. The Arabic line is right-aligned/top in Arabic-primary layouts; English sits below or left as secondary. Icons/arrows mirror in RTL; progress and time direction remain left-to-right only for explicit timecode metadata, never for narrative flow.

## Artifact rule (binding)

No number is hardcoded in design, copy, animation, or frame asset. Every figure is read at runtime from `docs/design/solver-demo/run-artifact.sample.json` (recorded run). The storyboard and frames use `{{field.path}}` placeholders. Replacing the recording changes the demo without any design edit.

## Binding presentation principles

1. **No algorithm.** Show the decision plus one plain reason per line: cheapest landed cost inside the lead time; supplier has credit headroom; delivery consolidated.
2. **Show the tension.** Budget cap, credit limits, lead times, two orders merging into one truck, and one line refused for arriving late. The refusal is the honesty beat.
3. **Show the proof.** One cost figure, then certificate and gap as a proof strip: “proven within about {{certificate.gap_display}} of the best possible” where `certificate.gap_display` is derived at runtime from `artifact.certificate.gap` (see spec contract). The figure always comes from artifact fields, never written into the design.
4. **No AI theatre.** No 3D brain, no neural nodes, no flying numbers, no thinking spinner.

## Scene sequence

| Scene | Beat | Duration | What moves | Viewer understands | EN on-screen text | AR on-screen text (primary) | RTL/layout note |
|---:|---|---:|---|---|---|---|---|
| S0 | Opening context | 0:00–0:03 | Static/poster fade-in; subtle paper-texture settle (no motion in reduced-motion). | This is a hotel procurement decision, shown as a sample recording. | `Sample recording` / `{{meta.hotels}} hotels · {{meta.skus}} SKUs · {{meta.periods}} periods` | `تسجيل توضيحي` / `{{meta.hotels}} فنادق · {{meta.skus}} أصناف · {{meta.periods}} فترات` | Full-bleed dark heading band top; Arabic headline right-aligned; English below. Sample badge mirrored to top-inline-start in RTL. |
| S1 | Inputs go in | 0:03–0:10 | Demand cards slide in from start edge; verified offer cards slide in from opposite edge; constraint chips (budget cap, credit limit, lead time, delivery window) snap into a visible “rules” rail. All motion is a data-ingest transition, not decoration. | The hotel group’s needs and verified offers enter one decision, with real limits visible. | `Demand in` `Verified offers in` `Budget cap · Credit limit · Lead time` | `دخل الطلب` `عروض موثّقة واردة` `سقف الميزانية · حد الائتمان · مهلة التسليم` | In RTL, demand enters from right, offers from left; rules rail sits on right. Cards use right-aligned Arabic labels; English secondary left/below. |
| S2 | Tension/resolution | 0:10–0:22 | Allocation lines animate from demand rows to selected verified-supplier cards. Two compatible orders merge into one truck icon before dispatch. One late line moves to a “Refused” lane with a plain reason. | The plan resolves tradeoffs: cost, credit, lead time, consolidation. A late line is refused rather than guessed. | `Cheapest landed cost inside the lead time` / `Supplier has credit headroom` / `Delivery consolidated` / `Refused: arrives after required date` | `أقل تكلفة واصلة ضمن مهلة التسليم` / `لدى المورد سقف ائتماني متاح` / `تم دمج التسليم` / `مرفوض: يصل بعد التاريخ المطلوب` | Allocation flow mirrors in RTL (source right, selected offer left-center). Refusal lane anchored to bottom with red-amber semantic border only; text right-aligned Arabic. |
| S3 | Certificate/proof | 0:22–0:32 | Cost figure counter resolves by reading `artifact.objective_egp` (animated count is a value reveal, not a flying number effect). Proof strip draws left-to-right as verification fill; gap marker lands at `{{certificate.gap_display}}`. Verdict badge stamps from `artifact.certificate.verdict`. | The decision is not just a suggestion; it has a verifiable proof and a measured gap. | `Plan cost {{artifact.objective_egp}}` / `Certificate {{artifact.certificate.verdict}}` / `Proven within about {{certificate.gap_display}} of the best possible` / `{{artifact.certificate.violation_count}} violations` | `تكلفة الخطة {{artifact.objective_egp}}` / `الشهادة {{artifact.certificate.verdict}}` / `مثبت ضمن نحو {{certificate.gap_display}} من أفضل تكلفة ممكنة` / `{{artifact.certificate.violation_count}} مخالفات` | Proof strip fill direction stays LTR as a meter convention but labeled bilingually; Arabic label above strip right-aligned. Verdict stamp placed inline-start. |
| S4 | Named approval | 0:32–0:40 | Exact summary panel slides up; approver identity resolves as named role/person placeholder; Approve/Reject buttons appear. No automatic approval animation. | A named human sees the exact summary and decides. | `Exact summary` / `Approver: {{approval.approver_name}}` / `Approve` / `Reject` | `ملخص دقيق` / `المعتمِد: {{approval.approver_name}}` / `اعتماد` / `رفض` | Summary rows right-aligned in Arabic with field labels; action buttons mirror order (Reject/Approve visual placement per locale convention documented in spec, but labels remain explicit). |
| S5 | Audit trail | 0:40–0:46 | Append-only audit entries stack downward; each new entry gets a timestamp and event type from artifact/audit contract. No entry disappears. | Every step is recorded; the record is append-only. | `Audit trail` / `Append-only record` | `سجل تدقيق` / `سجل يُضاف إليه ولا يُعدَّل` | Vertical list; newest entry highlighted briefly then becomes normal. Arabic event text right-aligned; monospace hash/id fragments remain LTR. |
| S6 | Personalization / close | 0:46–0:52 | The same summary card morphs into a personalization slot: hotel name/spend/suppliers become labeled fields. End card holds on WhatsApp-safe frame. | In a meeting, this same clip becomes the hotel’s case by filling their fields. | `Your hotel` / `Annual spend: {{personalization.annual_spend}}` / `Suppliers: {{personalization.supplier_count}}` / `Prepared for {{personalization.hotel_name}}` | `فندقك` / `الإنفاق السنوي: {{personalization.annual_spend}}` / `الموردون: {{personalization.supplier_count}}` / `مُعدّ لـ {{personalization.hotel_name}}` | Personalization fields are large, high-contrast, right-aligned Arabic labels with LTR/value placeholders as needed. End card keeps Sample badge unless personalized recording is used. |

## Optional refusal beat (integrated)

The refusal beat is mandatory inside S2, not a separate optional tail. It uses `diagnostics.notes` / blocker-code contract when present in runtime data; for the recorded sample, the storyboard shows the refusal pattern as a labeled field-driven state: `{{refusal.reason_code}}` / `{{refusal.reason_text}}`. If no refusal exists, the slot collapses and timing redistributes to S2 allocation lines; the honesty principle remains documented.

## Reduced motion

For `prefers-reduced-motion`: no sliding/counting/merging animation. Scenes become static frames with a 1–2s crossfade maximum. Proof strip appears fully rendered with marker. Audit entries appear as complete list. All meaning remains available in static captions.

## Sound-off readability checklist

- Arabic caption line >= 40 px equivalent at 1080×1920; English secondary >= 28 px.
- Max two caption lines on screen at once.
- No text over busy imagery; captions sit on dark heading band or solid paper panel.
- All numeric values rendered in tabular figures with sufficient contrast.

## Personalization slot rule

The end card never shows a fixed hotel name, spend, or supplier count. It displays only field labels and `{{personalization.*}}` placeholders. Sales/operator replaces the recording input before sending/meeting; design remains unchanged.
