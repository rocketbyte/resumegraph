## Decisions

- **`hono/body-limit` before any handler reads the body.** It checks `Content-Length` and also
  counts a streamed body, so a missing or lying header does not get past it. Registered per
  route class: uploads first, then the 1 MB default for everything else.
- **Fixed-window counters in Firestore.** One document per `(uid, route class, window)`,
  incremented in a transaction; the document carries `expires_at` for a Firestore TTL policy.
  A fixed window allows a burst at the boundary, which is acceptable for limits meant to stop
  abuse, not shape traffic. In-memory counting was rejected: with several instances each would
  allow the full limit.
- **Limits (per account, overridable by env):** extraction/upload 30 per hour; source addition
  20 per hour; PDF export 120 per hour; rewrites 20 per hour — several follow-ups on a few runs,
  far below what abuse needs.
- **The limiter fails open.** If Firestore cannot be reached, the request proceeds and the error
  is reported. Refusing every upload because a counter is unavailable would turn a protective
  measure into an outage; the instance cap still bounds the worst case.
- **`maxInstances: 20`** on the function, with `concurrency: 8` that is 160 concurrent requests.
- **Deployed runtime = `K_SERVICE` or `FUNCTION_TARGET` present.** Checked when a request
  resolves its owner, not at module load: deploy-time discovery loads the module without them,
  and throwing there would break the deploy.
- **`secureHeaders()`** from Hono, with CSP left off (the API serves JSON and SSE, no documents).
