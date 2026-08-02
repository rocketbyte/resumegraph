# Proposal: web-tailoring-flow

## Why

Everything so far is server + domain. This change builds the **MVP screen**: the one place a
candidate actually uses the product. Left panel uploads/pastes the CV and takes the job details;
on _Continue_, the right panel runs the gap interview **one question at a time** in the
candidate's own words; then it streams the rewrite and shows the fully formatted resume. It wires
the auth helper (#7), intake (#9), and the runs API (#6) into a single React flow.

## What Changes

- **ADD** capability `tailoring-ux`: the `apps/web` SPA flow — a typed API client (attaching the
  Firebase ID token), an SSE consumer for the streamed writer, a `useRun` state machine
  (`intake → analyzing → interview → writing → review`), and the components: intake panel
  (upload/paste + job box), a one-question-at-a-time interview panel, and a structured resume
  view. Reuses the `@cvgs/core` contract types (no duplicated shapes).
- Replaces the placeholder `apps/web` shell with this flow.

## Impact

- **Owner:** `tailoring-ux`; the web API client and SSE consumption.
- **Cost:** no direct LLM calls — it drives the metered API. All spend stays behind #8's gate.
- **PII:** the resume text lives in component state only for the session and is sent to the API;
  the app never persists it client-side beyond the run. It relies on the server-side owner
  scoping and the retention/delete path (#11) for durable data. State between the two API calls
  is a `run_id`, not the resume.

## Non-goals

- No template gallery / PDF export (that's #11-12 — the review step shows the structured resume;
  export is added later). No account/settings screens beyond sign-in. No offline mode.
