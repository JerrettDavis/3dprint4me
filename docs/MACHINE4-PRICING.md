# machine4.me pricing model

Status: **owner approved the assumptions as-is on 2026-12-10** (via the questions prompt); rates stay marked provisional until real job data calibrates them. Built on public market benchmarks and list prices, mirroring 3dprint4.me's dual-floor approach (`docs/PRICING-CALIBRATION.md`). Nothing is shown to customers until the owner confirms the assumptions below. The estimate endpoint stays off (`M4_ESTIMATES_ENABLED` unset) until then.

## How a price is formed

```text
market price   = setup + machine hours x market rate + material            (public: public/assets/js/fab-estimate.js)
internal cost  = material + machine hours x passive $/h + touch labor + design labor
economic floor = internal cost / (1 - required margin)                      (private: lib/machine4/pricing-policy.js)
candidate      = max(market price, economic floor, minimum charge)
```

The browser module only ever knows the market price. The floor, margin and operating costs live in `lib/machine4/pricing-policy.js` and run on the server, like `lib/print-estimation/pricing-policy.js`. The public result carries only the low and high price, confidence and a breakdown.

## Market rates (public benchmarks, 2026)

| Service | Value used | Benchmark |
|---|---|---|
| Laser machine hour | $60 | Small shops $25-$50/h, service work $40-$100/h (OMTech, The Maker's Chest, 1Laser); per-minute pricing $1-$3 |
| Laser setup | $20 | $10-$30 per custom job |
| Laser minimum | $30 | most engravers set $25-$30 |
| CNC machine hour | $75 | job shops $40-$80/h, prototype and R&D shops $70-$110/h (Rialto, HDProto, Jiga, Fabcon) |
| CNC setup | $40 | setup and programming are 30-50% of prototype cost |
| CNC minimum | $40 | |
| PCB | placeholder | **no market source collected yet** |

## Operating costs (private model)

| Input | Laser (F2 Ultra) | CNC / PCB (Carvera) | Source |
|---|---:|---:|---|
| Purchase price | $5,299 | $5,799 | xtool.com dual model; makera.com base Carvera |
| Service life | 5 years | 5 years | ASSUMPTION |
| Annual maintenance | 8% | 10% | ASSUMPTION |
| Scheduled runtime | 20 h/week | 15 h/week (PCB 10) | ASSUMPTION |
| Productive utilization | 60% | 60% | ASSUMPTION |
| Average power | 0.5 kW | 0.4 kW | ASSUMPTION; electricity $0.15/kWh as in 3dprint4.me |
| Failure / rework | 5% | 10% | ASSUMPTION |
| Tooling wear | $0/h | $3/h (PCB $4/h) | ASSUMPTION |
| **Passive rate** | **$2.58/h** | **$7.20/h (PCB $10.26/h)** | computed |

Labor matches 3dprint4.me: $10/h wage, 25% burden, **$12.50 loaded**. Touch time per job: laser 0.25 h, CNC 0.75 h, PCB 0.5 h. Design labor is costed at **$30/h** (our cost, not the $65/h public price; using the price would double-count margin). Required minimum margin **50%**, as in 3dprint4.me. Minimum charge: laser $30, CNC $40, PCB $30.

## What this produces (examples)

| Job | Market | Public range after policy | Economic floor |
|---|---|---|---|
| 3x3 in wood engraving | $30 | $30 | $7 |
| 12x12 in acrylic x10 | $476-$714 | $476-$714 | $395 |
| CNC fitted aluminum plate | $86-$278 | $86-$278 | $65 |
| CNC complex brass x5 | $870-$2,694 | $925-$2,694 | $925 (floor raised the low end) |
| PCB 4x3 in with layout design | $124-$289 | $211-$289 | $211 (floor raised the low end) |

## Open items for the owner

- (Approved as-is by the owner 2026-12-10; revisit after real jobs.) Confirm or replace every ASSUMPTION above (life, runtime, utilization, power, maintenance, tooling wear).
- The F2 Ultra UV has no sourced price; the model reuses the F2 Ultra price.
- Which F2 Ultra configuration you own (single 60 W MOPA at $4,299, or dual MOPA + diode at $5,299) changes the cost basis.
- Material per-area costs and the PCB numbers are placeholders.
- The xTool O1 (a UV / DTF printer) is not priced: it is a different service with ink and film costs.
- Estimate accuracy depends on the placeholder time-per-area figures; record actual hours against estimates and recalibrate, as for printing.
