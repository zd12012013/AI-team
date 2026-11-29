#!/usr/bin/env python3
"""Statusline: model · context % · session cost. Reads Claude Code's statusline JSON on stdin."""
import json, sys
try:
    d = json.load(sys.stdin)
except Exception:
    print("statusline: no data"); sys.exit(0)
model = (d.get("model") or {}).get("display_name") or (d.get("model") or {}).get("id") or "?"
cw = d.get("context_window") or {}
pct = cw.get("used_percentage")
if pct is None and cw.get("context_window_size"):
    used = cw.get("total_input_tokens") or 0
    pct = 100 * used / cw["context_window_size"]
cost = (d.get("cost") or {}).get("total_cost_usd")
ctx = f"{pct:.0f}%" if isinstance(pct, (int, float)) else "?%"
usd = f"${cost:.2f}" if isinstance(cost, (int, float)) else "$?"
warn = " ⚠ /clear soon" if isinstance(pct, (int, float)) and pct >= 60 else ""
print(f"🤖 {model} · ctx {ctx} · {usd}{warn}")
