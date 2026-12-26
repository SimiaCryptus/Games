// main.js
// Pent-Crawler bootstrap and main simulation/render loop with live viewport customization.

import { ORIGIN_COORD, parseCoordId } from './math/pentCoord.js';
import { neighborOf } from './math/pentGraph.js';
import {
  DEFAULT_SETTINGS,
  CAMERA_PRESETS,
  loadSettings,
  saveSettings,
  sanitizeSettings,
} from './settings.js';
import { createDifficultySync } from './difficultySync.js';
import { getDifficultyConfig, DEFAULT_DIFFICULTY } from './difficultyConfig.js';
import { generatePentLayout } from './world/pentGenerator.js';
import { BIOMES } from './world/biomes.js';
import { WorldStore } from './world/worldStore.js';
import { Hero } from './gameplay/hero.js';
import {
  spawnPentEnemies,
  updateEnemies,
  applyDifficultyToLiveEnemies,
} from './gameplay/enemies.js';
import { maybeRollQuestGiver, createCityQuest } from './gameplay/quests.js';
import { CombatSystem } from './gameplay/combat.js';
import { SceneManager } from './render/sceneManager.js';
import { neighborOffsetXZ } from './render/pentMeshBuilder.js';
import { EntityRenderer } from './render/entityRenderer.js';
import { InputManager } from './input/inputManager.js';
import { Sfx } from './audio/sfx.js';
import { Hud } from './ui/hud.js';

const layoutCache = new Map();
const CAM_ORDER = ['isometric', 'topdown', 'action', 'turncentric', 'firstperson'];

function getLayout(
  coord,
  worldSeed,
  cityInfo = null,
  biome = 'city',
  biomeParams = null,
  propDensityMult = 1.0,
  mazeTileInfo = null
) {
  const bpSig = biomeParams
    ? `${biomeParams.hueBucket}|${biomeParams.density}|${biomeParams.elevation}`
    : '';
  const mzSig = mazeTileInfo
    ? `${mazeTileInfo.openEdgesMask}|${mazeTileInfo.boundaryMask}|${mazeTileInfo.mazeLevel}|${mazeTileInfo.isExit ? 1 : 0}|${mazeTileInfo.isKeystone ? 1 : 0}`
    : 'open';
  const key = `${worldSeed}|${coord.id}|${cityInfo ? cityInfo.name : ''}|${biome}|${bpSig}|${propDensityMult}|${mzSig}`;
  if (!layoutCache.has(key)) {
    layoutCache.set(
      key,
      generatePentLayout(
        coord,
        worldSeed,
        cityInfo,
        biome,
        biomeParams,
        propDensityMult,
        mazeTileInfo
      )
    );
  }
  return layoutCache.get(key);
}

function buildGenOpts(settings) {
  return {
    worldMode: settings.worldMode,
    biomeAdjacencyWeight: settings.biomeAdjacencyWeight,
    dungeonWildWeight: settings.dungeonWildWeight,
    initialCities: settings.initialCities,
    mazeSize: settings.mazeSize,
    mazeFullShell: settings.mazeFullShell,
    mazeAlgorithm: settings.mazeAlgorithm,
    mazeLoopChance: settings.mazeLoopChance,
    mazeGoalType: settings.mazeGoalType,
  };
}

async function boot() {
  const canvas = document.getElementById('game-canvas');
  let settings = loadSettings();
  const bootParams = new URLSearchParams(window.location.search);
  const urlSeed = bootParams.get('seed');
  if (urlSeed) {
    settings = sanitizeSettings({ ...settings, worldSeed: urlSeed });
  }

  const worldStore = new WorldStore(settings.worldSeed, buildGenOpts(settings));
  const savedHero = urlSeed ? null : await worldStore.init();
  if (urlSeed) {
    await worldStore.resetRun(urlSeed, buildGenOpts(settings));
  }

  const hero = new Hero(savedHero);
  worldStore.bindHeroSnapshot(() => hero.snapshot());

  const sceneManager = new SceneManager(canvas, settings);
  const entityRenderer = new EntityRenderer(sceneManager.scene);
  const combat = new CombatSystem();
  const sfx = new Sfx();

  let currentCoord = parseCoordId(hero.tileId || ORIGIN_COORD.id);
  let currentLayout = null;
  let currentPentState = null;
  let enemies = [];
  let difficultyCfg = getDifficultyConfig(DEFAULT_DIFFICULTY);
  let heroDeaths = 0;
  let runElapsedSec = 0;

  function syncDifficultyUrl(id) {
    try {
      if (typeof history === 'undefined' || !history.replaceState) return;
      const url = new URL(location.href);
      if (id === DEFAULT_DIFFICULTY) url.searchParams.delete('difficulty');
      else url.searchParams.set('difficulty', id);
      history.replaceState(null, '', url.toString());
    } catch (_) {
      // ignore in restricted environments
    }
  }

  function remountNeighborhood() {
    if (!currentLayout) return;
    const aliveInRoom = enemies.filter((e) => e.alive).length;
    const mazeVisual = worldStore.isMazeMode()
      ? {
          exitUnlocked: worldStore.isExitUnlocked(aliveInRoom),
          keystoneActivated: worldStore.isKeystoneActivated(currentCoord.id),
        }
      : null;
    sceneManager.mountNeighborhood(
      currentLayout,
      currentPentState,
      (c) => {
        const b = worldStore.getBiomeForTile(c);
        return getLayout(
          c,
          worldStore.worldSeed,
          worldStore.getCity(c.id),
          b,
          worldStore.getBiomeParamsForTile(c, b),
          settings.propDensityMult,
          worldStore.getMazeTile(c.id)
        );
      },
      (id) => worldStore.getPentState(id),
      hero.level,
      mazeVisual
    );
  }

  function updateSettings(patch, rebuildWorld = false) {
    settings = sanitizeSettings({ ...settings, ...patch });
    saveSettings(settings);
    worldStore.setGenOpts(buildGenOpts(settings));
    sceneManager.applySettings(settings);
    hud.syncSettingsUI(settings);
    if (rebuildWorld) {
      if (currentLayout) {
        currentLayout = getLayout(
          currentCoord,
          worldStore.worldSeed,
          worldStore.getCity(currentCoord.id),
          currentLayout.biome,
          currentLayout.biomeParams,
          settings.propDensityMult,
          worldStore.getMazeTile(currentCoord.id)
        );
      }
      remountNeighborhood();
    }
  }

  async function switchWorldMode(nextMode, mazePatch = null) {
    const patch = { ...(mazePatch || {}), worldMode: nextMode };
    settings = sanitizeSettings({ ...settings, ...patch });
    saveSettings(settings);
    const restoredHero = await worldStore.switchMode(
      settings.worldMode,
      settings.worldSeed,
      buildGenOpts(settings)
    );
    layoutCache.clear();
    Object.assign(hero, new Hero(restoredHero));
    hud.syncSettingsUI(settings);
    const targetCoord = parseCoordId(hero.tileId || ORIGIN_COORD.id);
    const safeCoord =
      worldStore.isMazeMode() && !worldStore.getMazeTile(targetCoord.id)
        ? ORIGIN_COORD
        : targetCoord;
    const label =
      settings.worldMode === 'maze'
        ? `Maze Mode (${worldStore.mazeData.totalRooms} rooms · ${settings.mazeSize})`
        : 'Open World Mode';
    enterPent(safeCoord, { spawnAtCenter: !restoredHero, announce: `Switched to ${label}` });
  }

  async function generateNewMazeRun(seedOverride = null) {
    const nextSeed = seedOverride || settings.worldSeed || 'pent-crawler-v1';
    settings = sanitizeSettings({ ...settings, worldMode: 'maze', worldSeed: nextSeed });
    saveSettings(settings);
    await worldStore.resetRun(nextSeed, buildGenOpts(settings));
    layoutCache.clear();
    Object.assign(hero, new Hero(null));
    hud.syncSettingsUI(settings);
    enterPent(ORIGIN_COORD, {
      spawnAtCenter: true,
      announce: `New Maze (${worldStore.mazeData.totalRooms} rooms · Seed: ${nextSeed})`,
    });
  }

  function cycleCameraMode() {
    const idx = (CAM_ORDER.indexOf(settings.cameraMode) + 1) % CAM_ORDER.length;
    const nextMode = CAM_ORDER[idx];
    const preset = CAMERA_PRESETS[nextMode];
    updateSettings({
      cameraMode: nextMode,
      cameraPitch: preset.pitchDeg,
      cameraZoom: preset.zoom,
      cameraFov: preset.fov,
    });
    hud.showToast(`Camera: ${preset.label}`, '#38bdf8');
  }

  const hud = new Hud(settings, {
    onCycleCamera: cycleCameraMode,
    onSettingChange: (patch, rebuild) => updateSettings(patch, rebuild),
    onDifficultyChange: (nextId) => difficultySync.set(nextId),
    onQuestDialogAction: (quest) => handleQuestDialogAction(quest),
    onResetSettings: () => {
      updateSettings({ ...DEFAULT_SETTINGS }, true);
      hud.showToast('Viewport & Visuals Reset to Defaults', '#fbbf24');
    },
    onRecallHome: () =>
      enterPent(ORIGIN_COORD, { spawnAtCenter: true, announce: 'Returned to Home Sanctuary' }),
    onResetRun: async (seedOverride = null) => {
      const nextSeed = seedOverride || settings.worldSeed || 'pent-crawler-v1';
      await worldStore.resetRun(nextSeed, buildGenOpts(settings));
      layoutCache.clear();
      Object.assign(hero, new Hero(null));
      enterPent(ORIGIN_COORD, { spawnAtCenter: true, announce: `New Expedition (${nextSeed})` });
    },
    onWorldModeChange: (nextMode) => switchWorldMode(nextMode),
    onGenerateNewMaze: (seedOverride) => generateNewMazeRun(seedOverride),
    onNextMaze: () => {
      const nextSeed = `maze-${Math.random().toString(36).slice(2, 7)}`;
      generateNewMazeRun(nextSeed);
    },
    onToggleMute: () => {
      sfx.muted = !sfx.muted;
      return sfx.muted;
    },
  });

  // Initialize site-wide 11-level difficulty sync BEFORE entering initial pent
  const difficultySync = createDifficultySync({
    onApply(info, { source }) {
      difficultyCfg = getDifficultyConfig(info.id);
      hud.syncDifficultyUI(info);
      if (source !== 'boot' && source !== 'url') {
        syncDifficultyUrl(info.id);
      }
      if (currentLayout && enemies.length > 0) {
        applyDifficultyToLiveEnemies(enemies, currentLayout, difficultyCfg);
      }
      if (source === 'bar' || source === 'storage' || source === 'api') {
        hud.showToast(`Difficulty: ${info.label}`, '#38bdf8');
      }
    },
  });
  if (hud.el.diffSelect) {
    difficultySync.populateSelect(hud.el.diffSelect);
    hud.syncDifficultyUI(difficultySync.getInfo());
  }

  function completeQuestAndReward(quest) {
    if (!quest || quest.status === 'completed') return;
    worldStore.updateQuest(quest.id, { status: 'completed' });
    const leveledUp = hero.gainXp(quest.rewardXp);
    worldStore.addGroundLoot(currentCoord.id, quest.rewardItem, hero.x, hero.z + 1.4);
    sfx.play(leveledUp ? 'levelUp' : 'chest');
    hud.showToast(
      `Quest Complete! +${quest.rewardXp} XP & ${quest.rewardItem.name} dropped`,
      '#4ade80'
    );
    if (leveledUp) remountNeighborhood();
    worldStore.scheduleSave();
  }

  function handleQuestDialogAction(quest) {
    if (quest.status === 'available') {
      worldStore.updateQuest(quest.id, { status: 'active' });
      if (quest.type === 'escort') {
        entityRenderer.resetEscortNearHero(hero);
      }
      sfx.play('pickup');
      hud.showToast(`Quest Accepted: ${quest.title}`, '#fbbf24');
    } else if (quest.status === 'ready') {
      completeQuestAndReward(quest);
    }
  }

  function enterPent(nextCoord, opts = {}) {
    // Remember live enemy positions & HP before leaving the previous pent
    if (currentLayout && currentCoord && enemies.length > 0 && currentCoord.id !== nextCoord.id) {
      worldStore.savePentEnemies(currentCoord.id, enemies);
    }

    currentCoord = nextCoord;
    hero.tileId = currentCoord.id;
    const cityInfo = worldStore.getCity(currentCoord.id);
    const biome = worldStore.getBiomeForTile(currentCoord);
    const biomeParams = worldStore.getBiomeParamsForTile(currentCoord, biome);
    currentLayout = getLayout(
      currentCoord,
      worldStore.worldSeed,
      cityInfo,
      biome,
      biomeParams,
      settings.propDensityMult,
      worldStore.getMazeTile(currentCoord.id)
    );
    const wasVisited = !!worldStore.getPentState(currentCoord.id);
    const newlyDiscoveredCity = cityInfo ? worldStore.markCityDiscovered(currentCoord.id) : false;
    let newlyRevealedQuest = null;
    currentPentState = worldStore.ensurePentState(currentLayout, (layout, visitedMap) => {
      const q = layout.isCity
        ? createCityQuest(
            layout,
            cityInfo,
            worldStore.getAllCities(),
            worldStore.worldSeed,
            visitedMap,
            worldStore.mazeData
          )
        : maybeRollQuestGiver(
            layout,
            worldStore.worldSeed,
            visitedMap,
            false,
            settings.questGiverChance,
            worldStore.mazeData
          );
      newlyRevealedQuest = q;
      return q;
    });
    // Ensure Origin or any previously visited city always has its City Quest initialized
    if (currentLayout.isCity && !currentPentState.questGiverId) {
      const q = createCityQuest(
        currentLayout,
        cityInfo,
        worldStore.getAllCities(),
        worldStore.worldSeed,
        worldStore.pents,
        worldStore.mazeData
      );
      if (q) {
        currentPentState.questGiverId = q.id;
        worldStore.quests.set(q.id, q);
        worldStore.scheduleSave();
      }
    }

    if (currentLayout.depth > hero.deepestDepth) {
      hero.deepestDepth = currentLayout.depth;
    }
    if (!wasVisited && currentLayout.isShrine) {
      hero.shrinesFound += 1;
    }

    if (opts.spawnAtCenter) {
      hero.x = 0;
      hero.z = 2.5;
    }

    combat.clearRoom();
    entityRenderer.clearRoomEntities();
    enemies = spawnPentEnemies(
      currentLayout,
      currentPentState,
      difficultyCfg,
      Date.now(),
      settings.stasisHealRate
    );
    if (worldStore.getActiveEscortQuest()) {
      entityRenderer.resetEscortNearHero(hero);
    }
    remountNeighborhood();
    worldStore.scheduleSave();

    // Check City destination completions (Escort or Courier Delivery) upon arriving!
    if (currentLayout.isCity) {
      const escort = worldStore.getActiveEscortQuest();
      if (escort && escort.targetTileId === currentCoord.id) {
        worldStore.updateQuest(escort.id, { status: 'ready' });
        hud.openQuestDialog(escort);
        return;
      }
      const delivery = worldStore.getDeliveryQuestForCity(currentCoord.id);
      if (delivery) {
        worldStore.updateQuest(delivery.id, { status: 'ready' });
        hud.openQuestDialog(delivery);
        return;
      }
    }

    if (opts.announce) {
      hud.showToast(opts.announce, '#fbbf24');
    } else if (newlyDiscoveredCity && cityInfo) {
      hud.showToast(
        `Discovered City: ${cityInfo.name} (Depth ${currentLayout.depth})! Safe Haven`,
        '#fbbf24'
      );
    } else if (newlyRevealedQuest && !currentLayout.isCity) {
      hud.showToast(
        `Met ${newlyRevealedQuest.npcName}! Press [E] nearby to talk`,
        '#34d399'
      );
    } else if (currentLayout.isExit) {
      hud.showToast(
        `Exit Sanctum Discovered! · Level ${currentLayout.depth} (Defeat Warden to Unseal)`,
        '#34d399'
      );
    } else if (currentLayout.isHome) {
      hud.showToast('Origin Haven · City Sanctuary (Talk to Herald for Quests)', '#fbbf24');
    } else if (currentLayout.isCity) {
      hud.showToast(`${currentLayout.cityName} · City Haven (Depth ${currentLayout.depth})`, '#fbbf24');
    } else if (currentLayout.isShrine) {
      hud.showToast(
        `Origin Shrine Discovered! · Level ${currentLayout.depth} (Contains Exact Origin)`,
        '#c084fc'
      );
    } else {
      const phase = currentCoord.sigma === 0 ? 'Day' : 'Night';
      const bInfo = BIOMES[currentLayout.biome] || BIOMES.city;
      hud.showToast(
        `Depth ${currentLayout.depth} · ${bInfo.icon} ${bInfo.label} (${phase})`,
        currentCoord.sigma === 0 ? '#fbbf24' : '#818cf8'
      );
    }
  }

  function findNearbyInteract() {
    // 0. Maze Exit Portal
    if (currentLayout.isExit && currentLayout.exitPortal) {
      const ep = currentLayout.exitPortal;
      if (Math.hypot(hero.x - ep.x, hero.z - ep.z) < 3.4) {
        const aliveCount = enemies.filter((e) => e.alive).length;
        const remKeys = worldStore.getRemainingKeystones();
        const unlocked = worldStore.isExitUnlocked(aliveCount);
        const reason =
          aliveCount > 0
            ? `Defeat the Exit Warden & escorts (${aliveCount} left)`
            : `Activate ${remKeys} remaining Keystone(s)`;
        return { kind: 'exit', unlocked, reason };
      }
    }
    // 0b. Maze Resonance Keystone
    if (
      currentLayout.isKeystone &&
      currentLayout.keystoneAltar &&
      !worldStore.isKeystoneActivated(currentCoord.id)
    ) {
      const ka = currentLayout.keystoneAltar;
      if (Math.hypot(hero.x - ka.x, hero.z - ka.z) < 3.0) {
        return { kind: 'keystone' };
      }
    }
    // 1. Quest Giver NPC in this pent
    const roomQuest = worldStore.getQuestAtTile(currentCoord.id);
    if (
      roomQuest &&
      roomQuest.status !== 'completed' &&
      !(roomQuest.type === 'escort' && roomQuest.status === 'active')
    ) {
      if (Math.hypot(hero.x - roomQuest.x, hero.z - roomQuest.z) < 3.0) {
        return { kind: 'npc', quest: roomQuest };
      }
    }
    // 2. Quest Artifact in this pent
    const artifactQuest = worldStore.getArtifactQuestForTile(currentCoord.id);
    if (artifactQuest && Math.hypot(hero.x, hero.z) < 2.8) {
      return { kind: 'artifact', quest: artifactQuest };
    }
    // 3. Unopened Origin Shrine chest
    if (currentLayout.isShrine && !currentPentState.chestOpened && currentLayout.shrineChest) {
      const c = currentLayout.shrineChest;
      if (Math.hypot(hero.x - c.x, hero.z - c.z) < 2.8) {
        return { kind: 'chest', chest: c };
      }
    }
    // 4. Nearest ground loot drop
    let best = null;
    let bestDist = 2.6;
    for (const drop of currentPentState.groundLoot) {
      const d = Math.hypot(hero.x - drop.x, hero.z - drop.z);
      if (d < bestDist) {
        bestDist = d;
        best = drop;
      }
    }
    if (best) return { kind: 'loot', drop: best };
    return null;
  }

  const combatCallbacks = {
    onSfx: (name) => {
      sfx.play(name);
      if (name === 'castNova') sceneManager.addScreenShake(0.45);
      else if (name === 'meleeHit') sceneManager.addScreenShake(0.18);
    },
    onEnemyKilled: (enemy, leveledUp) => {
      sceneManager.addScreenShake(0.32);
      worldStore.recordEnemyKill(
        currentCoord.id,
        enemy.slot,
        enemy.carriedItem,
        enemy.x,
        enemy.z
      );
      if (leveledUp) {
        sfx.play('levelUp');
        hud.showToast(`Level Up! You reached Level ${hero.level}`, '#4ade80');
        remountNeighborhood();
      }
      // Check if clearing this pent satisfies any active 'cull' quest or unseals Exit Portal
      const remaining = enemies.filter((e) => e.alive).length;
      if (remaining === 0) {
        if (currentLayout.isExit && worldStore.isExitUnlocked(0)) {
          sceneManager.setExitPortalUnlocked(true);
          sfx.play('levelUp');
          hud.showToast('Exit Portal Unsealed! Press [E] at center to finish the Maze', '#34d399');
        }
        for (const q of worldStore.getActiveQuests()) {
          if (q.type === 'cull' && q.status === 'active' && q.targetTileId === currentCoord.id) {
            worldStore.updateQuest(q.id, { status: 'ready' });
            sfx.play('pickup');
            hud.showToast(`Menace Cleared! Return to ${q.npcName}`, '#4ade80');
          }
        }
      }
    },
    onHeroHit: () => {
      sfx.play('heroHit');
      sceneManager.addScreenShake(0.5);
      if (hero.hp <= 0) {
        heroDeaths += 1;
        hero.respawnAtHome();
        enterPent(ORIGIN_COORD, {
          spawnAtCenter: true,
          announce: 'Defeated! Awakened at Home Sanctuary (cleared pents remain cleared)',
        });
      }
    },
  };

  const input = new InputManager(canvas, {
    onMelee: () => {
      if (!hud.atlasOpen && !hud.dialogOpen && !hud.victoryOpen) {
        combat.tryMelee(hero, enemies, currentLayout, combatCallbacks);
      }
    },
    onBolt: () => {
      if (!hud.atlasOpen && !hud.dialogOpen) combat.tryBolt(hero, combatCallbacks);
    },
    onNova: () => {
      if (!hud.atlasOpen && !hud.dialogOpen && !hud.victoryOpen) {
        combat.tryNova(hero, enemies, combatCallbacks);
      }
    },
    onDash: () => {
      if (!hud.atlasOpen && !hud.dialogOpen && !hud.victoryOpen) {
        const basis = sceneManager.getCameraBasisXZ();
        const isTurnMode =
          settings.cameraMode === 'turncentric' || settings.cameraMode === 'firstperson';
        const mv = isTurnMode
          ? input.getTurnCentricInput(basis).move
          : input.getMoveVector(basis);
        hero.triggerDash(mv.x, mv.z);
      }
    },
    onInteract: () => {
      if (hud.atlasOpen) return;
      if (hud.dialogOpen) {
        if (hud.activeDialogQuest && (hud.activeDialogQuest.status === 'available' || hud.activeDialogQuest.status === 'ready')) {
          handleQuestDialogAction(hud.activeDialogQuest);
        }
        hud.closeDialog();
        return;
      }
      const target = findNearbyInteract();
      if (!target) return;
      if (target.kind === 'exit') {
        if (target.unlocked) {
          const stats = worldStore.markMazeCompleted();
          sfx.play('levelUp');
          hud.openVictoryModal(stats, hero);
        } else {
          hud.showToast(target.reason, '#fbbf24');
        }
      } else if (target.kind === 'keystone') {
        if (worldStore.activateKeystone(currentCoord.id)) {
          sceneManager.markKeystoneActivated();
          sfx.play('chest');
          const rem = worldStore.getRemainingKeystones();
          hud.showToast(
            rem === 0
              ? 'All Keystones Activated! The Exit Portal can now be unsealed!'
              : `Keystone Activated! (${rem} remaining)`,
            '#22d3ee'
          );
        }
      } else if (target.kind === 'npc') {
        hud.openQuestDialog(target.quest);
      } else if (target.kind === 'artifact') {
        worldStore.updateQuest(target.quest.id, {
          artifactCollected: true,
          status: 'ready',
        });
        sfx.play('chest');
        hud.showToast(
          `Collected ${target.quest.artifactName}! Return to ${target.quest.npcName}`,
          '#22d3ee'
        );
      } else if (target.kind === 'chest') {
        const opened = worldStore.openShrineChest(
          currentCoord.id,
          target.chest.item,
          target.chest.x,
          target.chest.z + 1.5
        );
        if (opened) {
          sceneManager.markChestOpened();
          sfx.play('chest');
          hud.showToast(`Origin Chest Opened: ${target.chest.item.name}!`, '#fbbf24');
        }
      } else if (target.kind === 'loot') {
        const removed = worldStore.removeGroundLoot(currentCoord.id, target.drop.dropId);
        if (removed) {
          const prev = hero.equip(removed.item);
          if (prev) {
            worldStore.addGroundLoot(currentCoord.id, prev, hero.x, hero.z);
          }
          sfx.play('pickup');
          hud.showToast(`Equipped ${removed.item.name}`, '#4ade80');
          worldStore.scheduleSave();
        }
      }
    },
    onWheelZoom: (delta) => {
      if (!hud.atlasOpen) updateSettings({ cameraZoom: settings.cameraZoom + delta });
    },
    onOrbitYaw: (deltaDeg) => {
      if (!hud.atlasOpen) {
        let next = settings.cameraYaw + deltaDeg;
        if (next > 180) next -= 360;
        if (next < -180) next += 360;
        updateSettings({ cameraYaw: next });
      }
    },
    onCycleCamera: cycleCameraMode,
    onToggleSettings: () => hud.toggleSettings(),
    onToggleAtlas: () => hud.toggleAtlas(),
    onRecallHome: () =>
      enterPent(ORIGIN_COORD, { spawnAtCenter: true, announce: 'Returned to Home Sanctuary' }),
    onEscape: () => {
      if (hud.victoryOpen) hud.closeVictoryModal();
      else if (hud.dialogOpen) hud.closeDialog();
      else if (hud.atlasOpen) hud.setAtlasOpen(false);
      else if (hud.settingsOpen) hud.setSettingsOpen(false);
    },
  });

  enterPent(currentCoord, { spawnAtCenter: !savedHero });

  window.__PENT_CRAWLER__ = {
    getState: () => ({
      worldMode: worldStore.worldMode,
      tileId: currentCoord.id,
      depth: currentLayout.depth,
      latticeDepth: currentLayout.latticeDepth,
      mazeDist: currentLayout.mazeDist,
      openEdges: currentLayout.openEdges,
      boundaryEdges: currentLayout.boundaryEdges,
      sigma: currentCoord.sigma,
      isHome: currentLayout.isHome,
      isShrine: currentLayout.isShrine,
      isExit: currentLayout.isExit,
      isKeystone: currentLayout.isKeystone,
      mazeStats: worldStore.getMazeStats(),
      hero: hero.snapshot(),
      settings,
      difficulty: difficultyCfg.id,
      visitedCount: worldStore.pents.size,
      aliveEnemies: enemies.filter((e) => e.alive).length,
    }),
    setSettings: (patch, rebuild = true) => updateSettings(patch, rebuild),
    setWorldMode: (mode, mazePatch = null) => switchWorldMode(mode, mazePatch),
    generateNewMaze: (seedOverride = null) => generateNewMazeRun(seedOverride),
    teleportTo: (coordId) => enterPent(parseCoordId(coordId), { spawnAtCenter: true }),
    stepEdge: (k) => {
      if (currentLayout.openEdges && !currentLayout.openEdges[k]) return false;
      enterPent(neighborOf(currentCoord, k), { spawnAtCenter: true });
      return true;
    },
  };

  // Standardized read-only playtest observation adapter (visible state only; no cheating)
  window.__cognotikPlaytest = Object.freeze({
    version: 1,
    gameId: 'pent-crawler',
    getConfig() {
      const diffId = difficultyCfg?.id || DEFAULT_DIFFICULTY;
      const params = new URLSearchParams();
      if (diffId && diffId !== DEFAULT_DIFFICULTY) params.set('difficulty', diffId);
      if (worldStore.worldSeed) params.set('seed', worldStore.worldSeed);
      const qs = params.toString();
      return {
        difficultyId: diffId,
        levelOrMode: worldStore.worldMode || 'open',
        seed: worldStore.worldSeed,
        params: {
          enemyHpMult: difficultyCfg.enemyHpMult,
          enemyDmgMult: difficultyCfg.enemyDmgMult,
          enemySpeedMult: difficultyCfg.enemySpeedMult,
          enemyWindupMult: difficultyCfg.enemyWindupMult,
          heroInvulnTime: difficultyCfg.heroInvulnTime,
          xpGainMult: difficultyCfg.xpGainMult,
        },
        shareUrl: qs ? `../../index.html?${qs}` : '../../index.html',
      };
    },
    getPhase() {
      if (hud.victoryOpen) return 'won';
      if (hud.atlasOpen || hud.dialogOpen || hud.settingsOpen) return 'paused';
      return 'playing';
    },
    getMetrics() {
      const visited = worldStore.pents.size;
      const score =
        hero.kills * 120 +
        hero.xp +
        (hero.level - 1) * 150 +
        Math.max(0, visited - 1) * 45;
      const progress = Math.min(1, Math.max(0, visited - 1) * 0.12 + hero.kills * 0.15);
      return {
        score: Math.round(score),
        elapsedMs: Math.round(runElapsedSec * 1000),
        lives: Math.max(0, Math.round(hero.hp)),
        moves: visited,
        progress,
        mistakes: heroDeaths,
        custom: {
          hp: Math.round(hero.hp),
          maxHp: hero.maxHp,
          level: hero.level,
          kills: hero.kills,
          visitedPents: visited,
          deepestDepth: hero.deepestDepth,
          tileId: currentCoord.id,
        },
      };
    },
    getVisibleState() {
      const openArchways = [];
      const verts = currentLayout?.localVertsXZ || [];
      const openEdges = currentLayout?.openEdges || [true, true, true, true, true];
      for (let k = 0; k < 5; k += 1) {
        if (!openEdges[k] || verts.length < 5) continue;
        const a = verts[k];
        const b = verts[(k + 1) % 5];
        openArchways.push({
          edge: k,
          x: Number(((a[0] + b[0]) * 0.5).toFixed(2)),
          z: Number(((a[1] + b[1]) * 0.5).toFixed(2)),
        });
      }
      const basis = sceneManager.getCameraBasisXZ();
      return {
        tileId: currentCoord.id,
        isHome: Boolean(currentLayout?.isHome),
        depth: currentLayout?.depth ?? 0,
        cameraBasis: {
          fwdX: Number(basis.fwdX.toFixed(3)),
          fwdZ: Number(basis.fwdZ.toFixed(3)),
          rightX: Number(basis.rightX.toFixed(3)),
          rightZ: Number(basis.rightZ.toFixed(3)),
        },
        hero: {
          x: Number(hero.x.toFixed(2)),
          z: Number(hero.z.toFixed(2)),
          hp: Math.round(hero.hp),
          maxHp: hero.maxHp,
          mana: Math.round(hero.mana),
          facingAngle: Number(hero.facingAngle.toFixed(2)),
          dashCd: Number(hero.dashCd.toFixed(2)),
          novaCd: Number(hero.novaCd.toFixed(2)),
        },
        enemies: enemies
          .filter((e) => e.alive)
          .map((e) => ({
            x: Number(e.x.toFixed(2)),
            z: Number(e.z.toFixed(2)),
            hp: Math.round(e.hp),
            maxHp: Math.round(e.maxHp),
            state: e.state || 'idle',
          })),
        openArchways,
      };
    },
  });

  let lastTime = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;
    if (!hud.atlasOpen && !hud.dialogOpen && !hud.victoryOpen && !hud.settingsOpen) {
      runElapsedSec += dt;
    }

    const isTurnCentric = settings.cameraMode === 'turncentric';
    const isFirstPerson = settings.cameraMode === 'firstperson';
    const isWorldTurnMode = isTurnCentric || isFirstPerson;

    let aimWorldXZ = null;
    if (!isWorldTurnMode && input.hasMouse) {
      aimWorldXZ = sceneManager.screenToFloorXZ(input.mouseNdc.x, input.mouseNdc.y);
      if (aimWorldXZ) {
        hero.facingAngle = Math.atan2(aimWorldXZ.z - hero.z, aimWorldXZ.x - hero.x);
      }
    }

    let healing = false;
    let isMoving = false;
    if (!hud.atlasOpen && !hud.dialogOpen && !hud.victoryOpen) {
      let basis = sceneManager.getCameraBasisXZ();
      let mv;
      if (isWorldTurnMode) {
        const tc = input.getTurnCentricInput(basis);
        if (tc.turn !== 0) {
          let nextYaw = settings.cameraYaw + tc.turn * settings.turnSpeed * dt;
          if (nextYaw > 180) nextYaw -= 360;
          if (nextYaw < -180) nextYaw += 360;
          settings.cameraYaw = nextYaw;
          basis = sceneManager.getCameraBasisXZ();
        }
        mv = { x: tc.move.x, z: tc.move.z };
        // Hero stays locked facing forward while turning rotates the world around them
        hero.facingAngle = Math.atan2(basis.fwdZ, basis.fwdX);
      } else {
        mv = input.getMoveVector(basis);
        if (!input.hasMouse && (mv.x !== 0 || mv.z !== 0)) {
          hero.facingAngle = Math.atan2(mv.z, mv.x);
        }
      }
      isMoving = Math.hypot(mv.x, mv.z) > 0.05;

      if (input.leftDown) combat.tryMelee(hero, enemies, currentLayout, combatCallbacks);
      if (input.rightDown) combat.tryBolt(hero, combatCallbacks);

      const aliveCount = enemies.filter((e) => e.alive).length;
      const res = hero.update(dt, mv, currentLayout, aliveCount, difficultyCfg, {
        moveSpeedMult: settings.moveSpeedMult,
        sanctuaryHealMult: settings.sanctuaryHealMult,
      });
      healing = res.healing;

      if (res.crossedEdge !== -1) {
        const [ox, oz] = neighborOffsetXZ(currentCoord.sigma, res.crossedEdge);
        const nextCoord = neighborOf(currentCoord, res.crossedEdge);
        hero.x -= ox;
        hero.z -= oz;
        sceneManager.shiftCameraBy(-ox, -oz);
        sfx.play(nextCoord.sigma === 0 ? 'edgeDay' : 'edgeNight');
        worldStore.recordMazeStep();
        enterPent(nextCoord, { spawnAtCenter: false });
      } else {
        const enemyEvents = [];
        updateEnemies(dt, enemies, hero, currentLayout, enemyEvents, difficultyCfg);
        for (const evt of enemyEvents) {
          if (evt.type === 'enemyBolt') {
            combat.spawnEnemyBolt(evt);
          } else if (evt.type === 'enemyMeleeHit') {
            const dealt = hero.takeDamage(evt.damage, difficultyCfg);
            if (dealt > 0) {
              combat.spawnFloater(hero.x, hero.z, `-${dealt}`, '#f87171');
              combatCallbacks.onHeroHit(dealt);
            }
          }
        }
        combat.update(dt, hero, enemies, currentLayout, combatCallbacks, difficultyCfg);
      }
    }

    sceneManager.update(dt, hero.x, hero.z, isMoving);
    entityRenderer.sync(
      now / 1000,
      hero,
      enemies,
      currentPentState,
      combat,
      aimWorldXZ,
      currentCoord.sigma,
      sceneManager.camera,
      {
        roomQuest: worldStore.getQuestAtTile(currentCoord.id),
        escortQuest: worldStore.getActiveEscortQuest(),
        artifactQuest: worldStore.getArtifactQuestForTile(currentCoord.id),
        torchMode: settings.torchMode,
        isFirstPerson: sceneManager.isEyeView(),
      }
    );
    sceneManager.render();

    hud.update({
      hero,
      layout: currentLayout,
      enemies,
      worldStore,
      combat,
      sceneManager,
      nearbyInteract: findNearbyInteract(),
      healing,
    });
  }

  requestAnimationFrame(tick);
}

boot();
