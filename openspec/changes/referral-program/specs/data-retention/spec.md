## MODIFIED Requirements

### Requirement: Financial records kept after deletion are minimal and time-bounded

Financial records kept after an account is deleted SHALL be only those a legal obligation
requires (subscriptions, purchases, payment events, and the referral commissions the account
earned), and SHALL hold no name, contact detail, payment instrument or content. They SHALL
be keyed only by the deleted account's uid, and SHALL carry a TTL that deletes them 10 years
after the account was deleted.

The account's referral code and the record of the code it claimed SHALL be erased with the account.

#### Scenario: The legal hold is stamped at deletion

- **WHEN** an account with a purchase is deleted
- **THEN** the purchase remains with an `expires_ttl` ten years after the deletion
- **AND** no record keyed to that uid holds an email, a name, or resume content

#### Scenario: A referrer's commissions are held, their code erased

- **WHEN** an account that earned referral commissions is deleted
- **THEN** its commissions remain with an `expires_ttl` ten years after the deletion, and its
  referral code is erased
