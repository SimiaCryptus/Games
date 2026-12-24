import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SETTINGS,
  VISUAL_THEMES,
  CAMERA_PRESETS,
  sanitizeSettings,
  getActivePalette,
} from '../src/settings.js';

test('sanitizeSettings clamps bounds and falls back on invalid presets', () => {
  const s = sanitizeSettings({
    cameraMode: 'invalid',
    visualTheme: 'nope',
    cameraZoom: 99,
    cameraPitch: 5,
    cameraYaw: -500,
    cameraFov: 120,
    turnSpeed: 500,
    exposure: 5,
    nightBrightness: 0.1,
    torchBrightness: 9,
    torchRadius: 999,
    fogDensity: -1,
    neighborOpacity: -1,
    pixelRatioCap: 4,
    minimapSize: 'giant',
    moveSpeedMult: 10,
    stasisHealRate: 5,
    torchMode: 'bogus',
    questGiverChance: 5,
    biomeAdjacencyWeight: 99,
    dungeonWildWeight: -2,
    initialCities: 99,
    propDensityMult: 0.01,
    worldMode: 'bogus',
    mazeSize: 'colossal',
    mazeAlgorithm: 'random-walk',
    mazeLoopChance: 0.99,
    mazeGoalType: 'nope',
  });

  assert.equal(s.cameraMode, DEFAULT_SETTINGS.cameraMode);
  assert.equal(s.visualTheme, DEFAULT_SETTINGS.visualTheme);
  assert.equal(s.cameraZoom, 1.55);
  assert.equal(s.cameraPitch, 10);
  assert.equal(s.cameraYaw, -180);
  assert.equal(s.cameraFov, 85);
  assert.equal(s.turnSpeed, 240);
  assert.equal(s.exposure, 1.8);
  assert.equal(s.nightBrightness, 0.6);
  assert.equal(s.torchBrightness, 2.5);
  assert.equal(s.torchRadius, 38);
  assert.equal(s.fogDensity, 0);
  assert.equal(s.neighborOpacity, 0.25);
  assert.equal(s.pixelRatioCap, 2);
  assert.equal(s.minimapSize, 'medium');
  assert.equal(s.moveSpeedMult, 1.6);
  assert.equal(s.stasisHealRate, 0.12);
  assert.equal(s.torchMode, 'night');
  assert.equal(s.questGiverChance, 0.6);
  assert.equal(s.biomeAdjacencyWeight, 12);
  assert.equal(s.dungeonWildWeight, 0);
  assert.equal(s.initialCities, 10);
  assert.equal(s.propDensityMult, 0.4);
  assert.equal(s.worldMode, 'open');
  assert.equal(s.mazeSize, 'medium');
  assert.equal(s.mazeAlgorithm, 'backtracker');
  assert.equal(s.mazeLoopChance, 0.35);
  assert.equal(s.mazeGoalType, 'exit');
});

test('every visual theme provides complete Day and Night palettes', () => {
  for (const id of Object.keys(VISUAL_THEMES)) {
    const day = getActivePalette(id, 0);
    const night = getActivePalette(id, 1);
    assert.ok(day.floorBase && day.wallBase && day.floorVein);
    assert.ok(night.floorBase && night.wallBase && night.floorVein);
    assert.notEqual(day.sky, night.sky);
  }
  assert.ok(
    CAMERA_PRESETS.isometric &&
      CAMERA_PRESETS.topdown &&
      CAMERA_PRESETS.action &&
      CAMERA_PRESETS.turncentric &&
      CAMERA_PRESETS.firstperson
  );

  // Close mode enforces minimum zoom 0.65; First-Person allows zooming down to 0.0 (eye perspective)
  assert.equal(sanitizeSettings({ cameraMode: 'action', cameraZoom: 0 }).cameraZoom, 0.65);
  assert.equal(sanitizeSettings({ cameraMode: 'firstperson', cameraZoom: 0 }).cameraZoom, 0);
  assert.equal(sanitizeSettings({ cameraMode: 'firstperson', cameraZoom: 0.78 }).cameraZoom, 0.78);
});
