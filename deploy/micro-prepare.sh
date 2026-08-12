#!/usr/bin/env bash
# One-time prep for a 1GB VM.Standard.E2.1.Micro before the first deploy.
#
# Without swap, `docker compose build` of the node server reliably gets
# OOM-killed on 1GB (npm install + tsc peak well over the available RAM).
# Run this once on the VM, then `./deploy/deploy.sh --micro`.
set -euo pipefail

SWAP_GB="${SWAP_GB:-2}"
SWAPFILE="${SWAPFILE:-/swapfile}"

[ "$(id -u)" = "0" ] || { echo "Run with sudo: sudo ./deploy/micro-prepare.sh"; exit 1; }

echo "==> Memory before:"
free -h

if swapon --show | grep -q "$SWAPFILE"; then
  echo "==> $SWAPFILE already active, skipping creation."
else
  echo "==> Creating ${SWAP_GB}G swap at $SWAPFILE ..."
  fallocate -l "${SWAP_GB}G" "$SWAPFILE" 2>/dev/null || \
    dd if=/dev/zero of="$SWAPFILE" bs=1M count=$((SWAP_GB*1024)) status=progress
  chmod 600 "$SWAPFILE"
  mkswap "$SWAPFILE"
  swapon "$SWAPFILE"
  grep -q "^${SWAPFILE} " /etc/fstab || echo "$SWAPFILE none swap sw 0 0" >> /etc/fstab
fi

# Swap is a build-time safety net, not a place we want Postgres living.
# Low swappiness keeps hot pages in RAM until there's real pressure.
echo "==> Tuning vm.swappiness=10, vfs_cache_pressure=50"
sysctl -w vm.swappiness=10 >/dev/null
sysctl -w vm.vfs_cache_pressure=50 >/dev/null
cat > /etc/sysctl.d/99-opsbreaker-micro.conf <<'EOF'
vm.swappiness=10
vm.vfs_cache_pressure=50
EOF

echo "==> Memory after:"
free -h

echo
echo "Done. Now run:  ./deploy/deploy.sh --micro"
