/* ════════════════════════════════════════════════
   OPSBREAKER — MODAL SYSTEM
   Manages overlay dialogs and modals
   ════════════════════════════════════════════════ */

'use strict';

const Modals = {
  openModals: new Set(),

  show(id) {
    const modal = document.getElementById(id);
    if (!modal) return false;
    modal.classList.remove('hidden');
    this.openModals.add(id);
    document.body.style.overflow = 'hidden';
    return true;
  },

  hide(id) {
    const modal = document.getElementById(id);
    if (!modal) return false;
    modal.classList.add('hidden');
    this.openModals.delete(id);
    if (this.openModals.size === 0) {
      document.body.style.overflow = '';
    }
    return true;
  },

  hideAll() {
    this.openModals.forEach(id => this.hide(id));
  },

  /**
   * In-game confirm dialog (replaces window.confirm). Returns a Promise<boolean>.
   * opts: { title, message, confirmText, cancelText, icon }
   */
  confirm(opts = {}) {
    return new Promise((resolve) => {
      const box = document.getElementById('modal-confirm');
      if (!box) { resolve(false); return; }
      document.getElementById('confirm-icon').textContent = opts.icon || '⚠️';
      document.getElementById('confirm-title').textContent = opts.title || 'ARE YOU SURE?';
      document.getElementById('confirm-message').textContent = opts.message || '';
      const okBtn = document.getElementById('confirm-ok');
      const cancelBtn = document.getElementById('confirm-cancel');
      okBtn.textContent = opts.confirmText || 'CONFIRM';
      cancelBtn.textContent = opts.cancelText || 'CANCEL';

      const cleanup = (result) => {
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        this.hide('modal-confirm');
        resolve(result);
      };
      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      this.show('modal-confirm');
    });
  },

  showDifficulty() {
    return this.show('modal-difficulty');
  },

  showPause() {
    return this.show('modal-pause');
  },

  showResult(success, scores) {
    const modal = document.getElementById('modal-result');
    if (!modal) return false;

    // Learning-path context (lesson/level vs. random incident)
    const levelMode = !!(window._levelMode && window._levelMode.category);
    const isLesson = IncidentManager.currentIncident && IncidentManager.currentIncident.kind === 'lesson';

    // Update result header
    const icon = success ? (isLesson ? '📗' : '✅') : '❌';
    const title = success
      ? (isLesson ? 'LEVEL COMPLETE' : 'INCIDENT RESOLVED')
      : (isLesson ? 'LEVEL FAILED' : 'INCIDENT FAILED');
    const subtitle = success
      ? (isLesson ? 'All questions answered — nice work!' : 'SLA Met · System Stabilized')
      : 'SLA Exceeded';

    document.getElementById('result-icon').textContent = icon;
    document.getElementById('result-title').textContent = title;
    document.getElementById('result-title').className = success ? '' : 'fail';
    document.getElementById('result-subtitle').textContent = subtitle;

    // Next button label reflects where it goes
    const nextBtn = document.getElementById('btn-next-incident');
    if (nextBtn) {
      if (levelMode) {
        const nextId = (typeof getNextLevelId === 'function')
          ? getNextLevelId(window._levelMode.category, window._levelMode.id)
          : null;
        nextBtn.textContent = nextId ? '▶ NEXT LEVEL' : '📚 BACK TO PATH';
      } else {
        nextBtn.textContent = '⚡ NEXT INCIDENT';
      }
    }

    // Update scores
    document.getElementById('res-diag').textContent = scores.diagnosis || 0;
    document.getElementById('res-cmds').textContent = scores.commands || 0;
    document.getElementById('res-time').textContent = scores.timeBonus || 0;
    document.getElementById('res-total').textContent = scores.total || 0;

    // XP bar
    const nextLevel = GameState.xpToNextLevel || 500;
    const pct = (GameState.xp / nextLevel) * 100;
    document.getElementById('result-xp-fill').style.width = pct + '%';

    // Achievements
    const achievements = AchievementSystem.check({
      incidentsResolved: GameState.incidentsResolved,
      speedrun: (scores.timeBonus || 0) > 400,
      perfectDiagnosis: (GameState.incidentWrongCommands || 0) === 0,
      categoryCounts: GameState.categoryStats,
      streak: GameState.streak,
      level: GameState.level,
      totalXp: GameState.totalXp,
    });

    const achDiv = document.getElementById('result-achievements');
    if (achievements.length > 0) {
      achDiv.innerHTML = achievements.map(ach => `
        <div class="ach-badge"><span>${ach.icon}</span> ${ach.name}</div>
      `).join('');
    } else {
      achDiv.innerHTML = '';
    }

    return this.show('modal-result');
  },

  showLeaderboard() {
    this.populateLeaderboard();
    if (typeof Api !== 'undefined' && Api.isLoggedIn()) this.populateGlobalLeaderboard();
    return this.show('modal-leaderboard');
  },

  async populateGlobalLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    const title = document.querySelector('#modal-leaderboard .modal-title');
    if (!list) return;
    try {
      const { entries } = await Api.leaderboard(20);
      if (title) title.textContent = '🏆 GLOBAL LEADERBOARD';
      if (!entries || entries.length === 0) {
        list.innerHTML = '<div class="lb-empty">No scores yet. Play an incident!</div>';
        return;
      }
      list.innerHTML = entries
        .map((entry) => {
          const rank = entry.rank;
          let rankClass = '';
          if (rank === 1) rankClass = 'gold';
          else if (rank === 2) rankClass = 'silver';
          else if (rank === 3) rankClass = 'bronze';
          const me = Api.user && Api.user.id === entry.userId ? ' style="outline:1px solid var(--accent,#3fb950)"' : '';
          return `
        <div class="lb-entry"${me}>
          <div class="lb-rank ${rankClass}">${rank}</div>
          <div><div class="lb-name">${entry.displayName}</div></div>
          <div class="lb-score">${entry.totalXp}</div>
          <div class="lb-solved">XP</div>
        </div>`;
        })
        .join('');
    } catch (e) {
      // Fall back to the local board already rendered.
      console.warn('global leaderboard failed', e && e.message);
    }
  },

  showAchievements() {
    this.populateAchievements();
    return this.show('modal-achievements');
  },

  showHowTo() {
    return this.show('modal-howto');
  },

  populateLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    if (!list) return;

    const lb = GameState.getLeaderboard();
    if (lb.length === 0) {
      list.innerHTML = '<div class="lb-empty">No scores yet. Play an incident!</div>';
      return;
    }

    list.innerHTML = lb.map((entry, i) => {
      const rank = i + 1;
      let rankClass = '';
      if (rank === 1) rankClass = 'gold';
      else if (rank === 2) rankClass = 'silver';
      else if (rank === 3) rankClass = 'bronze';

      return `
        <div class="lb-entry">
          <div class="lb-rank ${rankClass}">${rank}</div>
          <div>
            <div class="lb-name">${entry.name}</div>
            <div class="lb-diff">${entry.difficulty}</div>
          </div>
          <div class="lb-score">${entry.score}</div>
          <div class="lb-solved">${entry.resolved} incidents</div>
        </div>
      `;
    }).join('');
  },

  populateAchievements() {
    const grid = document.getElementById('achievements-grid');
    if (!grid) return;

    const allAch = AchievementSystem.getAll();
    grid.innerHTML = allAch.map(ach => `
      <div class="ach-card ${ach.unlocked ? 'unlocked' : 'locked'}">
        <div class="ach-card-icon">${ach.icon}</div>
        <div class="ach-card-name">${ach.name}</div>
        <div class="ach-card-desc">${ach.description}</div>
      </div>
    `).join('');
  },
};

// Difficulty selection
document.addEventListener('DOMContentLoaded', () => {
  const diffCards = document.querySelectorAll('.diff-card');
  diffCards.forEach(card => {
    card.addEventListener('click', (e) => {
      diffCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      const diff = card.dataset.diff;
      GameState.difficulty = diff;
    });
  });
});
