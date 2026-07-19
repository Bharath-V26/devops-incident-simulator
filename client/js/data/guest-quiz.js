/* ════════════════════════════════════════════════
   OPSBREAKER — GUEST CHALLENGE QUIZ
   A pool of hard, cross-domain DevOps questions. The guest
   teaser picks 10 at random (spread across domains) with
   full explanations — a taste of the full game.
   ════════════════════════════════════════════════ */

'use strict';

const GUEST_QUIZ_POOL = [
  // ── Linux ──────────────────────────────────────────────────────────────────
  {
    domain: 'Linux', icon: '🐧',
    q: 'A process is stuck and ignores SIGTERM. Which signal forces the kernel to kill it immediately, and can the process trap it?',
    options: [
      'SIGKILL (9) — cannot be caught or ignored',
      'SIGTERM (15) — can be caught',
      'SIGHUP (1) — cannot be caught',
      'SIGSTOP (19) — can be caught',
    ],
    answer: 0,
    explanation: 'SIGKILL (9) is handled by the kernel and cannot be trapped, blocked, or ignored — the process is terminated outright. SIGSTOP also cannot be caught, but it pauses rather than kills.',
  },
  {
    domain: 'Linux', icon: '🐧',
    q: '`df` shows a filesystem at 100% but `du -sh` on it reports far less usage. What is the most likely cause?',
    options: [
      'A deleted file still held open by a running process',
      'The disk is physically failing',
      'du is always inaccurate on ext4',
      'Swap is counted against the filesystem',
    ],
    answer: 0,
    explanation: 'When a file is unlinked but a process still has it open, the blocks are not freed until the fd closes. df sees the used blocks; du cannot (no directory entry). `lsof +L1` finds them — restart/HUP the holder to reclaim space.',
  },
  {
    domain: 'Linux', icon: '🐧',
    q: 'Which permission bit on a directory makes it so users can only delete files they own, even if they can write to the directory (like /tmp)?',
    options: ['The sticky bit (t)', 'setuid (s)', 'setgid (s)', 'The immutable attribute (i)'],
    answer: 0,
    explanation: 'The sticky bit on a directory (chmod +t, shown as `t`) restricts deletion/rename to the file owner. It is why anyone can write to /tmp but not delete others’ files.',
  },

  // ── Networking ──────────────────────────────────────────────────────────────
  {
    domain: 'Networking', icon: '🌐',
    q: 'A service intermittently fails to reach an upstream host. `ping` works but TCP connections hang for large payloads. What is the classic culprit?',
    options: [
      'MTU / path-MTU-discovery black hole (ICMP blocked)',
      'DNS round-robin',
      'The upstream is out of file descriptors',
      'TCP slow start',
    ],
    answer: 0,
    explanation: 'Small packets (ping) pass, but large packets needing fragmentation get silently dropped when a router blocks the ICMP "fragmentation needed" message. Lowering MTU or enabling MSS clamping fixes the black hole.',
  },
  {
    domain: 'Networking', icon: '🌐',
    q: 'In the TCP handshake, which state indicates a socket is waiting after actively closing, to absorb delayed duplicate segments?',
    options: ['TIME_WAIT', 'CLOSE_WAIT', 'FIN_WAIT_1', 'LAST_ACK'],
    answer: 0,
    explanation: 'The side that closes first enters TIME_WAIT (typically 2×MSL) so stray retransmissions do not corrupt a new connection reusing the same tuple. Many TIME_WAITs are normal on a busy client; many CLOSE_WAITs signal an app that forgot to close().',
  },
  {
    domain: 'Networking', icon: '🌐',
    q: 'What does an HTTP 502 from your reverse proxy most directly indicate?',
    options: [
      'The proxy got an invalid/empty response from the upstream',
      'The client sent a malformed request',
      'The proxy itself is overloaded (rate limited)',
      'TLS certificate expired',
    ],
    answer: 0,
    explanation: '502 Bad Gateway = the gateway/proxy reached the upstream but got an invalid response (or it crashed/closed the connection). 504 would be an upstream timeout; 503 is the proxy refusing/unavailable.',
  },

  // ── Docker ──────────────────────────────────────────────────────────────────
  {
    domain: 'Docker', icon: '🐳',
    q: 'Your container exits immediately with code 0 right after start. What is the most likely reason?',
    options: [
      'The main (PID 1) process finished — no long-running foreground process',
      'Out of memory (OOM)',
      'The image layer is corrupt',
      'The health check failed',
    ],
    answer: 0,
    explanation: 'A container lives only as long as its PID 1. Exit code 0 means the entrypoint ran to completion successfully (e.g. a command that returns immediately, or a daemon that forked to background). Keep a process in the foreground.',
  },
  {
    domain: 'Docker', icon: '🐳',
    q: 'Which Dockerfile practice most reduces final image size AND keeps build secrets out of the image?',
    options: [
      'Multi-stage builds (build in one stage, copy only artifacts to a slim final stage)',
      'Adding `RUN apt-get clean` at the end',
      'Using `latest` tags',
      'Combining all RUN commands into one with &&',
    ],
    answer: 0,
    explanation: 'Multi-stage builds discard the entire toolchain/build stage — only the artifacts you COPY into the final stage remain, so compilers, caches, and secrets from earlier stages never ship. Squashing RUNs helps a little but keeps everything in the final image.',
  },

  // ── Kubernetes ───────────────────────────────────────────────────────────────
  {
    domain: 'Kubernetes', icon: '☸️',
    q: 'A pod is stuck in CrashLoopBackOff. Which command sequence best reveals *why* it crashed on its previous run?',
    options: [
      'kubectl logs <pod> --previous',
      'kubectl get pods -o wide',
      'kubectl top pod <pod>',
      'kubectl rollout status deploy',
    ],
    answer: 0,
    explanation: 'CrashLoopBackOff means the container keeps dying and restarting. `--previous` shows logs from the last terminated container instance (the crash itself), not the fresh one. Pair with `kubectl describe pod` for exit codes / OOMKilled.',
  },
  {
    domain: 'Kubernetes', icon: '☸️',
    q: 'A pod stays Pending and `describe` says "0/5 nodes are available: insufficient cpu". What is the fix that does NOT require adding nodes?',
    options: [
      'Lower the pod’s CPU resource requests',
      'Increase the CPU limits',
      'Add a liveness probe',
      'Switch the service to NodePort',
    ],
    answer: 0,
    explanation: 'Scheduling is based on resource *requests*, not limits. If every node lacks the requested CPU, the pod can’t be placed. Lowering the request (or right-sizing it) lets the scheduler fit it; raising limits does nothing for scheduling.',
  },
  {
    domain: 'Kubernetes', icon: '☸️',
    q: 'What is the difference between a readiness probe and a liveness probe failing?',
    options: [
      'Readiness fail removes the pod from Service endpoints; liveness fail restarts the container',
      'They are identical, just named differently',
      'Liveness fail removes it from Service; readiness fail restarts it',
      'Both restart the pod',
    ],
    answer: 0,
    explanation: 'A failing readiness probe pulls the pod out of the load-balancer rotation (no traffic) but leaves it running. A failing liveness probe means the container is considered dead and kubelet restarts it.',
  },

  // ── Git ──────────────────────────────────────────────────────────────────────
  {
    domain: 'Git', icon: '🔀',
    q: 'You committed a secret and pushed it. Which action actually removes it from history (not just future commits)?',
    options: [
      'Rewrite history (git filter-repo / BFG) and force-push, then rotate the secret',
      'git rm the file and commit',
      'Add it to .gitignore',
      'git revert the commit',
    ],
    answer: 0,
    explanation: 'rm/revert/.gitignore leave the secret in past commits. You must rewrite history to purge the blob, force-push, and — critically — rotate the secret, since it may already be cloned/cached elsewhere.',
  },
  {
    domain: 'Git', icon: '🔀',
    q: 'What does `git rebase` do that `git merge` does not?',
    options: [
      'Rewrites commits onto a new base, producing linear history (changing commit hashes)',
      'Preserves the exact original commits and adds a merge commit',
      'Deletes the source branch automatically',
      'Is guaranteed to never cause conflicts',
    ],
    answer: 0,
    explanation: 'Rebase replays your commits on top of another base, giving linear history but creating new commit objects (new SHAs) — so never rebase shared/public branches. Merge keeps original commits and records a merge commit.',
  },

  // ── CI/CD ─────────────────────────────────────────────────────────────────────
  {
    domain: 'CI/CD', icon: '⚙️',
    q: 'A deploy pipeline should stop rolling out if error rates spike after release. Which strategy provides automatic rollback on bad health?',
    options: [
      'Canary release with automated analysis/health gates',
      'Recreate strategy',
      'A longer build timeout',
      'Manual approval before every deploy',
    ],
    answer: 0,
    explanation: 'Canary sends a small % of traffic to the new version and promotes only if health metrics pass; failing gates auto-rollback. Recreate causes downtime and has no health-based safeguard.',
  },
  {
    domain: 'CI/CD', icon: '⚙️',
    q: 'Why should CI build artifacts be immutable and promoted across environments rather than rebuilt per environment?',
    options: [
      'To guarantee the exact bits tested in staging are what run in prod',
      'To make builds faster only',
      'Because rebuilding is impossible',
      'To avoid using a container registry',
    ],
    answer: 0,
    explanation: 'Build once, promote the same artifact. Rebuilding per environment risks drift (different dependency versions, timestamps) so what you tested is not what ships. Config, not the artifact, should vary per environment.',
  },

  // ── Terraform / IaC ────────────────────────────────────────────────────────────
  {
    domain: 'Terraform', icon: '🏗️',
    q: 'Two engineers run `terraform apply` at the same time against the same remote state. What prevents corruption?',
    options: [
      'State locking (e.g. DynamoDB lock with S3 backend)',
      'Terraform automatically merges concurrent changes',
      'The .terraform directory',
      'Running terraform fmt first',
    ],
    answer: 0,
    explanation: 'A remote backend with state locking (DynamoDB for S3, or native locking in Terraform Cloud) blocks a second apply until the first releases the lock, preventing two writers from corrupting state.',
  },
  {
    domain: 'Terraform', icon: '🏗️',
    q: 'You renamed a resource in your config. `terraform plan` now wants to destroy the old and create a new one. How do you keep the existing infra?',
    options: [
      'Use `terraform state mv` (or a moved{} block) to rename in state',
      'Delete the state file',
      'Run terraform refresh',
      'Add a lifecycle ignore_changes',
    ],
    answer: 0,
    explanation: 'Terraform tracks resources by address. Renaming changes the address, so it plans destroy+create. `terraform state mv` (or a `moved` block) updates the address in state so Terraform maps the config to the existing object.',
  },

  // ── Databases ────────────────────────────────────────────────────────────────
  {
    domain: 'Databases', icon: '🗄️',
    q: 'A read replica is falling further behind the primary during peak load. Which is NOT a valid mitigation?',
    options: [
      'Pointing all writes at the replica',
      'Reducing long-running queries on the primary',
      'Adding more replicas / read scaling',
      'Upgrading replica IO/network capacity',
    ],
    answer: 0,
    explanation: 'Replicas are read-only followers; writes must go to the primary. Replication lag is eased by faster replica IO, fewer heavy transactions on the primary, or more replicas — never by writing to the replica.',
  },
  {
    domain: 'Databases', icon: '🗄️',
    q: 'Which isolation phenomenon does SERIALIZABLE prevent that REPEATABLE READ may still allow in some engines?',
    options: [
      'Phantom reads / write skew',
      'Dirty reads',
      'Lost updates only',
      'Nothing — they are identical',
    ],
    answer: 0,
    explanation: 'REPEATABLE READ stops dirty and non-repeatable reads, but phantom rows (and write skew) can slip through depending on the engine. SERIALIZABLE makes transactions behave as if run one at a time, eliminating those.',
  },

  // ── Security ─────────────────────────────────────────────────────────────────
  {
    domain: 'Security', icon: '🛡️',
    q: 'Where should application secrets live in a containerized production deployment?',
    options: [
      'A secrets manager / injected at runtime (Vault, cloud secrets, K8s Secrets)',
      'Baked into the Docker image',
      'Committed to the repo in a .env file',
      'Hard-coded as ENV in the Dockerfile',
    ],
    answer: 0,
    explanation: 'Secrets baked into images or committed to git leak the moment the image/repo is shared. Inject them at runtime from a secrets manager, mount as tmpfs/files, and rotate — never build them into the artifact.',
  },
  {
    domain: 'Security', icon: '🛡️',
    q: 'Following least privilege, how should a CI job that deploys to cloud authenticate?',
    options: [
      'Short-lived, scoped credentials via OIDC federation (no long-lived keys)',
      'A root/admin static access key stored as a plain secret',
      'The personal keys of whoever set it up',
      'A shared password in the pipeline config',
    ],
    answer: 0,
    explanation: 'OIDC federation lets the CI provider exchange a signed token for short-lived, narrowly-scoped cloud credentials — no static keys to leak or rotate. Long-lived admin keys are the classic breach vector.',
  },

  // ── Monitoring ───────────────────────────────────────────────────────────────
  {
    domain: 'Monitoring', icon: '📊',
    q: 'For alerting on user-facing reliability, which signal is generally the best primary alert?',
    options: [
      'Symptom-based SLO burn (error rate / latency against a budget)',
      'CPU usage above 80%',
      'Number of running pods',
      'Disk temperature',
    ],
    answer: 0,
    explanation: 'Alert on symptoms users feel (errors, latency) via SLO burn rate, not on causes like CPU — high CPU may be harmless, and low CPU can still mean an outage. Cause metrics are for diagnosis, not primary paging.',
  },
  {
    domain: 'Monitoring', icon: '📊',
    q: 'In Prometheus, what does a `rate(http_requests_total[5m])` express?',
    options: [
      'Per-second average increase of the counter over the last 5 minutes',
      'The absolute total requests in 5 minutes',
      'The current instantaneous value',
      'The 95th percentile latency',
    ],
    answer: 0,
    explanation: '`rate()` computes the per-second average rate of increase of a counter across the range window, correctly handling counter resets. It is the standard way to turn a monotonically increasing counter into a throughput signal.',
  },

  // ── Linux (more) ─────────────────────────────────────────────────────────────
  {
    domain: 'Linux', icon: '🐧',
    q: 'Load average is 8.0 on a 4-core box, but CPU usage is near 0%. What is the most likely explanation?',
    options: [
      'Processes are stuck in uninterruptible sleep (D state) waiting on I/O',
      'The CPUs are overclocked',
      'A fork bomb is running',
      'Load average never includes I/O wait',
    ],
    answer: 0,
    explanation: 'Linux load average counts runnable AND uninterruptible (D-state) tasks. High load with idle CPU almost always means processes blocked on disk/NFS I/O, not CPU saturation. Check `iostat`/`iotop` and look for D-state procs in `ps`.',
  },
  {
    domain: 'Linux', icon: '🐧',
    q: 'You edited /etc/fstab with a bad entry and the server won’t boot. What is the safest recovery?',
    options: [
      'Boot to single-user/recovery, remount / read-write, fix fstab',
      'Reinstall the OS',
      'Delete /etc/fstab entirely from a live USB',
      'Run fsck on the root partition while mounted',
    ],
    answer: 0,
    explanation: 'Boot into recovery/single-user mode (or a live USB), remount root read-write (`mount -o remount,rw /`), correct or comment out the bad line, and reboot. Wiping fstab or fscking a mounted root risks worse damage.',
  },
  {
    domain: 'Linux', icon: '🐧',
    q: 'Which command shows which process is listening on TCP port 443?',
    options: [
      'ss -ltnp | grep :443',
      'ps aux | grep 443',
      'netstat -r',
      'lsof /var/log',
    ],
    answer: 0,
    explanation: '`ss -ltnp` lists listening (l) TCP (t) sockets with numeric ports (n) and the owning process (p). `netstat -r` shows routes; `ps`/`lsof` on a path won’t map a port to a PID.',
  },

  // ── Networking (more) ────────────────────────────────────────────────────────
  {
    domain: 'Networking', icon: '🌐',
    q: 'A host can resolve DNS and ping by IP, but curl to a service by hostname hangs. What should you check first?',
    options: [
      '/etc/hosts and resolver order (nsswitch) — a stale/incorrect host entry',
      'The CPU governor',
      'The default gateway MAC',
      'SELinux booleans',
    ],
    answer: 0,
    explanation: 'If IP works but hostname hangs, name resolution for that specific host is wrong — often a stale `/etc/hosts` override or resolver order in `/etc/nsswitch.conf` sending it to the wrong place. Verify with `getent hosts <name>`.',
  },
  {
    domain: 'Networking', icon: '🌐',
    q: 'Which private IPv4 range is NOT part of RFC 1918?',
    options: ['169.254.0.0/16', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'],
    answer: 0,
    explanation: '169.254.0.0/16 is the link-local (APIPA) range assigned when DHCP fails — seeing it usually means "no DHCP lease". The other three are the RFC 1918 private ranges.',
  },
  {
    domain: 'Networking', icon: '🌐',
    q: 'Your service returns 504 Gateway Timeout under load but the upstream app logs show requests completing fast. Likely cause?',
    options: [
      'Proxy connection/read timeout or exhausted upstream connection pool',
      'DNS TTL too high',
      'The client’s browser cache',
      'IPv6 being disabled',
    ],
    answer: 0,
    explanation: '504 means the proxy gave up waiting for the upstream. If the app finishes fast individually, requests are likely queuing — an undersized upstream connection/worker pool or a too-low proxy read timeout. Tune pool size and timeouts.',
  },

  // ── Docker (more) ──────────────────────────────────────────────────────────────
  {
    domain: 'Docker', icon: '🐳',
    q: 'A container was OOMKilled. Where do you confirm this and what’s the fix?',
    options: [
      '`docker inspect` shows OOMKilled=true / exit 137 — raise memory limit or fix the leak',
      'It always means the image is corrupt',
      'Check the Dockerfile HEALTHCHECK',
      'Restart Docker to clear it',
    ],
    answer: 0,
    explanation: 'Exit code 137 (128+9, SIGKILL) with `OOMKilled: true` in `docker inspect` means the container hit its memory cgroup limit. Fix by raising `--memory`, right-sizing the app, or fixing the leak — not by restarting the daemon.',
  },
  {
    domain: 'Docker', icon: '🐳',
    q: 'Changes to your app’s source no longer appear even after `docker build`. What most likely causes stale builds?',
    options: [
      'Layer caching — the COPY layer’s cache isn’t invalidated as expected (or .dockerignore excludes files)',
      'Docker can only build once per image name',
      'The registry is read-only',
      'BuildKit disables caching by default',
    ],
    answer: 0,
    explanation: 'Docker caches layers; if a COPY’s inputs appear unchanged (or are excluded by .dockerignore), it reuses the old layer. Order Dockerfile steps least→most volatile, or build with `--no-cache` to confirm.',
  },
  {
    domain: 'Docker', icon: '🐳',
    q: 'What is the difference between a Docker volume and a bind mount?',
    options: [
      'Volumes are managed by Docker in its storage area; bind mounts map an exact host path',
      'They are identical',
      'Bind mounts survive `docker volume prune`, volumes don’t',
      'Volumes cannot persist data',
    ],
    answer: 0,
    explanation: 'Named volumes live in Docker-managed storage (portable, decoupled from host layout); bind mounts attach a specific host directory (great for dev, but couples the container to the host path). Volumes are generally preferred for production data.',
  },

  // ── Kubernetes (more) ────────────────────────────────────────────────────────
  {
    domain: 'Kubernetes', icon: '☸️',
    q: 'A Deployment update rolled out a broken image. What’s the fastest safe recovery?',
    options: [
      'kubectl rollout undo deployment/<name>',
      'kubectl delete deployment/<name>',
      'kubectl scale --replicas=0 then back up',
      'Edit the pod image directly',
    ],
    answer: 0,
    explanation: '`kubectl rollout undo` reverts to the previous ReplicaSet revision immediately. Deleting the Deployment causes downtime; editing a pod is overwritten by the controller. Use `rollout history` to pick a specific revision.',
  },
  {
    domain: 'Kubernetes', icon: '☸️',
    q: 'A pod can’t reach a Service by its DNS name, but can by ClusterIP. What’s the usual culprit?',
    options: [
      'CoreDNS / cluster DNS resolution is broken or the pod’s dnsPolicy is wrong',
      'The Service has no selector',
      'The node is cordoned',
      'The image lacks curl',
    ],
    answer: 0,
    explanation: 'Name works via cluster DNS (CoreDNS) → ClusterIP. If ClusterIP works but the name doesn’t, DNS resolution is the problem — check CoreDNS pods/logs and the pod’s `/etc/resolv.conf` (dnsPolicy).',
  },
  {
    domain: 'Kubernetes', icon: '☸️',
    q: 'What does a Service of type ClusterIP provide that a bare set of pods does not?',
    options: [
      'A stable virtual IP + DNS name that load-balances across healthy pod endpoints',
      'External internet exposure by default',
      'Persistent storage for pods',
      'Automatic TLS termination',
    ],
    answer: 0,
    explanation: 'Pods are ephemeral with changing IPs. A ClusterIP Service gives a stable in-cluster IP/DNS name and load-balances to the current ready endpoints. External exposure needs NodePort/LoadBalancer/Ingress.',
  },

  // ── Git (more) ─────────────────────────────────────────────────────────────────
  {
    domain: 'Git', icon: '🔀',
    q: 'You need to recover a commit that was lost after a bad `git reset --hard`. What finds it?',
    options: [
      'git reflog — then reset/cherry-pick the dangling commit',
      'git fsck --lost-found only',
      'It is unrecoverable once reset',
      'git pull --force',
    ],
    answer: 0,
    explanation: '`git reflog` records where HEAD has been, including the commit you reset away from. Find its SHA and `git reset --hard <sha>` or cherry-pick it. Commits linger until garbage collection, so act promptly.',
  },
  {
    domain: 'Git', icon: '🔀',
    q: 'What does `git cherry-pick <sha>` do?',
    options: [
      'Applies the changes from one commit onto the current branch as a new commit',
      'Merges an entire branch',
      'Deletes the specified commit everywhere',
      'Rebases the whole history',
    ],
    answer: 0,
    explanation: 'Cherry-pick replays a single commit’s diff onto your current HEAD, creating a new commit (new SHA). Useful for hotfixes you want on multiple branches without merging everything.',
  },

  // ── CI/CD (more) ───────────────────────────────────────────────────────────────
  {
    domain: 'CI/CD', icon: '⚙️',
    q: 'A pipeline passes locally but fails in CI with "works on my machine" symptoms. Best structural fix?',
    options: [
      'Run builds in a pinned, reproducible container image with locked dependency versions',
      'Add sleep steps before tests',
      'Re-run the job until it passes',
      'Disable the failing tests',
    ],
    answer: 0,
    explanation: 'Environment drift is the root cause. Building inside a pinned container with a committed lockfile makes CI match local (and prod). Retrying or disabling tests hides the problem and erodes trust in the pipeline.',
  },
  {
    domain: 'CI/CD', icon: '⚙️',
    q: 'Blue-green deployment differs from canary in that it…',
    options: [
      'Switches all traffic between two full environments at once (instant cutover/rollback)',
      'Always sends 1% of traffic first',
      'Requires no second environment',
      'Cannot roll back',
    ],
    answer: 0,
    explanation: 'Blue-green keeps two complete environments and flips traffic wholesale — instant cutover and instant rollback by switching back. Canary shifts traffic gradually with health gates. Both reduce risk differently.',
  },

  // ── Terraform (more) ─────────────────────────────────────────────────────────
  {
    domain: 'Terraform', icon: '🏗️',
    q: 'Someone changed a resource in the cloud console by hand. How do you see the divergence from your config?',
    options: [
      'terraform plan (it refreshes state and shows drift)',
      'terraform destroy',
      'terraform fmt',
      'terraform output',
    ],
    answer: 0,
    explanation: '`terraform plan` refreshes state against real infrastructure and reports drift as proposed changes to reconcile config↔reality. You then either apply to restore desired state or update config to match intentional changes.',
  },
  {
    domain: 'Terraform', icon: '🏗️',
    q: 'Why is committing terraform.tfstate to a public git repo dangerous?',
    options: [
      'State can contain secrets/attributes in plaintext and enables destructive drift',
      'It makes plans slower',
      'Git can’t store JSON',
      'It disables providers',
    ],
    answer: 0,
    explanation: 'State often holds sensitive values (passwords, keys, IPs) in plaintext and is the source of truth Terraform mutates. Keep it in a secured remote backend with encryption + locking, never in a public repo.',
  },

  // ── Databases (more) ─────────────────────────────────────────────────────────
  {
    domain: 'Databases', icon: '🗄️',
    q: 'A query got slow after the table grew. `EXPLAIN` shows a full sequential scan on a WHERE column. Best first fix?',
    options: [
      'Add an appropriate index on the filtered column(s)',
      'Increase max_connections',
      'Restart the database',
      'Add more RAM only',
    ],
    answer: 0,
    explanation: 'A seq scan on a selective WHERE means no usable index. Adding an index on the filtered (and often join/order) columns turns it into an index scan. Watch write overhead and composite-column order.',
  },
  {
    domain: 'Databases', icon: '🗄️',
    q: 'Two transactions each hold a lock the other needs and both stall. What is this, and how do DBs handle it?',
    options: [
      'A deadlock — the DB detects it and aborts one transaction (the victim)',
      'A phantom read — resolved by caching',
      'Replication lag — resolved by failover',
      'A cache miss — resolved by warming',
    ],
    answer: 0,
    explanation: 'Circular lock waits form a deadlock. Databases run deadlock detection and kill one transaction so the other proceeds; the app must catch the error and retry. Consistent lock ordering reduces occurrences.',
  },
  {
    domain: 'Databases', icon: '🗄️',
    q: 'Which backup approach lets you restore to an arbitrary point in time (e.g. just before a bad DELETE)?',
    options: [
      'Base backup + continuous WAL/binlog archiving (point-in-time recovery)',
      'A single nightly full dump only',
      'Copying the data directory while the DB runs, no WAL',
      'Relying on the read replica',
    ],
    answer: 0,
    explanation: 'PITR combines a base backup with archived write-ahead logs (WAL/binlog), so you can replay up to a chosen timestamp. Nightly-only dumps lose everything since the last dump; a replica just mirrors the mistake.',
  },

  // ── Security (more) ────────────────────────────────────────────────────────────
  {
    domain: 'Security', icon: '🛡️',
    q: 'A web form value is concatenated straight into a SQL query. What’s the vulnerability and the correct fix?',
    options: [
      'SQL injection — use parameterized queries / prepared statements',
      'XSS — escape HTML output',
      'CSRF — add a token',
      'Clickjacking — set X-Frame-Options',
    ],
    answer: 0,
    explanation: 'Concatenating untrusted input into SQL is classic SQL injection. Parameterized queries send data separately from the query text so input can never change the statement’s structure. Escaping strings by hand is error-prone.',
  },
  {
    domain: 'Security', icon: '🛡️',
    q: 'Why store password hashes with bcrypt/argon2 instead of SHA-256?',
    options: [
      'They are deliberately slow + salted, resisting brute-force/rainbow attacks',
      'They are faster to compute',
      'They produce shorter output',
      'They are reversible for recovery',
    ],
    answer: 0,
    explanation: 'Fast hashes like SHA-256 let attackers try billions of guesses/sec. bcrypt/argon2 are intentionally slow, memory-hard, and salted per-user, making offline cracking and precomputed rainbow tables impractical.',
  },
  {
    domain: 'Security', icon: '🛡️',
    q: 'What does mutual TLS (mTLS) add over standard one-way TLS?',
    options: [
      'The client also presents a certificate, so the server authenticates the client',
      'It encrypts twice for extra safety',
      'It removes the need for certificates',
      'It only compresses traffic',
    ],
    answer: 0,
    explanation: 'Regular TLS authenticates only the server to the client. mTLS requires the client to present a valid cert too, so both sides verify each other — common for service-to-service auth in zero-trust/service-mesh setups.',
  },

  // ── Monitoring (more) ──────────────────────────────────────────────────────────
  {
    domain: 'Monitoring', icon: '📊',
    q: 'Which are the four "golden signals" for monitoring a user-facing service?',
    options: [
      'Latency, traffic, errors, saturation',
      'CPU, memory, disk, network',
      'Uptime, cost, headcount, tickets',
      'Logs, metrics, traces, alerts',
    ],
    answer: 0,
    explanation: 'The SRE golden signals are latency, traffic, errors, and saturation — they capture user experience and resource pressure. CPU/mem are useful causes; logs/metrics/traces are the three pillars of observability, not the golden signals.',
  },
  {
    domain: 'Monitoring', icon: '📊',
    q: 'Why prefer histograms over gauges for measuring request latency?',
    options: [
      'Histograms let you compute percentiles (p95/p99) across instances; averaging gauges hides tails',
      'Gauges use less storage always',
      'Histograms can’t be aggregated',
      'Percentiles are meaningless for latency',
    ],
    answer: 0,
    explanation: 'Latency is about the tail. Histograms bucket observations so you can derive p95/p99 and aggregate across instances correctly. A single average (or averaging pre-computed percentiles) masks the slow requests users actually feel.',
  },

  // ── Ansible ──────────────────────────────────────────────────────────────────
  {
    domain: 'Ansible', icon: '📜',
    q: 'Re-running a playbook keeps reporting "changed" for a task that should be a no-op. What principle is violated?',
    options: [
      'Idempotency — the task isn’t written to detect existing desired state',
      'Encryption — vault isn’t used',
      'Inventory — hosts are wrong',
      'Privilege escalation — become is missing',
    ],
    answer: 0,
    explanation: 'Ansible tasks should be idempotent: running twice yields the same state and reports "ok" the second time. A perpetually "changed" task (often a raw `command`/`shell` without `creates`/`changed_when`) means it isn’t checking current state.',
  },
  {
    domain: 'Ansible', icon: '📜',
    q: 'How should you store a database password used by an Ansible playbook?',
    options: [
      'Encrypted with Ansible Vault (or an external secrets manager)',
      'In plaintext in the inventory file',
      'As a shell environment variable committed to git',
      'Hard-coded in the role defaults',
    ],
    answer: 0,
    explanation: 'Ansible Vault encrypts variables/files at rest so secrets can live in version control safely (decrypted at run time with a key/password). Plaintext in inventory, committed env vars, or role defaults all leak the secret.',
  },
  {
    domain: 'Ansible', icon: '📜',
    q: 'What triggers an Ansible handler?',
    options: [
      'A task that reports "changed" and calls notify on that handler',
      'Every play run, unconditionally',
      'Only manual invocation',
      'A failed task',
    ],
    answer: 0,
    explanation: 'Handlers run once, at the end of a play, only if a notifying task actually changed something (e.g. restart nginx after its config changed). If nothing changed, the handler doesn’t fire — keeping runs idempotent.',
  },

  // ── Cloud ─────────────────────────────────────────────────────────────────────
  {
    domain: 'Cloud', icon: '☁️',
    q: 'Following least privilege, how should an app running on a cloud VM/instance access other cloud services?',
    options: [
      'An attached instance role/managed identity providing short-lived credentials',
      'Long-lived access keys baked into the AMI/image',
      'The root account’s keys in an env var',
      'A shared key emailed to the team',
    ],
    answer: 0,
    explanation: 'Instance roles / managed identities hand the workload automatically-rotated, scoped, short-lived credentials — nothing to store or leak. Static long-lived keys (especially root) are the top cloud breach vector.',
  },
  {
    domain: 'Cloud', icon: '☁️',
    q: 'What is the key operational difference between vertical and horizontal scaling?',
    options: [
      'Vertical = bigger instance (has a ceiling, often downtime); horizontal = more instances (needs statelessness/LB)',
      'They are the same thing',
      'Horizontal scaling always requires a bigger database',
      'Vertical scaling gives unlimited capacity',
    ],
    answer: 0,
    explanation: 'Vertical scaling resizes one machine — simple but capped and usually disruptive. Horizontal scaling adds machines behind a load balancer for near-limitless, resilient capacity, but requires stateless apps and shared/external state.',
  },
  {
    domain: 'Cloud', icon: '☁️',
    q: 'Object storage (e.g. S3-style) is designed for durability but is NOT a good fit for…',
    options: [
      'Low-latency random read/write of a relational database’s files',
      'Storing static website assets',
      'Backups and archives',
      'Large media/blobs served over HTTP',
    ],
    answer: 0,
    explanation: 'Object stores excel at durable, HTTP-accessible blobs (assets, backups, media) but are eventually-consistent-ish, high-latency for small random ops, and not POSIX filesystems — wrong for a database’s hot data files. Use block storage there.',
  },

  // ── DNS / Load Balancing ──────────────────────────────────────────────────────
  {
    domain: 'DNS / Load Balancing', icon: '⚖️',
    q: 'You changed a DNS record but old clients still hit the old IP hours later. Most likely reason?',
    options: [
      'The record’s TTL was high, so resolvers cached the old value',
      'DNS does not support updates',
      'The A record must be a CNAME',
      'The browser needs reinstalling',
    ],
    answer: 0,
    explanation: 'Resolvers cache records for the TTL. A high TTL means changes propagate slowly. Lower the TTL ahead of a planned cutover so clients pick up the new value quickly, then raise it again afterward.',
  },
  {
    domain: 'DNS / Load Balancing', icon: '⚖️',
    q: 'A load balancer keeps sending traffic to a backend that returns errors. What feature prevents this?',
    options: [
      'Health checks that remove unhealthy backends from rotation',
      'Round-robin DNS',
      'A higher connection timeout',
      'Sticky sessions',
    ],
    answer: 0,
    explanation: 'Active health checks probe each backend and pull failing ones out of the pool until they recover. Round-robin and sticky sessions decide distribution but don’t detect health; a bigger timeout just delays the error.',
  },
  {
    domain: 'DNS / Load Balancing', icon: '⚖️',
    q: 'What does a CNAME record do?',
    options: [
      'Aliases one hostname to another (which is then resolved to an IP)',
      'Maps a hostname directly to an IPv4 address',
      'Specifies the mail server for a domain',
      'Delegates a subdomain to other nameservers',
    ],
    answer: 0,
    explanation: 'A CNAME points a name at another canonical name (e.g. www → app.example.com), and resolution continues from there. A/AAAA map to IPs, MX to mail servers, NS delegates. Note: a zone apex generally can’t be a CNAME.',
  },
];

const MOTIVATIONAL_QUOTES = [
  'Every senior engineer was once a beginner who refused to give up.',
  'Incidents don’t make you — how you respond to them does.',
  'The best time to learn DevOps was yesterday. The second best is now.',
  'Production is the best teacher. This is just the safe rehearsal.',
  'You can’t automate what you don’t understand. You’re building that understanding.',
  'Great engineers aren’t fearless — they’re prepared. Keep going.',
  'Ship it, break it, fix it, learn it. That’s the loop.',
  'Every command you master is one less 3 a.m. page in your future.',
];

/** Fisher–Yates shuffle (non-mutating). */
function _shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const _SEEN_KEY = 'opsbreaker-guest-seen';

function _loadSeen() {
  try { return JSON.parse(localStorage.getItem(_SEEN_KEY)) || []; } catch { return []; }
}
function _saveSeen(keys) {
  try { localStorage.setItem(_SEEN_KEY, JSON.stringify(keys)); } catch {}
}
// A question's stable identity (used to avoid repeating across refreshes).
function _qKey(q) { return q.q; }

/**
 * Pick `count` questions spread across domains, preferring questions this
 * device hasn't seen recently (anti-repeat), then shuffle. Each question's
 * options are shuffled too (answer index tracked).
 */
function pickGuestQuiz(count = 10) {
  const seen = new Set(_loadSeen());

  const byDomain = {};
  for (const q of GUEST_QUIZ_POOL) (byDomain[q.domain] ||= []).push(q);

  const domains = _shuffle(Object.keys(byDomain));
  // Within each domain: unseen first (shuffled), then seen (shuffled).
  const buckets = domains.map((d) => {
    const items = byDomain[d];
    const unseen = _shuffle(items.filter((q) => !seen.has(_qKey(q))));
    const already = _shuffle(items.filter((q) => seen.has(_qKey(q))));
    return unseen.concat(already);
  });

  const chosen = [];
  let round = 0;
  while (chosen.length < count) {
    let added = false;
    for (const bucket of buckets) {
      if (bucket[round]) {
        chosen.push(bucket[round]);
        added = true;
        if (chosen.length >= count) break;
      }
    }
    if (!added) break;
    round++;
  }

  const final = _shuffle(chosen).slice(0, count);

  // Record what we showed. Keep the seen list capped so at least `count`
  // questions remain fresh for the next round (guarantees rotation).
  const cap = Math.max(0, GUEST_QUIZ_POOL.length - count);
  const merged = _loadSeen().concat(final.map(_qKey));
  _saveSeen(merged.slice(-cap));

  return final.map((q) => {
    const idxs = _shuffle(q.options.map((_, i) => i));
    return {
      domain: q.domain,
      icon: q.icon,
      q: q.q,
      options: idxs.map((i) => q.options[i]),
      answer: idxs.indexOf(q.answer),
      explanation: q.explanation,
    };
  });
}

function randomMotivationalQuote() {
  return MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
}

if (typeof window !== 'undefined') {
  window.GUEST_QUIZ_POOL = GUEST_QUIZ_POOL;
  window.pickGuestQuiz = pickGuestQuiz;
  window.randomMotivationalQuote = randomMotivationalQuote;
}
