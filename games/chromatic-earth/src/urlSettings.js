/**
 * Declarative bidirectional URLSearchParams helper for Chromatic Earth.
 * Omits defaults and preserves unrelated parameters (?theme=, ?mute=, ?sound=, ?difficulty=).
 */
export function createUrlSettings(schema) {
  function read() {
    const params = new URLSearchParams(window.location.search);
    const out = {};
    for (const [key, def] of Object.entries(schema)) {
      if (params.has(key)) {
        out[key] = def.parse ? def.parse(params.get(key)) : params.get(key);
      } else {
        out[key] = def.default;
      }
    }
    return out;
  }

  function write(values) {
    const url = new URL(window.location.href);
    for (const [key, def] of Object.entries(schema)) {
      const val = values[key];
      if (val === undefined || val === null || val === def.default) {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, String(val));
      }
    }
    window.history.replaceState(null, '', url.toString());
  }

  return { read, write };
}
