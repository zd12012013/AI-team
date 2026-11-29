#!/usr/bin/env bash
# Prints a captured command log, keeping the last 30 lines plus error lines from earlier.
f="$1"; n=$(wc -l <"$f")
if [ "$n" -le 40 ]; then cat "$f"; exit 0; fi
head_n=$((n - 30))
errs=$(head -n "$head_n" "$f" | grep -inE 'error|fail|✗|traceback|exception|fatal|denied|not found' | head -20)
[ -n "$errs" ] && { echo "[trim-hook] error lines from the first $head_n lines:"; echo "$errs"; }
echo "[trim-hook] … $head_n lines trimmed, last 30 below …"
tail -n 30 "$f"
