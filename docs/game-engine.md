# OPSBREAKER — Technical Architecture

## System Overview

OPSBREAKER is a completely **client-side, browser-based game** with no backend dependencies. All game logic, data, and rendering happens in the browser.

```
┌─────────────────────────────────────────────────────┐
│         Browser (Single HTML File)                   │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │   index.html│  │   css/*      │  │  js/*      │ │
│  │             │  │ (styling)    │  │ (logic)    │ │
│  └─────────────┘  └──────────────┘  └────────────┘ │
│                                                     │
│  ┌──────────────────────────────────────────────┐  │
│  │        Game State (LocalStorage)              │  │
│  │  - Player XP, level, achievements            │  │
│  │  - Leaderboard scores                        │  │
│  └──────────────────────────────────────────────┘  │
│                                                     │
└─────────────────────────────────────────────────────┘
```

## Core Systems

### 1. State Management (`js/core/state.js`)

Manages all game state: player progression, session stats, incident tracking.

```javascript
GameState = {
  playerName, difficulty, level, xp,
  currentIncident, incidentsResolved, streak,
  categoryStats, difficultyStats,
  leaderboard
}
```

**Key Methods:**
- `init()` — Load from LocalStorage
- `newGame(difficulty, mode)` — Start session
- `startIncident(incident)` — Begin an incident
- `recordCommand(isCorrect)` — Track command accuracy
- `completeIncident(success, score)` — Finish incident and grant XP
- `grantXp(amount)` — Award XP and handle levelups
- `saveToStorage()` — Persist to LocalStorage
- `exportScore()` — Generate JSON export

**Persistence:** Uses browser `localStorage` with key `opsbreaker-gamestate`

---

### 2. Terminal Emulator (`js/core/terminal.js`)

Simulates a Bash shell with a fake Linux filesystem.

```javascript
Terminal = {
  cwd: '/home/ops',
  history: [],
  output: [],
  commands: {}
}
```

**Key Methods:**
- `execute(input)` — Parse and execute command
- `handleFilesystem(cmd, args)` — Handle filesystem commands (ls, cd, cat, etc)
- `print(text, cls)` — Add line to output
- `clear()` — Clear terminal
- `getHistory(dir)` — Navigate command history

**Architecture:**
1. Parse input: `"ps aux" → ["ps", "aux"]`
2. Look up command in `COMMAND_DEFS`
3. Execute handler (filesystem, custom, or built-in)
4. Print output to terminal
5. Track if correct/incorrect

---

### 3. Command Library (`js/core/commands.js`)

Defines all available commands and their implementations.

```javascript
COMMAND_DEFS = {
  'ls': { type: 'filesystem' },
  'ps': { handler: (args, cwd, full) => ... },
  'docker': { handler: ... },
  'kubectl': { handler: ... }
}
```

**Command Types:**
1. **Filesystem** (`type: 'filesystem'`)
   - Handled by `Terminal.handleFilesystem()`
   - Uses `FS` (fake filesystem) for data
   
2. **Custom Handler** (`handler: function`)
   - Custom logic for complex commands
   - Can parse flags, options, arguments
   - Returns `{ output, correct }`
   
3. **Static Output**
   - Simple commands with fixed output
   - No real processing needed

**Adding New Commands:**
```javascript
COMMAND_DEFS['my-command'] = {
  handler: (args, cwd, fullInput) => {
    if (fullInput.includes('--flag')) {
      return { output: 'Flagged output', correct: true };
    }
    return { output: 'Output', correct: true };
  }
};
```

---

### 4. Fake Filesystem (`js/data/filesystem.js`)

Simulates a Linux filesystem structure for `cat`, `ls`, `du`, `find` commands.

```javascript
FILESYSTEM = {
  '/': { type: 'dir', children: ['etc', 'home', 'var', ...] },
  '/etc/passwd': { type: 'file', content: '...' },
  '/var/log/syslog': { type: 'file', content: '...' }
}

FS = {
  get(path),          // Get node
  resolve(cwd, rel),  // Resolve relative paths
  normalize(path),    // Normalize path
  ls(path, opts),     // List directory
  cat(path)           // Read file
}
```

**Used by:**
- `ls` — list directory children
- `cat` — read file content
- `du` — show directory sizes
- `find` — search for files

---

### 5. Incident Manager (`js/core/incidents.js`)

Orchestrates incident selection, verification, and scoring.

```javascript
IncidentManager = {
  currentIncident,
  incidentCommands,    // Valid commands for this incident
  commandScores,       // XP from commands
  fixedIssues,         // Set of applied fixes
  slaEndTime
}
```

**Key Methods:**
- `selectIncident(difficulty)` — Random incident for difficulty
- `startIncident(incident)` — Initialize incident state
- `validateCommand(input)` — Check if command is valid
- `validateFix(command)` — Check if fix is correct
- `calculateScore()` — Compute final incident score
- `timeRemaining()` — Get seconds until SLA expires
- `getSLAStatus()` — Return 'ok', 'warning', 'critical', 'expired'

**Incident Structure:**
```javascript
{
  id, category, title, brief,
  difficulty, slaSeconds,
  systemState: { cpu, mem, disk, net, services },
  hints, steps, tasks,
  diagnosticCommands: {
    'command-string': { output, scores, step }
  },
  fixCommands: {
    'fix-command': { message, step, resolvesAfterFix }
  },
  logs, networkState, tools, xpReward
}
```

---

### 6. Incident Definitions (`js/data/incidents.js`)

50+ production-grade incidents across 8 categories.

**Each incident includes:**
- **Diagnostics** — commands to run and their outputs
- **Fixes** — actions that resolve the incident
- **Scoring** — XP rewards per command
- **Tasks** — multiple-choice and drag-drop decisions
- **Logs** — realistic system log output
- **Network** — topology visualization

**Example:**
```javascript
{
  id: 'linux-disk-full',
  category: 'Linux',
  title: 'CRITICAL: AI Pipeline Down — Disk Full',
  
  brief: 'The AI inference pipeline has stopped...',
  slaSeconds: 300,
  
  systemState: { cpu: 22, mem: 68, disk: 98, ... },
  
  diagnosticCommands: {
    'df -h': { output: '...', scores: 25, step: 's1' },
    'du -sh /data/*': { output: '...', scores: 25, step: 's2' },
  },
  
  fixCommands: {
    'find /data -mtime +7 -delete': {
      message: 'Freed 280GB', freesDisk: 50, step: 's4'
    },
  }
}
```

---

### 7. HUD (Heads-Up Display) (`js/ui/hud.js`)

Real-time display updates during gameplay.

```javascript
HUD = {
  updateGameScreen(),
  updateTimer(),
  updateSystemMonitor(),
  updateAlerts(),
  updateProgress(),
  updateScore()
}
```

**Updates every 100ms:**
- Timer countdown
- System metrics (CPU, RAM, disk, network)
- Service status badges
- Progress step indicators
- Current score breakdown

**Source of data:**
- `IncidentManager.currentIncident` — game state
- `IncidentManager.timeRemaining()` — SLA timer
- `GameState` — player level, XP, etc

---

### 8. Network Map Visualization (`js/core/network-map.js`)

Canvas-based network topology diagram.

```javascript
NetworkMap = {
  nodes: [
    { id, label, x, y, status, icon }
  ],
  links: [
    [ nodeId, nodeId ]
  ]
}
```

**Features:**
- Draws nodes as circles with status colors
- Draws links as arrows
- Updates status in real-time
- Shows connected infrastructure

**Status colors:**
- 🟢 Green = OK
- 🟡 Amber = Warning  
- 🔴 Red = Error

---

### 9. Modal System (`js/ui/modals.js`)

Manages overlay dialogs.

```javascript
Modals = {
  show(id),
  hide(id),
  showDifficulty(),
  showPause(),
  showResult(success, scores),
  showLeaderboard(),
  showAchievements(),
  showHowTo(),
  populateLeaderboard(),
  populateAchievements()
}
```

**Modal IDs:**
- `modal-difficulty` — Difficulty selection
- `modal-pause` — Pause menu
- `modal-result` — Incident result screen
- `modal-leaderboard` — High scores
- `modal-achievements` — Achievements grid
- `modal-howto` — How to play guide

---

### 10. Toast Notifications (`js/ui/toast.js`)

Ephemeral message notifications.

```javascript
Toast.show(message, type, duration),
Toast.success(msg), Toast.error(msg),
Toast.warn(msg), Toast.info(msg),
Toast.xp(amount)
```

**Types:** success, error, warn, info, xp

**Usage:**
```javascript
Toast.success('+350 XP', 2000);
Toast.error('Wrong command', 3000);
Toast.xp(120, 1500);
```

---

### 11. Achievements (`js/data/achievements.js`)

Achievement tracking and unlocking.

```javascript
AchievementSystem = {
  unlocked: Set,
  init(),
  check(stats),
  isUnlocked(id),
  getAll(),
  reset()
}

ACHIEVEMENTS = [
  {
    id, icon, name, description,
    condition: (stats) => boolean
  }
]
```

**Achievement Examples:**
- `first_incident` — Resolve 1 incident
- `speedrun` — Finish with 75% time remaining
- `perfect_score` — No wrong commands
- `on_fire` — 5-incident win streak
- `legendary` — 20-incident win streak

---

## Game Loop

### Phase 1: Menu
1. Display main menu
2. Player selects difficulty or mode
3. Show difficulty picker modal

### Phase 2: Incident Selection
1. Randomly select incident for difficulty
2. Initialize IncidentManager
3. Populate all UI panels

### Phase 3: Active Incident
**Loop every 100ms:**
1. Update timer (SLA countdown)
2. Update HUD (stats, alerts, progress)
3. Check if SLA expired
4. Handle player input (terminal, tasks, etc)

**Player can:**
- Type commands in terminal
- Answer task questions
- Read logs and search them
- View network topology
- Use hints (costs XP)

### Phase 4: Incident Resolution
1. Player runs fix command
2. Verify fix is correct
3. Calculate score:
   - Diagnosis points (sum of command scores)
   - Time bonus (% of SLA time remaining)
   - Base XP (incident reward)
   - Penalties (wrong commands, hints)
4. Grant total XP
5. Check for level-up
6. Check for achievement unlock
7. Add to leaderboard
8. Save to LocalStorage

### Phase 5: Result Screen
1. Show success/failure
2. Display score breakdown
3. List newly unlocked achievements
4. Show XP progress bar to next level
5. Offer next incident or return to menu

---

## Data Flow

### Command Execution
```
User Input
    ↓
Terminal.execute()
    ↓
Parse command → Look up in COMMAND_DEFS
    ↓
Execute handler or filesystem logic
    ↓
Get output
    ↓
Verify against incident's diagnosticCommands
    ↓
Award XP if correct
    ↓
Print to terminal
    ↓
Update HUD scores
```

### Incident Completion
```
Player runs fix command
    ↓
IncidentManager.validateFix()
    ↓
Check if resolvesAfterFix = true
    ↓
IncidentManager.calculateScore()
    ↓
GameState.completeIncident()
    ↓
GameState.grantXp()
    ↓
Check for level-up → Check for achievements
    ↓
AchievementSystem.check()
    ↓
GameState.addToLeaderboard()
    ↓
GameState.saveToStorage()
    ↓
Show result modal
```

---

## Styling System

**CSS Architecture:**
- `main.css` — Design tokens, layout, core styles
- `terminal.css` — Terminal emulator styling
- `dashboard.css` — HUD, panels, difficulty cards
- `modals.css` — Modal overlays, toasts, result screen

**Design Tokens:**
```css
:root {
  --bg-void:      #050507;   /* Main background */
  --green-bright: #00ff88;   /* Primary accent */
  --red-alert:    #ff2244;   /* Errors */
  --amber:        #ffb300;   /* Warnings */
  --cyan:         #00e5ff;   /* Info */
  --purple:       #9f44ff;   /* Secondary */
  
  --font-mono:    'JetBrains Mono';
  --font-hud:     'Orbitron';
}
```

**Layout:**
- `screen` — Full-screen containers
- `panel` — Sidebar panels (left, center, right)
- `modal-overlay` — Centered dialogs
- `tab-content` — Tabbed panels

---

## Adding New Content

### Add an Incident (Quickest)
**File:** `js/data/incidents.js`

1. Copy an existing incident
2. Change id, title, brief
3. Modify diagnosticCommands and fixCommands
4. Adjust scoring
5. Test in browser

### Add a Command
**File:** `js/core/commands.js`

```javascript
COMMAND_DEFS['new-cmd'] = {
  handler: (args, cwd, fullInput) => {
    return { output: '...', correct: true };
  }
};
```

### Add an Achievement
**File:** `js/data/achievements.js`

```javascript
{
  id: 'unique-id',
  icon: '🎖️',
  name: 'Achievement Name',
  description: 'What to do',
  condition: (stats) => stats.someValue >= 5
}
```

### Modify Filesystem
**File:** `js/data/filesystem.js`

Add new file/directory:
```javascript
FILESYSTEM['/path/to/file'] = {
  type: 'file',
  content: 'file content here'
};
```

---

## Performance Considerations

**Current Size:**
- HTML: 20KB
- CSS: 45KB
- JS (total): 350KB
- **Total: ~415KB**

**Optimization Opportunities:**
- Bundle and minify JavaScript
- Split incidents by category
- Lazy-load incidents on demand
- Cache command outputs

**Memory Usage:**
- Incident data: ~2MB
- Terminal output: ~100KB
- LocalStorage: ~500KB
- **Total in-memory: ~3MB**

---

## Browser Compatibility

**Minimum Requirements:**
- Chrome 90+ / Edge 90+
- Firefox 88+
- Safari 14+

**Required Features:**
- ES6 (arrow functions, spread operator)
- LocalStorage
- Canvas API
- DOM Level 3 Events

**Not Used:**
- Service Workers
- IndexedDB
- WebGL
- WebRTC

---

## Debugging Tips

### View Game State
```javascript
console.log(GameState);
console.log(IncidentManager.currentIncident);
console.log(Terminal.output);
```

### Force Outcomes
```javascript
// Win immediately
endIncident(true);

// Fail immediately
endIncident(false);

// Jump to next level
GameState.grantXp(GameState.xpToNextLevel + 1);
```

### View localStorage
```javascript
console.log(localStorage.getItem('opsbreaker-gamestate'));
console.log(localStorage.getItem('opsbreaker-achievements'));
```

### Test Command
```javascript
Terminal.execute('df -h');
// Check output in console and Terminal.output
```

---

## Extension Points

### Easy (No Code Changes)
- Add incidents
- Add achievements
- Modify CSS colors
- Change filesystem paths

### Medium (Modify Data)
- Add command definitions
- Add achievements with complex conditions
- Change SLA multipliers
- Modify leaderboard size

### Hard (Modify Logic)
- Change scoring algorithm
- Add new game modes
- Implement multiplayer
- Add AI incident generation

---

## Future Architecture Considerations

### Backend Integration
If adding multiplayer or persistent leaderboards:
```
Browser ← HTTP/WebSocket → Backend
         ← Get incidents, save scores
```

### Procedural Generation
```javascript
const incident = generateIncident({
  category: 'Linux',
  difficulty: 'senior',
  baseCommand: 'systemctl'
});
```

### AI Coaching
```javascript
const suggestion = AICoach.suggest(
  currentIncident,
  Terminal.output,
  GameState
);
```

---

## Code Quality

**Naming Conventions:**
- `GameState` — Singleton objects (PascalCase)
- `startIncident()` — Functions (camelCase)
- `COMMAND_DEFS` — Constants (UPPER_CASE)
- `#incident-brief` — HTML IDs (kebab-case)
- `.progress-step` — CSS classes (kebab-case)

**No Linting Used:** This is intentional for maximum portability.

---

## Security Notes

**Safe:**
- No user-generated JavaScript execution
- No SQL injection possible (no SQL)
- No XSS attacks (all content sanitized)
- No external API calls
- No sensitive data transmitted

**User Privacy:**
- All data stored locally in browser
- No tracking, no analytics
- No server communication
- No cookies (except session storage)

---

## Conclusion

OPSBREAKER is a complete, self-contained learning game that runs entirely in your browser. Its modular architecture makes it easy to add new incidents, commands, and features without touching the core game loop.

The game is designed to be:
- ✅ **Accessible** — Works in any modern browser
- ✅ **Portable** — No dependencies, no build process
- ✅ **Extensible** — Easy to add content
- ✅ **Performant** — Runs smoothly even on older devices
- ✅ **Maintainable** — Clear code organization

**Happy coding!** 🚀
