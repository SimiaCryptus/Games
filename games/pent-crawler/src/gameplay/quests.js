// quests.js
// 20% first-visit Quest Giver discovery system with 3 geometrically-aware quest types
// (Artifact Hunt, Escort to Origin, Clear Neighboring Menace), funny spatial-confusion
// dialogues, and depth-scaled XP + gear rewards.

import { ORIGIN_COORD, parseCoordId, coordToXY } from '../math/pentCoord.js';
import { neighborOf, neighborsOf, minWalkDistance } from '../math/pentGraph.js';
import { tileRng, pick, randInt, randRange } from '../math/prng.js';
import { generateItem } from './loot.js';
import { enemyXpReward } from '../config.js';
import { isEdgeOpen, mazeShortestNextEdge } from '../world/mazeGenerator.js';

export const QUEST_GIVER_CHANCE = 0.2;

const NPC_ROSTER = [
  { name: 'Cartographer Pip', title: 'Disoriented Mapmaker', glyph: '🧭' },
  { name: 'Surveyor Maren', title: 'Pentagon Inspector', glyph: '📐' },
  { name: 'Botanist Orin', title: 'Confused Forager', glyph: '🌿' },
  { name: 'Courier Tilda', title: 'Astral Post-Runner', glyph: '✉' },
  { name: 'Geometer Vex', title: 'Retired Angle-Counter', glyph: '⬟' },
  { name: 'Pilgrim Bram', title: 'Accidental Explorer', glyph: '🏮' },
  { name: 'Tinker Sol', title: 'Compass Repairer', glyph: '⚙' },
  { name: 'Archivist Lyra', title: 'Sheet-Tracker', glyph: '📜' },
];

const ARTIFACT_NAMES = [
  'Non-Euclidean Compass',
  'Five-Sided Pocket Watch',
  'Folded Map of Yesterday',
  'Second-Sheet Teapot',
  'Overlapping Lunchbox',
  'Golden-Ratio Astrolabe',
  'Inverted Sun-Dial',
  'Self-Refolding Lantern',
];

const PARCEL_NAMES = [
  'Crate of Contraband 6-Sided Dice',
  'Bag of Spare 36° Wedges',
  'Official Map Correction #412',
  'Hot Pie (Must Arrive Before Nightfall)',
  'Bottled Flat-Plane Air',
  'Certified Straight Ruler (Slightly Bent)',
];

const HERALD_ROSTER = [
  { name: 'Herald Corin', title: 'City Questmaster', glyph: '🏰' },
  { name: 'Postmaster Nera', title: 'Civic Courier Guild', glyph: '📯' },
  { name: 'Alderman Thale', title: 'Keeper of the Plaza', glyph: '👑' },
  { name: 'Clerk Olin', title: 'Department of Missing Roads', glyph: '🗝' },
];

const DELIVER_DIALOGUES = [
  {
    intro:
      'Ah, an adventurer with working knees! We need this {parcel} delivered to {destCity} (Depth {destDepth}). Our last three couriers took a shortcut and are still orbiting a corner.',
    inProgress:
      'Follow the golden ◆ on your minimap to reach {destCity} (Depth {destDepth}). Don’t shake the {parcel}—it hums in Night pents.',
    complete:
      'A delivery from {srcCity}?! And the {parcel} isn’t even inverted! Welcome to {destCity}—take this reward with our civic gratitude!',
  },
  {
    intro:
      'Urgent civic business! {destCity} (Depth {destDepth}) sent a pigeon requesting this {parcel}. The pigeon arrived inside-out, so we’d rather trust you.',
    inProgress:
      'Still carrying the {parcel}? {destCity} is out at Depth {destDepth}. Watch the edge transitions!',
    complete:
      'You made it all the way from {srcCity} with the {parcel} intact! Space may be folded like a napkin, but our trade routes still hold. Here’s your payment!',
  },
];

const DIALOGUES = {
  artifact: [
    {
      intro:
        'Thank goodness, another person! I set my {artifact} down {hops} rooms back, turned left three times, and somehow ended up in yesterday. Wait—why are there FIVE walls here?!',
      inProgress:
        'Still looking for my {artifact}? Follow the golden quest marker on your minimap—just don’t trust your own sense of straight lines.',
      complete:
        'My {artifact}! It’s still slightly warm from the other sheet! Take this—clearly you understand this cursed geometry better than I do.',
    },
    {
      intro:
        'Listen, I’m not saying space is broken, but I walked in a square and came back upside-down without my {artifact}. It should be {hops} pents away in an untouched room.',
      inProgress:
        'No luck yet? Remember: ten turns around a corner brings you back, unless you blink. Then it’s anyone’s guess.',
      complete:
        'You actually found it! If anyone asks, tell them my map was right and the universe was folded wrong. Here’s your reward!',
    },
    {
      intro:
        'Psst! My {artifact} rolled across an edge and vanished into a room {hops} hops from here. I’d go myself, but every time I cross a doorway the sun turns off!',
      inProgress:
        'The {artifact} is still waiting {hops} pents out. Watch your step—the angles here bite.',
      complete:
        'Incredible! You navigated a 4-dimensional number field just to rescue my {artifact}. You’ve earned every bit of this!',
    },
  ],
  escort: [
    {
      intro:
        'Please, you have to lead me back to Home! I’ve been walking "straight toward the Origin" for twenty minutes and I swear I walked directly OVER it twice without ever arriving!',
      inProgress:
        'Lead the way to Home! Stay close—if I take one wrong doorway I’ll be back in Night-Tuesday.',
      complete:
        'HOME! Solid, upright, zero-depth Home! I swear this room was underneath my boots ten minutes ago. Take this relic—I’m never leaving the hearth again!',
    },
    {
      intro:
        'Are you heading back to the Origin? My compass just spins and quietly weeps. Escort me to Home and I’ll make it worth your while!',
      inProgress:
        'Just keep walking toward lower depths—0 is Home, right? Please tell me 0 is Home.',
      complete:
        'We made it! Sweet, mathematically flat-ish Home! Here’s everything I promised—plus my deepest respect for your spatial sanity.',
    },
    {
      intro:
        'I only stepped out for a quick stroll from Origin, took three right turns, and now the monsters are three levels taller. Get me back to Home and I’ll reward you handsomely!',
      inProgress:
        'Right behind you! If a pentagon starts glowing purple, just pretend we didn’t see it.',
      complete:
        'Oh blessed hearth! Next time I want fresh air, I’m tying a rope to the central brazier. Take this!',
    },
  ],
  cull: [
    {
      intro:
        'I tried to sketch the architecture {hops} pent(s) over, and a bunch of angry polyhedra chased me out! Clear that room so I can finish my survey—space is already weird enough without teeth.',
      inProgress:
        'Are those geometric menaces still prowling the target room? My sketchbook is shivering.',
      complete:
        'All clear! Now I can finally measure why three pentagons leave a 36-degree gap in peace. Here’s your payment!',
    },
    {
      intro:
        'You look handy with a blade! Something spiky moved into a chamber {hops} pent(s) away and ruined my shortcut. Clear every monster out of that room and I’ll trade you my finest find.',
      inProgress:
        'Still a few monsters left in that target pent. Show them who owns this covering space!',
      complete:
        'Magnificent work! The corridor is safe—well, safe-ish, geometrically speaking. Take this with my thanks!',
    },
  ],
};

/**
 * Find an unvisited pent `hops` steps away from `startCoord` (falling back to any
 * non-Home pent at that hop count if all neighbors are already visited).
 */
export function findTargetPent(startCoord, hops, visitedIds, rng, mazeData = null) {
  let bestUnvisited = null;
  let bestFallback = null;

  for (let attempt = 0; attempt < 24; attempt++) {
    let cur = startCoord;
    let prevId = null;
    for (let step = 0; step < hops; step++) {
      const allNbs = neighborsOf(cur);
      const nbs = allNbs.filter(
        (n, k) =>
          n.id !== prevId &&
          n.id !== ORIGIN_COORD.id &&
          (!mazeData || (isEdgeOpen(mazeData, cur.id, k) && mazeData.tiles.has(n.id)))
      );
      if (nbs.length === 0) break;
      prevId = cur.id;
      cur = pick(rng, nbs);
    }
    if (cur.id === startCoord.id || cur.id === ORIGIN_COORD.id) continue;
    if (!visitedIds.has(cur.id)) {
      bestUnvisited = cur;
      break;
    }
    bestFallback = cur;
  }

  if (bestUnvisited || bestFallback) return bestUnvisited || bestFallback;
  if (mazeData) {
    const nbs = neighborsOf(startCoord).filter(
      (n, k) => isEdgeOpen(mazeData, startCoord.id, k) && mazeData.tiles.has(n.id)
    );
    return nbs[0] || startCoord;
  }
  return neighborOf(startCoord, 0);
}

/**
 * Pick a safe placement inside a pentagon for a Quest Giver or Quest Artifact.
 */
function pickSafeSpot(layout, rng) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const ang = rng() * Math.PI * 2;
    const dist = randRange(rng, 4.4, 7.6);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    let ok = true;
    for (const o of layout.obstacles) {
      if (Math.hypot(x - o.x, z - o.z) < o.r + 1.6) {
        ok = false;
        break;
      }
    }
    if (ok) return { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
  }
  return { x: 4.5, z: 0 };
}

/**
 * Generate a guaranteed City Quest for any City Tile (Origin Haven or Frontier City).
 * Cities offer city-to-city Courier Deliveries, Escorts to another City, or Artifact Hunts.
 */
export function createCityQuest(
  layout,
  cityInfo,
  allCities,
  worldSeed,
  visitedIds,
  mazeData = null
) {
  const rng = tileRng(worldSeed, layout.coord.id, 'city-quest-v1');
  const herald = pick(rng, HERALD_ROSTER);
  const otherCities = (allCities || []).filter((c) => c.tileId !== layout.coord.id);
  // Prefer the closest undiscovered city, or any other city
  const sortedOthers = [...otherCities].sort((a, b) => {
    const aUn = a.discovered ? 1 : 0;
    const bUn = b.discovered ? 1 : 0;
    if (aUn !== bUn) return aUn - bUn;
    return Math.abs(a.depth - layout.depth) - Math.abs(b.depth - layout.depth);
  });

  const destCity = sortedOthers[0] || null;
  const qType = destCity
    ? layout.isHome
      ? 'deliver'
      : pick(rng, ['deliver', 'deliver', 'escort'])
    : 'artifact';

  const spot = { x: -4.2, z: -2.2 };

  if (qType === 'deliver' && destCity) {
    const parcel = pick(rng, PARCEL_NAMES);
    const tpl = pick(rng, DELIVER_DIALOGUES);
    const srcName = cityInfo?.name || 'Origin Haven';
    const fill = (s) =>
      s
        .replaceAll('{parcel}', parcel)
        .replaceAll('{destCity}', destCity.name)
        .replaceAll('{destDepth}', String(destCity.depth))
        .replaceAll('{srcCity}', srcName);

    const rewardTier = Math.max(layout.depth, destCity.depth) + 1;
    const rewardXp = Math.round(enemyXpReward(Math.max(1, rewardTier), false) * 2.8);
    const rewardItem = generateItem(rng, rewardTier, `${layout.coord.id}-city-deliv`, {
      minRarity: rewardTier >= 4 ? 'relic' : 'rare',
    });

    return {
      id: `city-quest-${layout.coord.id}`,
      giverTileId: layout.coord.id,
      giverDepth: layout.depth,
      giverCityName: srcName,
      npcName: herald.name,
      npcTitle: `${herald.title} · ${srcName}`,
      npcGlyph: herald.glyph,
      x: spot.x,
      z: spot.z,
      type: 'deliver',
      title: `Deliver ${parcel} to ${destCity.name}`,
      parcelName: parcel,
      targetCityName: destCity.name,
      targetTileId: destCity.tileId,
      targetDepth: destCity.depth,
      hops: Math.abs(destCity.depth - layout.depth) || 2,
      status: 'available',
      artifactCollected: false,
      rewardXp,
      rewardItem,
      dialog: {
        intro: fill(tpl.intro),
        inProgress: fill(tpl.inProgress),
        complete: fill(tpl.complete),
      },
    };
  }

  if (qType === 'escort' && destCity) {
    const npc = pick(rng, NPC_ROSTER);
    const rewardTier = Math.max(layout.depth, destCity.depth) + 1;
    const rewardXp = Math.round(enemyXpReward(Math.max(1, rewardTier), false) * 2.8);
    const rewardItem = generateItem(rng, rewardTier, `${layout.coord.id}-city-escort`, {
      minRarity: rewardTier >= 4 ? 'relic' : 'rare',
    });
    return {
      id: `city-quest-${layout.coord.id}`,
      giverTileId: layout.coord.id,
      giverDepth: layout.depth,
      npcName: npc.name,
      npcTitle: `Stranded Visitor · ${cityInfo?.name || 'City'}`,
      npcGlyph: npc.glyph,
      x: spot.x,
      z: spot.z,
      type: 'escort',
      title: `Escort ${npc.name} to ${destCity.name}`,
      targetCityName: destCity.name,
      targetTileId: destCity.tileId,
      targetDepth: destCity.depth,
      hops: Math.abs(destCity.depth - layout.depth) || 2,
      status: 'available',
      artifactCollected: false,
      rewardXp,
      rewardItem,
      dialog: {
        intro: `I booked a scenic walk to ${destCity.name} (Depth ${destCity.depth}), and now my map has five norths. Escort me there and I’ll share my best gear!`,
        inProgress: `Follow the golden ◆ on your minimap to ${destCity.name} (Depth ${destCity.depth})!`,
        complete: `We actually reached ${destCity.name}! My ankles and my Euclidean instincts thank you. Take this!`,
      },
    };
  }

  // Fallback: artifact hunt out into the unknown
  return maybeRollQuestGiver(layout, worldSeed, visitedIds, true, QUEST_GIVER_CHANCE, mazeData);
}

/**
 * Roll the 20% first-uncover Quest Giver chance for a newly discovered pent.
 * Returns a serializable QuestGiver record or null.
 */
export function maybeRollQuestGiver(
  layout,
  worldSeed,
  visitedIds,
  forceRoll = false,
  chance = QUEST_GIVER_CHANCE,
  mazeData = null
) {
  if (layout.isHome || layout.isCity || layout.isExit) return null;
  const rng = tileRng(worldSeed, layout.coord.id, 'questgiver-v1');
  if (!forceRoll && rng() >= chance) return null;

  const npc = pick(rng, NPC_ROSTER);
  const spot = pickSafeSpot(layout, rng);

  // Choose quest type: escort is great at depth >= 2; artifact & cull work anywhere >= 1
  const typePool =
    layout.depth >= 2 ? ['artifact', 'artifact', 'escort', 'escort', 'cull'] : ['artifact', 'artifact', 'cull'];
  const qType = pick(rng, typePool);

  let targetCoord = ORIGIN_COORD;
  let hops = layout.depth;
  let artifactName = null;

  if (qType === 'artifact') {
    hops = randInt(rng, 2, 4);
    targetCoord = findTargetPent(layout.coord, hops, visitedIds, rng, mazeData);
    artifactName = pick(rng, ARTIFACT_NAMES);
  } else if (qType === 'cull') {
    hops = randInt(rng, 1, 2);
    targetCoord = findTargetPent(layout.coord, hops, visitedIds, rng, mazeData);
  } else {
    // escort to Origin
    hops = layout.depth;
    targetCoord = ORIGIN_COORD;
  }

  const targetDepth = minWalkDistance(targetCoord);
  const rewardTier = Math.max(layout.depth, targetDepth) + 1;
  const rewardXp = Math.round(enemyXpReward(Math.max(1, rewardTier), false) * (qType === 'escort' ? 2.6 : 2.2));
  const rewardItem = generateItem(rng, rewardTier, `${layout.coord.id}-qreward`, {
    minRarity: rewardTier >= 5 ? 'relic' : 'rare',
  });

  const tpl = pick(rng, DIALOGUES[qType]);
  const fill = (s) =>
    s
      .replaceAll('{artifact}', artifactName || 'Artifact')
      .replaceAll('{hops}', String(hops));

  const title =
    qType === 'artifact'
      ? `Recover the ${artifactName}`
      : qType === 'escort'
        ? `Escort ${npc.name} to Home`
        : `Clear the Depth ${targetDepth} Menace`;

  return {
    id: `quest-${layout.coord.id}`,
    giverTileId: layout.coord.id,
    giverDepth: layout.depth,
    npcName: npc.name,
    npcTitle: npc.title,
    npcGlyph: npc.glyph,
    x: spot.x,
    z: spot.z,
    type: qType, // 'artifact' | 'escort' | 'cull'
    title,
    artifactName,
    hops,
    targetTileId: targetCoord.id,
    targetDepth,
    status: 'available', // 'available' | 'active' | 'ready' | 'completed'
    artifactCollected: false,
    rewardXp,
    rewardItem,
    dialog: {
      intro: fill(tpl.intro),
      inProgress: fill(tpl.inProgress),
      complete: fill(tpl.complete),
    },
  };
}

/**
 * Compute a greedy next-edge hint k in {0..4} from `fromCoord` toward `targetTileId`
 * (using exact minWalkDistance when target is Origin, or Euclidean centroid guidance otherwise).
 */
export function questDirectionEdge(fromCoord, targetTileId, mazeData = null) {
  if (fromCoord.id === targetTileId) return -1;
  if (mazeData) {
    return mazeShortestNextEdge(mazeData, fromCoord.id, targetTileId);
  }
  const targetCoord = parseCoordId(targetTileId);
  const isOrigin = targetTileId === ORIGIN_COORD.id;
  const [tx, ty] = coordToXY(targetCoord);

  let bestK = 0;
  let bestScore = Infinity;
  const curDist = isOrigin ? minWalkDistance(fromCoord) : Infinity;

  for (let k = 0; k < 5; k++) {
    const nb = neighborOf(fromCoord, k);
    if (nb.id === targetTileId) return k;
    const [nx, ny] = coordToXY(nb);
    const euclid = Math.hypot(nx - tx, ny - ty);
    const score = isOrigin
      ? (minWalkDistance(nb) < curDist ? 0 : 100) + euclid
      : euclid;
    if (score < bestScore) {
      bestScore = score;
      bestK = k;
    }
  }
  return bestK;
}
