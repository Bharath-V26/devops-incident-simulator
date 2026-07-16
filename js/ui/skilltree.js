/* ════════════════════════════════════════════════
   OPSBREAKER — SKILL TREE UI
   Renders the category progression tree
   ════════════════════════════════════════════════ */

'use strict';

const SkillTreeUI = {
  render() {
    const container = document.getElementById('skilltree-canvas');
    if (!container) return;
    const stats = GameState.categoryStats || {};

    // Count unlocked
    const unlockedCount = SKILL_TREE.categories.filter(c => SKILL_TREE.isUnlocked(c.id, stats)).length;
    const progressEl = document.getElementById('skilltree-progress');
    if (progressEl) {
      progressEl.textContent = `${unlockedCount}/${SKILL_TREE.categories.length} Categories Unlocked`;
    }

    container.innerHTML = SKILL_TREE.categories.map(cat => {
      const unlocked = SKILL_TREE.isUnlocked(cat.id, stats);
      const completedCount = (stats[cat.id] || { count: 0 }).count;
      const progress = SKILL_TREE.getUnlockProgress(cat.id, stats);
      const hasCompleted = completedCount > 0;

      let statusClass = 'locked';
      if (unlocked && hasCompleted) statusClass = 'completed';
      else if (unlocked) statusClass = 'unlocked';

      let prereqHtml = '';
      if (!unlocked) {
        prereqHtml = `<div class="st-prereq">Complete ${progress.remaining} more ${progress.prereqName} incident${progress.remaining !== 1 ? 's' : ''}</div>`;
      }

      return `
        <div class="st-node ${statusClass}"
             data-cat="${cat.id}"
             style="grid-row: ${cat.row + 1}; grid-column: ${cat.col + 1};"
             ${unlocked ? `onclick="startCategoryIncident('${cat.id}')"` : ''}>
          ${!unlocked ? '<div class="st-lock">🔒</div>' : ''}
          <div class="st-icon">${cat.icon}</div>
          <div class="st-name">${cat.name}</div>
          <div class="st-desc">${cat.description}</div>
          <div class="st-count">${completedCount} completed</div>
          ${prereqHtml}
        </div>
      `;
    }).join('');
  },
};
