# UI Design System

The interface follows a **ceremonial editorial** design language — the digital
equivalent of an awards ceremony programme: warm paper, a broadsheet masthead,
high-contrast serif headlines, hairline rules, and a single disciplined gold accent
reserved for actions and state. It was built with the Hallmark anti-slop method:
no stock imagery, no decorative gradients, no template hero — typography and
structure carry the brand.

```
/* Hallmark · genre: editorial · macrostructure: Catalogue · theme: Atelier (constructed,
   warm-gold oklch(62% 0.13 80)) · enrichment: none · nav: N6 Newspaper masthead ·
   footer: Ft1 Mast-headed · admin surface: N3 side rail · motion: default-off */
```

## Surfaces

| Surface | Design |
| --- | --- |
| **Customer app** | Newspaper masthead (N6): thin issue line in small caps — “The 2026 Honours · IdiaOne Network” — centred `OCAI Awards` wordmark in Fraunces, inline link row, double rule beneath. The awards page is a **catalogue**: an inventory header with a live count, search + age-group filter, and a uniform grid of award cards. |
| **Nomination form** | Single column, generous measure, labels above inputs, the guardian section appearing only for the `8–17` age group with a quiet rule and a small caps label. |
| **My nominations** | Ledger rows: mono nomination ID, award title, nominee, date, status chip. Hairline rules, no card boxes. |
| **Admin console** | Deliberately a different register: a side rail (N3) with the programme wordmark small and rotated at the top, dashboards as tabular stat strips (T4), data tables with hairline rules, detail in native `<dialog>` modals. |

## Tokens (`client/src/styles/tokens.css`)

Every colour in the app is a named token; the app CSS never inlines a raw value.

| Token | Value | Role |
| --- | --- | --- |
| `--color-paper` | `oklch(97.5% 0.008 84)` | base surface — warm, never `#fff` |
| `--color-paper-2` | `oklch(95% 0.011 82)` | raised surface / input hover |
| `--color-rule` | `oklch(86% 0.012 82)` | hairline rules |
| `--color-rule-2` | `oklch(74% 0.013 80)` | input borders |
| `--color-neutral` | `oklch(52% 0.02 78)` | secondary text |
| `--color-ink` | `oklch(23% 0.02 76)` | primary text — warm near-black |
| `--color-accent` | `oklch(62% 0.13 80)` | **gold** — links, active states, primary CTA text/border, status accents |
| `--color-accent-ink` | `oklch(99% 0.01 84)` | text on accent fills (contrast-verified) |
| `--color-focus` | `oklch(58% 0.14 75)` | focus rings, ≥3:1 everywhere |
| `--color-success` / `--color-error` | green `oklch(55% 0.12 150)` / red `oklch(52% 0.18 25)` | acceptance / rejection — always paired with an icon + text, never colour alone |

Spacing is a 4-pt scale (`--space-2xs`…`--space-4xl`); type is a 1.25 ratio scale with a
clamped display size; easings and durations are tokenised (`--ease-out`, `--dur-short`…).

## Typography

| Role | Face | Notes |
| --- | --- | --- |
| Display / headings / masthead wordmark | **Fraunces** (Google, variable, optical sizes) | roman only — weight (300/600) carries hierarchy, never italic |
| Body / UI | **IBM Plex Sans** | workhorse sans, 45–75 ch measure |
| Outlier — nomination IDs, tabular figures | **Geist Mono** | one role: reference identifiers and data numerals (`font-variant-numeric: tabular-nums`) |

## Motion

Editorial genre = motion default-off. The interface ships:

- instant focus rings (never animated in), 2px `--color-focus` with 2px offset
- button press feedback — `translateY(1px)`, 100ms, exponential ease-out
- input focus — background/border colour shift only, no layout shift (constant 1px border)
- `prefers-reduced-motion: reduce` honoured globally

No scroll-triggered reveals, no hover lifts on cards, no animated gradients, no
celebratory toasts — success is visible in the ledger, so it stays silent.

## Accessibility

- WCAG AA contrast on every text pair (warm ink on paper ≈ 11:1; accent-on-paper ≥ 4.6:1)
- status always pairs colour with a glyph and a word (✓ Accepted / ✗ Rejected / ◔ Pending)
- labels above inputs, errors announced via `aria-describedby` + `aria-invalid`
- hit targets ≥ 44px on every control; `:focus-visible` rings on everything interactive
- modals use native `<dialog>` (focus trap + Escape + `::backdrop`)
- responsive floor: verified at 320 / 375 / 414 / 768 px — `overflow-x: clip` on the root,
  no horizontal scroll, tables collapse to stacked rows below the layout breakpoint

## Copy voice

Ceremonial, specific, no startup clichés: the catalogue header reads
“The 2026 honours. **6 categories**, open for nomination.” Buttons carry verbs
(“Nominate now”, “Sign in”, “Create category”); errors are instructions
(“Choose a different category — you have already nominated in two.”).
