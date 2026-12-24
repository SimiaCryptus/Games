// hud.js
// Manages ornate DOM HUD chrome, ability cooldown masks, floating damage numbers,
// loot comparison prompts, Multi-Sheet Atlas modal, and the Viewport & Customization drawer.

import {
  RARITIES,
  xpForNextLevel,
  threatColor,
  MELEE_COOLDOWN,
  BOLT_COOLDOWN,
  BOLT_COST,
  NOVA_COOLDOWN,
  NOVA_COST,
  HERO_DASH_COOLDOWN,
} from '../config.js';
import { CAMERA_PRESETS } from '../settings.js';
import { coordToLabel, coordToXY } from '../math/pentCoord.js';
import { WORLD_SCALE } from '../config.js';
import { BIOMES } from '../world/biomes.js';
import { formatItemStats, itemScore } from '../gameplay/loot.js';
import { drawAtlas } from '../render/atlasCanvas.js';

const MINIMAP_PX = { small: 120, medium: 160, large: 220 };

export class Hud {
  constructor(settings, callbacks) {
    this.settings = settings;
    this.callbacks = callbacks;
    this.el = {
      phasePill: document.getElementById('phase-pill'),
      diffPill: document.getElementById('diff-pill'),
      modePill: document.getElementById('mode-pill'),
      mazeProgress: document.getElementById('maze-progress'),
      mazeConfigPanel: document.getElementById('maze-config-panel'),
      victoryModal: document.getElementById('victory-modal'),
      victorySub: document.getElementById('victory-sub'),
      victoryStats: document.getElementById('victory-stats'),
      diffSelect: document.getElementById('opt-difficulty'),
      pentTitle: document.getElementById('pent-title'),
      pentSub: document.getElementById('pent-sub'),
      pentCoord: document.getElementById('pent-coord'),
      originArrow: document.getElementById('origin-arrow'),
      originDist: document.getElementById('origin-dist'),
      questTracker: document.getElementById('quest-tracker'),
      dialogModal: document.getElementById('dialog-modal'),
      dialogGlyph: document.getElementById('dialog-glyph'),
      dialogNpcName: document.getElementById('dialog-npc-name'),
      dialogNpcTitle: document.getElementById('dialog-npc-title'),
      dialogText: document.getElementById('dialog-text'),
      dialogQuestTitle: document.getElementById('dialog-quest-title'),
      dialogQuestReward: document.getElementById('dialog-quest-reward'),
      btnDialogPrimary: document.getElementById('btn-dialog-primary'),
      btnDialogClose: document.getElementById('btn-dialog-close'),
      heroLevel: document.getElementById('hero-level'),
      heroStatsInline: document.getElementById('hero-stats-inline'),
      hpRow: document.getElementById('hp-row'),
      hpBar: document.getElementById('hp-bar'),
      hpText: document.getElementById('hp-text'),
      manaBar: document.getElementById('mana-bar'),
      manaText: document.getElementById('mana-text'),
      xpBar: document.getElementById('xp-bar'),
      xpText: document.getElementById('xp-text'),
      gearPanel: document.getElementById('gear-panel'),
      interactPrompt: document.getElementById('interact-prompt'),
      toast: document.getElementById('toast-banner'),
      floatersLayer: document.getElementById('floaters-layer'),
      miniWrap: document.getElementById('minimap-wrap'),
      miniMap: document.getElementById('minimap-canvas'),
      atlasModal: document.getElementById('atlas-modal'),
      atlasCanvas: document.getElementById('atlas-canvas'),
      atlasStats: document.getElementById('atlas-stats'),
      drawer: document.getElementById('settings-drawer'),
      cdMelee: document.getElementById('cd-melee'),
      cdBolt: document.getElementById('cd-bolt'),
      cdNova: document.getElementById('cd-nova'),
      cdDash: document.getElementById('cd-dash'),
      btnCam: document.getElementById('btn-cam'),
      btnMute: document.getElementById('btn-mute'),
      btnSettings: document.getElementById('btn-settings'),
      fpCrosshair: document.getElementById('fp-crosshair'),
      minimapCompass: document.getElementById('minimap-compass'),
    };

    this.atlasOpen = false;
    this.settingsOpen = false;
    this.dialogOpen = false;
    this.victoryOpen = false;
    this.activeDialogQuest = null;
    this.sheetFilter = 'both';
    this._toastTimer = null;

    this._bindToolbar();
    this._bindDrawer();
    this._bindDialog();
    this._bindVictoryModal();
    this.syncSettingsUI(settings);
  }

  _bindVictoryModal() {
    document.getElementById('btn-victory-next')?.addEventListener('click', () => {
      this.closeVictoryModal();
      this.callbacks.onNextMaze?.();
    });
    document.getElementById('btn-victory-explore')?.addEventListener('click', () => {
      this.closeVictoryModal();
    });
    document.getElementById('btn-victory-open')?.addEventListener('click', () => {
      this.closeVictoryModal();
      this.callbacks.onWorldModeChange?.('open');
    });
  }

  openVictoryModal(stats, hero) {
    if (!this.el.victoryModal || !stats) return;
    this.victoryOpen = true;
    const mins = Math.floor(stats.elapsedSec / 60);
    const secs = String(stats.elapsedSec % 60).padStart(2, '0');
    const pct = Math.round((stats.visitedRooms / Math.max(1, stats.totalRooms)) * 100);
    if (this.el.victorySub) {
      this.el.victorySub.textContent = `Seed "${stats.seed}" · ${stats.config?.mazeSize || 'medium'} (${stats.config?.mazeAlgorithm || 'backtracker'})`;
    }
    if (this.el.victoryStats) {
      this.el.victoryStats.innerHTML = `
        <div class="vstat-box"><div class="vstat-label">Rooms Discovered</div><div class="vstat-val">${stats.visitedRooms} / ${stats.totalRooms} (${pct}%)</div></div>
        <div class="vstat-box"><div class="vstat-label">Time Elapsed</div><div class="vstat-val">${mins}:${secs}</div></div>
        <div class="vstat-box"><div class="vstat-label">Steps Taken</div><div class="vstat-val">${stats.stepsTaken} (Optimal: ${stats.shortestPathLength})</div></div>
        <div class="vstat-box"><div class="vstat-label">Enemies Defeated</div><div class="vstat-val">${hero?.kills ?? 0}</div></div>
      `;
    }
    this.el.victoryModal.classList.remove('hidden');
  }

  closeVictoryModal() {
    this.victoryOpen = false;
    this.el.victoryModal?.classList.add('hidden');
  }

  _bindDialog() {
    this.el.btnDialogClose?.addEventListener('click', () => this.closeDialog());
    this.el.btnDialogPrimary?.addEventListener('click', () => {
      if (this.activeDialogQuest) {
        this.callbacks.onQuestDialogAction?.(this.activeDialogQuest);
      }
      this.closeDialog();
    });
  }

  openQuestDialog(quest) {
    if (!quest || !this.el.dialogModal) return;
    this.activeDialogQuest = quest;
    this.dialogOpen = true;
    this.el.dialogGlyph.textContent = quest.npcGlyph || '🧭';
    this.el.dialogNpcName.textContent = quest.npcName;
    this.el.dialogNpcTitle.textContent = quest.npcTitle;

    const text =
      quest.status === 'ready' || quest.status === 'completed'
        ? quest.dialog.complete
        : quest.status === 'active'
          ? quest.dialog.inProgress
          : quest.dialog.intro;
    this.el.dialogText.textContent = `"${text}"`;

    this.el.dialogQuestTitle.textContent = quest.title;
    const itemStats = formatItemStats(quest.rewardItem).join(' · ');
    this.el.dialogQuestReward.textContent = `Reward: +${quest.rewardXp} XP · ${quest.rewardItem.name} (${itemStats})`;

    if (quest.status === 'available') {
      this.el.btnDialogPrimary.classList.remove('hidden');
      this.el.btnDialogPrimary.textContent = 'Accept Quest [E]';
    } else if (quest.status === 'ready') {
      this.el.btnDialogPrimary.classList.remove('hidden');
      this.el.btnDialogPrimary.textContent = 'Claim Reward [E]';
    } else {
      this.el.btnDialogPrimary.classList.add('hidden');
    }

    this.el.dialogModal.classList.remove('hidden');
  }

  closeDialog() {
    this.dialogOpen = false;
    this.activeDialogQuest = null;
    this.el.dialogModal?.classList.add('hidden');
  }

  _bindToolbar() {
    this.el.btnCam?.addEventListener('click', () => this.callbacks.onCycleCamera?.());
    document.getElementById('btn-atlas')?.addEventListener('click', () => this.toggleAtlas());
    document.getElementById('btn-atlas-close')?.addEventListener('click', () => this.setAtlasOpen(false));
    document.getElementById('btn-home')?.addEventListener('click', () => this.callbacks.onRecallHome?.());
    this.el.btnSettings?.addEventListener('click', () => this.toggleSettings());
    this.el.modePill?.addEventListener('click', () => {
      this.setSettingsOpen(true);
      document.querySelectorAll('.tab-btn').forEach((b) =>
        b.classList.toggle('active', b.dataset.tab === 'generation')
      );
      document.querySelectorAll('.tab-pane').forEach((p) =>
        p.classList.toggle('active', p.dataset.pane === 'generation')
      );
    });
    document.getElementById('btn-settings-close')?.addEventListener('click', () => this.setSettingsOpen(false));
    document.getElementById('btn-reset')?.addEventListener('click', () => {
      if (confirm('Start a brand-new run? All permanent pent progress will be reset.')) {
        this.callbacks.onResetRun?.();
      }
    });
    document.getElementById('btn-defaults')?.addEventListener('click', () => {
      this.callbacks.onResetSettings?.();
    });
    this.el.btnMute?.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute?.();
      this.el.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    document.querySelectorAll('[data-sheet-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sheetFilter = btn.dataset.sheetFilter;
        document.querySelectorAll('[data-sheet-filter]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
      });
    });
  }

  _bindDrawer() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-pane').forEach((p) =>
          p.classList.toggle('active', p.dataset.pane === tab)
        );
      });
    });

    // Camera presets
    document.querySelectorAll('[data-cam-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.camPreset;
        const p = CAMERA_PRESETS[id];
        if (!p) return;
        this.callbacks.onSettingChange?.({
          cameraMode: id,
          cameraPitch: p.pitchDeg,
          cameraZoom: p.zoom,
          cameraFov: p.fov,
        });
      });
    });

    // Sliders
    const bindRange = (id, key, rebuild = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        this.callbacks.onSettingChange?.({ [key]: parseFloat(el.value) }, rebuild);
      });
    };
    bindRange('opt-zoom', 'cameraZoom');
    bindRange('opt-pitch', 'cameraPitch');
    bindRange('opt-yaw', 'cameraYaw');
    bindRange('opt-fov', 'cameraFov');
    bindRange('opt-turn-speed', 'turnSpeed');
    bindRange('opt-exposure', 'exposure');
    bindRange('opt-night-bright', 'nightBrightness');
    bindRange('opt-torch-bright', 'torchBrightness');
    bindRange('opt-torch-rad', 'torchRadius');
    bindRange('opt-fog', 'fogDensity');
    bindRange('opt-neighbor-op', 'neighborOpacity', true);
    bindRange('opt-move-speed', 'moveSpeedMult');
    bindRange('opt-stasis-heal', 'stasisHealRate');
    bindRange('opt-sanctuary-heal', 'sanctuaryHealMult');
    bindRange('opt-quest-chance', 'questGiverChance');
    bindRange('opt-biome-adj', 'biomeAdjacencyWeight');
    bindRange('opt-dungeon-weight', 'dungeonWildWeight');
    bindRange('opt-init-cities', 'initialCities');
    bindRange('opt-prop-density', 'propDensityMult', true);
    bindRange('opt-maze-loop', 'mazeLoopChance');

    // World Mode & Maze Configuration buttons
    document.querySelectorAll('[data-world-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.worldMode;
        if (mode !== this.settings.worldMode) {
          this.callbacks.onWorldModeChange?.(mode);
        }
      });
    });
    document.querySelectorAll('[data-maze-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSettingChange?.({ mazeSize: btn.dataset.mazeSize });
      });
    });
    document.querySelectorAll('[data-maze-algo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSettingChange?.({ mazeAlgorithm: btn.dataset.mazeAlgo });
      });
    });
    document.querySelectorAll('[data-maze-goal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSettingChange?.({ mazeGoalType: btn.dataset.mazeGoal });
      });
    });
    document.getElementById('btn-new-maze')?.addEventListener('click', () => {
      const inp = document.getElementById('opt-seed');
      const nextSeed = inp?.value?.trim() || this.settings.worldSeed;
      this.callbacks.onGenerateNewMaze?.(nextSeed);
    });

    document.getElementById('btn-snap-north')?.addEventListener('click', () => {
      this.callbacks.onSettingChange?.({ cameraYaw: 0 });
    });

    document.getElementById('btn-apply-seed')?.addEventListener('click', () => {
      const inp = document.getElementById('opt-seed');
      const nextSeed = inp?.value?.trim();
      if (!nextSeed) return;
      if (confirm(`Start a new run with seed "${nextSeed}"? Current run progress will reset.`)) {
        this.callbacks.onSettingChange?.({ worldSeed: nextSeed });
        this.callbacks.onResetRun?.(nextSeed);
      }
    });

    // Torch deployment mode
    document.querySelectorAll('[data-torch-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSettingChange?.({ torchMode: btn.dataset.torchMode });
      });
    });

    // Visual themes
    document.querySelectorAll('[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSettingChange?.({ visualTheme: btn.dataset.theme }, true);
      });
    });

    // DPR buttons
    document.querySelectorAll('[data-dpr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSettingChange?.({ pixelRatioCap: parseFloat(btn.dataset.dpr) });
      });
    });

    // Minimap sizes
    document.querySelectorAll('[data-mm-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSettingChange?.({ minimapSize: btn.dataset.mmSize });
      });
    });

    // Difficulty select
    this.el.diffSelect?.addEventListener('change', () => {
      this.callbacks.onDifficultyChange?.(this.el.diffSelect.value);
    });

    // Checkboxes
    const bindCheck = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        this.callbacks.onSettingChange?.({ [key]: el.checked });
      });
    };
    bindCheck('opt-shadows', 'shadows');
    bindCheck('opt-particles', 'particles');
    bindCheck('opt-coords', 'showCoords');
    bindCheck('opt-floaters', 'showFloaters');
    bindCheck('opt-shake', 'screenShake');
    bindCheck('opt-maze-full-shell', 'mazeFullShell');
  }

  syncSettingsUI(s) {
    this.settings = s;
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v;
    };
    const setText = (id, t) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };
    const setCheck = (id, b) => {
      const el = document.getElementById(id);
      if (el) el.checked = !!b;
    };

    const zoomEl = document.getElementById('opt-zoom');
    if (zoomEl) {
      zoomEl.min = s.cameraMode === 'firstperson' ? '0' : '0.65';
      zoomEl.max = s.cameraMode === 'firstperson' ? '1.15' : '1.55';
      zoomEl.value = s.cameraZoom;
    }
    setText(
      'val-zoom',
      s.cameraMode === 'firstperson' && s.cameraZoom <= 0.12
        ? 'Eye (FP)'
        : `${s.cameraZoom.toFixed(2)}×`
    );
    setVal('opt-pitch', s.cameraPitch);
    setText('val-pitch', `${Math.round(s.cameraPitch)}°`);
    setVal('opt-yaw', s.cameraYaw);
    setText('val-yaw', `${Math.round(s.cameraYaw)}°`);
    setVal('opt-fov', s.cameraFov);
    setText('val-fov', `${Math.round(s.cameraFov)}°`);
    setVal('opt-turn-speed', s.turnSpeed);
    setText('val-turn-speed', `${Math.round(s.turnSpeed)}°/s`);
    setVal('opt-exposure', s.exposure);
    setText('val-exposure', `${s.exposure.toFixed(2)}×`);
    setVal('opt-night-bright', s.nightBrightness);
    setText('val-night-bright', `${s.nightBrightness.toFixed(2)}×`);
    setVal('opt-torch-bright', s.torchBrightness);
    setText('val-torch-bright', `${s.torchBrightness.toFixed(2)}×`);
    setVal('opt-torch-rad', s.torchRadius);
    setText('val-torch-rad', `${Math.round(s.torchRadius)}m`);
    setVal('opt-fog', s.fogDensity);
    setText('val-fog', s.fogDensity.toFixed(4));
    setVal('opt-neighbor-op', s.neighborOpacity);
    setText('val-neighbor-op', `${Math.round(s.neighborOpacity * 100)}%`);
    setVal('opt-move-speed', s.moveSpeedMult);
    setText('val-move-speed', `${s.moveSpeedMult.toFixed(2)}×`);
    setVal('opt-stasis-heal', s.stasisHealRate);
    setText('val-stasis-heal', `${(s.stasisHealRate * 100).toFixed(1)}%/s`);
    setVal('opt-sanctuary-heal', s.sanctuaryHealMult);
    setText('val-sanctuary-heal', `${s.sanctuaryHealMult.toFixed(2)}×`);
    setVal('opt-seed', s.worldSeed);
    setVal('opt-quest-chance', s.questGiverChance);
    setText('val-quest-chance', `${Math.round(s.questGiverChance * 100)}%`);
    setVal('opt-biome-adj', s.biomeAdjacencyWeight);
    setText('val-biome-adj', s.biomeAdjacencyWeight.toFixed(1));
    setVal('opt-dungeon-weight', s.dungeonWildWeight);
    setText('val-dungeon-weight', s.dungeonWildWeight.toFixed(2));
    setVal('opt-init-cities', s.initialCities);
    setText('val-init-cities', `${s.initialCities}`);
    setVal('opt-prop-density', s.propDensityMult);
    setText('val-prop-density', `${s.propDensityMult.toFixed(2)}×`);
    setVal('opt-maze-loop', s.mazeLoopChance);
    setText('val-maze-loop', `${Math.round((s.mazeLoopChance || 0) * 100)}%`);

    setCheck('opt-shadows', s.shadows);
    setCheck('opt-particles', s.particles);
    setCheck('opt-coords', s.showCoords);
    setCheck('opt-floaters', s.showFloaters);
    setCheck('opt-shake', s.screenShake);
    setCheck('opt-maze-full-shell', s.mazeFullShell);

    document.querySelectorAll('[data-world-mode]').forEach((b) =>
      b.classList.toggle('active', b.dataset.worldMode === s.worldMode)
    );
    document.querySelectorAll('[data-maze-size]').forEach((b) =>
      b.classList.toggle('active', b.dataset.mazeSize === s.mazeSize)
    );
    document.querySelectorAll('[data-maze-algo]').forEach((b) =>
      b.classList.toggle('active', b.dataset.mazeAlgorithm === s.mazeAlgorithm || b.dataset.mazeAlgo === s.mazeAlgorithm)
    );
    document.querySelectorAll('[data-maze-goal]').forEach((b) =>
      b.classList.toggle('active', b.dataset.mazeGoal === s.mazeGoalType)
    );

    if (this.el.mazeConfigPanel) {
      this.el.mazeConfigPanel.classList.toggle('hidden', s.worldMode !== 'maze');
    }
    if (this.el.modePill) {
      const isMaze = s.worldMode === 'maze';
      this.el.modePill.textContent = isMaze ? '🧱 Maze' : '🌐 Open';
      this.el.modePill.className = `mode-pill ${isMaze ? 'maze' : 'open'}`;
    }

    document.querySelectorAll('[data-cam-preset]').forEach((b) =>
      b.classList.toggle('active', b.dataset.camPreset === s.cameraMode)
    );
    document.querySelectorAll('[data-torch-mode]').forEach((b) =>
      b.classList.toggle('active', b.dataset.torchMode === s.torchMode)
    );
    document.querySelectorAll('[data-theme]').forEach((b) =>
      b.classList.toggle('active', b.dataset.theme === s.visualTheme)
    );
    document.querySelectorAll('[data-dpr]').forEach((b) =>
      b.classList.toggle('active', parseFloat(b.dataset.dpr) === s.pixelRatioCap)
    );
    document.querySelectorAll('[data-mm-size]').forEach((b) =>
      b.classList.toggle('active', b.dataset.mmSize === s.minimapSize)
    );

    if (this.el.btnCam) {
      const shortMap = {
        isometric: 'Iso',
        topdown: 'Top',
        action: 'Close',
        turncentric: 'Turn',
        firstperson: 'FP',
      };
      this.el.btnCam.textContent = `🎥 ${shortMap[s.cameraMode] || 'Iso'}`;
    }

    if (this.el.fpCrosshair) {
      const inEye = s.cameraMode === 'firstperson' && s.cameraZoom <= 0.16;
      this.el.fpCrosshair.classList.toggle('hidden', !inEye);
    }

    if (this.el.pentCoord) {
      this.el.pentCoord.classList.toggle('hidden', !s.showCoords);
    }

    if (this.el.miniWrap && this.el.miniMap) {
      if (s.minimapSize === 'hidden') {
        this.el.miniWrap.classList.add('hidden');
      } else {
        this.el.miniWrap.classList.remove('hidden');
        const px = MINIMAP_PX[s.minimapSize] || 160;
        if (this.el.miniMap.width !== px) {
          this.el.miniMap.width = px;
          this.el.miniMap.height = px;
        }
      }
    }
  }

  syncDifficultyUI(info) {
    if (!info) return;
    if (this.el.diffSelect && this.el.diffSelect.value !== info.id) {
      this.el.diffSelect.value = info.id;
    }
    if (this.el.diffPill) {
      this.el.diffPill.textContent = info.shortLabel;
      this.el.diffPill.title = `Difficulty: ${info.label}`;
    }
  }

  toggleAtlas() {
    this.setAtlasOpen(!this.atlasOpen);
  }

  setAtlasOpen(open) {
    this.atlasOpen = open;
    this.el.atlasModal?.classList.toggle('hidden', !open);
  }

  toggleSettings() {
    this.setSettingsOpen(!this.settingsOpen);
  }

  setSettingsOpen(open) {
    this.settingsOpen = open;
    this.el.drawer?.classList.toggle('hidden', !open);
    this.el.btnSettings?.classList.toggle('active', open);
  }

  showToast(text, accent = '#fbbf24') {
    if (!this.el.toast) return;
    this.el.toast.textContent = text;
    this.el.toast.style.borderColor = accent;
    this.el.toast.classList.add('visible');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.el.toast.classList.remove('visible');
    }, 2600);
  }

  update({
    hero,
    layout,
    enemies,
    worldStore,
    combat,
    sceneManager,
    nearbyInteract,
    healing,
  }) {
    // 1. Pent header & phase badge
    const d = layout.depth;
    const isDay = layout.coord.sigma === 0;
    const phase = isDay ? 'Day Pent' : 'Night Pent';
    const aliveCount = enemies.filter((e) => e.alive).length;

    if (this.el.phasePill) {
      this.el.phasePill.textContent = isDay ? '☀ DAY' : '☾ NIGHT';
      this.el.phasePill.className = `phase-pill ${isDay ? 'day' : 'night'}`;
    }

    const biomeInfo = BIOMES[layout.biome] || BIOMES.city;
    if (layout.isHome) {
      this.el.pentTitle.textContent = `${layout.cityName || 'Origin Haven'} · 🏛 City`;
      this.el.pentTitle.style.color = '#fbbf24';
      this.el.pentSub.textContent = layout.cityFlavor || 'Safe Sanctuary · Auto-Healing Hearth';
    } else if (layout.isExit) {
      this.el.pentTitle.textContent = `Exit Sanctum · ★ Lvl ${d}`;
      this.el.pentTitle.style.color = '#34d399';
      const remKeys = worldStore.getRemainingKeystones();
      this.el.pentSub.textContent =
        aliveCount > 0
          ? `Defeat Exit Warden (${aliveCount} left) to unseal portal`
          : remKeys > 0
            ? `Portal Sealed · ${remKeys} Keystone(s) remaining`
            : 'Exit Portal Unsealed! Press [E] at center to complete';
    } else if (layout.isCity) {
      this.el.pentTitle.textContent = `${layout.cityName} · 🏛 City (Lvl ${d})`;
      this.el.pentTitle.style.color = '#fbbf24';
      this.el.pentSub.textContent = layout.cityFlavor || 'Safe Haven · Auto-Healing Plaza';
    } else if (layout.isShrine) {
      this.el.pentTitle.textContent = `Origin Shrine · ${biomeInfo.icon} ${biomeInfo.label} · Lvl ${d}`;
      this.el.pentTitle.style.color = '#c084fc';
      this.el.pentSub.textContent = `Contains Exact Origin (0,0) · ${
        aliveCount > 0 ? `${aliveCount} Guardians` : 'Sanctuary Cleared'
      }`;
    } else {
      const prefix = layout.mazeDist != null ? `Lvl ${d}` : `Depth ${d}`;
      const ksTag = layout.isKeystone ? ' · ❖ Keystone' : '';
      this.el.pentTitle.textContent = `${prefix} · ${biomeInfo.icon} ${biomeInfo.label}${ksTag}`;
      this.el.pentTitle.style.color = layout.isKeystone ? '#22d3ee' : threatColor(d, hero.level);
      this.el.pentSub.textContent =
        aliveCount > 0
          ? `${phase} · ${aliveCount} ${aliveCount === 1 ? 'Enemy' : 'Enemies'} Remaining`
          : `${phase} · Pent Cleared (Permanent)`;
    }

    if (this.el.mazeProgress) {
      if (worldStore.isMazeMode()) {
        const ms = worldStore.getMazeStats();
        const keyTxt =
          ms.keystonesTotal > 0
            ? ` · ❖ ${ms.keystonesActivated}/${ms.keystonesTotal}`
            : '';
        const stepTxt = layout.mazeDist != null ? ` · Step ${layout.mazeDist}` : '';
        this.el.mazeProgress.textContent = `🧱 Maze: ${ms.visitedRooms}/${ms.totalRooms} rooms${stepTxt}${keyTxt}`;
        this.el.mazeProgress.classList.remove('hidden');
      } else {
        this.el.mazeProgress.classList.add('hidden');
      }
    }
    if (this.settings.showCoords) {
      this.el.pentCoord.textContent = coordToLabel(layout.coord);
    }

    // Exact Origin Point (0, 0) HUD directional arrow (screen-aligned with camera yaw)
    if (this.el.originArrow && this.el.originDist) {
      const [tcx, tcy] = coordToXY(layout.coord);
      const heroWorldX = tcx * WORLD_SCALE + hero.x;
      const heroWorldZ = -tcy * WORLD_SCALE + hero.z;
      const toOriginX = -heroWorldX;
      const toOriginZ = -heroWorldZ;
      const distMeters = Math.hypot(toOriginX, toOriginZ);
      if (distMeters < 0.75) {
        this.el.originArrow.textContent = '★';
        this.el.originArrow.style.transform = 'rotate(0deg)';
        this.el.originDist.textContent = 'At Exact Origin (0,0)';
      } else {
        // Screen-space angle: atan2(z, x) has 0 = right (+X), +90deg = down (+Z).
        // Subtract cameraYaw so rotating viewport keeps arrow pointing toward screen direction.
        const worldDeg = (Math.atan2(toOriginZ, toOriginX) * 180) / Math.PI;
        const screenDeg = worldDeg + (this.settings.cameraYaw || 0);
        this.el.originArrow.textContent = '➤';
        this.el.originArrow.style.transform = `rotate(${screenDeg.toFixed(1)}deg)`;
        this.el.originDist.textContent = `Origin (0,0) · ${distMeters.toFixed(1)}m`;
      }
    }

    // 2. Hero vitals
    const nextXp = xpForNextLevel(hero.level);
    this.el.heroLevel.textContent = `LVL ${hero.level}`;
    if (this.el.heroStatsInline) {
      this.el.heroStatsInline.textContent = `ATK ${hero.meleeDmg} · SPL ${hero.spellPower} · DEF ${hero.defense}`;
    }
    this.el.hpRow?.classList.toggle('healing', !!healing && hero.hp < hero.maxHp);
    this.el.hpBar.style.width = `${Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100))}%`;
    this.el.hpText.textContent = `${Math.ceil(hero.hp)} / ${hero.maxHp} HP`;
    this.el.manaBar.style.width = `${Math.max(0, Math.min(100, (hero.mana / hero.maxMana) * 100))}%`;
    this.el.manaText.textContent = `${Math.floor(hero.mana)} / ${hero.maxMana} MP`;
    this.el.xpBar.style.width = `${Math.max(0, Math.min(100, (hero.xp / nextXp) * 100))}%`;
    this.el.xpText.textContent = `${hero.xp} / ${nextXp} XP`;

    // 3. Ability hotbar cooldown sweeps + mana availability
    this._setCd(this.el.cdMelee, hero.meleeCd, MELEE_COOLDOWN, true);
    this._setCd(this.el.cdBolt, hero.boltCd, BOLT_COOLDOWN, hero.mana >= BOLT_COST);
    this._setCd(this.el.cdNova, hero.novaCd, NOVA_COOLDOWN, hero.mana >= NOVA_COST);
    this._setCd(this.el.cdDash, hero.dashCd, HERO_DASH_COOLDOWN, true);

    // 4. Gear panel
    const slots = [
      ['weapon', '⚔'],
      ['focus', '✦'],
      ['armor', '🛡'],
    ];
    this.el.gearPanel.innerHTML = slots
      .map(([slot, icon]) => {
        const item = hero.gear[slot];
        const col = RARITIES[item?.rarity || 'common'].color;
        const stats = formatItemStats(item).join(' · ');
        return `<div class="gear-slot" style="border-left-color:${col}">
          <div class="gear-head"><span class="gear-icon">${icon}</span><span class="gear-name" style="color:${col}">${item?.name || 'None'}</span></div>
          <div class="gear-stats">${stats}</div>
        </div>`;
      })
      .join('');

    // 5. Interact prompt
    if (nearbyInteract) {
      this.el.interactPrompt.classList.remove('hidden');
      if (nearbyInteract.kind === 'exit') {
        if (nearbyInteract.unlocked) {
          this.el.interactPrompt.innerHTML = `
            <div class="prompt-title" style="color:#34d399">[E] Enter Exit Portal</div>
            <div class="prompt-sub">Complete this Bounded Pentagonal Maze!</div>
          `;
        } else {
          this.el.interactPrompt.innerHTML = `
            <div class="prompt-title" style="color:#fbbf24">Exit Portal Sealed</div>
            <div class="prompt-sub">${nearbyInteract.reason}</div>
          `;
        }
      } else if (nearbyInteract.kind === 'keystone') {
        this.el.interactPrompt.innerHTML = `
          <div class="prompt-title" style="color:#22d3ee">[E] Activate Resonance Keystone</div>
          <div class="prompt-sub">Helps unseal the Labyrinth Exit Portal</div>
        `;
      } else if (nearbyInteract.kind === 'chest') {
        this.el.interactPrompt.innerHTML = `
          <div class="prompt-title" style="color:#fbbf24">[E] Open Origin Shrine Chest</div>
          <div class="prompt-sub">One-time relic treasure (Tier ${layout.depth + 1})</div>
        `;
      } else if (nearbyInteract.kind === 'npc') {
        const q = nearbyInteract.quest;
        const tag =
          q.status === 'ready'
            ? 'Turn In Quest'
            : q.status === 'active'
              ? 'Check Progress'
              : 'New Quest!';
        this.el.interactPrompt.innerHTML = `
          <div class="prompt-title" style="color:#34d399">[E] Speak with ${q.npcName} · ${tag}</div>
          <div class="prompt-sub">${q.npcTitle}</div>
        `;
      } else if (nearbyInteract.kind === 'artifact') {
        const q = nearbyInteract.quest;
        this.el.interactPrompt.innerHTML = `
          <div class="prompt-title" style="color:#22d3ee">[E] Collect ${q.artifactName}</div>
          <div class="prompt-sub">Quest Artifact for ${q.npcName}</div>
        `;
      } else if (nearbyInteract.kind === 'loot') {
        const item = nearbyInteract.drop.item;
        const cur = hero.gear[item.slot];
        const diff = Math.round(itemScore(item) - itemScore(cur));
        const deltaBadge =
          diff > 0
            ? `<span class="delta-up">▲ +${diff} Power</span>`
            : diff < 0
              ? `<span class="delta-down">▼ ${diff} Power</span>`
              : `<span class="delta-eq">= Equal</span>`;
        const col = RARITIES[item.rarity].color;
        this.el.interactPrompt.innerHTML = `
          <div class="prompt-title" style="color:${col}">[E] Equip ${item.name} ${deltaBadge}</div>
          <div class="prompt-sub">${formatItemStats(item).join(' · ')} (replaces ${cur?.name || 'none'})</div>
        `;
      }
    } else {
      this.el.interactPrompt.classList.add('hidden');
    }

    // 6. Active Quest Tracker
    const activeQuests = worldStore.getActiveQuests();
    if (this.el.questTracker) {
      if (activeQuests.length === 0) {
        this.el.questTracker.classList.add('hidden');
      } else {
        this.el.questTracker.classList.remove('hidden');
        this.el.questTracker.innerHTML =
          `<div class="qt-header">◆ Active Quests</div>` +
          activeQuests
            .map((q) => {
              const statusText =
                q.status === 'ready'
                  ? `Ready! Return to ${q.npcName} (Depth ${q.giverDepth})`
                  : q.type === 'deliver'
                    ? `Deliver to ${q.targetCityName} (Depth ${q.targetDepth}) — follow ◆`
                    : q.type === 'escort'
                      ? `Escorting to ${q.targetCityName || 'Origin Haven'} (Depth ${q.targetDepth}) — follow ◆`
                      : q.type === 'artifact'
                        ? `Find ${q.artifactName} (Depth ${q.targetDepth}) — follow ◆`
                        : `Clear enemies at Depth ${q.targetDepth} — follow ◆`;
              return `<div class="qt-item ${q.status === 'ready' ? 'ready' : ''}">
                <div class="qt-title">${q.title}</div>
                <div class="qt-status">${statusText}</div>
              </div>`;
            })
            .join('');
      }
    }

    // 7. Floating damage/XP numbers
    this.el.floatersLayer.innerHTML = '';
    if (this.settings.showFloaters) {
      for (const f of combat.floaters) {
        const p = sceneManager.worldToScreen(f.x, f.y, f.z);
        if (!p.visible) continue;
        const div = document.createElement('div');
        div.className = 'floater';
        div.textContent = f.text;
        div.style.left = `${p.x}px`;
        div.style.top = `${p.y}px`;
        div.style.color = f.color;
        div.style.opacity = `${Math.max(0, f.life / f.maxLife)}`;
        this.el.floatersLayer.appendChild(div);
      }
    }

    // 7. Minimap (hero-centered, current + 5 neighbors only; heading-up in Turn-Centric & FP) + Atlas
    if (this.settings.minimapSize !== 'hidden' && this.el.miniMap) {
      const headingUp =
        this.settings.cameraMode === 'turncentric' ||
        this.settings.cameraMode === 'firstperson';
      const rotDeg = headingUp ? this.settings.cameraYaw || 0 : 0;
      if (this.el.minimapCompass) {
        this.el.minimapCompass.textContent = headingUp ? '▲' : 'N';
      }
      drawAtlas(this.el.miniMap, {
        worldStore,
        currentCoord: layout.coord,
        hero,
        heroLevel: hero.level,
        zoom: this.el.miniMap.width * 0.24,
        isMini: true,
        rotateYawDeg: rotDeg,
      });
    }
    if (this.atlasOpen && this.el.atlasCanvas) {
      drawAtlas(this.el.atlasCanvas, {
        worldStore,
        currentCoord: layout.coord,
        hero,
        heroLevel: hero.level,
        sheetFilter: this.sheetFilter,
        zoom: 46,
        isMini: false,
      });
      if (this.el.atlasStats) {
        if (worldStore.isMazeMode()) {
          const ms = worldStore.getMazeStats();
          const pct = Math.round((ms.visitedRooms / Math.max(1, ms.totalRooms)) * 100);
          const keyTxt =
            ms.keystonesTotal > 0 ? ` · Keystones: ${ms.keystonesActivated}/${ms.keystonesTotal}` : '';
          this.el.atlasStats.textContent = `Maze Explored: ${ms.visitedRooms}/${ms.totalRooms} (${pct}%) · Optimal Path: ${ms.shortestPathLength} · Steps: ${ms.stepsTaken}${keyTxt} · Kills: ${hero.kills}`;
        } else {
          const allCities = worldStore.getAllCities();
          const foundCities = allCities.filter((c) => c.discovered).length;
          this.el.atlasStats.textContent = `Visited: ${worldStore.pents.size} pents · Cities: ${foundCities}/${allCities.length} · Deepest: Depth ${hero.deepestDepth} · Kills: ${hero.kills} · Shrines: ${hero.shrinesFound}`;
        }
      }
    }
  }

  _setCd(el, cd, maxCd, hasMana) {
    if (!el) return;
    el.classList.toggle('no-mana', !hasMana);
    const mask = el.querySelector('.cd-mask');
    if (mask) {
      const pct = maxCd > 0 ? Math.min(100, Math.max(0, (cd / maxCd) * 100)) : 0;
      mask.style.height = `${pct}%`;
    }
    const span = el.querySelector('.cd-val');
    if (span) span.textContent = cd > 0.05 ? cd.toFixed(1) : '';
  }
}
