# machine4.me go-live runbook

For the guided cross-platform completion and release process, start with
[JDH Productions platform completion wizard](JDH-PRODUCTION-COMPLETION-WIZARD.md).

## Current operation (2026-12-17)

The steps below are a **historical launch record**, not instructions to repeat.
Do not replace MX or SPF records with Cloudflare Email Routing based on that
record. Public DNS now advertises MXroute for `machine4.me`, `3dprint4.me`,
and `jdhpro.com`; the MXroute mailbox and forwarding configuration has not
been verified here. Preserve existing DNS and mail settings while investigating.

The machine4 site still directs customers to `hello@machine4.me`; its online
estimate endpoint is disabled, and private intake is not live. An MX lookup
does not establish that the address exists or reaches an operator. From an
independent mailbox, send a clearly labeled test to that address and confirm
receipt at the intended destination, including spam or quarantine. Verify
the configured mailbox or forward and any reply path in the mail provider.
Record the result privately; do not send customer information as a test.

Run `node scripts/verify-machine4-live.mjs` for read-only DNS, website, and
security-header checks. It rejects null MX and multiple SPF records but does
not verify mailbox delivery, SPF authorization for a particular sender, DKIM,
DMARC, or alerting. A passing result is not end-to-end mail acceptance.
The shared machine4 database migration and brand write flag must be confirmed
using [the migration runbook](MACHINE4-MIGRATION-RUNBOOK.md) before enabling
machine4 intake; the existing 3dprint4.me workflow remains independent.

The integration checkpoint adds a proposed shared **inquiry** entry (not a
machine4 project/order or estimate) on 3dprint4.me. It is not evidence that
the entry or link is deployed. Release the API, operator shell and 3dprint4.me
site first, verify the `/?ask=machine4` flow with a labeled synthetic inquiry,
private file, owner email, work inbox and Home Assistant alert, then deploy the
machine4 link. Confirm local/offline recovery and the existing email alternative
separately. Do not claim end-to-end live readiness from source tests. This
inquiry route does not write a machine4 `service_requests` row; migration 021
and the brand write gate remain mandatory before a fabrication-specific project
intake is enabled.

## Historical launch instructions (2026-12-07; do not repeat)

Do these in order. Each step says how to confirm it worked. The end state: `https://machine4.me` serves the landing page from `sites/machine4me`, `hello@machine4.me` reaches your inbox, and jdhpro links to a live site.

## 0. Before anything: merge this branch to `main`

Linking the repo in Vercel deploys the production branch (`main`). The landing site lives in `sites/machine4me`, so this change must be on `main` first or the first build fails with "root directory does not exist". This branch carries only the landing site and its test, so it can merge without waiting on the larger machine4 PR.

## 1. Add the zone to Cloudflare

1. Cloudflare dashboard > Add a site > `machine4.me` (same plan as 3dprint4.me).
2. When asked, let Cloudflare import existing records, then delete the Namecheap parking records: the `A` record `162.255.119.130` and any URL redirect / `parkingpage` CNAME.
   Note: the domain currently has **Namecheap email-forwarding records** (MX `eforward1-5.registrar-servers.com` and an SPF `include:spf.efwd.registrar-servers.com`). If you import them, they conflict with Cloudflare Email Routing (step 4). Pick one: delete them and use Cloudflare Email Routing (recommended, matches 3dprint4.me), or keep them and skip step 4. Check Namecheap > Domain > Email Forwarding first to see whether any forward is already set up.
3. Add the site records, **DNS only (grey cloud)**, not proxied, so Vercel can issue its certificate:

   | Type | Name | Value |
   |---|---|---|
   | A | `@` | `216.198.79.1` |
   | CNAME | `www` | `cname.vercel-dns.com` |

4. Email > Email Routing > enable. Cloudflare adds the MX and SPF records. Add a route `hello@machine4.me` to your own inbox and confirm the verification email.
5. Cloudflare shows two nameservers (`something.ns.cloudflare.com`). Keep that page open.

## 2. Switch the nameservers at Namecheap

Namecheap > Domain List > `machine4.me` > Manage > Nameservers > **Custom DNS**, and enter the two Cloudflare nameservers. Propagation is usually minutes, sometimes hours.

## 3. Link the repo in Vercel

Vercel > project `machine4me` > Settings > Git > Connect `JerrettDavis/3dprint4me`. Production branch `main`. The project is already set to root directory `sites/machine4me`, no build command, output `public`. Then redeploy. The domain `machine4.me` is already attached to the project.

## 4. Verify everything with one command

```
node scripts/verify-machine4-live.mjs
```

It checks Cloudflare nameservers, the A and www records, MX and SPF, HTTPS 200 on the apex and `www`, the security headers, and that the page is the machine4.me landing page rather than a parking page. It exits 0 only if all pass. Re-run it until it does. Before step 1 it fails on purpose (the domain is still on Namecheap parking).

Send a test email to `hello@machine4.me` from another address to confirm mail arrives.

## 5. Only then: merge the jdhpro PR

JDHPro #128 adds footer links to `https://machine4.me`. Merge it **after** step 4 passes, or jdhpro will link visitors to a parking page.

## 6. Afterwards

- Merge or review the larger machine4 PR (3dprint4me #109): brand layer, estimate engine, validation, operations data and generators. None of it is deployed by this runbook.
- Intake is email-only until an intake architecture is chosen (`api/` is at the 12-function limit; see `docs/MACHINE4-EXPANSION.md`).

## Defaults I chose while you were away

- The landing page quote link is `mailto:hello@machine4.me`, so step 1.4 (Email Routing) is what keeps customer requests from bouncing.
- The "XTool O1" is not mentioned on the public site: I could not verify that model exists.

## Status (2026-12-07 evening): live

- DNS, email routing and the production deployment are done. `https://machine4.me` serves the landing site; `www` redirects to the apex (308). `node scripts/verify-machine4-live.mjs` passes (exit 0).
- **The deployment was made with the Vercel CLI from a staged copy of `sites/machine4me`, not from git.** The project is not linked to the repository yet.
- The nameserver check can flap for up to ~48 hours after a delegation change because individual public-resolver nodes keep the old NS records cached. Re-run it; it does not mean DNS is broken.
- **Before linking the repo:** merge #111 first. The project deploys `main`, and `sites/machine4me` is not on `main` until #111 merges, so a Git-triggered production build would fail ("root directory does not exist"). The existing deployment keeps serving if that happens, but fix the order.
- Email: `hello@machine4.me` forwards to `mxjerrett@gmail.com` via Cloudflare Email Routing. Send a test message from another address to confirm.
