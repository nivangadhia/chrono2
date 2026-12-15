#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# BCA Chrono — Free Cloud VM Setup (Google Cloud Always Free e2-micro)
# Sets up a persistent Chrome profile + systemd timer running every 2 minutes
# during school hours (Mon-Fri 06:30-16:45 ET) on a single static IP.
# ==============================================================================

REPO_DIR="${HOME}/chrono2"
PROFILE_DIR="${HOME}/chrono-chrome-profile"
VENV_DIR="${REPO_DIR}/.venv"

echo "=== 1. Adding 2GB swap (keeps e2-micro 1GB RAM rock solid for Chromium) ==="
if ! swapon --show | grep -q '/swapfile'; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "=== 2. Installing system packages ==="
sudo apt-get update -y
sudo apt-get install -y python3 python3-venv python3-pip git tzdata
sudo timedatectl set-timezone America/New_York || true

echo "=== 3. Setting up Python venv & Playwright Chromium ==="
cd "${REPO_DIR}"
python3 -m venv "${VENV_DIR}"
"${VENV_DIR}/bin/pip" install --upgrade pip
"${VENV_DIR}/bin/pip" install -r sync/requirements.txt
"${VENV_DIR}/bin/playwright" install chromium
sudo "${VENV_DIR}/bin/playwright" install-deps chromium

mkdir -p "${PROFILE_DIR}"

echo "=== 4. Installing systemd service & 2-minute school-hours timer ==="
sudo tee /etc/systemd/system/chrono-sync.service >/dev/null <<EOF
[Unit]
Description=BCA Chrono Faculty Absence Sync
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User=${USER}
WorkingDirectory=${REPO_DIR}
Environment=CHROME_USER_DATA_DIR=${PROFILE_DIR}
Environment=CHROME_STATE_PATH=${REPO_DIR}/chrome_state.json
Environment=FIREBASE_SERVICE_ACCOUNT_PATH=${REPO_DIR}/firebase-service-account.json
ExecStart=${VENV_DIR}/bin/python ${REPO_DIR}/sync/chrono_absence_sync.py --once
EOF

sudo tee /etc/systemd/system/chrono-sync.timer >/dev/null <<EOF
[Unit]
Description=Run BCA Chrono Absence Sync every 2 minutes during school hours (Mon-Fri)

[Timer]
OnCalendar=Mon..Fri 06..16:00/2:00
Persistent=true
RandomizedDelaySec=10

[Install]
WantedBy=timers.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now chrono-sync.timer

echo ""
echo "======================================================================"
echo "  VM Setup Complete!"
echo "======================================================================"
echo "Next:"
echo "  1. Copy firebase-service-account.json and chrome_state.json into ${REPO_DIR}/"
echo "  2. Test once: CHROME_USER_DATA_DIR=${PROFILE_DIR} ${VENV_DIR}/bin/python ${REPO_DIR}/sync/chrono_absence_sync.py --once --force"
echo "  3. Check logs: journalctl -u chrono-sync.service -n 30 --no-pager"
echo "======================================================================"
