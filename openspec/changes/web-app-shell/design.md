# Design: web-app-shell

## Context

After #15 the app can authenticate but has no home. The existing `App` renders the tailoring flow
directly. This change inserts a routed shell **above** the flow: an auth gate chooses entry-page
vs. shell, and the shell hosts sections. It reads `GET /me` and `GET /usage` (both already exist)
for the account/quota display; it adds no endpoints.

## Goals / Non-Goals

**Goals**

- A persistent, intuitive navigation frame (sidebar + top bar) that feels like a SaaS home.
- Client routing between Dashboard, Resumes, Cover letters, Preferences.
- An auth gate: signed-out → entry page (#15); signed-in → shell.
- A Dashboard landing and a Preferences screen (account, quota, theme, sign-out, delete entry).
- Sections not yet built (#17/#18) render honest empty states, not broken links.

**Non-Goals**

- Implementing the resume workspace (#17) or cover letters (#18); executing account deletion (#19);
  any server change.

## Navigation & layout

```
┌───────────────────────────────────────────────┐
│ Top bar: brand ······  ThemeToggle  Avatar▾    │  (--topbar-h)
├──────────┬────────────────────────────────────┤
│ Sidebar  │  Section outlet                     │
│ Dashboard│  (routed content)                   │
│ Resumes  │                                     │
│ Cover…   │                                     │
│ Prefs    │                                     │
│ ─────────│                                     │
│ Plan chip│                                     │
└──────────┴────────────────────────────────────┘
```

- Sidebar width `--sidebar-w`; active item uses `--color-accent-weak` fill + accent text. Below
  the nav, a compact **plan chip** shows plan + "N runs left" (from `GET /usage`).
- **Responsive:** below ~820px the sidebar collapses into a top-bar hamburger that opens a
  `Dialog`-style drawer; the outlet goes full width.
- **Account menu** (`Avatar` → menu): email, Preferences link, Sign out.

## Routing & auth gate

- Introduce client routing with routes: `/` (Dashboard), `/resumes`, `/cover-letters`,
  `/preferences`. Unknown paths redirect to `/`.
- The gate subscribes to `onAuthChange` (from the helper). While auth is resolving (`null`), show
  a centered `Spinner`. Signed-out → render the #15 `AuthPage` (no shell chrome). Signed-in →
  render the shell with routes.
- A 401 from any API call (existing client behavior) drops back to the signed-out entry, so an
  expired session is never a dead end.

## Dashboard (landing)

- A welcoming header (greeting + short line).
- Primary CTA card: **"Tailor a resume"** → routes to the resume workspace (`/resumes`, the new-run
  entry once #17 lands; until then, the empty state's CTA).
- **Plan & usage** card: plan name + remaining/limit runs this period (`GET /usage`), with a
  `Badge` tone reflecting headroom.
- **Recent activity**: a slot for recent resumes; renders an empty state until #17 provides data.

## Preferences (`user-preferences`)

- **Account**: email (from `GET /me`), member-since.
- **Plan & usage**: plan, remaining quota, period reset (from `GET /usage`).
- **Appearance**: the `ThemeToggle` (Light/System/Dark) bound to the #14 controller.
- **Session**: Sign out.
- **Danger zone**: a clearly separated **Delete account** affordance (danger styling + confirm
  `Dialog` copy) that routes to the deletion flow owned by #19; disabled/"coming soon" until #19
  is applied, never silently no-op.

## File plan

```
apps/web/src/app/AppRoot.tsx           # auth gate: Spinner | AuthPage | AppShell
apps/web/src/shell/AppShell.tsx        # top bar + sidebar + routed outlet + responsive drawer
apps/web/src/shell/Sidebar.tsx, TopBar.tsx, AccountMenu.tsx, PlanChip.tsx
apps/web/src/routes/Dashboard.tsx
apps/web/src/routes/Preferences.tsx
apps/web/src/routes/Resumes.tsx        # empty-state placeholder (replaced by #17)
apps/web/src/routes/CoverLetters.tsx   # empty-state placeholder (replaced by #18)
apps/web/src/api.ts                    # + getMe(), getUsage() typed over @cvgs/core
apps/web/src/main.tsx                  # mount AppRoot
```

## Decisions

- **Shell above the flow, sections as routes.** Keeps the tailoring flow intact (moves it under a
  `/resumes` route in #17) and lets #17/#18 fill sections without touching the frame.
- **Auth gate owns the signed-out/in decision.** Centralizes the #15 entry vs. app choice and the
  401 fallback in one place, subscribing to the existing `onAuthChange`.
- **Client routing library.** Adopt a small, standard SPA router (`react-router-dom`) for the four
  sections and the redirect; the shell is `web → core` only (the router is an external dep, not an
  internal Nx cross-import), so module boundaries hold.
- **Quota/account from existing endpoints.** `GET /me` and `GET /usage` already exist; the shell
  only reads them — no new server surface, respecting single ownership of those endpoints.
- **Delete-account is a signposted affordance, not a stub that lies.** It routes to #19 or shows
  "available soon"; it never appears to delete without doing so.

## Risks / Trade-offs

- [Router dependency weight] → `react-router-dom` is small and standard; alternatives (hand-rolled)
  cost more than they save for four routes + a redirect.
- [Empty sections feel unfinished] → honest, branded empty states with a clear next action, not
  broken links; replaced wholesale by #17/#18.
- [Quota fetch failure] → the plan chip/cards degrade to a neutral "—" with a retry, never block
  the shell from rendering.

## Migration Plan

Insert `AppRoot` at the mount point; move the existing tailoring `App` under the `/resumes` route
area (its full redesign is #17 — here it can render as-is inside the shell). Additive routes and
components; rollback = mount the old `App` directly again.
