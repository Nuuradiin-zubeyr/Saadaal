"""Ingest CHIRPS v3 dekadal rainfall for Somalia.

Downloads official CHC GeoTIFFs, averages the 0.05° grid over OCHA COD-AB
admin0/admin1/admin2 polygons, and writes data/chirps/rainfall_dekad.json.

Baseline is the 1991-2020 mean for the same dekad.

Run from the project root:
  python scripts/adapters/chirps_v3.py
"""

from __future__ import annotations

import json
import math
import os
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
from rasterio.features import rasterize
from rasterio.windows import from_bounds
from shapely.geometry import shape

os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", ".tif")

ROOT = Path(__file__).resolve().parents[2]
CODAB = ROOT / "data" / "codab"
OUT_DIR = ROOT / "data" / "chirps"
CACHE = Path.home() / "AppData" / "Local" / "Temp" / "saadaal-data" / "chirps-windows"
FINAL_AFRICA = "https://data.chc.ucsb.edu/products/CHIRPS/v3.0/dekads/africa/tifs/chirps-v3.0.{y}.{m:02d}.{d}.tif"
PRELIM_GLOBAL = "https://data.chc.ucsb.edu/products/CHIRPS/v3.0/prelim/dekads/global/tifs/chirps-v3.0.{y}.{m:02d}.{d}.tif"
SOM_BOUNDS = (40.90, -1.75, 51.50, 12.05)
WORKERS = 2
UA = "SAADAAL-prototype/0.1 (CHIRPS ingest; research prototype)"


def dekad_end(year: int, month: int, dekad: int) -> date:
    if dekad == 1:
        return date(year, month, 10)
    if dekad == 2:
        return date(year, month, 20)
    if month == 12:
        return date(year, 12, 31)
    nxt = date(year + (month == 12), 1 if month == 12 else month + 1, 1)
    return date.fromordinal(nxt.toordinal() - 1)


def dekad_start(year: int, month: int, dekad: int) -> date:
    return date(year, month, 1 if dekad == 1 else 11 if dekad == 2 else 21)


def iter_dekads(start: tuple[int, int, int], end: tuple[int, int, int]):
    y, m, d = start
    while (y, m, d) <= end:
        yield y, m, d
        d += 1
        if d > 3:
            d = 1
            m += 1
            if m > 12:
                m = 1
                y += 1


def download(url: str, dest: Path, retries: int = 4) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=120) as res, dest.open("wb") as out:
                out.write(res.read())
            if dest.stat().st_size < 1000:
                raise RuntimeError(f"tiny download {dest.stat().st_size} from {url}")
            return
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"download failed {url}: {last_err}")


def url_exists(url: str) -> bool:
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as res:
            return 200 <= res.status < 300
    except Exception:
        return False


def load_areas():
    admin0 = json.loads((CODAB / "som_admin0.geojson").read_text(encoding="utf-8"))
    admin1 = json.loads((CODAB / "som_admin1.geojson").read_text(encoding="utf-8"))
    admin2 = json.loads((CODAB / "som_admin2.geojson").read_text(encoding="utf-8"))
    areas = [("NATIONAL", "SO", shape(admin0["features"][0]["geometry"]))]
    for f in admin1["features"]:
        areas.append(("REGION", f["properties"]["adm1_srcid"], shape(f["geometry"])))
    for f in admin2["features"]:
        srcid = f["properties"]["adm2_srcid"]
        # COD-AB lists Banadir "Unspecified" without an SO-style source id.
        if srcid == "Unspecified":
            srcid = "SO2218"
        areas.append(("DISTRICT", srcid, shape(f["geometry"])))
    return areas


def read_somalia(path: str | Path):
    with rasterio.open(path) as src:
        window = from_bounds(*SOM_BOUNDS, transform=src.transform).round_offsets().round_lengths()
        data = src.read(1, window=window).astype("float32")
        transform = src.window_transform(window)
    data = np.where(data < 0, np.nan, data)
    return data, transform


def cache_window(kind: str, y: int, m: int, d: int, url: str) -> Path:
    npz = CACHE / f"{kind}-{y}-{m:02d}-{d}.npz"
    if npz.exists():
        return npz
    last_err: Exception | None = None
    for attempt in range(6):
        try:
            data, transform = read_somalia(url)
            np.savez_compressed(npz, data=data, transform=np.array(transform)[:6])
            time.sleep(0.4)
            return npz
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            wait = 20 if "429" in str(exc) else 1.5 * (attempt + 1)
            time.sleep(wait)
    tif = CACHE / f"{kind}-{y}-{m:02d}-{d}.tif"
    download(url, tif)
    data, transform = read_somalia(tif)
    np.savez_compressed(npz, data=data, transform=np.array(transform)[:6])
    tif.unlink(missing_ok=True)
    if last_err:
        print(f"  vsicurl fallback used for {kind} {y}-{m:02d} D{d}: {last_err}", flush=True)
    return npz


def load_window(npz: Path):
    z = np.load(npz)
    return z["data"], z["transform"]


def build_masks(areas, sample_npz: Path):
    data, transform_arr = load_window(sample_npz)
    transform = rasterio.Affine(*transform_arr)
    masks = []
    for level, code, geom in areas:
        mask = rasterize(
            [(geom, 1)],
            out_shape=data.shape,
            transform=transform,
            fill=0,
            dtype="uint8",
            all_touched=True,
        ).astype(bool)
        if not mask.any():
            # Tiny polygons can miss every cell centre; fall back to the centroid cell.
            c = geom.centroid
            col, row = ~transform * (c.x, c.y)
            r, cidx = int(math.floor(row)), int(math.floor(col))
            if 0 <= r < data.shape[0] and 0 <= cidx < data.shape[1]:
                mask[r, cidx] = True
        masks.append((level, code, mask, int(mask.sum())))
    return masks


def zonal_mean(data: np.ndarray, mask: np.ndarray) -> float | None:
    vals = data[mask]
    vals = vals[np.isfinite(vals)]
    if vals.size == 0:
        return None
    return float(np.mean(vals))


def latest_available() -> tuple[tuple[int, int, int], list[tuple[int, int, int, str]]]:
    """Return last final dekad and any later preliminary dekads."""
    today = date.today()
    # Walk backward from the current dekad to find the latest final file.
    y, m = today.year, today.month
    d = 1 if today.day <= 10 else 2 if today.day <= 20 else 3
    final = None
    prelim: list[tuple[int, int, int, str]] = []
    cursor = (y, m, d)
    checked = 0
    while checked < 12:
        cy, cm, cd = cursor
        final_url = FINAL_AFRICA.format(y=cy, m=cm, d=cd)
        if url_exists(final_url):
            final = (cy, cm, cd)
            break
        prelim_url = PRELIM_GLOBAL.format(y=cy, m=cm, d=cd)
        if url_exists(prelim_url):
            prelim.append((cy, cm, cd, "prelim"))
        # step back one dekad
        cd -= 1
        if cd < 1:
            cd = 3
            cm -= 1
            if cm < 1:
                cm = 12
                cy -= 1
        cursor = (cy, cm, cd)
        checked += 1
    if not final:
        raise RuntimeError("Could not find a recent CHIRPS v3 final dekadal file")
    prelim = [p for p in prelim if (p[0], p[1], p[2]) > final]
    prelim.sort()
    return final, prelim


def fetch_many(jobs: list[tuple[str, int, int, int, str]]) -> None:
    pending = []
    for kind, y, m, d, url in jobs:
        npz = CACHE / f"{kind}-{y}-{m:02d}-{d}.npz"
        if not npz.exists():
            pending.append((kind, y, m, d, url))
    print(f"Need {len(pending)} downloads ({len(jobs) - len(pending)} already cached).")
    done = 0
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futs = {pool.submit(cache_window, kind, y, m, d, url): (kind, y, m, d) for kind, y, m, d, url in pending}
        for fut in as_completed(futs):
            kind, y, m, d = futs[fut]
            fut.result()
            done += 1
            if done % 10 == 0 or done == len(pending):
                print(f"  cached {done}/{len(pending)} ({kind} {y}-{m:02d} D{d})", flush=True)


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    areas = load_areas()
    print(f"Areas: {len(areas)} (national + regions + districts)", flush=True)

    final, prelim = latest_available()
    print(f"Latest final dekad: {final[0]}-{final[1]:02d} D{final[2]}")
    print(f"Preliminary dekads: {prelim or 'none'}")

    clim_jobs = [
        ("final", y, m, d, FINAL_AFRICA.format(y=y, m=m, d=d))
        for y, m, d in iter_dekads((1991, 1, 1), (2020, 12, 3))
    ]
    obs_jobs = [
        ("final", y, m, d, FINAL_AFRICA.format(y=y, m=m, d=d))
        for y, m, d in iter_dekads((2023, 1, 1), final)
    ]
    for y, m, d, _kind in prelim:
        obs_jobs.append(("prelim", y, m, d, PRELIM_GLOBAL.format(y=y, m=m, d=d)))

    print("Downloading climatology 1991-2020…")
    fetch_many(clim_jobs)
    print("Downloading observations 2023-latest…")
    fetch_many(obs_jobs)

    sample = CACHE / f"final-{final[0]}-{final[1]:02d}-{final[2]}.npz"
    masks = build_masks(areas, sample)
    empty = [code for _level, code, _mask, n in masks if n == 0]
    if empty:
        raise RuntimeError(f"No CHIRPS cells for areas: {empty}")
    print("Mask cell counts:", {code: n for _l, code, _m, n in masks if _l != "DISTRICT"})

    print("Computing 1991-2020 dekadal climatology…")
    sums = {code: np.zeros(36, dtype="float64") for _l, code, _m, _n in masks}
    counts = {code: np.zeros(36, dtype="int32") for _l, code, _m, _n in masks}
    for y, m, d in iter_dekads((1991, 1, 1), (2020, 12, 3)):
        data, _ = load_window(CACHE / f"final-{y}-{m:02d}-{d}.npz")
        idx = (m - 1) * 3 + (d - 1)
        for _level, code, mask, _n in masks:
            v = zonal_mean(data, mask)
            if v is not None:
                sums[code][idx] += v
                counts[code][idx] += 1
    baseline = {
        code: [round(float(sums[code][i] / counts[code][i]), 2) if counts[code][i] else None for i in range(36)]
        for code in sums
    }

    print("Computing observation series…")
    observations = []
    periods_meta = []
    series_jobs = [("final", y, m, d) for y, m, d in iter_dekads((2023, 1, 1), final)]
    series_jobs += [("prelim", y, m, d) for y, m, d, _k in prelim]
    for kind, y, m, d in series_jobs:
        data, _ = load_window(CACHE / f"{kind}-{y}-{m:02d}-{d}.npz")
        start = dekad_start(y, m, d).isoformat()
        end = dekad_end(y, m, d).isoformat()
        idx = (m - 1) * 3 + (d - 1)
        periods_meta.append({"periodStart": start, "periodEnd": end, "product": "preliminary" if kind == "prelim" else "final"})
        for level, code, mask, _n in masks:
            v = zonal_mean(data, mask)
            if v is None:
                continue
            observations.append({
                "indicatorKey": "rainfall_dekad",
                "level": level,
                "areaCode": code,
                "periodStart": start,
                "periodEnd": end,
                "value": round(v, 2),
                "baseline": baseline[code][idx],
            })

    latest_end = periods_meta[-1]["periodEnd"]
    payload = {
        "meta": {
            "product": "CHIRPS v3.0",
            "organization": "Climate Hazards Center, UC Santa Barbara",
            "sourceUrl": "https://data.chc.ucsb.edu/products/CHIRPS/v3.0/",
            "licence": "CC0 / public domain",
            "spatialResolution": "0.05° grid (~5 km)",
            "climatology": "1991-2020 mean of the same dekad",
            "boundaries": "OCHA COD-AB Somalia admin0/1/2, HDX, updated 2026-12-18",
            "aggregation": "Unweighted mean of CHIRPS cell values whose cells touch the COD-AB polygon; cells below 0 treated as missing.",
            "latestFinalPeriodEnd": dekad_end(*final).isoformat(),
            "latestPeriodEnd": latest_end,
            "preliminaryPeriodStarts": [dekad_start(y, m, d).isoformat() for y, m, d, _k in prelim],
            "observationStart": "2023-01-01",
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "rows": len(observations),
            "periods": periods_meta,
        },
        "observations": observations,
    }
    out = OUT_DIR / "rainfall_dekad.json"
    out.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {out} ({len(observations)} rows, latest {latest_end})")

    # Quick sanity print: national latest and Deyr-to-date.
    national = [o for o in observations if o["areaCode"] == "SO"]
    last = national[-1]
    print(f"National latest {last['periodStart']}: {last['value']} mm (normal {last['baseline']} mm)")
    deyr = [o for o in national if o["periodStart"] >= "2026-10-01"]
    if deyr:
        mm = sum(o["value"] for o in deyr)
        base = sum(o["baseline"] or 0 for o in deyr)
        print(f"National Deyr 2026 to {deyr[-1]['periodEnd']}: {mm:.1f} mm, {100 * mm / base:.0f}% of normal")


if __name__ == "__main__":
    main()
