# STATUS - Local Services Agent Layer (Server #1)

Updated: 2026-12-28

## Live

- URL: https://local-services-mcp.jzeichner.workers.dev/
- MCP endpoint: https://local-services-mcp.jzeichner.workers.dev/mcp
- Health: {"ok": true, "server": "local-services-mcp", "version": "1.0.0"}

## Tools (10)

search_businesses, get_info, get_services, check_availability,
get_quote, request_booking, emergency_triage, contractor_check,
contractor_check_batch, template_stats.

## Data

- 98 real businesses, Austin, TX metro (Travis, Williamson and
  Hays counties), pulled by refresh.py from the OpenStreetMap
  Overpass API (keyless) on 2026-12-28. By trade: plumbing 22,
  HVAC 24, roofing 24, electrical 15, carpentry 10, painting 3.
  With phone 70, website 67, opening hours 47, address 96.
- Baked into the worker (about 82 KB total worker). No D1, no KV.
- Data cleaning note: county names are ambiguous nationally, so
  refresh.py filters to the Austin metro bounding box; an early
  pull that included Tennessee and Illinois businesses was caught
  and discarded before the tools were built.

## Verify

- Stock chassis verifier run against the live URL through a local
  curl relay (relay.py, the fleet pattern for this VM's urllib
  truncation bug; checks unchanged): RESULT: ALL PASS, 24 PASS
  lines, exit 0. Full log in verify.log.
- Golden results: 8 of 8 original goldens PASS (G1 to G8), plus
  J2 goldens J-G1, J-G2, J-G3 PASS (see below).

## contractor_check (J2 joined tool)

- Implemented exactly per spec: own leg (business record plus
  agent readiness), permits leg (permit_search by name on
  permits-mcp), license leg (check_license TX TDLR on
  license-roster-mcp), 8s timeout per leg, verdict first, PARTIAL
  degradation with the leg named, fleet_ref and WRF row when a
  license matches. Batch (up to 25) is keyed only; anonymous
  callers get the free-key signup message (verified live, J-G3).
- Final live re-verify 2026-12-28 (retried once): verdict
  "PARTIAL: permits and license leg unavailable. Base verdict:
  HIRE WITH CARE" for TruTec Electric.
- Why PARTIAL in production: Cloudflare error 1042. A Worker
  cannot fetch any workers.dev URL, including sibling fleet
  workers and cah-api-tiers. Probed in production 2026-12-28 with
  a temporary probe tool (since removed): permits, license and
  cah-api-tiers fetches all returned 404 "error code: 1042". The
  legs will answer with no code change here once the siblings gain
  custom domains or service bindings. Side effect worth flagging
  to the fleet: the shared chassis key funnel fetch hits the same
  1042, so key verification currently fails soft to anonymous in
  every chassis server.
- Join logic proven direct (contractor_check_local_proof.log):
  license leg answers VALID for TruTec Electric: TRUTEC ELECTRIC
  LLC, Electrical Contractor license 34309, expires 2027-04-13,
  fleet_ref license-roster:TX-TDLR:34309. The permits name search
  also times out inside the permits server itself (their live
  Socrata search exceeded a 30s client timeout in direct tests),
  independent of the 1042 issue.

## Registry

- Published: app.classactionhero/local-services version 1.0.0.
- Read back from the official registry: status active, isLatest
  true, publishedAt 2026-12-28T23:05:08Z. Saved in
  registry-readback.json.
- Note: registry description is capped at 100 characters, so
  server.json carries the short description; the long description
  lives on the worker's server card and index.

## Monetization (staged, no sends)

- monetization/PRICING.md: agency audits $250 to $750 per business
  ($2,500 per metro sweep), SMB $29/$59/$99 per month, agency
  white-label $499/mo. contractor_check single free (lead magnet),
  batch keyed (paid motion).
- monetization/MARKETPLACES.md: full API.market and MCPize listing
  copy, staged only.
- monetization/LICENSE-OFFER.md: $499/mo agency license draft,
  staged only.
- AGENCY-PACK.md: agent-readiness audits for 3 real businesses
  (ARS / Rescue Rooter Austin 3 of 3, Beckett Electrical Services
  2 of 3, Georgetown Woodwork 0 of 3) plus a staged outreach draft.
  NOT SENT.

## Money gates

- First-dollar deadline: 2027-02-28 (one agency audit or one SMB
  Pro subscription).
- Kill criterion: no agency or pilot traction by 2027-02-28, fold
  the dataset and tools into a guide product and stop fleet
  maintenance on this server.

## Blockers and notes

- Sibling legs blocked in production by Cloudflare 1042 (above).
  Fix belongs to the fleet level: custom domains or service
  bindings for permits-mcp and license-roster-mcp.
- Deploy note: deploy.py in this folder retries the worker upload
  without the Durable Object migration when Cloudflare returns
  error 10074 (migration already applied on first deploy), and
  set_secret.py can set ADMIN_SECRET alone if the large upload
  connection drops (both were needed on 2026-12-28; final deploy
  completed cleanly with secret set).
- Verify transport note: the stock verifier's urllib transport is
  truncated intermittently by this VM on responses over about
  6 KB; relay.py (curl-backed, same pattern as 06-license-roster)
  runs the stock verifier unchanged against the live worker.

Chassis: 1.1.1 (fleet single-source, adopted 2026-12-28, missing-items WS2; pointers + key rollup + skills serving + /privacy live, golden verify ALL PASS post-deploy).
