"""Map the pages onto the new semantic tokens.

Plain string replacement ordered so the more specific patterns win. Each rule
is a 1:1 visual intent, not a guess:

    text-ink-900  headings               -> text-fg
    text-ink-500  secondary text         -> text-fg-muted
    text-ink-400  labels and captions    -> text-fg-subtle
    bg-white      card / control surface -> bg-surface
    bg-paper*     sunken / raised        -> bg-surface-sunken / bg-surface-raised
    *-paper-line  hairlines              -> *-line / *-line-strong
    bg-ink-900    ink buttons and chips  -> bg-fg
    bg-ink-950    deep chrome            -> bg-chrome
    shadow-[inset…rgba(27,36,48…)]       -> shadow-[inset…rgba(0,0,0…)] (theme neutral)

Text and fills on the ink rail deliberately keep their fixed values
(text-white, bg-ink-950/, border-white/) — the rail is dark in both themes.

    python tools/apply_semantic_tokens.py
"""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

RULES: list[tuple[str, str]] = [
    # Text (most specific first)
    ("text-ink-900", "text-fg"),
    ("text-ink-800", "text-fg"),
    ("text-ink-700", "text-fg-muted"),
    ("text-ink-600", "text-fg-muted"),
    ("text-ink-500", "text-fg-muted"),
    ("text-ink-400", "text-fg-subtle"),
    ("text-ink-300", "text-fg-subtle/80"),
    ("text-ink-200", "text-fg-subtle/60"),
    # Surfaces (bg-white/10 on the ink rail is left alone deliberately)
    ("bg-paper-raised", "bg-surface-raised"),
    ("bg-paper-line", "bg-line"),
    ("bg-paper", "bg-surface-sunken"),
    ("bg-ink-950/", "bg-ink-950/"),
    ("bg-ink-900/[0.06]", "bg-surface-hover"),
    ("bg-ink-900/[0.05]", "bg-surface-hover"),
    ("bg-ink-900/[0.04]", "bg-surface-hover"),
    ("bg-ink-900", "bg-fg"),
    # Borders
    ("border-paper-line-strong", "border-line-strong"),
    ("border-paper-line", "border-line"),
    ("border-ink-900/15", "border-line-strong"),
    ("border-ink-300", "border-fg-subtle/50"),
    # Rings
    ("ring-paper-line-strong", "ring-line-strong"),
    ("ring-paper-line", "ring-line"),
    ("ring-ink-900/[0.06]", "ring-line"),
    ("ring-ink-900/10", "ring-line"),
    ("ring-ink-900/5", "ring-line"),
    ("ring-ink-900", "ring-fg"),
    ("ring-ink-100", "ring-line"),
    ("ring-white", "ring-surface"),
    # Theme-neutral inset shadows
    ("rgba(27,36,48,0.04)", "rgba(0,0,0,0.04)"),
    ("rgba(27, 36, 48, 0.04)", "rgba(0, 0, 0, 0.04)"),
]

# bg-white -> bg-surface, but not inside text that is meant to stay white.
WHITE_RULE = ("bg-white ", "bg-surface ")
WHITE_RULE_END = ("bg-white\"", "bg-surface\"")

FILES = sorted((ROOT / "src" / "pages").glob("*.jsx"))


def apply(path: Path) -> int:
    text = path.read_text(encoding="utf-8")
    original = text
    for old, new in RULES:
        if old != new:
            text = text.replace(old, new)
    text = text.replace(*WHITE_RULE).replace(*WHITE_RULE_END)
    if text != original:
        path.write_text(text, encoding="utf-8")
    return sum(original.count(old) for old, new in RULES if old != new) + original.count("bg-white")


def main() -> None:
    total = 0
    for path in FILES:
        count = apply(path)
        print(f"{path.relative_to(ROOT)}: {count}")
        total += count
    print("total:", total)


if __name__ == "__main__":
    main()
