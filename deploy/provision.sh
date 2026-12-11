#!/usr/bin/env bash
#
# One-time setup for the AARK backend on a fresh Ubuntu 24.04 server.
# Safe to re-run: every step is idempotent.
#
#   sudo DOMAIN=api.aarkfusion.com bash deploy/provision.sh
#
# Run it AFTER the DNS A record for $DOMAIN points at this machine's static IP,
# otherwise the TLS step at the end cannot complete.

set -euo pipefail

DOMAIN="${DOMAIN:-api.aarkfusion.com}"
REPO_URL="${REPO_URL:-https://github.com/aarkfusion/aark-website.git}"
BRANCH="${BRANCH:-main}"

APP_ROOT=/opt/aark
APP_DIR="$APP_ROOT/aark-website"
VENV="$APP_ROOT/venv"
ENV_FILE=/etc/aark-backend.env
SERVICE=aark-backend
APP_USER=aark

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }

[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo."; exit 1; }

step "Installing packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq \
    python3-venv python3-pip git curl \
    nginx certbot python3-certbot-nginx \
    ufw fail2ban unattended-upgrades

step "Adding swap (helps the 512MB-1GB tiers survive apt and certbot)"
if ! swapon --show --noheadings | grep -q .; then
    fallocate -l 1G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
    swapon /swapfile
    grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
    echo "1GB swap added."
else
    echo "Swap already present, leaving it alone."
fi

step "Creating the $APP_USER service account"
mkdir -p "$APP_ROOT"
id -u "$APP_USER" >/dev/null 2>&1 || \
    useradd --system --home-dir "$APP_ROOT" --shell /usr/sbin/nologin "$APP_USER"

step "Fetching the application code"
# The working copy is owned by $APP_USER but these scripts run as root, so git
# refuses to touch it ("detected dubious ownership") unless it is marked safe.
# Without this, every re-run of provision.sh and every deploy.sh fails.
git config --global --get-all safe.directory 2>/dev/null | grep -qx "$APP_DIR" \
    || git config --global --add safe.directory "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
    git -C "$APP_DIR" remote set-url origin "$REPO_URL"
    git -C "$APP_DIR" fetch --depth 1 origin "$BRANCH"
    git -C "$APP_DIR" reset --hard "origin/$BRANCH"
else
    git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi
echo "At $(git -C "$APP_DIR" rev-parse --short HEAD)"

step "Building the Python environment"
[ -d "$VENV" ] || python3 -m venv "$VENV"
"$VENV/bin/pip" install --quiet --upgrade pip
"$VENV/bin/pip" install --quiet -r "$APP_DIR/backend/requirements.txt"
chown -R "$APP_USER:$APP_USER" "$APP_ROOT"

step "Installing the environment file"
if [ -f "$ENV_FILE" ]; then
    echo "$ENV_FILE already exists -- not touching your secrets."
else
    cp "$APP_DIR/deploy/env.template" "$ENV_FILE"
    echo "Template written to $ENV_FILE -- you must fill it in."
fi
chown "root:$APP_USER" "$ENV_FILE"
chmod 640 "$ENV_FILE"

step "Installing the systemd service"
cp "$APP_DIR/deploy/$SERVICE.service" "/etc/systemd/system/$SERVICE.service"
systemctl daemon-reload
systemctl enable "$SERVICE" >/dev/null

step "Configuring nginx for $DOMAIN"
sed "s/api\.aarkfusion\.com/$DOMAIN/g" "$APP_DIR/deploy/nginx-api.conf" \
    > /etc/nginx/sites-available/aark-api
ln -sf /etc/nginx/sites-available/aark-api /etc/nginx/sites-enabled/aark-api
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

step "Firewall"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp   >/dev/null
ufw allow 443/tcp  >/dev/null
ufw --force enable >/dev/null
ufw status verbose | head -12

step "Automatic security updates and fail2ban"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
CONF
systemctl enable --now unattended-upgrades >/dev/null 2>&1 || true
systemctl enable --now fail2ban >/dev/null 2>&1 || true
echo "Enabled."

step "Checking outbound SMTP before we depend on it"
# This is the check that rules a host in or out. DigitalOcean blocks 25, 465
# and 587 on every droplet; Vultr and AWS block only 25. If the configured
# relay is unreachable, order emails fail silently, so find out now.
_smtp_host=$(grep -E '^SMTP_HOST=' "$ENV_FILE" 2>/dev/null | cut -d= -f2-)
_smtp_port=$(grep -E '^SMTP_PORT=' "$ENV_FILE" 2>/dev/null | cut -d= -f2-)
_smtp_host="${_smtp_host:-smtp.gmail.com}"
_smtp_port="${_smtp_port:-465}"
if timeout 8 bash -c "cat < /dev/null > /dev/tcp/$_smtp_host/$_smtp_port" 2>/dev/null; then
    echo "OK: $_smtp_host:$_smtp_port is reachable -- order emails will send."
else
    echo "WARNING: cannot reach $_smtp_host:$_smtp_port from this server."
    echo "  Outbound SMTP is almost certainly blocked by the provider."
    echo "  Order emails WILL FAIL SILENTLY until this is fixed."
    echo "  Fix: open a provider support ticket, or point SMTP_HOST/SMTP_PORT"
    echo "  at a relay on port 2525 (Brevo, Resend, SMTP2GO) in $ENV_FILE."
fi

step "Starting the service"
if grep -q '^GMAIL_ADDRESS=.\+' "$ENV_FILE"; then
    systemctl restart "$SERVICE"
    sleep 2
    systemctl is-active --quiet "$SERVICE" \
        && echo "$SERVICE is running." \
        || { echo "FAILED. Logs:"; journalctl -u "$SERVICE" -n 30 --no-pager; exit 1; }
else
    echo "Skipped: $ENV_FILE is still blank."
fi

cat <<NEXT

-------------------------------------------------------------------
Done. Remaining steps, in order:

  1. Fill in the secrets:     sudo nano $ENV_FILE
  2. Start the backend:       sudo systemctl restart $SERVICE
  3. Check it locally:        curl -s localhost:5000/ && echo
  4. Open 80 and 443 in the Lightsail console firewall as well --
     ufw alone is not enough, the provider firewall sits in front of it.
  5. Point DNS: A record  $DOMAIN  ->  $(curl -s --max-time 5 ifconfig.me || echo '<this static IP>')
  6. Once DNS resolves, get the certificate:
       sudo certbot --nginx -d $DOMAIN --redirect --agree-tos -m aark.fusion@gmail.com
  7. Verify from outside:     curl -s https://$DOMAIN/payment-config

Logs:    sudo journalctl -u $SERVICE -f
Updates: sudo bash $APP_DIR/deploy/deploy.sh
-------------------------------------------------------------------
NEXT
