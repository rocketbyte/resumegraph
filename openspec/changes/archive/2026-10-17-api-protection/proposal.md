# api-protection

## Why

The API is deployed and billable, and four things protect less than they appear to:

- **Dev auth has no production guard.** `CVGS_AUTH=dev` makes every request resolve to whatever
  `x-owner-id` says. Nothing stops that variable from reaching a deployed function, where it
  would let anyone read and act as any account.
- **Upload limits are checked after the body is read.** `/intake/resume` and
  `/career-profile/sources` buffer and base64-decode the whole request, then compare it with
  5 MB. A 400 MB request is held in a 512 MiB instance before it is refused.
- **Only new LLM work is limited.** The allowance is drawn once per run, at analysis; the rewrite
  (`POST /runs/:id/answers`, the most expensive call) can be re-run on that run without limit.
  Uploads, text extraction and PDF rendering have no per-account limit either, and the function
  has no instance cap, so one account can scale the service — and the bill — without bound.
- **Responses carry no security headers.**

## What Changes

- **A new capability, `api-protection`:**
  - Request bodies are bounded **before** they are read: 7 MB on the two upload routes (a 5 MB
    file as base64 JSON), 1 MB everywhere else, refused with `413`.
  - **Per-account rate limits** on the expensive unmetered routes — upload/extraction, source
    addition, PDF export and rewrites — counted in Firestore so every instance agrees, refused with `429`
    and `Retry-After`. Defaults are generous for a person and overridable per environment.
  - The function is capped at a **maximum instance count**, a hard ceiling on spend.
  - **Security headers** on every response (`nosniff`, frame denial, no referrer, HSTS,
    `no-store`).
- **`authentication`:** dev auth — and the in-memory store — are refused in a deployed runtime.
  The API answers `503` and reports the misconfiguration instead of trusting a header.

## Non-goals

- A gateway or Cloud Armor in front of the function (infrastructure outside this repo).
- Rate limits on LLM routes: the allowance already gates them before any spend.
- Per-IP limits. Every limited route is authenticated, so the account is the right key.

## Impact

- **Owner:** `api-protection` is introduced here. The `RateLimiter` port is defined in
  `libs/core` (`domain-ports`) and its Firestore adapter is implemented by this change.
- **Cost:** one Firestore transaction per rate-limited request (uploads and exports only).
- **PII:** none. Counters are keyed by account uid and route class, hold counts and a window
  start only, and expire with their window.
