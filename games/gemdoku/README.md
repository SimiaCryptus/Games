# Gemdoku

Bejeweled-styled faceted gem-infill Sudoku puzzle game for Cognotik Games.

## Structure

- `index.html` — Game shell, HUD, modals, zero-FOUC theme boot.
- `styles.css` & `tokens.css` — Jewel-box styling + Cognotik 8-theme token contract.
- `src/sudoku.js` — Deterministic seeded 4×4 / 6×6 / 9×9 Sudoku & Prism-clue generator, MRV uniqueness verifier, conflict detector, and logical hint engine.
- `src/gems.js` — Multi-faceted Canvas2D gem renderer (9 distinct cuts + Prism Color×Shape + Color Aura / Shape Mold partial clues).
- `src/particles.js` — Sparkle bursts and golden unit-completion wave animations.
- `src/audio.js` — Web Audio crystalline chime synth synced with `cognotik:audio`.
- `src/main.js` — Game controller, keyboard/pointer/drag interactions, URL/theme/difficulty sync.
- `tests/sudoku.test.js` — Node built-in test runner unit tests.

## Running Tests

```bash
node --test tests/sudoku.test.js
```
