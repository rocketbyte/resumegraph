## ADDED Requirements

### Requirement: An owner shares a frozen copy of a resume as a link

The system SHALL let the owner of a run with a finished resume share it as a link, on every plan.
Sharing SHALL store a copy of the resume as currently designed (the written resume, its
presentation and its language) under a random link id of at least 128 bits, and SHALL NOT expose
the run id, the owner id, the document's name, the resume text, the job posting or the interview
answers through the link. A run SHALL have at most one link. Later edits to the run SHALL NOT change
the copy until the owner updates the link, which SHALL replace the copy while keeping the same link
id and view count. The owner SHALL be told when the copy is older than the resume.

#### Scenario: Sharing a finished resume

- **WHEN** the owner turns on sharing for a run with a finished resume
- **THEN** a link of the form `/r/{link_id}` is shown, and opening it shows that resume in its
  template

#### Scenario: A resume that is not finished cannot be shared

- **WHEN** the owner asks to share a run without a finished resume
- **THEN** the request is refused with `409` and no copy is stored

#### Scenario: Edits do not reach the link until it is updated

- **WHEN** the owner edits a shared resume
- **THEN** the link still shows the version that was shared, and the share panel says the resume
  changed since it was shared
- **WHEN** the owner then updates the link
- **THEN** the link shows the edited version at the same URL with the same view count

#### Scenario: Sharing on the free plan

- **WHEN** an account on the free plan shares a resume
- **THEN** the link is created, and the page carries a "Made with Resume Graph" link

### Requirement: Contact details are left out of the copy unless the owner shows them

The copy SHALL NOT contain the resume's email, phone or location unless the owner turned on
**Show contact details**, which SHALL be off by default. The fields SHALL be removed before the copy
is stored, from both the written resume and any presentation edit that sets them. Links SHALL be
kept. Changing the setting SHALL re-take the copy.

#### Scenario: Contact details hidden by default

- **WHEN** the owner shares a resume whose contact holds an email, a phone and a location
- **THEN** the stored copy and the public page contain none of the three

#### Scenario: A contact detail edited in the editor is hidden too

- **WHEN** the owner changed their phone number in the editor and shares the resume without contact
  details
- **THEN** neither the original nor the edited phone number is in the stored copy

#### Scenario: Showing contact details

- **WHEN** the owner turns on Show contact details
- **THEN** the link shows the email, phone and location as designed

### Requirement: The public page is never indexed

The public page SHALL be served with `X-Robots-Tag: noindex, nofollow` and SHALL carry a robots meta
tag with the same value. No shared link SHALL appear in a sitemap or be linked from a public page by
the product.

#### Scenario: A crawler fetches a shared link

- **WHEN** a search engine fetches `/r/{link_id}`
- **THEN** the response carries `X-Robots-Tag: noindex, nofollow` and the page's robots meta tag
  says the same

### Requirement: Stopping sharing revokes the link at once

Stopping sharing SHALL delete the copy. A link that was revoked, never existed, or belongs to a
deleted resume or account SHALL answer `404` from the API and show "This link is no longer
available" on the page. Public responses SHALL carry `Cache-Control: no-store`, so no cache serves
a revoked copy. Deleting the account SHALL erase every copy the account shared.

#### Scenario: Stopping sharing

- **WHEN** the owner stops sharing and a viewer opens the link
- **THEN** the page says the link is no longer available, and no copy remains in storage

#### Scenario: Deleting the account erases its links

- **WHEN** an account with shared resumes is deleted
- **THEN** no `shared_resumes` document with its owner id remains

### Requirement: Views are counted without recording viewers

The system SHALL keep, per link, a view count and the time of the last counted view, and SHALL
store nothing else about viewers: no address, cookie, fingerprint, referrer or identifier. A view
SHALL be counted at most once per link per browser per day, SHALL NOT be counted when the browser is
the owner's own, and SHALL be counted only by the page after it rendered. The owner SHALL see the
count and the last viewed time on the share panel and, as "Shared · N views", on the document card.

#### Scenario: A recruiter opens the link twice in a day

- **WHEN** a viewer opens a shared link and reloads it later the same day
- **THEN** the count goes up by one

#### Scenario: The owner opens their own link

- **WHEN** the owner opens their link from the share panel
- **THEN** the count does not change

#### Scenario: The count holds no viewer data

- **WHEN** a link has been viewed
- **THEN** its stored record holds the count and the last viewed time, and no data about who viewed
  it

### Requirement: Public endpoints are bounded per network address

The public read and the view count SHALL require no sign-in and no App Check token, and SHALL be
rate limited per network address, keyed by a keyed hash of the address that is never stored raw.
When the limiter cannot answer or no address key is configured, the public endpoints SHALL refuse
the request. A refused request SHALL answer `429` with `Retry-After`.

#### Scenario: One address reads too many links

- **WHEN** one address exceeds the hourly limit of public reads
- **THEN** further reads from it answer `429` with `Retry-After` until the window resets

#### Scenario: No address key configured

- **WHEN** the address key is not configured
- **THEN** the public endpoints refuse the request rather than serve it unlimited

### Requirement: The public page loads without the app

The public page SHALL be a separate entry of the web app that loads no authentication SDK, app
shell, router or editor, and SHALL render the resume with the same template the owner designed it
in.

#### Scenario: A viewer who has never signed in

- **WHEN** someone without an account opens a shared link
- **THEN** the resume renders without a sign-in prompt and without loading the authentication SDK
