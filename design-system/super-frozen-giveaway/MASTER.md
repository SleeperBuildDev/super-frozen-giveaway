# Design System Master File — Super FROZEN TEAM Midnight Giveaway

> **LOGIC:** Adapted from UI/UX Pro Max (`--variance 8 --motion 9 --density 4`) to the official **CRYO-BREACH // OBSIDIAN ICE & CRIMSON ALERT** visual identity extracted from the real `Super FROZEN TEAM` logo and animated sticker.
> Built **Mobile-First (`390×844` Telegram In-App WebView)**, scaling cleanly to Desktop (`1440×900`).

---

**Project:** Super FROZEN TEAM — Midnight Giveaway (4 Winners · Each Chooses 3M Telegram Premium OR Telegram Collectible NFT)  
**Category:** Interactive 3D Cryo-Clash Live Arena & Pre-Loaded 22-Operative Top-4 Draw  
**Design Dials:** Variance 8/10 (Sharp Cyber-Tactical Asymmetric) | Motion 9/10 (Cinematic GSAP + WebGL) | Density 4/10 (Unobstructed 3D Center Stage)

---

## Global Rules

### Color Palette (Cryo-Obsidian Ice & Breach Crimson)

> **STRICT RULE:** ZERO gold/yellow, ZERO plain flat white or light-grey backgrounds anywhere. Every surface sits inside deep cryo-obsidian void with luminous ice-cyan hairlines and breach-crimson tactical corner accents.

| Role | Value | CSS Variable | Usage |
|------|-------|--------------|-------|
| Canvas Void | `#04060D` | `--color-void` | Root viewport, WebGL abyss backdrop |
| Abyssal Plum Shadow | `#0A0610` | `--color-abyss` | Radial crimson-shadow vignette depth |
| Deep Surface | `#080C16` | `--color-surface` | Modals, drawers, elevated tactical cards |
| Raised Surface | `#0E1526` | `--color-surface-raised` | Inputs, selectable prize cards, chip surfaces |
| Frosted Glacial Glass | `rgba(8, 12, 22, 0.78)` | `--color-glass` | HeaderBar, CountdownHUD, SquadDock |
| Cryo Hairline | `rgba(34, 236, 255, 0.24)` | `--color-hairline-cyan` | Primary architectural glass borders |
| Crimson Alert Hairline | `rgba(255, 26, 53, 0.45)` | `--color-hairline-crimson` | Final clash, danger/hyperdrive frames, corner ticks |
| Breach Crimson | `#FF1A35` | `--color-crimson` | Primary alert accent, founder rings, hyperdrive surge |
| Deep Breach Red | `#E00A24` | `--color-crimson-deep` | Primary CTA gradient anchor |
| Cryo Ice-Cyan | `#22ECFF` | `--color-cyan` | Tactical focus, active tabs, admin halos, progress rail |
| Electric Frost | `#00C8FF` | `--color-cyan-deep` | Secondary gradient & luminous glow |
| Frost Platinum | `#F2F8FF` | `--color-ink` | Primary headings & countdown numerals (>17:1 contrast) |
| Steel Mist | `#94A3B8` | `--color-ink-muted` | Supporting labels & metadata (>=7.2:1 contrast on `#080C16`) |
| On Cyan Ink | `#04060D` | `--color-on-cyan` | High-contrast ink on `#22ECFF` fills |
| On Crimson Ink | `#FFFFFF` | `--color-on-crimson` | High-contrast ink on `#E00A24` fills |

---

### Typography (Strict Bilingual EN + Myanmar)

#### English (`[data-lang="en"]`)
- **Display & Tactical Headers:** `'Chakra Petch', 'Rajdhani', sans-serif` (600, 700)
- **Subheads & Arena Labels:** `'Rajdhani', 'Space Grotesk', sans-serif` (500, 600, 700)
- **UI & Body:** `'Space Grotesk', sans-serif` (400, 500, 600)
- **Countdown, Peer IDs & SHA-256 Hashes:** `'JetBrains Mono', monospace` (600, 700) with `font-variant-numeric: tabular-nums`

#### Burmese / Myanmar (`[data-lang="my"]`)
- **Display Headings:** `'MyanmarSquare', 'Pyidaungsu', sans-serif` (`/super-frozen-giveaway/fonts/myanmarsquare.woff2`)
- **Accent / Motto:** `'MyanmarPhetsot', 'Pyidaungsu', sans-serif` (`/super-frozen-giveaway/fonts/myanmarphetsot.woff2`)
- **Body & Controls:** `'Pyidaungsu', sans-serif` (`/super-frozen-giveaway/fonts/pyidaungsu.woff2`)
- **NON-NEGOTIABLE BURMESE RULES:**
  1. `letter-spacing: 0 !important` on ALL Burmese text elements.
  2. Generous `line-height: 1.55+` on headings and `1.8` on body copy.
  3. Zero clipping of Myanmar stacked sub-consonants or vowels.

---

### Authentic Animated Brand Media (`emoji_loop_rule`)

- **Inline Squad Animated Emoji (`assets/super-frozen-emoji.webp`)**: `100×100` transparent animated WebP (90 frames, plays automatically on iOS Safari, Android Chrome & Telegram WebView). Displayed inline beside **`Super FROZEN TEAM`** in `HeaderBar`, inside `MemberCard`, and beside the squad crest in `WinnerOverlay`.
- **Animated Group Sticker (`assets/super-frozen-sticker.webp`)**: `256×256` transparent animated WebP. Featured prominently in `WinnerOverlay` Coronation Card and `FairnessModal`.
- **22 Real Teammate Profile Pictures (`avatars/<slug>.webp`)**: Displayed inside `SquadDock` swipeable chips, `MemberCard`, `WinnerOverlay` 1v1 VS avatars, Coronation quad frame, and live 3D fighter balls.

---

### Spatial Architecture (Mobile-First `390×844` -> Desktop `1440×900`)

- **Viewport Lock:** `100dvh`, `0px` horizontal overflow, safe-area inset aware (`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`).
- **Architectural Cyber Chamfer:** Subtle clipped tactical corners (`clip-path` / corner bracket ticks in `#FF1A35` & `#22ECFF`) visually differentiating `Super FROZEN TEAM` from soft rounded SaaS cards.
- **Unobstructed 3D Center:** Top `HeaderBar` (`~54px`) + `CountdownHUD` (`~78px`) and Bottom `SquadDock` (`~136px`) preserve `~520px+` of clear center stage on `390×844` for the 3D Cryo-Breach Core and 25 real-photo fighter balls.

---

## Pre-Delivery Checklist

- [x] ZERO gold/yellow, ZERO plain flat white or light-grey backgrounds
- [x] ZERO Unicode emojis as UI icons (100% Lucide SVG icons; authentic brand animated WebPs used as brand artwork)
- [x] `cursor-pointer` + visible `#22ECFF` focus rings on all interactive elements
- [x] `min-h-[44px]` touch targets and `16px` search input font size for iOS/Telegram WebView
- [x] Contrast >= 4.5:1 across all text and muted steel labels
- [x] Bilingual EN + Burmese (`letter-spacing: 0 !important`, generous line-heights, self-hosted WOFF2)
- [x] `prefers-reduced-motion` respected across CSS, GSAP, and WebGL
- [x] `0px` horizontal overflow at `390×844` and `1440×900`
