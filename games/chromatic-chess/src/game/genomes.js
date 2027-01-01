/**
 * Playable AI Personality Archetypes and tunable Genome slider definitions.
 */

export const PERSONALITY_PRESETS = Object.freeze([
  {
    id: 'grandmaster',
    label: 'Grandmaster',
    tagline: 'Balanced calculation, harmonious structure & endgame precision.',
    overrides: {
      name: 'Grandmaster',
      king_attack_weight: 16,
      king_shelter: 22,
      mobility_mg: 4.5,
      trade_bias: 2,
      contempt_cp: 8,
      w_exotic_compound: 1.0,
      w_exotic_special: 1.0,
      pawn_storm_attack: 8,
    },
  },
  {
    id: 'berserker',
    label: 'Berserker',
    tagline: 'Fearless gambiteer: pawn storms, high contempt & relentless king hunts.',
    overrides: {
      name: 'Berserker',
      king_attack_weight: 42,
      king_shelter: 10,
      mobility_mg: 7.5,
      trade_bias: -18,
      contempt_cp: 42,
      w_exotic_compound: 1.14,
      w_exotic_special: 1.05,
      pawn_storm_attack: 28,
    },
  },
  {
    id: 'fortress',
    label: 'Iron Fortress',
    tagline: 'Solid king shelter, pristine pawns & clinical endgame simplification.',
    overrides: {
      name: 'Iron Fortress',
      king_attack_weight: 10,
      king_shelter: 40,
      mobility_mg: 3.5,
      trade_bias: 22,
      contempt_cp: -10,
      w_exotic_compound: 0.98,
      w_exotic_special: 0.96,
      pawn_storm_attack: 2,
    },
  },
  {
    id: 'sniper',
    label: 'Chromatic Sniper',
    tagline: 'Hypermodern rider & Archer specialist obsessed with open lines.',
    overrides: {
      name: 'Chromatic Sniper',
      king_attack_weight: 20,
      king_shelter: 22,
      mobility_mg: 8.5,
      trade_bias: 4,
      contempt_cp: 15,
      w_exotic_compound: 1.12,
      w_exotic_special: 1.24,
      pawn_storm_attack: 10,
    },
  },
  {
    id: 'trickster',
    label: 'Chaos Trickster',
    tagline: 'Keeps maximum tension on the board; adores Knights, Marshals & Jesters.',
    overrides: {
      name: 'Chaos Trickster',
      king_attack_weight: 26,
      king_shelter: 14,
      mobility_mg: 6.5,
      trade_bias: -28,
      contempt_cp: 32,
      w_exotic_compound: 1.15,
      w_exotic_special: 1.32,
      pawn_storm_attack: 18,
    },
  },
]);

export const GENOME_SLIDERS = Object.freeze([
  { key: 'king_attack_weight', label: 'King Attack', min: 0, max: 50, step: 1 },
  { key: 'king_shelter', label: 'King Shelter', min: 0, max: 45, step: 1 },
  { key: 'mobility_mg', label: 'Mobility Drive', min: 0, max: 14, step: 0.5 },
  { key: 'trade_bias', label: 'Trade Bias (+Simplify / -Chaos)', min: -35, max: 35, step: 1 },
  { key: 'contempt_cp', label: 'Draw Contempt (cp)', min: -30, max: 60, step: 2 },
  { key: 'pawn_storm_attack', label: 'Pawn Storm', min: 0, max: 35, step: 1 },
  { key: 'w_exotic_compound', label: 'Compound Exotic Value', min: 0.75, max: 1.35, step: 0.02 },
  { key: 'w_exotic_special', label: 'Special Exotic Value', min: 0.7, max: 1.45, step: 0.02 },
]);
