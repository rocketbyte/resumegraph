# web-security (delta)

## ADDED Requirements

### Requirement: Known-vulnerable production dependencies fail CI

CI SHALL fail when a production dependency has a high or critical advisory. Dependency updates
SHALL be proposed automatically each week, minor and patch updates grouped and each major on its own.

#### Scenario: A high advisory blocks the merge

- **WHEN** a production dependency has a known high-severity advisory
- **THEN** the CI run fails at the audit step

### Requirement: The app cannot be framed by another site

The app SHALL send `X-Frame-Options: SAMEORIGIN`, so no other site can embed it, while its own
pages can frame Google sign-in's helper on the same origin.

#### Scenario: Another site frames the app

- **WHEN** a page on another origin embeds the app in a frame
- **THEN** the browser refuses to render it

### Requirement: The app declares a Content Security Policy

The app SHALL declare a Content Security Policy that allows only the services it uses, never
`'unsafe-inline'` or `'unsafe-eval'` for scripts, allows its inline script by hash, and reports
violations. It SHALL be report-only until real use reports no violation, then enforced.

#### Scenario: The inline script changes

- **WHEN** the inline script in `index.html` is edited and the policy still names the old hash
- **THEN** the header test fails
