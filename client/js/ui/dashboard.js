/* ════════════════════════════════════════════════
   OPSBREAKER — LEVEL DASHBOARD
   Shows, per category, how many LEVELS and STEPS exist,
   how many are completed, and lets the player pick a
   level. Basics lessons come first, then scenarios.
   ════════════════════════════════════════════════ */

'use strict';

const LevelDashboard = {
  currentCategory: 'linux-basics',

  render(categoryId) {
    if (categoryId) this.currentCategory = categoryId;
    const catId = this.currentCategory;

    const cat = (typeof SKILL_TREE !== 'undefined')
      ? SKILL_TREE.categories.find(c => c.id === catId)
      : null;
    const catName = cat ? cat.name : catId;
    const catIcon = cat ? cat.icon : '📘';

    const levels = getLevelsForCategory(catId);
    const totalLevels = levels.length;
    const totalSteps = levels.reduce((sum, l) => sum + l.stepCount, 0);
    const completedLevels = levels.filter(l => GameState.isLevelComplete(l.incident.id)).length;
    const completedSteps = levels
      .filter(l => GameState.isLevelComplete(l.incident.id))
      .reduce((sum, l) => sum + l.stepCount, 0);

    // Header
    const titleEl = document.getElementById('dash-title');
    if (titleEl) titleEl.innerHTML = `${catIcon} ${catName}`;

    const statsEl = document.getElementById('dash-stats');
    if (statsEl) {
      const pct = totalLevels ? Math.round((completedLevels / totalLevels) * 100) : 0;
      statsEl.innerHTML = `
        <div class="dash-stat"><span class="dash-stat-num">${totalLevels}</span><span class="dash-stat-label">LEVELS</span></div>
        <div class="dash-stat"><span class="dash-stat-num">${totalSteps}</span><span class="dash-stat-label">TOTAL STEPS</span></div>
        <div class="dash-stat"><span class="dash-stat-num">${completedLevels}/${totalLevels}</span><span class="dash-stat-label">COMPLETED</span></div>
        <div class="dash-progress-wrap">
          <div class="dash-progress-bar"><div class="dash-progress-fill" style="width:${pct}%"></div></div>
          <div class="dash-progress-text">${completedSteps}/${totalSteps} steps · ${pct}% done</div>
        </div>
      `;
    }

    // Category switcher chips
    const switcherEl = document.getElementById('dash-switcher');
    if (switcherEl && typeof SKILL_TREE !== 'undefined') {
      const stats = GameState.categoryStats || {};
      switcherEl.innerHTML = SKILL_TREE.categories.map(c => {
        const unlocked = SKILL_TREE.isUnlocked(c.id, stats);
        const active = c.id === catId ? 'active' : '';
        const lockedCls = unlocked ? '' : 'locked';
        return `<button class="dash-chip ${active} ${lockedCls}" data-cat="${c.id}" ${unlocked ? '' : 'disabled'}>
          ${c.icon} ${c.name}${unlocked ? '' : ' 🔒'}
        </button>`;
      }).join('');
      switcherEl.querySelectorAll('.dash-chip:not(.locked)').forEach(btn => {
        btn.addEventListener('click', () => this.render(btn.dataset.cat));
      });
    }

    // Level list
    const listEl = document.getElementById('dash-levels');
    if (!listEl) return;

    if (levels.length === 0) {
      listEl.innerHTML = '<div class="dash-empty">No levels in this category yet.</div>';
      return;
    }

    // A level is playable if it is the first, or the previous level is complete.
    let prevComplete = true;
    let nextAssigned = false; // highlight the first playable, not-yet-done level
    listEl.innerHTML = levels.map((l, i) => {
      const inc = l.incident;
      const done = GameState.isLevelComplete(inc.id);
      const available = prevComplete || done;
      const locked = !available;
      const isNext = available && !done && !nextAssigned;
      if (isNext) nextAssigned = true;

      let statusCls = 'available';
      if (done) statusCls = 'done';
      else if (locked) statusCls = 'locked';
      if (isNext) statusCls += ' next';

      // Difficulty tier drives animation intensity (later levels "impress" more).
      const tier = Math.min(4, Math.floor((l.levelNum - 1) / 2) + 1);

      const typeBadge = l.isLesson
        ? '<span class="dash-badge basics">BASICS</span>'
        : '<span class="dash-badge scenario">SCENARIO</span>';

      const icon = done ? '✅' : (locked ? '🔒' : (l.isLesson ? '📘' : '🔥'));
      const cta = done ? 'REPLAY ↻' : (locked ? 'LOCKED' : (isNext ? 'START ▶' : 'START →'));

      // set up lock state for the NEXT iteration
      prevComplete = done;

      return `
        <div class="dash-level ${statusCls} tier-${tier}" style="--lvl-i:${i}" ${available ? `data-start="${inc.id}"` : ''}>
          <div class="dash-level-num">${l.levelNum}</div>
          <div class="dash-level-icon">${icon}</div>
          <div class="dash-level-body">
            <div class="dash-level-title">${inc.title} ${typeBadge}</div>
            <div class="dash-level-meta">${l.stepCount} step${l.stepCount !== 1 ? 's' : ''}${inc.tags && inc.tags.includes('lesson') ? ' · quiz' : ' · hands-on incident'}</div>
          </div>
          ${isNext ? '<div class="dash-level-flag">NEXT UP</div>' : ''}
          <div class="dash-level-cta">${cta}</div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.dash-level[data-start]').forEach(el => {
      el.addEventListener('click', () => {
        if (typeof startLevel === 'function') startLevel(el.dataset.start);
      });
    });
  },
};
