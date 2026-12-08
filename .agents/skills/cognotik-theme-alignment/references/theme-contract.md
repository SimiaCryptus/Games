# Cognotik Theme Contract Reference

Exact specifications for aligning the hub, `<cognotik-game-bar>`, and games.

## 1. Canonical Theme IDs

### Tier A — Canonical Core (8 Required Themes)

| ID             | Label         | Polarity | Notes                                   |
| :------------- | :------------ | :------- | :-------------------------------------- |
| `mainMenu`     | Main Menu     | `dark`   | Default dark (`auto` when OS is dark)   |
| `newGame`      | New Game      | `light`  | Default light (`auto` when OS is light) |
| `hardcoreMode` | Hardcore Mode | `dark`   | High-contrast accessible (WCAG AAA)     |
| `synthwave`    | Synthwave     | `dark`   | Deep violet + neon magenta/cyan         |
| `hydroZone`    | Hydro Zone    | `dark`   | Deep ocean blue + cyan/amber            |
| `jungleBiome`  | Jungle Biome  | `dark`   | Deep emerald + vibrant green            |
| `questLog`     | Quest Log     | `light`  | Warm parchment/terracotta + ink         |
| `powerUp`      | Power Up      | `light`  | Fresh mint/matcha + raspberry           |

### Tier B — Extended Site Themes (5 Optional in Games)

| ID            | Label        | Polarity | Core Fallback |
| :------------ | :----------- | :------- | :------------ |
| `saveRoom`    | Save Room    | `dark`   | `hydroZone`   |
| `voidRunner`  | Void Runner  | `dark`   | `mainMenu`    |
| `finalBoss`   | Final Boss   | `dark`   | `synthwave`   |
| `lavaLevel`   | Lava Level   | `dark`   | `synthwave`   |
| `rainbowRoad` | Rainbow Road | `light`  | `questLog`    |

## 2. Canonical Alias & Fallback Map

```js
export const CANONICAL_ALIASES = {
  // Legacy game starter & custom IDs → Canonical Core
  dark: 'mainMenu',
  slate: 'mainMenu',
  midnight: 'mainMenu',
  cosmic: 'mainMenu',
  light: 'newGame',
  paper: 'newGame',
  ivory: 'newGame',
  classic: 'newGame',
  highContrast: 'hardcoreMode',
  contrast: 'hardcoreMode',
  blueprint: 'hydroZone',
  aegean: 'hydroZone',
  nile: 'hydroZone',
  forest: 'jungleBiome',
  emeraldCavern: 'jungleBiome',
  amazonia: 'jungleBiome',
  terracotta: 'questLog',
  ochrePaper: 'questLog',
  matcha: 'powerUp',
  solarpunk: 'powerUp',
  neon: 'synthwave',
  vaporwave: 'synthwave',
  amberCrt: 'lavaLevel',
  rosewood: 'finalBoss',
  crimsonForge: 'lavaLevel',
  solstice: 'lavaLevel',
  sakura: 'rainbowRoad',

  // Extended Site (Tier B) → Canonical Core (Tier A) fallback chain
  saveRoom: 'hydroZone',
  voidRunner: 'mainMenu',
  finalBoss: 'synthwave',
  lavaLevel: 'synthwave',
  rainbowRoad: 'questLog',
};

export const LIGHT_THEME_IDS = new Set([
  'newGame',
  'questLog',
  'powerUp',
  'rainbowRoad',
  'light',
  'paper',
  'ivory',
  'classic',
  'terracotta',
  'ochrePaper',
  'matcha',
  'solarpunk',
  'sakura',
]);
```

## 3. Mandatory 14 Core CSS Tokens

Every `:root` and `[data-theme="<id>"]` block must define:

```css
--color-canvas
--color-surface-1
--color-surface-2
--color-text
--color-text-muted
--color-border
--color-brand
--color-brand-hover
--color-accent
--color-on-accent
--color-link
--color-success
--color-warning
--color-danger
```

Plus `color-scheme: dark;` or `color-scheme: light;` matching the theme's polarity.

> **Site backward compatibility:** `css/themes.css` may keep `--color-accent-2`
> alongside `--color-accent` (or alias `--color-accent: var(--color-accent-2)`)
> so existing site stylesheets continue working without churn.

## 4. Storage & Event Contract

- **Primary `localStorage` key:** `cognotik:theme` (`'auto'` or Canonical Theme ID).
- **Optional Tier C override key:** `cognotik:theme:game:<gameId>` (cleared whenever a Canonical Core/Extended theme is chosen).
- **Attributes on `document.documentElement`:**
  - `data-theme="<resolvedThemeId>"`
  - `data-theme-choice="<storedChoice>"`
  - `data-theme-scheme="dark" | "light"`
- **Event on `document`:**
  - Name: `cognotik:themechange`
  - `detail`: `{ choice, theme, scheme, source }` where `source` is `'site' | 'bar' | 'game' | 'storage' | 'boot'`.

## 5. Zero-FOUC Boot Snippet

Place in `<head>` **before** `tokens.css` (or load as a tiny synchronous `<script src="./theme-boot.js"></script>` when CSP forbids inline scripts):

```html
<script>
  (() => {
    try {
      const choice = localStorage.getItem('cognotik:theme') || 'auto';
      const dark = !window.matchMedia || matchMedia('(prefers-color-scheme: dark)').matches;
      const lightSet = new Set(['newGame', 'questLog', 'powerUp', 'rainbowRoad']);
      const resolved = choice === 'auto' ? (dark ? 'mainMenu' : 'newGame') : choice;
      const root = document.documentElement;
      root.setAttribute('data-theme', resolved);
      root.dataset.themeChoice = choice;
      root.dataset.themeScheme = lightSet.has(resolved) ? 'light' : 'dark';
    } catch (_) {
      document.documentElement.setAttribute('data-theme', 'mainMenu');
      document.documentElement.dataset.themeScheme = 'dark';
    }
  })();
</script>
```
