/* ════════════════════════════════════════════════
   OPSBREAKER — MAIN GAME LOOP
   ════════════════════════════════════════════════ */

'use strict';

// ──────────────────────────────────────────────────
// INITIALIZATION
// ──────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', () => {
  initializeGame();
});

function initializeGame() {
  Terminal.init(COMMAND_DEFS);
  AchievementSystem.init();
  GameState.init();
  IncidentManager.currentIncident = null;
  HUD.init();

  setupMenuEvents();
  setupGameEvents();
  setupModalEvents();
  setupTerminalEvents();
}

// ──────────────────────────────────────────────────
// SCREEN NAVIGATION
// ──────────────────────────────────────────────────

function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId)?.classList.add('active');
}

function goToMenu() {
  stopHUDUpdates();
  stopSLATimer();
  Modals.hideAll();
  showScreen('screen-menu');
  HUD.updateMenu();
  if (typeof RoadmapUI !== 'undefined') RoadmapUI.render();
}

// The post-login dashboard is the main menu/hub with the roadmap foregrounded.
function goToDashboard() {
  goToMenu();
}

// ──────────────────────────────────────────────────
// MENU EVENTS
// ──────────────────────────────────────────────────

function setupMenuEvents() {
  document.getElementById('btn-learning-path')?.addEventListener('click', () => {
    openLevelDashboard('linux-basics');
  });

  document.getElementById('btn-new-game')?.addEventListener('click', () => {
    Modals.showDifficulty();
  });

  document.getElementById('btn-daily-challenge')?.addEventListener('click', () => {
    startGame('mid', 'daily');
  });

  document.getElementById('btn-survival-mode')?.addEventListener('click', () => {
    startGame('mid', 'survival');
  });

  document.getElementById('btn-career-mode')?.addEventListener('click', () => {
    showSkillTree();
  });

  document.getElementById('btn-leaderboard')?.addEventListener('click', () => {
    Modals.showLeaderboard();
  });

  document.getElementById('btn-achievements')?.addEventListener('click', () => {
    Modals.showAchievements();
  });

  document.getElementById('btn-how-to-play')?.addEventListener('click', () => {
    Modals.showHowTo();
  });

  document.getElementById('btn-view-skilltree')?.addEventListener('click', () => {
    showSkillTree();
  });
}

// ──────────────────────────────────────────────────
// SKILL TREE
// ──────────────────────────────────────────────────

function showSkillTree() {
  showScreen('screen-skilltree');
  if (typeof SkillTreeUI !== 'undefined') {
    SkillTreeUI.render();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-skilltree-back')?.addEventListener('click', () => {
    showScreen('screen-menu');
  });
});

// Called from SkillTreeUI when a category is clicked — open its learning path
function startCategoryIncident(categoryId) {
  openLevelDashboard(categoryId);
}

// ──────────────────────────────────────────────────
// LEVEL DASHBOARD (learning path)
// ──────────────────────────────────────────────────

function openLevelDashboard(categoryId) {
  stopHUDUpdates();
  stopSLATimer();
  Modals.hideAll();
  showScreen('screen-levels');
  window._lastCategory = categoryId;
  if (typeof LevelDashboard !== 'undefined') LevelDashboard.render(categoryId);
}

// The level that comes after `currentId` within a category (null if it's the last).
function getNextLevelId(categoryId, currentId) {
  if (typeof getLevelsForCategory !== 'function') return null;
  const levels = getLevelsForCategory(categoryId);
  const idx = levels.findIndex(l => l.incident.id === currentId);
  if (idx >= 0 && idx < levels.length - 1) return levels[idx + 1].incident.id;
  return null;
}

// Start a specific level (lesson or scenario) from the dashboard
function startLevel(incidentId) {
  const incident = (typeof INCIDENTS !== 'undefined')
    ? INCIDENTS.find(i => i.id === incidentId)
    : null;
  if (!incident) {
    Toast.error('Level not found');
    return;
  }

  // Beginner-friendly: run at junior if the level supports it, else its lowest tier
  const diff = incident.difficulty.includes('junior') ? 'junior' : incident.difficulty[0];
  GameState.newGame(diff, 'career');

  // Remember we came from the learning path so we can return there
  window._levelMode = { category: incident.category, id: incidentId };

  GameState.startIncident(incident);
  IncidentManager.startIncident(incident);

  showScreen('screen-game');
  populateGameUI(incident);
  startHUDUpdates();
  startSLATimer();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-dash-back')?.addEventListener('click', () => {
    goToMenu();
  });
});

function startGame(difficulty, mode = 'normal') {
  if (!difficulty) {
    Toast.error('Please select a difficulty');
    return;
  }
  GameState.newGame(difficulty, mode);
  selectAndStartIncident(window._selectedCategory || null);
  window._selectedCategory = null;
}

// ──────────────────────────────────────────────────
// INCIDENT SELECTION & START
// ──────────────────────────────────────────────────

function selectAndStartIncident(categoryId) {
  window._levelMode = null; // random/normal run, not the learning path
  let incident;
  if (categoryId) {
    incident = IncidentManager.selectIncidentByCategory(categoryId, GameState.difficulty);
  } else {
    incident = IncidentManager.selectIncident(GameState.difficulty);
  }

  if (!incident) {
    Toast.error('No incidents available for this category/difficulty');
    return;
  }

  GameState.startIncident(incident);
  IncidentManager.startIncident(incident);

  showScreen('screen-game');
  populateGameUI(incident);
  startHUDUpdates();
  startSLATimer();

  Toast.info(`Incident #${GameState.incidentsResolved + 1} active`, 1500);
}

function populateGameUI(incident) {
  document.getElementById('incident-brief').textContent = incident.brief;

  const cat = incident.category;
  const displayName = (typeof SKILL_TREE !== 'undefined')
    ? (SKILL_TREE.categories.find(c => c.id === cat)?.name || cat)
    : cat;

  const meta = document.getElementById('incident-meta');
  meta.innerHTML = `
    <span>Category: <strong>${displayName}</strong></span>
    <span>Difficulty: <strong>${GameState.difficulty}</strong></span>
    <span>SLA: <strong>${incident.slaSeconds}s</strong></span>
  `;

  populateTasks(incident);

  const progressDiv = document.getElementById('progress-steps');
  if (incident.steps) {
    progressDiv.innerHTML = incident.steps.map(step => `
      <div class="progress-step" data-step="${step.id}">
        <div class="step-icon">○</div>
        <div class="step-text">${step.text}</div>
      </div>
    `).join('');
  }

  // Clear resolve button
  const resolveContainer = document.getElementById('resolve-container');
  if (resolveContainer) resolveContainer.innerHTML = '';

  const toolsDiv = document.getElementById('tools-list');
  if (incident.tools) {
    toolsDiv.innerHTML = incident.tools.map(tool => `
      <div class="tool-chip available">${tool}</div>
    `).join('');
  } else {
    toolsDiv.innerHTML = '';
  }

  const logsDiv = document.getElementById('log-content');
  if (incident.logs) {
    logsDiv.innerHTML = incident.logs.map(log => `
      <div class="log-line ${log.level}">${log.text}</div>
    `).join('');
  }

  NetworkMap.init('network-canvas');
  NetworkMap.draw(incident.networkState || getDefaultNetworkState());

  const hintPanel = document.getElementById('hint-panel');
  if (GameState.difficulty === 'junior' || GameState.difficulty === 'mid') {
    hintPanel.style.display = 'block';
    updateHint(incident);
  } else {
    hintPanel.style.display = 'none';
  }

  Terminal.clear();
  if (incident.kind === 'lesson') {
    // Beginner lesson: keep it friendly and steer them to the Task tab
    Terminal.print('═══════════════════════════════════════════', 't-system');
    Terminal.print('  📘 BASICS LESSON — no incident, no rush', 't-system');
    Terminal.print('═══════════════════════════════════════════', 't-system');
    Terminal.print('', 't-dim');
    Terminal.print('1. Read the short brief on the left panel.', 't-dim');
    Terminal.print('2. Open the 🎯 Task tab and answer each question.', 't-dim');
    Terminal.print('3. Wrong answer? No penalty — just try again.', 't-dim');
    Terminal.print('4. Click "COMPLETE LEVEL" once every step is ✓.', 't-dim');
    Terminal.print('', 't-dim');
    Terminal.print('(You can still practice commands here if you like.)', 't-dim');
    Terminal.print('', 't-dim');
    renderTerminal();
    switchTab('task');
  } else {
    Terminal.print('═══════════════════════════════════════════', 't-system');
    Terminal.print('  INCIDENT ACTIVE — Follow these steps:', 't-system');
    Terminal.print('═══════════════════════════════════════════', 't-system');
    Terminal.print('', 't-dim');
    Terminal.print('1. READ the incident brief (left panel)', 't-dim');
    Terminal.print('2. CHECK the logs tab for clues', 't-dim');
    Terminal.print('3. TYPE diagnostic commands here (e.g. df -h, ps aux)', 't-dim');
    Terminal.print('4. ANSWER questions in the Task tab', 't-dim');
    Terminal.print('5. APPLY the fix command when you know the cause', 't-dim');
    Terminal.print('6. CLICK "RESOLVE INCIDENT" when all steps are ✓', 't-dim');
    Terminal.print('', 't-dim');
    Terminal.print('Type "help" for available commands.', 't-dim');
    Terminal.print('Watch the PROGRESS panel (right) for checkmarks.', 't-dim');
    Terminal.print('', 't-dim');
    renderTerminal();
  }
}

function populateTasks(incident) {
  const taskDiv = document.getElementById('task-area');
  if (!incident.tasks || incident.tasks.length === 0) {
    taskDiv.innerHTML = '<p style="color: var(--text-ghost);">No specific tasks for this incident. Use the terminal to diagnose and fix.</p>';
    return;
  }

  taskDiv.innerHTML = incident.tasks.map((task, i) => {
    let html = `<div class="task-question">${i + 1}. ${task.question}`;

    if (task.type === 'multiple-choice') {
      html += '<div class="task-options">';
      html += task.options.map((opt, oi) => `
        <div class="task-option" onclick="handleTaskOption(event, ${i}, ${oi})">
          ${opt.text}
        </div>
      `).join('');
      html += '</div>';
    } else if (task.type === 'drag-drop') {
      html += '<div class="task-instructions">';
      html += '<p>Drag items to the correct order:</p>';
      html += '<div class="drag-zone" id="drag-zone-' + i + '">';
      html += task.items.map((item, ii) => `
        <div class="draggable-item" draggable="true" data-task="${i}" data-item="${ii}">
          ${item}
        </div>
      `).join('');
      html += '</div></div>';
    }

    html += '</div>';
    return html;
  }).join('');
}

function updateHint(incident) {
  const hints = incident.hints || [];
  if (hints.length === 0) return;
  const hint = hints[Math.floor(Math.random() * hints.length)];
  document.getElementById('hint-text').textContent = hint;
}

function handleTaskOption(e, taskIdx, optIdx) {
  const incident = IncidentManager.currentIncident;
  if (!incident || !incident.tasks || !incident.tasks[taskIdx]) return;

  const task = incident.tasks[taskIdx];
  const option = task.options[optIdx];
  if (!option) return;

  const optionsWrap = e.target.parentElement;
  const questionEl = optionsWrap.closest('.task-question');

  // If this question is already solved, ignore further clicks
  if (questionEl && questionEl.classList.contains('solved')) return;

  if (option.correct) {
    // Lock the whole question in its solved state
    optionsWrap.querySelectorAll('.task-option').forEach(opt => {
      opt.style.pointerEvents = 'none';
    });
    e.target.classList.remove('wrong');
    e.target.classList.add('correct');
    if (questionEl) questionEl.classList.add('solved');

    GameState.recordCommand(true);
    Toast.success('✓ Correct!', 1500);
    if (task.step) IncidentManager.completeStep(task.step);

    // Reveal explanation, if any
    if (task.explanation && questionEl && !questionEl.querySelector('.task-explain')) {
      const ex = document.createElement('div');
      ex.className = 'task-explain';
      ex.textContent = '💡 ' + task.explanation;
      questionEl.appendChild(ex);
    }
    HUD.updateProgress();
  } else {
    // Wrong — mark it, but let the learner try again (no hard lock)
    e.target.classList.add('wrong');
    GameState.recordCommand(false);
    Toast.error('Not quite — try again', 1400);
    setTimeout(() => {
      if (!questionEl || !questionEl.classList.contains('solved')) {
        e.target.classList.remove('wrong');
      }
    }, 1200);
  }
}

// ──────────────────────────────────────────────────
// GAME EVENTS
// ──────────────────────────────────────────────────

function setupGameEvents() {
  document.getElementById('btn-pause')?.addEventListener('click', () => {
    GameState.pause();
    stopHUDUpdates();
    Modals.showPause();
  });

  document.getElementById('btn-resume')?.addEventListener('click', () => {
    GameState.resume();
    Modals.hide('modal-pause');
    startHUDUpdates();
    startSLATimer();
  });

  document.getElementById('btn-abandon')?.addEventListener('click', async () => {
    const ok = await Modals.confirm({
      icon: '🚨',
      title: 'ABANDON INCIDENT?',
      message: 'You will not receive any XP for this incident.',
      confirmText: 'ABANDON',
      cancelText: 'KEEP GOING',
    });
    if (ok) endIncident(false);
  });

  document.getElementById('btn-restart')?.addEventListener('click', () => {
    endIncident(false);
    selectAndStartIncident();
  });

  document.getElementById('btn-menu-from-pause')?.addEventListener('click', () => {
    endIncident(false);
    goToMenu();
  });

  document.getElementById('btn-next-incident')?.addEventListener('click', () => {
    Modals.hideAll();
    // Learning-path mode: jump straight to the next level if there is one,
    // otherwise fall back to the path (category finished).
    if (window._levelMode && window._levelMode.category) {
      const nextId = getNextLevelId(window._levelMode.category, window._levelMode.id);
      if (nextId) {
        startLevel(nextId);
      } else {
        openLevelDashboard(window._levelMode.category);
      }
    } else {
      selectAndStartIncident();
    }
  });

  document.getElementById('btn-result-menu')?.addEventListener('click', () => {
    Modals.hideAll();
    goToMenu();
  });

  document.getElementById('btn-export-score')?.addEventListener('click', () => {
    const json = GameState.exportScore();
    download('opsbreaker-score.json', json);
  });

  document.getElementById('log-filter')?.addEventListener('input', (e) => {
    filterLogs(e.target.value);
  });

  document.getElementById('btn-log-clear')?.addEventListener('click', () => {
    document.getElementById('log-content').innerHTML = '';
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      switchTab(e.target.dataset.tab);
    });
  });

  document.getElementById('btn-use-hint')?.addEventListener('click', () => {
    if (GameState.sessionXp < 50) {
      Toast.error('Not enough XP for hint (-50 needed)');
      return;
    }
    GameState.sessionXp -= 50;
    GameState.incidentHintsUsed++;
    const incident = IncidentManager.currentIncident;
    if (incident) updateHint(incident);
    Toast.info('Hint displayed', 1500);
  });
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  const content = document.getElementById('tab-' + tabName);
  if (content) content.classList.add('active');
  const btn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
  if (btn) btn.classList.add('active');
}

function filterLogs(query) {
  const logs = document.querySelectorAll('.log-line');
  logs.forEach(log => {
    log.classList.remove('highlight');
    if (query.length === 0 || log.textContent.toLowerCase().includes(query.toLowerCase())) {
      log.classList.remove('hidden');
      if (query.length > 0) log.classList.add('highlight');
    } else {
      log.classList.add('hidden');
    }
  });
}

function endIncident(success) {
  stopHUDUpdates();
  stopSLATimer();
  IncidentManager.endIncident();

  if (success) {
    const scores = IncidentManager.calculateScore();
    GameState.completeIncident(success, scores.total, scores.timeRemaining);
    // Mark the level complete for the learning-path dashboard
    const inc = IncidentManager.currentIncident;
    if (inc) GameState.completeLevel(inc.id, scores.total);
    Modals.showResult(true, scores);
    // Sync to the server if signed in (showResult already ran achievement checks).
    if (typeof Sync !== 'undefined') {
      if (inc) Sync.pushLevel(inc.id, scores.total);
      else Sync.push();
    }
  } else {
    GameState.completeIncident(false, 0, 0);
    if (typeof Sync !== 'undefined') Sync.push();
    Toast.error('Incident failed', 3000);
    setTimeout(() => goToMenu(), 2000);
  }
}

// ──────────────────────────────────────────────────
// TERMINAL EVENTS
// ──────────────────────────────────────────────────

function setupTerminalEvents() {
  const terminalInput = document.getElementById('terminal-input');
  if (!terminalInput) return;

  terminalInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const input = terminalInput.value;
      terminalInput.value = '';
      executeTerminalCommand(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      terminalInput.value = Terminal.getHistory('prev');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      terminalInput.value = Terminal.getHistory('next');
    }
  });

  terminalInput.focus();
}

function executeTerminalCommand(input) {
  if (!input.trim()) return;

  // Check incident-specific commands first
  const validated = IncidentManager.validateCommand(input);

  if (validated && validated.recognized && validated.correct) {
    // Matched a diagnostic or fix command
    if (validated.output) {
      // Has incident-specific output — show instead of generic
      Terminal.print(input, 't-cmd');
      Terminal.print(validated.output, validated.isFix ? 't-success' : 't-output');
    } else {
      // No specific output — run generic terminal
      Terminal.execute(input);
    }
    GameState.recordCommand(true);
    Toast.success('+' + (validated.scores || 20) + ' XP', 1000);
  } else {
    // Not a diagnostic command — run generic terminal
    const result = Terminal.execute(input);
    if (!result) return;

    // Check fix/solution (legacy support)
    const fix = IncidentManager.validateFix(input);
    if (fix && fix.recognized && fix.correct) {
      Terminal.print(fix.message, 't-success');
      Toast.success('Fix applied!', 1500);
      GameState.recordCommand(true);
    }
  }

  // Force immediate progress update
  HUD.updateProgress();
  renderTerminal();
  document.getElementById('terminal-input').focus();
}

function renderTerminal() {
  const output = document.getElementById('terminal-output');
  if (!output) return;
  output.innerHTML = Terminal.getOutput().map(line => {
    return `<div class="t-line ${line.cls}">${escapeHtml(line.text)}</div>`;
  }).join('');
  output.scrollTop = output.scrollHeight;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ──────────────────────────────────────────────────
// MODAL EVENTS
// ──────────────────────────────────────────────────

function setupModalEvents() {
  document.querySelectorAll('.diff-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.diff-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      GameState.difficulty = card.dataset.diff;
    });
  });

  // Start game from difficulty modal
  document.getElementById('diff-start')?.addEventListener('click', () => {
    Modals.hide('modal-difficulty');
    startGame(GameState.difficulty);
  });

  // Double-click also starts
  const diffSelectArea = document.getElementById('modal-difficulty');
  if (diffSelectArea) {
    diffSelectArea.querySelectorAll('.diff-card').forEach(card => {
      card.addEventListener('dblclick', () => {
        GameState.difficulty = card.dataset.diff;
        Modals.hide('modal-difficulty');
        startGame(GameState.difficulty);
      });
    });
  }

  document.getElementById('diff-cancel')?.addEventListener('click', () => {
    Modals.hide('modal-difficulty');
  });

  document.getElementById('lb-close')?.addEventListener('click', () => {
    Modals.hide('modal-leaderboard');
  });

  document.getElementById('ach-close')?.addEventListener('click', () => {
    Modals.hide('modal-achievements');
  });

  document.getElementById('howto-close')?.addEventListener('click', () => {
    Modals.hide('modal-howto');
  });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        Modals.hide(overlay.id);
      }
    });
  });
}

// ──────────────────────────────────────────────────
// SLA TIMER
// ──────────────────────────────────────────────────

let slaTimerInterval = null;

function startSLATimer() {
  if (slaTimerInterval) clearInterval(slaTimerInterval);
  slaTimerInterval = setInterval(() => {
    if (IncidentManager.isTimedOut()) {
      clearInterval(slaTimerInterval);
      endIncident(false);
    }
  }, 500);
}

function stopSLATimer() {
  if (slaTimerInterval) clearInterval(slaTimerInterval);
}

// ──────────────────────────────────────────────────
// UTILITIES
// ──────────────────────────────────────────────────

function download(filename, text) {
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
  element.setAttribute('download', filename);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
  Toast.success('Score exported!', 2000);
}
