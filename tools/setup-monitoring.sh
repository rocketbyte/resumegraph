#!/usr/bin/env bash
#
# Production monitoring as code (`production-capacity`, #98): an email channel,
# uptime checks on both API functions, alert policies for downtime, error rate
# and saturation, scheduled-job failures and the payment sweep's heartbeat, and
# optionally a monthly budget.
#
# Idempotent: anything that already exists (matched by display name) is left as
# it is and reported. To change a threshold, delete the policy in the console
# and run this again.
#
# Usage:
#   tools/setup-monitoring.sh <project-id> <alert-email> <api-url> <work-url> \
#     [billing-account-id] [monthly-budget-usd]
#
#   api-url / work-url: the functions' direct URLs, e.g.
#     https://api-xxxxxxxx-uc.a.run.app  https://apiwork-xxxxxxxx-uc.a.run.app
#
# Thresholds, overridable by environment:
#   ERROR_RATIO=0.05        5xx share of requests, over 10 minutes
#   API_MAX_INSTANCES=20    match .env.deploy — saturation fires at 80%
#   WORK_MAX_INSTANCES=40
set -euo pipefail

PROJECT="${1:?usage: setup-monitoring.sh <project> <email> <api-url> <work-url> [billing-account] [budget-usd]}"
EMAIL="${2:?alert email required}"
API_URL="${3:?api url required}"
WORK_URL="${4:?work url required}"
BILLING_ACCOUNT="${5:-}"
BUDGET_USD="${6:-200}"

ERROR_RATIO="${ERROR_RATIO:-0.05}"
API_MAX_INSTANCES="${API_MAX_INSTANCES:-20}"
WORK_MAX_INSTANCES="${WORK_MAX_INSTANCES:-40}"
PREFIX="cvgs"

host_of() { echo "$1" | sed -E 's#^https?://##; s#/.*$##'; }

gcloud config set project "${PROJECT}" >/dev/null
gcloud services enable monitoring.googleapis.com --project "${PROJECT}" --quiet

TMP="$(mktemp -d)"
trap 'rm -rf "${TMP}"' EXIT

# ── Notification channel ─────────────────────────────────────────────────────
# Through the REST API: the gcloud command for channels is beta-only, and this
# script should need no extra components.
API="https://monitoring.googleapis.com/v3/projects/${PROJECT}/notificationChannels"
AUTH="Authorization: Bearer $(gcloud auth print-access-token)"
CHANNEL_NAME="${PREFIX}: ${EMAIL}"
CHANNEL="$(curl -fsS -H "${AUTH}" "${API}" | python3 -c '
import json, sys
name = sys.argv[1]
for c in json.load(sys.stdin).get("notificationChannels", []):
    if c.get("displayName") == name:
        print(c["name"]); break
' "${CHANNEL_NAME}")"
if [ -z "${CHANNEL}" ]; then
  CHANNEL="$(curl -fsS -X POST -H "${AUTH}" -H 'Content-Type: application/json' \
    -d "{\"type\":\"email\",\"displayName\":\"${CHANNEL_NAME}\",\"labels\":{\"email_address\":\"${EMAIL}\"}}" \
    "${API}" | python3 -c 'import json,sys; print(json.load(sys.stdin)["name"])')"
  echo "==> created channel ${CHANNEL}"
else
  echo "==> channel exists: ${CHANNEL}"
fi

# ── Uptime checks ────────────────────────────────────────────────────────────
uptime_check() {
  local name="$1" url="$2"
  local display="${PREFIX}: ${name} /health"
  if gcloud monitoring uptime list-configs --project "${PROJECT}" \
    --filter="displayName=\"${display}\"" --format='value(name)' | grep -q .; then
    echo "==> uptime check exists: ${display}"
    return
  fi
  gcloud monitoring uptime create "${display}" --project "${PROJECT}" \
    --resource-type=uptime-url \
    --resource-labels="host=$(host_of "${url}"),project_id=${PROJECT}" \
    --protocol=https --path=/health --period=5 \
    --regions=usa-iowa,usa-virginia,europe \
    --matcher-content='"status":"ok"' --matcher-type=contains-string \
    >/dev/null
  echo "==> created uptime check: ${display}"
}
uptime_check api "${API_URL}"
uptime_check apiWork "${WORK_URL}"

# ── Alert policies (PromQL) ──────────────────────────────────────────────────
policy() {
  local display="$1" query="$2" duration="$3" doc="$4"
  if gcloud monitoring policies list --project "${PROJECT}" \
    --filter="displayName=\"${display}\"" --format='value(name)' | grep -q .; then
    echo "==> policy exists: ${display}"
    return
  fi
  python3 - "${display}" "${query}" "${duration}" "${doc}" "${CHANNEL}" \
    >"${TMP}/policy.json" <<'PY'
import json, sys
display, query, duration, doc, channel = sys.argv[1:6]
print(json.dumps({
    "displayName": display,
    "combiner": "OR",
    "notificationChannels": [channel],
    "documentation": {
        "content": doc + " See docs/production-capacity.md.",
        "mimeType": "text/markdown",
    },
    "conditions": [{
        "displayName": display,
        "conditionPrometheusQueryLanguage": {
            "query": query,
            "duration": duration,
            "evaluationInterval": "60s",
        },
    }],
    "alertStrategy": {"autoClose": "1800s"},
}))
PY
  gcloud monitoring policies create --project "${PROJECT}" \
    --policy-from-file="${TMP}/policy.json" >/dev/null
  echo "==> created policy: ${display}"
}

RUN='monitored_resource="cloud_run_revision"'

policy "${PREFIX}: API down" \
  "avg by (check_id) (avg_over_time(monitoring_googleapis_com:uptime_check_check_passed{monitored_resource=\"uptime_url\"}[5m])) < 0.5" \
  "300s" "An uptime check on /health has failed from most regions for 5 minutes."

for svc in api apiwork; do
  policy "${PREFIX}: ${svc} 5xx above ${ERROR_RATIO}" \
    "sum(rate(run_googleapis_com:request_count{${RUN},service_name=\"${svc}\",response_code_class=\"5xx\"}[5m])) / sum(rate(run_googleapis_com:request_count{${RUN},service_name=\"${svc}\"}[5m])) > ${ERROR_RATIO}" \
    "600s" "More than ${ERROR_RATIO} of ${svc} requests are failing. Check Sentry for the error, and whether model_busy dominates (provider capacity)."
done

API_SAT=$(( API_MAX_INSTANCES * 8 / 10 ))
WORK_SAT=$(( WORK_MAX_INSTANCES * 8 / 10 ))
policy "${PREFIX}: api near its instance ceiling" \
  "max(run_googleapis_com:container_instance_count{${RUN},service_name=\"api\"}) >= ${API_SAT}" \
  "600s" "api has run at 80% of API_MAX_INSTANCES for 10 minutes. Raise it, or find the slow route."
policy "${PREFIX}: apiWork near its instance ceiling" \
  "max(run_googleapis_com:container_instance_count{${RUN},service_name=\"apiwork\"}) >= ${WORK_SAT}" \
  "600s" "apiWork has run at 80% of WORK_MAX_INSTANCES for 10 minutes. Raise it only if the model provider's limits allow."

# ── Scheduled jobs ───────────────────────────────────────────────────────────
# A job that never runs, or dies before it can report, sends nothing to Sentry:
# these alert on the platform's own logs instead.
log_metric() {
  local name="$1" description="$2" filter="$3"
  if gcloud logging metrics describe "${name}" --project "${PROJECT}" >/dev/null 2>&1; then
    echo "==> log metric exists: ${name}"
    return
  fi
  gcloud logging metrics create "${name}" --project "${PROJECT}" \
    --description="${description}" --log-filter="${filter}" >/dev/null
  echo "==> created log metric: ${name}"
}

SWEEPS='resource.labels.service_name=("paymentreconcilesweep" OR "accountdeletionsweep" OR "guestexpirysweep")'
log_metric "${PREFIX}_scheduled_job_failed" \
  "A Cloud Scheduler attempt that failed: the job did not run or its function errored." \
  'resource.type="cloud_scheduler_job" AND severity>=ERROR'
log_metric "${PREFIX}_sweep_error" \
  "An error logged by a scheduled sweep, including the payment sweep finding problems." \
  "resource.type=\"cloud_run_revision\" AND ${SWEEPS} AND severity>=ERROR"
log_metric "${PREFIX}_payment_sweep_ran" \
  "The payment reconcile sweep finished (its heartbeat line)." \
  'resource.type="cloud_run_revision" AND resource.labels.service_name="paymentreconcilesweep" AND textPayload:"payment reconcile sweep"'

policy "${PREFIX}: scheduled job failed" \
  "sum(increase(logging_googleapis_com:user_${PREFIX}_scheduled_job_failed[10m])) > 0" \
  "0s" "A scheduled job (payment reconcile, account deletion, guest expiry) failed to run. Check Cloud Scheduler and the function's logs."
policy "${PREFIX}: sweep reported a problem" \
  "sum(increase(logging_googleapis_com:user_${PREFIX}_sweep_error[10m])) > 0" \
  "0s" "A sweep logged an error: for the payment sweep, a subscription it could not reconcile or a webhook missing an event type. The detail is in Sentry and process_failures."
policy "${PREFIX}: payment sweep stopped" \
  "absent_over_time(logging_googleapis_com:user_${PREFIX}_payment_sweep_ran[13h])" \
  "0s" "The payment reconcile sweep (every 6 hours) has not finished in 13 hours: missed renewals and cancellations are not being recorded."

# ── Budget ───────────────────────────────────────────────────────────────────
if [ -n "${BILLING_ACCOUNT}" ]; then
  BUDGET_NAME="${PREFIX}: ${PROJECT} monthly"
  # Before listing: the list call itself needs the API.
  gcloud services enable billingbudgets.googleapis.com --project "${PROJECT}" --quiet
  if gcloud billing budgets list --billing-account="${BILLING_ACCOUNT}" \
    --filter="displayName=\"${BUDGET_NAME}\"" --format='value(name)' | grep -q .; then
    echo "==> budget exists: ${BUDGET_NAME}"
  else
    gcloud billing budgets create --billing-account="${BILLING_ACCOUNT}" \
      --display-name="${BUDGET_NAME}" \
      --budget-amount="${BUDGET_USD}USD" \
      --filter-projects="projects/${PROJECT}" \
      --threshold-rule=percent=0.5 \
      --threshold-rule=percent=0.9 \
      --threshold-rule=percent=1.0 \
      --notifications-rule-monitoring-notification-channels="${CHANNEL}" \
      >/dev/null
    echo "==> created budget: ${BUDGET_NAME} (${BUDGET_USD} USD)"
  fi
else
  echo "==> no billing account given; skipped the budget"
fi

echo "==> Done. Anthropic spend and rate-limit alerts are set in the Anthropic"
echo "    console (Settings → Limits); see docs/production-capacity.md."
