import { LOCI } from './loci.js';

/**
 * Multi-generation pedigree registry and Wright's kinship / inbreeding solver.
 * Computes the Coefficient of Inbreeding F in [0, 1] for an offspring of (sire, dam).
 *
 * Uses recursive Malécot coancestry f(A, B) over the pedigree DAG (up to depth 6)
 * combined with direct allele-sharing similarity when founders share identical genotypes.
 */
export class PedigreeRegistry {
  constructor(initialFish = []) {
    this.nodes = new Map();
    for (const f of initialFish) {
      this.register(f);
    }
  }

  register(fish) {
    if (!fish || !fish.id) return;
    this.nodes.set(fish.id, {
      id: fish.id,
      name: fish.name,
      parents: fish.parents ? [...fish.parents] : null,
      generation: fish.generation || 0,
      inbreedingF: fish.inbreedingF || 0,
      biome: fish.biome || 'reef',
    });
  }

  get(id) {
    return this.nodes.get(id) || null;
  }

  /**
   * Build a bounded ancestor tree for SVG rendering in the Pedigree Inspector.
   */
  getAncestorTree(fishId, maxDepth = 3) {
    const node = this.nodes.get(fishId);
    if (!node) return null;
    if (maxDepth <= 0 || !node.parents) {
      return { ...node, sire: null, dam: null };
    }
    return {
      ...node,
      sire: this.getAncestorTree(node.parents[0], maxDepth - 1),
      dam: this.getAncestorTree(node.parents[1], maxDepth - 1),
    };
  }

  toJSON() {
    return Array.from(this.nodes.values());
  }

  static fromJSON(arr = []) {
    const reg = new PedigreeRegistry();
    for (const item of arr) {
      if (item && item.id) reg.nodes.set(item.id, item);
    }
    return reg;
  }
}

/**
 * Recursive Malécot kinship coefficient between individuals aId and bId.
 * F(offspring of A x B) = kinship(A, B).
 */
function kinship(aId, bId, registry, memo, depth = 0) {
  if (!aId || !bId || depth > 6) return 0;
  const key = aId < bId ? `${aId}|${bId}` : `${bId}|${aId}`;
  if (memo.has(key)) return memo.get(key);

  const nodeA = registry?.get(aId);
  const nodeB = registry?.get(bId);
  if (!nodeA || !nodeB) return 0;

  let val = 0;
  if (aId === bId) {
    // Kinship with self = 0.5 * (1 + F_A)
    const fSelf = nodeA.parents
      ? kinship(nodeA.parents[0], nodeA.parents[1], registry, memo, depth + 1)
      : nodeA.inbreedingF || 0;
    val = 0.5 * (1 + fSelf);
  } else {
    // Expand the more recent generation first (standard tabular method)
    const genA = nodeA.generation || 0;
    const genB = nodeB.generation || 0;
    if (genA >= genB && nodeA.parents) {
      val =
        0.5 *
        (kinship(nodeA.parents[0], bId, registry, memo, depth + 1) +
          kinship(nodeA.parents[1], bId, registry, memo, depth + 1));
    } else if (nodeB.parents) {
      val =
        0.5 *
        (kinship(aId, nodeB.parents[0], registry, memo, depth + 1) +
          kinship(aId, nodeB.parents[1], registry, memo, depth + 1));
    } else {
      val = 0;
    }
  }

  memo.set(key, val);
  return val;
}

/**
 * Compute expected Inbreeding Coefficient F for an offspring of Sire x Dam.
 */
export function computeInbreedingF(sire, dam, registry = null) {
  if (!sire || !dam) return 0;

  let pedigreeF = 0;
  if (registry) {
    if (!registry.get(sire.id)) registry.register(sire);
    if (!registry.get(dam.id)) registry.register(dam);
    pedigreeF = kinship(sire.id, dam.id, registry, new Map(), 0);
  } else if (sire.id === dam.id) {
    pedigreeF = 0.5 * (1 + (sire.inbreedingF || 0));
  } else if (sire.parents && dam.parents) {
    const shared = sire.parents.filter((p) => dam.parents.includes(p)).length;
    pedigreeF = shared === 2 ? 0.25 : shared === 1 ? 0.125 : 0;
  }

  // Also check genomic identity-by-state excess if pedigree is truncated
  let sharedAlleles = 0;
  for (const locus of LOCI) {
    const [s1, s2] = sire.loci[locus.id];
    const [d1, d2] = dam.loci[locus.id];
    if (s1 === d1 || s1 === d2) sharedAlleles += 0.5;
    if (s2 === d1 || s2 === d2) sharedAlleles += 0.5;
  }
  const ibsRatio = sharedAlleles / LOCI.length;
  const ibsFloor = Math.max(0, (ibsRatio - 0.72) / 0.28) * 0.25;

  return Math.max(0, Math.min(0.95, Math.max(pedigreeF, ibsFloor)));
}
