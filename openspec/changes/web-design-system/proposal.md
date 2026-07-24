# Proposal: web-design-system

## Why

The MVP screen (`web-tailoring-flow`, #10) proved the flow but ships a single dark-only screen
with hand-rolled, per-component CSS in `styles.css`. The product needs to look and feel like a
polished SaaS: **light by default**, with a first-class **dark mode**, and a small, consistent
component vocabulary that every later redesign surface (the sign-in experience #15, the app
shell #16, the resume workspace #17, cover letters #18) builds on **without re-inventing styling
per screen**.

This change introduces the **design system** — the visual foundation. It is deliberately
ordered first in the redesign wave because every subsequent change consumes its tokens and
primitives. It ships no product feature on its own; it replaces ad-hoc CSS with a themeable,
brandable token layer and a set of accessible React primitives, and re-skins the existing
tailoring screen onto them so nothing regresses.

## What Changes

- **ADD** capability `design-system`: a CSS custom-property **token layer** (color, typography,
  spacing, radius, elevation, motion) with a **light** default and a **dark** theme, resolved
  from `prefers-color-scheme` and overridable by an explicit, **persisted** user choice via a
  `data-theme` attribute on the document root.
- A **theme controller** (UI-free helper + a `ThemeToggle` primitive) that reads/writes the
  persisted preference and reacts to OS changes when no explicit choice is set.
- A set of **accessible primitives** in `apps/web` (Button, Input, Textarea, Field, Card,
  Badge, Alert/Toast, Spinner, Dropzone, Avatar, Tabs, Dialog, ThemeToggle) styled only from
  tokens — no hard-coded colors — so the palette is **brandable** by editing token values in one
  place.
- Re-skins the current tailoring screen (`app.tsx` + components) onto the primitives/tokens and
  **removes** the bespoke rules in `styles.css`. Behavior is unchanged; only presentation moves.

## Impact

- **Owner:** `design-system` (new). Owns `apps/web` global tokens, the theme controller, and the
  primitive component library. No server code, no ports, no adapters.
- **Cost:** none. No LLM calls, no new endpoints.
- **PII:** none. The persisted value is a theme string (`light`/`dark`/`system`) in
  `localStorage` — not personal data.

## Non-goals

- No routing, no navigation shell, no new screens (that is #16). This change only establishes
  tokens + primitives and re-skins what already exists.
- No auth/marketing pages (#15), no resume library (#17), no cover letters (#18).
- No component framework dependency (e.g. MUI/Chakra). Primitives are local and token-driven to
  keep the bundle small and the brand fully ours.
