# MICT EDMS — Registry prototype

The electronic document and records management system (EDMS) for the
**Ministry of Information Communication Technology, Postal and Courier
Services**. The prototype demonstrates two sides of the same ledger:

- the **registry desk** — intake and routing, a custody desk for issuing and
  receiving folders, the record register and the audit trail;
- the **departmental inbox** — receiving dispatches, sending read receipts and
  replying with attachments.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint
```

## Accounts

The sign-in screen offers three prototype profiles. Pick one, continue, and
enter the verification code shown on the screen.

| Profile | Address | Lands on |
| --- | --- | --- |
| Registry | `t.moyo@mict.gov.zw` | Overview, intake, custody desk, repository, register, audit trail |
| Department | `e.kanyemba@mict.gov.zw` | Secure inbox |
| Audit | `r.nyandoro@mict.gov.zw` | Read-only overview, audit trail, repository |

The departmental inbox uses prototype PIN `1234` for confidential dispatches.

## Project layout

```
src/
  App.jsx              role-aware shell and navigation
  index.css            design tokens (@theme), base styles, motion
  data/registry.js     prototype data and formatters
  components/          design system primitives (see DESIGN.md)
  pages/               one file per screen
public/
  coatOfArms.png       Ministry coat of arms
```

UI conventions, tokens and primitives are documented in
[`src/components/DESIGN.md`](src/components/DESIGN.md).

## Branches and review

| Branch | Purpose |
| --- | --- |
| `main` | deployed preview (Vercel) |
| `design/*` | UI work — this branch is `design/2026-ui-upgrade` |

Keep visual changes on `design/*` and merge through a pull request. Rule of
thumb: one screen or one primitive per PR, a screenshot in the description, and
`npm run build && npm run lint` passing.
