/**
 * The platform calls a release needs, over REST with gcloud's access token.
 * `x-goog-user-project` on every request lets the same code run as the CI
 * service account and as a person's own credentials.
 */
import { execFileSync } from 'node:child_process';

let token;
function accessToken() {
  token ??= execFileSync('gcloud', ['auth', 'print-access-token'], {
    encoding: 'utf8',
  }).trim();
  return token;
}

async function request(project, method, url, { body, raw, allow404 } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${accessToken()}`,
      'x-goog-user-project': project,
      ...(body !== undefined && { 'content-type': 'application/json' }),
    },
    body:
      body === undefined
        ? undefined
        : typeof body === 'string'
          ? body
          : JSON.stringify(body),
  });
  if (allow404 && res.status === 404) return null;
  if (!res.ok) {
    throw new Error(
      `${method} ${url.split('?')[0]} → ${res.status} ${await res.text()}`,
    );
  }
  if (raw) return res.text();
  const text = await res.text();
  return text ? JSON.parse(text) : {};
}

const HOSTING = 'https://firebasehosting.googleapis.com/v1beta1';
const RUN = 'https://run.googleapis.com/v2';
const RULES = 'https://firebaserules.googleapis.com/v1';
const STORAGE = 'https://storage.googleapis.com';

export function gcp(project, region) {
  const service = (name) =>
    `${RUN}/projects/${project}/locations/${region}/services/${name}`;
  const object = (bucket, name) =>
    `${STORAGE}/storage/v1/b/${bucket}/o/${encodeURIComponent(name)}`;

  return {
    async liveHosting(site) {
      const channel = await request(
        project,
        'GET',
        `${HOSTING}/sites/${site}/channels/live`,
      );
      return { site, version: channel.release.version.name };
    },
    async hostingVersionReady(version) {
      const v = await request(project, 'GET', `${HOSTING}/${version}`, {
        allow404: true,
      });
      return v?.status === 'FINALIZED';
    },
    releaseHosting(site, version, message) {
      return request(
        project,
        'POST',
        `${HOSTING}/sites/${site}/channels/live/releases?versionName=${encodeURIComponent(version)}`,
        { body: { message } },
      );
    },

    runService(name) {
      return request(project, 'GET', service(name));
    },
    async revisionExists(name, revision) {
      return (
        (await request(
          project,
          'GET',
          `${service(name)}/revisions/${revision}`,
          {
            allow404: true,
          },
        )) !== null
      );
    },
    /** gcloud is the documented way to move a Functions v2 service's traffic. */
    routeTraffic(name, revision) {
      execFileSync(
        'gcloud',
        [
          'run',
          'services',
          'update-traffic',
          name,
          `--project=${project}`,
          `--region=${region}`,
          revision === 'LATEST'
            ? '--to-latest'
            : `--to-revisions=${revision}=100`,
          '--quiet',
        ],
        { stdio: 'inherit' },
      );
    },

    /** `name` is the Firebase rules release, e.g. `cloud.firestore`. */
    async liveRules(name) {
      const r = await request(
        project,
        'GET',
        `${RULES}/projects/${project}/releases/${name}`,
      );
      return { name, ruleset: r.rulesetName };
    },
    async rulesetExists(ruleset) {
      return (
        (await request(project, 'GET', `${RULES}/${ruleset}`, {
          allow404: true,
        })) !== null
      );
    },
    releaseRules(name, ruleset) {
      const full = `projects/${project}/releases/${name}`;
      return request(project, 'PATCH', `${RULES}/${full}`, {
        body: { release: { name: full, rulesetName: ruleset } },
      });
    },

    async readJson(bucket, name) {
      const text = await request(
        project,
        'GET',
        `${object(bucket, name)}?alt=media`,
        {
          raw: true,
          allow404: true,
        },
      );
      return text === null ? null : JSON.parse(text);
    },
    writeJson(bucket, name, value) {
      return request(
        project,
        'POST',
        `${STORAGE}/upload/storage/v1/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(name)}`,
        { body: `${JSON.stringify(value, null, 2)}\n` },
      );
    },
    async listNames(bucket, prefix) {
      const names = [];
      let pageToken;
      do {
        const page = await request(
          project,
          'GET',
          `${STORAGE}/storage/v1/b/${bucket}/o?prefix=${encodeURIComponent(prefix)}&fields=items(name),nextPageToken${pageToken ? `&pageToken=${pageToken}` : ''}`,
        );
        names.push(...(page.items ?? []).map((i) => i.name));
        pageToken = page.nextPageToken;
      } while (pageToken);
      return names;
    },
    async remove(bucket, name) {
      await request(project, 'DELETE', object(bucket, name), {
        allow404: true,
      });
    },
  };
}
