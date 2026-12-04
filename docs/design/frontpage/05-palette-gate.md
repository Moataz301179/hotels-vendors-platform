# 05 Palette Gate — `home-hero-portfolio.module.css`

Honest list of hex values actually present in `components/marketing/home-hero-portfolio.module.css` (grep-extracted), mapped to the slide pairings they serve.

## Hex values present

| Hex | Role / where used | Slide pairing |
|---|---|---|
| `#251F27` | `--ink`: primary text, borders, primary CTA fill, dark cover/exec header background, active property tab, held/variance emphasis, gate borders | **Slide A (receiving):** near-black cards/header band behind serif heading; **Slide B (approve):** near-black buttons and active tab |
| `#6B5D6B` | `--muted`/`--soft`: secondary text, muted labels, hover on primary CTA | Both slides: muted/secondary ink on warm grounds |
| `#D9D0C1` | `--line`/`--rule`: borders, rules, dividers, focus outline, exec badge/input borders, active-tab inset shadow | **Slide A:** cream/paper panel rules; **Slide B:** beige/canvas borders and rules |
| `#DCD6CA` | `.stage` background | **Slide B (approve):** beige canvas behind the executive decision view |
| `#EFEAE1` | `--paper`: hero/card paper ground, scroll hint/header text on dark, ribbon background, primary CTA text, held pill text | **Slide A:** cream panel/paper ground; **Slide B:** cream card surfaces and text on near-black controls |
| `#F6F2EA` | `--sheet`: secondary surfaces, sample top, property hover, selected row, approval bar, panel backgrounds | **Slide A:** cream panel/sheet surfaces; **Slide B:** cream cards/sheets on beige canvas |

## Slide pairing summary

- **Slide A — receiving:** plum/near-black band behind serif heading (`#251F27` exec header/cover with `#EFEAE1`/`#D9D0C1` text), cream panel (`#EFEAE1`/`#F6F2EA`), near-black cards/controls (`#251F27`).
- **Slide B — approve:** beige canvas (`#DCD6CA` stage), cream cards (`#F6F2EA`/`#EFEAE1`), near-black buttons and active tab (`#251F27` fill/border, `#EFEAE1` text).

## Notes

- Values are taken directly from `home-hero-portfolio.module.css`; no other files were changed for this gate.
- The file also contains `rgba(...)`/gradient/shadow values for scrim and shadow depth; this gate lists hex tokens/values as requested.
