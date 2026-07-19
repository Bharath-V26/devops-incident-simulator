/* ════════════════════════════════════════════════
   OPSBREAKER — GAME STATE MANAGEMENT
   ════════════════════════════════════════════════ */

'use strict';

const GameState = {
  // Player profile
  playerName: 'Engineer',
  difficulty: 'mid',
  level: 1,
  xp: 0,
  xpToNextLevel: 500,
  totalXp: 0,

  // Incident tracking
  currentIncident: null,
  incidentsResolved: 0,
  incidentsFailed: 0,
  streak: 0,
  bestStreak: 0,

  // Session stats
  sessionXp: 0,
  sessionScore: 0,
  sessionStartTime: null,
  sessionEndTime: null,

  // Per-incident stats
  incidentStartTime: null,
  incidentCommandsUsed: 0,
  incidentCommandsCorrect: 0,
  incidentWrongCommands: 0,
  incidentHintsUsed: 0,
  incidentScore: 0,

  // Game mode
  mode: 'normal', // 'normal', 'daily', 'survival', 'career'
  isPaused: false,
  isGameOver: false,

  // Leaderboard
  leaderboard: [],

  // Persistent stats
  categoryStats: {},
  difficultyStats: {},

  // Learning-path level progress: { [incidentId]: { completed, bestScore } }
  levelProgress: {},

  init() {
    this.loadFromStorage();
    return this;
  },

  newGame(difficulty, mode = 'normal') {
    this.difficulty = difficulty;
    this.mode = mode;
    this.sessionStartTime = Date.now();
    this.sessionXp = 0;
    this.sessionScore = 0;
    this.isPaused = false;
    this.isGameOver = false;
    return this;
  },

  startIncident(incident) {
    this.currentIncident = incident;
    this.incidentStartTime = Date.now();
    this.incidentCommandsUsed = 0;
    this.incidentCommandsCorrect = 0;
    this.incidentWrongCommands = 0;
    this.incidentHintsUsed = 0;
    this.incidentScore = 0;
    return this;
  },

  recordCommand(isCorrect) {
    this.incidentCommandsUsed++;
    if (isCorrect) {
      this.incidentCommandsCorrect++;
    } else {
      this.incidentWrongCommands++;
    }
  },

  recordHint() {
    this.incidentHintsUsed++;
  },

  completeIncident(success, score, timeRemaining) {
    if (!this.currentIncident) return;

    const incidentTime = (Date.now() - this.incidentStartTime) / 1000;
    this.incidentScore = score;

    if (success) {
      this.incidentsResolved++;
      this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;

      // Grant XP
      this.grantXp(score);

      // Track category
      const cat = this.currentIncident.category;
      if (!this.categoryStats[cat]) this.categoryStats[cat] = { count: 0, xp: 0 };
      this.categoryStats[cat].count++;
      this.categoryStats[cat].xp += score;

      // Track difficulty
      if (!this.difficultyStats[this.difficulty]) {
        this.difficultyStats[this.difficulty] = { count: 0, xp: 0 };
      }
      this.difficultyStats[this.difficulty].count++;
      this.difficultyStats[this.difficulty].xp += score;

      this.sessionXp += score;
      this.sessionScore += score;
    } else {
      this.incidentsFailed++;
      this.streak = 0;
      // Failure grants partial XP
      const partialXp = Math.floor(score * 0.3);
      this.grantXp(partialXp);
      this.sessionXp += partialXp;
    }

    this.saveToStorage();
  },

  // Learning-path progress
  completeLevel(incidentId, score) {
    if (!incidentId) return;
    if (!this.levelProgress[incidentId]) this.levelProgress[incidentId] = { completed: false, bestScore: 0 };
    this.levelProgress[incidentId].completed = true;
    this.levelProgress[incidentId].bestScore = Math.max(this.levelProgress[incidentId].bestScore || 0, score || 0);
    this.saveToStorage();
  },

  isLevelComplete(incidentId) {
    return !!(this.levelProgress[incidentId] && this.levelProgress[incidentId].completed);
  },

  grantXp(amount) {
    this.xp += amount;
    this.totalXp += amount;

    while (this.xp >= this.xpToNextLevel) {
      this.xp -= this.xpToNextLevel;
      this.levelUp();
    }
  },

  levelUp() {
    this.level++;
    this.xpToNextLevel = Math.floor(500 * (1.1 ** this.level));
    Toast.show(`📈 LEVEL UP! Engineer Level ${this.level}`, 'xp');
    // Trigger level up animation
    if (window.showLevelUpOverlay) window.showLevelUpOverlay(this.level);
  },

  pause() {
    this.isPaused = true;
  },

  resume() {
    this.isPaused = false;
  },

  // Leaderboard management
  addToLeaderboard(name, score, difficulty, resolved) {
    this.leaderboard.push({ name, score, difficulty, resolved, timestamp: Date.now() });
    this.leaderboard.sort((a, b) => b.score - a.score);
    this.leaderboard = this.leaderboard.slice(0, 20); // Top 20
    this.saveToStorage();
  },

  getLeaderboard() {
    return this.leaderboard;
  },

  // Persistence
  saveToStorage() {
    const data = {
      playerName: this.playerName,
      level: this.level,
      xp: this.xp,
      xpToNextLevel: this.xpToNextLevel,
      totalXp: this.totalXp,
      incidentsResolved: this.incidentsResolved,
      incidentsFailed: this.incidentsFailed,
      streak: this.streak,
      bestStreak: this.bestStreak,
      categoryStats: this.categoryStats,
      difficultyStats: this.difficultyStats,
      levelProgress: this.levelProgress,
      leaderboard: this.leaderboard,
    };
    localStorage.setItem('opsbreaker-gamestate', JSON.stringify(data));
  },

  loadFromStorage() {
    const saved = localStorage.getItem('opsbreaker-gamestate');
    if (saved) {
      const data = JSON.parse(saved);
      Object.assign(this, data);
    }
  },

  reset() {
    localStorage.removeItem('opsbreaker-gamestate');
    localStorage.removeItem('opsbreaker-achievements');
    location.reload();
  },

  // Wipe the signed-in user's progress from memory + cache (used on logout) so
  // the next person on this device doesn't see the previous user's data.
  clearForLogout() {
    this.playerName = 'Engineer';
    this.level = 1;
    this.xp = 0;
    this.xpToNextLevel = 500;
    this.totalXp = 0;
    this.incidentsResolved = 0;
    this.incidentsFailed = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.categoryStats = {};
    this.difficultyStats = {};
    this.levelProgress = {};
    this.leaderboard = [];
    localStorage.removeItem('opsbreaker-gamestate');
    localStorage.removeItem('opsbreaker-achievements');
  },

  exportScore() {
    const data = {
      playerName: this.playerName,
      timestamp: new Date().toISOString(),
      gameMode: this.mode,
      difficulty: this.difficulty,
      level: this.level,
      totalXp: this.totalXp,
      incidentsResolved: this.incidentsResolved,
      streak: this.streak,
      bestStreak: this.bestStreak,
      categoryStats: this.categoryStats,
      difficultyStats: this.difficultyStats,
    };
    return JSON.stringify(data, null, 2);
  },
};

// Initialize on load
GameState.init();
