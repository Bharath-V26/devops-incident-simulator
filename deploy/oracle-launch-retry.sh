#!/usr/bin/env bash
# Grind Oracle Always-Free capacity until a VM launches, then stop.
#
# Why this is shaped the way it is:
#   * Always Free resources exist ONLY in your account's home region, which is
#     fixed at signup. There is no "try another region" — don't bother.
#   * Mumbai (ap-mumbai-1) is a SINGLE-AD region, so there is no second AD
#     either. What you *can* vary is the FAULT DOMAIN (FD-1/2/3) inside it.
#   * Capacity is granted per (shape, size). A 4-OCPU A1 ask fails far more
#     often than a 1-OCPU ask, so we walk a ladder from big to small.
#   * VM.Standard.E2.1.Micro (x86, 1 OCPU / 1GB) is also Always Free and is
#     almost never out of capacity. It's the guaranteed floor — see MICRO_AFTER.
#
# Prereqs: OCI CLI installed + `oci setup config` done + API key uploaded.
#
# Usage:
#   chmod +x deploy/oracle-launch-retry.sh
#   ./deploy/oracle-launch-retry.sh
#
# Common overrides:
#   SSH_PUB=./ssh-key-2026-07-27.key.pub ./deploy/oracle-launch-retry.sh
#   MICRO_AFTER=0 ./deploy/oracle-launch-retry.sh      # A1 only, never fall back
#   MICRO_AFTER=1 ./deploy/oracle-launch-retry.sh      # grab a micro almost immediately
set -euo pipefail

# ---- tunables ----
DISPLAY_NAME="${DISPLAY_NAME:-Ops-Breaker}"
SLEEP_SECS="${SLEEP_SECS:-60}"        # base wait between rounds
OS_NAME="${OS_NAME:-Canonical Ubuntu}"
OS_VER="${OS_VER:-24.04}"

# A1 sizes to try, biggest first: "OCPUS:MEM_GB". Always-Free ceiling is 4/24.
A1_LADDER="${A1_LADDER:-4:24 2:12 1:6}"

# After this many full rounds with no A1 capacity, also try the x86 micro each
# round. 0 disables the fallback entirely.
MICRO_AFTER="${MICRO_AFTER:-6}"

A1_SHAPE="VM.Standard.A1.Flex"
MICRO_SHAPE="VM.Standard.E2.1.Micro"

command -v oci >/dev/null || { echo "ERROR: oci CLI not found. Install it first."; exit 1; }

# ---- ssh key ----
# Default to whatever is actually on this machine rather than assuming id_rsa.
if [ -z "${SSH_PUB:-}" ]; then
  for cand in "$HOME/.ssh/id_ed25519.pub" "$HOME/.ssh/id_rsa.pub"; do
    [ -f "$cand" ] && SSH_PUB="$cand" && break
  done
fi
[ -n "${SSH_PUB:-}" ] && [ -f "$SSH_PUB" ] || {
  echo "ERROR: no SSH public key found. Set SSH_PUB=/path/to/key.pub"
  echo "       (you have Oracle-downloaded keys in the repo root, e.g. ./ssh-key-2026-07-27.key.pub)"
  exit 1; }
SSH_KEY_CONTENT="$(tr -d '\n' < "$SSH_PUB")"
echo "→ ssh key: $SSH_PUB"

# ---- auto-detect OCIDs (override via env if needed) ----
COMPARTMENT_ID="${COMPARTMENT_ID:-$(grep -E '^tenancy' "${HOME}/.oci/config" | head -1 | cut -d= -f2 | tr -d ' ')}"
[ -n "$COMPARTMENT_ID" ] || { echo "ERROR: could not read tenancy from ~/.oci/config (set COMPARTMENT_ID=...)"; exit 1; }
echo "→ compartment: $COMPARTMENT_ID"

AD="${AD:-$(oci iam availability-domain list --compartment-id "$COMPARTMENT_ID" \
  --query 'data[0].name' --raw-output)}"
echo "→ availability-domain: $AD"

# Fault domains inside that AD — rotating these is the only spatial lever we have.
# NB: the API returns "FAULT-DOMAIN-1", not "FD-1". Passing the short form gets
# you a 400 InvalidParameter, not a capacity answer — don't "simplify" these.
mapfile -t FAULT_DOMAINS < <(oci iam fault-domain list \
  --compartment-id "$COMPARTMENT_ID" --availability-domain "$AD" \
  --query 'data[].name' --raw-output 2>/dev/null | tr -d '[],"' | tr ' ' '\n' | grep -E '^FAULT-DOMAIN-' || true)
[ "${#FAULT_DOMAINS[@]}" -gt 0 ] || FAULT_DOMAINS=("FAULT-DOMAIN-1" "FAULT-DOMAIN-2" "FAULT-DOMAIN-3")
echo "→ fault domains: ${FAULT_DOMAINS[*]}"

SUBNET_ID="${SUBNET_ID:-$(oci network subnet list --compartment-id "$COMPARTMENT_ID" \
  --query 'data[0].id' --raw-output)}"
[ -n "$SUBNET_ID" ] && [ "$SUBNET_ID" != "null" ] || {
  echo "ERROR: no subnet found. Create your VCN/subnet in the console first, or set SUBNET_ID=..."; exit 1; }
echo "→ subnet: $SUBNET_ID"

# Images are architecture-specific: A1 is ARM, E2.1.Micro is x86.
lookup_image() {
  oci compute image list --compartment-id "$COMPARTMENT_ID" \
    --operating-system "$OS_NAME" --operating-system-version "$OS_VER" \
    --shape "$1" --sort-by TIMECREATED --sort-order DESC \
    --query 'data[0].id' --raw-output 2>/dev/null
}
A1_IMAGE="${A1_IMAGE:-$(lookup_image "$A1_SHAPE")}"
[ -n "$A1_IMAGE" ] && [ "$A1_IMAGE" != "null" ] || {
  echo "ERROR: no $OS_NAME $OS_VER image for $A1_SHAPE (set A1_IMAGE=...)"; exit 1; }
echo "→ arm image:  $A1_IMAGE"

MICRO_IMAGE=""
if [ "$MICRO_AFTER" != "0" ]; then
  MICRO_IMAGE="${MICRO_IMAGE:-$(lookup_image "$MICRO_SHAPE")}"
  echo "→ x86 image:  ${MICRO_IMAGE:-<none found, micro fallback disabled>}"
fi

# ---- launch one attempt; echoes oci output, returns its exit code ----
try_launch() {
  local shape="$1" image="$2" fd="$3" shape_args=()
  if [ -n "${4:-}" ]; then
    shape_args=(--shape-config "{\"ocpus\":${4},\"memoryInGBs\":${5}}")
  fi
  oci compute instance launch \
    --availability-domain "$AD" \
    --fault-domain "$fd" \
    --compartment-id "$COMPARTMENT_ID" \
    --shape "$shape" \
    "${shape_args[@]}" \
    --image-id "$image" \
    --subnet-id "$SUBNET_ID" \
    --assign-public-ip true \
    --display-name "$DISPLAY_NAME" \
    --metadata "{\"ssh_authorized_keys\":\"$SSH_KEY_CONTENT\"}" \
    --wait-for-state RUNNING 2>&1
}

succeed() {
  local out="$1"
  local ocid
  ocid=$(echo "$out" | grep -oE 'ocid1\.instance\.[a-z0-9.-]+' | head -1)
  echo
  echo "✅ SUCCESS — instance is RUNNING."
  echo "   $ocid"
  if [ -n "$ocid" ]; then
    echo
    echo "Public IP:"
    oci compute instance list-vnics --instance-id "$ocid" \
      --query 'data[0]."public-ip"' --raw-output 2>/dev/null || \
      echo "  (query it with: oci compute instance list-vnics --instance-id $ocid)"
  fi
  echo
  echo "Next: docs/deploy.md Part 1 step 1.3 — open ports 80/443 in the subnet"
  echo "      Security List AND on the VM itself (Ubuntu on Oracle blocks them)."
  exit 0
}

echo
echo "Ladder: $A1_LADDER   (then $MICRO_SHAPE after $MICRO_AFTER dry rounds)"
echo "Retrying every ~${SLEEP_SECS}s. Ctrl-C to stop."
echo

round=0
while true; do
  round=$((round+1))
  echo "── round $round · $(TZ=Asia/Kolkata date '+%H:%M:%S IST') ──"

  for size in $A1_LADDER; do
    ocpus="${size%%:*}"; mem="${size##*:}"
    for fd in "${FAULT_DOMAINS[@]}"; do
      printf '  A1 %s OCPU / %sGB · %s … ' "$ocpus" "$mem" "$fd"
      if out=$(try_launch "$A1_SHAPE" "$A1_IMAGE" "$fd" "$ocpus" "$mem"); then
        succeed "$out"
      fi

      if echo "$out" | grep -qiE 'Out of (host )?capacity|InternalError.*capacity'; then
        echo "no capacity"
      elif echo "$out" | grep -qiE 'TooManyRequests|429|Rate limit'; then
        echo "rate-limited, backing off 120s"; sleep 120
      elif echo "$out" | grep -qiE 'LimitExceeded|QuotaExceeded'; then
        # Not a capacity problem — you already hold your free allowance.
        echo "LIMIT EXCEEDED"
        echo
        echo "❌ You've hit your Always-Free allowance for this shape — capacity"
        echo "   is not the problem. Check for an existing/stopped instance:"
        echo "     oci compute instance list --compartment-id \$COMPARTMENT_ID \\"
        echo "       --query 'data[].{name:\"display-name\",state:\"lifecycle-state\",shape:shape}' --output table"
        exit 1
      else
        echo "ERROR"
        echo
        echo "❌ Non-capacity error — stopping so you can read it:"
        echo "$out"
        exit 1
      fi
      sleep 2
    done
  done

  if [ "$MICRO_AFTER" != "0" ] && [ -n "$MICRO_IMAGE" ] && [ "$round" -ge "$MICRO_AFTER" ]; then
    for fd in "${FAULT_DOMAINS[@]}"; do
      printf '  micro 1 OCPU / 1GB · %s … ' "$fd"
      if out=$(try_launch "$MICRO_SHAPE" "$MICRO_IMAGE" "$fd"); then
        echo
        echo "⚠️  Got a 1GB E2.1.Micro rather than an A1."
        echo "    Use docker-compose.micro.yml — the default stack will OOM."
        succeed "$out"
      fi
      if echo "$out" | grep -qiE 'Out of (host )?capacity'; then
        echo "no capacity"
      elif echo "$out" | grep -qiE 'LimitExceeded|QuotaExceeded'; then
        echo "limit reached (you may already have 2 micros)"
      else
        echo "error: $(echo "$out" | head -2 | tr '\n' ' ')"
      fi
      sleep 2
    done
  fi

  echo "  … sleeping ${SLEEP_SECS}s"
  sleep "$SLEEP_SECS"
done
