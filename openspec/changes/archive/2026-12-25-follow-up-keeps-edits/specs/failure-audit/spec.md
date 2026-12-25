## ADDED Requirements

### Requirement: A failed follow-up is retried with the answers already typed

When the rewrite of a finished resume fails, the app SHALL say that the resume has not changed and offer "Try again", which sends the answers the candidate already typed. When the earlier attempt had in fact succeeded, it SHALL open the resume without rewriting it again.

#### Scenario: A failed follow-up is retried

- **WHEN** the rewrite of a finished resume fails and the candidate chooses "Try again"
- **THEN** the answers they typed are sent again and no question is asked twice

#### Scenario: Only the connection was lost

- **WHEN** the connection drops during a follow-up, the rewrite finishes on the server, and the candidate chooses "Try again"
- **THEN** the rewritten resume opens and no second rewrite is started
