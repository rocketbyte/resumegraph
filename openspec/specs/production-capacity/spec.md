# production-capacity Specification

## Purpose

TBD - created by archiving change production-capacity. Update Purpose after archive.

## Requirements

### Requirement: Long work and quick requests run on separate instance classes

The API SHALL be deployed as two functions serving the same application: `api`, for quick requests, and `apiWork`, for model calls, file extraction and rendering. Their instance bounds SHALL be deploy-time parameters. The web client SHALL send long work to the work function's URL when it is configured, and to the base URL otherwise.

#### Scenario: Both functions serve every route

- **WHEN** a quick route is requested on `apiWork`, or a long route on `api`
- **THEN** it is answered correctly

#### Scenario: The web routes long work when configured

- **WHEN** `VITE_API_WORK_URL` is set and the app starts an analysis
- **THEN** `POST /runs` goes to the work URL, and `GET /runs` goes to the base URL

#### Scenario: The web works without the second URL

- **WHEN** `VITE_API_WORK_URL` is unset
- **THEN** every request goes to `VITE_API_BASE_URL`

### Requirement: A saturated model provider is reported as busy

The model adapter SHALL set its retry count explicitly. It SHALL turn a rate-limited or overloaded provider response into `ModelBusyError`. The API SHALL answer `ModelBusyError` with `503 { error: "model_busy" }` and a `Retry-After` header. A failed analysis SHALL still be refunded and left retryable. A failed rewrite stream SHALL emit an `error` event whose data is `model_busy`.

#### Scenario: Analysis while the provider is overloaded

- **WHEN** the provider answers 529 during `POST /runs`
- **THEN** the response is 503 `model_busy` with `Retry-After` and the run id, and the allowance is refunded

#### Scenario: Rewrite while the provider is rate limited

- **WHEN** the provider answers 429 during the rewrite stream
- **THEN** the stream ends with an `error` event carrying `model_busy`, and the run can be retried

### Requirement: A load test can run without model spend

When `CVGS_LLM=fake`, the composition root SHALL use a deterministic model that answers every pipeline schema with valid output and realistic latency. A deployed runtime SHALL refuse to serve with `CVGS_LLM=fake` unless `CVGS_LOAD_TEST=1` is also set. The repository SHALL include a load-test driver that exercises the real flow against a staging deployment and reports latency percentiles and errors per endpoint.

#### Scenario: The fake model completes a run

- **WHEN** a run is analyzed and written with `CVGS_LLM=fake`
- **THEN** it completes with a valid tailored résumé and no provider call

#### Scenario: The fake model is refused in production

- **WHEN** a deployed runtime has `CVGS_LLM=fake` without `CVGS_LOAD_TEST=1`
- **THEN** every request is answered 503 and the misconfiguration is reported

### Requirement: Production is monitored

The repository SHALL include a script that creates uptime checks on both functions, alert policies for downtime, error rate and instance saturation, and optionally a billing budget, all delivered to an email channel.

#### Scenario: Monitoring is reproducible

- **WHEN** the script is run against a project with an email address
- **THEN** it creates or updates the uptime checks and alert policies, and prints what it created
