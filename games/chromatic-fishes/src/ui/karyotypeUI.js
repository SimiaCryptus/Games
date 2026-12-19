import { CHROMOSOME_NAMES, LOCI_BY_CHR } from '../genetics/loci.js';
import { getHiddenCarriers } from '../genetics/genome.js';

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderPedigreeSvg(tree) {
  if (!tree) return '<p class="muted">No pedigree data recorded.</p>';
  const nodes = [];
  const edges = [];

  function walk(node, depth, yMin, yMax) {
    if (!node) return;
    const x = 18 + depth * 96;
    const y = (yMin + yMax) * 0.5;
    nodes.push({
      x,
      y,
      name: node.name || node.id,
      gen: node.generation || 0,
      f: node.inbreedingF || 0,
    });
    if (node.sire || node.dam) {
      const mid = (yMin + yMax) * 0.5;
      if (node.sire) {
        const sy = (yMin + mid) * 0.5;
        edges.push({ x1: x + 78, y1: y, x2: x + 96, y2: sy });
        walk(node.sire, depth + 1, yMin, mid);
      }
      if (node.dam) {
        const dy = (mid + yMax) * 0.5;
        edges.push({ x1: x + 78, y1: y, x2: x + 96, y2: dy });
        walk(node.dam, depth + 1, mid, yMax);
      }
    }
  }

  walk(tree, 0, 12, 188);
  const edgePaths = edges
    .map(
      (e) =>
        `<path d="M${e.x1},${e.y1} C${(e.x1 + e.x2) / 2},${e.y1} ${(e.x1 + e.x2) / 2},${e.y2} ${e.x2},${e.y2}" fill="none" stroke="var(--color-border)" stroke-width="1.5"/>`
    )
    .join('');
  const nodeBoxes = nodes
    .map(
      (n) => `
      <g transform="translate(${n.x}, ${n.y - 14})">
        <rect width="78" height="28" rx="6" fill="var(--color-surface-2)" stroke="var(--color-brand)" stroke-width="1"/>
        <text x="6" y="12" fill="var(--color-text)" font-size="9" font-weight="600">${esc(n.name.slice(0, 12))}</text>
        <text x="6" y="23" fill="var(--color-text-muted)" font-size="8">F${n.gen} · F=${(n.f * 100).toFixed(0)}%</text>
      </g>`
    )
    .join('');

  return `<svg class="pedigree-svg" viewBox="0 0 320 200" aria-label="Fish Pedigree Tree">${edgePaths}${nodeBoxes}</svg>`;
}

/**
 * Render the Macro Fish Inspector panel (Traits, 6-Chromosome Karyotype, Pedigree SVG).
 */
export function renderFishInspector(
  container,
  { fish, phenotype, pedigreeTree, difficultyConfig, activeTab = 'traits', onAction }
) {
  if (!fish || !phenotype) {
    container.hidden = true;
    return;
  }
  container.hidden = false;

  const carriers = getHiddenCarriers(fish);
  const showCarriers = difficultyConfig.showCarriers !== 'hidden';
  const fPct = Math.round((fish.inbreedingF || 0) * 100);
  const vigorPct = Math.round(phenotype.vigor * 100);

  let tabBody = '';
  if (activeTab === 'traits') {
    const tagPills = phenotype.tags.map((t) => `<span class="tag-pill">${esc(t)}</span>`).join('');
    const carrierHtml = showCarriers
      ? carriers.length
        ? carriers.map((c) => `<span class="tag-pill carrier">Het ${esc(c.label)}</span>`).join('')
        : '<span class="muted">No hidden recessives</span>'
      : '<span class="muted">Hidden at this difficulty — run a test-cross!</span>';

    tabBody = `
      <div class="tag-row">${tagPills || '<span class="tag-pill">Wild Type</span>'}</div>
      <div class="stat-grid">
        <div class="stat-box"><span>Thin-Film</span><strong>${Math.round(phenotype.iridescence.filmThicknessNm)} nm (${esc(phenotype.iridescence.iridName)})</strong></div>
        <div class="stat-box"><span>Turing Pattern</span><strong>${esc(phenotype.pattern.label)}</strong></div>
        <div class="stat-box"><span>Tail Form</span><strong>${phenotype.fins.isDoubleTail ? 'Double-Tail ' : ''}${esc(phenotype.fins.caudalType === 'H' ? 'Halfmoon 180°' : phenotype.fins.caudalType === 'L' ? 'Lyretail' : phenotype.fins.caudalType === 'V' ? 'Veiltail' : 'Forked')}</strong></div>
        <div class="stat-box"><span>Inbreeding (F)</span><strong class="${fPct >= 35 ? 'warn-txt' : ''}">${fPct}% · Vigor ${vigorPct}%</strong></div>
      </div>
      <div class="carrier-block">
        <div class="section-label">Hidden Recessive Carriers</div>
        <div class="tag-row">${carrierHtml}</div>
      </div>
    `;
  } else if (activeTab === 'karyotype') {
    tabBody = `<div class="karyotype-list">${LOCI_BY_CHR.map((chrLoci, chrIdx) => {
      const rows = chrLoci
        .map((locus) => {
          const [a1, a2] = fish.loci[locus.id];
          const het = a1 !== a2;
          return `<div class="locus-row">
            <span class="locus-id" title="${esc(locus.desc)}">${esc(locus.id)}</span>
            <span class="allele-pair ${het ? 'het' : 'hom'}">${esc(a1)} | ${esc(a2)}</span>
          </div>`;
        })
        .join('');
      return `<div class="chr-card"><div class="chr-title">${esc(CHROMOSOME_NAMES[chrIdx])}</div>${rows}</div>`;
    }).join('')}</div>`;
  } else {
    tabBody = `
      <div class="pedigree-wrap">
        <div class="section-label">3-Generation Ancestor Lineage</div>
        ${renderPedigreeSvg(pedigreeTree)}
      </div>
    `;
  }

  container.innerHTML = `
    <div class="inspector-head">
      <div>
        <div class="inspector-title">${esc(fish.name)} <span class="gen-badge">F${fish.generation || 0}</span></div>
        <div class="inspector-sub">${esc(phenotype.summary)} · Rarity ${phenotype.rarity}</div>
      </div>
      <button class="icon-btn" data-action="close" aria-label="Close inspector">✕</button>
    </div>
    <div class="tab-bar" role="tablist">
      <button class="tab-btn ${activeTab === 'traits' ? 'active' : ''}" data-action="tab" data-tab="traits">Traits</button>
      <button class="tab-btn ${activeTab === 'karyotype' ? 'active' : ''}" data-action="tab" data-tab="karyotype">Karyotype</button>
      <button class="tab-btn ${activeTab === 'pedigree' ? 'active' : ''}" data-action="tab" data-tab="pedigree">Pedigree</button>
    </div>
    <div class="inspector-body">${tabBody}</div>
    <div class="inspector-actions">
      <button class="btn-primary" data-action="set-sire">Set Sire</button>
      <button class="btn-primary" data-action="set-dam">Set Dam</button>
      <button class="btn-ghost" data-action="copy-roe" title="Copy shareable ?roe= link">Share .roe</button>
      <button class="btn-ghost" data-action="export-roe" title="Download .roe.json file">Export</button>
      <button class="btn-danger" data-action="release" title="Release from tank">Release</button>
    </div>
  `;

  container.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onAction(btn.dataset.action, btn.dataset);
    });
  });
}
