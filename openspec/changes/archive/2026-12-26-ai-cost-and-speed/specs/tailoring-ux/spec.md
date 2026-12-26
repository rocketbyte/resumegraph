## MODIFIED Requirements

### Requirement: Writer output is streamed to the review step

The SPA SHALL consume the streamed writer output, showing each part of the resume as it is completed,
and SHALL render the final structured resume when the terminal result arrives. When the stream
restarts, the SPA SHALL clear the draft and show the new one. A draft SHALL NOT be editable,
downloadable or stored.

#### Scenario: Progress then final resume

- **WHEN** the answers are submitted and the stream runs
- **THEN** the UI shows generating progress and then renders the returned `TailoredResume`

#### Scenario: The resume appears while it is written

- **WHEN** the writer has finished the summary and the first role but not the rest
- **THEN** the candidate already sees the summary and that role

#### Scenario: A restarted draft

- **WHEN** the stream restarts
- **THEN** the first draft is cleared, and no text of it is mixed into the second
