# resume-sharing — Delta

## ADDED Requirements

### Requirement: The public page shows the owner's published scores

The public resume response SHALL include the owner's published assessment scores, read when the
link is opened, not frozen with the copy: for each topic the owner chose to publish, its name,
best percentage and the date it was earned, at most 12, highest first. It SHALL include no
owner id, record id, attempt count or unpublished topic. The public page SHALL show them as a
"Verified skills" panel, labelled as taken on Resume Graph, beside the resume on wide screens and
above it on narrow ones, and SHALL show no panel when there are none.

#### Scenario: A link with published scores

- **WHEN** a visitor opens the link of an owner who published Kubernetes at 75% and TypeScript at
  90%
- **THEN** the page shows a Verified skills panel listing TypeScript 90% then Kubernetes 75%,
  each with its date

#### Scenario: Unpublishing

- **WHEN** the owner turns off Kubernetes and a visitor reloads the link
- **THEN** Kubernetes is no longer shown, without the owner publishing the resume again

#### Scenario: No published scores

- **WHEN** the owner has published no score
- **THEN** the page shows no Verified skills panel, and the response's list is empty
