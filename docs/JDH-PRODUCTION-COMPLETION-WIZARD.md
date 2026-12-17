# JDH Productions platform completion wizard

Use this runbook with the owner and an agent at the local machine. It covers
`jdhpro.com`, `3dprint4.me`, `machine4.me`, shared ingestion and alerting. It
is a guided release, not evidence that production is already integrated.

## Resume instructions for the next agent

Start with this prompt:

> Read `docs/JDH-PRODUCTION-COMPLETION-WIZARD.md` in the
> `chore/machine4-mail-verification` checkpoint. Recheck the current
> repositories, live services and release state. Guide me one gate at a time,
> wait for my confirmation before production changes, and record only
> non-sensitive evidence. Preserve the existing 3dprint4.me workflows.

Checkpoint location on the originating Windows machine:

```powershell
Set-Location 'G:\git\3dprint4me\.worktrees\jdhpro-integration-checkpoint'
git status --short --branch
git --no-pager log -1 --oneline
```

If that worktree is absent, locate the branch in the repository; fetch it only
if it was pushed. Do not assume a local commit exists on GitHub. Inspect the
current default branch and production state before integrating this checkpoint:
it was based on `fbd9096c`, and may need a careful rebase or merge. Do not
revert or stage unrelated work. The original `G:\git\3dprint4me` checkout and
`G:\git\jdhpro` checkout had unrelated changes; do not clean them. The
checkpoint had an independently modified
`screenshots/gridfinity-base-light-mobile.png` whose provenance was unknown;
leave it alone.

As of 2026-12-17, this checkpoint has **not** been deployed or verified in
production. It adds a shared machine4 initial inquiry, family links, optional
Home Assistant work dispatch and private monitoring. It does not ingest
machine4 email or jdhpro contact forms, implement machine4 project intake,
or prove delivery of email or phone notifications. jdhpro's recorded remote
main includes family links; check the current live site and repository before
changing it. The local jdhpro checkout was dirty and behind its remote.

Validation at checkpoint: `npm run validate`, `npm run docs:build`,
`npm run docs:check`, focused inquiry/dispatcher tests and focused browser
checks passed. The full `npm test` unit phase passed (2,158 passed, 8 skipped);
the browser phase stalled and was stopped, so the complete suite and audit did
not finish. The full screenshot command had failed due to shared-host socket
exhaustion; focused desktop/mobile light/dark previews were inspected instead.
Re-run the required checks against the actual release candidate.

## How to run the wizard

For each gate: the agent explains the action, the owner confirms the target
and authorizes any change, then both verify the stated exit condition. Record
the date, commit, environment, pass/fail and a private evidence location; do
not put customer data, credentials, bearer links, tokens, private URLs or raw
provider responses in chat, git, screenshots or public tickets. Use synthetic
data, a harmless synthetic attachment and operator-controlled mailboxes.
Treat uncertain or failed checks as **stop**, not success. Do not change DNS,
mail, provider settings, production data or deployments speculatively.

### Gate 1: inventory and choices

- [ ] Confirm the owner, a maintenance window, release operator, rollback
      owner and access to GitHub, Cloudflare/registrar, Vercel, MXroute,
      Resend, the native platform host, private status and Home Assistant.
      The owner enters credentials directly into the appropriate private
      interface; never paste them into the agent conversation.
- [ ] Inventory actual live versions, deployment sources, domains, DNS,
      mailbox destinations, sender identities, inbox, database, backups,
      integrations and current queue/incident state. Compare all three sites
      to the repository; do not treat historical instructions as live state.
- [ ] Agree which jdhpro contacts, machine4 inquiries/projects, 3dprint
      requests, billing events and operational incidents must be ingested and
      which email, Home Assistant and phone destinations should receive each.
      Identify the authoritative record, privacy/retention rules, failure
      owner and recovery path for every source and destination. Persistent
      Home Assistant notifications alone do not enable phone push.
- [ ] Decide machine4 services, confirmed machines/materials, safety rules,
      pricing inputs, Stripe/Resend ownership, and whether initial inquiries are
      sufficient for a staged release. Estimates must be non-binding and
      revalidated server-side. Do not publish provisional capabilities or
      rates as verified.

**Exit:** owner approves the intended scope and target systems. Record
unresolved decisions; do not count excluded sources as integrated.

### Gate 2: prepare a release candidate

- [ ] Review the committed checkpoint against the latest default branch and
      production deployment; reconcile conflicts without overwriting existing
      billing, invoice, accounting or private-upload flows.
- [ ] Review all checkpoint code, migration 022 and provider configuration.
      Ensure the dispatcher is disabled until explicitly enabled and no secret
      is shipped in `public/` or a browser bundle. Review the `?v=` changes
      generated by the asset versioner as part of the same release.
- [ ] Run `npm test` and, for visible changes, `npm run screenshots` and
      inspect `screenshots/preview-board.png`; review light, dark, keyboard,
      reduced-motion and 390-pixel behavior. Run `npm run docs:build` followed
      by `npm run docs:check` where published docs change. Diagnose failures;
      do not claim a partial suite as a pass. Avoid overwriting unrelated
      screenshots or shared-host files.
- [ ] Independently verify the existing 3dprint inquiry, all four service
      paths, private uploads, recovery, operator workflow, billing, invoicing
      and accounting using appropriate isolated/synthetic fixtures. A Stripe
      return URL is not proof of payment.

**Exit:** reviewed commit and reproducible passing checks are recorded, with
all release blockers resolved.

### Gate 3: verify mail and independent incident delivery

- [ ] Run `node scripts/verify-machine4-live.mjs` as a read-only check.
      DNS results do not prove mailbox delivery or sender authorization.
      Existing public MX records pointed to MXroute at the checkpoint; confirm
      rather than replacing them or following historical Cloudflare routing
      instructions.
- [ ] From an independent mailbox send labeled tests to the addresses used
      by all three sites, including `hello@machine4.me`. Verify receipt at the
      intended destination, forwarding, spam/quarantine and reply path. Check
      Resend sender verification, SPF/DKIM/DMARC and actual received headers
      privately; provider acceptance alone is not receipt.
- [ ] Confirm that the independent status incident email reaches its intended
      recipient before relying on it. Record how operators discover and
      recover failed owner emails; quick-inquiry email retries are triggered by
      request replay, not an autonomous scheduler.

**Exit:** actual mailbox and incident delivery confirmed, or affected paths
remain disabled and the owner has an explicit recovery plan.

### Gate 4: backup, migration and dark deployment

- [ ] Read `docs/PLATFORM-RECOVERY.md`, `docs/STACK-AUTOMATION.md` and
      `docs/MACHINE4-MIGRATION-RUNBOOK.md`. Verify the live native PostgreSQL
      target, least-privilege roles and a recent read-back-tested complete
      backup; rehearse the reviewed migrations and restore on an isolated
      scratch database. Never write to the fenced Neon archive or use an old
      environment file without verifying its target.
- [ ] Confirm migration 021's actual production state. It and
      `SERVICE_REQUESTS_BRAND_COLUMN=1` are prerequisites for machine4
      **project** writes, not for the proposed initial inquiry. Follow the
      migration runbook and do not enable those writes merely because the
      inquiry works.
- [ ] Apply reviewed migration 022 through the owner-controlled native release
      procedure after the backup and rehearsal. Verify private RLS/grants,
      source outbox and both dispatcher tables in backup/restore, and existing
      request and browser-push behavior. Never recreate the ledger or alter
      its start time to conceal failed deliveries.
- [ ] With new flags disabled, deploy the compatible independent status
      Worker, host collector, API, then jobs, in that order. Deploy the
      compatible operator and 3dprint storefront release before advertising
      the machine4 shared inquiry. Check fresh heartbeats and health between
      steps. See `docs/QUICK-INQUIRY.md` and
      `docs/STACK-AUTOMATION.md` for flag and compatibility details.

**Exit:** compatible components are deployed safely, existing service remains
healthy, and new functionality is still disabled or unadvertised as intended.

### Gate 5: activate and exercise the staged inquiry

- [ ] Review historical inquiry failures and select a UTC
      `WORK_DISPATCH_SINCE` before the activation window, allowing for
      in-flight transactions. Understand that earlier matching work is
      intentionally replayed and the first recorded timestamp is immutable.
      Configure the Home Assistant origin/token in private `jobs.env` using
      `deploy/platform/jobs.dispatcher.env.example`; do not commit values.
- [ ] Follow the guarded activation order in `docs/STACK-AUTOMATION.md`.
      Enable the inquiry monitor only after the Worker, collector and API are
      compatible, and verify a fresh signed heartbeat and private incident
      status. Test a controlled failure and recovery without exposing provider
      errors or modifying real customer records.
- [ ] Submit a labeled synthetic inquiry via `https://3dprint4.me/?ask=machine4`
      with a harmless attachment. Confirm acceptance, private file access and
      anonymous denial, source labeling, operator work item, owner email,
      generic Home Assistant notification, and independent browser-push
      behavior. Verify unsupported file formats are zipped. A successful
      provider API response is not proof a person received a notification.
- [ ] Confirm offline/unconfigured and failed-upload paths preserve a
      downloadable/emailable request without claiming receipt; attachments
      must be reattached. Confirm machine4 inquiries cannot be converted into
      a 3dprint project by customer or operator actions. Confirm the ordinary
      3dprint flow still works.
- [ ] Only after these checks, deploy the machine4 landing link and confirm
      both the online inquiry and working email alternative. Verify privacy
      wording, brand links and responsive behavior on all three live sites.

**Exit:** staged initial inquiry and selected alerts work end-to-end. Mark it
as an inquiry only, not a quote, project, order, invoice or payment.

### Gate 6: finish the missing integrations

Do not mark the overall objective complete at Gate 5. For each scope item
agreed in Gate 1, implement, review, test in isolation and release through its
own guarded gate:

- [ ] Connect jdhpro contact sources to a durable, private authoritative
      intake and alert path. The current bounded `jdhpro` attribution value
      alone is not ingestion. Verify source attribution is not authorization,
      no cross-origin or secret exposure is introduced, and recovery works.
- [ ] Decide whether `hello@machine4.me` mail remains a separately monitored
      manual channel or needs ingestion. Implement the chosen path; a web
      inquiry or MX record does not ingest mailbox messages.
- [ ] Build machine4 fabrication-specific project intake, server-side
      validation, private file handling, brand-aware work/operator flow and
      honest estimates with approved inputs. Verify 021 and the brand write
      gate first. Preserve 3dprint service isolation; do not route a machine4
      job through a 3dprint-only continuation.
- [ ] Implement any additional agreed billing/incident/phone alert sources
      and independent delivery/retry mechanisms. The existing dispatcher
      covers only `new_work` outbox events, not arbitrary business events.
      Demonstrate deduplication, failure detection, recovery and an owner for
      each channel.
- [ ] Reconcile branding, identity, cross-links, contact addresses, privacy
      notices and deploy ownership across all three sites, without erasing
      each site's distinct role.

**Exit:** each agreed source and destination has a demonstrated real route,
failure/recovery procedure, privacy policy and owner.

### Gate 7: final acceptance and handoff

- [ ] Re-run the complete release checks and a labeled end-to-end scenario
      for each source and destination. Verify inquiry acceptance, private
      attachment, operator action, alert, reply and, where applicable, the
      separately verified billing/invoicing/accounting lifecycle. Verify
      mailbox delivery, not merely API acceptance.
- [ ] Check alert failure/recovery, backup/restore coverage, access control,
      logs free of sensitive data, retention and deletion. Agree how long
      synthetic records are retained and remove them only using an approved
      procedure.
- [ ] Record actual commit/deployment identifiers, migration/flag state,
      verification time, known limitations, ownership and recovery procedures
      in an appropriately private operations record. Mark complete only
      after the owner accepts all Gate 1 scope.

## Stop and rollback

If checks fail, stop advertising the new path and preserve customer recovery.
Never roll back to an old database after accepting new writes or revive the
fenced Neon writer. For dispatcher monitoring, set
`WORK_DISPATCH_MONITOR_ENABLED=off` and confirm a fresh heartbeat clears its
private blocker before disabling jobs or reverting compatible status
components. Inquiry monitoring has the analogous explicit `off` procedure in
`docs/QUICK-INQUIRY.md`. Leave the dispatcher ledger and migration in place;
use the compatible code rollback or fix forward described in the linked
runbooks. If evidence, ownership or safe rollback is uncertain, stop and
resolve it with the owner before proceeding.
