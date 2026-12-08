# MICT EDMS — design system

A short reference for anyone contributing UI to this prototype. Keeping to it
means pull requests from parallel branches merge without visual drift.

---

## 1. Foundations

| Token group | Tailwind classes | Use for |
| --- | --- | --- |
| Institutional green | `forest-50 … forest-950` | Primary actions, success states, active navigation |
| Khaki gold | `gold-50 … gold-900` | **One** highlight per screen — the "Start intake" action, demo call-outs |
| Ink | `ink-50 … ink-950` | Sidebar, headings, high-emphasis buttons, letter body |
| Warm paper | `paper`, `paper-raised`, `paper-line`, `paper-line-strong` | App background, card fills, hairlines |
| Semantic | `danger-*`, `warn-*`, `info-*` | Status only — never decoration |

Fonts (loaded in `index.html`):

- **Inter** — UI, tables, labels (`font-sans`, default)
- **Source Serif 4** — screen titles and the letter/document body (`font-serif`)
- **JetBrains Mono** — tracking IDs, hashes, IPs (`font-mono`)

Radii and shadows are tokens too: `rounded-card` (12px) for surfaces,
`rounded-control` (8px) for inputs and buttons, `shadow-card` → `shadow-raised`
→ `shadow-overlay` as elevation increases.

---

## 2. Rules of thumb

1. **One primary action per view.** Everything else is `secondary` (bordered)
   or `ghost`. Ink buttons are for the single decisive commit in a flow
   ("Despatch document", "Decrypt and open").
2. **Cards** are `rounded-card border border-paper-line bg-white shadow-card`.
   Do not stack two shadows on one surface, and do not nest cards inside cards
   more than one level deep.
3. **Status is never raw colour.** Use `<Badge tone>` or `<StatusBadge status>`.
4. **Numbers align.** Add `tabular` to any figure that shares a column.
5. **Dates go through the formatters** in `src/data/registry.js`
   (`formatDate`, `formatDateTime`, `formatRelative`).
6. **Copy is written for a civil servant.** Describe the real task. No
   "simulate", "demo", "dummy", "sample data", no system-design talk
   ("payload", "vector") in the interface.

---

## 3. Primitives (`src/components`)

| Component | Import | Notes |
| --- | --- | --- |
| `Button` | `components/Button` | `variant`: `primary` · `ink` · `secondary` · `ghost` · `danger` · `gold`; `size`: `sm` · `md` · `lg`; `icon`, `iconRight`, `fullWidth` |
| `Card` + `CardHeader` / `CardBody` / `CardFooter` | `components/Card` | Header takes `title`, `description`, `icon`, `eyebrow`, `actions` |
| `Badge`, `StatusBadge` | `components/Badge` | Tones: success · warning · danger · info · neutral · gold · outline |
| `Field`, `TextInput`, `TextArea`, `Select`, `Checkbox`, `SearchInput` | `components/Input` | Always pair `Field` with an `htmlFor` id |
| `Modal` | `components/Modal` | Mounted when open. Escape closes, focus is trapped, body scroll locked. `size`: `sm` · `md` · `lg`, `tone`: `default` · `danger` |
| `DataTable` | `components/DataTable` | `columns: [{ key, header, render, align, className }]`, sticky header, keyboard-activatable rows |
| `Timeline` | `components/Timeline` | Audit / custody trails |
| `FormSection` | `components/FormSection` | Numbered sections inside long forms |
| `SegmentedControl`, `FilterChip`, `Menu`, `MenuItem` | `components/Controls` | Filters and row/account menus |
| `Avatar` | `components/Avatar` | Initials disc with optional presence dot |
| `Shell` | `components/Shell` | Signed-in chrome: sidebar, breadcrumb, account menu |
| `MinistryMark`, `CoatOfArms`, `ScreenHeader` | `components/CoatOfArms`, `components/Brand` | Mastheads for every screen |

`src/components/DESIGN.md.jsx` is an unrendered file that shows the primitives
in context — copy from it rather than inventing new styles.

---

## 4. Screen anatomy

```
Shell (sidebar + top bar + breadcrumb)
└── page wrapper: mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8
    ├── ScreenHeader (eyebrow · title · description · meta · actions)
    ├── summary metrics or status strip
    └── content grid (main column + optional side rail)
```

---

## 5. Data & state

All prototype data lives in `src/data/registry.js` and is deliberately fixed —
no `Math.random()` at module scope, so screenshots and diffs stay stable
between branches. Screens keep local `useState` for interactions that used to
use the old mock file.

When introducing copy, avoid naming real individuals in cryptography or
security contexts; use office titles ("Registry Administrator") instead.
