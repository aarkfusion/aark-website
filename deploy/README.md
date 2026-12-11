# Moving the AARK backend to its own server

Why: Razorpay's live-key IP allowlist accepts individual addresses only. Render
egresses from two shared /24 ranges (512 addresses), which Razorpay will not
take in CIDR, dash-range or comma-list form. A single server with one static
IPv4 is the smallest thing that satisfies it.

**Target: Vultr Cloud Compute, Mumbai.**

Why not the others:

- **DigitalOcean** blocks outbound SMTP on ports 25, 465 **and** 587 on every
  droplet, including through a reserved IP. That silently kills every order
  email, since `send_email` relays through Gmail.
- **AWS Lightsail** was the first choice and would work — AWS blocks only
  port 25 — but the new AWS account would not activate: Lightsail was still
  redirecting to the signup page a week after the account was upgraded to the
  paid plan, with billing pages failing to load too.
- **Vultr** blocks only port 25 and documents 465/587 as usable through an
  external provider, so Gmail keeps working. Mumbai region, close to the
  customer base.

Nothing in this kit is provider-specific. It is Ubuntu, nginx, systemd and
certbot; if Vultr ever has to be abandoned too, the same scripts run anywhere.

## Before you start

Have ready:

- The current Render environment variables. Copy them out of the Render
  dashboard. They go into `/etc/aark-backend.env` on the server and **never**
  into git — this repository is public.
- Access to wherever `aarkfusion.com` DNS is managed.

## 1. Create the instance

Vultr → Deploy → Cloud Compute:

| Setting | Value |
|---|---|
| Type | Cloud Compute — Shared CPU |
| Plan line | **High Performance AMD** ($6/mo, NVMe) or **Regular Performance** ($5/mo) |
| Size | **1 vCPU / 1 GB RAM** |
| Location | **Mumbai** |
| OS | **Ubuntu 24.04 LTS x64** |
| SSH key | add yours — do not use password auth |
| Hostname / label | `aark-backend` |

Two traps:

- **Do not pick the $2.50 plan.** It is IPv6-only. Razorpay needs a stable
  IPv4 to allowlist, and Gmail's SMTP is reached over IPv4.
- **Skip the extras.** Auto-backups, DDoS protection and IPv6 are not needed;
  the server holds no state worth backing up (see Notes).

The instance's public IPv4 is attached for its lifetime. **That single address
is what goes into Razorpay.** Write it down.

Unlike Lightsail, Vultr does not put a cloud firewall in front of the instance
by default, so the `ufw` rules `provision.sh` sets are sufficient. If you do
attach a Vultr Firewall later, it must allow 22, 80 and 443.

## 2. Point DNS at it

Add an **A record**: `api` → the instance's IPv4.

Confirm before continuing, because the TLS step depends on it:

```bash
dig +short api.aarkfusion.com
```

## 3. Provision the server

SSH in as root, then:

```bash
git clone --depth 1 https://github.com/aarkfusion/aark-website.git /tmp/aark
DOMAIN=api.aarkfusion.com bash /tmp/aark/deploy/provision.sh
```

> The repository is public, so the clone needs no credentials. If it is ever
> made private, create a read-only **deploy key** in the repo's settings, add
> it as `/root/.ssh/id_ed25519`, and run provision.sh with
> `REPO_URL=git@github.com:aarkfusion/aark-website.git`.

The script installs Python, nginx, certbot, ufw, fail2ban and automatic
security updates; adds 1 GB of swap; creates an unprivileged `aark` user;
builds the virtualenv; installs the systemd service; and **preflights outbound
SMTP**. It is safe to re-run.

**Watch for the SMTP check near the end.** If it warns that the relay is
unreachable, stop and deal with it before going live — order emails would fail
silently. Fixes, in order of preference: open a Vultr support ticket, or point
`SMTP_HOST`/`SMTP_PORT` at a relay on port 2525 (Brevo, Resend, SMTP2GO).

## 4. Fill in the secrets

```bash
nano /etc/aark-backend.env      # from the Render dashboard
systemctl restart aark-backend
curl -s localhost:5000/ && echo
```

That file is `root:aark 0640`. Razorpay keys, the Gmail app password and the
GitHub token live there and nowhere else — not in the repo, not in a chat.

## 5. TLS

```bash
certbot --nginx -d api.aarkfusion.com --redirect \
        --agree-tos -m aark.fusion@gmail.com
curl -s https://api.aarkfusion.com/payment-config
```

certbot installs its own renewal timer; nothing further to do.

## 6. Send a real test email

Before cutting the site over, prove email works end to end — the SMTP
preflight only checks that the port opens, not that Gmail accepts the login.
Submit the contact form against the new host:

```bash
curl -s -X POST https://api.aarkfusion.com/contact \
  -H 'Content-Type: application/json' \
  --data '{"name":"Server move test","email":"you@example.com","message":"Testing the new host"}'
```

Check the owner inbox. If nothing arrives, check `journalctl -u aark-backend`.

## 7. Cut the site over

With the backend answering and email proven, three files still point at the
old Render host and need changing in one commit:

| File | What |
|---|---|
| `checkout.html` | `API_BASE` |
| `admin.html` | `BACKEND` |
| `assets/js/config.js` | `BACKEND_URL` |

Tests reference it too (`tests/unit/test_aark.py`,
`tests/e2e/test-checkout-razorpay.mjs`). Ask Claude to do this — it is a
mechanical change but the tests assert on the value.

## 8. Razorpay

Only now, with the backend answering on its final address:

1. Settings → Webhooks → point at `https://api.aarkfusion.com/razorpay-webhook`
   (events: `order.paid`, `payment.captured`, `payment.failed`).
2. Generate **live** keys, with the allowlist set to the single instance IPv4.
3. Put the live key id, secret and webhook secret into
   `/etc/aark-backend.env` and restart.
4. Place one real order and refund it.

## 9. Turn Render off

Leave it running until a real order has succeeded end to end on the new box.
Then delete the Render service, so you are not paying for both.

## Day-to-day

```bash
bash /opt/aark/aark-website/deploy/deploy.sh   # deploy latest main
journalctl -u aark-backend -f                  # follow logs
systemctl status aark-backend                  # state
```

`deploy.sh` rolls back to the previous commit and restarts if the new one
fails to come up.

Worth enabling: Vultr → your instance → Alerts, or a free external monitor
(UptimeRobot, Better Stack) hitting `https://api.aarkfusion.com/` every few
minutes, emailed to the owner. A single instance has no failover, so you want
to hear about it from a monitor rather than from a customer.

## Notes

- **One gunicorn worker, by design.** Razorpay fulfilment is de-duplicated
  through an in-process set, so `/verify-payment` and `/razorpay-webhook` must
  be served by the same process. Raising `--workers` can double-fulfil an
  order — two confirmation emails, two stock deductions. Add threads, not
  workers.
- **Nothing is stored on the server.** Stock and the sales log are written to
  GitHub through the API, so the instance is disposable: rebuild it, re-run
  provision.sh, restore `/etc/aark-backend.env`. The one cost of a rebuild is
  a new IP, which means updating the Razorpay allowlist.
- **`/etc/aark-backend.env` is the only irreplaceable thing on the box.** Keep
  a copy in a password manager.
- **CORS is still wide open** (`CORS(app)` in `backend/app.py`). Worth scoping
  to `https://aarkfusion.com` as a follow-up; it is not part of this move.
