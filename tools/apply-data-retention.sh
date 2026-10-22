#!/usr/bin/env bash
#
# Apply the retention the data inventory declares (`pii-retention-deletion`, #28)
# to the parts of the platform a code deploy does not reach.
#
#   1. The bucket lifecycle (`storage.lifecycle.json`): rendered PDFs are deleted
#      30 days after creation, anything under `resumes/` after 1 day.
#   2. Firestore point-in-time recovery: 7 days, so erased data leaves the
#      recovery window within a week — the figure the privacy policy states.
#
# The Firestore TTL policies are NOT applied here: they are the `ttl` field
# overrides in `firestore.indexes.json`, deployed with
#   firebase deploy --project prod --only firestore:indexes
#
# Idempotent — safe to re-run.
#
# Usage:  tools/apply-data-retention.sh <project-id> <bucket-name>
set -euo pipefail

PROJECT="${1:?usage: apply-data-retention.sh <project-id> <bucket-name>}"
BUCKET="${2:?usage: apply-data-retention.sh <project-id> <bucket-name>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "==> Bucket lifecycle on gs://${BUCKET}"
gcloud storage buckets update "gs://${BUCKET}" \
  --project "${PROJECT}" \
  --lifecycle-file "${ROOT}/storage.lifecycle.json"

echo "==> Firestore point-in-time recovery (7 days)"
gcloud firestore databases update \
  --project "${PROJECT}" \
  --database '(default)' \
  --enable-pitr

echo "==> Applied. Verify with:"
echo "    gcloud storage buckets describe gs://${BUCKET} --format='value(lifecycle_config)'"
echo "    gcloud firestore databases describe --project ${PROJECT} --database '(default)'"
