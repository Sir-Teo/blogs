"""Load the private values that must never appear in published files.

They live in _tools/private/blocklist.json, which git ignores, as
{"duolingo": ["..."], "google": ["..."], ...}. Never commit that file: this
repository is public, so a blocklist in git publishes what it protects.
"""
import json
import os
import sys
from pathlib import Path

PATH = Path(os.environ.get("BLOG_PRIVATE_BLOCKLIST", Path(__file__).resolve().parent / "private" / "blocklist.json"))


def private_tokens(section: str) -> list[str]:
    if not PATH.is_file():
        print(f"WARNING: {PATH} not found; private-value checks for {section} were SKIPPED.", file=sys.stderr)
        return []
    tokens = json.loads(PATH.read_text(encoding="utf-8")).get(section, [])
    return [t.lower() for t in tokens]
