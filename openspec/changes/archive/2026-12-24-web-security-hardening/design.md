# Design — web-security-hardening

## Pins, not forced majors

Every override stays inside the range the parent package already accepts, except `@grpc/grpc-js`
under the web app's `firebase`: that copy is only used by the Firestore Node client, which the
browser app never imports (no gRPC in its bundle), so moving it to the patched 1.13 line cannot
change runtime. Updating the Firebase SDKs instead was tried and rejected: `firebase-admin` 14.5
made Firestore an optional dependency and the API stopped loading, and the update fixed nothing the
pins do not.

## The gate's threshold

High and critical fail CI; moderate and low go to Dependabot. A lower bar would let any new
moderate advisory in a transitive package block every merge.

## Report-only first

A Content Security Policy that misses one host breaks that feature in production, silently. The
app loads Firebase sign-in, reCAPTCHA, PayPal (including 3-D Secure frames), Sentry, Umami and
Google Fonts, so the policy is observed in report-only for a week before it is enforced.
`frame-ancestors` is ignored in report-only, so framing is enforced now by `X-Frame-Options`, as
`SAMEORIGIN` because Google sign-in frames `/__/auth/iframe` from this origin.
