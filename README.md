# 🎮 OpsBreaker — DevOps Incident Simulator

> Learn Linux & DevOps by **doing** — start from basic commands, then troubleshoot realistic production incidents against the clock.

OpsBreaker is a browser-based training game. It has **zero dependencies and no build step** — it's pure HTML/CSS/JavaScript that runs by opening a single file. You progress along a **Learning Path**: each track (Linux, Networking, Docker, Kubernetes, …) starts with short *basics* quizzes and then unlocks hands-on *incident* scenarios you diagnose in a simulated terminal.

---

## ✨ Features

- **📚 Learning Path** — every track is an ordered list of **levels**. A dashboard shows how many **levels** and **steps** exist, and how many you've completed. Levels unlock one at a time.
- **Basics-first difficulty curve** — each track opens with easy command-recall quizzes (sourced from a "100 useful Linux commands" reference) before the harder production scenarios.
- **Simulated terminal** — type real Linux/DevOps commands (`df -h`, `ps aux`, `kubectl get pods`, `docker logs`, …) and get realistic output against a fake filesystem.
- **Incident scenarios** — disk-full outages, OOM killers, crash loops, DNS failures, and more across 13 tracks.
- **Always-visible submit button** — the "Complete Level / Resolve Incident" button is shown from the start, disabled until every step is checked off.
- **Beginner-friendly quizzes** — wrong answers are retryable (no hard lock), and correct answers reveal a short explanation.
- **Progress & persistence** — level completion, XP, streaks, achievements and a local leaderboard are saved to `localStorage`.
- **Skill tree, achievements, SLA timers, system monitor, network map** and a CRT terminal aesthetic.

---

## 🚀 Run it

It's fully client-side. Any of these work:

**Option A — open the file directly**
```bash
# just open index.html in a browser
xdg-open index.html      # Linux
open index.html          # macOS
```

**Option B — serve locally (recommended)**
```bash
# Python (built-in)
python3 -m http.server 9090
# then visit http://localhost:9090

# or Node
npx serve .
```

Then click **📚 LEARNING PATH** to start with Linux basics.

---

## 🗂️ Project structure

```
game/
├── index.html              # Single entry point (all screens + modals)
├── css/
│   ├── main.css            # Theme variables, layout, menu
│   ├── terminal.css        # Terminal styling
│   ├── dashboard.css       # HUD panels + Learning Path dashboard
│   └── modals.css          # Dialogs
├── js/
│   ├── data/
│   │   ├── filesystem.js   # Simulated Linux filesystem
│   │   ├── incidents.js    # Scenario incidents (per track)
│   │   ├── levels.js       # Beginner "basics" lessons + level ordering
│   │   ├── skilltree.js    # Category unlock graph
│   │   └── achievements.js # Achievement definitions
│   ├── core/
│   │   ├── state.js        # Game state + persistence (incl. levelProgress)
│   │   ├── terminal.js     # Terminal emulator
│   │   ├── commands.js     # Command definitions
│   │   ├── incidents.js    # Incident lifecycle, scoring, step validation
│   │   └── network-map.js  # Canvas network topology
│   ├── ui/
│   │   ├── hud.js          # Real-time HUD + resolve/submit button
│   │   ├── dashboard.js    # Learning Path level dashboard
│   │   ├── skilltree.js    # Skill tree screen
│   │   ├── modals.js       # Modal/dialog manager
│   │   ├── toast.js        # Toast notifications
│   │   └── boot.js         # Boot animation
│   └── main.js             # Bootstrap, navigation, event wiring
├── ARCHITECTURE.md         # Technical deep-dive
├── QUICKSTART.md           # 30-second start guide
└── START_HERE.md           # Orientation
```

---

## 🧩 How content is structured

A **track** (e.g. `linux-basics`) contains ordered **levels**:

1. **Basics lessons** (`kind: 'lesson'`) — defined compactly in `js/data/levels.js` as `LESSON_DEFS` and expanded by `makeLesson()`. Each question becomes one step; answer them all to complete the level.
2. **Scenario incidents** (`kind: 'scenario'`) — defined in `js/data/incidents.js`. You diagnose them in the terminal and answer decision questions.

`getLevelsForCategory(id)` returns lessons first, then scenarios. The dashboard (`js/ui/dashboard.js`) renders them with lock/progress state.

**Add a beginner lesson** — append a config to `LESSON_DEFS` in `js/data/levels.js`:
```js
{
  id: 'linux-l5-archives', category: 'linux-basics', level: 5, icon: '🐧',
  title: 'Level 5 — Archives & Compression',
  intro: 'Bundle and compress files with tar, zip and unzip.',
  questions: [
    { label: 'Create a tarball', q: 'Which command creates a gzipped tar archive?',
      options: ['tar -czvf a.tgz dir', 'zip a.zip dir', 'gz dir', 'pack dir'],
      correct: 0, explain: 'tar -czvf creates a gzip-compressed archive.' },
    // …
  ],
}
```

---

## 🛣️ Roadmap

Being built into a **centrally-hosted product** — playable via browser URL, Play Store app, and APK — with accounts, authentication, and cross-device progress. Full plan in **[docs/architecture.md](docs/architecture.md)**.

- 🐳 **M1 — Foundation:** Docker Compose stack (web + Node/TS API + Postgres + Redis), auth (email/password + Google), server-side progress sync.
- 🌐 **M2 — Web hosting + PWA:** deploy behind a domain + HTTPS; installable & offline-capable.
- 📱 **M3 — Mobile:** wrap the PWA → APK + Play Store.
- 🚀 **M4 — Harden & scale:** CI/CD, observability, rate limiting, backups.

---

## 🛠️ Tech

Vanilla **HTML5 + CSS3 + JavaScript**. No frameworks, no bundler, no npm, no backend (yet). Works offline after first load.

## 📄 License

TBD.
