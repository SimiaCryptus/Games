// worldStore.js
// Permanent per-pent delta persistence + hero state via IndexedDB (localStorage fallback).

import { ORIGIN_COORD } from '../math/pentCoord.js';
import { generateInitialCities } from './cities.js';
import { resolveBiomeForTile, resolveBiomeParams } from './biomes.js';

const DB_NAME = 'pent-crawler-db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const SAVE_KEY = 'active-run-v1';
const LS_FALLBACK_KEY = 'pent-crawler:save:v1';

export class WorldStore {
  constructor(worldSeed = 'pent-crawler-v1', genOpts = null) {
    this.worldSeed = worldSeed;
    this.genOpts = genOpts || {};
    this.pents = new Map(); // tileId -> PentState
    this.quests = new Map(); // questId -> QuestGiver/Quest state
    this.cities = new Map(); // tileId -> CityRecord
    this.db = null;
    this._saveTimer = null;
    this._heroSnapshotFn = null;
    this._ensureInitialCities();
  }

  setGenOpts(genOpts) {
    this.genOpts = genOpts || {};
  }

  _ensureInitialCities() {
    if (this.cities.size === 0) {
      const count = this.genOpts?.initialCities ?? 5;
      for (const c of generateInitialCities(this.worldSeed, count)) {
        this.cities.set(c.tileId, c);
      }
    }
  }

  getCity(tileId) {
    return this.cities.get(tileId) || null;
  }

  isCityTile(tileId) {
    return this.cities.has(tileId);
  }

  getAllCities() {
    return Array.from(this.cities.values());
  }

  markCityDiscovered(tileId) {
    const c = this.cities.get(tileId);
    if (c && !c.discovered) {
      c.discovered = true;
      this.scheduleSave();
      return true;
    }
    return false;
  }

  async init() {
    if (typeof indexedDB !== 'undefined') {
      try {
        this.db = await new Promise((resolve, reject) => {
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      } catch (_) {
        this.db = null;
      }
    }
    return this.load();
  }

  bindHeroSnapshot(fn) {
    this._heroSnapshotFn = fn;
  }

  getPentState(tileId) {
    return this.pents.get(tileId) || null;
  }

  ensurePentState(layout, onFirstUncover = null) {
    const id = layout.coord.id;
    let state = this.pents.get(id);
    if (!state) {
      const biome =
        layout.biome ||
        resolveBiomeForTile(
          layout.coord,
          this.worldSeed,
          this.pents,
          layout.isCity || this.isCityTile(id)
        );
      const biomeParams =
        layout.biomeParams ||
        resolveBiomeParams(layout.coord, biome, this.worldSeed, this.pents);
      state = {
        id,
        visited: true,
        depth: layout.depth,
        sigma: layout.coord.sigma,
        biome,
        biomeParams,
        isShrine: layout.isShrine,
        occlusion: layout.occlusion,
        killedEnemies: [],
        savedEnemies: {},
        chestOpened: false,
        groundLoot: [],
        questGiverId: null,
      };
      this.pents.set(id, state);
      if (onFirstUncover) {
        const quest = onFirstUncover(layout, this.pents);
        if (quest) {
          state.questGiverId = quest.id;
          this.quests.set(quest.id, quest);
        }
      }
      this.scheduleSave();
    } else if (!state.biome || !state.biomeParams) {
      if (!state.biome) {
        state.biome = resolveBiomeForTile(
          layout.coord,
          this.worldSeed,
          this.pents,
          layout.isCity || this.isCityTile(id)
        );
      }
      if (!state.biomeParams) {
        state.biomeParams = resolveBiomeParams(
          layout.coord,
          state.biome,
          this.worldSeed,
          this.pents
        );
      }
      this.scheduleSave();
    }
    return state;
  }

  getBiomeForTile(coord) {
    const existing = this.pents.get(coord.id);
    if (existing && existing.biome) return existing.biome;
    return resolveBiomeForTile(
      coord,
      this.worldSeed,
      this.pents,
      this.isCityTile(coord.id),
      this.genOpts
    );
  }

  getBiomeParamsForTile(coord, biomeId = null) {
    const existing = this.pents.get(coord.id);
    if (existing && existing.biomeParams) return existing.biomeParams;
    const b = biomeId || this.getBiomeForTile(coord);
    return resolveBiomeParams(coord, b, this.worldSeed, this.pents);
  }

  getQuest(questId) {
    return questId ? this.quests.get(questId) || null : null;
  }

  getQuestAtTile(tileId) {
    const st = this.pents.get(tileId);
    if (!st || !st.questGiverId) return null;
    return this.quests.get(st.questGiverId) || null;
  }

  getActiveQuests() {
    const out = [];
    for (const q of this.quests.values()) {
      if (q.status === 'active' || q.status === 'ready') out.push(q);
    }
    return out;
  }

  getArtifactQuestForTile(tileId) {
    for (const q of this.quests.values()) {
      if (
        q.type === 'artifact' &&
        q.status === 'active' &&
        !q.artifactCollected &&
        q.targetTileId === tileId
      ) {
        return q;
      }
    }
    return null;
  }

  getDeliveryQuestForCity(tileId) {
    for (const q of this.quests.values()) {
      if (q.type === 'deliver' && q.status === 'active' && q.targetTileId === tileId) {
        return q;
      }
    }
    return null;
  }

  getActiveEscortQuest() {
    for (const q of this.quests.values()) {
      if (q.type === 'escort' && q.status === 'active') return q;
    }
    return null;
  }

  updateQuest(questId, patch) {
    const q = this.quests.get(questId);
    if (!q) return null;
    Object.assign(q, patch);
    this.scheduleSave();
    return q;
  }

  recordEnemyKill(tileId, slot, droppedItem, x, z) {
    const state = this.pents.get(tileId);
    if (!state) return;
    if (!state.killedEnemies.includes(slot)) {
      state.killedEnemies.push(slot);
    }
    if (state.savedEnemies && state.savedEnemies[slot]) {
      delete state.savedEnemies[slot];
    }
    if (droppedItem) {
      state.groundLoot.push({
        dropId: `${tileId}-drop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x,
        z,
        item: droppedItem,
      });
    }
    this.scheduleSave();
  }

  /**
   * Snapshot live enemy positions and HP when leaving a pent so they never reset
   * on reentry and can gradually heal while in stasis.
   */
  savePentEnemies(tileId, enemies, nowMs = Date.now()) {
    const state = this.pents.get(tileId);
    if (!state) return;
    const saved = {};
    for (const e of enemies) {
      if (!e.alive) continue;
      saved[e.slot] = {
        x: Number(e.x.toFixed(2)),
        z: Number(e.z.toFixed(2)),
        hp: Math.max(1, Math.round(e.hp)),
        savedAt: nowMs,
      };
    }
    state.savedEnemies = saved;
    this.scheduleSave();
  }

  openShrineChest(tileId, item, x, z) {
    const state = this.pents.get(tileId);
    if (!state || state.chestOpened) return false;
    state.chestOpened = true;
    if (item) {
      state.groundLoot.push({
        dropId: `${tileId}-chest-drop`,
        x,
        z,
        item,
      });
    }
    this.scheduleSave();
    return true;
  }

  removeGroundLoot(tileId, dropId) {
    const state = this.pents.get(tileId);
    if (!state) return null;
    const idx = state.groundLoot.findIndex((d) => d.dropId === dropId);
    if (idx === -1) return null;
    const [removed] = state.groundLoot.splice(idx, 1);
    this.scheduleSave();
    return removed;
  }

  addGroundLoot(tileId, item, x, z) {
    const state = this.pents.get(tileId);
    if (!state || !item) return;
    state.groundLoot.push({
      dropId: `${tileId}-swap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      x,
      z,
      item,
    });
    this.scheduleSave();
  }

  serialize() {
    return {
      version: 3,
      worldSeed: this.worldSeed,
      savedAt: Date.now(),
      hero: this._heroSnapshotFn ? this._heroSnapshotFn() : null,
      pents: Array.from(this.pents.values()),
      quests: Array.from(this.quests.values()),
      cities: Array.from(this.cities.values()),
    };
  }

  hydrate(data) {
    if (!data || typeof data !== 'object') return null;
    this.worldSeed = data.worldSeed || 'pent-crawler-v1';
    this.pents.clear();
    this.quests.clear();
    this.cities.clear();
    if (Array.isArray(data.pents)) {
      for (const p of data.pents) {
        if (p && p.id) this.pents.set(p.id, p);
      }
    }
    if (Array.isArray(data.quests)) {
      for (const q of data.quests) {
        if (q && q.id) this.quests.set(q.id, q);
      }
    }
    if (Array.isArray(data.cities) && data.cities.length > 0) {
      for (const c of data.cities) {
        if (c && c.tileId) this.cities.set(c.tileId, c);
      }
    } else {
      this._ensureInitialCities();
    }
    return data.hero || null;
  }

  scheduleSave() {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      this.saveNow();
    }, 250);
  }

  async saveNow() {
    const payload = this.serialize();
    if (this.db) {
      try {
        await new Promise((resolve, reject) => {
          const tx = this.db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(payload, SAVE_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        return;
      } catch (_) {
        // fall through to localStorage
      }
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(payload));
      }
    } catch (_) {
      // ignore storage quota errors
    }
  }

  async load() {
    let data = null;
    if (this.db) {
      try {
        data = await new Promise((resolve, reject) => {
          const tx = this.db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(SAVE_KEY);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      } catch (_) {
        data = null;
      }
    }
    if (!data && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(LS_FALLBACK_KEY);
        if (raw) data = JSON.parse(raw);
      } catch (_) {
        data = null;
      }
    }
    if (!data) return null;
    return this.hydrate(data);
  }

  async resetRun(newSeed = 'pent-crawler-v1', genOpts = null) {
    this.worldSeed = newSeed;
    if (genOpts) this.genOpts = genOpts;
    this.pents.clear();
    this.quests.clear();
    this.cities.clear();
    this._ensureInitialCities();
    if (this.db) {
      try {
        await new Promise((resolve, reject) => {
          const tx = this.db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(SAVE_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch (_) {
        // ignore
      }
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(LS_FALLBACK_KEY);
      }
    } catch (_) {
      // ignore
    }
    return { tileId: ORIGIN_COORD.id };
  }
}
