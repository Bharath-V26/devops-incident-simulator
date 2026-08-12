# OpsBreaker — Deployment Runbook (Phase 1 + Play Store)

Cost: **$0** to run (Oracle Always Free + Cloudflare + free/cheap domain) · **$25 one-time** for Google Play.

---

## Part 1 — Host it (free, HTTPS)

### 1. Create the server (Oracle Cloud Always Free)
1. Sign up at cloud.oracle.com (free; needs a card for verification, not charged).
2. Create a **Compute instance**:
   - Shape: **Ampere A1 (ARM)** — Always Free (e.g. 2 OCPU / 12 GB).
   - Image: **Ubuntu 22.04/24.04**.
   - Download the SSH key.

#### If you get "Out of capacity" (very common for A1)

What does **not** help, so don't waste time on it:
- **Another region** — Always Free resources only exist in your account's **home
  region**, which is fixed at signup and can't be changed.
- **Another availability domain** — Mumbai (`ap-mumbai-1`) is a single-AD region.

What actually helps, all automated by `deploy/oracle-launch-retry.sh`:
- **Fault domains** (FD-1/2/3) — the only spatial lever inside a single AD.
- **A smaller ask** — capacity is granted per (shape, size); the script walks a
  ladder 4 OCPU/24GB → 2/12 → 1/6.
- **`VM.Standard.E2.1.Micro`** (x86, 1 OCPU / **1 GB**) — also Always Free and
  almost never out of capacity. The script falls back to it after
  `MICRO_AFTER` dry rounds (default 6). See "1GB micro" below.
- **Upgrading to Pay As You Go** — the single biggest lever. It's a billing-mode
  change, not a charge; Always Free resources stay free, but A1 capacity is
  allocated to PAYG accounts far more readily than to trial ones.

```bash
# one-time: install the CLI and authenticate
oci setup config          # then upload the generated public key in the console
                          # (Profile ▸ User settings ▸ API keys ▸ Add API key)

chmod +x deploy/oracle-launch-retry.sh
SSH_PUB=./ssh-key-2026-07-27.key.pub ./deploy/oracle-launch-retry.sh
```
It retries until something launches, then prints the instance OCID and public IP.
`MICRO_AFTER=0` disables the micro fallback (A1 or nothing);
`MICRO_AFTER=1` grabs a micro almost immediately.

#### 1GB micro
If you land an `E2.1.Micro` instead of an A1, the default stack **will OOM** —
Postgres alone takes ~200MB at defaults, and the Docker build needs more RAM
than the box has. On the VM:
```bash
sudo ./deploy/micro-prepare.sh   # 2GB swap + swappiness tuning (once)
./deploy/deploy.sh --micro       # applies docker-compose.micro.yml
```
`docker-compose.micro.yml` caps every service and shrinks Postgres
(`shared_buffers=48MB`, `max_connections=20`) and Redis (`maxmemory=48mb`,
`allkeys-lru`) to fit in ~530MB. It's fine for launch traffic; move to an A1
when one frees up.
3. **Open ports 80 & 443**:
   - Oracle console → the instance's subnet → **Security List** → add Ingress rules for TCP **80** and **443** from `0.0.0.0/0`.
   - On the VM also: `sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT && sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT && sudo netfilter-persistent save` (Ubuntu on Oracle blocks these by default).

### 2. Install Docker
```bash
ssh ubuntu@<SERVER_IP>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker
```

### 3. Get a domain + point DNS
- Free: a `is-a.dev` subdomain (PR to github.com/is-a-dev/register), or
- ~$10/yr: Cloudflare Registrar.
- Add an **A record**: `opsbreaker.<yourdomain>` → `<SERVER_IP>`.
- **Cloudflare tip:** set the record to **DNS only (grey cloud)** first so Caddy can get its Let's Encrypt cert. After it works, you may switch to **Proxied (orange)** with SSL mode **Full (strict)**.

### 4. Deploy
```bash
git clone https://github.com/Bharath-V26/devops-incident-simulator.git
cd devops-incident-simulator
cp .env.example .env
nano .env    # set JWT_SECRET (openssl rand -base64 48), DOMAIN, ACME_EMAIL,
             # POSTGRES_PASSWORD, GOOGLE_CLIENT_ID, CLIENT_ORIGINS=https://<DOMAIN>
./deploy/deploy.sh
```
Wait ~30s for the TLS cert, then verify:
- `https://<DOMAIN>/api/health` → `{"status":"ok"}`
- `https://<DOMAIN>/` → the game

### 5. Update Google OAuth for the real domain
Google Cloud Console → Credentials → your OAuth client → **Authorized JavaScript origins** → add `https://<DOMAIN>`. Also put the same Client ID in `client/index.html` (`OPSBREAKER_GOOGLE_CLIENT_ID`) and `.env` (`GOOGLE_CLIENT_ID`).

### Updating later
```bash
git pull && ./deploy/deploy.sh
```

### Backups (do this once traffic matters)
```bash
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U opsbreaker opsbreaker | gzip > backup-$(date +%F).sql.gz
```
(Later: cron this to Cloudflare R2 / Oracle Object Storage.)

---

## Part 2 — Android app (Play Store, $25 one-time)

Needs Part 1 live first (a TWA points at your HTTPS URL).

### 1. Generate the TWA
```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://<DOMAIN>/manifest.webmanifest
# Use the answers in deploy/twa/twa-manifest.reference.json
#   packageId: dev.opsbreaker.twa   (or com.<you>.opsbreaker)
bubblewrap build       # produces app-release-signed.aab + app-release-signed.apk
```
The first build creates a signing keystore — **back it up** (losing it means you can't update the app).

### 2. Verify domain ownership (Digital Asset Links)
```bash
# Get your signing key's SHA-256 fingerprint:
keytool -list -v -keystore android.keystore -alias android | grep SHA256
```
Paste that fingerprint (and confirm the package name) into
`client/.well-known/assetlinks.json`, then redeploy (`git pull && ./deploy/deploy.sh`).
Check it serves: `https://<DOMAIN>/.well-known/assetlinks.json`.

### 3. Test on your phone
- Quick: `adb install app-release-signed.apk` (or copy the APK to the phone and open it). The address bar should be **hidden** — that proves assetlinks verified.

### 4. Publish
1. Pay the one-time **$25** at play.google.com/console.
2. Create app → upload the **.aab** → fill store listing (use `icons/icon-512.png`, screenshots, description) → start **Internal testing** → add your email as a tester.

> iOS/App Store is deferred ($99/yr and Apple often rejects pure-webview PWAs). Revisit with Capacitor if there's demand.
