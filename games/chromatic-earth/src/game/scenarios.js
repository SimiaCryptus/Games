/**
 * Scenario catalog, categorized toolbelt definitions, overlay legends, and plain-English Gaia Advisor.
 */
export const SCENARIOS = [
  {
    id: 'living-earth',
    name: 'Living Earth (Classic)',
    shortName: 'Living Earth',
    summary: 'Guide a young ocean world from primordial microbes to lush continents, sapience, and the Anthropocene.',
    defaultScale: 'evolutionary',
  },
  {
    id: 'daisyworld',
    name: 'Daisyworld (Gaia Lab)',
    shortName: 'Daisyworld',
    summary: 'Watch black and white daisies self-regulate temperature as their star steadily brightens.',
    defaultScale: 'evolutionary',
  },
  {
    id: 'cambrian-bloom',
    name: 'Cambrian Bloom',
    shortName: 'Cambrian Bloom',
    summary: 'Warm oxygenated seas ready for rapid marine radiation and the first terrestrial forests.',
    defaultScale: 'evolutionary',
  },
  {
    id: 'anthropocene-brink',
    name: 'Anthropocene Brink',
    shortName: 'Anthropocene',
    summary: 'Rival industrial nations are burning fossil carbon and racing toward overshoot and resource wars.',
    defaultScale: 'civilized',
  },
  {
    id: 'snowball-earth',
    name: 'Snowball Earth',
    shortName: 'Snowball Earth',
    summary: 'A frozen high-albedo ice world—use volcanism and greenhouse gases to thaw the oceans safely.',
    defaultScale: 'geologic',
  },
  {
    id: 'red-frontier',
    name: 'Red Frontier',
    shortName: 'Red Frontier',
    summary: 'Cold, dry desert planet. Melt polar caps, thicken the air, and seed hardy pioneer life.',
    defaultScale: 'geologic',
  },
];

export const TOOL_GROUPS = [
  { id: 'all', label: 'All Tools' },
  { id: 'geo', label: 'Terrain' },
  { id: 'climate', label: 'Climate' },
  { id: 'bio', label: 'Biosphere' },
  { id: 'crisis', label: 'Crisis' },
];

export const TOOLS = [
  { id: 'inspect', label: 'Inspect', icon: '⌖', cost: 0, group: 'view', tip: 'Click or hover any hex to inspect its biome, climate, life, and cities' },
  { id: 'raise', label: 'Raise', icon: '▲', cost: 18, group: 'geo', tip: 'Uplift continents and mountain ranges' },
  { id: 'lower', label: 'Lower', icon: '▼', cost: 18, group: 'geo', tip: 'Carve ocean basins, straits, and inland seas' },
  { id: 'volcano', label: 'Volcano', icon: '🌋', cost: 45, group: 'geo', tip: 'Trigger volcanic eruption (adds CO₂, ash, and fertile soil)' },
  { id: 'co2-up', label: '+CO₂', icon: '🔥', cost: 30, group: 'climate', tip: 'Release greenhouse gas to warm a cold planet' },
  { id: 'co2-down', label: 'Scrub', icon: '🍃', cost: 35, group: 'climate', tip: 'Scrub atmospheric CO₂ and industrial toxins' },
  { id: 'rain', label: 'Rain', icon: '🌧', cost: 22, group: 'climate', tip: 'Irrigate dry continents and wash local pollution' },
  { id: 'freeze', label: 'Freeze', icon: '❄', cost: 24, group: 'climate', tip: 'Cool local region and seed reflective ice cover' },
  { id: 'sunshade', label: 'Shade', icon: '☀', cost: 50, group: 'climate', tip: 'Deploy orbital sunshade to cool runaway warming' },
  { id: 'seed-life', label: 'Seed Life', icon: '🌱', cost: 28, group: 'bio', tip: 'Seed ocean microbes/algae or terrestrial forests' },
  { id: 'mutate', label: 'Mutagen', icon: '🧬', cost: 40, group: 'bio', tip: 'Accelerate local fauna speciation and diversity' },
  { id: 'monolith', label: 'Monolith', icon: '🗿', cost: 120, group: 'bio', tip: 'Spark sapient civilization on a habitable land hex' },
  { id: 'asteroid', label: 'Impact', icon: '☄', cost: 80, group: 'crisis', tip: 'Trigger asteroid impact crater and impact winter' },
  { id: 'plague', label: 'Curb Pop', icon: '⚠', cost: 65, group: 'crisis', tip: 'Curb runaway local population density' },
];

export const OVERLAYS = [
  {
    id: 'biome',
    label: 'Natural',
    key: '1',
    legend: [
      { color: '#2494b8', label: 'Shelf' },
      { color: '#368042', label: 'Forest' },
      { color: '#cca46a', label: 'Arid' },
      { color: '#e8f2fa', label: 'Ice' },
      { color: '#ffd166', label: 'Cities' },
    ],
  },
  {
    id: 'elevation',
    label: 'Plates',
    key: '2',
    legend: [
      { color: '#142a5c', label: 'Trench' },
      { color: '#38a85c', label: 'Lowland' },
      { color: '#a45c3e', label: 'Highland' },
      { color: '#ff7040', label: 'Plate Fault' },
    ],
  },
  {
    id: 'temp',
    label: 'Temp',
    key: '3',
    legend: [
      { color: '#1c36a8', label: '-35°C' },
      { color: '#3ac0f2', label: '0°C' },
      { color: '#60e076', label: '18°C' },
      { color: '#f8c638', label: '35°C' },
      { color: '#e82e2a', label: '50°C+' },
    ],
  },
  {
    id: 'moisture',
    label: 'Water',
    key: '4',
    legend: [
      { color: '#cca25c', label: 'Arid' },
      { color: '#5cc086', label: 'Humid' },
      { color: '#2088e8', label: 'Wet' },
      { color: '#78e2ff', label: 'Rivers' },
    ],
  },
  {
    id: 'biosphere',
    label: 'Life',
    key: '5',
    legend: [
      { color: '#24b2a8', label: 'Microbes' },
      { color: '#228a3e', label: 'Flora' },
      { color: '#4098e8', label: 'Marine' },
      { color: '#d48034', label: 'Reptiles' },
      { color: '#e46258', label: 'Mammals' },
    ],
  },
  {
    id: 'civ',
    label: 'Civs',
    key: '6',
    legend: [
      { color: '#7c6230', label: 'Fossil Basin' },
      { color: '#f5c642', label: 'Factions' },
      { color: '#a86034', label: 'Pollution' },
      { color: '#ff342c', label: 'Warzone' },
      { color: '#c0ff40', label: 'Fallout' },
    ],
  },
];

export function getAdvisorTip(t) {
  if (!t) return '';
  if (t.scenario === 'daisyworld') {
    return 'Daisyworld: Dark daisies warm a cool planet; bright daisies cool a hot planet—keeping temperature steady as the star brightens.';
  }
  if (t.civPhase === 'collapse') {
    return 'Overshoot collapse underway: scrub CO₂, seed forests, or fast-forward deep time to watch the biosphere heal.';
  }
  if (t.civPhase === 'overshoot') {
    return 'Civilization is deep in ecological overshoot! High scarcity stress drives resource wars—use Scrub, Shade, or Seed Life.';
  }
  if (t.civPhase === 'achievement' || t.civPhase === 'acceleration') {
    return 'Intelligence has emerged! Enjoy the glowing cities—and watch CO₂ and fossil reserves closely as industry accelerates.';
  }
  if (t.iceFraction > 0.65) {
    return 'Snowball alert: bright ice reflects sunlight. Trigger Volcanoes or +CO₂ to thaw the oceans.';
  }
  if (t.meanTempC > 34) {
    return 'Greenhouse warming: deploy Orbital Shade or Scrub CO₂ before oceans overheat.';
  }
  if (t.o2 < 0.08 && t.totalBiomass < 0.2) {
    return 'Ocean microbes are slowly building oxygen. Use Seed Life on warm seas to accelerate the Great Oxidation.';
  }
  return 'Planetary systems are in balance. Switch overlays (1–6) or open the Observatory (G) to watch feedback loops unfold.';
}
