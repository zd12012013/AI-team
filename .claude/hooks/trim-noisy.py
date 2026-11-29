#!/usr/bin/env python3
"""PreToolUse(Bash): wrap install/build/test commands so only the tail + error lines reach context."""
import json, re, sys, os
d = json.load(sys.stdin)
ti = d.get("tool_input") or {}
cmd = ti.get("command", "")
NOISY = re.compile(r"\b(npm|pnpm|yarn|bun)\s+(i|install|ci|add|run\s+(build|test)|test|build)\b|\bpip3?\s+install\b|\bapt(-get)?\s+install\b"
                   r"|\bcargo\s+(build|test|install)\b|\bgo\s+(build|test)\b|\bmake\b|\bmvn\b|\bgradlew?\b|\bpytest\b"
                   r"|\bnode\s+tests?/|\bbash\s+scripts/setup\.sh\b|\bplaywright\s+test\b")
if (not NOISY.search(cmd) or ti.get("run_in_background")
        or re.search(r"\|\s*(tail|head|grep|wc)\b", cmd) or "trim-filter.sh" in cmd):
    sys.exit(0)  # leave the command alone
filt = os.path.join(os.path.dirname(os.path.abspath(__file__)), "trim-filter.sh")
wrapped = (f'__o=$(mktemp); {{ {cmd}\n}} >"$__o" 2>&1; __rc=$?; '
           f'bash "{filt}" "$__o"; rm -f "$__o"; (exit $__rc)')
print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse",
                                         "updatedInput": {**ti, "command": wrapped}}}))
