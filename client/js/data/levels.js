/* ════════════════════════════════════════════════
   OPSBREAKER — BEGINNER LESSON LEVELS
   Basic command-recall levels that come BEFORE the
   scenario incidents. Source material: the "100 Useful
   Linux Commands" reference. Each lesson is modelled as
   a light-weight incident (kind:'lesson') so it reuses
   the existing steps + multiple-choice task engine.
   ════════════════════════════════════════════════ */

'use strict';

/**
 * Expand a compact lesson config into a full incident object.
 * Each question becomes one step + one multiple-choice task,
 * so completing all questions enables the "COMPLETE LEVEL" button.
 */
function makeLesson(cfg) {
  const steps = cfg.questions.map((q, i) => ({
    id: 'q' + (i + 1),
    text: `Q${i + 1}. ${q.label || 'Question'}`,
  }));

  const tasks = cfg.questions.map((q, i) => ({
    id: 't' + (i + 1),
    step: 'q' + (i + 1),
    type: 'multiple-choice',
    question: q.q,
    options: q.options.map((t, oi) => ({ text: t, correct: oi === q.correct })),
    explanation: q.explain || '',
  }));

  return {
    id: cfg.id,
    category: cfg.category,
    kind: 'lesson',
    level: cfg.level,
    categoryIcon: cfg.icon || '📘',
    title: cfg.title,
    difficulty: ['junior', 'mid', 'senior', 'oncall'],
    slaSeconds: cfg.sla || 900, // generous — lessons are not a race
    brief: cfg.intro,
    systemState: {
      cpu: 6, mem: 24, disk: 31, net: 12,
      services: [{ name: 'training-sandbox', status: 'ok' }],
    },
    hints: cfg.hints || [],
    steps,
    tasks,
    requiredCommands: [],
    diagnosticCommands: {},
    fixCommands: {},
    logs: [
      { level: 'info', text: 'Training sandbox ready — no live incident.' },
      { level: 'info', text: 'Answer the questions in the 🎯 Task tab, then Complete Level.' },
    ],
    networkState: (typeof getDefaultNetworkState === 'function') ? getDefaultNetworkState() : undefined,
    tools: cfg.tools || [],
    xpReward: cfg.xp || 100,
    tags: ['lesson', 'basics', cfg.category],
  };
}

/* ────────────────────────────────────────────────
   LESSON CONTENT
   correct = index of the correct option (0-based)
   ──────────────────────────────────────────────── */

const LESSON_DEFS = [

  // ══════════════ LINUX BASICS — 4-level path ══════════════
  {
    id: 'linux-l1-navigation', category: 'linux-basics', level: 1, icon: '🐧',
    title: 'Level 1 — Getting Around the Filesystem',
    intro: 'Before any incident, you must move around a Linux box confidently. This level covers the everyday navigation commands: pwd, ls, cd, mkdir and rmdir. Answer each question in the Task tab.',
    tools: ['pwd', 'ls', 'cd', 'mkdir', 'rmdir'],
    hints: ['pwd = "print working directory"', 'ls lists, cd changes directory'],
    questions: [
      { label: 'Show current directory', q: 'Which command prints the directory you are currently in?', options: ['pwd', 'cd', 'ls', 'where'], correct: 0, explain: 'pwd = print working directory.' },
      { label: 'List files', q: 'You want to list the files in the current folder. Which command do you use?', options: ['list', 'ls', 'dir -a', 'show'], correct: 1, explain: 'ls lists directory contents. `ls -l` gives the long/detailed view.' },
      { label: 'Change directory', q: 'How do you move into the /var/log directory?', options: ['go /var/log', 'move /var/log', 'cd /var/log', 'open /var/log'], correct: 2, explain: 'cd (change directory) navigates the filesystem.' },
      { label: 'Make a directory', q: 'Which command creates a new empty directory called "backups"?', options: ['touch backups', 'mkdir backups', 'newdir backups', 'md backups'], correct: 1, explain: 'mkdir makes a directory. `mkdir -p a/b/c` creates nested paths.' },
      { label: 'Go up one level', q: 'What does `cd ..` do?', options: ['Goes to your home directory', 'Moves up to the parent directory', 'Lists hidden files', 'Deletes the current directory'], correct: 1, explain: '`..` is the parent directory; `cd ..` moves up one level. `cd ~` goes home.' },
    ],
  },
  {
    id: 'linux-l2-files', category: 'linux-basics', level: 2, icon: '🐧',
    title: 'Level 2 — Working with Files & Text',
    intro: 'Now you will create, copy, move, delete and read files, and peek inside text with cat, head, tail and grep. These are the commands you reach for in almost every incident.',
    tools: ['cp', 'mv', 'rm', 'touch', 'cat', 'head', 'tail', 'grep'],
    hints: ['cat prints a whole file', 'grep searches for a pattern'],
    questions: [
      { label: 'Read a file', q: 'Which command displays the full contents of a file to the screen?', options: ['cat', 'run', 'open', 'read'], correct: 0, explain: 'cat prints file contents. For large files use less, head or tail.' },
      { label: 'Create empty file', q: 'How do you create an empty file called notes.txt (or update its timestamp)?', options: ['make notes.txt', 'touch notes.txt', 'new notes.txt', 'echo notes.txt'], correct: 1, explain: 'touch creates an empty file or updates the modified time.' },
      { label: 'Copy a file', q: 'Which command copies report.txt into the /tmp directory?', options: ['mv report.txt /tmp', 'cp report.txt /tmp', 'copy report.txt /tmp', 'cpy report.txt /tmp'], correct: 1, explain: 'cp copies (original stays). mv would move/rename it instead.' },
      { label: 'Search inside a file', q: 'You need to find every line containing "error" in app.log. Which command?', options: ['find error app.log', 'grep "error" app.log', 'search app.log error', 'cat app.log error'], correct: 1, explain: 'grep searches text for a pattern. `grep -i` ignores case.' },
      { label: 'Last lines of a file', q: 'Which command shows the LAST 10 lines of a log file?', options: ['head file.log', 'tail file.log', 'end file.log', 'last file.log'], correct: 1, explain: 'tail shows the end of a file. `tail -f` follows it live. head shows the start.' },
      { label: 'Delete a file', q: 'Which command removes (deletes) the file oldfile.txt?', options: ['rm oldfile.txt', 'del oldfile.txt', 'remove oldfile.txt', 'rmdir oldfile.txt'], correct: 0, explain: 'rm removes files. Be careful — there is no recycle bin. rmdir only removes empty directories.' },
    ],
  },
  {
    id: 'linux-l3-permissions', category: 'linux-basics', level: 3, icon: '🐧',
    title: 'Level 3 — Permissions & Users',
    intro: 'Permission problems cause a huge share of real incidents. This level covers chmod, chown, whoami, id and sudo — who you are and what you are allowed to touch.',
    tools: ['chmod', 'chown', 'whoami', 'id', 'sudo'],
    hints: ['chmod changes permissions, chown changes ownership', 'sudo runs a command as the superuser'],
    questions: [
      { label: 'Who am I', q: 'Which command tells you which user you are currently logged in as?', options: ['id -u only', 'whoami', 'me', 'user'], correct: 1, explain: 'whoami prints the current username. `id` gives user + group details.' },
      { label: 'Run as root', q: 'A command fails with "Permission denied". You have admin rights. What do you prefix it with to run as the superuser?', options: ['root', 'admin', 'sudo', 'su-do'], correct: 2, explain: 'sudo runs a single command with elevated (root) privileges.' },
      { label: 'Change permissions', q: 'Which command makes script.sh executable?', options: ['chown +x script.sh', 'chmod +x script.sh', 'exec script.sh', 'perm +x script.sh'], correct: 1, explain: 'chmod changes file permission bits. `+x` adds the execute bit.' },
      { label: 'Change owner', q: 'Which command changes the owner of file.txt to the user "deploy"?', options: ['chmod deploy file.txt', 'chown deploy file.txt', 'owner deploy file.txt', 'setuser deploy file.txt'], correct: 1, explain: 'chown changes file ownership (user and/or group).' },
      { label: 'Read chmod 755', q: 'What does `chmod 755` mean for the owner?', options: ['Read + write only', 'Read, write and execute', 'No access', 'Execute only'], correct: 1, explain: '7 = read(4)+write(2)+execute(1) for the owner. 5 = read+execute for group and others.' },
    ],
  },
  {
    id: 'linux-l4-process-system', category: 'linux-basics', level: 4, icon: '🐧',
    title: 'Level 4 — Processes, Disk & Services',
    intro: 'The final basics level: inspecting running processes (ps, top, kill), checking disk and memory (df, du, free), and controlling services (systemctl, journalctl). After this you are ready for the real incidents.',
    tools: ['ps', 'top', 'kill', 'df', 'du', 'free', 'systemctl', 'journalctl'],
    hints: ['df -h shows disk space, free -h shows memory', 'systemctl controls services'],
    questions: [
      { label: 'List processes', q: 'Which command lists all running processes with details?', options: ['ps aux', 'proc', 'list processes', 'jobs -a'], correct: 0, explain: 'ps aux lists every process. top gives a live, refreshing view.' },
      { label: 'Free disk space', q: 'A server is out of space. Which command shows disk usage per mounted filesystem in human-readable form?', options: ['du -h', 'df -h', 'free -h', 'lsblk -s'], correct: 1, explain: 'df -h shows free/used space per filesystem. du shows the size of directories.' },
      { label: 'Check memory', q: 'Which command shows how much RAM is used and free?', options: ['df -h', 'mem', 'free -h', 'top -m'], correct: 2, explain: 'free -h reports memory and swap usage in human-readable units.' },
      { label: 'Stop a process', q: 'You found a runaway process with PID 4821. Which command asks it to terminate?', options: ['stop 4821', 'kill 4821', 'end 4821', 'rm 4821'], correct: 1, explain: 'kill sends a signal (SIGTERM by default) to a PID. `kill -9` forces it.' },
      { label: 'Restart a service', q: 'Which command restarts the nginx service on a systemd machine?', options: ['service restart nginx', 'systemctl restart nginx', 'restart nginx', 'nginx --restart'], correct: 1, explain: 'systemctl manages systemd services: start / stop / restart / status.' },
      { label: 'Read service logs', q: 'Which command shows the logs for the ssh service?', options: ['journalctl -u ssh', 'logs ssh', 'cat /ssh/log', 'systemctl logs ssh'], correct: 0, explain: 'journalctl queries the systemd journal. `-u` filters by unit/service.' },
    ],
  },

  // ══════════════ NETWORKING ══════════════
  {
    id: 'net-l1-basics', category: 'networking', level: 1, icon: '🌐',
    title: 'Level 1 — Networking Fundamentals',
    intro: 'The core commands for checking connectivity and DNS: ping, ip/ifconfig, dig/nslookup, traceroute and curl. These come before the networking incidents.',
    tools: ['ping', 'ip', 'dig', 'traceroute', 'curl', 'ss'],
    questions: [
      { label: 'Test connectivity', q: 'Which command checks whether a host is reachable over the network?', options: ['reach google.com', 'ping google.com', 'connect google.com', 'net google.com'], correct: 1, explain: 'ping sends ICMP echo requests to test reachability and latency.' },
      { label: 'Resolve DNS', q: 'Which command queries DNS to find the IP address for a domain?', options: ['dig example.com', 'ping -d example.com', 'route example.com', 'ip dns example.com'], correct: 0, explain: 'dig (or nslookup) performs DNS lookups.' },
      { label: 'Show IP address', q: 'On a modern Linux box, which command shows your network interfaces and IP addresses?', options: ['ipconfig', 'ip addr', 'showip', 'net show'], correct: 1, explain: '`ip addr` (or the older ifconfig) shows interface configuration.' },
      { label: 'Trace the path', q: 'Which command shows every hop a packet takes to reach a destination?', options: ['traceroute google.com', 'path google.com', 'hops google.com', 'ping -t google.com'], correct: 0, explain: 'traceroute maps the route (hops) to a host.' },
      { label: 'Test a web endpoint', q: 'Which command fetches an HTTP URL from the terminal to test an API?', options: ['get https://api', 'curl https://api', 'fetch https://api', 'wget -q https://api only'], correct: 1, explain: 'curl transfers data over HTTP/HTTPS — great for testing endpoints.' },
    ],
  },

  // ══════════════ GIT ══════════════
  {
    id: 'git-l1-basics', category: 'git', level: 1, icon: '🔀',
    title: 'Level 1 — Git Fundamentals',
    intro: 'The everyday Git workflow: status, add, commit, push/pull and branching. Master these before the merge-conflict and recovery incidents.',
    tools: ['git'],
    questions: [
      { label: 'Check status', q: 'Which command shows which files have changed and are staged?', options: ['git status', 'git show', 'git list', 'git diff --all'], correct: 0, explain: 'git status summarises staged, unstaged and untracked changes.' },
      { label: 'Stage changes', q: 'Which command stages file.txt for the next commit?', options: ['git stage file.txt', 'git add file.txt', 'git commit file.txt', 'git push file.txt'], correct: 1, explain: 'git add moves changes into the staging area.' },
      { label: 'Save a commit', q: 'Which command records staged changes with a message?', options: ['git save -m "msg"', 'git commit -m "msg"', 'git record "msg"', 'git add -m "msg"'], correct: 1, explain: 'git commit -m "message" creates a commit from staged changes.' },
      { label: 'Upload commits', q: 'Which command uploads your local commits to the remote repository?', options: ['git upload', 'git send', 'git push', 'git sync --up'], correct: 2, explain: 'git push sends commits to the remote. git pull fetches + merges remote changes.' },
      { label: 'New branch', q: 'Which command creates and switches to a new branch called feature?', options: ['git checkout -b feature', 'git branch --go feature', 'git new feature', 'git switch --create-old feature'], correct: 0, explain: '`git checkout -b feature` (or `git switch -c feature`) creates and switches to it.' },
    ],
  },

  // ══════════════ DOCKER ══════════════
  {
    id: 'docker-l1-basics', category: 'docker', level: 1, icon: '🐳',
    title: 'Level 1 — Docker Fundamentals',
    intro: 'Containers 101: listing, running, inspecting and debugging containers with docker ps, run, logs and exec. Comes before the crash-loop and build incidents.',
    tools: ['docker'],
    questions: [
      { label: 'List containers', q: 'Which command lists the currently running containers?', options: ['docker ls', 'docker ps', 'docker list', 'docker show'], correct: 1, explain: 'docker ps lists running containers. `docker ps -a` includes stopped ones.' },
      { label: 'View logs', q: 'A container is misbehaving. Which command shows its logs?', options: ['docker logs <container>', 'docker cat <container>', 'docker output <container>', 'docker tail <container>'], correct: 0, explain: 'docker logs prints a container’s stdout/stderr.' },
      { label: 'Run a container', q: 'Which command starts a new container from the nginx image?', options: ['docker start nginx', 'docker run nginx', 'docker exec nginx', 'docker build nginx'], correct: 1, explain: 'docker run creates and starts a container from an image.' },
      { label: 'Shell into a container', q: 'How do you open an interactive shell inside a running container named web?', options: ['docker ssh web', 'docker exec -it web bash', 'docker shell web', 'docker run -it web'], correct: 1, explain: '`docker exec -it web bash` runs an interactive shell in an existing container.' },
      { label: 'List images', q: 'Which command lists the images stored locally?', options: ['docker images', 'docker ps -i', 'docker registry', 'docker show images'], correct: 0, explain: 'docker images (or `docker image ls`) lists local images.' },
    ],
  },

  // ══════════════ DATABASES ══════════════
  {
    id: 'db-l1-basics', category: 'databases', level: 1, icon: '🗄️',
    title: 'Level 1 — Database Fundamentals',
    intro: 'Core SQL and operational basics: querying data, connecting to a server, and taking backups. Comes before the replication and recovery incidents.',
    tools: ['mysql', 'psql', 'mysqldump'],
    questions: [
      { label: 'Read data', q: 'Which SQL statement retrieves rows from a table?', options: ['GET', 'SELECT', 'READ', 'FETCH'], correct: 1, explain: 'SELECT reads/queries data. INSERT/UPDATE/DELETE modify it.' },
      { label: 'Filter rows', q: 'Which SQL clause filters which rows are returned?', options: ['FILTER', 'WHERE', 'HAVING only', 'LIMIT'], correct: 1, explain: 'WHERE filters rows by condition, e.g. `WHERE status = \'active\'`.' },
      { label: 'Backup MySQL', q: 'Which tool creates a logical backup (dump) of a MySQL database?', options: ['mysqlbackup only', 'mysqldump', 'mysql --save', 'dbdump'], correct: 1, explain: 'mysqldump exports a database to a .sql file you can restore later.' },
      { label: 'Connect to Postgres', q: 'Which command-line client connects to a PostgreSQL database?', options: ['pgcli-only', 'psql', 'postgres connect', 'pg'], correct: 1, explain: 'psql is the standard PostgreSQL interactive terminal.' },
    ],
  },

  // ══════════════ KUBERNETES ══════════════
  {
    id: 'k8s-l1-basics', category: 'kubernetes', level: 1, icon: '☸️',
    title: 'Level 1 — Kubernetes Fundamentals',
    intro: 'The kubectl commands you will use constantly: listing pods, describing them, reading logs and applying manifests. Comes before the CrashLoopBackOff and scheduling incidents.',
    tools: ['kubectl'],
    questions: [
      { label: 'List pods', q: 'Which command lists the pods in the current namespace?', options: ['kubectl list pods', 'kubectl get pods', 'kubectl pods', 'kubectl show pods'], correct: 1, explain: 'kubectl get pods lists pods. Add `-A` for all namespaces.' },
      { label: 'Inspect a pod', q: 'A pod is stuck Pending. Which command shows detailed events explaining why?', options: ['kubectl describe pod <name>', 'kubectl info <name>', 'kubectl inspect <name>', 'kubectl why <name>'], correct: 0, explain: 'kubectl describe shows events (scheduling failures, image pull errors, etc.).' },
      { label: 'Read pod logs', q: 'Which command shows the logs of a pod named api?', options: ['kubectl logs api', 'kubectl cat api', 'kubectl output api', 'kubectl get logs api'], correct: 0, explain: 'kubectl logs <pod> prints container logs.' },
      { label: 'Apply a manifest', q: 'Which command creates/updates resources from a YAML file?', options: ['kubectl run deploy.yaml', 'kubectl apply -f deploy.yaml', 'kubectl create deploy.yaml', 'kubectl load deploy.yaml'], correct: 1, explain: '`kubectl apply -f file.yaml` declaratively creates or updates resources.' },
    ],
  },

  // ══════════════ CI/CD ══════════════
  {
    id: 'cicd-l1-basics', category: 'cicd', level: 1, icon: '⚙️',
    title: 'Level 1 — CI/CD Fundamentals',
    intro: 'The concepts behind automated pipelines: what CI and CD mean, where config lives, and what a runner does. Comes before the pipeline-failure incidents.',
    tools: [],
    questions: [
      { label: 'What is CI', q: 'What does CI (Continuous Integration) primarily do?', options: ['Deploys to production automatically', 'Automatically builds and tests every code change', 'Monitors servers', 'Backs up databases'], correct: 1, explain: 'CI builds and tests changes automatically so problems are caught early.' },
      { label: 'CD meaning', q: 'What does CD (Continuous Delivery/Deployment) add on top of CI?', options: ['It writes the code for you', 'It automates releasing/deploying the tested build', 'It reviews pull requests', 'It compiles faster'], correct: 1, explain: 'CD automates delivering/deploying the build that CI produced.' },
      { label: 'Where config lives', q: 'In GitHub Actions, where are pipeline workflows defined?', options: ['In a database', 'In YAML files under .github/workflows/', 'In the README', 'In the Dockerfile'], correct: 1, explain: 'GitHub Actions workflows are YAML files in .github/workflows/.' },
      { label: 'What is a runner', q: 'What is a CI "runner" (or agent)?', options: ['A type of container image', 'The machine that executes the pipeline jobs', 'A monitoring dashboard', 'A git branch'], correct: 1, explain: 'A runner is the machine/agent that actually executes the pipeline steps.' },
    ],
  },

  // ══════════════ ANSIBLE ══════════════
  {
    id: 'ansible-l1-basics', category: 'ansible', level: 1, icon: '📜',
    title: 'Level 1 — Ansible Fundamentals',
    intro: 'Automation basics: playbooks, inventory, modules and the idea of idempotency. Comes before the playbook-debugging incidents.',
    tools: ['ansible', 'ansible-playbook'],
    questions: [
      { label: 'What is a playbook', q: 'What is an Ansible playbook written in?', options: ['Python', 'YAML', 'Bash', 'JSON only'], correct: 1, explain: 'Playbooks are YAML files describing tasks to run on hosts.' },
      { label: 'What is inventory', q: 'What does an Ansible inventory file contain?', options: ['The tasks to run', 'The list of hosts/groups to manage', 'The Ansible version', 'The output logs'], correct: 1, explain: 'Inventory lists the managed hosts and groups.' },
      { label: 'Run a playbook', q: 'Which command runs a playbook called site.yml?', options: ['ansible run site.yml', 'ansible-playbook site.yml', 'ansible exec site.yml', 'ansible-run site.yml'], correct: 1, explain: 'ansible-playbook executes a playbook.' },
      { label: 'Idempotency', q: 'Ansible tasks are "idempotent". What does that mean?', options: ['They run only once ever', 'Running them repeatedly produces the same end state', 'They cannot fail', 'They need root'], correct: 1, explain: 'Idempotent = re-running makes no further changes if the state already matches.' },
    ],
  },

  // ══════════════ SECURITY ══════════════
  {
    id: 'security-l1-basics', category: 'security', level: 1, icon: '🛡️',
    title: 'Level 1 — Security Fundamentals',
    intro: 'Hardening basics: SSH keys, safe file permissions, firewalls and TLS. Comes before the hardening incidents.',
    tools: ['ssh', 'ufw', 'chmod', 'openssl'],
    questions: [
      { label: 'SSH auth', q: 'What is the more secure way to authenticate over SSH instead of passwords?', options: ['Longer passwords', 'SSH key pairs (public/private keys)', 'Telnet', 'Sharing one password'], correct: 1, explain: 'Key-based auth uses a private/public key pair — stronger than passwords.' },
      { label: 'Private key perms', q: 'What permission should a private SSH key file have?', options: ['777 (everyone)', '600 (owner read/write only)', '755', '444 for all'], correct: 1, explain: 'A private key must be 600 — readable only by its owner, or SSH refuses it.' },
      { label: 'Firewall', q: 'Which simple tool enables/manages a firewall on Ubuntu?', options: ['ufw', 'chmod', 'grep', 'systemd-fw'], correct: 0, explain: 'ufw (Uncomplicated Firewall) is a front-end to manage firewall rules.' },
      { label: 'What is TLS for', q: 'What does TLS/SSL provide for web traffic (HTTPS)?', options: ['Faster downloads', 'Encryption and identity verification', 'Free hosting', 'DNS resolution'], correct: 1, explain: 'TLS encrypts traffic and verifies the server’s identity via certificates.' },
    ],
  },

  // ══════════════ MONITORING ══════════════
  {
    id: 'monitoring-l1-basics', category: 'monitoring', level: 1, icon: '📊',
    title: 'Level 1 — Monitoring Fundamentals',
    intro: 'Observability basics: metrics, Prometheus scraping, Grafana dashboards and alerting. Comes before the alerting incidents.',
    tools: [],
    questions: [
      { label: 'What Prometheus does', q: 'What does Prometheus primarily do?', options: ['Stores logs', 'Collects and stores time-series metrics', 'Sends emails', 'Builds containers'], correct: 1, explain: 'Prometheus scrapes and stores numeric time-series metrics.' },
      { label: 'What Grafana does', q: 'What is Grafana used for?', options: ['Visualising metrics on dashboards', 'Compiling code', 'Running databases', 'Managing DNS'], correct: 0, explain: 'Grafana builds dashboards/graphs from data sources like Prometheus.' },
      { label: 'Scraping', q: 'In Prometheus, "scraping" means:', options: ['Deleting old data', 'Pulling metrics from targets at intervals', 'Compressing logs', 'Restarting a service'], correct: 1, explain: 'Prometheus scrapes (pulls) metrics from HTTP endpoints on a schedule.' },
      { label: 'Alerting', q: 'What triggers an alert in a monitoring system?', options: ['A metric crossing a defined threshold/rule', 'A user logging in', 'A new deploy always', 'A dashboard being opened'], correct: 0, explain: 'Alert rules fire when a metric breaches a threshold for some duration.' },
    ],
  },

  // ══════════════ TERRAFORM ══════════════
  {
    id: 'terraform-l1-basics', category: 'terraform', level: 1, icon: '🏗️',
    title: 'Level 1 — Terraform Fundamentals',
    intro: 'Infrastructure-as-Code basics: the init/plan/apply workflow, state, and providers. Comes before the state-management incidents.',
    tools: ['terraform'],
    questions: [
      { label: 'Preview changes', q: 'Which Terraform command shows what changes WILL be made without applying them?', options: ['terraform show', 'terraform plan', 'terraform preview', 'terraform diff'], correct: 1, explain: 'terraform plan previews the changes. terraform apply executes them.' },
      { label: 'Init', q: 'What does `terraform init` do?', options: ['Deletes all resources', 'Initialises the working dir and downloads providers', 'Applies the plan', 'Logs into the cloud'], correct: 1, explain: 'init prepares the directory and downloads required providers/modules.' },
      { label: 'What is state', q: 'What is the Terraform "state" file?', options: ['The source code', 'A record mapping config to real deployed resources', 'A log file', 'The provider binary'], correct: 1, explain: 'State tracks which real resources correspond to your configuration.' },
      { label: 'Apply', q: 'Which command actually creates/changes the infrastructure?', options: ['terraform build', 'terraform apply', 'terraform run', 'terraform deploy'], correct: 1, explain: 'terraform apply provisions the planned changes.' },
    ],
  },

  // ══════════════ CLOUD ══════════════
  {
    id: 'cloud-l1-basics', category: 'cloud', level: 1, icon: '☁️',
    title: 'Level 1 — Cloud Fundamentals',
    intro: 'Generic cloud concepts: compute instances, security groups, IAM and load balancers. Comes before the cloud incidents.',
    tools: [],
    questions: [
      { label: 'Compute instance', q: 'What is a virtual server you rent in the cloud generally called (e.g. AWS EC2)?', options: ['A bucket', 'An instance', 'A route', 'A policy'], correct: 1, explain: 'A compute instance (EC2 instance / VM) is a virtual server.' },
      { label: 'Security group', q: 'What does a cloud "security group" act as?', options: ['A billing account', 'A virtual firewall controlling inbound/outbound traffic', 'A DNS zone', 'A backup schedule'], correct: 1, explain: 'A security group is a virtual firewall for your instances.' },
      { label: 'What is IAM', q: 'What does IAM (Identity and Access Management) control?', options: ['Who can do what on which resources', 'Server CPU usage', 'Network latency', 'Disk formatting'], correct: 0, explain: 'IAM manages identities and their permissions (least privilege).' },
      { label: 'Load balancer', q: 'What does a load balancer do?', options: ['Encrypts disks', 'Distributes incoming traffic across multiple servers', 'Stores backups', 'Resolves DNS only'], correct: 1, explain: 'A load balancer spreads traffic across healthy backends for scale and resilience.' },
    ],
  },

  // ══════════════ DNS / LOAD BALANCING ══════════════
  {
    id: 'dnslb-l1-basics', category: 'dns-lb', level: 1, icon: '⚖️',
    title: 'Level 1 — DNS & Load Balancing Fundamentals',
    intro: 'How names become addresses and how traffic is spread: record types, resolution and basic load-balancing. Comes before the DNS/LB incidents.',
    tools: ['dig', 'nslookup'],
    questions: [
      { label: 'A record', q: 'What does a DNS "A record" map?', options: ['A domain name to an IPv4 address', 'An email to a mailbox', 'A port to a service', 'A user to a group'], correct: 0, explain: 'An A record maps a hostname to an IPv4 address (AAAA is IPv6).' },
      { label: 'CNAME', q: 'What is a CNAME record used for?', options: ['Blocking traffic', 'Aliasing one name to another name', 'Storing a password', 'Load testing'], correct: 1, explain: 'A CNAME aliases one domain name to another (canonical) name.' },
      { label: 'Round robin', q: 'What is DNS "round-robin"?', options: ['Rotating through multiple IPs for one name to spread load', 'A caching bug', 'A firewall rule', 'A backup method'], correct: 0, explain: 'Round-robin returns different IPs in turn, giving basic load distribution.' },
      { label: 'HAProxy role', q: 'What is HAProxy commonly used as?', options: ['A database', 'A load balancer / reverse proxy', 'A text editor', 'A DNS server only'], correct: 1, explain: 'HAProxy is a high-performance load balancer and reverse proxy.' },
    ],
  },
];

// Build the lesson incidents and merge them into the main INCIDENTS list
const LESSON_INCIDENTS = LESSON_DEFS.map(makeLesson);
if (typeof INCIDENTS !== 'undefined' && Array.isArray(INCIDENTS)) {
  LESSON_INCIDENTS.forEach(l => INCIDENTS.push(l));
}

/**
 * Ordered levels for a category: lessons first (by their level
 * number), then the scenario incidents in their original order.
 * Returns objects with a display `levelNum` and `stepCount`.
 */
function getLevelsForCategory(categoryId) {
  const all = INCIDENTS.filter(i => i.category === categoryId);
  const lessons = all.filter(i => i.kind === 'lesson').sort((a, b) => (a.level || 0) - (b.level || 0));
  const scenarios = all.filter(i => i.kind !== 'lesson');
  const ordered = [...lessons, ...scenarios];
  return ordered.map((inc, idx) => ({
    incident: inc,
    levelNum: idx + 1,
    stepCount: (inc.steps || []).length,
    isLesson: inc.kind === 'lesson',
  }));
}
