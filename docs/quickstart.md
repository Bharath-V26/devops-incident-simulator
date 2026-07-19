# 🚀 OPSBREAKER — Quick Start Guide

## What You've Got

**The world's most comprehensive DevOps training game** — 50+ production-grade incidents spanning Linux, Docker, Kubernetes, Networking, Hardware, Cloud, and CI/CD.

- ✅ **No backend** — Runs entirely in your browser
- ✅ **No dependencies** — Pure HTML, CSS, JavaScript
- ✅ **50+ incidents** across 8 categories
- ✅ **Terminal emulator** with realistic Linux command output
- ✅ **Persistent progression** — XP, levels, achievements
- ✅ **4 difficulty levels** — Junior to Production On-Call Nightmare
- ✅ **Network visualization** — Interactive topology diagrams
- ✅ **Offline playable** — No internet required (after loading)

---

## How to Play (30 Seconds)

### 1. Open the Game
```bash
# Option A: Direct file
open devops-game/index.html

# Option B: Simple HTTP server
cd devops-game
python3 -m http.server 8000
# Then visit http://localhost:8000
```

### 2. Boot Sequence
- The startup animation plays automatically
- Press **any key** to skip to main menu

### 3. Select Difficulty
- 🟢 **Junior Engineer** — Easy, with hints (learn here first)
- 🟡 **Mid-Level Engineer** — Standard difficulty  
- 🔴 **Senior Engineer** — Tight timers, no hints
- 😈 **Production On-Call Nightmare** — Brutal mode

### 4. Diagnose the Incident
You have **5 minutes (scaled by difficulty)** to fix the issue.

**Available tools:**
- 💻 **Terminal** — Type real Linux/Docker/Kubernetes commands
- 📜 **Logs** — Read system logs and search them
- 🎯 **Tasks** — Answer multiple-choice and drag-drop decisions
- 🌐 **Network Map** — Visualize infrastructure topology
- 📊 **System Monitor** — Watch CPU, RAM, disk, network in real-time

### 5. Resolve and Score
- Diagnosis points = sum of correct commands
- Speed bonus = XP for time remaining
- Penalties = wrong commands, hints used
- **Total XP** earned toward your level

---

## Game Structure

### 8 Incident Categories

| Category | Icon | Examples |
|----------|------|----------|
| **Linux** | 🐧 | Disk full, OOM killer, zombie processes, perms issues |
| **Docker** | 🐳 | Container crash loops, volume issues, restart loops |
| **Kubernetes** | ☸️ | CrashLoopBackOff, pending pods, ConfigMap issues |
| **Networking** | 🌐 | DNS failures, routing, ping issues, firewall rules |
| **Hardware** | 📷 | Cameras offline, PoE failure, cable faults, temp alerts |
| **Cloud** | ☁️ | EC2 unreachable, Security Groups, IAM, health checks |
| **CI/CD** | ⚙️ | Pipeline failures, missing secrets, merge conflicts |
| **Incident Response** | 🚨 | P0 outages, cascading failures, multi-system incidents |

### Progression System

```
Level 1 (500 XP)
    ↓
Level 2 (550 XP)  [1.1x multiplier each level]
    ↓
Level 10 (1,295 XP)
    ↓
Level 20+ (unlocks Production On-Call Nightmare)
```

### Scoring Example

**Incident: Linux Disk Full**
- Base XP: 350
- Diagnosis commands correct: +120 XP
- Time bonus (3min remaining): +300 XP
- No wrong commands: +0 penalty
- **Total: 770 XP earned**

---

## Terminal Commands

**You can use these real commands:**

```bash
# System info
uname, whoami, hostname, date

# Filesystem
ls, cd, pwd, cat, find, du, df

# Processes
ps aux, top, htop, kill, pgrep

# System status
free -h, df -h, dmesg, systemctl status, journalctl

# Networking
ping, curl, traceroute, dig, nslookup, ip, arp, ss, netstat

# Docker
docker ps, docker logs, docker inspect, docker images

# Kubernetes
kubectl get pods, kubectl describe, kubectl logs, kubectl apply
```

Each correct diagnostic command gives you points and moves the incident toward resolution.

---

## Common Scenarios

### Scenario 1: High CPU & Memory Leak
```
INCIDENT: OOM Killer Destroying AI Workers
TIME: 4 minutes

DIAGNOSIS:
1. ps aux --sort=-%mem   (find memory hog)
2. journalctl -k | grep oom   (see OOM killer events)
3. kill -9 <PID>   (kill leaky process)
4. systemctl restart ai-inference
```

### Scenario 2: Disk Full
```
INCIDENT: AI Pipeline Down — Disk Full
TIME: 5 minutes

DIAGNOSIS:
1. df -h   (identify full partition)
2. du -sh /data/*   (find space hog)
3. find /data/recordings -mtime +7 -delete   (clean up)
4. systemctl restart ai-inference
```

### Scenario 3: Kubernetes Pod CrashLoop
```
INCIDENT: inference-deployment CrashLoopBackOff
TIME: 5 minutes

DIAGNOSIS:
1. kubectl get pods -n ai-edge   (see status)
2. kubectl logs <pod> --previous   (see error)
3. kubectl create configmap ...   (fix missing config)
4. kubectl rollout restart deployment/...
```

---

## Tips & Tricks

### For Quick Wins
1. **Start with Junior difficulty** to learn commands
2. **Read the incident brief carefully** — it hints at the cause
3. **Check the logs first** — they often show exactly what's wrong
4. **Speed matters** — do challenges quickly for bonus XP

### For Mastery
1. **No-hint runs** — unlock "True Master" achievement
2. **Zero-error runs** — perfect command sequences only
3. **Speedruns** — resolve with 75%+ time remaining
4. **Senior difficulty** — no hints, tight timers
5. **Nightmare mode** — multiple simultaneous issues

### Keyboard Shortcuts
```
↑ ↓       = Terminal history (previous/next command)
Enter     = Execute command
Tab       = Auto-complete (coming soon)
Ctrl+L    = Clear terminal (type "clear")
```

---

## Achievements

**Currently available:**
- 🏆 First Responder — Resolve 1 incident
- 🔥 On Fire — 5-incident win streak
- 👑 Legendary — 20-incident win streak
- 🎓 Solo Senior — 10 Senior-difficulty incidents
- 😈 Nightmare Handler — 5 On-Call Nightmare incidents
- 💯 Perfect Diagnosis — No wrong commands
- 🌟 Expert Engineer — Reach level 10
- 🎯 Renaissance Engineer — 1 incident in each category
- And 10+ more...

---

## How to Extend (Add Your Own Incidents)

### Add a New Incident in 5 Minutes

Open `js/data/incidents.js` and add:

```javascript
{
  id: 'my-incident',
  category: 'Linux',
  categoryIcon: '🐧',
  title: 'CRITICAL: [Your Title]',
  difficulty: ['junior','mid','senior','oncall'],
  slaSeconds: 300,
  brief: 'What is broken and why?',
  
  systemState: {
    cpu: 45, mem: 72, disk: 88, net: 50,
    services: [
      { name: 'docker', status: 'ok' },
      { name: 'ai-service', status: 'err' },
    ]
  },

  hints: [
    'First hint...',
    'Second hint...',
  ],

  steps: [
    { id: 's1', text: 'Identify the issue' },
    { id: 's2', text: 'Fix the issue' },
  ],

  diagnosticCommands: {
    'df -h': { 
      output: 'Filesystem output here', 
      scores: 25, 
      step: 's1' 
    },
  },

  fixCommands: {
    'systemctl restart ai-service': {
      message: 'Service restarted',
      step: 's2',
      resolvesAfterFix: true
    },
  },

  logs: [
    { level: 'err', text: 'Error message' },
  ],

  networkState: { nodes: [], links: [] },
  tools: ['df','systemctl'],
  xpReward: 350,
}
```

See `README.md` for complete incident structure.

---

## Troubleshooting

### Game won't start
```
→ Clear browser cache: Ctrl+Shift+Delete
→ Try incognito/private mode
→ Check browser console for errors: F12
```

### Terminal commands not working
```
→ Some commands are case-sensitive (python3 vs Python3)
→ Use full paths: /var/log/syslog not var/log/syslog
→ Check available commands: type "help"
```

### Scores not saving
```
→ Check if localStorage is enabled
→ Incognito mode doesn't persist — use normal mode
→ Try in a different browser
```

### Incident is too hard
```
→ Use hints (costs 50 XP)
→ Drop to Junior difficulty
→ Read the logs carefully
→ Take your time — SLA is generous in lower difficulties
```

---

## FAQ

**Q: Can I play offline?**
A: Yes! After loading once, open `index.html` locally.

**Q: Is there a backend?**
A: Nope. Pure frontend — all game state in LocalStorage.

**Q: Can I share my score?**
A: Yes. Click "Export Score" for a JSON file.

**Q: How many incidents?**
A: 50+ total. Varies by difficulty and category.

**Q: Can I use this to learn DevOps for real?**
A: Absolutely. Command syntax is 100% accurate. Scenarios are production-grade.

**Q: Can I customize incidents?**
A: Yes! Edit `js/data/incidents.js` — it's plain JavaScript.

**Q: Is this suitable for teams?**
A: Yes. Great for onboarding new engineers or training.

---

## Performance

**Browser requirements:**
- Chrome/Edge 90+, Firefox 88+, Safari 14+
- 512MB RAM minimum
- No GPU required

**File sizes:**
- HTML: 20KB
- CSS: 45KB
- JavaScript: 350KB
- **Total: ~415KB** (all loaded in one session)

---

## Credits

**OPSBREAKER** was built as the world's most comprehensive, production-accurate DevOps training simulator.

Built with ❤️ for engineers who want to learn by doing.

---

## Next Steps

1. **Open `index.html`** in your browser
2. **Watch the boot sequence** (or skip it)
3. **Pick Junior difficulty** to start
4. **Solve your first incident**
5. **Check the Leaderboard** to see your score
6. **Unlock achievements** as you progress

---

## 🎮 Ready to Become a Legend?

```
[ OPSBREAKER v1.0.0 ]
[ INCIDENTS: 50+ ACTIVE ]
[ DIFFICULTY UNLOCKED: ALL ]

Boot complete.
The incidents are waiting, Engineer.
```

**Good luck.** 🚀

---

*Last Updated: July 2024*
*Version: 1.0.0*
