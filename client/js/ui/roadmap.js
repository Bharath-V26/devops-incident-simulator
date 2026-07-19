/* ════════════════════════════════════════════════
   OPSBREAKER — DASHBOARD ROADMAP
   Renders the skill roadmap (categories as levels) and the
   mini leaderboard on the main dashboard (#screen-menu).
   ════════════════════════════════════════════════ */

'use strict';

const RoadmapUI = {
  render() {
    this.renderTrack();
    this.renderMiniLeaderboard();
  },

  _categoryProgress(categoryId) {
    let levels = [];
    try {
      levels = typeof getLevelsForCategory === 'function' ? getLevelsForCategory(categoryId) : [];
    } catch { levels = []; }
    const total = levels.length;
    const done = levels.filter((l) => GameState.isLevelComplete(l.id)).length;
    return { total, done };
  },

  renderTrack() {
    const track = document.getElementById('roadmap-track');
    if (!track || typeof SKILL_TREE === 'undefined') return;

    const stats = GameState.categoryStats || {};
    const cats = SKILL_TREE.categories;

    track.innerHTML = cats
      .map((cat, i) => {
        const unlocked = SKILL_TREE.isUnlocked(cat.id, stats);
        const { total, done } = this._categoryProgress(cat.id);
        const pct = total ? Math.round((done / total) * 100) : 0;
        const complete = total > 0 && done >= total;
        // Tier drives animation intensity — later tracks "impress" more.
        const tier = Math.min(4, Math.floor(i / 3) + 1);

        let statusCls = unlocked ? (complete ? 'complete' : 'unlocked') : 'locked';
        let lockHint = '';
        if (!unlocked) {
          const up = SKILL_TREE.getUnlockProgress(cat.id, stats);
          lockHint = `<div class="rm-lock">🔒 ${up.remaining} more in ${up.prereqName}</div>`;
        }

        return `
      <button class="rm-node ${statusCls} tier-${tier}" data-cat="${cat.id}" data-unlocked="${unlocked}"
              style="--rm-i:${i}" aria-label="${cat.name}">
        <div class="rm-index">${String(i + 1).padStart(2, '0')}</div>
        <div class="rm-icon">${cat.icon}</div>
        <div class="rm-name">${cat.name}</div>
        <div class="rm-desc">${cat.description}</div>
        <div class="rm-progress"><div class="rm-progress-fill" style="width:${pct}%"></div></div>
        <div class="rm-meta">${total ? `${done}/${total} levels` : 'Coming soon'}${complete ? ' · ✓' : ''}</div>
        ${lockHint}
      </button>`;
      })
      .join('');

    track.querySelectorAll('.rm-node').forEach((node) => {
      node.addEventListener('click', () => {
        const id = node.dataset.cat;
        const unlocked = node.dataset.unlocked === 'true';
        if (!unlocked) {
          const up = SKILL_TREE.getUnlockProgress(id, GameState.categoryStats || {});
          if (typeof Toast !== 'undefined') {
            Toast.show(`🔒 Complete ${up.remaining} more in ${up.prereqName} to unlock`, 'info');
          }
          return;
        }
        if (typeof openLevelDashboard === 'function') openLevelDashboard(id);
      });
    });
  },

  async renderMiniLeaderboard() {
    const el = document.getElementById('dash-mini-lb');
    if (!el) return;

    if (typeof Api !== 'undefined' && Api.isLoggedIn()) {
      el.innerHTML = '<div class="mini-lb-empty">Loading…</div>';
      try {
        const { entries } = await Api.leaderboard(5);
        if (!entries || entries.length === 0) {
          el.innerHTML = '<div class="mini-lb-empty">No scores yet — be the first!</div>';
          return;
        }
        el.innerHTML = entries
          .map((e) => {
            const me = Api.user && Api.user.id === e.userId ? ' me' : '';
            const medal = e.rank === 1 ? '🥇' : e.rank === 2 ? '🥈' : e.rank === 3 ? '🥉' : `#${e.rank}`;
            return `<div class="mini-lb-row${me}"><span class="mlb-rank">${medal}</span>` +
              `<span class="mlb-name">${e.displayName}</span><span class="mlb-xp">${e.totalXp}</span></div>`;
          })
          .join('');
      } catch {
        el.innerHTML = '<div class="mini-lb-empty">Leaderboard unavailable</div>';
      }
    } else {
      el.innerHTML = '<div class="mini-lb-empty">Sign in to compete on the global leaderboard 🌍</div>';
    }
  },
};

if (typeof window !== 'undefined') window.RoadmapUI = RoadmapUI;
