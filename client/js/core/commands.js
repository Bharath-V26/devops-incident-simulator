/* ════════════════════════════════════════════════
   OPSBREAKER — COMMAND LIBRARY
   Defines all available commands and their output
   ════════════════════════════════════════════════ */

'use strict';

const COMMAND_DEFS = {
  // System info
  'uname': { output: 'Linux ops-server-01 5.15.0-112-generic #122-Ubuntu SMP Thu Jul 10 09:00:00 UTC 2024 x86_64 GNU/Linux' },
  'whoami': { output: 'ops' },
  'hostname': { output: 'ops-server-01' },
  'date': { handler: () => ({ output: new Date().toISOString(), correct: true }) },

  // Filesystem
  'ls': { type: 'filesystem' },
  'cd': { type: 'filesystem' },
  'pwd': { type: 'filesystem' },
  'cat': { type: 'filesystem' },
  'du': { type: 'filesystem' },
  'find': { type: 'filesystem' },

  // Process management
  'ps': {
    handler: (args, cwd, full) => {
      if (full.includes('aux')) {
        return { output: getPsAuxOutput(), correct: true };
      }
      return { output: 'Use: ps aux', correct: true };
    }
  },
  'top': { handler: () => ({ output: getTopOutput(), correct: true }) },
  'htop': { handler: () => ({ output: '[htop interactive mode]\nType "q" to quit\n\n(showing top output)\n\n' + getTopOutput(), correct: true }) },
  'kill': {
    handler: (args) => {
      const pid = args[0];
      if (!pid) return { output: 'kill: missing PID', correct: false };
      return { output: `Process ${pid} terminated`, correct: true };
    }
  },
  'killall': {
    handler: (args) => {
      if (!args[0]) return { output: 'killall: missing process name', correct: false };
      return { output: `All instances of ${args[0]} killed`, correct: true };
    }
  },
  'pgrep': {
    handler: (args, cwd, full) => {
      if (full.includes('ai')) {
        return { output: '18821\n18822\n18823', correct: true };
      }
      return { output: '(matches)', correct: true };
    }
  },

  // System monitoring
  'free': {
    handler: (args, cwd, full) => {
      if (full.includes('-h')) {
        return { output: getFreeOutput(), correct: true };
      }
      if (full.includes('-m')) {
        return { output: 'Mem:       32768      30720        512', correct: true };
      }
      return { output: getFreeOutput(), correct: true };
    }
  },
  'df': {
    handler: (args, cwd, full) => {
      if (full.includes('-h')) {
        return { output: getDfOutput(), correct: true };
      }
      return { output: getDfOutput(), correct: true };
    }
  },
  'dmesg': {
    handler: (args, cwd, full) => {
      if (full.includes('oom')) return { output: getOomLogs(), correct: true };
      if (full.includes('grep')) return { output: getOomLogs(), correct: true };
      return { output: 'Kernel log output...', correct: true };
    }
  },

  // Networking
  'ping': {
    handler: (args, cwd, full) => {
      const host = args[0];
      if (!host) return { output: 'ping: missing host', correct: false };
      if (host === '8.8.8.8' || host === 'google.com') {
        return { output: `PING ${host}: 56 bytes\n64 bytes from ${host}: icmp_seq=1 ttl=55 time=12.3 ms`, correct: true };
      }
      return { output: `PING ${host}: Request timeout`, correct: true };
    }
  },
  'ping -c': {
    handler: (args, cwd, full) => {
      const match = full.match(/ping -c (\d+) (.+)/);
      if (!match) return { output: 'ping: syntax error', correct: false };
      const count = match[1], host = match[2];
      return { output: `PING ${host} (${host})\nSent ${count} probes, got ${count} replies`, correct: true };
    }
  },
  'traceroute': {
    handler: (args) => {
      const host = args[0] || 'unknown';
      return { output: `traceroute to ${host}\n1  192.168.1.1 (gateway) 1.2ms\n2  * * *\n3  ${host} 12.5ms`, correct: true };
    }
  },
  'nslookup': {
    handler: (args) => {
      const host = args[0];
      if (!host) return { output: 'nslookup: missing host', correct: false };
      return { output: `;; connection timed out; no servers could be reached`, correct: true };
    }
  },
  'dig': {
    handler: (args) => {
      const host = args[0];
      if (!host) return { output: 'dig: no host specified', correct: false };
      return { output: `;; connection timed out\n; <<>> DiG 9.16 <<>> ${host}`, correct: true };
    }
  },
  'ip': {
    handler: (args, cwd, full) => {
      if (full.includes('addr')) return { output: getIpAddrOutput(), correct: true };
      if (full.includes('route')) return { output: getIpRouteOutput(), correct: true };
      if (full.includes('neigh')) return { output: getArpOutput(), correct: true };
      return { output: 'Usage: ip [addr|route|neigh|...]', correct: true };
    }
  },
  'ifconfig': {
    handler: () => {
      return { output: 'eth0: flags=UP,BROADCAST,RUNNING...\ninet 10.10.0.100 netmask 255.255.255.0', correct: true };
    }
  },
  'arp': {
    handler: (args, cwd, full) => {
      if (full.includes('-a')) return { output: getArpOutput(), correct: true };
      return { output: '(ARP table)', correct: true };
    }
  },
  'curl': {
    handler: (args) => {
      const url = args[0] || 'http://example.com';
      if (url.includes('google.com')) return { output: 'curl: Could not resolve host', correct: true };
      if (url.includes('8.8.8.8')) return { output: 'HTTP/1.1 200 OK\n\n(response)', correct: true };
      return { output: '(HTTP response would appear here)', correct: true };
    }
  },
  'wget': {
    handler: (args) => {
      const url = args[0];
      if (!url) return { output: 'wget: missing URL', correct: false };
      return { output: `Downloading from ${url}...`, correct: true };
    }
  },
  'netstat': {
    handler: (args, cwd, full) => {
      if (full.includes('-tulpn')) {
        return { output: 'tcp  0  0 0.0.0.0:22  0.0.0.0:*  LISTEN  1234/sshd\ntcp  0  0 0.0.0.0:80  0.0.0.0:*  LISTEN  1005/nginx', correct: true };
      }
      return { output: '(network connections)', correct: true };
    }
  },
  'ss': {
    handler: (args, cwd, full) => {
      if (full.includes('tulpn')) {
        return { output: 'LISTEN  tcp  *:22  *:*  users:(("sshd",pid=1234))\nLISTEN  tcp  *:80  *:*  users:(("nginx",pid=1005))', correct: true };
      }
      return { output: '(socket stats)', correct: true };
    }
  },

  // Systemd
  'systemctl': {
    handler: (args, cwd, full) => {
      if (full.includes('status')) {
        const svc = args[args.indexOf('status') + 1] || 'unknown';
        return { output: getServiceStatus(svc, 'active', ''), correct: true };
      }
      if (full.includes('start') || full.includes('restart') || full.includes('stop')) {
        const action = args[0];
        const service = args[1] || 'service';
        return { output: `${action}ing ${service}...`, correct: true };
      }
      if (full.includes('is-active')) {
        return { output: 'active', correct: true };
      }
      return { output: 'Usage: systemctl [status|start|stop|restart|...]', correct: true };
    }
  },
  'journalctl': {
    handler: (args, cwd, full) => {
      if (full.includes('-u')) {
        return { output: getJournalOutput('service'), correct: true };
      }
      if (full.includes('-k')) {
        return { output: getKernelLogs(), correct: true };
      }
      if (full.includes('--since')) {
        return { output: '(recent logs)', correct: true };
      }
      return { output: '(system journal)', correct: true };
    }
  },

  // Docker
  'docker': {
    handler: (args, cwd, full) => {
      if (full.includes('ps')) {
        if (full.includes('-a')) return { output: getDockerPsAllOutput(), correct: true };
        return { output: getDockerPsOutput(true), correct: true };
      }
      if (full.includes('logs')) {
        const container = args[args.indexOf('logs') + 1] || 'container';
        if (full.includes('--previous')) return { output: getK8sPrevLogs(), correct: true };
        return { output: getDockerCrashLogs(), correct: true };
      }
      if (full.includes('inspect')) {
        return { output: getDockerInspect(), correct: true };
      }
      if (full.includes('images')) {
        return { output: 'REPOSITORY  TAG  IMAGE ID  SIZE\nai-inference  latest  a1b2c3  2.1GB', correct: true };
      }
      if (full.includes('system df')) {
        return { output: getDockerDfOutput(), correct: true };
      }
      if (full.includes('stats')) {
        return { output: '(docker stats output)', correct: true };
      }
      if (full.includes('stop') || full.includes('start') || full.includes('rm')) {
        return { output: `Docker command executed`, correct: true };
      }
      return { output: 'Usage: docker [ps|logs|inspect|...]', correct: true };
    }
  },

  // Kubernetes
  'kubectl': {
    handler: (args, cwd, full) => {
      if (full.includes('get pods')) {
        if (full.includes('-n ai-edge')) return { output: getK8sPodsOutput(true), correct: true };
        if (full.includes('-A')) return { output: getK8sPodsAll(), correct: true };
        return { output: getK8sPodsOutput(false), correct: true };
      }
      if (full.includes('describe')) {
        return { output: getK8sDescribe(), correct: true };
      }
      if (full.includes('logs')) {
        if (full.includes('--previous')) return { output: getK8sPrevLogs(), correct: true };
        return { output: getK8sCrashLogs(), correct: true };
      }
      if (full.includes('get all')) {
        return { output: getK8sAllOutput(), correct: true };
      }
      if (full.includes('get events')) {
        return { output: getK8sEvents(), correct: true };
      }
      if (full.includes('get nodes')) {
        return { output: getK8sNodes(), correct: true };
      }
      if (full.includes('get configmap')) {
        return { output: 'No ConfigMaps found', correct: true };
      }
      if (full.includes('rollout restart')) {
        return { output: 'deployment.apps/inference-deployment restarted', correct: true };
      }
      if (full.includes('apply')) {
        return { output: 'deployment.apps/inference-deployment created', correct: true };
      }
      return { output: 'Usage: kubectl [get|describe|logs|apply|...]', correct: true };
    }
  },
  'k': {
    handler: (args, cwd, full) => {
      // kubectl alias — delegate to kubectl handler
      const modified = full.replace(/^k\s/, 'kubectl ');
      const kubectlDef = COMMAND_DEFS['kubectl'];
      if (kubectlDef && kubectlDef.handler) {
        const newArgs = modified.split(/\s+/).slice(1);
        return kubectlDef.handler(newArgs, cwd, modified);
      }
      return { output: 'kubectl not available', correct: false };
    }
  },

  // File operations
  'grep': {
    handler: (args, cwd, full) => {
      if (args.length < 2) return { output: 'grep: missing pattern or file', correct: false };
      return { output: '(matching lines)', correct: true };
    }
  },
  'sed': {
    handler: () => {
      return { output: '(stream editor output)', correct: true };
    }
  },
  'awk': {
    handler: () => {
      return { output: '(awk output)', correct: true };
    }
  },
  'tail': {
    handler: (args, cwd, full) => {
      const file = args[args.length - 1] || '/var/log/syslog';
      return { output: '(last lines of file)', correct: true };
    }
  },
  'head': {
    handler: () => {
      return { output: '(first lines of file)', correct: true };
    }
  },

  // Help & misc
  'man': {
    handler: () => {
      return { output: 'Manual pages not available in this environment', correct: true };
    }
  },
  'help': {
    handler: () => {
      return { output: 'Available commands:\n  System: df, du, ps, top, free, uname, hostname\n  Files: ls, cd, cat, grep, find, head, tail\n  Services: systemctl, journalctl\n  Network: ping, curl, traceroute, dig, nslookup, ip, ss, netstat, iptables\n  Docker: docker, docker-compose\n  Kubernetes: kubectl, k\n  Git: git\n  IaC: ansible, ansible-playbook, terraform\n  DB: mysql, psql\n  Security: openssl, certbot, fail2ban-client, ufw\n  Monitoring: promtool, amtool\n  LB: haproxy', correct: true };
    }
  },
  'echo': {
    handler: (args) => {
      return { output: args.join(' '), correct: true };
    }
  },

  // ── Git ──────────────────────────────────────────
  'git': {
    handler: (args, cwd, full) => {
      if (full.includes('log')) return { output: 'commit a3f9c21 (HEAD -> main)\nAuthor: dev@company.com\nDate: Mon Jul 10 09:00:00 2024\n\n    fix: update API endpoint\n\ncommit b2e8d10\nAuthor: dev@company.com\nDate: Sun Jul 9 15:30:00 2024\n\n    feat: add user auth', correct: true };
      if (full.includes('status')) return { output: 'On branch main\nYour branch is up to date with \'origin/main\'.\n\nnothing to commit, working tree clean', correct: true };
      if (full.includes('diff')) return { output: '(diff output)', correct: true };
      if (full.includes('branch')) return { output: '* main\n  develop\n  feature/auth\n  hotfix/config', correct: true };
      if (full.includes('stash')) return { output: 'Saved working directory and index state', correct: true };
      if (full.includes('reflog')) return { output: 'a3f9c21 HEAD@{0}: commit: fix: update API endpoint\nb2e8d10 HEAD@{1}: commit: feat: add user auth\nc1d2e3f HEAD@{2}: checkout: moving from develop to main', correct: true };
      if (full.includes('merge')) return { output: 'Merge made by the \'ort\' strategy.', correct: true };
      if (full.includes('checkout')) return { output: 'Switched to branch', correct: true };
      if (full.includes('pull')) return { output: 'Already up to date.', correct: true };
      if (full.includes('push')) return { output: 'Everything up-to-date', correct: true };
      return { output: 'Usage: git [log|status|diff|branch|merge|checkout|...]', correct: true };
    }
  },

  // ── Ansible ──────────────────────────────────────
  'ansible': {
    handler: (args, cwd, full) => {
      if (full.includes('--version')) return { output: 'ansible [core 2.15.4]\n  python version = 3.10.12', correct: true };
      if (full.includes('ping') || full.includes('-m ping')) return { output: 'webserver-01 | UNREACHABLE! => {\n    "msg": "Failed to connect to the host via ssh"\n}\nwebserver-02 | SUCCESS => {\n    "ping": "pong"\n}', correct: true };
      if (full.includes('inventory') || full.includes('--list-hosts')) return { output: '  hosts (3):\n    webserver-01\n    webserver-02\n    dbserver-01', correct: true };
      return { output: 'Usage: ansible [all|-m module|--list-hosts|...]', correct: true };
    }
  },
  'ansible-playbook': {
    handler: (args, cwd, full) => {
      if (full.includes('--syntax-check')) return { output: 'playbook: deploy.yml\nERROR! the field \'hosts\' has an invalid value', correct: true };
      if (full.includes('--check')) return { output: 'PLAY [webservers] ***\nTASK [Gathering Facts] ***\nok: [webserver-02]\nunreachable: [webserver-01]\n\nPLAY RECAP ***\nwebserver-01: unreachable=1\nwebserver-02: ok=2 changed=0', correct: true };
      return { output: 'Running playbook...', correct: true };
    }
  },

  // ── Terraform ────────────────────────────────────
  'terraform': {
    handler: (args, cwd, full) => {
      if (full.includes('plan')) return { output: 'Refreshing Terraform state...\n\nTerraform will perform the following actions:\n\n  # aws_instance.web will be updated in-place\n  ~ resource "aws_instance" "web" {\n      ~ instance_type = "t3.micro" -> "t3.small"\n    }\n\nPlan: 0 to add, 1 to change, 0 to destroy.', correct: true };
      if (full.includes('state list')) return { output: 'aws_instance.web\naws_security_group.allow_http\naws_vpc.main\naws_subnet.public', correct: true };
      if (full.includes('state show')) return { output: '# aws_instance.web:\nresource "aws_instance" "web" {\n    ami           = "ami-0c55b159cbfafe1f0"\n    instance_type = "t3.micro"\n}', correct: true };
      if (full.includes('init')) return { output: 'Initializing the backend...\nInitializing provider plugins...\nTerraform has been successfully initialized!', correct: true };
      if (full.includes('apply')) return { output: 'Apply complete! Resources: 0 added, 1 changed, 0 destroyed.', correct: true };
      if (full.includes('force-unlock')) return { output: 'Terraform state has been successfully unlocked!', correct: true };
      if (full.includes('refresh')) return { output: 'aws_instance.web: Refreshing state...', correct: true };
      return { output: 'Usage: terraform [plan|apply|state|init|...]', correct: true };
    }
  },

  // ── Database Tools ───────────────────────────────
  'mysql': {
    handler: (args, cwd, full) => {
      if (full.includes('SHOW SLAVE STATUS') || full.includes('SHOW REPLICA STATUS')) return { output: 'Slave_IO_Running: Yes\nSlave_SQL_Running: Yes\nSeconds_Behind_Master: 847\nLast_Error: ', correct: true };
      if (full.includes('SHOW PROCESSLIST')) return { output: 'Id  User  Host  db  Command  Time  State  Info\n1   root  localhost  NULL  Query  0  init  SHOW PROCESSLIST\n2   app   10.0.0.5  mydb  Sleep  1200  NULL  NULL\n3   app   10.0.0.5  mydb  Query  45  Sending data  SELECT * FROM orders', correct: true };
      if (full.includes('SHOW VARIABLES')) return { output: 'max_connections  |  150\nwait_timeout     |  28800', correct: true };
      if (full.includes('SHOW STATUS')) return { output: 'Threads_connected  |  151\nThreads_running    |  48\nSlow_queries       |  1247\nAborted_connects   |  89', correct: true };
      return { output: 'mysql> (connected to database)', correct: true };
    }
  },
  'psql': {
    handler: (args, cwd, full) => {
      return { output: 'psql (15.4)\nType "help" for help.\n\npostgres=#', correct: true };
    }
  },
  'mysqldump': {
    handler: () => { return { output: 'mysqldump: Dumping database...', correct: true }; }
  },

  // ── Monitoring ───────────────────────────────────
  'promtool': {
    handler: (args, cwd, full) => {
      if (full.includes('check config')) return { output: 'Checking /etc/prometheus/prometheus.yml\n  SUCCESS: 0 rule files found', correct: true };
      return { output: '(promtool output)', correct: true };
    }
  },
  'amtool': {
    handler: (args, cwd, full) => {
      if (full.includes('config routes')) return { output: 'Routing tree:\n└── default-route  receiver: "email-team"\n    ├── {severity="critical"}  receiver: "pagerduty"\n    └── {severity="warning"}  receiver: "slack"', correct: true };
      if (full.includes('alert')) return { output: 'Alertname  Starts At  Summary\nHighMemory 2024-07-10 Memory usage above 90%', correct: true };
      return { output: '(amtool output)', correct: true };
    }
  },
  'grafana-cli': {
    handler: () => { return { output: 'Grafana CLI v10.0.0', correct: true }; }
  },

  // ── Security ─────────────────────────────────────
  'iptables': {
    handler: (args, cwd, full) => {
      if (full.includes('-L') || full.includes('--list')) return { output: 'Chain INPUT (policy ACCEPT)\ntarget  prot opt source  destination\nDROP    tcp  --  anywhere  anywhere  tcp dpt:8080\nACCEPT  tcp  --  anywhere  anywhere  tcp dpt:22\nACCEPT  tcp  --  anywhere  anywhere  tcp dpt:443\n\nChain FORWARD (policy DROP)\n\nChain OUTPUT (policy ACCEPT)', correct: true };
      if (full.includes('-D') || full.includes('--delete')) return { output: 'Rule deleted', correct: true };
      if (full.includes('-A') || full.includes('--append')) return { output: 'Rule added', correct: true };
      return { output: 'Usage: iptables [-L|-A|-D|-I] ...', correct: true };
    }
  },
  'ufw': {
    handler: (args, cwd, full) => {
      if (full.includes('status')) return { output: 'Status: active\n\nTo    Action  From\n--    ------  ----\n22    ALLOW   Anywhere\n443   ALLOW   Anywhere\n8080  DENY    Anywhere', correct: true };
      return { output: '(ufw output)', correct: true };
    }
  },
  'openssl': {
    handler: (args, cwd, full) => {
      if (full.includes('x509') || full.includes('s_client')) return { output: 'depth=0 CN = ops-server-01\nverify error:num=10:certificate has expired\nnotAfter=Jul  8 00:00:00 2024 GMT\n---\nCertificate expired 2 days ago', correct: true };
      return { output: '(openssl output)', correct: true };
    }
  },
  'certbot': {
    handler: (args, cwd, full) => {
      if (full.includes('renew')) return { output: 'Saving debug log to /var/log/letsencrypt/letsencrypt.log\nProcessing /etc/letsencrypt/renewal/ops-server-01.conf\nCertificate renewed successfully!', correct: true };
      if (full.includes('certificates')) return { output: 'Certificate Name: ops-server-01\n  Expiry Date: 2024-07-08 (EXPIRED)', correct: true };
      return { output: '(certbot output)', correct: true };
    }
  },
  'fail2ban-client': {
    handler: (args, cwd, full) => {
      if (full.includes('status sshd')) return { output: 'Status for the jail: sshd\n|- Filter\n|  |- Currently failed: 47\n|  `- Total failed: 2847\n`- Actions\n   |- Currently banned: 3\n   `- Total banned: 12\n   `- Banned IP list: 203.0.113.42 198.51.100.15 192.0.2.88', correct: true };
      if (full.includes('status')) return { output: 'Number of jail: 1\nJail list: sshd', correct: true };
      return { output: '(fail2ban output)', correct: true };
    }
  },

  // ── Load Balancing ───────────────────────────────
  'haproxy': {
    handler: (args, cwd, full) => {
      if (full.includes('-c') || full.includes('check')) return { output: 'Configuration file is valid', correct: true };
      return { output: '(haproxy output)', correct: true };
    }
  },

  // ── Docker Compose ───────────────────────────────
  'docker-compose': {
    handler: (args, cwd, full) => {
      if (full.includes('ps')) return { output: 'NAME         IMAGE              STATUS\nweb          app:latest         Up 2 hours\ndb           postgres:15        Up 2 hours\nredis        redis:7            Up 2 hours\nnginx        nginx:latest       Exited (1)', correct: true };
      if (full.includes('logs')) return { output: '(docker-compose logs)', correct: true };
      if (full.includes('up')) return { output: 'Starting services...', correct: true };
      if (full.includes('down')) return { output: 'Stopping services...', correct: true };
      return { output: 'Usage: docker-compose [ps|logs|up|down|...]', correct: true };
    }
  },

  // ── Additional common tools ──────────────────────
  'chmod': {
    handler: (args) => { return { output: '', correct: true }; }
  },
  'chown': {
    handler: (args) => { return { output: '', correct: true }; }
  },
  'crontab': {
    handler: (args, cwd, full) => {
      if (full.includes('-l')) return { output: '# m h dom mon dow command\n*/5 * * * * /opt/scripts/health-check.sh\n0 */4 * * * /opt/scripts/backup.sh', correct: true };
      return { output: '(crontab output)', correct: true };
    }
  },
  'service': {
    handler: (args) => { return { output: 'Redirecting to /bin/systemctl', correct: true }; }
  },
};
