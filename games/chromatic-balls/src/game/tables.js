/**
 * 10 handcrafted Grand Circuit tables + Endless Chromatic Tour generator.
 * Each table blends Golf, Pool, Billiards, Bowling, Shuffleboard, and Pinball
 * in canonical 1000 x 640 tabletop world coordinates.
 */

import {
  resetEntityIds,
  createBall,
  createWall,
  createBorderWalls,
  createPocket,
  createBumper,
  createFlipper,
  createDropTarget,
  createSpinner,
  createPinRack,
  createShuffleZone,
} from './entities.js';

const TABLE_MARGIN_X = 48;
const TABLE_MARGIN_Y = 44;
const TABLE_W = 904;
const TABLE_H = 552;
const L = TABLE_MARGIN_X;
const T = TABLE_MARGIN_Y;
const R = L + TABLE_W;
const B = T + TABLE_H;
const CX = L + TABLE_W / 2;
const CY = T + TABLE_H / 2;

export const TABLE_CATALOG = [
  {
    id: 1,
    name: 'The Velvet Tee',
    par: 3,
    sports: ['Golf', 'Pool'],
    biomes: ['mainMenu', 'jungleBiome'],
    tip: 'Drag back from the Cue Ball to aim. Pot colored balls for combos, then sink the Cue Ball in the glowing Cup!',
    build: () => {
      const pockets = [
        createPocket(L + 8, T + 8, 24),
        createPocket(CX, T + 4, 22),
        createPocket(R - 8, T + 8, 24),
        createPocket(L + 8, B - 8, 24),
        createPocket(CX, B - 4, 22),
        createPocket(R - 8, B - 8, 24),
      ];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        // Gentle dogleg divider rail
        createWall(460, T + 60, 460, CY - 30, { thickness: 12 }),
        createWall(620, CY + 40, 620, B - 50, { thickness: 12 }),
      ];
      return {
        tee: { x: 175, y: CY },
        cup: { x: 845, y: 175, radius: 22 },
        pockets,
        walls,
        zones: [{ type: 'sand', x: 560, y: 110, w: 120, h: 110 }],
        shuffleZones: [],
        balls: [
          createBall({ x: 350, y: CY - 55, kind: 'object', colorKey: 'brick1', number: 1 }),
          createBall({ x: 380, y: CY + 45, kind: 'object', colorKey: 'brick2', number: 2 }),
          createBall({ x: 690, y: CY + 10, kind: 'prism', colorKey: 'portal', number: 8 }),
        ],
        pins: [],
        bumpers: [],
        flippers: [],
        dropTargets: [],
        spinners: [],
      };
    },
  },
  {
    id: 2,
    name: 'Three-Rail Lounge',
    par: 3,
    sports: ['Pool', 'Billiards'],
    biomes: ['jungleBiome', 'rosewood'],
    tip: 'Bounce off rails for Bank & 3-Cushion Carom bonuses! Use the Spin dial (W/S/Q/E) to curve off cushions.',
    build: () => {
      const pockets = [
        createPocket(L + 8, T + 8, 23),
        createPocket(R - 8, T + 8, 23),
        createPocket(L + 8, B - 8, 23),
        createPocket(R - 8, B - 8, 23),
      ];
      // Diamond billiard island in the center
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        createWall(CX, CY - 95, CX + 95, CY, { thickness: 10, restitution: 0.92 }),
        createWall(CX + 95, CY, CX, CY + 95, { thickness: 10, restitution: 0.92 }),
        createWall(CX, CY + 95, CX - 95, CY, { thickness: 10, restitution: 0.92 }),
        createWall(CX - 95, CY, CX, CY - 95, { thickness: 10, restitution: 0.92 }),
      ];
      return {
        tee: { x: 165, y: CY },
        cup: { x: 835, y: CY, radius: 22 },
        pockets,
        walls,
        zones: [],
        shuffleZones: [],
        balls: [
          createBall({ x: CX, y: T + 85, kind: 'object', colorKey: 'brick1', number: 1 }),
          createBall({ x: CX, y: B - 85, kind: 'object', colorKey: 'brick3', number: 3 }),
          createBall({ x: 315, y: CY - 110, kind: 'object', colorKey: 'brick2', number: 2 }),
          createBall({ x: 685, y: CY + 110, kind: 'prism', colorKey: 'portal', number: 9 }),
        ],
        pins: [],
        bumpers: [],
        flippers: [],
        dropTargets: [],
        spinners: [],
      };
    },
  },
  {
    id: 3,
    name: 'Alley Approach',
    par: 4,
    sports: ['Golf', 'Bowling'],
    biomes: ['rosewood', 'amberCrt'],
    tip: 'Drive down the waxed bowling lane to smash a STRIKE! Watch out for the flanking gutters.',
    build: () => {
      const pockets = [createPocket(R - 10, T + 10, 22), createPocket(R - 10, B - 10, 22)];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        // Bowling alley guide walls leading into the green
        createWall(260, T + 120, 620, T + 120, { thickness: 10 }),
        createWall(260, B - 120, 620, B - 120, { thickness: 10 }),
      ];
      return {
        tee: { x: 150, y: CY },
        cup: { x: 850, y: CY, radius: 22 },
        pockets,
        walls,
        zones: [
          // Waxed bowling lane
          { type: 'wax', x: 240, y: T + 150, w: 460, h: TABLE_H - 300 },
          // Flanking gutters
          { type: 'gutter', x: 265, y: T + 125, w: 350, h: 24 },
          { type: 'gutter', x: 265, y: B - 149, w: 350, h: 24 },
          // Gentle slope on the green
          { type: 'slope', x: 710, y: T + 60, w: 220, h: TABLE_H - 120, gx: -22, gy: 0 },
        ],
        shuffleZones: [],
        balls: [
          createBall({ x: 320, y: CY, kind: 'puck', colorKey: 'brick4', number: null }),
          createBall({ x: 760, y: CY - 125, kind: 'object', colorKey: 'brick2', number: 2 }),
          createBall({ x: 760, y: CY + 125, kind: 'prism', colorKey: 'portal', number: 7 }),
        ],
        pins: createPinRack({
          headX: 540,
          headY: CY,
          rows: 3,
          spacing: 28,
          dirAngle: 0,
          rackId: 'alley-6',
        }),
        bumpers: [],
        flippers: [],
        dropTargets: [],
        spinners: [],
      };
    },
  },
  {
    id: 4,
    name: 'Wax & Hanger',
    par: 3,
    sports: ['Golf', 'Shuffleboard'],
    biomes: ['amberCrt', 'hydroZone'],
    tip: 'Nudge Heavy Pucks and Object Balls onto the waxed Shuffleboard zones. Perch on the far edge for a 2x HANGER!',
    build: () => {
      const pockets = [createPocket(L + 10, T + 10, 22), createPocket(L + 10, B - 10, 22)];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        createWall(420, T + 10, 420, T + 140, { thickness: 10 }),
        createWall(420, B - 140, 420, B - 10, { thickness: 10 }),
      ];
      const deckX = 460;
      const deckW = 360;
      return {
        tee: { x: 155, y: CY },
        cup: { x: 878, y: T + 115, radius: 22 },
        pockets,
        walls,
        zones: [
          { type: 'wax', x: 250, y: T + 70, w: 580, h: TABLE_H - 140 },
          // Drop-off pit past the shuffleboard hanger edge
          { type: 'gutter', x: deckX + deckW + 4, y: T + 200, w: 46, h: TABLE_H - 270 },
        ],
        shuffleZones: [
          createShuffleZone({
            x: deckX,
            y: T + 170,
            w: 120,
            h: TABLE_H - 240,
            points: 10,
            colorKey: 'brick3',
          }),
          createShuffleZone({
            x: deckX + 120,
            y: T + 170,
            w: 110,
            h: TABLE_H - 240,
            points: 20,
            colorKey: 'brick2',
          }),
          createShuffleZone({
            x: deckX + 230,
            y: T + 170,
            w: 80,
            h: TABLE_H - 240,
            points: 30,
            colorKey: 'brick1',
          }),
          createShuffleZone({
            x: deckX + 310,
            y: T + 170,
            w: 50,
            h: TABLE_H - 240,
            points: 50,
            hangerEdge: 'right',
            colorKey: 'warning',
          }),
        ],
        balls: [
          createBall({ x: 310, y: CY - 45, kind: 'puck', colorKey: 'brick4' }),
          createBall({ x: 310, y: CY + 45, kind: 'puck', colorKey: 'brick5' }),
          createBall({ x: 375, y: CY, kind: 'prism', colorKey: 'portal', number: 5 }),
        ],
        pins: [],
        bumpers: [],
        flippers: [],
        dropTargets: [],
        spinners: [],
      };
    },
  },
  {
    id: 5,
    name: 'Bumper Parlor',
    par: 4,
    sports: ['Pool', 'Pinball'],
    biomes: ['hydroZone', 'synthwave'],
    tip: 'Table stays LIVE! Press A/D or Left/Right Arrows to fire Pinball Flippers mid-roll and bat balls into bumpers!',
    build: () => {
      const pockets = [
        createPocket(L + 8, T + 8, 23),
        createPocket(R - 8, T + 8, 23),
        createPocket(R - 8, B - 8, 23),
      ];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        // Pinball slingshots flanking the flipper apron
        createWall(270, B - 165, 370, B - 92, { type: 'slingshot', kick: 350, thickness: 10 }),
        createWall(730, B - 165, 630, B - 92, { type: 'slingshot', kick: 350, thickness: 10 }),
        // Upper guide funnel
        createWall(L + 110, T + 140, L + 190, T + 70, { thickness: 10 }),
      ];
      return {
        tee: { x: 175, y: CY + 30 },
        cup: { x: 840, y: 150, radius: 22 },
        pockets,
        walls,
        zones: [{ type: 'slope', x: 340, y: B - 190, w: 320, h: 175, gx: 0, gy: 58 }],
        shuffleZones: [],
        balls: [
          createBall({ x: 430, y: 210, kind: 'object', colorKey: 'brick1', number: 1 }),
          createBall({ x: 570, y: 210, kind: 'object', colorKey: 'brick2', number: 2 }),
          createBall({ x: 500, y: 310, kind: 'prism', colorKey: 'portal', number: 6 }),
        ],
        pins: [],
        bumpers: [
          createBumper(500, 175, 26, 390, 'gravity'),
          createBumper(425, 270, 24, 370, 'brick5'),
          createBumper(575, 270, 24, 370, 'brick6'),
        ],
        flippers: [
          createFlipper({ x: 385, y: B - 78, side: 'left', length: 82 }),
          createFlipper({ x: 615, y: B - 78, side: 'right', length: 82 }),
        ],
        dropTargets: [],
        spinners: [createSpinner(250, T + 70, 250, T + 165)],
      };
    },
  },
  {
    id: 6,
    name: 'Split-Pin Arcade',
    par: 4,
    sports: ['Bowling', 'Pinball', 'Billiards'],
    biomes: ['synthwave', 'solstice'],
    tip: 'Use the central Pop Bumpers and Flippers to sweep both 6-pin bowling racks!',
    build: () => {
      const pockets = [createPocket(L + 8, T + 8, 22), createPocket(R - 8, T + 8, 22)];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        createWall(240, B - 150, 355, B - 84, { type: 'slingshot', kick: 340, thickness: 10 }),
        createWall(760, B - 150, 645, B - 84, { type: 'slingshot', kick: 340, thickness: 10 }),
      ];
      return {
        tee: { x: 165, y: CY + 40 },
        cup: { x: CX, y: T + 78, radius: 22 },
        pockets,
        walls,
        zones: [
          { type: 'wax', x: 200, y: T + 130, w: 600, h: 250 },
          { type: 'slope', x: 330, y: B - 175, w: 340, h: 160, gx: 0, gy: 52 },
        ],
        shuffleZones: [],
        balls: [
          createBall({ x: 360, y: CY + 40, kind: 'nova', colorKey: 'warning', number: 10 }),
          createBall({ x: 640, y: CY + 40, kind: 'prism', colorKey: 'portal', number: 4 }),
        ],
        pins: [
          ...createPinRack({
            headX: 295,
            headY: 220,
            rows: 3,
            spacing: 26,
            dirAngle: -Math.PI * 0.5,
            rackId: 'left-6',
          }),
          ...createPinRack({
            headX: 705,
            headY: 220,
            rows: 3,
            spacing: 26,
            dirAngle: -Math.PI * 0.5,
            rackId: 'right-6',
          }),
        ],
        bumpers: [
          createBumper(CX, CY - 35, 28, 410, 'gravity'),
          createBumper(CX - 90, CY - 95, 21, 350, 'brick2'),
          createBumper(CX + 90, CY - 95, 21, 350, 'brick3'),
        ],
        flippers: [
          createFlipper({ x: 372, y: B - 74, side: 'left', length: 84 }),
          createFlipper({ x: 628, y: B - 74, side: 'right', length: 84 }),
        ],
        dropTargets: [],
        spinners: [createSpinner(CX - 45, T + 145, CX + 45, T + 145)],
      };
    },
  },
  {
    id: 7,
    name: 'Sand & Slingshot',
    par: 4,
    sports: ['Golf', 'Shuffleboard', 'Pinball'],
    biomes: ['solstice', 'jungleBiome'],
    tip: 'Ride the neon boost chute past the sand bunkers onto the Shuffleboard island!',
    build: () => {
      const pockets = [createPocket(R - 8, B - 8, 23), createPocket(L + 8, B - 8, 23)];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        createWall(240, T + 110, 560, T + 110, { thickness: 10 }),
        createWall(380, CY + 110, 540, CY + 110, { type: 'slingshot', kick: 360, thickness: 10 }),
      ];
      return {
        tee: { x: 145, y: B - 135 },
        cup: { x: 855, y: T + 110, radius: 22 },
        pockets,
        walls,
        zones: [
          // Top boost chute
          { type: 'boost', x: 245, y: T + 18, w: 320, h: 82, bx: 280, by: 0 },
          // Sand traps guarding center
          { type: 'sand', x: 320, y: CY - 55, w: 140, h: 120 },
          { type: 'sand', x: 650, y: B - 155, w: 150, h: 110 },
          // Waxed shuffleboard bridge
          { type: 'wax', x: 520, y: CY - 95, w: 350, h: 200 },
        ],
        shuffleZones: [
          createShuffleZone({ x: 560, y: CY - 75, w: 100, h: 160, points: 20, colorKey: 'brick2' }),
          createShuffleZone({ x: 660, y: CY - 75, w: 95, h: 160, points: 30, colorKey: 'brick1' }),
          createShuffleZone({
            x: 755,
            y: CY - 75,
            w: 65,
            h: 160,
            points: 50,
            hangerEdge: 'right',
            colorKey: 'warning',
          }),
        ],
        balls: [
          createBall({ x: 265, y: CY + 10, kind: 'puck', colorKey: 'brick4' }),
          createBall({ x: 505, y: CY + 5, kind: 'object', colorKey: 'brick1', number: 1 }),
          createBall({ x: 505, y: CY - 45, kind: 'prism', colorKey: 'portal', number: 3 }),
        ],
        pins: [],
        bumpers: [
          createBumper(205, T + 160, 24, 370, 'gravity'),
          createBumper(625, T + 150, 22, 350, 'brick5'),
        ],
        flippers: [
          createFlipper({ x: 355, y: B - 76, side: 'left', length: 80 }),
          createFlipper({ x: 590, y: B - 76, side: 'right', length: 80 }),
        ],
        dropTargets: [],
        spinners: [createSpinner(390, T + 18, 390, T + 106)],
      };
    },
  },
  {
    id: 8,
    name: 'Prism Multiball',
    par: 5,
    sports: ['Pool', 'Pinball', 'Bowling'],
    biomes: ['jungleBiome', 'synthwave'],
    tip: 'Knock down all 3 glowing Drop Targets on the top rail to unleash CHROMATIC MULTIBALL into the 10-pin rack!',
    build: () => {
      const pockets = [
        createPocket(L + 8, T + 8, 22),
        createPocket(R - 8, T + 8, 22),
        createPocket(L + 8, B - 8, 22),
        createPocket(R - 8, B - 8, 22),
      ];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        createWall(240, B - 155, 360, B - 86, { type: 'slingshot', kick: 360, thickness: 10 }),
        createWall(760, B - 155, 640, B - 86, { type: 'slingshot', kick: 360, thickness: 10 }),
      ];
      return {
        tee: { x: 180, y: CY + 65 },
        cup: { x: 840, y: CY - 85, radius: 22 },
        pockets,
        walls,
        zones: [
          { type: 'wax', x: 560, y: T + 120, w: 300, h: 250 },
          { type: 'slope', x: 340, y: B - 180, w: 320, h: 165, gx: 0, gy: 56 },
        ],
        shuffleZones: [],
        balls: [
          createBall({ x: 350, y: 240, kind: 'object', colorKey: 'brick1', number: 1 }),
          createBall({ x: 430, y: 270, kind: 'prism', colorKey: 'portal', number: 8 }),
          createBall({ x: 520, y: 240, kind: 'nova', colorKey: 'warning', number: 9 }),
        ],
        pins: createPinRack({
          headX: 650,
          headY: CY - 10,
          rows: 4,
          spacing: 26,
          dirAngle: 0,
          rackId: 'ten-pin',
        }),
        bumpers: [
          createBumper(340, 175, 25, 390, 'gravity'),
          createBumper(460, 175, 25, 390, 'brick6'),
        ],
        flippers: [
          createFlipper({ x: 378, y: B - 74, side: 'left', length: 84 }),
          createFlipper({ x: 622, y: B - 74, side: 'right', length: 84 }),
        ],
        dropTargets: [
          createDropTarget(340, T + 54, 405, T + 54, 'MB'),
          createDropTarget(425, T + 54, 490, T + 54, 'MB'),
          createDropTarget(510, T + 54, 575, T + 54, 'MB'),
        ],
        spinners: [createSpinner(560, T + 130, 560, T + 235)],
      };
    },
  },
  {
    id: 9,
    name: 'The Grand Carom',
    par: 5,
    sports: ['Billiards', 'Shuffleboard', 'Golf', 'Pool'],
    biomes: ['synthwave', 'rosewood'],
    tip: 'Thread bank shots around the twin corridors, detonate the Nova Ball, and park pucks on the deck.',
    build: () => {
      const pockets = [
        createPocket(L + 8, T + 8, 22),
        createPocket(CX, T + 4, 21),
        createPocket(R - 8, T + 8, 22),
        createPocket(L + 8, B - 8, 22),
        createPocket(R - 8, B - 8, 22),
      ];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        createWall(330, T + 90, 330, CY + 60, { thickness: 12 }),
        createWall(640, CY - 70, 640, B - 90, { thickness: 12 }),
      ];
      return {
        tee: { x: 150, y: CY },
        cup: { x: 855, y: B - 125, radius: 22 },
        pockets,
        walls,
        zones: [
          { type: 'wax', x: 400, y: T + 60, w: 460, h: 210 },
          { type: 'sand', x: 420, y: B - 175, w: 165, h: 120 },
          { type: 'slope', x: 685, y: CY + 10, w: 230, h: 220, gx: 26, gy: 18 },
        ],
        shuffleZones: [
          createShuffleZone({ x: 580, y: T + 80, w: 105, h: 170, points: 20, colorKey: 'brick2' }),
          createShuffleZone({ x: 685, y: T + 80, w: 95, h: 170, points: 30, colorKey: 'brick1' }),
          createShuffleZone({
            x: 780,
            y: T + 80,
            w: 65,
            h: 170,
            points: 50,
            hangerEdge: 'right',
            colorKey: 'warning',
          }),
        ],
        balls: [
          createBall({ x: 255, y: CY - 90, kind: 'object', colorKey: 'brick1', number: 1 }),
          createBall({ x: 470, y: T + 165, kind: 'puck', colorKey: 'brick4' }),
          createBall({ x: 470, y: CY + 10, kind: 'nova', colorKey: 'warning', number: 9 }),
          createBall({ x: 745, y: CY + 90, kind: 'prism', colorKey: 'portal', number: 8 }),
        ],
        pins: createPinRack({
          headX: 495,
          headY: CY - 20,
          rows: 2,
          spacing: 26,
          dirAngle: 0,
          rackId: 'mini-3',
        }),
        bumpers: [createBumper(250, B - 135, 22, 350, 'gravity')],
        flippers: [],
        dropTargets: [],
        spinners: [],
      };
    },
  },
  {
    id: 10,
    name: 'Chromatic Cathedral',
    par: 6,
    sports: ['Golf', 'Pool', 'Billiards', 'Bowling', 'Shuffleboard', 'Pinball'],
    biomes: ['solstice', 'synthwave', 'rosewood'],
    tip: 'All six sports unified! Trigger Multiball, smash the 10-pin rack, park a Hanger, and sink the Cathedral Cup!',
    build: () => {
      const pockets = [
        createPocket(L + 8, T + 8, 22),
        createPocket(R - 8, T + 8, 22),
        createPocket(L + 8, B - 8, 22),
        createPocket(R - 8, B - 8, 22),
      ];
      const walls = [
        ...createBorderWalls(L, T, TABLE_W, TABLE_H, pockets),
        createWall(240, B - 155, 360, B - 84, { type: 'slingshot', kick: 370, thickness: 10 }),
        createWall(760, B - 155, 640, B - 84, { type: 'slingshot', kick: 370, thickness: 10 }),
        createWall(225, T + 130, 315, T + 130, { thickness: 10 }),
      ];
      return {
        tee: { x: 145, y: CY + 55 },
        cup: { x: 862, y: T + 105, radius: 22 },
        pockets,
        walls,
        zones: [
          { type: 'boost', x: 225, y: T + 22, w: 190, h: 95, bx: 240, by: 0 },
          { type: 'wax', x: 540, y: T + 150, w: 345, h: 245 },
          { type: 'sand', x: 160, y: T + 165, w: 110, h: 110 },
          { type: 'slope', x: 335, y: B - 180, w: 330, h: 165, gx: 0, gy: 58 },
        ],
        shuffleZones: [
          createShuffleZone({ x: 575, y: T + 275, w: 100, h: 110, points: 20, colorKey: 'brick2' }),
          createShuffleZone({ x: 675, y: T + 275, w: 95, h: 110, points: 30, colorKey: 'brick1' }),
          createShuffleZone({
            x: 770,
            y: T + 275,
            w: 75,
            h: 110,
            points: 50,
            hangerEdge: 'right',
            colorKey: 'warning',
          }),
        ],
        balls: [
          createBall({ x: 350, y: 295, kind: 'object', colorKey: 'brick1', number: 1 }),
          createBall({ x: 470, y: 315, kind: 'puck', colorKey: 'brick4' }),
          createBall({ x: 410, y: 245, kind: 'prism', colorKey: 'portal', number: 8 }),
          createBall({ x: 525, y: 225, kind: 'nova', colorKey: 'warning', number: 9 }),
        ],
        pins: createPinRack({
          headX: 650,
          headY: 205,
          rows: 4,
          spacing: 24,
          dirAngle: 0,
          rackId: 'cathedral-10',
        }),
        bumpers: [
          createBumper(385, 165, 24, 400, 'gravity'),
          createBumper(490, 145, 24, 400, 'brick5'),
          createBumper(455, 220, 21, 370, 'brick6'),
        ],
        flippers: [
          createFlipper({ x: 378, y: B - 72, side: 'left', length: 84 }),
          createFlipper({ x: 622, y: B - 72, side: 'right', length: 84 }),
        ],
        dropTargets: [
          createDropTarget(440, T + 52, 505, T + 52, 'MB'),
          createDropTarget(525, T + 52, 590, T + 52, 'MB'),
          createDropTarget(610, T + 52, 675, T + 52, 'MB'),
        ],
        spinners: [createSpinner(540, T + 145, 540, T + 250)],
      };
    },
  },
];

/**
 * Build a playable world snapshot for tableNumber (1..10, or 11+ Endless Tour).
 */
export function buildTable(tableNumber, difficultyConfig = {}) {
  resetEntityIds();
  const count = TABLE_CATALOG.length;
  const idx = (((tableNumber - 1) % count) + count) % count;
  const loopIndex = Math.floor((tableNumber - 1) / count);
  const spec = TABLE_CATALOG[idx];
  const layout = spec.build();

  // Apply difficulty flipper gap adjustment
  const gapScale = difficultyConfig.flipperGapScale ?? 1.0;
  for (const fl of layout.flippers) {
    fl.length = Math.round(fl.length / Math.sqrt(gapScale));
  }

  // Cue ball always first in balls array
  const cueBall = createBall({
    x: layout.tee.x,
    y: layout.tee.y,
    kind: 'cue',
    colorKey: 'ball',
  });
  const balls = [cueBall, ...layout.balls];

  const basePar = Math.max(2, spec.par + (difficultyConfig.parBonus ?? 0) - Math.min(1, loopIndex));

  return {
    tableNumber,
    loopIndex,
    name: loopIndex > 0 ? `${spec.name} +${loopIndex}` : spec.name,
    par: basePar,
    sports: spec.sports,
    biomes: spec.biomes,
    tip: spec.tip,
    tee: { ...layout.tee },
    lastSafeCuePos: { ...layout.tee },
    cup: layout.cup ? { ...layout.cup } : null,
    pockets: layout.pockets,
    walls: layout.walls,
    zones: layout.zones,
    shuffleZones: layout.shuffleZones,
    balls,
    cueBall,
    pins: layout.pins,
    bumpers: layout.bumpers,
    flippers: layout.flippers,
    dropTargets: layout.dropTargets,
    spinners: layout.spinners,
  };
}
