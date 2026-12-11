# Backend hosting

**The backend no longer runs on Render.** It runs on a Vultr instance in
Mumbai at `https://api.aarkfusion.com`.

See [`../deploy/README.md`](../deploy/README.md) for the runbook: creating the
server, provisioning it, TLS, the environment file, and deploying changes.

Why the move: Razorpay's live-key IP allowlist accepts individual addresses
only, and Render egresses from two shared /24 ranges (512 addresses) that it
will not accept in any form. A single instance with one static IPv4 is the
smallest thing that satisfies it.

Day-to-day:

```bash
ssh root@<instance-ip>
bash /opt/aark/aark-website/deploy/deploy.sh   # deploy latest main
journalctl -u aark-backend -f                  # logs
```

Secrets live in `/etc/aark-backend.env` on the server (`root:aark 0640`) and
nowhere else — never in this repository, which is public.
