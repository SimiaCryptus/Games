import { WILD_BIOMES, getHiddenCarriers } from '../genetics/genome.js';
import { predictPairingTraits } from '../genetics/meiosis.js';
import { computeInbreedingF } from '../genetics/pedigree.js';
import { evaluatePhenotype } from '../genetics/phenotype.js';
import { COMMISSIONS, evaluateCommission } from '../sim/commissions.js';
import { PLANT_SPECIES } from '../render/fractalPlants.js';

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderHatcheryDrawer(container, state, onAction) {
  const { fishes, sireId, damId, mutagen, clutchFry, pedigree, difficultyConfig } = state;
  const sire = fishes.find((f) => f.id === sireId) || fishes[0];
  const dam = fishes.find((f) => f.id === damId) || fishes[1] || fishes[0];

  const opts = (selectedId) =>
    fishes
      .map((f) => {
        const p = evaluatePhenotype(f);
        return `<option value="${esc(f.id)}" ${f.id === selectedId ? 'selected' : ''}>${esc(f.name)} (F${f.generation || 0} · ${esc(p.summary.slice(0, 34))})</option>`;
      })
      .join('');

  const estF = sire && dam ? computeInbreedingF(sire, dam, pedigree) : 0;
  const fPct = Math.round(estF * 100);
  const fWarn = estF > difficultyConfig.inbreedingStart;

  let forecastHtml = '';
  if (sire && dam && difficultyConfig.punnettMode !== 'hidden') {
    const preds = predictPairingTraits(sire, dam).slice(0, 5);
    forecastHtml = preds.length
      ? preds
          .map((pr) => {
            const items = pr.outcomes
              .map((o) =>
                difficultyConfig.punnettMode === 'trends'
                  ? `<span class="tag-pill">${esc(o.label)}</span>`
                  : `<span class="tag-pill">${esc(o.label)} ${Math.round(o.prob * 100)}%</span>`
              )
              .join('');
            return `<div class="forecast-row"><span class="forecast-name">${esc(pr.name.split(' ')[0])}</span><div class="tag-row">${items}</div></div>`;
          })
          .join('')
      : '<p class="muted">Uniform dominant traits expected — try outcrossing or adding Mutagen!</p>';
  } else {
    forecastHtml = '<p class="muted">Punnett forecasts hidden at Insane difficulty.</p>';
  }

  const fryCards = clutchFry.length
    ? clutchFry
        .map((fry, idx) => {
          const p = evaluatePhenotype(fry);
          const carriers =
            difficultyConfig.showCarriers === 'always' ? getHiddenCarriers(fry).slice(0, 2) : [];
          return `<div class="fry-card">
            <div class="fry-head">
              <strong>${esc(fry.name)}</strong>
              <span class="rarity-pill">★ ${p.rarity}</span>
            </div>
            <div class="fry-sub">${esc(p.summary)}</div>
            <div class="tag-row">
              ${p.tags
                .slice(0, 3)
                .map((t) => `<span class="tag-pill">${esc(t)}</span>`)
                .join('')}
              ${carriers.map((c) => `<span class="tag-pill carrier">Het ${esc(c.label)}</span>`).join('')}
            </div>
            <div class="fry-btns">
              <button class="btn-primary btn-sm" data-action="keep-fry" data-idx="${idx}">Keep in Tank</button>
              <button class="btn-ghost btn-sm" data-action="preview-fry" data-idx="${idx}">Inspect</button>
            </div>
          </div>`;
        })
        .join('')
    : '<p class="muted">Pair two fish and click <strong>Spawn Clutch</strong> to synthesize live 3D offspring.</p>';

  container.innerHTML = `
    <div class="drawer-head">
      <div>
        <h2>Selective Breeding Hatchery</h2>
        <p class="muted">Diploid meiosis with 6-chromosome crossover &amp; live Turing synthesis</p>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="Close hatchery">✕</button>
    </div>
    <div class="pair-grid">
      <label class="field"><span>Sire (Parent A)</span><select id="hatch-sire">${opts(sire?.id)}</select></label>
      <label class="field"><span>Dam (Parent B)</span><select id="hatch-dam">${opts(dam?.id)}</select></label>
    </div>
    <div class="inbreed-bar ${fWarn ? 'warn' : ''}">
      <span>Expected Inbreeding (F): <strong>${fPct}%</strong> ${fWarn ? '· Outcross in Wild Pond recommended!' : '· Healthy Vigor'}</span>
      <span>Clutch: ~${difficultyConfig.clutchSize} fry</span>
    </div>
    <label class="field mutagen-row">
      <span>Mutagen Chamber (El-Fish Mutation Boost): <strong>${Math.round(mutagen * 100)}%</strong></span>
      <input id="hatch-mutagen" type="range" min="0" max="1" step="0.05" value="${mutagen}" />
    </label>
    <div class="forecast-box">
      <div class="section-label">Mendelian Trait Forecast</div>
      ${forecastHtml}
    </div>
    <div class="drawer-cta">
      <button class="btn-primary" id="btn-spawn-clutch" data-action="spawn-clutch">Spawn Clutch (${difficultyConfig.clutchSize} Fry)</button>
      ${clutchFry.length ? '<button class="btn-ghost" data-action="clear-fry">Release Unkept Fry</button>' : ''}
    </div>
    <div class="fry-grid">${fryCards}</div>
  `;

  container
    .querySelector('#hatch-sire')
    ?.addEventListener('change', (e) => onAction('select-sire', { id: e.target.value }));
  container
    .querySelector('#hatch-dam')
    ?.addEventListener('change', (e) => onAction('select-dam', { id: e.target.value }));
  container
    .querySelector('#hatch-mutagen')
    ?.addEventListener('input', (e) => onAction('set-mutagen', { val: Number(e.target.value) }));
  container.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => onAction(btn.dataset.action, btn.dataset));
  });
}

export function renderPondDrawer(container, state, onAction) {
  const { activeBiome, completedCommissions, mode, caughtFish } = state;
  const completedCount = completedCommissions.size;

  const biomeCards = Object.values(WILD_BIOMES)
    .map((b) => {
      const unlocked = mode === 'sandbox' || completedCount >= b.unlockCommissions;
      return `<button class="biome-card ${activeBiome === b.id ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-action="select-biome" data-biome="${b.id}" ${unlocked ? '' : 'disabled'}>
        <div class="biome-title">${esc(b.name)} ${unlocked ? '' : `🔒 (${b.unlockCommissions} comm.)`}</div>
        <div class="biome-desc">${esc(b.desc)}</div>
      </button>`;
    })
    .join('');

  let catchHtml =
    '<p class="muted">Cast your net to catch a fresh wild founder (F = 0% inbreeding) to enrich your gene pool.</p>';
  if (caughtFish) {
    const p = evaluatePhenotype(caughtFish);
    catchHtml = `
      <div class="catch-card">
        <div class="fry-head"><strong>${esc(caughtFish.name)}</strong><span class="rarity-pill">Wild F0 · ★ ${p.rarity}</span></div>
        <div class="fry-sub">${esc(p.summary)}</div>
        <div class="tag-row">${p.tags.map((t) => `<span class="tag-pill">${esc(t)}</span>`).join('')}</div>
        <div class="fry-btns">
          <button class="btn-primary" data-action="keep-caught">Add to Show Tank</button>
          <button class="btn-ghost" data-action="cast-net">Cast Again</button>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="drawer-head">
      <div>
        <h2>The Wild Pond</h2>
        <p class="muted">Expedition fishing for fresh wild alleles &amp; outcross vigor</p>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="Close pond">✕</button>
    </div>
    <div class="biome-grid">${biomeCards}</div>
    <div class="drawer-cta">
      <button class="btn-primary" id="btn-cast-net" data-action="cast-net">Cast Net in ${esc(WILD_BIOMES[activeBiome]?.name || 'Pond')}</button>
    </div>
    ${catchHtml}
  `;

  container.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => onAction(btn.dataset.action, btn.dataset));
  });
}

export function renderFloraAndRoeDrawer(container, state, onAction) {
  const { quality, plantCount } = state;
  const speciesBtns = Object.entries(PLANT_SPECIES)
    .map(
      ([id, spec]) =>
        `<button class="btn-ghost" data-action="grow-plant" data-species="${id}">+ ${esc(spec.name)}</button>`
    )
    .join('');

  container.innerHTML = `
    <div class="drawer-head">
      <div>
        <h2>Fractal Flora &amp; .roe Lab</h2>
        <p class="muted">Grow procedural L-system plants &amp; import shared El-Fish .roe genomes</p>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="Close flora lab">✕</button>
    </div>
    <div class="section-label">Fractal Aquatic Plants (${plantCount} in tank)</div>
    <div class="species-grid">${speciesBtns}</div>
    <div class="drawer-cta">
      <button class="btn-danger btn-sm" data-action="clear-plants">Clear All Plants</button>
    </div>
    <div class="section-label" style="margin-top:12px;">3D Rendering Quality</div>
    <div class="seg-row">
      ${['low', 'med', 'high']
        .map(
          (q) =>
            `<button class="btn-ghost btn-sm ${quality === q ? 'active' : ''}" data-action="set-quality" data-quality="${q}">${q.toUpperCase()}</button>`
        )
        .join('')}
    </div>
    <div class="section-label" style="margin-top:14px;">Import .roe Genome Code or JSON</div>
    <textarea id="roe-import-input" class="roe-textarea" rows="3" placeholder="Paste a ?roe= code or .roe.json payload..."></textarea>
    <div class="drawer-cta">
      <button class="btn-primary btn-sm" data-action="import-roe">Import Specimen into Tank</button>
    </div>
  `;

  container.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = container.querySelector('#roe-import-input')?.value || '';
      onAction(btn.dataset.action, { ...btn.dataset, roeText: val });
    });
  });
}

export function renderCommissionsDrawer(container, state, onAction) {
  const { fishes, completedCommissions, difficultyConfig } = state;

  const cards = COMMISSIONS.map((c) => {
    const done = completedCommissions.has(c.id);
    // Find best matching fish currently in tank
    let bestFish = null;
    let bestRes = { matched: false, progress: 0, criteria: [] };
    for (const f of fishes) {
      const res = evaluateCommission(c, f, difficultyConfig.commissionTolerance);
      if (res.progress > bestRes.progress || (res.matched && !bestRes.matched)) {
        bestRes = res;
        bestFish = f;
      }
    }
    const pct = Math.round((done ? 1 : bestRes.progress) * 100);
    return `
      <div class="comm-card ${done ? 'done' : ''}">
        <div class="fry-head">
          <strong>${done ? '✓ ' : ''}${esc(c.title)}</strong>
          <span class="rarity-pill">${done ? 'Completed' : `${pct}%`}</span>
        </div>
        <div class="muted" style="font-size:12px;">${esc(c.patron)} · Reward: ${esc(c.reward)}</div>
        <p style="margin:6px 0 4px;font-size:13px;">${esc(c.brief)}</p>
        <div class="muted" style="font-size:11.5px;margin-bottom:6px;">💡 ${esc(c.hint)}</div>
        <div class="tag-row">
          ${bestRes.criteria.map((cr) => `<span class="tag-pill ${cr.ok ? 'ok' : ''}">${cr.ok ? '✓' : '○'} ${esc(cr.label)}</span>`).join('')}
        </div>
        ${!done && bestRes.matched && bestFish ? `<button class="btn-primary btn-sm" style="margin-top:8px;" data-action="claim-commission" data-cid="${c.id}">Submit ${esc(bestFish.name)} &amp; Claim</button>` : ''}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="drawer-head">
      <div>
        <h2>Ichthyology Commissions</h2>
        <p class="muted">Complete breeding goals to unlock rare Wild Pond biomes (${completedCommissions.size}/${COMMISSIONS.length})</p>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="Close commissions">✕</button>
    </div>
    <div class="comm-list">${cards}</div>
  `;

  container.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => onAction(btn.dataset.action, btn.dataset));
  });
}
