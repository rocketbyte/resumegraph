# marketing-site

## ADDED Requirements

### Requirement: The privacy policy states the retention schedule and every user's rights

The privacy policy, in every locale the site publishes, SHALL state:

- how long each kind of data is kept, including what is kept after account deletion, why,
  and for how long;
- the legal basis for each use;
- that every user, wherever they live, can access, export, correct and delete their data in
  the product, and can restrict or object by writing to the privacy contact, with the
  response time;
- where data is processed, and the safeguard for international transfers;
- the minimum age;
- the right to complain to a data-protection authority.

It SHALL name every processor in the core `PROCESSORS` list. It SHALL describe the in-product
deletion and export controls as they exist.

#### Scenario: The processors are named

- **WHEN** the English and Spanish privacy pages are built
- **THEN** each names every processor in `PROCESSORS`

#### Scenario: Retention periods are stated

- **WHEN** the privacy page is read
- **THEN** it states the 30-day export expiry, the 10-year financial-record hold after
  deletion, and that uploaded files are not kept

### Requirement: The terms state what deleting an account does

The terms of service SHALL state that deleting an account is immediate and final. They SHALL
state that unused credits and the rest of a paid period are forfeited, except where local
law requires otherwise, and that a live subscription is cancelled. They SHALL also state the
minimum age.

#### Scenario: Deletion effects are in the terms

- **WHEN** the English and Spanish terms pages are built
- **THEN** each states that deletion cancels a subscription and forfeits unused credits
