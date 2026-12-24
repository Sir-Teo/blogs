"""
Coarsening applied to everything build_data.py and build_tiles.py publish.

Locations are snapped to the centre of a 0.25 degree cell, dates are cut to the
month, and record order inside a month is shuffled. The shuffles and the day
values are drawn from the operating system, not a seed: a seeded shuffle in
public code can be undone by anyone who runs it again.
"""
from __future__ import annotations

import datetime
import math
import random

GRID_DEG = 0.25
MILE_STEP = 10
MONTH_DOY = 30.5  # photos.js reads the month back as floor(doy / 30.5)

_rng = random.SystemRandom()
_EPOCH = datetime.date(2018, 1, 1)


def snap(deg: float) -> float:
    return (math.floor(deg / GRID_DEG) + 0.5) * GRID_DEG


def is_snapped(deg: float, tol: float = 0.004) -> bool:
    return abs(deg - snap(deg)) <= tol


def pack_lat(deg: float) -> int:
    return max(-32767, min(32767, round(snap(deg) / 90.0 * 32767.0)))


def pack_lon(deg: float) -> int:
    return max(-32767, min(32767, round(snap(deg) / 180.0 * 32767.0)))


def month_day(day_2018: int) -> int:
    """Days since 2018-01-01, moved to the 15th of the same month."""
    d = _EPOCH + datetime.timedelta(days=int(day_2018))
    return (d.replace(day=15) - _EPOCH).days


def random_doy(month: int) -> int:
    """A random day-of-year inside the month (1-12), unrelated to the real day."""
    lo = math.ceil((month - 1) * MONTH_DOY)
    hi = math.ceil(month * MONTH_DOY) - 1
    return _rng.randint(lo, min(hi, 365))


def round_miles(mi: float) -> int:
    return int(round(mi / MILE_STEP) * MILE_STEP)


def shuffle_by(items: list, key) -> list:
    """Sort by key, with a random order inside each key."""
    out = list(items)
    _rng.shuffle(out)
    out.sort(key=key)
    return out
