#!/usr/bin/env bash
#
# Ship the latest main to the server. Run on the server:
#   sudo bash /opt/aark/aark-website/deploy/deploy.sh
#
# Pulls the branch, reinstalls dependencies if they changed, restarts the
# service and fails loudly if the backend does not come back up.

set -euo pipefail

APP_ROOT=/opt/aark
APP_DIR="$APP_ROOT/aark-website"
VENV="$APP_ROOT/venv"
BRANCH="${BRANCH:-main}"
SERVICE=aark-backend
APP_USER=aark

[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo."; exit 1; }

# The working copy is owned by $APP_USER and this runs as root; without this
# git refuses with "detected dubious ownership".
git config --global --get-all safe.directory 2>/dev/null | grep -qx "$APP_DIR" \
    || git config --global --add safe.directory "$APP_DIR"

before=$(git -C "$APP_DIR" rev-parse HEAD)
reqs_before=$(sha256sum "$APP_DIR/backend/requirements.txt" | cut -d' ' -f1)

echo "==> Fetching origin/$BRANCH"
git -C "$APP_DIR" fetch --depth 1 origin "$BRANCH"
git -C "$APP_DIR" reset --hard "origin/$BRANCH"
after=$(git -C "$APP_DIR" rev-parse HEAD)

if [ "$before" = "$after" ]; then
    echo "Already at $(git -C "$APP_DIR" rev-parse --short HEAD) -- nothing to deploy."
    exit 0
fi
echo "$(echo "$before" | cut -c1-7) -> $(echo "$after" | cut -c1-7)"

if [ "$reqs_before" != "$(sha256sum "$APP_DIR/backend/requirements.txt" | cut -d' ' -f1)" ]; then
    echo "==> requirements.txt changed, reinstalling"
    "$VENV/bin/pip" install --quiet -r "$APP_DIR/backend/requirements.txt"
fi

chown -R "$APP_USER:$APP_USER" "$APP_ROOT"

echo "==> Restarting $SERVICE"
systemctl restart "$SERVICE"
sleep 3

if ! systemctl is-active --quiet "$SERVICE"; then
    echo "FAILED to start. Rolling back to $(echo "$before" | cut -c1-7)."
    git -C "$APP_DIR" reset --hard "$before"
    chown -R "$APP_USER:$APP_USER" "$APP_ROOT"
    systemctl restart "$SERVICE"
    journalctl -u "$SERVICE" -n 30 --no-pager
    exit 1
fi

code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 localhost:5000/ || echo 000)
echo "==> Local health check: HTTP $code"
[ "$code" = "200" ] || { echo "Unexpected response; check the logs."; exit 1; }
echo "Deployed."
