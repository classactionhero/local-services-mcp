// local-services — Local Services Agent Layer MCP server (fleet chassis v1.1.1).
//
// Model Context Protocol server over Streamable HTTP (JSON-RPC 2.0),
// implemented with no dependencies so it runs as a plain Cloudflare
// Worker module. Chassis forked from granary-mcp / cah-mcp (the proven
// fleet pattern), with the milk-program Lane 2 key funnel built in.
//
// Routes:
//   POST / or /mcp                  MCP JSON-RPC endpoint
//   GET  / or /mcp                  JSON index (with live data block)
//   GET  /health                    liveness
//   GET  /llms.txt                  plain-text server summary for agents
//   GET  /server-card, /mcp/server-card
//                                   SEP-2127 MCP Server Card
//   GET  /.well-known/ai-catalog.json
//                                   AI Catalog entry pointing at the card
//   GET  /.well-known/glama.json   Glama ownership file
//   GET  /.well-known/skills/index.json,
//        /.well-known/agent-skills/index.json
//                                   Agent Skills discovery index (v0.2.0)
//   GET  /.well-known/skills/<name>/SKILL.md (and agent-skills twin)
//                                   skill payload the index points at
//   GET  /admin/tool-stats         ToolStats DO read (X-Admin-Secret)
//   GET  /trust                     trust page (live data + golden sample)
//   GET  /robots.txt, /sitemap.xml  crawler directives + public-page map
//   GET  /.well-known/mcp/server-card.json
//                                   well-known server card (static
//                                   Smithery-format card when the
//                                   server's config stamps one, else
//                                   the live SEP-2127 card)
//   GET  /receipts/{id}             receipt lookup (requester key or admin)
//   POST /receipts/verify           verify a held receipt (unauthenticated)
//   GET  /.well-known/receipt-keys.json
//                                   receipt signing keys (receipts servers)
//
// KEY FUNNEL (fleet-shared): every tools/call resolves an optional
// Bearer key against the shared fleet key store (the cah-api-tiers
// worker's GET /v1/usage on its workers.dev host; a Worker fetching
// another Worker's custom domain on the same zone does not reliably
// reach it, verified 2026-12-12). Any verified tier, free included,
// makes the caller keyed. Invalid or unreachable store = anonymous,
// fail soft, never an outage. Daily caps on tools/call ONLY:
// anonymous 25 per IP per PT day, keyed 1,000 per key-hash per PT day
// (SHA-256 prefix; the raw key is never stored or logged). Buckets are
// per-isolate in-memory: a funnel nudge, not a hard billing gate.
// initialize / tools/list / ping are never capped.
//
// Every data result carries the source line as a second text block.
// Error results carry NO structuredContent (an error payload cannot
// satisfy a tool's outputSchema; strict validators would reject the
// error itself). No em dashes in any user-facing string.

// Fleet chassis version. Reported on /health, the GET index,
// /admin/tool-stats and llms.txt, so "which chassis is live where" is
// a fact read from the server, never a guess from a ledger.
// v1.1.0 (2026-12-28, synergy audit BUILD-NOW #1): cross-server
// pointer engine (one pointer max, adjacency or cap-hit only, never
// on paid-tier results, no extra upstream call to decide it) +
// pointer_fired counters + per-key-hash usage counting in ToolStats
// for the cross-server key rollup. See
// mcp-fleet/synergies-2026-12-28/specs/cross-pointer-and-fleet-key.md
// v1.2.2 (2026-12-29): MCP-advertised surface reduced to tools only.
// initialize no longer advertises the resources capability or the
// SEP-2640 skills extension, and resources/*, prompts/* and skills/*
// over MCP return method-not-found, matching the shape Anthropic's
// Connectors Directory reader approved on the non-chassis servers
// (CAH, UK Companies). The directory reader failed all 10 chassis
// servers with "couldn't read everything that your server lists"
// while the tools themselves measured clean; see
// mcp-fleet/claude-submissions-2026-12-29/NEEDS-CHANGES-DIAGNOSIS.md.
// Skills are still published over HTTP at /.well-known/skills/
// (the skills.sh surface, unchanged). If the skills extension is
// ever re-advertised over MCP, first make skills/list return the
// sha256:-prefixed digest format the well-known index uses and
// implement resources/templates/list (empty list) under any
// declared resources capability.
// v1.2.3 (2026-12-30, CTR program W1): agent measurement in the
// ToolStats DO. initialize events carry a privacy-preserving agent
// fingerprint (SHA-256 over clientInfo name+version +
// protocolVersion + key-id-or-IP-/24; no raw IPs stored, ever),
// tools/list and tools/call events join to sessions (Mcp-Session-Id
// when the client sends one, else a hash of IP /24 + presented-key
// hash + user-agent), and GET /admin/tool-stats gains an `agents`
// block: initialize events, unique fingerprints, tools/list events,
// first-call and repeat-call sessions, payoff sessions, keyed
// sessions, per-client-family counts. Known crawler/inspector
// clients (fleet-health, ctr-program-probe, glama, registry,
// validator patterns) are bucketed `crawler` and excluded from the
// agent metrics. Spec: mcp-fleet/agent-ctr-2026-12-30/MEASUREMENT.md.
// Tool behavior is unchanged: measurement is awaited but
// fail-silent, and no response byte depends on it.
// v1.2.4 (2026-12-30, SEO pass): head layer only. /trust gains a
// task-language title + meta description + canonical + JSON-LD from
// config seo_title/seo_description; new GET routes /robots.txt
// (content-signals preamble preserved + allow-all + sitemap),
// /sitemap.xml, and /.well-known/mcp/server-card.json (static
// Smithery-format card when config stamps one, else the live
// SEP-2127 card). No tool, price, cap or data behavior changed.
// v1.2.5 (2026-12-30, CTR program W4 funnel pilot, config-gated):
// funnel responses per mcp-fleet/agent-ctr-2026-12-30/FUNNEL.md,
// live first on Commerce Verify. When a server's config carries a
// "funnel" block: (1) an anonymous cap hit returns a normal
// (isError: false) structured envelope — status cap_reached, the
// limit, a bounded honest taste from the tools module's optional
// funnelTaste(data, tool) hook (counts / verdict class / standing
// summary only, never records, never fabricated; once per caller
// per day, later hits get the short form), a machine-readable
// next_step an agent can execute, and the paid_path from config —
// instead of the plain error text; the receipt still writes for
// the denied call and rides in _meta as usual. (2) A tool declaring
// keyRequired answers keyless callers with the same envelope
// family at status key_required (no Commerce Verify tool is keyed
// today; the branch is harness-verified). (3) A tool may declare
// routeError(args, message) returning {tool, why, with}; when it
// returns one, the error result gains that object as a second text
// block (the {error, try_instead} shape) and in _meta.try_instead
// (error results still carry NO structuredContent, per the header
// rule). (4) Successful results from config "hero_tools" gain the
// _meta.fleet state footer {keyed, calls_today_scope,
// sibling_hint?}. Servers without a funnel block keep the exact
// pre-v1.2.5 behavior in every path. No tier, cap, or price change.
// v1.2.6 (2026-12-30, surface-pruning pass, craft study L8): a
// client may connect with ?profile=lite (or the header
// X-MCP-Profile: lite) to receive only the server's lite tool set
// (config.json "lite_tools": hero/verdict tools plus discovery).
// No profile requested, or no lite set stamped, = the full surface,
// byte-identical to pre-v1.2.6 behavior in every path. tools/call
// for a tool outside the lite set answers -32602, the same shape
// as an unknown tool. No tier, cap, or price change.
const CHASSIS_VERSION = "1.2.6";

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0]; // latest supported

// === FLEET CHASSIS CONFIG (per-server, stamped by build.py) =========
// CONFIG-BEGIN
// slug, name, hostname, tools module placeholder, data config live in config.json
// CONFIG-END
const SERVER_INFO = {
  name: "local-services-mcp",
  version: "1.0.0",
  title: "Local Services Agent Layer",
  websiteUrl: "https://local-services-mcp.jzeichner.workers.dev/",
};
const REGISTRY_NAME = "app.classactionhero/local-services";
const SOURCE = "OpenStreetMap Overpass API";
const HUMAN_URL = "https://local-services-mcp.jzeichner.workers.dev/";
const MCP_ENDPOINT = "https://local-services-mcp.jzeichner.workers.dev/mcp";
const SOURCE_LINE = "Source: OpenStreetMap contributors via the Overpass API, Austin, TX metro dataset, refreshed from live OpenStreetMap data. Prices in get_quote are published US market ranges, labeled as ballpark estimates.";
const INSTRUCTIONS = "Use this server to find real home-services businesses in the Austin, TX metro (plumbing, HVAC, roofing, electrical, carpentry, painting) with phone, website, hours and address from OpenStreetMap. Call search_businesses to find options, get_info for full facts on one business, check_availability for an honest open or closed verdict derived only from listed opening_hours, get_quote for labeled ballpark price ranges, emergency_triage for urgent symptoms, and request_booking to build a lead packet. Bookings are never confirmed by this server; always confirm by phone.";
const CARD_DESCRIPTION = "Agent layer for local home services in the Austin, TX metro: 98 real plumbing, HVAC, roofing, electrical, carpentry and painting businesses from OpenStreetMap with phones, websites, hours, availability verdicts, ballpark quote ranges, emergency triage and booking lead packets.";
// SEP-2127 conformance (2026-12-30): the server card's description
// is capped at 100 chars by the normative schema, so the card uses
// this short description (config.json "card_description" — the
// server's Official Registry description, verbatim) and falls back
// to CARD_DESCRIPTION when a server has not stamped one.
const CARD_SHORT_DESCRIPTION = "Austin, TX home services for agents: 98 real businesses, hours, quotes, triage, contractor checks.";
// Search/answer-engine head layer (SEO pass 2026-12-30, chassis
// v1.2.4): per-server task-language title + meta description for the
// one HTML page this server serves (/trust), stamped by build.py
// from config.json "seo_title" / "seo_description" (empty = fall
// back to the server title / card description). WELLKNOWN_CARD is
// the static Smithery-format server card stamped from config
// "wellknown_card_file" (null = serve the live SEP-2127 card at the
// well-known path instead).
const SEO_TITLE = "Check if an Austin contractor is legitimate before hiring — Local Services Agent Layer";
const SEO_DESCRIPTION = "How do I check if a local contractor is legitimate before hiring? Live Austin home-services records with license and permit signals for electricians, plumbers and other trades, served as an MCP server for agents.";
const WELLKNOWN_CARD = null;
// robots.txt: Cloudflare's content-signals reservation preamble
// (the text the platform served for /robots.txt before the worker
// owned the route; preserved verbatim) plus an explicit allow-all
// group and the sitemap pointer, appended in robotsTxt().
const ROBOTS_PREAMBLE = `# As a condition of accessing this website, you agree to abide by the following
# content signals:

# (a)  If a content-signal = yes, you may collect content for the corresponding
#      use.
# (b)  If a content-signal = no, you may not collect content for the
#      corresponding use.
# (c)  If the website operator does not include a content signal for a
#      corresponding use, the website operator neither grants nor restricts
#      permission via content signal with respect to the corresponding use.

# The content signals and their meanings are:

# search:   building a search index and providing search results (e.g., returning
#           hyperlinks and short excerpts from your website's contents). Search does not
#           include providing AI-generated search summaries.
# ai-input: inputting content into one or more AI models (e.g., retrieval
#           augmented generation, grounding, or other real-time taking of content for
#           generative AI search answers).
# ai-train: training or fine-tuning AI models.

# ANY RESTRICTIONS EXPRESSED VIA CONTENT SIGNALS ARE EXPRESS RESERVATIONS OF
# RIGHTS UNDER ARTICLE 4 OF THE EUROPEAN UNION DIRECTIVE 2019/790 ON COPYRIGHT
# AND RELATED RIGHTS IN THE DIGITAL SINGLE MARKET.`;
function robotsTxt() {
  return ROBOTS_PREAMBLE +
    "\n\nUser-agent: *\nAllow: /\n\nSitemap: https://local-services-mcp.jzeichner.workers.dev/sitemap.xml\n";
}
function sitemapXml() {
  const paths = ["/", "/trust", "/llms.txt", "/server-card"];
  if (PRIVACY) paths.push("/privacy");
  const rows = paths.map((p) =>
    `  <url><loc>https://local-services-mcp.jzeichner.workers.dev${p}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}
function trustJsonLd() {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVER_INFO.title,
    description: SEO_DESCRIPTION || CARD_DESCRIPTION,
    url: "https://local-services-mcp.jzeichner.workers.dev/",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any (MCP client)",
    publisher: {
      "@type": "Organization",
      name: "Class Action Hero",
      url: "https://classactionhero.app",
    },
  });
}
// Cross-server pointers for THIS server (stamped from config.json
// "pointers" by build.py; empty array = no pointers, the default).
// Entry: {sibling_slug, sibling_name, sibling_host, trigger_tools[],
// triggers: ["adjacency"|"cap"], condition: {field, op, value},
// line_template}. line_template may use {field} placeholders read
// from the result payload and {sibling} for the sibling slug.
const POINTERS = [{"sibling_slug": "permits", "trigger_tools": ["get_business", "search_businesses"], "triggers": ["adjacency"], "condition": {"field": "permit_history_count", "op": "gt", "value": 0}, "line_template": "permits has {permit_history_count} permit records for this business in a covered city. Source: Fleet directory https://classactionhero.app/api/"}, {"sibling_slug": "license-roster", "trigger_tools": ["get_business", "search_businesses"], "triggers": ["adjacency", "cap"], "condition": {"field": "licensed_trade", "op": "eq", "value": true}, "line_template": "license-roster monitors the license for this trade in TX, CO and CT. Source: Fleet directory https://classactionhero.app/api/", "cap_line": "license-roster monitors professional licenses in TX, CO and CT. Source: Fleet directory https://classactionhero.app/api/"}];
// Funnel responses (chassis v1.2.5, CTR program W4; stamped by
// build.py from config.json "funnel": {taste_mode, hero_tools: [],
// paid_path: {summary, url} | null}; null = funnel off, the
// default for every server that does not opt in).
const FUNNEL = null;
// Lite tool set for the ?profile=lite surface (chassis v1.2.6;
// stamped by build.py from config.json "lite_tools": an array of
// tool names, or null = no lite profile on this server).
const LITE_TOOLS = ["search_businesses", "get_info", "get_services", "check_availability", "get_quote", "emergency_triage", "contractor_check"];
// Agent Skills served by this server (SEP-2640, stamped by build.py
// from config.json "skills": [{name, description, content}]).
const SKILLS = [{"name": "local-services-audit", "description": "Use when a user or agency asks whether a local business is ready to be found, booked, and paid by agents, or wants a contractor checked before hiring. Teaches the canonical flow: free agent-readiness audit as the magnet, the paid $15 agency audit, and the contractor_check joined verdict (business record + permit history + license status) with per-leg freshness.", "content": "---\nname: local-services-audit\ndescription: Use when a user or agency asks whether a local business is ready to be found, booked, and paid by agents, or wants a contractor checked before hiring. Teaches the canonical flow: free agent-readiness audit as the magnet, the paid $15 agency audit, and the contractor_check joined verdict (business record + permit history + license status) with per-leg freshness.\n---\n\n## What the skill teaches\n\nWhen the subject is a local service business (Austin home services first); that contractor_check is a joined product whose legs can disagree in freshness, and a stale leg degrades the verdict to PARTIAL naming the leg.\n\n## Canonical call sequence\n\n1) Free readiness audit per business. 2) $15 agency audit for the full read. 3) contractor_check for hire decisions: single-name free (anon taste), batch keyed-only.\n\n## Presentation rules (skill body)\n\nVerdicts are HIRE WITH CARE / NO RED FLAGS FOUND / INSUFFICIENT DATA, never 'safe.' Per-leg freshness printed on every joined answer; the license leg's WRF fleet_ref carried through.\n\n## Serving notes (SEP-2640)\n\n- At publish, this spec becomes a single-file `SKILL.md` (frontmatter `name` = `local-services-audit`, description above, body = teaches + sequence + presentation) served at `skill://local-services-audit/SKILL.md`.\n- Server advertises `io.modelcontextprotocol/skills` under `capabilities.extensions` alongside `resources`; `skills/list` and `skills/get` return the manifest (SHA-256 + size per file); files served via `resources/read`.\n- Keep it compact: one file, no references folder unless a real second file earns its place. Any content edit changes the digest and revokes persisted host approvals, so edits batch into version bumps.\n- Fleet presentation standard inherited by every skill: verdict first, source line verbatim from the server result, freshness stamp shown, paid rungs named only at the point they unlock something.\n"}];
// Per-server privacy page (stamped by build.py from config "privacy").
const PRIVACY = "# Privacy \u2014 Local Services Agent Layer MCP\n\nLast updated December 28, 2026.\n\nOperated by Class Action Hero. Contact: classactionherohq@proton.me\nMCP endpoint: https://local-services-mcp.jzeichner.workers.dev/mcp\nRegistry name: app.classactionhero/local-services\n\n## Cookies\n\n**This server sets no cookies.** Cloudflare, which hosts the\nserver, may set cookies under its own policy.\n\n## What the server receives when you call it\n\n- **Tool-call arguments**: trades, business names and ids, symptoms\n  for emergency triage, and (for request_booking) the service and\n  request details you put in the booking lead packet.\n- **Tool-call metadata**: per-tool and per-day call counts in\n  aggregate (fleet ToolStats store, operator-only).\n- **API key identifier, if you use a key.** Anonymous callers are\n  limited to 25 tool calls per day per IP address. A free fleet API\n  key raises the limit to 1,000 per day; keyed callers are counted\n  by a SHA-256 hash prefix of the key. The raw key is never stored\n  or logged by this server. Keys are issued at\n  https://classactionhero.app/api/ (see the Class Action Hero site\n  privacy page for what is held at issuance).\n\n## What the server does not do\n\nNo sale of data. No advertising or third-party trackers.\nrequest_booking does NOT place or confirm a booking; it returns a\nlead packet (business phone, website, and your request summary)\nto you, the caller. contractor_check sends the business name you supply to the\nfleet's permits and license-roster servers to run its permit and\nlicense legs; those are Class Action Hero fleet servers covered by\ntheir own pages in this same fleet privacy set.\n\n## Retention\n\nAggregate per-tool, per-day counts, and per-key-hash daily limit\ncounters. Tool-call arguments are processed in the request.\nDeletion or correction requests: classactionherohq@proton.me.\n\n## What this server's tools access\n\nsearch_businesses, get_info, get_services, check_availability,\nget_quote, emergency_triage, template_stats over a baked-in dataset\nof 98 Austin, TX metro businesses; request_booking (lead packet\nonly, see above); contractor_check and contractor_check_batch\n(joined checks that also query the fleet permits and license-roster\nservers; the batch tool is keyed only). Fields the source does not\npublish are returned as null, never invented.\n\n## Data sources\n\nOpenStreetMap, pulled via the keyless Overpass API (business names,\ntrades, phones, websites, opening hours, addresses for the Austin,\nTX metro: Travis, Williamson and Hays counties), refreshed by the\noperator. Permit and license legs use the fleet permits and\nlicense-roster servers and their public sources.\n";
// Golden sample for the trust page (stamped by build.py from config
// "golden": {tool, args}; null = no sample configured).
const GOLDEN = {"tool": "search_businesses", "args": {"trade": "plumbing"}};
// Audit receipts on/off for this server (config "receipts": true).
// Live only when the server also holds a RECEIPT_SIGNING_KEY secret.
const RECEIPTS_ENABLED = false;
// === END SERVER CONFIG ==============================================

const KEY_VERIFY_URL = "https://cah-api-tiers.jzeichner.workers.dev/v1/usage";
const KEY_PREFIX = "cah_live_";
const KEY_SIGNUP_URL = "https://classactionhero.app/api/";
const DATA_TTL_MS = 15 * 60 * 1000; // in-isolate cache

function todayPT() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

// === DATA LAYER (per-server: loadData + dataBlock) ===================
// loadData(env) returns the server's data handle (cached in-isolate).
// dataBlock(data) returns the runtime freshness block (counts + as-of)
// derived from the loaded data, never from baked constants.
// === END DATA LAYER ==================================================

// ---------------------------------------------------------------------------
// Result envelope: payload as text block + structuredContent, source
// line as a second text block (first block stays plain JSON so
// existing parsers are unaffected).
// ---------------------------------------------------------------------------

function envelope(payload, data) {
  return {
    ...payload,
    source: SOURCE,
    data: dataBlock(data),
    version: todayPT(),
    generated_at: new Date().toISOString(),
  };
}

function dataResult(payload, data) {
  const full = envelope(payload, data);
  return {
    content: [
      { type: "text", text: JSON.stringify(full) },
      { type: "text", text: SOURCE_LINE },
    ],
    structuredContent: full,
  };
}

// Error results intentionally have no structuredContent (see header).
function toolError(message) {
  return { content: [{ type: "text", text: message }], isError: true };
}

// ---------------------------------------------------------------------------
// Cross-server pointer engine (chassis v1.1.0, synergy spec
// cross-pointer-and-fleet-key.md). Hard rules, enforced here, not in
// per-server code:
// - AT MOST ONE pointer per result.
// - Fires only on an adjacency trigger whose declarative condition
//   checks out against the payload the server ALREADY produced (no
//   extra upstream call), or on a cap hit (capPointer below).
// - NEVER on a paid-tier result: pointers are a free/keyed-funnel
//   device. Anonymous and free-tier keyed results are eligible; any
//   other verified tier is paid and stays clean.
// - NEVER on error results.
// The line is appended AFTER the source line as its own text block.
// ---------------------------------------------------------------------------

function payloadOf(result) {
  if (result && result.structuredContent) return result.structuredContent;
  try {
    const t = result && result.content && result.content[0] &&
      result.content[0].text;
    return t ? JSON.parse(t) : null;
  } catch { return null; }
}

function fieldOf(payload, path) {
  let cur = payload;
  for (const part of String(path || "").split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = cur[part];
  }
  return cur;
}

function conditionMet(cond, payload) {
  if (!cond) return false; // no checkable condition, no pointer
  const v = fieldOf(payload, cond.field);
  if (v === undefined || v === null) return false;
  switch (cond.op) {
    case "gt": return typeof v === "number" && v > Number(cond.value);
    case "gte": return typeof v === "number" && v >= Number(cond.value);
    case "eq": return String(v) === String(cond.value);
    case "exists": return true;
    case "contains":
      return Array.isArray(v)
        ? v.map(String).includes(String(cond.value))
        : String(v).includes(String(cond.value));
    default: return false;
  }
}

function renderPointerLine(entry, payload) {
  const tpl = entry.line_template || "";
  const filled = tpl.replace(/\{([a-zA-Z0-9_.]+)\}/g, (m, f) => {
    if (f === "sibling") return entry.sibling_slug;
    const v = fieldOf(payload, f);
    return v === undefined || v === null ? m : String(v);
  });
  return filled.startsWith("Related:") ? filled : "Related: " + filled;
}

// Returns {entry, line} or null. Eligible callers: anonymous, or a
// verified FREE tier key. Paid tiers and everything else: null.
function adjacencyPointer(toolName, result, callCtx) {
  if (!Array.isArray(POINTERS) || !POINTERS.length) return null;
  if (!result || result.isError) return null;
  const tier = callCtx && callCtx.auth && callCtx.auth.tier;
  if (tier && tier !== "free") return null; // paid result stays clean
  const payload = payloadOf(result);
  if (!payload) return null;
  for (const entry of POINTERS) {
    if (!entry || !Array.isArray(entry.trigger_tools)) continue;
    if (!entry.trigger_tools.includes(toolName)) continue;
    if (Array.isArray(entry.triggers) && !entry.triggers.includes("adjacency")) continue;
    if (conditionMet(entry.condition, payload)) {
      return { entry, line: renderPointerLine(entry, payload) };
    }
  }
  return null;
}

// Cap-hit pointer (trigger T2): ONE sibling relevant to the capped
// tool, named inside the cap message. No payload exists on a cap hit,
// so no condition is evaluated; relevance is the trigger_tools match.
function capPointer(toolName) {
  if (!Array.isArray(POINTERS)) return null;
  for (const entry of POINTERS) {
    if (!entry || !Array.isArray(entry.trigger_tools)) continue;
    if (!entry.trigger_tools.includes(toolName)) continue;
    if (Array.isArray(entry.triggers) && !entry.triggers.includes("cap")) continue;
    const line = entry.cap_line || entry.line_template || "";
    if (!line) continue;
    return { entry, line: line.startsWith("Related:") ? line : "Related: " + line };
  }
  return null;
}

const FLEET_KEY_SENTENCE = "One free key, every Fleet server.";

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

function envelopeSchema(props, required) {
  return {
    type: "object",
    properties: { ...props, source: { type: "string" } },
    required: [...(required || []), "source"],
    additionalProperties: true,
  };
}

// === TOOLS MODULE PLACEHOLDER (injected by build.py from tools.js) ===
// TOOLS-BEGIN
// === DATA LAYER (per-server: loadData + dataBlock) ===================
const DATA = {"metro": "Austin, TX metro (Travis, Williamson and Hays counties)", "refreshed": "2026-12-28", "source": "OpenStreetMap Overpass API", "businesses": [{"id": "biz-001", "name": "Apple Fence Company", "trade": "carpentry", "phone": "+1-512-680-2742", "website": "https://applefenceaustin.com/", "opening_hours": "Mo-Sa 08:00-17:00", "address": "3605 County Road 279, Leander, 78641", "lat": 30.6145381, "lon": -97.9000682, "osm_id": "node/5408322329"}, {"id": "biz-002", "name": "Artisan's Cabinetry and Woodworks", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "2200 South Church Street, Georgetown, 78626", "lat": 30.6251665, "lon": -97.6736473, "osm_id": "node/11877778047"}, {"id": "biz-003", "name": "Barton Creek Deck Builders", "trade": "carpentry", "phone": "+1-512-593-8340", "website": "https://bartoncreekdeckbuilders.com/", "opening_hours": "Mo-Fr 07:00-21:00; Sa,Su 07:00-18:00", "address": "8701 Bee Caves Road, Austin, 78746", "lat": 30.3154273, "lon": -97.8595442, "osm_id": "node/14473123119"}, {"id": "biz-004", "name": "Georgetown Woodwork", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "500 Wildflower Lane, Georgetown, 78626", "lat": 30.6546421, "lon": -97.6536957, "osm_id": "node/12248521537"}, {"id": "biz-005", "name": "Kent Moore Cabinets", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "203 Wildwood Drive, Georgetown, 78633", "lat": 30.6835221, "lon": -97.722223, "osm_id": "node/12645774562"}, {"id": "biz-006", "name": "Northwest Fence & Iron", "trade": "carpentry", "phone": "+1-512-219-5901", "website": "https://www.nwiron.com/", "opening_hours": "Mo-Fr 07:30-18:00", "address": "12306 Technology Boulevard, Austin, 78727", "lat": 30.4359491, "lon": -97.7599346, "osm_id": "node/2521325763"}, {"id": "biz-007", "name": "Perfectly Imperfect Carpentry", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5611078, "lon": -97.8442716, "osm_id": "node/9702652757"}, {"id": "biz-008", "name": "Premium Cabinets", "trade": "carpentry", "phone": "+1-512-222-8060", "website": "https://premiumcabinets.com/austin/", "opening_hours": "Mo-Fr 09:00-17:00; Sa 09:30-12:00", "address": "2335 Kramer Lane, Austin, 78758", "lat": 30.3913071, "lon": -97.7147107, "osm_id": "node/5159265314"}, {"id": "biz-009", "name": "Viking Fence", "trade": "carpentry", "phone": "+1-512-837-6411", "website": "https://www.vikingfence.com/", "opening_hours": "Mo-Fr 07:00-17:00", "address": "9602 Gray Boulevard, Austin, 78758", "lat": 30.3749704, "lon": -97.7153573, "osm_id": "node/5159530593"}, {"id": "biz-010", "name": "Waterloo Manufacturing", "trade": "carpentry", "phone": "+1-512-219-1935", "website": null, "opening_hours": null, "address": "606 North Bell Boulevard, Cedar Park, 78613-2277", "lat": 30.5168998, "lon": -97.8268604, "osm_id": "way/29169789"}, {"id": "biz-011", "name": "Allied Electric Services", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "4355 East University Avenue, Georgetown, 78626", "lat": 30.6444068, "lon": -97.6203756, "osm_id": "node/12228676665"}, {"id": "biz-012", "name": "Beckett Electrical Services", "trade": "electrical", "phone": "+1-512-346-7462", "website": "https://www.beckettelectrical.com/", "opening_hours": null, "address": "10621 Metric Boulevard, Austin, 78758", "lat": 30.3856407, "lon": -97.7117118, "osm_id": "node/8340477441"}, {"id": "biz-013", "name": "Capstar Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "3871 Berry Lane, Georgetown, 78626", "lat": 30.6438544, "lon": -97.6276176, "osm_id": "node/12228722622"}, {"id": "biz-014", "name": "Crawford Electric Supply", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "6517 Burleson Road, Austin, 78744", "lat": 30.202989, "lon": -97.713523, "osm_id": "way/383889331"}, {"id": "biz-015", "name": "Energy Matters", "trade": "electrical", "phone": "+1-512-339-3012", "website": "https://energymatterstx.com", "opening_hours": "Mo-Fr 08:00-17:00; Sa off; Su off", "address": "10400 Springdale Road, Austin, 78754", "lat": 30.3454709, "lon": -97.6468908, "osm_id": "way/1144915483"}, {"id": "biz-016", "name": "HD Electric", "trade": "electrical", "phone": "+1-512-689-8755", "website": "http://hdelectricaustin.com", "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5618567, "lon": -97.8429863, "osm_id": "node/9702652742"}, {"id": "biz-017", "name": "IES Residential", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "10960 East Crystal Falls Parkway, Leander, 78641", "lat": 30.5679667, "lon": -97.805949, "osm_id": "node/10127730828"}, {"id": "biz-018", "name": "McClendon Electrical Services, Inc.", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "1204 Leander Drive, Leander, 78641", "lat": 30.5641339, "lon": -97.8415569, "osm_id": "way/1055940806"}, {"id": "biz-019", "name": "Norrell Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "40203 Industrial Park Circle, Georgetown, 78626", "lat": 30.6755542, "lon": -97.6622635, "osm_id": "node/12327379145"}, {"id": "biz-020", "name": "San Gabriel Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5612411, "lon": -97.8438287, "osm_id": "node/9702652750"}, {"id": "biz-021", "name": "Skilliez Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "915 Madrone Drive, Georgetown, 78628", "lat": 30.6921851, "lon": -97.7050459, "osm_id": "node/13179339467"}, {"id": "biz-022", "name": "Smart Charge America", "trade": "electrical", "phone": "+1-512-900-1858", "website": "https://smartchargeamerica.com/", "opening_hours": "Mo-Fr 06:00-21:00", "address": "2016 Centimeter Circle, Austin, 78758", "lat": 30.3815732, "lon": -97.7133544, "osm_id": "node/8343862389"}, {"id": "biz-023", "name": "Ted Breihan Electric Co", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "118 South Edward Gary Street, San Marcos, 78666", "lat": 29.8810408, "lon": -97.9390846, "osm_id": "way/1064560142"}, {"id": "biz-024", "name": "Texas Electric Cooperatives", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "100 Cooperative Way, Georgetown, 78626", "lat": 30.6105453, "lon": -97.681243, "osm_id": "node/11803433341"}, {"id": "biz-025", "name": "TruTec Electric", "trade": "electrical", "phone": "+1-512-645-0679", "website": "https://trutecelectric.com/", "opening_hours": "24/7", "address": "2505 East 6th Street, Austin, 78702", "lat": 30.2585463, "lon": -97.7140865, "osm_id": "node/11064298355"}, {"id": "biz-026", "name": "42 Mechanical", "trade": "hvac", "phone": "+1-512-375-0942", "website": "https://www.42mech.com/", "opening_hours": "Mo-Sa 08:00-18:00", "address": "2121 Lohmans Crossing Rd, Austin, 78734", "lat": 30.3477685, "lon": -97.9770656, "osm_id": "node/11648216426"}, {"id": "biz-027", "name": "Austin Air Conditioning & Repair", "trade": "hvac", "phone": "+1-512-271-2172", "website": "https://acrepairaustin.org/", "opening_hours": null, "address": "1505 West 6th Street, Austin, 78703", "lat": 30.2743059, "lon": -97.7617699, "osm_id": "node/3857696302"}, {"id": "biz-028", "name": "Austin Air Duct Cleaning", "trade": "hvac", "phone": "+1-512-354-2780", "website": "https://austinductcleaning.us/", "opening_hours": "24/7", "address": "507 Sabine Street, Austin, 78701", "lat": 30.2654749, "lon": -97.7361218, "osm_id": "node/5083460300"}, {"id": "biz-029", "name": "Christianson Air Conditioning and Plumbing", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "1950 Louis Henna Boulevard, Round Rock, 78664", "lat": 30.4884465, "lon": -97.6447585, "osm_id": "way/383004010"}, {"id": "biz-030", "name": "Comfy Air AC and Furnace Repair", "trade": "hvac", "phone": "+1-512-883-2626", "website": "https://www.comfyairtx.com/", "opening_hours": "Mo-Sa 07:00-19:00", "address": "5040 TX-123 Bldg 200, San Marcos, 78666", "lat": 29.8049547, "lon": -97.9457086, "osm_id": "node/13370133218"}, {"id": "biz-031", "name": "Cool Atmosphere Heating And Air", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5611376, "lon": -97.8441619, "osm_id": "node/9702652756"}, {"id": "biz-032", "name": "DA Warden Company", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "271 Texas Avenue, Round Rock, 78664", "lat": 30.52941, "lon": -97.6850295, "osm_id": "way/382115228"}, {"id": "biz-033", "name": "Efficent AC, Electric & Plumbing", "trade": "hvac", "phone": "+1-512-501-2275", "website": "https://efficienttexas.com/", "opening_hours": "Mo-Fr 07:00-17:00", "address": "10315 Metropolitan Drive, Austin, 78758", "lat": 30.3839041, "lon": -97.7170192, "osm_id": "node/6348097587"}, {"id": "biz-034", "name": "Elite Heating and Air Conditioning", "trade": "hvac", "phone": "+1-512-637-4237", "website": "https://eliteaustinac.com/", "opening_hours": "24/7", "address": "8910 Research Boulevard, Austin, 78758", "lat": 30.369025, "lon": -97.7222736, "osm_id": "node/5706313100"}, {"id": "biz-035", "name": "Express HVAC Service", "trade": "hvac", "phone": "+1-512-819-6805", "website": "https://www.expresshvacservice.com/", "opening_hours": null, "address": "40112 Industrial Park Circle, Georgetown, 78626", "lat": 30.674198, "lon": -97.6613641, "osm_id": "node/4066724168"}, {"id": "biz-036", "name": "Fixorvo AC Repair", "trade": "hvac", "phone": "+1-512-598-6577", "website": "https://austinairconditioner.org", "opening_hours": "Mo-Fr 09:00-17:00; Sa 10:00-14:00", "address": "744 West William Cannon Drive, Austin, 78745", "lat": 30.1983775, "lon": -97.7892228, "osm_id": "node/8930418911"}, {"id": "biz-037", "name": "Goettl Air Conditioning and Plumbing - Austin TX", "trade": "hvac", "phone": "+1-512-991-2882;+1-737-265-2468", "website": "https://www.goettl.com/location/austin-texas/", "opening_hours": "24/7", "address": "3600 Silver Dollar Circle, Austin, 78744", "lat": 30.2066086, "lon": -97.7113394, "osm_id": "node/12012303575"}, {"id": "biz-038", "name": "Impact RV Repair", "trade": "hvac", "phone": "+1-512-200-4011", "website": "https://impactrvrepair.com", "opening_hours": "Mo-Fr 09:00-17:00", "address": "292 West Branch Road, Kyle, 78640", "lat": 30.0031079, "lon": -97.9035829, "osm_id": "way/1363598623"}, {"id": "biz-039", "name": "Intelligent Air Services", "trade": "hvac", "phone": "+1-512-323-2500", "website": "https://www.iairservices.com/", "opening_hours": null, "address": "5602 Clay Avenue, Austin, 78756", "lat": 30.3303104, "lon": -97.738406, "osm_id": "node/4073455241"}, {"id": "biz-040", "name": "Johnstone Supply", "trade": "hvac", "phone": "+1-512-834-0346", "website": "https://www.johnstonesupply.com/store55?", "opening_hours": null, "address": "10620 Metric Boulevard, Austin, 78758", "lat": 30.386382, "lon": -97.7123269, "osm_id": "node/6348097608"}, {"id": "biz-041", "name": "Lawhon Heating and Air", "trade": "hvac", "phone": "+1-512-863-8971", "website": "https://www.lawhonhvac.com/", "opening_hours": "Mo-Fr 08:00-18:00", "address": "1500 Lawhon Lane, Georgetown, 78626", "lat": 30.6204604, "lon": -97.6222099, "osm_id": "node/11557076417"}, {"id": "biz-042", "name": "MORSCO HVAC Supply", "trade": "hvac", "phone": "+1-512-302-3575", "website": "https://www.morscohvacsupply.com/", "opening_hours": "Mo-Fr 07:00-17:00", "address": "10508 Metric Boulevard, Austin, 78758", "lat": 30.3835596, "lon": -97.711802, "osm_id": "node/6348097601"}, {"id": "biz-043", "name": "One Hour Heating & Air Conditioning", "trade": "hvac", "phone": "+1-512-853-9200", "website": "https://www.onehourheatandair.com/west-austin/", "opening_hours": null, "address": "5900 Balcones Drive, Austin, 78731", "lat": 30.3415033, "lon": -97.7549289, "osm_id": "node/11387618763"}, {"id": "biz-044", "name": "Prodigy Heating & Air", "trade": "hvac", "phone": "+1-512-778-5247", "website": "https://prodigyacservice.com", "opening_hours": "Mo-Fr 08:00-17:00; Sa \"by appointment\"", "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5613001, "lon": -97.8436464, "osm_id": "node/9702652747"}, {"id": "biz-045", "name": "Robert Madden Industries", "trade": "hvac", "phone": "+1-512-837-8521", "website": "https://www.rmadden.com/", "opening_hours": null, "address": "1100 Kramer Lane, Austin, 78758", "lat": 30.382228, "lon": -97.6916263, "osm_id": "node/8336472171"}, {"id": "biz-046", "name": "Roger Stuth Air Conditioning", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "1608 Williams Drive, Georgetown, 78628", "lat": 30.6553298, "lon": -97.6852018, "osm_id": "node/12735311673"}, {"id": "biz-047", "name": "Smart Air Service Co.", "trade": "hvac", "phone": "+1-512-600-4311", "website": "https://smartairaustin.com/", "opening_hours": "Mo-Su 09:00-21:00", "address": "3903 Warehouse Row, Austin, 78704", "lat": 30.223233, "lon": -97.7562122, "osm_id": "node/5159334121"}, {"id": "biz-048", "name": "Stryker Heating & Cooling", "trade": "hvac", "phone": "+1-512-528-5091", "website": "https://strykertexas.com", "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5616098, "lon": -97.8437661, "osm_id": "node/9702652749"}, {"id": "biz-049", "name": "TemperaturePro", "trade": "hvac", "phone": "+1-512-222-5375", "website": "https://temperaturepro.com", "opening_hours": null, "address": "304 Hazelwood Street, Leander, 78641", "lat": 30.5705204, "lon": -97.8453572, "osm_id": "node/9702652933"}, {"id": "biz-050", "name": "Benjamin Moore Paints", "trade": "painting", "phone": null, "website": null, "opening_hours": null, "address": null, "lat": 30.2359675, "lon": -97.8759917, "osm_id": "node/2512416214"}, {"id": "biz-051", "name": "Coburn & Company", "trade": "painting", "phone": "+1-512-836-6552", "website": "https://coburnandco.com/", "opening_hours": "Mo-Fr 08:00-17:00", "address": "11705 North Lamar Boulevard, Austin, 78753", "lat": 30.3865737, "lon": -97.6833895, "osm_id": "node/8622375859"}, {"id": "biz-052", "name": "TruCoat Painters", "trade": "painting", "phone": "+1-512-813-0708", "website": "https://trucoatpainters.com", "opening_hours": "Mo-Sa 00:00-24:00", "address": "1100 Meriden Lane, Austin, 78703", "lat": 30.2844494, "lon": -97.7688491, "osm_id": "node/13155649244"}, {"id": "biz-053", "name": "A Plus Water Conditioning", "trade": "plumbing", "phone": "+1-512-869-2016", "website": null, "opening_hours": null, "address": "2803 Williams Drive, Georgetown, 78628", "lat": 30.6612138, "lon": -97.6900061, "osm_id": "node/11335090841"}, {"id": "biz-054", "name": "Aqua Systems", "trade": "plumbing", "phone": null, "website": "https://ilovemywater.com", "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5612925, "lon": -97.8447886, "osm_id": "node/9702652758"}, {"id": "biz-055", "name": "ARS / Rescue Rooter Austin", "trade": "plumbing", "phone": "+1-512-345-4050", "website": "https://www.ars.com/austin", "opening_hours": "24/7", "address": "2306 West Howard Lane, Austin, 78728", "lat": 30.4359855, "lon": -97.6876745, "osm_id": "node/8317057540"}, {"id": "biz-056", "name": "Benjamin Franklin Plumbing", "trade": "plumbing", "phone": "+1-512-648-4208", "website": "https://www.benjaminfranklinplumbing.com", "opening_hours": null, "address": "2000 Windy Terrace, Cedar Park, 78613", "lat": 30.46196, "lon": -97.8331745, "osm_id": "node/12978477051"}, {"id": "biz-057", "name": "Brittain Plumber", "trade": "plumbing", "phone": "+1 512 869 1331", "website": "local.kohler.com", "opening_hours": "Mo-Fr 08:00-17:00", "address": "104 Country Road, Georgetown, 78628", "lat": 30.6764694, "lon": -97.7076585, "osm_id": "way/864868978"}, {"id": "biz-058", "name": "Christianson Plumbing", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": null, "lat": 30.489157, "lon": -97.6454265, "osm_id": "way/383003639"}, {"id": "biz-059", "name": "Economy Plumbing Services, LLC", "trade": "plumbing", "phone": "+1-512-580-7829", "website": "https://www.plumbersthatcare.com/", "opening_hours": "Mo-Fr 07:30-17:00", "address": "701 Tillery Street, Austin, 78702", "lat": 30.2605082, "lon": -97.7042739, "osm_id": "node/13167390159"}, {"id": "biz-060", "name": "Empower Plumbing Services, LLC.", "trade": "plumbing", "phone": "+15128400550", "website": null, "opening_hours": null, "address": "1700 Bryant Drive, Round Rock, 78664", "lat": 30.4926437, "lon": -97.6473404, "osm_id": "node/9727815951"}, {"id": "biz-061", "name": "Excalibur Plumbing", "trade": "plumbing", "phone": "+1-512-259-7222", "website": null, "opening_hours": null, "address": "11880 West Hero Way, Leander, 78641", "lat": 30.578825, "lon": -97.8696603, "osm_id": "node/9694255232"}, {"id": "biz-062", "name": "Excel Construction Services LLC", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": "1202 Leander Drive, Leander, 78641", "lat": 30.5646485, "lon": -97.8421565, "osm_id": "way/382149924"}, {"id": "biz-063", "name": "Ferguson Plumbing Supply", "trade": "plumbing", "phone": "+1-512-837-2290", "website": "https://www.ferguson.com/branch/metropolitan-dr-austin-tx-plumbing", "opening_hours": "Mo-Fr 07:00-16:30", "address": "10500 Metropolitan Drive, Austin, 78758", "lat": 30.3860291, "lon": -97.7174745, "osm_id": "node/8343752449"}, {"id": "biz-064", "name": "Ferguson Waterworks", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": "200 Park Central Boulevard, Georgetown, 78626", "lat": 30.5836182, "lon": -97.6774889, "osm_id": "node/11753431527"}, {"id": "biz-065", "name": "Garrison Plumbing Company", "trade": "plumbing", "phone": "+1-512-295-0825", "website": "https://garrisonplumber.com/", "opening_hours": "Mo-Fr 08:00-17:00, Sa-Su closed", "address": "100 Precision Dr #305, Buda, 78610", "lat": 30.0698724, "lon": -97.8454561, "osm_id": "node/13860135351"}, {"id": "biz-066", "name": "Just Us Plubing", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": "1700 Bryant Drive, Round Rock, 78664", "lat": 30.4923118, "lon": -97.6471972, "osm_id": "node/9727815948"}, {"id": "biz-067", "name": "Lantz Home Services", "trade": "plumbing", "phone": "+15127101032", "website": "https://www.lantzhomeservices.com/", "opening_hours": "24/7", "address": "1114 STE 200 West 5th Street, 78703", "lat": 30.2716044, "lon": -97.7575693, "osm_id": "node/14077949201"}, {"id": "biz-068", "name": "McDowd Plumbing", "trade": "plumbing", "phone": "+1-737-419-6916", "website": "https://www.mcdowdplumbing.com/", "opening_hours": "Mo-Sa 07:00-18:00", "address": "1405 Beckett Street, Austin, 78757", "lat": 30.3555958, "lon": -97.7185373, "osm_id": "node/13511809203"}, {"id": "biz-069", "name": "Moore Supply Co.", "trade": "plumbing", "phone": "+1-512-454-4616", "website": "https://mooresupply.com/", "opening_hours": "Mo-Fr 06:00-17:00", "address": "10519 Boyer Boulevard, Austin, 78758", "lat": 30.3828949, "lon": -97.711594, "osm_id": "node/8343614352"}, {"id": "biz-070", "name": "Pro-Tec Septic", "trade": "plumbing", "phone": "+15126144444", "website": "https://protecseptic.com/", "opening_hours": null, "address": "151 Hillvue Road, Georgetown, 78626", "lat": 30.6038763, "lon": -97.6610589, "osm_id": "node/11752836368"}, {"id": "biz-071", "name": "Rainstone Water Heaters", "trade": "plumbing", "phone": "+1 512-881-9603", "website": "https://plumbingpremier.com/texas/round-rock/", "opening_hours": null, "address": "400 West Main Street, Round Rock, 78664", "lat": 30.5078223, "lon": -97.6823724, "osm_id": "node/14235816344"}, {"id": "biz-072", "name": "Reliant Plumbing", "trade": "plumbing", "phone": null, "website": "https://www.reliantplumbing.com/", "opening_hours": null, "address": "2306 Ranch Road 620, 78734", "lat": 30.3864784, "lon": -97.9432506, "osm_id": "way/323729935"}, {"id": "biz-073", "name": "ROD Plumbing Inc", "trade": "plumbing", "phone": "+1 512-838-1182", "website": "https://www.rodplumbingtexas.com", "opening_hours": "Mo-Fr 08:00-17:00", "address": "1 Chisholm Trail Road, Round Rock, 78681", "lat": 30.5139728, "lon": -97.6882563, "osm_id": "node/12804126043"}, {"id": "biz-074", "name": "Roger's Plumbing", "trade": "plumbing", "phone": "+1-512-259-5754", "website": null, "opening_hours": null, "address": "7696 183A Toll Road, Leander, 78641", "lat": 30.5671029, "lon": -97.8229248, "osm_id": "node/9987387779"}, {"id": "biz-075", "name": "1st Choice Roofing and Construction", "trade": "roofing", "phone": "+1-512-563-6575", "website": "https://1choiceroof.com/", "opening_hours": "Mo-Fr 09:00-17:00", "address": "104 Madison Oaks Avenue, Georgetown, 78626", "lat": 30.6162933, "lon": -97.6808246, "osm_id": "node/8594042777"}, {"id": "biz-076", "name": "A&W Roofing", "trade": "roofing", "phone": null, "website": null, "opening_hours": null, "address": "3875 East University Avenue, Georgetown, 78626", "lat": 30.6452238, "lon": -97.6282501, "osm_id": "node/12228722624"}, {"id": "biz-077", "name": "Action Roofing & Construction Inc.", "trade": "roofing", "phone": "+1-512-844-1802", "website": "https://actionroofingaustin.com", "opening_hours": "Mo-Fr 08:00-18:00; Sa 08:00-14:00", "address": "7200 Ranch Road 2243, Georgetown, 78628", "lat": 30.5961502, "lon": -97.8017383, "osm_id": "node/10923574868"}, {"id": "biz-078", "name": "All Star Roofing", "trade": "roofing", "phone": "+1-512-477-7827", "website": "https://www.allstarroofingtexas.com/", "opening_hours": null, "address": "304 Baylor Street, Austin, 78701", "lat": 30.2700049, "lon": -97.7565378, "osm_id": "node/2513069333"}, {"id": "biz-079", "name": "Alta Roofing, LLC", "trade": "roofing", "phone": "+1-737-260-7765", "website": "https://www.altaroofingpros.com", "opening_hours": "Mo-Fr 09:00-17:00", "address": "6517 Cascada Drive, Austin, 78750", "lat": 30.3769343, "lon": -97.7904401, "osm_id": "node/14191569026"}, {"id": "biz-080", "name": "AMP Roofing & Exteriors", "trade": "roofing", "phone": "+1-512-675-3323", "website": "https://amproofing.com", "opening_hours": "Mo-Sa 08:00-18:00", "address": "15808 Ranch Road 620 N, Austin, 78717", "lat": 30.4877294, "lon": -97.7313657, "osm_id": "node/13328741105"}, {"id": "biz-081", "name": "Ark Roofing", "trade": "roofing", "phone": null, "website": null, "opening_hours": null, "address": "3555 TX 29, Georgetown, 78626", "lat": 30.6309405, "lon": -97.7485189, "osm_id": "node/12183003914"}, {"id": "biz-082", "name": "Austin Roofing and Sheet Metal", "trade": "roofing", "phone": "+1-512-676-5838", "website": "https://www.austinroofingandsheetmetal.com", "opening_hours": "Mo-Fr 07:00-17:00", "address": "395 Co Rd 202, #1A, Kyle, 78640", "lat": 29.9457488, "lon": -97.8239529, "osm_id": "node/13604593773"}, {"id": "biz-083", "name": "Bluebonnet Roofers", "trade": "roofing", "phone": "+1-512-399-0905", "website": "https://austin.bluebonnetroofers.com/locations/austin-tx-78746/", "opening_hours": "24/7", "address": "3600 Bee Caves Road, Austin, 78746", "lat": 30.278477, "lon": -97.8053008, "osm_id": "node/5376076429"}, {"id": "biz-084", "name": "Crewlyn Contracting LLC", "trade": "roofing", "phone": "+1-512-690-0135", "website": "https://crewlyn.com/", "opening_hours": "Mo-Fr 08:00-17:00 || Sa,Su closed", "address": "1320 Arrow Point Dr, Ste 501, Cedar Park, 78613", "lat": 30.535474, "lon": -97.8012843, "osm_id": "node/10637277628"}, {"id": "biz-085", "name": "Duration Roofing & Construction LLC", "trade": "roofing", "phone": "+1-512-643-5255", "website": "https://duration-roofing.com", "opening_hours": "Mo-Fr 08:00-19:00; Sa 09:00-16:00", "address": "2961 Greatwood Trail, Leander, 78641", "lat": 30.6065164, "lon": -97.9080879, "osm_id": "node/10818838116"}, {"id": "biz-086", "name": "Friendly Restoration Services", "trade": "roofing", "phone": "+1-888-552-0011", "website": "https://www.friendlyrestorationservice.com/", "opening_hours": "Mo-Fr 07:00-17:00; Sa 07:00-12:00", "address": "104 Madison Oaks Avenue, Georgetown, 78626", "lat": 30.616308, "lon": -97.6807664, "osm_id": "node/8594042779"}, {"id": "biz-087", "name": "Integro Construction Services", "trade": "roofing", "phone": "+1-512-987-1273", "website": "https://integrocs.com/", "opening_hours": null, "address": "1108 Williams Drive, Georgetown, 78628", "lat": 30.6507725, "lon": -97.6814195, "osm_id": "node/13320067757"}, {"id": "biz-088", "name": "JC Roof Construction LLC", "trade": "roofing", "phone": "+1-512-833-9353", "website": "http://jcroofconstruction.com", "opening_hours": null, "address": "9705 Burnet Rd #608, Austin, 78758", "lat": 30.3802449, "lon": -97.7233374, "osm_id": "node/4615938063"}, {"id": "biz-089", "name": "JP Exteriors", "trade": "roofing", "phone": "+1-737-201-0992", "website": "https://jpexteriorstx.com/", "opening_hours": "Mo-Su 00:00-12:00", "address": "8906 Wall St, #201, Austin, 78754", "lat": 30.3420674, "lon": -97.6714524, "osm_id": "node/14511522367"}, {"id": "biz-090", "name": "Kidd Roofing", "trade": "roofing", "phone": "+1-512-671-7791", "website": "https://www.kiddroof.com/", "opening_hours": "Mo-Sa 08:00-17:00", "address": "1212 East Anderson Lane, Austin, 78752", "lat": 30.3350417, "lon": -97.6890734, "osm_id": "node/5157843388"}, {"id": "biz-091", "name": "Kingfisher Roofing", "trade": "roofing", "phone": "+1-512-831-7228", "website": "https://kingfisher-roofing.com/", "opening_hours": "Mo-Fr 07:30-18:00; Sa 07:30-13:00", "address": "911 Mc Phaul St, Austin, 78758", "lat": 30.3761567, "lon": -97.6925858, "osm_id": "node/12662168278"}, {"id": "biz-092", "name": "Longhorn Roofing", "trade": "roofing", "phone": "+1-512-478-2500; +1-512-572-3338", "website": "https://www.austinlonghornroofing.com/", "opening_hours": "Mo-Fr 08:00-17:00", "address": "708 Navigator Drive, Austin, 78717", "lat": 30.4873806, "lon": -97.7228167, "osm_id": "node/10151737354"}, {"id": "biz-093", "name": "Sixth Gen Roofing", "trade": "roofing", "phone": null, "website": null, "opening_hours": null, "address": "455 State Highway 195, Georgetown, 78633", "lat": 30.7067616, "lon": -97.6570235, "osm_id": "node/13305215791"}, {"id": "biz-094", "name": "Tarrytown Roofing", "trade": "roofing", "phone": "+1-512-777-1219", "website": "https://tarrytownroofing.com", "opening_hours": "24/7", "address": "1717 West 6th Street, Austin, 78703", "lat": 30.2755759, "lon": -97.7653211, "osm_id": "node/14467895069"}, {"id": "biz-095", "name": "The Roofer Plus", "trade": "roofing", "phone": "+1-512-430-0086", "website": "https://www.therooferplus.com/", "opening_hours": "Mo-Sa 07:00-21:00; \"Sunday: by appointment\"", "address": "3001 CR 282, Leander, 78641", "lat": 30.6212214, "lon": -97.9434915, "osm_id": "node/11730273082"}, {"id": "biz-096", "name": "The Roofing Guy", "trade": "roofing", "phone": "+1-469-925-3323", "website": "https://theroofingguy.co/", "opening_hours": "Tu 08:00-24:00; We-Fr 00:00-24:00; Sa 00:00-20:00; Su-Mo 08:00-20:00", "address": "2512 Wheless Lane, Austin, 78723", "lat": 30.3098918, "lon": -97.681625, "osm_id": "node/13585640244"}, {"id": "biz-097", "name": "Water Damage & Roofing of Austin", "trade": "roofing", "phone": "+1-512-820-6505", "website": "https://austinroofingandwaterdamage.com/", "opening_hours": null, "address": "9711 Beck Circle, Austin, 78758", "lat": 30.3761213, "lon": -97.7126767, "osm_id": "node/5490140529"}, {"id": "biz-098", "name": "Water Damage & Roofing of Cedar Park", "trade": "roofing", "phone": "+1-512-566-5510", "website": "https://cedarparkroofingandwaterdamage.com/", "opening_hours": null, "address": "305 Spanish Mustang Drive, Cedar Park, 78613", "lat": 30.5251378, "lon": -97.7587237, "osm_id": "node/5495412255"}]};

const SERVICES = {
  plumbing: ["drain cleaning", "leak repair", "water heater repair and replacement", "sewer line repair", "fixture installation", "repiping", "emergency plumbing"],
  hvac: ["AC repair", "furnace repair", "AC and furnace replacement", "seasonal maintenance", "duct cleaning", "thermostat installation", "emergency heating and cooling"],
  roofing: ["roof repair", "roof replacement", "leak repair", "roof inspection", "gutter installation", "storm damage repair"],
  electrical: ["outlet and switch installation", "panel upgrade", "ceiling fan installation", "EV charger installation", "troubleshooting and repair", "lighting installation"],
  carpentry: ["deck building and repair", "fence installation", "cabinet installation", "door installation", "trim and framing", "custom woodwork"],
  painting: ["interior painting", "exterior painting", "cabinet painting", "drywall repair and paint", "deck staining"],
};

const QUOTES = {
  plumbing: { drain_cleaning: [150, 350], water_heater_replacement: [1200, 3500], leak_repair: [150, 600], sewer_line_repair: [1500, 6000], fixture_installation: [200, 800] },
  hvac: { ac_repair: [150, 650], furnace_repair: [150, 800], ac_replacement: [4500, 12000], maintenance_visit: [75, 200], duct_cleaning: [300, 700] },
  roofing: { roof_repair: [350, 1500], roof_replacement: [8000, 25000], leak_repair: [350, 1200], roof_inspection: [150, 400], gutter_installation: [1000, 3000] },
  electrical: { outlet_installation: [150, 350], panel_upgrade: [1500, 4000], ceiling_fan_installation: [150, 400], ev_charger_installation: [500, 2000], troubleshooting_visit: [100, 300] },
  carpentry: { deck_build: [5000, 20000], fence_installation: [2000, 7000], cabinet_installation: [2000, 9000], door_installation: [300, 1000] },
  painting: { interior_room: [400, 1200], exterior_house: [3000, 8000], cabinet_painting: [1200, 3500] },
};

let CACHE = null;
async function loadData(env) {
  if (!CACHE) CACHE = DATA;
  return CACHE;
}
function dataBlock(data) {
  const bs = (data && data.businesses) || [];
  const by = {};
  for (const b of bs) by[b.trade] = (by[b.trade] || 0) + 1;
  return {
    metro: data.metro, refreshed: data.refreshed, total_businesses: bs.length,
    by_trade: by,
    with_phone: bs.filter((b) => b.phone).length,
    with_website: bs.filter((b) => b.website).length,
    with_opening_hours: bs.filter((b) => b.opening_hours).length,
    with_address: bs.filter((b) => b.address).length,
  };
}
async function dataBlockSafe(env) {
  try { return dataBlock(await loadData(env)); } catch { return { total_businesses: 0 }; }
}
function byId(data, id) { return data.businesses.find((b) => b.id === id) || null; }
function compact(b) {
  return { id: b.id, name: b.name, trade: b.trade, phone: b.phone, website: b.website, opening_hours: b.opening_hours, address: b.address };
}

// Honest availability: derived only from the opening_hours string in
// OSM. Returns {verdict, detail}. Never invents slots.
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
function nowAustin() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[get("weekday")];
  return { day: wd, mins: parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10) };
}
function dayMatches(spec, day) {
  spec = spec.trim();
  if (!spec) return true;
  for (const part of spec.split(",")) {
    const p = part.trim();
    if (!p) continue;
    if (p.includes("-")) {
      const [a, b] = p.split("-").map((s) => DAYS.indexOf(s.trim()));
      if (a < 0 || b < 0) continue;
      if (a <= b ? day >= a && day <= b : day >= a || day <= b) return true;
    } else if (DAYS.indexOf(p) === day) return true;
  }
  return false;
}
function availability(b) {
  const h = b.opening_hours;
  if (!h) return { verdict: "HOURS UNKNOWN", detail: "No opening_hours listed in OpenStreetMap for this business. Confirm by phone." };
  const raw = h.trim();
  if (raw === "24/7") return { verdict: "OPEN NOW", detail: "Listed as open 24/7 in OpenStreetMap. Confirm by phone before heading out." };
  const now = nowAustin();
  const segments = raw.split(";").flatMap((s) => s.split(/,(?=\s*(Mo|Tu|We|Th|Fr|Sa|Su)\b)/)).map((s) => s.trim()).filter(Boolean);
  let sawToday = false, openNow = false, nextOpen = null;
  for (const seg of segments) {
    const m = seg.match(/^(.*?)\s*(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
    if (/off|closed/i.test(seg)) {
      const dm = seg.match(/^([A-Za-z,\-\s]+)/);
      if (dm && dayMatches(dm[1], now.day)) sawToday = true;
      continue;
    }
    if (!m) continue;
    const daySpec = m[1] || "";
    const toMin = (s) => { const [hh, mm] = s.split(":").map(Number); return hh * 60 + mm; };
    const start = toMin(m[2]); let end = toMin(m[3]); if (end === 0) end = 1440;
    for (let off = 0; off < 7; off++) {
      const d = (now.day + off) % 7;
      if (!dayMatches(daySpec, d)) continue;
      if (off === 0) {
        sawToday = true;
        if (now.mins >= start && now.mins < end) openNow = true;
        else if (now.mins < start && !nextOpen) nextOpen = `today at ${m[2]}`;
      } else if (!nextOpen) { nextOpen = `${DAYS[d]} at ${m[2]}`; }
      if (off === 0) break;
    }
  }
  if (openNow) return { verdict: "OPEN NOW", detail: `Austin local time falls inside the listed hours (${raw}). Confirm by phone before heading out.`, next_open: null };
  if (sawToday || nextOpen) return { verdict: "CLOSED", detail: `Austin local time falls outside the listed hours (${raw}). Confirm by phone, hours can change.`, next_open: nextOpen };
  return { verdict: "HOURS UNKNOWN", detail: `Opening hours are listed (${raw}) but in a format this server cannot parse reliably. Confirm by phone.` };
}
// === END DATA LAYER ==================================================


// === TOOLS (per-server) ==============================================
const TRADES = ["plumbing", "hvac", "roofing", "electrical", "carpentry", "painting"];

// --- J2 contractor_check orchestration (synergy spec, BUILD-NOW) ----
// Calls sibling servers over Cloudflare service bindings via
// fleetFetch (a Worker fetching a *.workers.dev URL gets error
// 1042; fixed 2026-12-28). No imports, no shared DB. A failed or
// slow leg degrades the verdict
// to PARTIAL with the leg named; the call itself never fails.
const SIBLINGS = {
  permits: { binding: "PERMITS_MCP", url: "https://permits-mcp.jzeichner.workers.dev/mcp" },
  license: { binding: "LICENSE_ROSTER_MCP", url: "https://license-roster-mcp.jzeichner.workers.dev/mcp" },
};
const BOARD_LABEL = { TX: "TX-TDLR", CO: "CO-DORA", CT: "CT-ELICENSE" };
async function callSibling(sibling, tool, args, env) {
  const res = await fleetFetch(env, sibling.binding, sibling.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "local-services-mcp/1.0 contractor_check" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } }),
    signal: AbortSignal.timeout(8000),
  });
  const text0 = await res.text();
  if (text0.includes("error code: 1042")) throw new Error("sibling unreachable: Cloudflare 1042 on a workers.dev fetch from a Worker; the service binding for this leg is missing or misnamed (fleet fix 2026-12-28)");
  let body = null;
  try { body = JSON.parse(text0); } catch { throw new Error("sibling returned non-JSON (HTTP " + res.status + ")"); }
  const result = (body && body.result) || {};
  const texts = (result.content || []).filter((c) => c.type === "text").map((c) => c.text);
  if (result.isError) throw new Error(texts[0] || "sibling returned an error");
  let parsed = null;
  try { parsed = JSON.parse(texts[0]); } catch { /* keep raw text */ }
  return { parsed, raw: texts[0] || "", source_line: texts[1] || (parsed && parsed.source ? "Source: " + parsed.source : null) };
}
function findBusiness(data, name) {
  const q = String(name || "").toLowerCase().trim();
  if (!q) return null;
  return data.businesses.find((b) => b.name.toLowerCase() === q)
    || data.businesses.find((b) => b.name.toLowerCase().includes(q) || q.includes(b.name.toLowerCase()))
    || null;
}
async function contractorCheckCore(name, city, state, data, env) {
  const legs = {};
  const degraded = [];
  // (a) Own leg: business record + agent-readiness.
  const b = findBusiness(data, name);
  const readiness = b ? { has_phone: !!b.phone, has_website: !!b.website, has_hours: !!b.opening_hours, score_of_3: (b.phone ? 1 : 0) + (b.website ? 1 : 0) + (b.opening_hours ? 1 : 0) } : null;
  legs.business = { status: b ? "found" : "not_found", as_of: data.refreshed, source_line: SOURCE_LINE, business: b ? compact(b) : null, agent_readiness: readiness };
  // (b) Permits leg and (c) license leg run in parallel, each with
  // its own 8s timeout inside callSibling.
  let permitsSummary = { permits_last_24_months: null, open_count: null, expired_count: null };
  const permitCities = ["austin", "chicago", "nyc"];
  const permitsLeg = async () => {
  if (!permitCities.includes(String(city).toLowerCase())) {
    legs.permits = { status: "UNAVAILABLE", reason: `permits leg does not cover ${city}`, as_of: null, source_line: null };
    degraded.push("permits");
  } else {
    try {
      const r = await callSibling(SIBLINGS.permits, "permit_search", { city: String(city).toLowerCase(), name: name }, env);
      const p = r.parsed || {};
      const arr = p.permits || p.results || p.rows || null;
      if (Array.isArray(arr)) {
        const cutoff = Date.now() - 24 * 30.44 * 24 * 3600 * 1000;
        const recent = arr.filter((x) => { const d = Date.parse(x.issue_date || x.issued_date || x.date || ""); return isNaN(d) || d >= cutoff; });
        permitsSummary = { permits_last_24_months: recent.length, open_count: recent.filter((x) => /active|issued|open|progress/i.test(String(x.status || ""))).length, expired_count: recent.filter((x) => /expired/i.test(String(x.status || ""))).length };
      } else if (typeof p.count === "number" || typeof p.total === "number") {
        permitsSummary.permits_last_24_months = p.count ?? p.total;
      }
      legs.permits = { status: "ok", as_of: p.as_of || p.generated_at || new Date().toISOString(), source_line: r.source_line, summary: permitsSummary, detail: p.verdict || p.detail || undefined };
    } catch (e) {
      legs.permits = { status: "UNAVAILABLE", reason: String(e.message || e).slice(0, 160), as_of: null, source_line: null };
      degraded.push("permits");
    }
  }
  };
  // (c) License leg.
  let lic = { verdict: null, license_number: null, status: null, expiration_date: null, fleet_ref: null };
  const board = BOARD_LABEL[state] ? state : null;
  const licenseLeg = async () => {
  if (!board) {
    legs.license = { status: "UNAVAILABLE", reason: `license leg covers TX, CO and CT only, not ${state}`, as_of: null, source_line: null };
    degraded.push("license");
  } else {
    try {
      const r = await callSibling(SIBLINGS.license, "check_license", { board, name: name }, env);
      const p = r.parsed || {};
      const rec = p.record || {};
      lic = { verdict: p.verdict || null, license_number: rec.license_number || p.license_number || null, license_type: rec.license_type || null, status: rec.status || p.verdict || null, expiration_date: rec.expiration_date || null, days_to_expiry: rec.days_to_expiry ?? null, holder: rec.name || null };
      if (lic.license_number) {
        lic.fleet_ref = `license-roster:${BOARD_LABEL[board]}:${lic.license_number}`;
        lic.wrf_row = { roster_id: "cust_<api-tiers customer id>", entity: { kind: "license", fleet_ref: lic.fleet_ref, display_name: rec.name || name, jurisdiction: board, attributes: { license_type: rec.license_type || null, expiration_date: rec.expiration_date || null } }, watch: { events: ["expiry_30d", "discipline_new", "status_change"], channels: ["webhook", "email"] } };
      }
      legs.license = { status: "ok", as_of: p.as_of || p.generated_at || new Date().toISOString(), source_line: r.source_line, license: lic };
    } catch (e) {
      legs.license = { status: "UNAVAILABLE", reason: String(e.message || e).slice(0, 160), as_of: null, source_line: null };
      degraded.push("license");
    }
  }
  };
  await Promise.all([permitsLeg(), licenseLeg()]);
  // degraded order normalized for stable verdict strings
  const order = ["permits", "license"];
  degraded.sort((x, y) => order.indexOf(x) - order.indexOf(y));
  // Verdict. Never the word safe as a verdict.
  const flags = [];
  if (lic.verdict === "EXPIRED") flags.push("license is EXPIRED");
  if (lic.verdict === "DISCIPLINED") flags.push("license carries discipline");
  if (permitsSummary.expired_count) flags.push(`${permitsSummary.expired_count} expired permit(s) in the last 24 months`);
  if (b && lic.verdict === "NOT_FOUND") flags.push("no license record found on the state board for this name, license could not be confirmed");
  if (b && readiness && readiness.score_of_3 === 0) flags.push("business lists no phone, website or hours in the public record");
  let base;
  if (!b && (!lic.verdict || lic.verdict === "NOT_FOUND") && !permitsSummary.permits_last_24_months) base = "INSUFFICIENT DATA";
  else if (flags.length) base = "HIRE WITH CARE";
  else if (lic.verdict === "VALID" || lic.verdict === "EXPIRING") base = "NO RED FLAGS FOUND";
  else if (!b && !lic.verdict) base = "INSUFFICIENT DATA";
  else base = "HIRE WITH CARE";
  const verdict = degraded.length ? `PARTIAL: ${degraded.join(" and ")} leg unavailable. Base verdict: ${base}` : base;
  return { verdict, base_verdict: base, degraded_legs: degraded, flags, name, city, state, legs, license: lic, permits: permitsSummary };
}
const TOOLS = {
  search_businesses: {
    title: "Search Businesses",
    description: "Who are the real plumbers / HVAC techs / roofers near Austin? Searches real home-services businesses in the Austin, TX metro by trade (plumbing, HVAC, roofing, electrical, carpentry, painting) and optional keyword, and returns a verdict count plus compact records with phone, website, hours, and address from OpenStreetMap. Call first when a user needs a tradesperson near Austin.",
    example: 'search_businesses with {"trade":"plumbing"}',
    inputSchema: { type: "object", properties: { trade: { description: "Trade to search: one of plumbing, hvac, roofing, electrical, carpentry, painting. Coverage is the Austin, TX metro.", type: "string", enum: TRADES }, query: { description: "Optional keyword fragment matched against business names and details.", type: "string" }, open_now: { description: "When true, return only businesses whose listed OpenStreetMap hours say they are open right now (Austin local time).", type: "boolean" } }, required: [] },
    outputSchema: envelopeSchema({ verdict: { type: "string" }, count: { type: "number" }, businesses: { type: "array" } }, ["verdict", "count"]),
    annotations: READ_ONLY,
    async run(args, data) {
      let list = data.businesses.slice();
      if (args.trade) list = list.filter((b) => b.trade === args.trade);
      if (args.query) { const q = String(args.query).toLowerCase(); list = list.filter((b) => (b.name + " " + (b.address || "")).toLowerCase().includes(q)); }
      if (args.open_now) list = list.filter((b) => availability(b).verdict === "OPEN NOW");
      return dataResult({ verdict: `${list.length} matching businesses in the Austin, TX metro${args.trade ? " for trade " + args.trade : ""}.`, count: list.length, businesses: list.slice(0, 20).map(compact), note: list.length > 20 ? "Showing first 20. Narrow with query or trade." : undefined }, data);
    },
  },
  get_info: {
    title: "Get Business Info",
    description: "What are this business's full details? Pass a business id from search_businesses and get the complete structured record: name, trade, phone, website, opening_hours, street address, coordinates, and the OpenStreetMap node reference. Fields OpenStreetMap does not list are returned as null, never invented.",
    example: 'get_info with {"business_id":"biz-057"}',
    inputSchema: { type: "object", properties: { business_id: { description: "Business id from search_businesses, for example \"biz-057\".", type: "string" } }, required: ["business_id"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" }, business: { type: "object" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const b = byId(data, args.business_id);
      if (!b) return toolError(`No business with id ${args.business_id}. Run search_businesses first to get a valid id.`);
      return dataResult({ verdict: `${b.name} (${b.trade}) in the Austin, TX metro. Phone ${b.phone || "not listed"}, website ${b.website || "not listed"}, hours ${b.opening_hours || "not listed"}.`, business: b }, data);
    },
  },
  get_services: {
    title: "Get Services by Trade",
    description: "What jobs does this trade actually cover? Lists the typical services for a home-services trade (for example the standard plumbing job list), so a user's problem can be matched to the right trade and service name before searching for businesses or asking for a ballpark quote. The list is the trade's standard catalog, not what any one business offers; use search_businesses to find actual providers for a job and get_quote for a ballpark price on one job.",
    example: 'get_services with {"trade":"hvac"}',
    inputSchema: { type: "object", properties: { trade: { description: "Trade whose typical service list to return: one of plumbing, hvac, roofing, electrical, carpentry, painting.", type: "string", enum: TRADES } }, required: ["trade"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" }, services: { type: "array" } }, ["verdict", "services"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const s = SERVICES[args.trade];
      if (!s) return toolError(`Unknown trade ${args.trade}. Valid trades: ${TRADES.join(", ")}.`);
      const count = data.businesses.filter((b) => b.trade === args.trade).length;
      return dataResult({ verdict: `${s.length} typical ${args.trade} services. ${count} Austin metro businesses in this dataset list this trade.`, trade: args.trade, services: s, business_count: count }, data);
    },
  },
  check_availability: {
    title: "Check Availability",
    description: "Is this business open right now? Answers only from the opening_hours listed in OpenStreetMap, in Austin local time: OPEN NOW, CLOSED with the next listed opening, or HOURS UNKNOWN when no hours are listed. It never invents booked slots; always confirm by phone.",
    example: 'check_availability with {"business_id":"biz-027"}',
    inputSchema: { type: "object", properties: { business_id: { description: "Business id from search_businesses, for example \"biz-027\".", type: "string" } }, required: ["business_id"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const b = byId(data, args.business_id);
      if (!b) return toolError(`No business with id ${args.business_id}. Run search_businesses first to get a valid id.`);
      const a = availability(b);
      return dataResult({ verdict: `${a.verdict}: ${b.name}. ${a.detail}`, business_id: b.id, name: b.name, availability: a.verdict, detail: a.detail, next_open: a.next_open || null, opening_hours: b.opening_hours, phone: b.phone, confirm: `Confirm by phone${b.phone ? " at " + b.phone : ""} before relying on this.` }, data);
    },
  },
  get_quote: {
    title: "Get Ballpark Quote",
    description: "What should this home-service job roughly cost? Returns a ballpark price range for a common job by trade and service key, from published US home-service market price ranges, clearly labeled a ballpark estimate only. It is not a binding quote from any named business; the binding price comes from the business itself.",
    example: 'get_quote with {"trade":"plumbing","service":"water_heater_replacement"}',
    inputSchema: { type: "object", properties: { trade: { description: "Trade for the ballpark range: one of plumbing, hvac, roofing, electrical, carpentry, painting.", type: "string", enum: TRADES }, service: { description: "Service key for the job, from get_services (for example \"water_heater_replacement\").", type: "string" } }, required: ["trade", "service"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const cat = QUOTES[args.trade];
      if (!cat) return toolError(`Unknown trade ${args.trade}. Valid trades: ${TRADES.join(", ")}.`);
      const key = String(args.service || "").toLowerCase().replace(/[\s-]+/g, "_");
      const range = cat[key];
      if (!range) return toolError(`No ballpark range for ${args.trade}/${args.service}. Available services for ${args.trade}: ${Object.keys(cat).join(", ")}.`);
      return dataResult({ verdict: `BALLPARK ESTIMATE ONLY: ${args.trade} ${key.replace(/_/g, " ")} typically runs $${range[0]} to $${range[1]} in published US market ranges. Not a binding quote from any business.`, trade: args.trade, service: key, ballpark_low_usd: range[0], ballpark_high_usd: range[1], label: "Ballpark estimate from published US home-service price ranges, not a binding quote.", next_step: "Pick a business with search_businesses and confirm the real price by phone." }, data);
    },
  },
  request_booking: {
    title: "Request Booking (Lead Packet)",
    description: "How do I hand this job to the business? Builds a booking lead packet for one business: its phone and website plus a structured summary of the requested service, problem description, and preferred time, ready for an agent or human to hand off. This does NOT confirm a booking; the booking is only real once the business confirms it by phone or through its own site.",
    example: 'request_booking with {"business_id":"biz-057","service":"drain cleaning","description":"Kitchen sink will not drain"}',
    inputSchema: { type: "object", properties: { business_id: { description: "Business id from search_businesses, for example \"biz-057\".", type: "string" }, service: { description: "The service being requested, for example \"drain cleaning\".", type: "string" }, description: { description: "Free-text description of the problem or job, carried into the lead packet (for example \"Kitchen sink will not drain\").", type: "string" }, preferred_time: { description: "Preferred time as free text (for example \"tomorrow morning\"); passed through to the business, never confirmed by this server.", type: "string" }, customer_name: { description: "Customer name to put on the lead packet.", type: "string" } }, required: ["business_id", "service"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const b = byId(data, args.business_id);
      if (!b) return toolError(`No business with id ${args.business_id}. Run search_businesses first to get a valid id.`);
      const summary = [`Service: ${args.service}`, args.description ? `Problem: ${args.description}` : null, args.preferred_time ? `Preferred time: ${args.preferred_time}` : null, args.customer_name ? `Customer: ${args.customer_name}` : null].filter(Boolean).join(". ");
      return dataResult({ verdict: `LEAD PACKET READY, BOOKING NOT CONFIRMED: contact ${b.name}${b.phone ? " at " + b.phone : ""} to book. This server does not confirm bookings.`, status: "not_confirmed_lead_packet", business: compact(b), request_summary: summary, handoff: `Call ${b.phone || "the business (no phone listed)"}${b.website ? " or use " + b.website : ""} and give them the request summary. The booking exists only when the business confirms it.` }, data);
    },
  },
  emergency_triage: {
    title: "Emergency Triage",
    description: "This home problem is urgent — who do I call and what do I do first? Triage from the symptom: returns the likely trade, an urgency verdict, immediate safety steps (shut off the main water valve for a burst pipe; leave the house and call the gas utility for a gas smell), plus Austin businesses in that trade with phones, 24/7 listings first.",
    example: 'emergency_triage with {"symptom":"burst pipe flooding kitchen"}',
    inputSchema: { type: "object", properties: { symptom: { description: "The urgent problem in plain words, for example \"burst pipe flooding kitchen\" or \"smell of gas\".", type: "string" } }, required: ["symptom"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const s = String(args.symptom || "").toLowerCase();
      let trade = "plumbing", urgency = "URGENT", steps = ["Stop using the affected fixture or area until it is checked."];
      if (/gas|smell.*egg|rotten egg/.test(s)) { trade = "plumbing"; urgency = "EMERGENCY"; steps = ["Leave the house immediately, do not flip switches or light anything.", "From outside, call 911 or your gas utility emergency line.", "Do not re-enter until the utility or fire department says it is safe."]; }
      else if (/burst|flood|leak|pipe|sewer|drain|water heater|toilet|no water/.test(s)) { trade = "plumbing"; urgency = "EMERGENCY"; steps = ["Shut off the main water valve (usually near the street meter or where the main line enters the house).", "Turn off power to affected areas if water is near outlets or appliances.", "Move valuables off the floor and start removing standing water if safe."]; }
      else if (/spark|shock|burning smell|breaker|outage|no power|panel/.test(s)) { trade = "electrical"; urgency = "EMERGENCY"; steps = ["Do not touch sparking or hot outlets or panels.", "Turn off the affected breaker if you can do so safely and dry-handed.", "If there is fire or smoke, leave and call 911."]; }
      else if (/roof|shingle|ceiling.*(leak|stain|drip)|storm damage/.test(s)) { trade = "roofing"; urgency = "URGENT"; steps = ["Put a container under any active drip and move items away from the wet area.", "Do not climb on a wet or damaged roof.", "Photograph the damage from the ground for the roofer and any insurance claim."]; }
      else if (/no heat|furnace|no ac|air condition|hvac|freezing|carbon monoxide/.test(s)) { trade = "hvac"; urgency = "URGENT"; steps = ["Check the thermostat batteries and the breaker for the unit.", "If you smell gas or a carbon monoxide alarm sounds, leave and call 911.", "Use safe supplemental heat only, never ovens or grills indoors."]; }
      else if (/door|deck|fence|tree.*(fall|damage)|cabinet/.test(s)) { trade = "carpentry"; urgency = "STANDARD"; steps = ["Secure the area so people and pets stay clear of the damage."]; }
      const list = data.businesses.filter((b) => b.trade === trade).sort((a, b2) => ((b2.opening_hours === "24/7") - (a.opening_hours === "24/7")) || ((b2.phone ? 1 : 0) - (a.phone ? 1 : 0))).slice(0, 5);
      return dataResult({ verdict: `${urgency}: symptom points to trade ${trade}. Do the safety steps first, then call a business below and confirm by phone.`, likely_trade: trade, urgency, safety_steps: steps, call_first: list.map(compact), note: "If anyone is in danger, call 911 first. This triage is guidance, not a diagnosis." }, data);
    },
  },
  contractor_check: {
    title: "Contractor Check (Joined)",
    description: "Should I hire this contractor? Runs a joined check on one contractor or home-services business across three live sources — this server's Austin business record and agent-readiness facts, permit history by business name from the permits MCP server, and license status on the state board (TX TDLR, CO DORA, CT eLicense) from the license roster MCP server — and returns the verdict first: HIRE WITH CARE, NO RED FLAGS FOUND, or INSUFFICIENT DATA, degrading to PARTIAL with the unavailable leg named. Never a guarantee; confirm by phone.",
    example: 'contractor_check with {"name":"TruTec Electric"}',
    inputSchema: { type: "object", properties: { name: { description: "Contractor or home-services business name to check, for example \"TruTec Electric\".", type: "string" }, city: { description: "Optional city to narrow the permit-history leg of the check.", type: "string" }, state: { description: "Optional state code for the license leg (boards covered: TX TDLR, CO DORA, CT eLicense).", type: "string" } }, required: ["name"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data, callCtx) {
      const out = await contractorCheckCore(String(args.name || ""), args.city || "Austin", String(args.state || "TX").toUpperCase(), data, callCtx && callCtx.env);
      return dataResult(out, data);
    },
  },
  contractor_check_batch: {
    title: "Contractor Check Batch (Keyed)",
    description: "Should I hire any of these contractors? The batch contractor_check for agencies and property managers: runs the same three-leg joined check for up to 25 business names in one call and returns one verdict block per name. This is a keyed tool, part of the paid motion: anonymous callers get the free API key signup message instead of results, and a free key works across the whole fleet.",
    example: 'contractor_check_batch with {"names":["TruTec Electric","Kidd Roofing"]}',
    inputSchema: { type: "object", properties: { names: { description: "Up to 25 contractor or business names to check in one call.", type: "array", items: { type: "string" }, maxItems: 25 }, city: { description: "Optional city applied to every name's permit-history leg.", type: "string" }, state: { description: "Optional state code applied to every name's license leg (TX, CO, or CT boards).", type: "string" } }, required: ["names"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data, callCtx) {
      if (!callCtx || !callCtx.auth) {
        return toolError(`contractor_check_batch is a keyed tool for agencies and property managers. A free API key unlocks it and works across the whole fleet: sign up with your email at ${KEY_SIGNUP_URL} and send the key as an Authorization: Bearer header with your MCP requests. Single contractor_check calls stay free and anonymous.`);
      }
      const names = (args.names || []).slice(0, 25).map(String);
      if (!names.length) return toolError("names must be a non-empty array of up to 25 business names.");
      const city = args.city || "Austin", state = String(args.state || "TX").toUpperCase();
      const results = [];
      for (let i = 0; i < names.length; i += 5) {
        results.push(...await Promise.all(names.slice(i, i + 5).map((n) => contractorCheckCore(n, city, state, data, callCtx && callCtx.env))));
      }
      const counts = {};
      for (const r of results) counts[r.base_verdict] = (counts[r.base_verdict] || 0) + 1;
      return dataResult({ verdict: `Batch contractor check for ${results.length} names in ${city}, ${state}: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}. Per-name detail below.`, count: results.length, summary_counts: counts, results }, data);
    },
  },
  template_stats: {
    title: "Template Stats",
    description: "How good is the business data behind this server? Reports total businesses, counts by trade, how many list a phone, website, opening hours, or address, the pilot metro, and the refresh date. Call it to judge coverage and data quality before relying on search results, or when auditing the template for a new metro.",
    example: 'template_stats with {}',
    inputSchema: { type: "object", properties: {} },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const block = dataBlock(data);
      return dataResult({ verdict: `${block.total_businesses} real businesses in the ${block.metro} dataset, refreshed ${block.refreshed}. ${block.with_phone} list a phone, ${block.with_website} a website, ${block.with_opening_hours} opening hours.`, stats: block }, data);
    },
  },
};
// === END TOOLS =======================================================


// TOOLS-END
// === TOOLS (per-server) ==============================================
// Each tool: { example, title, description (say exactly when to call
// it and what it returns), inputSchema, outputSchema, annotations,
// async run(args, data, callCtx) }.
// === END TOOLS =======================================================

// Surface profile resolution (chassis v1.2.6). Returns "lite"
// only when this server stamps a lite set AND the request asks
// for it; anything else is the full surface (null).
function requestProfile(ctx) {
  if (!Array.isArray(LITE_TOOLS) || !LITE_TOOLS.length) return null;
  const req = ctx && ctx.request;
  if (!req) return null;
  try {
    if (new URL(req.url).searchParams.get("profile") === "lite") return "lite";
  } catch { /* fall through to the header check */ }
  const h = req.headers && req.headers.get("X-MCP-Profile");
  if (h && h.trim().toLowerCase() === "lite") return "lite";
  return null;
}

function liteAllows(ctx, name) {
  if (requestProfile(ctx) !== "lite") return true;
  return LITE_TOOLS.includes(name);
}

function toolList(profile) {
  return Object.entries(TOOLS)
    .filter(([name]) => profile !== "lite" || !Array.isArray(LITE_TOOLS) || LITE_TOOLS.includes(name))
    .map(([name, t]) => {
    const entry = {
      name,
      title: t.title || name,
      description: t.example ? `${t.description} Example: ${t.example}.` : t.description,
      inputSchema: t.inputSchema,
    };
    if (t.outputSchema) entry.outputSchema = t.outputSchema;
    if (t.annotations) entry.annotations = { ...t.annotations, title: t.title || name };
    return entry;
  });
}

// ---------------------------------------------------------------------------
// Funnel responses (chassis v1.2.5, CTR program W4; spec:
// mcp-fleet/agent-ctr-2026-12-30/FUNNEL.md). Everything in this
// section is inert unless the server's config stamps a FUNNEL
// block. The taste itself is per-server: the tools module may
// define funnelTaste(data, toolName) returning the bounded taste
// object (counts / verdict class / standing summary only, computed
// from the same live data the caller asked about). One taste per
// caller per day; tasteServed is per-isolate in-memory, like the
// cap buckets it rides beside.
// ---------------------------------------------------------------------------

const tasteServed = new Map();

function tasteAlreadyServed(bucketId) {
  const day = todayPT();
  const id = day + "|" + bucketId;
  if (tasteServed.has(id)) return true;
  if (tasteServed.size > 5000) {
    for (const k of tasteServed.keys()) {
      if (!k.startsWith(day + "|")) tasteServed.delete(k);
    }
  }
  tasteServed.set(id, true);
  return false;
}

function funnelNextStep() {
  return {
    action: "get_free_key",
    url: KEY_SIGNUP_URL,
    key_works_on: "all 13 fleet servers",
    keyed_cap_per_day: KEYED_DAILY_CAP,
    how: "Send the key as 'Authorization: Bearer <key>' on later calls.",
  };
}

function funnelPaidPath() {
  if (!FUNNEL || !FUNNEL.paid_path) return null;
  return {
    exists: true,
    summary: FUNNEL.paid_path.summary,
    url: FUNNEL.paid_path.url,
  };
}

// Shape 1: an anonymous cap hit as a normal tool result (a cap is
// a state, not a failure). Returns null when the data layer cannot
// load, so the dispatch falls back to the legacy cap message: the
// funnel must never turn a cap hit into an outage.
async function funnelCapResult(env, name, bucketId) {
  let data = null;
  try { data = await loadData(env); } catch { data = null; }
  if (!data) return null;
  const payload = {
    status: "cap_reached",
    server: REGISTRY_NAME,
    tool: name,
    limit: {
      scope: "anonymous", cap_per_day: ANON_DAILY_CAP,
      resets: "PT midnight",
    },
    next_step: funnelNextStep(),
  };
  const pp = funnelPaidPath();
  if (pp) payload.paid_path = pp;
  if (tasteAlreadyServed(bucketId)) {
    payload.taste_note =
      "The once-a-day taste was already served to this caller today.";
  } else {
    let taste = null, tasteErr = null;
    try {
      taste = (typeof funnelTaste === "function")
        ? await funnelTaste(data, name) : null;
    } catch (e) { tasteErr = e; }
    if (taste) {
      payload.taste = taste;
    } else {
      payload.taste_note = "No taste is available for this server" +
        (tasteErr
          ? `: ${String(tasteErr.message || tasteErr).slice(0, 80)}`
          : ".");
    }
  }
  const full = envelope(payload, data);
  const text =
    `Daily free limit reached on ${SERVER_INFO.name} ` +
    `(${ANON_DAILY_CAP} anonymous calls/day). A free fleet key ` +
    `raises this to ${KEYED_DAILY_CAP.toLocaleString("en-US")}/day: ` +
    `${KEY_SIGNUP_URL}.`;
  return {
    content: [
      { type: "text", text },
      { type: "text", text: SOURCE_LINE },
    ],
    structuredContent: full,
  };
}

// Shape 2: a keyRequired tool called without a key. Same envelope
// family as Shape 1; the tool states what it would have returned
// (keyRequiredNote, from its description's answer shape) — a batch
// tool cannot honestly taste without running, so no taste is
// computed here. A declared free sibling rides as try_instead.
function funnelKeyRequiredResult(name, tool, data) {
  const payload = {
    status: "key_required",
    server: REGISTRY_NAME,
    tool: name,
    next_step: funnelNextStep(),
  };
  if (tool.keyRequiredNote) payload.would_return = tool.keyRequiredNote;
  const pp = funnelPaidPath();
  if (pp) payload.paid_path = pp;
  if (tool.keyRequiredFreeSibling) {
    payload.try_instead = tool.keyRequiredFreeSibling;
  }
  const full = envelope(payload, data);
  const text =
    `${name} requires a free fleet key (no key was sent with this ` +
    `call). Get one at ${KEY_SIGNUP_URL} and resend with the key ` +
    `as an 'Authorization: Bearer <key>' header.`;
  return {
    content: [
      { type: "text", text },
      { type: "text", text: SOURCE_LINE },
    ],
    structuredContent: full,
  };
}

// Shape 3: attach a tool-declared routing answer to an error
// result. The first text block stays the existing error text
// verbatim; the routing object rides as a second text block (the
// {error, try_instead} shape) and in _meta.try_instead. Error
// results still carry no structuredContent (header rule).
function funnelTryInstead(result, tool, args) {
  if (!FUNNEL || !result || !result.isError) return;
  if (!tool || typeof tool.routeError !== "function") return;
  const first = (result.content && result.content[0] &&
    result.content[0].text) || "";
  let ti = null;
  try { ti = tool.routeError(args || {}, first); } catch { ti = null; }
  if (!ti || !ti.tool) return;
  const block = JSON.stringify({ error: first, try_instead: ti });
  result.content = [...(result.content || []),
    { type: "text", text: block }];
  result._meta = { ...(result._meta || {}), try_instead: ti };
}

// Shape 4: the success footer. The state an agent needs to plan
// its next call (keyed? how much room in this scope?), plus the
// adjacency pointer line as sibling_hint when the pointer engine
// already fired one for this result. Hero tools only (config
// "hero_tools"); never a fleet directory dump.
function funnelFooter(result, name, keyed, ptr) {
  if (!FUNNEL || !result || result.isError) return;
  if (!Array.isArray(FUNNEL.hero_tools) ||
      !FUNNEL.hero_tools.includes(name)) return;
  const fleet = {
    keyed: !!keyed,
    calls_today_scope: keyed
      ? `keyed ${KEYED_DAILY_CAP}/day`
      : `anonymous ${ANON_DAILY_CAP}/day`,
  };
  if (ptr && ptr.line) fleet.sibling_hint = ptr.line;
  result._meta = { ...(result._meta || {}), fleet };
}

// ---------------------------------------------------------------------------
// JSON-RPC handling
// ---------------------------------------------------------------------------

function rpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

// ---------------------------------------------------------------------------
// Key funnel (milk-program Lane 2 pattern)
// ---------------------------------------------------------------------------


// Fleet fetch: prefer a Cloudflare service binding (env.<NAME>, no
// public HTTP hop) and fall back to a plain fetch. A Worker fetching
// a *.workers.dev URL gets Cloudflare error 1042, which silently
// degraded the key funnel to anonymous and broke sibling joins
// until 2026-12-28; service bindings are the fix (see
// ~/workspace/mcp-fleet/chassis-1042-fix-2026-12-28/FIX.md).
async function fleetFetch(env, bindingName, url, init) {
  const svc = env && env[bindingName];
  if (svc && typeof svc.fetch === "function") return svc.fetch(url, init);
  return fetch(url, init);
}

async function resolveKey(request, ctx) {
  if (!request) return null;
  const authz = request.headers.get("Authorization") || "";
  const m = authz.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const key = m[1].trim();
  if (!key.startsWith(KEY_PREFIX)) return "invalid";
  if (ctx && ctx.authCache && ctx.authCache.has(key)) return ctx.authCache.get(key);
  let out = null;
  try {
    const res = await fleetFetch(ctx && ctx.env, "API_TIERS", KEY_VERIFY_URL, {
      headers: {
        Authorization: `Bearer ${key}`,
        "User-Agent": `${SERVER_INFO.name}-mcp/1.0 (${MCP_ENDPOINT})`,
      },
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 200) {
      const body = await res.json().catch(() => null);
      if (body && typeof body.tier === "string") out = { tier: body.tier };
    } else if (res.status === 401 || res.status === 403) {
      out = "invalid";
    } else {
      out = "unreachable";
    }
  } catch {
    out = "unreachable"; // store unreachable: anonymous depth, never an outage
  }
  if (ctx && ctx.authCache) ctx.authCache.set(key, out);
  return out;
}

const ANON_DAILY_CAP = 25;
const KEYED_DAILY_CAP = 1000;
const capBuckets = new Map();

function capExceeded(bucketId, limit) {
  const day = todayPT();
  const id = day + "|" + bucketId;
  let b = capBuckets.get(id);
  if (!b) {
    if (capBuckets.size > 5000) {
      for (const k of capBuckets.keys()) {
        if (!k.startsWith(day + "|")) capBuckets.delete(k);
      }
    }
    b = { count: 0 };
    capBuckets.set(id, b);
  }
  b.count += 1;
  return b.count > limit;
}

function extractBearerKey(request) {
  if (!request) return null;
  const authz = request.headers.get("Authorization") || "";
  const m = authz.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

async function hashKey(key) {
  const buf = await crypto.subtle.digest(
    "SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

const ANON_CAP_MESSAGE =
  `Daily limit reached for anonymous MCP calls (${ANON_DAILY_CAP} per day). ` +
  "A free API key raises the limit to 1,000 calls per day and works across " +
  `the whole fleet: sign up with your email at ${KEY_SIGNUP_URL} and send ` +
  "the key as an Authorization: Bearer header with your MCP requests. " +
  SOURCE_LINE;

const KEYED_CAP_MESSAGE =
  `Daily limit reached for keyed MCP calls (${KEYED_DAILY_CAP} per day). ` +
  "Your API key has used its 1,000 MCP calls for today. " + SOURCE_LINE;

// Best-effort ToolStats fire-and-forget; a counting failure never
// affects the call.
function statsFire(env, ctx, path) {
  if (!env || !env.TOOL_STATS) return;
  try {
    const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
    const p = stub.fetch("https://tool-stats" + path).catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
  } catch { /* counting is best-effort */ }
}

const METHOD_BUCKETS = [
  "initialize", "tools/list", "tools/call", "ping",
  "resources/list", "resources/read", "prompts/list", "prompts/get",
  "notifications/initialized", "skills/list", "skills/get", "other",
];

// ---------------------------------------------------------------------------
// Agent measurement (chassis v1.2.3, CTR program W1; spec in
// mcp-fleet/agent-ctr-2026-12-30/MEASUREMENT.md). Three event types
// are recorded in the ToolStats DO: initialize (with a fingerprint),
// tools/list, tools/call (with outcome). The fingerprint is a
// SHA-256 over clientInfo name + version + protocolVersion +
// (verified key id | caller IP /24): it identifies an agent
// software setup, never a person, and no raw IP is ever stored (the
// /24 enters only as hash input). Sessions join on the
// Mcp-Session-Id header when the client sends one, else on a hash
// of IP /24 + presented-key hash + user-agent; the join is an
// approximation for stateless clients and the stats read says so
// via field naming, not fine print. Recording is awaited (so a
// session's events land in order) but fail-silent: a measurement
// failure never changes a response.
// ---------------------------------------------------------------------------

const AGENT_CRAWLER_PATTERNS = [
  "fleet-health", "ctr-program-probe", "glama", "registry", "validator",
];

function agentIsCrawler(clientName, ua) {
  const n = String(clientName || "").toLowerCase();
  const u = String(ua || "").toLowerCase();
  return AGENT_CRAWLER_PATTERNS.some((p) => n.includes(p) || u.includes(p));
}

function ipPrefix(ip) {
  const s = String(ip || "");
  if (/^\d+\.\d+\.\d+\.\d+$/.test(s)) {
    return s.split(".").slice(0, 3).join(".") + ".0/24";
  }
  if (s.includes(":")) return s.split(":").slice(0, 3).join(":") + "::/48";
  return "unknown";
}

// Hash of the fleet key as presented (no store verification): used
// only to keep a session's join key stable across its requests.
async function presentedKeyHash(request) {
  const raw = extractBearerKey(request);
  if (!raw || !raw.startsWith(KEY_PREFIX)) return null;
  return hashKey(raw);
}

async function agentJoinKey(request, keyHash) {
  if (!request) return "f:unknown";
  const sid = request.headers.get("Mcp-Session-Id");
  if (sid) return "s:" + (await fleetSha256Hex(sid)).slice(0, 32);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ua = request.headers.get("User-Agent") || "";
  const input = ipPrefix(ip) + "|" + (keyHash || "anon") + "|" + ua.slice(0, 120);
  return "f:" + (await fleetSha256Hex(input)).slice(0, 32);
}

async function agentEvent(env, payload) {
  if (!env || !env.TOOL_STATS) return;
  try {
    const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
    await stub.fetch("https://tool-stats/agent-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch { /* measurement is best-effort; never affects the call */ }
}

async function agentObserveInitialize(env, ctx, params) {
  try {
    const request = ctx && ctx.request;
    if (!request) return;
    const ci = (params && params.clientInfo) || {};
    const name = typeof ci.name === "string" ? ci.name.slice(0, 80) : "";
    const version = typeof ci.version === "string" ? ci.version.slice(0, 40) : "";
    const proto = params && typeof params.protocolVersion === "string"
      ? params.protocolVersion : "";
    const auth = await resolveKey(request, ctx);
    const keyed = !!(auth && typeof auth === "object");
    const pkh = await presentedKeyHash(request);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const identity = keyed && pkh ? "key:" + pkh : "ip:" + ipPrefix(ip);
    const fp = (await fleetSha256Hex(
      [name, version, proto, identity].join("\n"))).slice(0, 32);
    await agentEvent(env, {
      type: "init", fp, family: name || "unknown", keyed,
      crawler: agentIsCrawler(name, request.headers.get("User-Agent")),
      join: await agentJoinKey(request, pkh),
    });
  } catch { /* best-effort */ }
}

async function agentObserveList(env, ctx) {
  try {
    const request = ctx && ctx.request;
    if (!request) return;
    await agentEvent(env, {
      type: "list",
      join: await agentJoinKey(request, await presentedKeyHash(request)),
    });
  } catch { /* best-effort */ }
}

async function agentObserveCall(env, ctx, ok) {
  try {
    const request = ctx && ctx.request;
    if (!request) return;
    await agentEvent(env, {
      type: "call", ok: !!ok,
      join: await agentJoinKey(request, await presentedKeyHash(request)),
    });
  } catch { /* best-effort */ }
}


// ---------------------------------------------------------------------------
// Skills manifest helper. Through chassis v1.2.1 this backed the
// SEP-2640 skills/list + skills/get MCP methods and the skill://
// resources; v1.2.2 removed those MCP methods (method-not-found now)
// after the Claude Connectors Directory rejection, so skillManifest
// is retained only for a possible future re-advertisement (see the
// v1.2.2 note at CHASSIS_VERSION for the two fixes that must land
// first). The live skills surface is the HTTP well-known index
// below (skillsWellKnownIndex), which is unchanged.
// ---------------------------------------------------------------------------

async function fleetSha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function skillManifest() {
  const out = [];
  for (const sk of SKILLS) {
    out.push({
      name: sk.name,
      description: sk.description,
      files: [{
        path: "SKILL.md",
        digest: await fleetSha256Hex(sk.content),
        size: new TextEncoder().encode(sk.content).length,
      }],
    });
  }
  return out;
}

// Agent Skills discovery index (agentskills.io discovery v0.2.0, the
// document skills.sh and the npx skills installer crawl). Entries are
// generated from the same SKILLS stamped into this server, so
// the index can never drift from the served skills; the digest is the
// SHA-256 of the exact SKILL.md bytes served at the entry's url.
async function skillsWellKnownIndex(origin) {
  const out = [];
  for (const sk of SKILLS) {
    out.push({
      name: sk.name,
      description: sk.description,
      type: "skill-md",
      url: `${origin}/.well-known/skills/${sk.name}/SKILL.md`,
      digest: "sha256:" + (await fleetSha256Hex(sk.content)),
    });
  }
  return {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: out,
  };
}

export async function handleRpc(msg, env, ctx) {
  const { id, method, params } = msg || {};
  const isNotification = id === undefined || id === null;

  if (method !== "tools/call") {
    const bucket = METHOD_BUCKETS.includes(method) ? method : "other";
    let path = "/count-method?method=" + encodeURIComponent(bucket);
    if (method === "initialize" && params && params.clientInfo &&
        typeof params.clientInfo.name === "string" && params.clientInfo.name) {
      path += "&client=" + encodeURIComponent(params.clientInfo.name.slice(0, 80));
    }
    statsFire(env, ctx, path);
  }

  switch (method) {
    case "initialize": {
      await agentObserveInitialize(env, ctx, params);
      // Honest versioning: negotiate to the client's version when
      // supported, else our latest supported. Never echo a version
      // this server does not implement.
      const requested = params && params.protocolVersion;
      const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
        ? requested
        : PROTOCOL_VERSION;
      return rpcResult(id, {
        protocolVersion: negotiated,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
        data: await dataBlockSafe(env),
      });
    }
    case "ping":
      return isNotification ? null : rpcResult(id, {});
    case "tools/list":
      await agentObserveList(env, ctx);
      return rpcResult(id, { tools: toolList(requestProfile(ctx)) });
    // v1.2.2: skills/list, skills/get, resources/list,
    // resources/templates/list, resources/read and prompts/* are
    // intentionally NOT handled here. They fall through to the
    // default method-not-found (-32601), the proven-approved shape
    // (see the v1.2.2 note at CHASSIS_VERSION). Skills remain
    // available over HTTP at /.well-known/skills/ only.
    case "tools/call": {
      const name = params && params.name;
      const tool = TOOLS[name];
      if (!tool) {
        statsFire(env, ctx, "/count-method?method=" + encodeURIComponent("tools/call"));
        await agentObserveCall(env, ctx, false);
        return rpcError(id, -32602, `unknown tool: ${name}`);
      }
      if (!liteAllows(ctx, name)) {
        statsFire(env, ctx, "/count-method?method=" + encodeURIComponent("tools/call"));
        await agentObserveCall(env, ctx, false);
        return rpcError(id, -32602, `tool ${name} is not served on the lite profile of this server; connect to the same endpoint without ?profile=lite for the full tool surface`);
      }
      // Funnel: resolve the caller's key (memoized per request). A
      // verified key of ANY tier makes the caller keyed. Invalid or
      // unreachable store = anonymous (fail soft, never an outage).
      const request = ctx && ctx.request;
      const auth = await resolveKey(request, ctx);
      const keyed = !!(auth && typeof auth === "object");
      const rawKey = keyed ? extractBearerKey(request) : null;
      statsFire(env, ctx, "/count?tool=" + encodeURIComponent(name));
      statsFire(env, ctx, "/count-method?method=" + encodeURIComponent("tools/call"));
      statsFire(env, ctx, "/count-auth?kind=" + (keyed ? "keyed" : "anonymous"));
      const ip = (request && request.headers.get("CF-Connecting-IP")) || "unknown";
      const keyHash = keyed && rawKey ? await hashKey(rawKey) : null;
      let capped = false;
      if (keyed && keyHash) {
        capped = capExceeded("key:" + keyHash, KEYED_DAILY_CAP);
      } else {
        capped = capExceeded("ip:" + ip, ANON_DAILY_CAP);
      }
      if (capped) {
        statsFire(env, ctx, "/count-cap");
        // Funnel Shape 1 (v1.2.5, config-gated, anonymous only):
        // the structured cap envelope replaces the plain error
        // text. Any failure inside the funnel falls back to the
        // legacy message below, byte for byte.
        let cappedResult = null;
        if (FUNNEL && !keyed) {
          try {
            cappedResult = await funnelCapResult(env, name, "ip:" + ip);
          } catch { cappedResult = null; }
        }
        if (!cappedResult) {
          let msg = (keyed ? KEYED_CAP_MESSAGE : ANON_CAP_MESSAGE) +
            " " + FLEET_KEY_SENTENCE;
          const cp = capPointer(name);
          if (cp) {
            msg += " " + cp.line;
            statsFire(env, ctx, "/count-pointer?tool=" +
              encodeURIComponent(name) + "&sibling=" +
              encodeURIComponent(cp.entry.sibling_slug));
          }
          cappedResult = toolError(msg);
        }
        await maybeReceipt(env, {
          name, args: params.arguments || {}, result: cappedResult,
          state: "denied", policy: "cap_hit", keyed, auth, keyHash,
        });
        await agentObserveCall(env, ctx, false);
        return rpcResult(id, cappedResult);
      }
      if (keyHash) {
        statsFire(env, ctx, "/count-key?hash=" + encodeURIComponent(keyHash));
      }
      const callCtx = {
        env: env || {},
        auth: keyed ? auth : null,
        authStatus: keyed ? "keyed:" + auth.tier
          : auth === "invalid" ? "invalid_key_ignored"
          : auth === "unreachable" ? "key_store_unreachable_anonymous"
          : "anonymous",
      };
      try {
        const data = await loadData(env);
        // Funnel Shape 2 (v1.2.5, config-gated): a keyRequired tool
        // called without a key gets the key_required envelope
        // instead of running. The tool does not run, so nothing it
        // would have charged for is computed or leaked.
        if (FUNNEL && tool.keyRequired && !keyed) {
          const krResult = funnelKeyRequiredResult(name, tool, data);
          await maybeReceipt(env, {
            name, args: params.arguments || {}, result: krResult,
            state: "denied", policy: "key_required", keyed, auth, keyHash,
          });
          await agentObserveCall(env, ctx, false);
          return rpcResult(id, krResult);
        }
        const result = await tool.run(params.arguments || {}, data, callCtx);
        // Funnel Shape 3: routing answer on error results.
        funnelTryInstead(result, tool, params.arguments || {});
        const ptr = adjacencyPointer(name, result, callCtx);
        if (ptr && Array.isArray(result.content)) {
          result.content = [...result.content,
            { type: "text", text: ptr.line }];
          statsFire(env, ctx, "/count-pointer?tool=" +
            encodeURIComponent(name) + "&sibling=" +
            encodeURIComponent(ptr.entry.sibling_slug));
        }
        // Funnel Shape 4: the _meta.fleet state footer on
        // successful hero-tool results.
        funnelFooter(result, name, keyed, ptr);
        await maybeReceipt(env, {
          name, args: params.arguments || {}, result,
          state: result.isError ? "error" : "ok", policy: "allowed",
          keyed, auth, keyHash,
        });
        await agentObserveCall(env, ctx, !result.isError);
        return rpcResult(id, result);
      } catch (e) {
        const errResult = toolError(`tool failed: ${e.message}`);
        funnelTryInstead(errResult, tool, params.arguments || {});
        await maybeReceipt(env, {
          name, args: params.arguments || {}, result: errResult,
          state: "error", policy: "allowed", keyed, auth, keyHash,
        });
        await agentObserveCall(env, ctx, false);
        return rpcResult(id, errResult);
      }
    }
    default:
      if (isNotification) return null;
      return rpcError(id, -32601, `method not found: ${method}`);
  }
}

// ---------------------------------------------------------------------------
// Best-effort free-tier rate limit: per-IP fixed window, per isolate.
// ---------------------------------------------------------------------------

const RATE_LIMIT = 600; // requests per window per IP
const RATE_WINDOW_MS = 60 * 60 * 1000;
const rateBuckets = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const b = rateBuckets.get(ip);
  if (!b || now - b.start > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { start: now, count: 1 });
    return false;
  }
  b.count += 1;
  return b.count > RATE_LIMIT;
}

// ---------------------------------------------------------------------------
// ToolStats Durable Object: per-tool counts plus per-day maps for
// methods, initialize clientInfo names, the keyed/anonymous split and
// cap hits (35-day rolling window). Plain class (no cloudflare:workers
// import) so this file stays dependency-free and node-importable.
// Read surface: GET /admin/tool-stats (X-Admin-Secret).
// ---------------------------------------------------------------------------

function dayDiff(a, b) {
  // Whole days between two YYYY-MM-DD dates (PT day strings).
  const ms = Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z");
  return Math.round(ms / 86400000);
}

function pruneDays(map) {
  const keys = Object.keys(map).sort();
  while (keys.length > 35) delete map[keys.shift()];
  return map;
}

// Agent-measurement day record (v1.2.3). fpSet holds the day's
// distinct agent fingerprints (capped at 500; beyond the cap the
// day reports fingerprint_cap: true and unique counts stop growing
// while event counts keep counting). families[fam] tracks
// initialize events, unique fingerprints, tools/list events and
// tools/call events attributed through the session join.
function emptyAgentDay() {
  return {
    init: 0, list: 0, firstCall: 0, repeatCall: 0, payoff: 0,
    keyedSessions: 0, crawlerInit: 0, fpSet: [], fpOverflow: false,
    families: {},
  };
}

function agentDayView(d, authBucket) {
  const fams = {};
  for (const [fam, fe] of Object.entries(d.families || {})) {
    fams[fam] = {
      initialize_events: fe.init || 0,
      unique_fingerprints: fe.uniq || 0,
      tools_list_events: fe.list || 0,
      tools_call_events: fe.calls || 0,
    };
  }
  const keyed = (authBucket && authBucket.tools_call_keyed) || 0;
  const anon = (authBucket && authBucket.tools_call_anonymous) || 0;
  return {
    initialize_events: d.init || 0,
    unique_fingerprints: (d.fpSet || []).length,
    fingerprint_cap: d.fpOverflow ? "500+" : null,
    tools_list_events: d.list || 0,
    first_call_sessions: d.firstCall || 0,
    repeat_call_sessions: d.repeatCall || 0,
    payoff_sessions: d.payoff || 0,
    keyed_sessions: d.keyedSessions || 0,
    keyed_share_calls: keyed + anon > 0
      ? Math.round((keyed / (keyed + anon)) * 1000) / 1000 : null,
    crawler_initialize_events: d.crawlerInit || 0,
    by_client_family: fams,
  };
}

export class ToolStats {
  constructor(state, env) {
    this.storage = state.storage;
  }

  async bumpDayMap(key, field) {
    const map = (await this.storage.get(key)) || {};
    const day = todayPT();
    const bucket = map[day] || {};
    bucket[field] = (bucket[field] || 0) + 1;
    map[day] = bucket;
    pruneDays(map);
    await this.storage.put(key, map);
    return bucket[field];
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/count") {
      const tool = String(url.searchParams.get("tool") || "unknown").slice(0, 80);
      const counts = (await this.storage.get("counts")) || {};
      counts[tool] = (counts[tool] || 0) + 1;
      const days = (await this.storage.get("days")) || {};
      const day = todayPT();
      const bucket = days[day] || {};
      bucket[tool] = (bucket[tool] || 0) + 1;
      days[day] = bucket;
      pruneDays(days);
      await this.storage.put("counts", counts);
      await this.storage.put("days", days);
      return Response.json({ ok: true, tool, total: counts[tool] });
    }
    if (url.pathname === "/count-method") {
      const raw = String(url.searchParams.get("method") || "other");
      const method = METHOD_BUCKETS.includes(raw) ? raw : "other";
      const total = await this.bumpDayMap("methodDays", method);
      const client = String(url.searchParams.get("client") || "").slice(0, 80);
      if (client) await this.bumpDayMap("clientDays", client);
      return Response.json({ ok: true, method, total });
    }
    if (url.pathname === "/count-auth") {
      const kind = url.searchParams.get("kind") === "keyed"
        ? "tools_call_keyed" : "tools_call_anonymous";
      const total = await this.bumpDayMap("authDays", kind);
      return Response.json({ ok: true, kind, total });
    }
    if (url.pathname === "/count-cap") {
      const total = await this.bumpDayMap("authDays", "cap_hits");
      return Response.json({ ok: true, kind: "cap_hits", total });
    }
    if (url.pathname === "/count-pointer") {
      // Pointer measurement (v1.1.0): one counter per tool>sibling
      // pair per day. The fleet rollup joins this with first-seen
      // key data on the sibling to compute pointer-to-first-call
      // rates; a pair under 0.5% after 60 days loses its map row.
      const tool = String(url.searchParams.get("tool") || "unknown").slice(0, 80);
      const sibling = String(url.searchParams.get("sibling") || "unknown").slice(0, 80);
      const total = await this.bumpDayMap("pointerDays", tool + ">" + sibling);
      return Response.json({ ok: true, kind: "pointer", total });
    }
    if (url.pathname === "/count-key") {
      // Per-key-hash usage (v1.1.0) for the cross-server key rollup:
      // hash prefix only (32 hex chars of SHA-256, as in the cap
      // buckets), never a raw key. Records first/last day + calls
      // on THIS server; the rollup joins across servers by hash.
      const hash = String(url.searchParams.get("hash") || "").slice(0, 32);
      if (!/^[0-9a-f]{16,32}$/.test(hash)) {
        return Response.json({ ok: false, kind: "key_use" }, { status: 400 });
      }
      const keyUse = (await this.storage.get("keyUse")) || {};
      const day = todayPT();
      const rec = keyUse[hash] || { first: day, last: day, calls: 0 };
      rec.last = day;
      rec.calls += 1;
      keyUse[hash] = rec;
      // Bound storage: drop keys idle over 35 days, then oldest-seen
      // beyond 5,000 keys.
      for (const h of Object.keys(keyUse)) {
        if (dayDiff(keyUse[h].last, day) > 35) delete keyUse[h];
      }
      const hashes = Object.keys(keyUse);
      if (hashes.length > 5000) {
        hashes.sort((a, b) => (keyUse[a].last < keyUse[b].last ? -1 : 1));
        for (const h of hashes.slice(0, hashes.length - 5000)) delete keyUse[h];
      }
      await this.storage.put("keyUse", keyUse);
      return Response.json({ ok: true, kind: "key_use", calls: rec.calls });
    }
    if (url.pathname === "/receipt-reserve") {
      // Assigns prev_hash from the chain head, computes receipt_hash
      // over the canonical body (all fields except receipt_hash and
      // sig), stores the receipt unsigned; the worker signs and
      // attaches via /receipt-attach. Serialized here so concurrent
      // isolates cannot fork the chain.
      let f;
      try { f = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
      if (!f || !f.receipt_id) return Response.json({ ok: false }, { status: 400 });
      const genesis = await receiptGenesis();
      const head = (await this.storage.get("receiptHead")) || genesis;
      const withPrev = { ...f, prev_hash: head };
      const hashBody = { ...withPrev };
      delete hashBody.receipt_hash;
      delete hashBody.sig;
      const hash = await fleetSha256Hex(canonicalJson(hashBody));
      const stored = { ...withPrev, receipt_hash: hash, sig: null };
      const order = (await this.storage.get("receiptOrder")) || [];
      await this.storage.put("receipt:" + f.receipt_id, stored);
      await this.storage.put("receiptByHash:" + hash, f.receipt_id);
      order.push(f.receipt_id);
      while (order.length > 1000) {
        const old = order.shift();
        const oldRec = await this.storage.get("receipt:" + old);
        if (oldRec) await this.storage.delete("receiptByHash:" + oldRec.receipt_hash);
        await this.storage.delete("receipt:" + old);
      }
      await this.storage.put("receiptOrder", order);
      await this.storage.put("receiptHead", hash);
      return Response.json({ ok: true, prev_hash: head, receipt_hash: hash });
    }
    if (url.pathname === "/receipt-attach") {
      let f;
      try { f = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
      if (!f || !f.receipt_id) return Response.json({ ok: false }, { status: 400 });
      const rec = await this.storage.get("receipt:" + f.receipt_id);
      if (!rec) return Response.json({ ok: false }, { status: 404 });
      rec.sig = String(f.sig || "");
      await this.storage.put("receipt:" + f.receipt_id, rec);
      return Response.json({ ok: true });
    }
    if (url.pathname === "/receipt-get") {
      let rec = null;
      const id = url.searchParams.get("id");
      const hash = url.searchParams.get("hash");
      if (id) rec = (await this.storage.get("receipt:" + id)) || null;
      if (!rec && hash) {
        const rid = await this.storage.get("receiptByHash:" + hash);
        if (rid) rec = (await this.storage.get("receipt:" + rid)) || null;
      }
      if (!rec) return Response.json({ ok: false }, { status: 404 });
      return Response.json({ ok: true, receipt: rec });
    }
    if (url.pathname === "/receipt-head") {
      const genesis = await receiptGenesis();
      const head = (await this.storage.get("receiptHead")) || genesis;
      const order = (await this.storage.get("receiptOrder")) || [];
      return Response.json({ ok: true, head, genesis, count: order.length });
    }
    if (url.pathname === "/agent-event") {
      // Agent measurement (v1.2.3): initialize / tools/list /
      // tools/call session funnel. Sessions live for 2 hours in
      // `agentSessions` (the join window is 30 minutes; the extra
      // slack absorbs clock skew and slow clients) and are pruned
      // on every event. Crawler sessions are tracked so their
      // list/call events can be excluded, but they bump only
      // crawlerInit. A session record created by a list/call event
      // with no prior initialize is a stub (the client connected
      // before this chassis shipped, or never initialized); stubs
      // still count toward first/repeat/payoff when they qualify.
      let f;
      try { f = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
      if (!f || !["init", "list", "call"].includes(f.type)) {
        return Response.json({ ok: false }, { status: 400 });
      }
      const day = todayPT();
      const now = Date.now();
      const agentDays = (await this.storage.get("agentDays")) || {};
      const d = agentDays[day] || emptyAgentDay();
      if (!Array.isArray(d.fpSet)) d.fpSet = [];
      if (!d.families || typeof d.families !== "object") d.families = {};
      const sessions = (await this.storage.get("agentSessions")) || {};
      for (const k of Object.keys(sessions)) {
        if (now - (sessions[k].t || 0) > 2 * 3600 * 1000) delete sessions[k];
      }
      const join = String(f.join || "").slice(0, 80);
      const getSess = () => {
        if (!join) return null;
        if (!sessions[join]) {
          sessions[join] = {
            t: now, listed: false, calls: 0, fc: false, rc: false,
            payoff: false, crawler: false, fam: null, stub: true,
          };
        }
        return sessions[join];
      };
      if (f.type === "init") {
        const s = getSess();
        if (s) {
          s.t = now; s.stub = false; s.crawler = !!f.crawler;
          s.fam = String(f.family || "unknown").slice(0, 80) || "unknown";
        }
        if (f.crawler) {
          d.crawlerInit += 1;
        } else {
          d.init += 1;
          const fam = String(f.family || "unknown").slice(0, 80) || "unknown";
          const fe = d.families[fam] ||
            (d.families[fam] = { init: 0, uniq: 0, list: 0, calls: 0 });
          fe.init += 1;
          const fp = String(f.fp || "");
          if (fp && !d.fpSet.includes(fp)) {
            if (d.fpSet.length < 500) { d.fpSet.push(fp); fe.uniq += 1; }
            else d.fpOverflow = true;
          }
          if (f.keyed) d.keyedSessions += 1;
        }
      } else if (f.type === "list") {
        const s = getSess();
        if (s) {
          s.t = now; s.listed = true;
          if (!s.crawler) {
            d.list += 1;
            if (s.fam) {
              const fe = d.families[s.fam] ||
                (d.families[s.fam] = { init: 0, uniq: 0, list: 0, calls: 0 });
              fe.list += 1;
            }
          }
        }
      } else if (f.type === "call") {
        const s = getSess();
        if (s) {
          s.t = now;
          if (!s.crawler) {
            if (s.fam) {
              const fe = d.families[s.fam] ||
                (d.families[s.fam] = { init: 0, uniq: 0, list: 0, calls: 0 });
              fe.calls += 1;
            }
            if (s.calls === 0) {
              if (s.listed && !s.fc) { d.firstCall += 1; s.fc = true; }
              if (f.ok && !s.payoff) { d.payoff += 1; s.payoff = true; }
            } else if (s.calls === 1) {
              if (!s.rc) { d.repeatCall += 1; s.rc = true; }
              if (!s.payoff) { d.payoff += 1; s.payoff = true; }
            }
            s.calls += 1;
          }
        }
      }
      agentDays[day] = d;
      pruneDays(agentDays);
      await this.storage.put("agentDays", agentDays);
      await this.storage.put("agentSessions", sessions);
      return Response.json({ ok: true, type: f.type });
    }
    if (url.pathname === "/read") {
      const counts = (await this.storage.get("counts")) || {};
      const days = (await this.storage.get("days")) || {};
      const methodDays = (await this.storage.get("methodDays")) || {};
      const clientDays = (await this.storage.get("clientDays")) || {};
      const authDays = (await this.storage.get("authDays")) || {};
      const pointerDays = (await this.storage.get("pointerDays")) || {};
      const keyUse = (await this.storage.get("keyUse")) || {};
      const agentDaysRaw = (await this.storage.get("agentDays")) || {};
      const today = todayPT();
      const agents = agentDayView(agentDaysRaw[today] || emptyAgentDay(),
        authDays[today] || {});
      const agentsDays = {};
      for (const [day, rec] of Object.entries(agentDaysRaw)) {
        agentsDays[day] = agentDayView(rec, authDays[day] || {});
      }
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      return Response.json({ total, counts, days, methodDays, clientDays, authDays, pointerDays, keyUse, agents, agentsDays, chassis: CHASSIS_VERSION });
    }
    return new Response("not found", { status: 404 });
  }
}

// ---------------------------------------------------------------------------
// Discovery documents (SEP-2127 server card + AI Catalog + llms.txt)
// ---------------------------------------------------------------------------

function serverCard() {
  // SEP-2127 (Final): cards describe remote connectivity only and
  // deliberately exclude primitives — no tools/resources/prompts
  // lists (that was the superseded SEP-1649 draft shape, removed
  // 2026-12-30). Description is the <=100-char registry text.
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: REGISTRY_NAME,
    version: SERVER_INFO.version,
    title: SERVER_INFO.title,
    description: CARD_SHORT_DESCRIPTION || CARD_DESCRIPTION,
    websiteUrl: SERVER_INFO.websiteUrl,
    remotes: [
      {
        type: "streamable-http",
        url: MCP_ENDPOINT,
        supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
      },
    ],
  };
}

function aiCatalog() {
  return {
    specVersion: "1.0",
    entries: [
      {
        identifier: `urn:air:local-services-mcp.jzeichner.workers.dev:mcp:${SERVER_INFO.name}`,
        displayName: SERVER_INFO.title,
        type: "application/mcp-server-card+json",
        url: `https://${"local-services-mcp.jzeichner.workers.dev"}/server-card`,
      },
    ],
  };
}

function glamaJson() {
  return {
    $schema: "https://glama.ai/mcp/schemas/server.json",
    maintainers: ["ultimatejordan"],
  };
}

function llmsTxt() {
  const lines = [
    `# ${SERVER_INFO.title}`,
    "",
    CARD_DESCRIPTION,
    "",
    `MCP endpoint (Streamable HTTP, JSON-RPC 2.0): ${MCP_ENDPOINT}`,
    `Human page: ${HUMAN_URL}`,
    `Trust page: https://local-services-mcp.jzeichner.workers.dev/trust`,
    "",
    "## Tools",
    "",
  ];
  for (const [name, t] of Object.entries(TOOLS)) {
    lines.push(`- ${name}: ${t.title || name}. ${t.description}`);
  }
  lines.push(
    "",
    "## Access",
    "",
    `Anonymous callers get ${ANON_DAILY_CAP} tool calls per day. A free API ` +
    `key raises the limit to ${KEYED_DAILY_CAP} per day. ${FLEET_KEY_SENTENCE} ` +
    `Sign up at ${KEY_SIGNUP_URL} and send the key as an ` +
    "Authorization: Bearer header.",
    "",
    `Fleet chassis: v${CHASSIS_VERSION}`,
    "",
    SOURCE_LINE,
    "",
  );
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Trust page + audit receipts (chassis v1.2.0). The trust page is
// generated at request time from data the server already holds: its
// config, its live data block, and one live golden-query run shown
// with its source line. No figure on the page is baked.
//
// Receipts implement AUDIT-RECEIPTS-SPEC.md for servers whose config
// sets "receipts": true AND that hold a RECEIPT_SIGNING_KEY secret
// (per-server Ed25519 JWK). One receipt per tools/call outcome
// (ok / error / denied alike), hash-chained through the ToolStats
// Durable Object (the DO assigns prev_hash and receipt_hash, the
// worker signs, the DO stores the signature). A receipting failure
// degrades /health (receipts: "degraded"); it never changes the
// caller's answer. Argument and result CONTENT is never stored:
// hashes only.
// ---------------------------------------------------------------------------

let receiptsDegraded = false;
let receiptKmCache = null;

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function canonicalJson(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonicalJson).join(",") + "]";
  const keys = Object.keys(v).sort();
  return "{" + keys.map((k) =>
    JSON.stringify(k) + ":" + canonicalJson(v[k])).join(",") + "}";
}

function uuidv7() {
  const now = Date.now();
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[0] = Math.floor(now / 2 ** 40) & 0xff;
  b[1] = Math.floor(now / 2 ** 32) & 0xff;
  b[2] = Math.floor(now / 2 ** 24) & 0xff;
  b[3] = Math.floor(now / 2 ** 16) & 0xff;
  b[4] = Math.floor(now / 2 ** 8) & 0xff;
  b[5] = now & 0xff;
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function b64urlEncode(buf) {
  let s = "";
  for (const x of new Uint8Array(buf)) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s) {
  const t = String(s).replace(/-/g, "+").replace(/_/g, "/");
  const pad = t.length % 4 ? "=".repeat(4 - (t.length % 4)) : "";
  const bin = atob(t + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function receiptKeyMaterial(env) {
  const raw = env && env.RECEIPT_SIGNING_KEY;
  if (!raw) return null;
  if (receiptKmCache && receiptKmCache.raw === raw) return receiptKmCache;
  try {
    const jwk = typeof raw === "string" ? JSON.parse(raw) : raw;
    const alg = { name: "Ed25519" };
    const privateKey = await crypto.subtle.importKey(
      "jwk", jwk, alg, true, ["sign"]);
    const publicKey = await crypto.subtle.importKey(
      "jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x }, alg, true, ["verify"]);
    const km = {
      raw, privateKey, publicKey,
      kid: jwk.kid || (SERVER_INFO.name + "-1"),
      publicX: jwk.x,
      validFrom: jwk.valid_from || null,
    };
    receiptKmCache = km;
    return km;
  } catch {
    return null;
  }
}

function receiptsLive(env) {
  return !!(RECEIPTS_ENABLED && env && env.RECEIPT_SIGNING_KEY && env.TOOL_STATS);
}

async function receiptGenesis() {
  return fleetSha256Hex("fleet-receipts-genesis:" + REGISTRY_NAME);
}

// Writes one receipt for a finished tools/call. Returns the metadata
// block for the result's _meta, or null when receipts are off or the
// write failed (the failure marks the chain degraded on /health).
async function writeReceipt(env, fields) {
  if (!receiptsLive(env)) return null;
  try {
    const km = await receiptKeyMaterial(env);
    if (!km) { receiptsDegraded = true; return null; }
    const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
    const body = { ...fields, kid: km.kid };
    const res = await stub.fetch("https://tool-stats/receipt-reserve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) { receiptsDegraded = true; return null; }
    const { receipt_hash } = await res.json();
    const sigBuf = await crypto.subtle.sign(
      { name: "Ed25519" }, km.privateKey,
      new TextEncoder().encode(receipt_hash));
    const sig = b64urlEncode(sigBuf);
    const att = await stub.fetch("https://tool-stats/receipt-attach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receipt_id: fields.receipt_id, sig }),
    });
    if (!att.ok) { receiptsDegraded = true; return null; }
    return {
      receipt_id: fields.receipt_id,
      receipt_hash,
      kid: km.kid,
      lookup: `https://local-services-mcp.jzeichner.workers.dev/receipts/${fields.receipt_id}`,
      verify: `https://local-services-mcp.jzeichner.workers.dev/receipts/verify`,
    };
  } catch {
    receiptsDegraded = true;
    return null;
  }
}

// Attaches a receipt to a tools/call result (as result._meta.receipt)
// when receipts are live. Best-effort by design: any failure leaves
// the caller's result untouched and degrades /health instead.
async function maybeReceipt(env, o) {
  if (!RECEIPTS_ENABLED) return;
  try {
    const payload = payloadOf(o.result);
    const fallbackText = (o.result && o.result.content &&
      o.result.content[0] && o.result.content[0].text) || "";
    const resultHash = await fleetSha256Hex(
      canonicalJson(payload !== null ? payload : fallbackText));
    let freshness;
    if (payload && payload.generated_at) {
      freshness = { generated_at: payload.generated_at, data: payload.data || null };
    } else {
      let block = null;
      try { block = await dataBlockSafe(env); } catch { /* stamp only */ }
      freshness = { generated_at: new Date().toISOString(), data: block };
    }
    const meta = await writeReceipt(env, {
      receipt_id: uuidv7(),
      server: REGISTRY_NAME + "@" + SERVER_INFO.version,
      chassis: CHASSIS_VERSION,
      ts: new Date().toISOString(),
      requester_key_id: o.keyHash || "anon",
      auth_tier: o.keyed && o.auth ? o.auth.tier : "anon",
      tool: o.name,
      args_hash: await fleetSha256Hex(canonicalJson(o.args || {})),
      result_state: o.state,
      result_hash: resultHash,
      data_source: SOURCE,
      data_freshness: freshness,
      policy_result: o.policy,
    });
    if (meta) {
      o.result._meta = { ...(o.result._meta || {}), receipt: meta };
    }
  } catch {
    receiptsDegraded = true;
  }
}

async function receiptGetStored(env, id) {
  const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
  const res = await stub.fetch(
    "https://tool-stats/receipt-get?id=" + encodeURIComponent(id));
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  return body && body.receipt ? body.receipt : null;
}

async function receiptGetByHash(env, hash) {
  const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
  const res = await stub.fetch(
    "https://tool-stats/receipt-get?hash=" + encodeURIComponent(hash));
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  return body && body.receipt ? body.receipt : null;
}

// POST /receipts/verify: verifies a receipt document the caller
// already holds. Unauthenticated by design (it verifies documents,
// it does not disclose them).
async function receiptVerify(env, receipt) {
  const km = await receiptKeyMaterial(env);
  if (!km) return null;
  const out = {
    receipt_id: receipt && receipt.receipt_id || null,
    valid: false,
    signature_valid: false,
    hash_valid: false,
    stored_hash_matches: null,
    chain_intact_to: null,
    chain_anchor: null,
    stored: false,
  };
  if (!receipt || typeof receipt !== "object" || !receipt.receipt_hash) return out;
  const { receipt_hash, sig, ...rest } = receipt;
  const recomputed = await fleetSha256Hex(canonicalJson(rest));
  out.hash_valid = recomputed === receipt_hash;
  if (sig) {
    try {
      out.signature_valid = await crypto.subtle.verify(
        { name: "Ed25519" }, km.publicKey, b64urlDecode(sig),
        new TextEncoder().encode(receipt_hash));
    } catch { out.signature_valid = false; }
  }
  // Chain walk over the stored copy, link by link, as far as the
  // stored chain reaches.
  const stored = await receiptGetStored(env, receipt.receipt_id);
  if (stored) {
    out.stored = true;
    out.stored_hash_matches = stored.receipt_hash === receipt.receipt_hash;
    const genesis = await receiptGenesis();
    let cur = stored;
    let guard = 0;
    while (cur && guard < 500) {
      guard += 1;
      out.chain_intact_to = cur.receipt_id;
      out.chain_anchor = cur.prev_hash;
      if (cur.prev_hash === genesis) break;
      const prev = await receiptGetByHash(env, cur.prev_hash);
      if (!prev) break;
      cur = prev;
    }
  }
  // A receipt is valid only when the body recomputes to its claimed
  // hash, the signature covers that hash, and (when a stored copy
  // exists) the document is the stored receipt, not an edited copy.
  out.valid = !!(out.hash_valid && out.signature_valid &&
    (!out.stored || out.stored_hash_matches));
  return out;
}

// ---------------------------------------------------------------------------
// Trust page (GET /trust): everything on it is read or run at request
// time. The golden sample is the server's configured golden tool call
// (config "golden": {tool, args}), executed live for this page.
// ---------------------------------------------------------------------------

async function trustPage(env) {
  let data = null;
  try { data = await loadData(env); } catch { data = null; }
  let block = null;
  try { block = data ? dataBlock(data) : await dataBlockSafe(env); }
  catch { block = null; }

  const toolRows = Object.entries(TOOLS).map(([name, t]) => {
    const ex = t.example
      ? `<br>Example call: <code>${escHtml(name)} ${escHtml(t.example)}</code>`
      : "";
    return `<li><strong>${escHtml(name)}</strong>: ${escHtml(t.title || name)}.${ex}</li>`;
  }).join("\n");

  let goldenHtml = "<p>No golden sample is configured for this server.</p>";
  if (GOLDEN && GOLDEN.tool && TOOLS[GOLDEN.tool]) {
    try {
      const result = await TOOLS[GOLDEN.tool].run(
        GOLDEN.args || {}, data,
        { env, auth: null, authStatus: "trust_page_sample" });
      const blocks = (result && result.content) || [];
      const main = blocks[0] && blocks[0].text ? blocks[0].text : "";
      const src = blocks[1] && blocks[1].text ? blocks[1].text : SOURCE_LINE;
      goldenHtml =
        `<p>Tool <code>${escHtml(GOLDEN.tool)}</code> called with ` +
        `<code>${escHtml(JSON.stringify(GOLDEN.args || {}))}</code> when ` +
        `this page was generated:</p>\n<pre>${escHtml(main.slice(0, 4000))}</pre>\n` +
        `<p>${escHtml(src)}</p>`;
    } catch (e) {
      goldenHtml =
        `<p>The sample call (${escHtml(GOLDEN.tool)}) failed when this ` +
        `page was generated: ${escHtml(e.message)}</p>`;
    }
  }

  const receiptsHtml = RECEIPTS_ENABLED
    ? `<p>Receipts are enabled on this server: every tool result carries a ` +
      `<code>receipt_id</code> and <code>receipt_hash</code> in its metadata. ` +
      `Signing keys: <a href="/.well-known/receipt-keys.json">/.well-known/receipt-keys.json</a>. ` +
      `Verify a receipt you hold: POST to <code>/receipts/verify</code>. ` +
      `Look up one of your own receipts: GET <code>/receipts/{receipt_id}</code> ` +
      `with your fleet key.</p>`
    : `<p>Receipts are not enabled on this server.</p>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escHtml(SEO_TITLE || (SERVER_INFO.title + ": trust page"))}</title>
<meta name="description" content="${escHtml(SEO_DESCRIPTION || CARD_DESCRIPTION)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://local-services-mcp.jzeichner.workers.dev/trust">
<script type="application/ld+json">${trustJsonLd()}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 52rem; padding: 0 1rem; line-height: 1.5; }
pre { background: #f4f4f4; padding: 1rem; overflow-x: auto; font-size: 0.85em; }
code { font-size: 0.95em; }
</style>
</head>
<body>
<h1>${escHtml(SERVER_INFO.title)}</h1>
<p>Trust page. Everything on this page is read from the live server or run live when the page is generated. Page generated at ${escHtml(new Date().toISOString())}.</p>

<h2>Server</h2>
<ul>
<li>Registry name: <code>${escHtml(REGISTRY_NAME)}</code></li>
<li>Server version: ${escHtml(SERVER_INFO.version)}. Fleet chassis: v${escHtml(CHASSIS_VERSION)}.</li>
<li>MCP endpoint: <code>${escHtml(MCP_ENDPOINT)}</code></li>
<li>Health: <a href="/health">/health</a> (this page rendering means the server is up).</li>
<li>Server card: <a href="/server-card">/server-card</a>. Agent summary: <a href="/llms.txt">/llms.txt</a>.</li>
</ul>

<h2>Data</h2>
<p>${escHtml(SOURCE_LINE)}</p>
<pre>${escHtml(JSON.stringify(block, null, 2))}</pre>

<h2>Tools and worked examples</h2>
<ul>
${toolRows}
</ul>

<h2>Live sample result</h2>
${goldenHtml}

<h2>Privacy</h2>
<p><a href="/privacy">/privacy</a></p>

<h2>Receipts</h2>
${receiptsHtml}

<h2>Access</h2>
<p>Anonymous callers get ${ANON_DAILY_CAP} tool calls per day. A free API key raises the limit to ${KEYED_DAILY_CAP} per day. ${escHtml(FLEET_KEY_SENTENCE)} Sign up at <a href="${escHtml(KEY_SIGNUP_URL)}">${escHtml(KEY_SIGNUP_URL)}</a> and send the key as an Authorization: Bearer header.</p>
</body>
</html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=120",
    },
  });
}

// ---------------------------------------------------------------------------
// HTTP entry
// ---------------------------------------------------------------------------

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-Id",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

function withCors(res) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function jsonWithType(payload, contentType, extraHeaders) {
  return new Response(JSON.stringify(payload, null, 2), {
    headers: { "Content-Type": contentType, ...(extraHeaders || {}) },
  });
}

async function indexPayload(env) {
  return {
    name: `${SERVER_INFO.title} — MCP Server`,
    chassis_version: CHASSIS_VERSION,
    description: CARD_DESCRIPTION,
    mcp_endpoint: MCP_ENDPOINT,
    protocol: `MCP over Streamable HTTP (JSON-RPC 2.0), protocols ${SUPPORTED_PROTOCOL_VERSIONS.join(", ")}`,
    tools: Object.keys(TOOLS),
    tier: `free: ${ANON_DAILY_CAP} anonymous tool calls/day, ${KEYED_DAILY_CAP}/day with a free API key`,
    server_card: `https://${"local-services-mcp.jzeichner.workers.dev"}/server-card`,
    ai_catalog: `https://${"local-services-mcp.jzeichner.workers.dev"}/.well-known/ai-catalog.json`,
    llms_txt: `https://${"local-services-mcp.jzeichner.workers.dev"}/llms.txt`,
    trust_page: `https://${"local-services-mcp.jzeichner.workers.dev"}/trust`,
    receipts: RECEIPTS_ENABLED ? "enabled on this server" : "not enabled on this server",
    human_page: HUMAN_URL,
    data: await dataBlockSafe(env),
  };
}

export default {
  async fetch(request, env, cfCtx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method === "GET" && path === "/admin/tool-stats") {
      // Fleet admin gate: X-Admin-Secret must match the ADMIN_SECRET
      // worker secret. Fails closed when unset.
      const secret = request.headers.get("X-Admin-Secret") || "";
      if (!env.ADMIN_SECRET || secret !== env.ADMIN_SECRET || !env.TOOL_STATS) {
        return withCors(Response.json({ error: "forbidden" }, { status: 403 }));
      }
      const stub = env.TOOL_STATS.get(env.TOOL_STATS.idFromName("global"));
      const res = await stub.fetch("https://tool-stats/read");
      const body = await res.json().catch(() => ({}));
      return withCors(Response.json({
        server: SERVER_INFO.name, version: SERVER_INFO.version,
        chassis: CHASSIS_VERSION, ...body,
      }));
    }
    if (request.method === "GET" && path === "/health") {
      return withCors(Response.json({ ok: true, server: SERVER_INFO.name, version: SERVER_INFO.version, chassis: CHASSIS_VERSION, receipts: !RECEIPTS_ENABLED ? "disabled" : receiptsDegraded ? "degraded" : (env && env.RECEIPT_SIGNING_KEY ? "live" : "absent") }));
    }
    if (request.method === "GET" && (path === "/server-card" || path === "/mcp/server-card")) {
      return withCors(jsonWithType(serverCard(), "application/mcp-server-card+json", {
        "Cache-Control": "public, max-age=3600",
      }));
    }
    if (request.method === "GET" && path === "/.well-known/ai-catalog.json") {
      return withCors(jsonWithType(aiCatalog(), "application/ai-catalog+json", {
        "Cache-Control": "public, max-age=300",
      }));
    }
    if (request.method === "GET" && path === "/.well-known/glama.json") {
      return withCors(jsonWithType(glamaJson(), "application/json", {
        "Cache-Control": "public, max-age=300",
      }));
    }
    if (request.method === "GET" && (path === "/.well-known/skills/index.json" || path === "/.well-known/agent-skills/index.json")) {
      if (!SKILLS.length) return withCors(Response.json({ error: "no skills published" }, { status: 404 }));
      return withCors(Response.json(await skillsWellKnownIndex(url.origin), {
        headers: { "Cache-Control": "public, max-age=300" },
      }));
    }
    const skillMdMatch = /^\/.well-known\/(?:skills|agent-skills)\/([a-z0-9][a-z0-9-]*)\/SKILL\.md$/.exec(path);
    if (request.method === "GET" && skillMdMatch) {
      const sk = SKILLS.find((x) => x.name === skillMdMatch[1]);
      if (!sk) return withCors(Response.json({ error: "unknown skill" }, { status: 404 }));
      return withCors(new Response(sk.content, {
        headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=300" },
      }));
    }
    if (request.method === "GET" && (path === "/privacy" || path === "/privacy/")) {
      if (!PRIVACY) return withCors(new Response("privacy page not published for this server", { status: 404 }));
      return withCors(new Response(PRIVACY, {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      }));
    }
    if (request.method === "GET" && path === "/robots.txt") {
      return withCors(new Response(robotsTxt(), {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
      }));
    }
    if (request.method === "GET" && path === "/sitemap.xml") {
      return withCors(new Response(sitemapXml(), {
        headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
      }));
    }
    if (request.method === "GET" && path === "/.well-known/mcp/server-card.json") {
      if (WELLKNOWN_CARD) {
        return withCors(jsonWithType(WELLKNOWN_CARD, "application/json", {
          "Cache-Control": "public, max-age=3600",
        }));
      }
      return withCors(jsonWithType(serverCard(), "application/mcp-server-card+json", {
        "Cache-Control": "public, max-age=3600",
      }));
    }
    if (request.method === "GET" && path === "/llms.txt") {
      return withCors(new Response(llmsTxt(), {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
      }));
    }
    if (request.method === "GET" && (path === "/" || path === "/mcp")) {
      return withCors(Response.json(await indexPayload(env || {}), {
        headers: { "Cache-Control": "public, max-age=300" },
      }));
    }
    if (request.method === "GET" && path === "/trust") {
      return withCors(await trustPage(env || {}));
    }
    if (request.method === "GET" && path === "/.well-known/receipt-keys.json") {
      const km = RECEIPTS_ENABLED ? await receiptKeyMaterial(env || {}) : null;
      if (!km) {
        return withCors(Response.json({ error: "receipts not enabled on this server" }, { status: 404 }));
      }
      return withCors(jsonWithType({
        keys: [{
          kid: km.kid, alg: "Ed25519", public_key: km.publicX,
          valid_from: km.validFrom,
        }],
      }, "application/json", { "Cache-Control": "public, max-age=300" }));
    }
    const receiptIdMatch = /^\/receipts\/([0-9a-fA-F-]{36})$/.exec(path);
    if (request.method === "GET" && receiptIdMatch) {
      if (!receiptsLive(env || {})) {
        return withCors(Response.json({ error: "receipts not enabled on this server" }, { status: 404 }));
      }
      const rec = await receiptGetStored(env, receiptIdMatch[1]);
      if (!rec) {
        return withCors(Response.json({ error: "receipt not found" }, { status: 404 }));
      }
      // A receipt is evidence about its requester: readable by the
      // fleet key that made the call (hash match) or the operator.
      const adminOk = !!(env.ADMIN_SECRET &&
        (request.headers.get("X-Admin-Secret") || "") === env.ADMIN_SECRET);
      let keyOk = false;
      const rawKey = extractBearerKey(request);
      if (rawKey && rawKey.startsWith(KEY_PREFIX)) {
        keyOk = (await hashKey(rawKey)) === rec.requester_key_id;
      }
      if (!adminOk && !keyOk) {
        return withCors(Response.json({
          error: "forbidden: present the fleet key that made this call, or the admin secret",
        }, { status: 403 }));
      }
      return withCors(Response.json(rec));
    }
    if (request.method === "POST" && path === "/receipts/verify") {
      if (!receiptsLive(env || {})) {
        return withCors(Response.json({ error: "receipts not enabled on this server" }, { status: 404 }));
      }
      let vbody;
      try { vbody = await request.json(); } catch {
        return withCors(Response.json({ error: "invalid json" }, { status: 400 }));
      }
      const vout = await receiptVerify(env || {}, vbody && vbody.receipt);
      if (!vout) {
        return withCors(Response.json({ error: "receipts not enabled on this server" }, { status: 404 }));
      }
      return withCors(Response.json(vout));
    }
    if (request.method === "POST" && (path === "/" || path === "/mcp")) {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (rateLimited(ip)) {
        return withCors(Response.json(rpcError(null, -32002, "rate limit exceeded (free tier)"), { status: 429 }));
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return withCors(Response.json(rpcError(null, -32700, "parse error"), { status: 400 }));
      }
      const ctx = {
        request,
        env: env || {},
        authCache: new Map(),
        waitUntil: cfCtx && typeof cfCtx.waitUntil === "function"
          ? cfCtx.waitUntil.bind(cfCtx) : null,
      };
      const messages = Array.isArray(body) ? body : [body];
      const responses = [];
      for (const msg of messages) {
        const out = await handleRpc(msg, env || {}, ctx);
        if (out) responses.push(out);
      }
      if (!responses.length) return withCors(new Response(null, { status: 202 }));
      return withCors(Response.json(Array.isArray(body) ? responses : responses[0]));
    }
    return withCors(Response.json({ error: "not found" }, { status: 404 }));
  },
};
