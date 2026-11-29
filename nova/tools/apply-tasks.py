#!/usr/bin/env python3
"""Вливает задачи уровней 3–4 из tools/tasks/<sid>/*.py в data/<sid>.json (заменяет hard и olympiad темы).

    python3 tools/apply-tasks.py physics          # все темы предмета
    python3 tools/apply-tasks.py physics p7_density
Перед записью каждая задача проверяется (T.validate): независимая проверка, диапазон, подсказки, перевод.
"""
import importlib.util, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "tasks"))


def load(path):
    spec = importlib.util.spec_from_file_location(path.stem, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def main(sid, only=None):
    data_p = ROOT.parent / "data" / f"{sid}.json"
    data = json.loads(data_p.read_text(encoding="utf-8"))
    topics = {t["id"]: t for c in data["classes"].values() for s in c["sections"] for t in s["topics"]}
    files = sorted((ROOT / "tasks" / sid).glob("*.py"))
    if only:
        files = [f for f in files if f.stem in only]
    done = 0
    for f in files:
        m = load(f)
        tasks = m.tasks()
        if getattr(m, "EXACT", False):          # математика: ответ должен совпасть точно (до показанного округления)
            from lib import exact_tol
            for t in tasks:
                t.tol = exact_tol(t)
        for i, t in enumerate(tasks, 1):
            t.validate(f"{f.stem}#{i}")
        l3 = [t.to_json() for t in tasks if t.level == 3]
        l4 = [t.to_json() for t in tasks if t.level == 4]
        assert len(l3) >= 5 and len(l4) >= 5, f"{f.stem}: нужно ≥5 задач уровня 3 и ≥5 уровня 4 ({len(l3)}/{len(l4)})"
        topic = topics[m.TOPIC]
        topic["levels"]["hard"], topic["levels"]["olympiad"] = l3, l4
        done += 1
        print(f"  ✓ {m.TOPIC}: уровень 3 — {len(l3)}, уровень 4 — {len(l4)}")
    data_p.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{sid}: обновлено тем {done}")


if __name__ == "__main__":
    main(sys.argv[1], set(sys.argv[2:]) or None)
    import subprocess                       # сразу пересобираем данные сайта, иначе браузер покажет старые задачи
    r = subprocess.run([sys.executable, str(ROOT / "build-data.py")], capture_output=True, text=True)
    print("build-data:", "OK" if r.returncode == 0 else r.stdout[-500:] + r.stderr[-500:])
