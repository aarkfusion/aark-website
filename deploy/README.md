# Moving the AARK backend to its own server

Why: Razorpay's live-key IP allowlist accepts only individual addresses. Render
egresses from two shared /24 ranges (512 addresses), which Razorpay will not
take in CIDR, dash-range or comma-list form. A single server with one static IP
is the smallest thing that satisfies it.

**Target: AWS Lightsail, Mumbai (ap-south-1).** Chosen over DigitalOcean for one
reason: DigitalOcean blocks outbound SMTP on ports 25, 465 *and* 587 on every
droplet, which would silently kill every order email. AWS blocks only port 25,
so `smtp.gmail.com:465` keeps working unchanged.

## Before you start

Have ready:

- The current Render environment variables. Copy them out of the Render
  dashboard into `deploy/env.template` **locally, never into git**. This is the
  only thing on the server that cannot be rebuilt from the repository.
- Access to wherever `aarkfusion.com` DNS is managed.

## 1. Create the instance

Lightsail → Create instance:

| Setting | Value |
|---|---|
| Region | Mumbai, ap-south-1 |
| Platform | Linux/Unix |
| Blueprint | OS Only → **Ubuntu 24.04 LTS** |
| Plan | $5/mo (1 GB RAM, 2 vCPU) — the $3.50 512 MB tier works but is tight |
| Name | `aark-backend` |

Then, **before anything else**:

1. **Networking → Static IP → attach one.** Without this the public IP changes
   whenever the instance is stopped, and Razorpay's allowlist would go stale.
   A static IP is free while it is attached to a running instance.
2. **Networking → Firewall → add HTTP (80) and HTTPS (443).** The Lightsail
   firewall sits in front of `ufw`; opening only `ufw` is not enough.

Write the static IP down. That single address is what goes into Razorpay.

## 2. Point DNS at it

Add an **A record**: `api` → the static IP. (Not a CNAME — this is now an IP,
not another host's name.)

Confirm before continuing, because the TLS step depends on it:

```bash
dig +short api.aarkfusion.com
```

## 3. Provision the server

SSH in (Lightsail → Connect, or your own key), then:

```bash
git clone --depth 1 https://github.com/aarkfusion/aark-website.git /tmp/aark
sudo DOMAIN=api.aarkfusion.com bash /tmp/aark/deploy/provision.sh
```

> The repository is public, so the clone needs no credentials. If it is ever
> made private, create a read-only **deploy key** in the repo's settings, add
> it as `/root/.ssh/id_ed25519`, and run provision.sh with
> `REPO_URL=git@github.com:aarkfusion/aark-website.git`.

The script installs Python, nginx, certbot, ufw, fail2ban and automatic
security updates; adds 1 GB of swap; creates an unprivileged `aark` user;
builds the virtualenv; and installs the systemd service. It is safe to re-run.

## 4. Fill in the secrets

```bash
sudo nano /etc/aark-backend.env      # from the Render dashboard
sudo systemctl restart aark-backend
curl -s localhost:5000/ && echo
```

That file is `root:aark 0640`. Razorpay keys, the Gmail app password and the
GitHub token live there and nowhere else — not in the repo, not in a chat.

## 5. TLS

```bash
sudo certbot --nginx -d api.aarkfusion.com --redirect \
     --agree-tos -m aark.fusion@gmail.com
curl -s https://api.aarkfusion.com/payment-config
```

certbot installs its own renewal timer; nothing further to do.

## 6. Cut the site over

With `https://api.aarkfusion.com` answering, three files still point at the old
Render host and need changing in one commit:

| File | What |
|---|---|
| `checkout.html` | `API_BASE` |
| `admin.html` | `BACKEND` |
| `assets/js/config.js` | `BACKEND_URL` |

Tests reference it too (`tests/unit/test_aark.py`,
`tests/e2e/test-checkout-razorpay.mjs`). Ask Claude to do this — it is a
mechanical change but the tests assert on the value.

## 7. Razorpay

Only now, with the backend answering on its final address:

1. Settings → Webhooks → point at `https://api.aarkfusion.com/razorpay-webhook`
   (events: `order.paid`, `payment.captured`, `payment.failed`).
2. Generate **live** keys, with the allowlist set to the single static IP.
3. Put the live key id, secret and webhook secret into
   `/etc/aark-backend.env` and restart.
4. Place one real order and refund it.

## 8. Turn Render off

Leave it running until a real order has succeeded end to end on the new box.
Then delete the Render service, so you are not paying for both.

## Day-to-day

```bash
sudo bash /opt/aark/aark-website/deploy/deploy.sh   # deploy latest main
sudo journalctl -u aark-backend -f                  # follow logs
sudo systemctl status aark-backend                  # state
```

`deploy.sh` rolls back to the previous commit and restarts if the new one fails
to come up.

Worth enabling: Lightsail → Metrics → alarms on instance CPU and status check,
emailed to the owner. A single instance has no failover, so you want to hear
about it from AWS rather than from a customer.

## Notes

- **One gunicorn worker, by design.** Razorpay fulfilment is de-duplicated
  through an in-process set, so `/verify-payment` and `/razorpay-webhook` must
  be served by the same process. Raising `--workers` can double-fulfil an
  order. Add threads, not workers.
- **Nothing is stored on the server.** Stock and the sales log are written to
  GitHub through the API, so the instance is disposable: rebuild it, re-run
  provision.sh, restore `/etc/aark-backend.env`. The one cost of a rebuild is a
  new IP, which means updating the Razorpay allowlist — so keep the static IP.
- **CORS is still wide open** (`CORS(app)` in `backend/app.py`). Worth scoping
  to `https://aarkfusion.com` as a follow-up; it is not part of this move.
