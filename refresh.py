#!/usr/bin/env python3
"""Pull real Austin, TX home-services businesses from OpenStreetMap
via the Overpass API (keyless). Writes data.json, data.js, refresh.log.
Real data only: absent OSM fields stay null, nothing is invented."""
import json, os, sys, urllib.request, urllib.parse, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ENDPOINTS = ["https://overpass-api.de/api/interpreter",
             "https://overpass.kumi.systems/api/interpreter"]

QUERY = """
[out:json][timeout:120];
area["name"="Travis County"]->.a;
area["name"="Williamson County"]->.b;
area["name"="Hays County"]->.c;
(
  nwr["craft"~"plumber|hvac|electrician|roofer|carpenter|painter"](area.a);
  nwr["craft"~"plumber|hvac|electrician|roofer|carpenter|painter"](area.b);
  nwr["craft"~"plumber|hvac|electrician|roofer|carpenter|painter"](area.c);
  nwr["trade"~"plumber|hvac|electrician|roofing|plumbing"](area.a);
  nwr["trade"~"plumber|hvac|electrician|roofing|plumbing"](area.b);
  nwr["trade"~"plumber|hvac|electrician|roofing|plumbing"](area.c);
);
out center tags;
"""
EXCLUDE_NAMES = {"Forest Trail AC Unit"}

TRADE_MAP = [
    ("plumber", "plumbing"), ("plumbing", "plumbing"),
    ("hvac", "hvac"), ("heating", "hvac"), ("air_conditioning", "hvac"),
    ("electrician", "electrical"), ("electrical", "electrical"),
    ("roofer", "roofing"), ("roofing", "roofing"),
    ("carpenter", "carpentry"), ("painter", "painting"),
]

def trade_of(tags):
    raw = " ".join(str(tags.get(k, "")) for k in ("craft", "trade", "shop", "office")).lower()
    for needle, trade in TRADE_MAP:
        if needle in raw:
            return trade
    # Name-inferred trade for businesses OSM tagged only by name.
    name = str(tags.get("name", "")).lower()
    return None

def main():
    log = []
    def L(m):
        print(m, flush=True); log.append(m)
    data = None
    for ep in ENDPOINTS:
        try:
            L(f"trying {ep}")
            req = urllib.request.Request(ep, data=urllib.parse.urlencode({"data": QUERY}).encode(),
                headers={"User-Agent": "local-services-mcp-refresh/1.0 (Austin pilot; contact press@classactionhero.app)"})
            with urllib.request.urlopen(req, timeout=180) as r:
                data = json.loads(r.read().decode())
            L(f"ok from {ep}: {len(data.get('elements', []))} raw elements")
            break
        except Exception as e:
            L(f"failed {ep}: {e}")
    if data is None:
        L("ALL ENDPOINTS FAILED"); open(os.path.join(HERE, "refresh.log"), "w").write("\n".join(log)); sys.exit(1)

    biz, seen = [], set()
    for el in data.get("elements", []):
        t = el.get("tags") or {}
        name = t.get("name")
        if not name or name in EXCLUDE_NAMES:
            continue
        trade = trade_of(t)
        if not trade:
            continue
        key = (name.lower(), trade)
        if key in seen:
            continue
        seen.add(key)
        phone = t.get("phone") or t.get("contact:phone") or None
        website = t.get("website") or t.get("contact:website") or None
        addr_parts = [t.get("addr:housenumber"), t.get("addr:street")]
        street = " ".join(p for p in addr_parts if p) or None
        address = None
        bits = [street, t.get("addr:city"), t.get("addr:postcode")]
        if street:
            address = ", ".join(b for b in bits if b)
        c = el.get("center") or el
        lat, lon = c.get("lat"), c.get("lon")
        # County names are ambiguous nationally (Williamson County also
        # exists in TN and IL): keep only the Austin metro bounding box.
        if lat is None or lon is None or not (29.5 <= lat <= 31.1 and -98.4 <= lon <= -97.2):
            continue
        biz.append({
            "id": f"biz-{len(biz)+1:03d}",
            "name": name, "trade": trade,
            "phone": phone, "website": website,
            "opening_hours": t.get("opening_hours") or None,
            "address": address,
            "lat": c.get("lat"), "lon": c.get("lon"),
            "osm_id": f"{el.get('type')}/{el.get('id')}",
        })
    biz.sort(key=lambda b: (b["trade"], b["name"].lower()))
    for i, b in enumerate(biz, 1):
        b["id"] = f"biz-{i:03d}"
    today = datetime.date.today().isoformat()
    payload = {"metro": "Austin, TX metro (Travis, Williamson and Hays counties)", "refreshed": today, "source": "OpenStreetMap Overpass API", "businesses": biz}
    with open(os.path.join(HERE, "data.json"), "w") as f:
        json.dump(payload, f, indent=1)
    with open(os.path.join(HERE, "data.js"), "w") as f:
        f.write("const DATA = " + json.dumps(payload) + ";\n")
    from collections import Counter
    L(f"total businesses with names: {len(biz)}")
    L(f"by trade: {dict(Counter(b['trade'] for b in biz))}")
    L(f"with phone: {sum(1 for b in biz if b['phone'])}  with website: {sum(1 for b in biz if b['website'])}  with hours: {sum(1 for b in biz if b['opening_hours'])}  with address: {sum(1 for b in biz if b['address'])}")
    L(f"refreshed: {today}")
    open(os.path.join(HERE, "refresh.log"), "w").write("\n".join(log) + "\n")

if __name__ == "__main__":
    main()
