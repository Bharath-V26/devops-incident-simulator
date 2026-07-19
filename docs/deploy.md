# OpsBreaker — Deployment Runbook (Phase 1 + Play Store)

Cost: **$0** to run (Oracle Always Free + Cloudflare + free/cheap domain) · **$25 one-time** for Google Play.

---

## Part 1 — Host it (free, HTTPS)

### 1. Create the server (Oracle Cloud Always Free)
1. Sign up at cloud.oracle.com (free; needs a card for verification, not charged).
2. Create a **Compute instance**:
   - Shape: **Ampere A1 (ARM)** — Always Free (e.g. 2 OCPU / 12 GB). If "out of capacity", retry or pick another Availability Domain.
   - Image: **Ubuntu 22.04/24.04**.
   - Download the SSH key.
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
