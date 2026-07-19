/* ════════════════════════════════════════════════
   OPSBREAKER — HUD SYSTEM
   Manages real-time display updates during game
   ════════════════════════════════════════════════ */

'use strict';

const HUD = {
  lastUpdateTime: 0,
  updateInterval: 100,

  init() {
    this.updateMenu();
  },

  updateMenu() {
    const infoEl = document.getElementById('menu-player-info');
    if (infoEl) {
      infoEl.innerHTML = `${GameState.playerName} · Level ${GameState.level}`;
    }
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setText('stat-xp', GameState.xp);
    setText('stat-level', GameState.level);
    setText('stat-solved', GameState.incidentsResolved);
    setText('stat-streak', GameState.streak);
    // Dashboard top stat row (mirrors the bottom bar).
    setText('stat-xp-top', GameState.xp);
    setText('stat-level-top', GameState.level);
    setText('stat-solved-top', GameState.incidentsResolved);
    setText('stat-streak-top', GameState.streak);
    if (typeof AuthUI !== 'undefined') AuthUI.renderMenu();
  },

  updateGameScreen() {
    const now = Date.now();
    if (now - this.lastUpdateTime < this.updateInterval) return;
    this.lastUpdateTime = now;

    if (IncidentManager.currentIncident) {
      const cat = IncidentManager.currentIncident.category;
      const displayName = (typeof SKILL_TREE !== 'undefined')
        ? (SKILL_TREE.categories.find(c => c.id === cat)?.name || cat)
        : cat;
      document.getElementById('hud-incident-label').textContent =
        `INCIDENT #${GameState.incidentsResolved + 1}`;
      document.getElementById('hud-category').textContent = displayName.toUpperCase();
    }

    this.updateTimer();
    document.getElementById('hud-xp').textContent = GameState.sessionXp;
    document.getElementById('hud-score').textContent = GameState.sessionScore;
    document.getElementById('hud-level').textContent = GameState.level;
    this.updateSystemMonitor();
    this.updateAlerts();
    this.updateProgress();
  },

  updateTimer() {
    const remaining = IncidentManager.getTimeRemaining() * 1000;
    if (remaining < 0) {
      document.getElementById('hud-timer').textContent = '00:00';
      return;
    }
    const secs = Math.floor(remaining / 1000);
    const mins = Math.floor(secs / 60);
    const displaySecs = secs % 60;
    const timerEl = document.getElementById('hud-timer');
    timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(displaySecs).padStart(2, '0')}`;

    const incident = IncidentManager.currentIncident;
    if (incident) {
      const pct = (remaining / (incident.slaSeconds * 1000)) * 100;
      const fillEl = document.getElementById('hud-timer-fill');
      fillEl.style.width = pct + '%';
      const status = IncidentManager.getSLAStatus();
      timerEl.className = 'hud-timer ' + (status === 'critical' ? 'crit' : status === 'warning' ? 'warn' : '');
      fillEl.className = status === 'critical' ? 'crit' : status === 'warning' ? 'warn' : '';
    }
  },

  updateSystemMonitor() {
    const state = IncidentManager.getSystemState();
    if (!state) return;
    const monCpu = document.getElementById('mon-cpu');
    const monMem = document.getElementById('mon-mem');
    const monDisk = document.getElementById('mon-disk');
    const monNet = document.getElementById('mon-net');

    if (monCpu && state.cpu !== undefined) {
      monCpu.style.width = state.cpu + '%';
      document.getElementById('mon-cpu-val').textContent = state.cpu + '%';
      monCpu.className = 'monitor-bar' + (state.cpu > 80 ? ' crit' : state.cpu > 60 ? ' warn' : '');
    }
    if (monMem && state.mem !== undefined) {
      monMem.style.width = state.mem + '%';
      document.getElementById('mon-mem-val').textContent = state.mem + '%';
      monMem.className = 'monitor-bar' + (state.mem > 85 ? ' crit' : state.mem > 70 ? ' warn' : '');
    }
    if (monDisk && state.disk !== undefined) {
      monDisk.style.width = state.disk + '%';
      document.getElementById('mon-disk-val').textContent = state.disk + '%';
      monDisk.className = 'monitor-bar' + (state.disk > 90 ? ' crit' : state.disk > 75 ? ' warn' : '');
    }
    if (monNet && state.net !== undefined) {
      monNet.style.width = state.net + '%';
      document.getElementById('mon-net-val').textContent = state.net + '%';
    }

    const statusDiv = document.getElementById('service-status');
    if (statusDiv && state.services) {
      statusDiv.innerHTML = state.services.map(svc => `
        <div class="svc-row">
          <span>${svc.name}</span>
          <span class="svc-badge ${svc.status}">${svc.status.toUpperCase()}</span>
        </div>
      `).join('');
    }
  },

  updateAlerts() {
    const alertsList = document.getElementById('alerts-list');
    if (!alertsList) return;
    const incident = IncidentManager.currentIncident;
    if (!incident || !incident.systemState || !incident.systemState.services) return;
    alertsList.innerHTML = incident.systemState.services
      .filter(svc => svc.status !== 'ok')
      .map(svc => `
        <div class="alert-item ${svc.status}">
          <div class="alert-title">${svc.name.toUpperCase()}</div>
          <div class="alert-time">${svc.status}</div>
        </div>
      `).join('');
  },

  updateProgress() {
    const incident = IncidentManager.currentIncident;
    if (!incident) return;
    const progressDiv = document.getElementById('progress-steps');
    if (!progressDiv) return;

    const steps = incident.steps || [];
    const completed = incident.completedSteps || new Set();

    progressDiv.innerHTML = steps.map(step => {
      const isDone = completed.has(step.id);
      return `
        <div class="progress-step ${isDone ? 'done' : ''}" data-step="${step.id}">
          <div class="step-icon">${isDone ? '✓' : '○'}</div>
          <div class="step-text">${step.text}</div>
        </div>
      `;
    }).join('');

    this.updateResolveButton();
  },

  updateResolveButton() {
    const container = document.getElementById('resolve-container');
    if (!container) return;

    const allDone = IncidentManager.areAllStepsComplete();
    const isLesson = IncidentManager.currentIncident && IncidentManager.currentIncident.kind === 'lesson';
    const label = isLesson ? 'COMPLETE LEVEL' : 'RESOLVE INCIDENT';
    let btn = document.getElementById('btn-resolve-incident');

    if (!btn) {
      // Always show the button — disabled until ready
      container.innerHTML = `<button class="btn-resolve disabled" id="btn-resolve-incident" disabled>
        <span class="resolve-lock">🔒</span> ${label}
        <span class="resolve-hint">Complete all steps above</span>
      </button>`;
      btn = document.getElementById('btn-resolve-incident');
      btn.addEventListener('click', () => {
        if (!btn.disabled && typeof endIncident === 'function') endIncident(true);
      });
    }

    if (allDone) {
      btn.disabled = false;
      btn.classList.remove('disabled');
      btn.innerHTML = `✅ ${label}`;
    } else {
      const incident = IncidentManager.currentIncident;
      const steps = incident?.steps || [];
      const completed = incident?.completedSteps?.size || 0;
      btn.disabled = true;
      btn.classList.add('disabled');
      btn.innerHTML = `<span class="resolve-lock">🔒</span> ${label} <span class="resolve-hint">${completed}/${steps.length} steps done</span>`;
    }
  },
};

// Update HUD on interval during game
let hudInterval = null;
function startHUDUpdates() {
  if (hudInterval) clearInterval(hudInterval);
  hudInterval = setInterval(() => {
    HUD.updateGameScreen();
  }, 100);
}

function stopHUDUpdates() {
  if (hudInterval) clearInterval(hudInterval);
  hudInterval = null;
}
