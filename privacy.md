# Privacy — Local Services Agent Layer MCP

Last updated December 28, 2026.

Operated by Class Action Hero. Contact: classactionherohq@proton.me
MCP endpoint: https://local-services-mcp.jzeichner.workers.dev/mcp
Registry name: app.classactionhero/local-services

## Cookies

**This server sets no cookies.** Cloudflare, which hosts the
server, may set cookies under its own policy.

## What the server receives when you call it

- **Tool-call arguments**: trades, business names and ids, symptoms
  for emergency triage, and (for request_booking) the service and
  request details you put in the booking lead packet.
- **Tool-call metadata**: per-tool and per-day call counts in
  aggregate (fleet ToolStats store, operator-only).
- **API key identifier, if you use a key.** Anonymous callers are
  limited to 25 tool calls per day per IP address. A free fleet API
  key raises the limit to 1,000 per day; keyed callers are counted
  by a SHA-256 hash prefix of the key. The raw key is never stored
  or logged by this server. Keys are issued at
  https://classactionhero.app/api/ (see the Class Action Hero site
  privacy page for what is held at issuance).

## What the server does not do

No sale of data. No advertising or third-party trackers.
request_booking does NOT place or confirm a booking; it returns a
lead packet (business phone, website, and your request summary)
to you, the caller. contractor_check sends the business name you supply to the
fleet's permits and license-roster servers to run its permit and
license legs; those are Class Action Hero fleet servers covered by
their own pages in this same fleet privacy set.

## Retention

Aggregate per-tool, per-day counts, and per-key-hash daily limit
counters. Tool-call arguments are processed in the request.
Deletion or correction requests: classactionherohq@proton.me.

## What this server's tools access

search_businesses, get_info, get_services, check_availability,
get_quote, emergency_triage, template_stats over a baked-in dataset
of 98 Austin, TX metro businesses; request_booking (lead packet
only, see above); contractor_check and contractor_check_batch
(joined checks that also query the fleet permits and license-roster
servers; the batch tool is keyed only). Fields the source does not
publish are returned as null, never invented.

## Data sources

OpenStreetMap, pulled via the keyless Overpass API (business names,
trades, phones, websites, opening hours, addresses for the Austin,
TX metro: Travis, Williamson and Hays counties), refreshed by the
operator. Permit and license legs use the fleet permits and
license-roster servers and their public sources.
