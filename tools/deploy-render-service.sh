#!/usr/bin/env bash
#
# Deploy the PDF render service: stock Gotenberg on Cloud Run, private.
#
# Idempotent — safe to re-run. It resolves the image digest, pushes it to the
# project's Artifact Registry, deploys, and locks the service to the API's
# service account. It prints the two values `apps/api/.env.deploy` needs.
#
# Usage:  [RENDER_MAX_INSTANCES=20] tools/deploy-render-service.sh <project-id> [region]
set -euo pipefail

PROJECT="${1:?usage: deploy-render-service.sh <project-id> [region]}"
# The SAME region as the API function (see apps/api/src/main.ts). A renderer in
# another region adds a cross-region round trip to every cold export and egress
# charges to every one of them, to save nothing.
REGION="${2:-us-central1}"
# Concurrent renders (one per instance). Override for a smaller or larger fleet:
#   RENDER_MAX_INSTANCES=40 tools/deploy-render-service.sh <project-id>
RENDER_MAX_INSTANCES="${RENDER_MAX_INSTANCES:-20}"

SERVICE="cvgs-render"
REPO="render"
# Chromium only — no LibreOffice. Roughly half the image, and the product
# converts no office documents.
UPSTREAM="gotenberg/gotenberg:8-chromium-cloudrun"
IMAGE_PATH="${REGION}-docker.pkg.dev/${PROJECT}/${REPO}/gotenberg"

echo "==> Project ${PROJECT}, region ${REGION}"
gcloud config set project "${PROJECT}" >/dev/null

echo "==> Enabling services"
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  iamcredentials.googleapis.com --quiet

# ── Artifact Registry ────────────────────────────────────────────────────────
#
# Cloud Run can pull from Docker Hub directly, but it re-pulls on every
# scale-up. A Docker Hub rate limit during a burst would then fail live exports,
# so the image is held in the project instead.
if ! gcloud artifacts repositories describe "${REPO}" \
      --location="${REGION}" >/dev/null 2>&1; then
  echo "==> Creating Artifact Registry repo '${REPO}'"
  gcloud artifacts repositories create "${REPO}" \
    --repository-format=docker --location="${REGION}" \
    --description="Third-party images used by cv-graph-stack"
fi

echo "==> Copying ${UPSTREAM} into ${IMAGE_PATH}"
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
docker pull "${UPSTREAM}"
docker tag "${UPSTREAM}" "${IMAGE_PATH}:latest"
docker push "${IMAGE_PATH}:latest"

# Pinned by DIGEST, never by tag. A tag lets the engine move underneath cached
# artifacts, and the same resume would print differently one Tuesday.
DIGEST="$(gcloud artifacts docker images describe "${IMAGE_PATH}:latest" \
  --format='value(image_summary.digest)')"
echo "==> Pinned digest ${DIGEST}"

# ── The service account the renderer runs AS ─────────────────────────────────
#
# Its own, with no roles at all. The renderer needs no Google API: it receives a
# document and returns bytes. Running it as the default compute account would
# give a browser-executing service that account's project-wide permissions.
RENDER_SA="cvgs-render-sa@${PROJECT}.iam.gserviceaccount.com"
if ! gcloud iam service-accounts describe "${RENDER_SA}" >/dev/null 2>&1; then
  echo "==> Creating ${RENDER_SA} (deliberately role-less)"
  gcloud iam service-accounts create cvgs-render-sa \
    --display-name="cv-graph-stack render service (no roles by design)"
fi

echo "==> Deploying ${SERVICE}"
gcloud run deploy "${SERVICE}" \
  --image="${IMAGE_PATH}@${DIGEST}" \
  --region="${REGION}" \
  --service-account="${RENDER_SA}" \
  `# Reachable only with a Google-signed identity token from ONE service` \
  `# account. Not \`--ingress=internal\`: Cloud Functions v2 egresses to the` \
  `# internet unless it is given a VPC connector, so internal ingress would` \
  `# block the only caller there is. IAM is the control that actually holds —` \
  `# an unauthenticated request is refused at the edge with 403.` \
  --ingress=all \
  --no-allow-unauthenticated \
  `# One render saturates a core, so a second on the same instance makes both` \
  `# slower and pushes both toward the timeout. Scale out, not up.` \
  --concurrency=1 \
  --cpu=1 \
  `# 2Gi, not 1: Chromium's shared memory lands in a tmpfs that is charged` \
  `# against the instance. 1Gi is where "Target closed" crashes come from.` \
  --memory=2Gi \
  `# The cost ceiling and the blast radius, set explicitly. The default is 100.` \
  `# One instance is one concurrent render; see docs/production-capacity.md.` \
  --max-instances="${RENDER_MAX_INSTANCES}" \
  `# Nothing warm. Cloud Run bills CPU only while a request is in flight, so an` \
  `# idle renderer costs nothing; the cache and a warm instance absorb the rest.` \
  --min-instances=0 \
  --cpu-boost \
  `# Shorter than nothing else in the ladder is longer. See the adapter.` \
  --timeout=45s \
  --port=3000 \
  --quiet

# ── Who may invoke it ────────────────────────────────────────────────────────
#
# Exactly one principal: the API function's runtime identity. Not allUsers, not
# allAuthenticatedUsers — which would mean any Google account anywhere.
API_SA="${PROJECT}@appspot.gserviceaccount.com"
echo "==> Granting invoke to ${API_SA} and revoking everything else"
gcloud run services set-iam-policy "${SERVICE}" /dev/stdin \
  --region="${REGION}" --quiet <<POLICY
bindings:
- members:
  - serviceAccount:${API_SA}
  role: roles/run.invoker
POLICY

URL="$(gcloud run services describe "${SERVICE}" --region="${REGION}" \
  --format='value(status.url)')"

cat <<SUMMARY

────────────────────────────────────────────────────────────────────────
Deployed. Put these in apps/api/.env.deploy, then redeploy the function:

  CVGS_RENDER_URL=${URL}
  CVGS_RENDER_IMAGE_DIGEST=${DIGEST}

Verify it is NOT publicly reachable (this must fail):

  curl -sS -o /dev/null -w '%{http_code}\n' ${URL}/health     # expect 403

────────────────────────────────────────────────────────────────────────
SUMMARY
