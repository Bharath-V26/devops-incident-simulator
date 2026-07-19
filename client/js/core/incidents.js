/* ════════════════════════════════════════════════
   OPSBREAKER — INCIDENT MANAGER
   Handles incident lifecycle, validation, and scoring
   ════════════════════════════════════════════════ */

'use strict';

const IncidentManager = {
  currentIncident: null,
  commandCount: 0,
  correctCommands: 0,
  startTime: null,

  // Select incident by difficulty (filtered by unlocked categories)
  selectIncident(difficulty) {
    let unlocked;
    if (typeof SKILL_TREE !== 'undefined') {
      const stats = GameState.categoryStats || {};
      unlocked = SKILL_TREE.categories
        .filter(c => SKILL_TREE.isUnlocked(c.id, stats))
        .map(c => c.id);
    }
    const filtered = INCIDENTS.filter(inc => {
      if (!inc.difficulty.includes(difficulty)) return false;
      if (unlocked && !unlocked.includes(inc.category)) return false;
      return true;
    });
    if (filtered.length === 0) return null;
    return filtered[Math.floor(Math.random() * filtered.length)];
  },

  // Select incident from a specific category
  selectIncidentByCategory(categoryId, difficulty) {
    const filtered = INCIDENTS.filter(inc =>
      inc.category === categoryId && inc.difficulty.includes(difficulty)
    );
    if (filtered.length === 0) return null;
    return filtered[Math.floor(Math.random() * filtered.length)];
  },

  // Start incident
  startIncident(incident) {
    this.currentIncident = {
      ...incident,
      startTime: Date.now(),
      commandsRun: [],
      tasksCompleted: [],
      completedSteps: new Set(),
      hintsUsed: 0,
    };
    this.startTime = Date.now();
    this.commandCount = 0;
    this.correctCommands = 0;

    // Apply filesystem overlay if present
    if (incident.filesystemOverlay) {
      this._originalFS = {};
      for (const [path, node] of Object.entries(incident.filesystemOverlay)) {
        this._originalFS[path] = FILESYSTEM[path] || null;
        FILESYSTEM[path] = node;
      }
    }
  },

  // Clean up filesystem overlay
  _cleanupOverlay() {
    if (this._originalFS) {
      for (const [path, orig] of Object.entries(this._originalFS)) {
        if (orig === null) {
          delete FILESYSTEM[path];
        } else {
          FILESYSTEM[path] = orig;
        }
      }
      this._originalFS = null;
    }
  },

  // Complete a step
  completeStep(stepId) {
    if (!this.currentIncident) return;
    if (this.currentIncident.completedSteps.has(stepId)) return;
    this.currentIncident.completedSteps.add(stepId);
    document.dispatchEvent(new CustomEvent('step-completed', {
      detail: { stepId }
    }));
  },

  // Check if all steps are complete
  areAllStepsComplete() {
    if (!this.currentIncident) return false;
    const steps = this.currentIncident.steps || [];
    if (steps.length === 0) return this.correctCommands >= 1;
    return steps.every(step => this.currentIncident.completedSteps.has(step.id));
  },

  // Validate command — checks diagnosticCommands and requiredCommands
  validateCommand(input) {
    if (!this.currentIncident) return { recognized: false };

    this.commandCount++;
    const trimmed = input.trim();
    const parts = trimmed.split(/\s+/);
    const cmd = parts[0];
    const incident = this.currentIncident;

    // Check diagnosticCommands (richer, with step + output)
    // Sort by pattern length descending so longer/more-specific patterns match first
    const diagnostics = incident.diagnosticCommands || {};
    const sortedDiagnostics = Object.entries(diagnostics).sort((a, b) => b[0].length - a[0].length);
    for (const [cmdPattern, cmdData] of sortedDiagnostics) {
      if (trimmed === cmdPattern || trimmed.includes(cmdPattern)) {
        this.correctCommands++;
        if (cmdData.step) this.completeStep(cmdData.step);
        return {
          recognized: true,
          correct: true,
          scores: cmdData.scores || 20,
          output: cmdData.output || null
        };
      }
    }

    // Check fixCommands (sort by length for most specific match first)
    const fixes = incident.fixCommands || {};
    const sortedFixes = Object.entries(fixes).sort((a, b) => b[0].length - a[0].length);
    for (const [cmdPattern, fixData] of sortedFixes) {
      if (trimmed === cmdPattern || trimmed.includes(cmdPattern)) {
        this.correctCommands++;
        if (fixData.step) this.completeStep(fixData.step);
        return {
          recognized: true,
          correct: true,
          isFix: true,
          scores: fixData.scores || 30,
          output: fixData.message || '✓ Fix applied'
        };
      }
    }

    // Check requiredCommands (simple array)
    const commands = incident.requiredCommands || [];
    const matchedCommand = commands.find(c => {
      if (typeof c === 'string') return trimmed.includes(c);
      if (c.name) return trimmed.includes(c.name);
      if (c.match) return trimmed.includes(c.match);
      return false;
    });

    if (matchedCommand) {
      this.correctCommands++;
      const step = (typeof matchedCommand === 'object') ? matchedCommand.step : null;
      if (step) this.completeStep(step);
      return {
        recognized: true,
        correct: true,
        scores: 20,
        output: null
      };
    }

    // Common commands — recognized but not diagnostic
    const commonCmds = ['ls','cd','cat','grep','ps','top','df','du','ping','curl',
      'free','docker','kubectl','systemctl','journalctl','ip','ss','netstat',
      'traceroute','dig','nslookup','git','terraform','ansible','mysql','psql',
      'haproxy','iptables','ufw','openssl','certbot','fail2ban-client','head',
      'tail','find','echo','pwd','whoami','hostname','uname','date','man','help',
      'kill','killall','pgrep','dmesg','sed','awk','wget','ifconfig','arp',
      'htop','clear'];
    if (commonCmds.includes(cmd)) {
      return { recognized: true, correct: false, output: null };
    }

    return { recognized: false, correct: false, output: null };
  },

  // Validate fix/solution (legacy support for solution field)
  validateFix(input) {
    if (!this.currentIncident) return { recognized: false, correct: false };

    const incident = this.currentIncident;
    const solution = incident.solution || {};

    if (solution.command && input.includes(solution.command)) {
      if (solution.step) this.completeStep(solution.step);
      return {
        recognized: true,
        correct: true,
        message: solution.message || '✓ Fix applied successfully!'
      };
    }

    if (solution.answer && input.includes(solution.answer)) {
      if (solution.step) this.completeStep(solution.step);
      return {
        recognized: true,
        correct: true,
        message: solution.message || '✓ Correct solution applied!'
      };
    }

    return { recognized: false, correct: false };
  },

  // Calculate score
  calculateScore() {
    if (!this.currentIncident) return { diagnosis: 0, commands: 0, timeBonus: 0, total: 0, timeRemaining: 0 };

    const incident = this.currentIncident;
    const elapsedSeconds = (Date.now() - this.startTime) / 1000;
    const slaSeconds = incident.slaSeconds || 300;

    const diagnosis = 300;
    const commands = this.correctCommands * 20;
    const timeRemaining = Math.max(0, slaSeconds - elapsedSeconds);
    const timeBonus = Math.floor((timeRemaining / slaSeconds) * 500);
    const hintPenalty = (incident.hintsUsed || 0) * 50;
    const total = Math.max(0, diagnosis + commands + timeBonus - hintPenalty);

    return { diagnosis, commands, timeBonus, total, timeRemaining };
  },

  getDifficultyMultiplier(difficulty) {
    const multipliers = { 'junior': 0.8, 'mid': 1.0, 'senior': 1.5, 'oncall': 2.0 };
    return multipliers[difficulty] || 1.0;
  },

  isTimedOut() {
    if (!this.currentIncident) return false;
    return (Date.now() - this.startTime) / 1000 > (this.currentIncident.slaSeconds || 300);
  },

  getTimeRemaining() {
    if (!this.currentIncident) return 0;
    const elapsed = (Date.now() - this.startTime) / 1000;
    return Math.max(0, (this.currentIncident.slaSeconds || 300) - elapsed);
  },

  formatTimeRemaining() {
    const remaining = this.getTimeRemaining();
    const minutes = Math.floor(remaining / 60);
    const seconds = Math.floor(remaining % 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  },

  getSystemState() {
    if (!this.currentIncident || !this.currentIncident.systemState) return null;
    return this.currentIncident.systemState;
  },

  getSLAStatus() {
    const remaining = this.getTimeRemaining();
    const sla = this.currentIncident ? this.currentIncident.slaSeconds : 300;
    const pct = remaining / sla;
    if (pct < 0.2) return 'critical';
    if (pct < 0.5) return 'warning';
    return 'ok';
  },

  getServiceStatus(serviceName) {
    if (!this.currentIncident || !this.currentIncident.systemState) return 'unknown';
    const service = this.currentIncident.systemState.services?.find(s => s.name === serviceName);
    return service ? service.status : 'unknown';
  },

  recordCommand(command) {
    if (this.currentIncident) {
      this.currentIncident.commandsRun.push({ command, timestamp: Date.now() });
    }
  },

  // End incident cleanup
  endIncident() {
    this._cleanupOverlay();
  },
};
