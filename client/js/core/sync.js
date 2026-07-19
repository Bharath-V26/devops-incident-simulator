/* ════════════════════════════════════════════════
   OPSBREAKER — PROGRESS SYNC
   Bridges GameState/AchievementSystem <-> the server.
   localStorage stays as a write-through cache; the server is
   the source of truth once logged in.
   ════════════════════════════════════════════════ */

'use strict';

const Sync = {
  _pushTimer: null,
  _pushDelay: 1500,

  /* Build the server payload from current client state. */
  buildPayload() {
    const levels = Object.entries(GameState.levelProgress || {}).map(([incidentId, v]) => ({
      incidentId,
      completed: !!v.completed,
      bestScore: v.bestScore || 0,
    }));
    const achievements =
      typeof AchievementSystem !== 'undefined' ? [...AchievementSystem.unlocked] : [];

    return {
      profile: {
        level: GameState.level,
        xp: GameState.xp,
        xpToNextLevel: GameState.xpToNextLevel,
        totalXp: GameState.totalXp,
        streak: GameState.streak,
        bestStreak: GameState.bestStreak,
        incidentsResolved: GameState.incidentsResolved,
        incidentsFailed: GameState.incidentsFailed,
        categoryStats: GameState.categoryStats || {},
        difficultyStats: GameState.difficultyStats || {},
      },
      levels,
      achievements,
    };
  },

  /* Apply a server FullProgress payload onto client state + cache. */
  applyServer(full) {
    if (!full) return;
    const p = full.profile || {};
    Object.assign(GameState, {
      level: p.level ?? GameState.level,
      xp: p.xp ?? GameState.xp,
      xpToNextLevel: p.xpToNextLevel ?? GameState.xpToNextLevel,
      totalXp: p.totalXp ?? GameState.totalXp,
      streak: p.streak ?? GameState.streak,
      bestStreak: p.bestStreak ?? GameState.bestStreak,
      incidentsResolved: p.incidentsResolved ?? GameState.incidentsResolved,
      incidentsFailed: p.incidentsFailed ?? GameState.incidentsFailed,
      categoryStats: p.categoryStats || {},
      difficultyStats: p.difficultyStats || {},
    });

    GameState.levelProgress = {};
    for (const lvl of full.levels || []) {
      GameState.levelProgress[lvl.incidentId] = {
        completed: !!lvl.completed,
        bestScore: lvl.bestScore || 0,
      };
    }

    if (full.displayName) GameState.playerName = full.displayName;

    if (typeof AchievementSystem !== 'undefined') {
      AchievementSystem.unlocked = new Set(full.achievements || []);
      AchievementSystem.save();
    }

    GameState.saveToStorage();
  },

  /* Does the local cache contain any progress worth importing? */
  hasLocalProgress() {
    return (
      GameState.totalXp > 0 ||
      GameState.incidentsResolved > 0 ||
      Object.keys(GameState.levelProgress || {}).length > 0
    );
  },

  /* Is a server profile effectively empty (fresh account)? */
  isServerEmpty(full) {
    if (!full) return true;
    const p = full.profile || {};
    return (
      (p.totalXp || 0) === 0 &&
      (full.levels || []).length === 0 &&
      (full.achievements || []).length === 0
    );
  },

  /*
   * Called right after login/register. Decides between importing local progress
   * into a fresh account, or pulling the server state down over the local cache.
   * Returns { imported } so the UI can message the user.
   */
  async onLogin() {
    let server;
    try {
      server = await Api.getProgress();
    } catch (e) {
      return { error: e };
    }

    if (this.isServerEmpty(server) && this.hasLocalProgress()) {
      const doImport =
        typeof Modals !== 'undefined' && Modals.confirm
          ? await Modals.confirm({
              icon: '💾',
              title: 'IMPORT PROGRESS?',
              message: 'We found game progress saved on this device. Import it into your account?',
              confirmText: 'IMPORT',
              cancelText: 'START FRESH',
            })
          : true;
      if (doImport) {
        const merged = await Api.putProgress(this.buildPayload());
        this.applyServer(merged);
        return { imported: true };
      }
    }

    this.applyServer(server);
    return { imported: false };
  },

  /* Debounced full-state push (safety net after any progress change). */
  push() {
    if (!Api.isLoggedIn()) return;
    clearTimeout(this._pushTimer);
    this._pushTimer = setTimeout(() => this.pushNow(), this._pushDelay);
  },

  async pushNow() {
    if (!Api.isLoggedIn()) return;
    try {
      await Api.putProgress(this.buildPayload());
    } catch (e) {
      // Offline / transient — the cache still holds the truth; retry next change.
      console.warn('progress sync failed', e && e.message);
    }
  },

  /* Immediate single-level completion (snappier than the debounced push). */
  async pushLevel(incidentId, score) {
    if (!Api.isLoggedIn()) return;
    try {
      await Api.completeLevel(incidentId, score);
    } catch (e) {
      console.warn('level sync failed', e && e.message);
    }
    this.push();
  },
};

if (typeof window !== 'undefined') window.Sync = Sync;
