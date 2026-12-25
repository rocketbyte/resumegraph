## ADDED Requirements

### Requirement: Edits follow their entry when a finished resume is rewritten

When the text under a stored presentation is rewritten, every edit, format, ordering and hidden entry SHALL apply to the same role, school, skills group, link or certification it was made on, wherever the new version places it. It SHALL NOT apply to a different entry because that entry took its position.

Moving the edits SHALL make no model call.

#### Scenario: The roles come back in another order

- **WHEN** the candidate edited the bullets of their role at Acme and a rewrite lists Globex before Acme
- **THEN** their bullets are shown under Acme, and Globex shows its own

#### Scenario: A hidden role and a chosen order survive

- **WHEN** the candidate hid one role and reordered the others, and the resume is rewritten
- **THEN** the same role is hidden and the others are in the candidate's order

#### Scenario: A formatted bullet that now reads differently

- **WHEN** the candidate had made one bullet bold and the new version has another sentence in its place
- **THEN** that sentence is not bold

### Requirement: What the candidate wrote survives a rewrite

When a finished resume is rewritten, a field the candidate edited SHALL keep their value, and an entry they edited that the new version does not contain SHALL be kept, as it was shown, as their own addition. Entries and sections they added, and the template, style, spacing, photo and watermark, SHALL be unchanged. Everything they had not touched SHALL take the new version's text.

#### Scenario: An edited summary stands

- **WHEN** the candidate rewrote the summary and the resume is rewritten
- **THEN** the summary is still the candidate's

#### Scenario: An untouched role takes the new text

- **WHEN** the resume is rewritten and the candidate had not edited a role
- **THEN** that role shows the new version's bullets

#### Scenario: An edited entry the new version leaves out

- **WHEN** the candidate edited a skills group and the new version has no group of that name
- **THEN** the group is still on the resume as the candidate's own, without the skills the new version already lists

#### Scenario: An added role stays editable

- **WHEN** the candidate added a role and changed its title, and the new version has a different number of roles
- **THEN** the added role still shows the changed title

### Requirement: A new answer shows in a role the candidate edited

When a finished resume is rewritten from new answers, each bullet the writer wrote from an answer the previous version had not used SHALL be shown in the role it was written for, after the candidate's own bullets when they had edited that role's list. A bullet the list already states SHALL NOT be repeated.

#### Scenario: The answer reaches an edited role

- **WHEN** the candidate had edited their Acme bullets and then answers a follow-up about Terraform at Acme
- **THEN** Acme shows their edited bullets followed by the new Terraform bullet

#### Scenario: The candidate had already written it

- **WHEN** the edited list already states the sentence the writer produced
- **THEN** it is shown once
