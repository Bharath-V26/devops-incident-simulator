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
