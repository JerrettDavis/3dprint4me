# machine4.me expansion plan

Status: discovery complete 2026-12-07; no production changes made yet.

## Offerings and equipment

| Machine | Service paths |
|---|---|
| xTool F2 Ultra | laser engraving and cutting |
| xTool F2 Ultra UV | UV laser marking and engraving (glass, metal, plastics) |
| xTool O1 | laser engraving and cutting (large bed) |
| Makera Carvera | CNC milling, PCB manufacturing, engraving |

Existing 3dprint4.me: FDM printing, design, repair, consulting. machine4.me: laser, CNC, PCB, CAD/CAM design. Both share one operator back office.

## Discovery findings (2026-12-07)

- **DNS**
  - `machine4.me` is on Namecheap registrar DNS (`dns1/dns2.registrar-servers.com`), currently the parking IP.
  - `3dprint4.me` and `jdhpro.com` are on Cloudflare (`sky`/`johnathan.ns.cloudflare.com`).
  - Adding the zone to Cloudflare and switching nameservers at Namecheap is the first step for machine4.me, and it needs the owner's Cloudflare and Namecheap access.
- **Hosting.** Vercel team `jerrettdavis-projects` holds projects `3dprint4me`, `3dprint4me-operator`, `-operations`, `-partners` and `-status`. There is no machine4 project yet. jdhpro is Blazor WASM on GitHub Pages and Vercel, and it has no reference to 3dprint4me yet.
- **Whitelabel gap.** 3dprint4.me is hardcoded: about 1,136 occurrences in 402 files outside docs. Brand lives in `public/assets/js/config.js` (`SITE_CONFIG`, `SERVICE_LABELS`, pricing for print, design, repair and consult only), plus CSP strings, JSON-LD, emails and the operator apps.

## Architecture decision (recommended)

One codebase, one set of backends, a **brand/tenant layer**. No fork.

1. `brands/<id>.json` defines name, domain, email, service list, pricing, theme tokens and legal copy. `3dprint4me` and `machine4me` are the first two.
2. Build-time `BRAND=<id>` selects the brand. Each brand deploys as its own Vercel project from the same repo, with its own domain, env vars and CSP.
3. Services become data-driven. New service paths: `laser`, `cnc`, `pcb`, and a `cam-design` variant of `design`. Each service has its own intake fields and estimate model, and the invariant that unrelated fields are never required is kept.
4. The database gains a `brand` column on requests. The operator inbox shows both brands and filters by brand. The storage bucket stays private.
5. jdhpro links both brands from a "Fabrication" section and a shared footer. No shared auth is needed at first.
6. A browser CAM prep tool (xTool Studio-style) is a later phase. It must keep the "no remote requests" and "no secrets in the browser" invariants, like `/customize/*`.

## Phases

1. **Infrastructure (needs owner):**
   - Add `machine4.me` to Cloudflare.
   - Switch the Namecheap nameservers.
   - Create the Vercel project `machine4me`.
   - Attach the domain.
   - Set email (SPF, DKIM, DMARC) for `hello@machine4.me`.
2. **Brand layer:** extract the hardcoded brand strings into `brands/*.json` with a test proving 3dprint4.me output is byte-identical.
3. **machine4 storefront:** home, services (laser, CNC, PCB), materials and capabilities, intake, estimate engine and screenshots.
4. **Operations:**
   - Add machine records and capacity to the operator app.
   - Add the material catalogue (wood, acrylic, anodized aluminum, FR4 and others).
   - Add the safety and ventilation checklist.
   - Add the job-file retention policy.
5. **jdhpro:** add the cross-links and copy for the new offerings.
6. **CAM prep tool:** begins once the additional plans are linked.

## Open questions for the owner

- Cloudflare and Namecheap credentials, or whether the owner will change the nameservers themselves.
- Pricing inputs: hourly machine rates, material costs and minimums for each machine.
- Whether machine4.me shares the Stripe account, Resend sender and Supabase and Neon projects, or gets its own.
- Whether jdhpro stays on GitHub Pages or moves to Vercel for the cross-links.
