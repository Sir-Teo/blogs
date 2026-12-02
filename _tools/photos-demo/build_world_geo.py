#!/usr/bin/env python3
"""
Build a compact, high-resolution static vector basemap for Figure 4 (#ph-atlas):
  - Natural Earth 1:50m world countries & coastlines (from world-atlas@2/countries-50m.json)
  - US state boundaries (from us-atlas@3/states-10m.json)
Outputs delta-encoded quantized polylines/polygons to assets/data/photos/world_geo.json
so the browser renders razor-sharp coastlines, islands, country borders, and US state borders
with ZERO runtime CDN calls or third-party JS libraries.
"""
import json
import math
import os
import urllib.request

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_GEO_JSON = os.path.join(REPO, "assets", "data", "photos", "world_geo.json")
CACHE_DIR = os.environ.get("PHOTOS_GEO_CACHE", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", "geo"))

WORLD_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json"
US_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"

# ISO 3166-1 numeric codes for countries present in the photo library
VISITED_COUNTRY_IDS = {
    "840",  # United States
    "156",  # China
    "124",  # Canada
    "152",  # Chile
    "578",  # Norway
    "834",  # Tanzania
    "634",  # Qatar
    "344",  # Hong Kong
    "032",  # Argentina (Patagonia border)
}

# FIPS codes -> 2-letter postal abbreviations for US states
FIPS_TO_POSTAL = {
    "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT",
    "10": "DE", "11": "DC", "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL",
    "18": "IN", "19": "IA", "20": "KS", "21": "KY", "22": "LA", "23": "ME", "24": "MD",
    "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT", "31": "NE",
    "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND",
    "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD",
    "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA", "54": "WV",
    "55": "WI", "56": "WY",
}

SCALE = 20  # 0.05 degree quantization (~5 km precision globally, ultra crisp!)


def fetch_json(url, fname):
    os.makedirs(CACHE_DIR, exist_ok=True)
    path = os.path.join(CACHE_DIR, fname)
    if not os.path.exists(path):
        print(f"Downloading {url}...")
        req = urllib.request.Request(url, headers={"User-Agent": "Antigravity-Blog-Builder/1.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read()
        with open(path, "wb") as f:
            f.write(raw)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def decode_topo_arcs(topo):
    tf = topo.get("transform")
    sx, sy = (tf["scale"][0], tf["scale"][1]) if tf else (1.0, 1.0)
    tx, ty = (tf["translate"][0], tf["translate"][1]) if tf else (0.0, 0.0)
    decoded = []
    for arc in topo["arcs"]:
        pts = []
        x = y = 0
        for dx, dy in arc:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        decoded.append(pts)
    return decoded


def stitch_ring(arc_indices, decoded_arcs):
    ring = []
    for idx in arc_indices:
        pts = decoded_arcs[~idx][::-1] if idx < 0 else decoded_arcs[idx]
        if ring and pts:
            ring.extend(pts[1:])
        else:
            ring.extend(pts)
    return ring


def _perp_dist_sq(p, a, b):
    dx = b[0] - a[0]
    dy = b[1] - a[1]
    if dx == 0 and dy == 0:
        return (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    px = a[0] + t * dx
    py = a[1] + t * dy
    return (p[0] - px) ** 2 + (p[1] - py) ** 2


def rdp_simplify(pts, eps):
    if len(pts) <= 2:
        return pts
    eps_sq = eps * eps
    stack = [(0, len(pts) - 1)]
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    while stack:
        i0, i1 = stack.pop()
        max_d = -1.0
        max_i = -1
        a, b = pts[i0], pts[i1]
        for i in range(i0 + 1, i1):
            d = _perp_dist_sq(pts[i], a, b)
            if d > max_d:
                max_d = d
                max_i = i
        if max_d > eps_sq and max_i > 0:
            keep[max_i] = True
            stack.append((i0, max_i))
            stack.append((max_i, i1))
    return [p for p, k in zip(pts, keep) if k]


def poly_area_deg2(ring):
    if len(ring) < 3:
        return 0.0
    s = 0.0
    for i in range(len(ring)):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % len(ring)]
        s += x1 * y2 - x2 * y1
    return abs(s) * 0.5


def encode_delta_path(pts, is_ring=False):
    if len(pts) < 2:
        return []
    out = []
    prev_x = prev_y = None
    for lon, lat in pts:
        qx = int(round(max(-180.0, min(180.0, lon)) * SCALE))
        qy = int(round(max(-85.0, min(85.0, lat)) * SCALE))
        if prev_x is None:
            out.extend((qx, qy))
            prev_x, prev_y = qx, qy
        else:
            dx = qx - prev_x
            dy = qy - prev_y
            if dx == 0 and dy == 0:
                continue
            out.extend((dx, dy))
            prev_x, prev_y = qx, qy
    if is_ring and len(out) >= 6:
        # Remove closing vertex if identical to first
        if prev_x == out[0] and prev_y == out[1]:
            out = out[:-2]
    return out


def split_antimeridian_ring(ring):
    """If a polygon ring jumps across +-180 deg, drop tiny seam glitches or clip safely."""
    if not ring:
        return []
    # Check if ring crosses antimeridian (e.g. Chukotka / Fiji)
    jumps = sum(1 for i in range(1, len(ring)) if abs(ring[i][0] - ring[i - 1][0]) > 180.0)
    if jumps == 0:
        return [ring]
    # Shift negative longitudes to +360 or split into east/west halves cleanly
    # For clean Mercator rendering, clamp/split by hemisphere if it's Antarctica/Russia tip
    west = []
    east = []
    for lon, lat in ring:
        if lon < 0:
            west.append((lon, lat))
        else:
            east.append((lon, lat))
    res = []
    if len(west) >= 4:
        res.append(west)
    if len(east) >= 4:
        res.append(east)
    return res


def main():
    world_topo = fetch_json(WORLD_URL, "countries-50m.json")
    us_topo = fetch_json(US_URL, "states-10m.json")

    # Load visited US states from overview.json if available
    visited_states = set()
    ov_path = os.path.join(REPO, "assets", "data", "photos", "overview.json")
    if os.path.exists(ov_path):
        # We'll collect exact visited states from Photos.sqlite during build_data.py too,
        # here we just export every state with its 2-letter postal code so JS can shade dynamically!
        pass

    print("Decoding Natural Earth 1:50m countries...")
    w_arcs = decode_topo_arcs(world_topo)
    geoms = world_topo["objects"]["countries"]["geometries"]

    # Track shared arcs for clean single-pass country borders
    arc_use_count = {}
    def tally_rings(rings):
        for r in rings:
            for a in r:
                aid = ~a if a < 0 else a
                arc_use_count[aid] = arc_use_count.get(aid, 0) + 1

    countries_other = []   # unvisited country exterior rings (delta-encoded)
    countries_visited = [] # visited country exterior rings (delta-encoded)

    # Fine tolerance in key travel/populated regions, slightly coarser in uninhabited Arctic islands
    for g in geoms:
        cid = str(g.get("id", "")).zfill(3)
        if cid == "010":
            # Skip Antarctica so Mercator map frames cleanly from -58°S to +75°N!
            continue
        is_vis = cid in VISITED_COUNTRY_IDS
        gtype = g.get("type")
        polys = []
        if gtype == "Polygon":
            polys = [g["arcs"]]
        elif gtype == "MultiPolygon":
            polys = g["arcs"]

        for poly in polys:
            tally_rings(poly)
            outer = stitch_ring(poly[0], w_arcs)
            area = poly_area_deg2(outer)
            # Keep all meaningful islands (>= 0.14 deg^2, or >= 0.05 deg^2 for visited countries like Norway/Patagonia!)
            min_area = 0.05 if is_vis else 0.18
            if area < min_area:
                continue
            # Filter tiny Arctic rock slivers above 76°N
            max_lat = max(p[1] for p in outer)
            min_lat = min(p[1] for p in outer)
            if min_lat > 76.0 and area < 1.5:
                continue
            eps = 0.055 if is_vis else 0.11
            for sub in split_antimeridian_ring(outer):
                simp = rdp_simplify(sub, eps)
                if len(simp) < 4:
                    continue
                enc = encode_delta_path(simp, is_ring=True)
                if len(enc) >= 6:
                    if is_vis:
                        countries_visited.append(enc)
                    else:
                        countries_other.append(enc)

    # Interior country borders (arcs shared by >= 2 countries, avoiding coastline duplication)
    country_borders = []
    for aid, cnt in arc_use_count.items():
        if cnt < 2:
            continue
        pts = w_arcs[aid]
        if not pts or min(p[1] for p in pts) < -58.0:
            continue
        # Skip antimeridian jump arcs
        if any(abs(pts[i][0] - pts[i - 1][0]) > 180.0 for i in range(1, len(pts))):
            continue
        simp = rdp_simplify(pts, 0.08)
        enc = encode_delta_path(simp, is_ring=False)
        if len(enc) >= 4:
            country_borders.append(enc)

    # Decode US states (for crisp US state polygons & interior state lines!)
    print("Decoding US 10m states...")
    us_arcs = decode_topo_arcs(us_topo)
    us_geoms = us_topo["objects"]["states"]["geometries"]
    us_arc_use = {}
    us_states_out = {}  # postal -> list of encoded rings (only contiguous 48 + DC + AK/HI main)

    for g in us_geoms:
        fips = str(g.get("id", "")).zfill(2)
        postal = FIPS_TO_POSTAL.get(fips)
        if not postal:
            continue
        gtype = g.get("type")
        polys = [g["arcs"]] if gtype == "Polygon" else (g["arcs"] if gtype == "MultiPolygon" else [])
        rings_enc = []
        for poly in polys:
            for r in poly:
                for a in r:
                    aid = ~a if a < 0 else a
                    us_arc_use[aid] = us_arc_use.get(aid, 0) + 1
            outer = stitch_ring(poly[0], us_arcs)
            area = poly_area_deg2(outer)
            if area < (0.015 if postal != "AK" else 0.35):
                continue
            # Keep only Western Hemisphere Alaska (avoid Aleutian +175° wrap glitches)
            if postal == "AK" and any(p[0] > 0 for p in outer):
                continue
            eps = 0.06 if postal != "AK" else 0.14
            simp = rdp_simplify(outer, eps)
            enc = encode_delta_path(simp, is_ring=True)
            if len(enc) >= 6:
                rings_enc.append(enc)
        if rings_enc:
            us_states_out[postal] = rings_enc

    us_borders = []
    for aid, cnt in us_arc_use.items():
        if cnt < 2:
            continue
        pts = us_arcs[aid]
        if not pts:
            continue
        if any(p[0] > -60 or p[0] < -170 for p in pts):
            continue
        simp = rdp_simplify(pts, 0.05)
        enc = encode_delta_path(simp, is_ring=False)
        if len(enc) >= 4:
            us_borders.append(enc)

    payload = {
        "scale": SCALE,
        "land": countries_other,
        "visited": countries_visited,
        "borders": country_borders,
        "us_borders": us_borders,
        "us_states": us_states_out,
    }
    os.makedirs(os.path.dirname(OUT_GEO_JSON), exist_ok=True)
    with open(OUT_GEO_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"))

    sz_kb = os.path.getsize(OUT_GEO_JSON) / 1024.0
    print(f"Wrote {OUT_GEO_JSON} ({sz_kb:.1f} KB)")
    print(f"  land rings: {len(countries_other)}, visited rings: {len(countries_visited)}")
    print(f"  country borders: {len(country_borders)}, US states: {len(us_states_out)}, US interior borders: {len(us_borders)}")


if __name__ == "__main__":
    main()
