/**
 * Bidirectional linkable URL query settings for Chromatic Chess.
 * Preserves hub-managed parameters (?theme=, ?mute=, ?sound=).
 */

const DEFAULTS = Object.freeze({
  view: '2d',
  variant: 'classic',
  size: '',
  seed: 42,
  opponent: 'ai',
  personality: 'grandmaster',
  difficulty: 'grade-10',
  lockTheme: false,
  undos: 'unlimited',
  clock: '',
});

export function readUrlSettings() {
  const params = new URLSearchParams(window.location.search);
  const viewRaw = (params.get('view') || '').toLowerCase();
  const view = viewRaw === '3d' || viewRaw === '2d' ? viewRaw : DEFAULTS.view;
  const variant = params.get('variant') || DEFAULTS.variant;
  const size = params.get('size') || DEFAULTS.size;
  const seed = Number.parseInt(params.get('seed') || String(DEFAULTS.seed), 10) || DEFAULTS.seed;
  const oppRaw = (params.get('opponent') || '').toLowerCase();
  const opponent = ['ai', 'human', 'ai-vs-ai'].includes(oppRaw) ? oppRaw : DEFAULTS.opponent;
  const personality = params.get('personality') || DEFAULTS.personality;
  const difficulty = params.get('difficulty') || '';
  const lockTheme = params.get('lockTheme') === '1';
  const undos = params.get('undos') || DEFAULTS.undos;
  const clock = params.get('clock') || DEFAULTS.clock;

  return { view, variant, size, seed, opponent, personality, difficulty, lockTheme, undos, clock };
}

export function writeUrlSettings(state) {
  try {
    const url = new URL(window.location.href);
    const setOrDel = (key, val, def) => {
      if (val === undefined || val === null || val === '' || val === def) {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, String(val));
      }
    };

    setOrDel('view', state.view, DEFAULTS.view);
    setOrDel('variant', state.variant, DEFAULTS.variant);
    setOrDel('size', state.size, DEFAULTS.size);
    setOrDel('seed', state.seed, DEFAULTS.seed);
    setOrDel('opponent', state.opponent, DEFAULTS.opponent);
    setOrDel('personality', state.personality, DEFAULTS.personality);
    setOrDel('difficulty', state.difficulty, DEFAULTS.difficulty);
    setOrDel('lockTheme', state.lockTheme ? '1' : '', '');
    setOrDel('undos', state.undos, DEFAULTS.undos);
    setOrDel('clock', state.clock, DEFAULTS.clock);

    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignore history API restrictions in sandboxed iframes
  }
}
