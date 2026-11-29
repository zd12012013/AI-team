"""Задачи уровней 3–4 с проверкой на Python.

Каждая тема — модуль tools/tasks/<предмет>/<тема>.py с полями SID, TOPIC и функцией tasks() -> [T(...)].
Ответ ВЫЧИСЛЯЕТСЯ кодом, а check — независимая проверка (обратный расчёт, баланс масс и т. п.):
задача не попадёт в данные, если check не прошёл или ответ вне правдоподобного диапазона (rng).
"""
import re
from dataclasses import dataclass, field

MIXED = re.compile(r"\b(?=\w*[а-яёәғқңөұүһі])(?=\w*[a-z])\w+\b", re.I)


def n(x, d=2):
    """Число для текста: округление до d знаков, без лишних нулей, десятичная запятая."""
    if isinstance(x, int) or float(x).is_integer():
        return f"{int(round(x)):,}".replace(",", " ")
    s = f"{x:.{d}f}"
    if "." in s:
        s = s.rstrip("0").rstrip(".")
    if "." not in s:
        return f"{int(s):,}".replace(",", " ")
    return s.replace(".", ",")


@dataclass
class T:
    level: int                      # 3 — «Үшінші деңгей», 4 — «Төртінші деңгей»
    ru: dict                        # {q, hints: [1–2], solution}
    kz: dict                        # то же на казахском
    answer: list                    # числа ответа (в порядке, указанном в условии)
    check: bool                     # независимая проверка — должна быть True
    rng: list = field(default_factory=list)   # [(min, max)] правдоподобный диапазон для каждого числа
    d: int = 2                      # знаков после запятой в ответе
    tol: float = 0.02               # допуск ±2%

    def validate(self, where):
        assert self.level in (3, 4), where
        assert self.check is True, f"{where}: независимая проверка не прошла"
        assert 1 <= len(self.ru["hints"]) <= 2 and 1 <= len(self.kz["hints"]) <= 2, f"{where}: 1–2 подсказки"
        assert self.ru["solution"] and self.kz["solution"] and self.ru["q"] and self.kz["q"], where
        for lang in (self.ru, self.kz):          # опечатки вида «едennen»: кириллица и латиница в одном слове
            text = " ".join([lang["q"], lang["solution"], *lang["hints"]])
            bad = [w for w in MIXED.findall(text) if not re.fullmatch(r"[A-Za-z]+_[а-яёәғқңөұүһі]+[\d²³⁰-⁹₀-₉]*|[а-яё]+_[a-z]+", w, re.I)]
            assert not bad, f"{where}: смешаны алфавиты в словах {bad[:3]}"
            assert not re.search("[\u00ad\u200b-\u200f\ufeff]", text), f"{where}: невидимый символ в тексте"
        for i, (x, r) in enumerate(zip(self.answer, self.rng)):
            assert r[0] - 1e-9 * abs(r[0]) - 1e-12 <= x <= r[1] + 1e-9 * abs(r[1]) + 1e-12, f"{where}: ответ {x} вне диапазона {r}"
        assert all(abs(x) > 1e-12 for x in self.answer), f"{where}: нулевой ответ не проверить в процентах"
        for x in self.answer:                  # текст ответа должен попадать в ±tol от точного числа
            shown = float(n(x, self.d).replace(" ", "").replace(",", "."))
            assert abs(shown - x) <= self.tol * abs(x) / 2, f"{where}: ответ {x} показан как {n(x, self.d)}"

    def to_json(self):
        ans = "; ".join(n(x, self.d).replace(" ", "") for x in self.answer)
        q = {"q": self.ru["q"], "answer": ans, "tol": self.tol, "hints": self.ru["hints"],
             "solution": self.ru["solution"], "e": self.ru.get("e") or self.ru["solution"].split("\n")[0],
             "kz": {"q": self.kz["q"], "hints": self.kz["hints"], "solution": self.kz["solution"],
                    "e": self.kz.get("e") or self.kz["solution"].split("\n")[0]},
             "kz_check": True}
        if self.level == 4:
            q.update(source="style", check=True)
        return q


def exact_tol(t):
    """Для точных (математических) ответов: допуск — только на показанное округление, но не меньше 10⁻⁴."""
    need = max(abs(float(n(x, t.d).replace(" ", "").replace(",", ".")) - x) / abs(x) for x in t.answer)
    return max(1e-4, round(need * 2.2, 6))


def close(a, b, rel=1e-6):
    return abs(a - b) <= rel * max(abs(a), abs(b), 1e-12)


def D(q, hints, solution):
    """Короткая запись текста задачи: D(условие, [подсказки] или строка, решение)."""
    return dict(q=q, hints=hints if isinstance(hints, list) else [hints], solution=solution)


# ---------- Помощники для независимых проверок (моделирование, а не формула ответа) ----------
def throw_up(v0, g, dt=1e-5):
    """Бросок вверх шагами по времени: (наибольшая высота, время до возврата)."""
    y, v, t, hmax = 0.0, v0, 0.0, 0.0
    while True:
        v -= g * dt / 2; y += v * dt; v -= g * dt / 2; t += dt
        hmax = max(hmax, y)
        if y <= 0:
            return hmax, t


def brake(v0, a, dt=1e-5):
    """Равнозамедленное торможение шагами: (путь, время)."""
    x, v, t = 0.0, v0, 0.0
    while v > 0:
        x += max(v - a * dt / 2, 0) * dt; v -= a * dt; t += dt
    return x, t


def first_time(f, t_max=1e4, dt=1e-3):
    """Первый момент, когда f(t) ≥ 0 (перебор по времени)."""
    t = 0.0
    while t <= t_max:
        if f(t) >= 0:
            return t
        t += dt
    return None


def reflect(d, nrm):
    """Отражение вектора d от зеркала с нормалью nrm (2D)."""
    import math as _m
    k = _m.hypot(*nrm); nx, ny = nrm[0] / k, nrm[1] / k
    p = d[0] * nx + d[1] * ny
    return (d[0] - 2 * p * nx, d[1] - 2 * p * ny)


def angle_between(a, b):
    import math as _m
    c_ = (a[0] * b[0] + a[1] * b[1]) / (_m.hypot(*a) * _m.hypot(*b))
    return _m.degrees(_m.acos(max(-1, min(1, c_))))


def count_images(angle_deg, src_deg=17.0):
    """Число изображений точки в двух зеркалах под углом: многократно отражаем, пока появляются новые точки."""
    import math as _m
    a = _m.radians(angle_deg)
    lines = [(_m.sin(0), -_m.cos(0)), (_m.sin(a), -_m.cos(a))]   # нормали к зеркалам через начало координат
    def refl(p, nn):
        d = p[0] * nn[0] + p[1] * nn[1]
        return (p[0] - 2 * d * nn[0], p[1] - 2 * d * nn[1])
    def inside(p):  # точка видна, только если её отражают «настоящие» участки зеркал — между зеркалами угол a
        ang = _m.atan2(p[1], p[0]) % (2 * _m.pi)
        return 0 < ang < a
    s = (_m.cos(_m.radians(src_deg)), _m.sin(_m.radians(src_deg)))
    seen, frontier = {(round(s[0], 9), round(s[1], 9))}, [(s, None)]
    while frontier:
        nxt = []
        for p, last in frontier:
            if last is not None and inside(p):
                continue
            for i, nn in enumerate(lines):
                if i == last:
                    continue
                q = refl(p, nn)
                key = (round(q[0], 9), round(q[1], 9))
                if key not in seen and len(seen) < 100:
                    seen.add(key); nxt.append((q, i))
        frontier = nxt
    return len(seen) - 1


def spring_reading(f_ring, f_hook, ring_fixed=False, k=1000.0, m=0.05, c=5.0, dt=1e-4, steps=200000):
    """Динамометр = две массы на пружине; тянем кольцо и крючок, ждём покоя, читаем силу пружины."""
    x1, x2, v1, v2 = 0.0, 0.0, 0.0, 0.0
    for _ in range(steps):
        fs = k * (x2 - x1)
        a1 = 0.0 if ring_fixed else (f_ring + fs - c * v1) / m
        a2 = (f_hook - fs - c * v2) / m
        v1 += a1 * dt; v2 += a2 * dt; x1 += v1 * dt; x2 += v2 * dt
    return k * (x2 - x1)
