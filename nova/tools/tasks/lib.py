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


def close(a, b, rel=1e-6):
    return abs(a - b) <= rel * max(abs(a), abs(b), 1e-12)


def D(q, hints, solution):
    """Короткая запись текста задачи: D(условие, [подсказки] или строка, решение)."""
    return dict(q=q, hints=hints if isinstance(hints, list) else [hints], solution=solution)
