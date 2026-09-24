# add-from-career-profile

## Why

A tailored resume carries only what the writer chose for one posting, and a resume built from a
blank page carries nothing. When the candidate wants a role, a course or a certification they
already keep on their career profile, the only ways in today are to retype it or to leave the
editor for the profile and come back. The record exists precisely so nobody retypes their history.

## What Changes

- **"Add from career profile"** joins an entry's editing actions (the rail and the compact
  toolbar) in every section a candidate can add to: experience, education, skills, certifications,
  links, achievements, courses, passions and languages.
- It opens a picker listing the profile's entries of **that section that are not already on the
  resume** — a role is the same role when its employer and start match — each with a checkbox, and
  an **Add** button that inserts the chosen ones below the entry, in one undo step.
- The action shows whenever the candidate has a career profile; when every profile entry of the
  section is already on the page, the picker says so. It is absent without a profile and on the
  career profile's own editor.
- **Bullets are chosen, not only roles.** Opened from a role, the picker has two groups: **More
  from this role** — the profile's bullets for that role (same employer and start) that this
  resume left out — and **Other roles**, each listing its bullets, all ticked, any of which can be
  left out. Each group has "Select all". One entry point, on the role.
- Added entries are ordinary candidate additions: editable, movable and removable like any other.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-editing`: an entry can be joined by entries copied from the career profile.

## Impact

- `libs/core`: `libraryCandidates` / `describeLibraryEntry` (pure), with tests.
- `libs/resume-templates`: authoring context carries an optional `library`; `addMany` on a
  collection; the picker; the rail and toolbar button.
- `apps/web`: the resume editor reads the career profile and passes its resume as the library.
- No API, schema or port change; no model call.
- **PII.** The profile is the owner's own data, already readable by them. A copied entry is stored
  in the run's presentation overlay — the same owner-scoped document, retention and deletion as
  every other edit to that resume.
