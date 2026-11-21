## ADDED Requirements

### Requirement: A member has one shared referral code that expires

A member SHALL be able to make a referral code whatever their plan, the free plan included. A code SHALL be 8 symbols from an alphabet without
ambiguous letters, SHALL be accepted regardless of case, spaces and dashes, and SHALL be usable by any
number of people until it expires 60 days after it was made. A member SHALL hold at most one
unexpired code: asking for a code while one is live SHALL return that code. Once it has expired, a
new, different code SHALL be made; an expired code SHALL never become valid again.

#### Scenario: A member on the free plan makes a code

- **WHEN** a member with no subscription asks for a code
- **THEN** a code is made, exactly as for a subscriber

#### Scenario: Making a code

- **WHEN** a member with no live code asks for one
- **THEN** a new code is made that expires 60 days later, and is shown with its link

#### Scenario: Asking again returns the same code

- **WHEN** a member with a live code asks for a code
- **THEN** the same code is returned and no second code is made

#### Scenario: An expired code is replaced, not renewed

- **WHEN** a member whose code has expired asks for a code
- **THEN** a different code is made, and the old one stays expired

### Requirement: An invite link shows who invited and the discount before sign-up

A code SHALL be shared as the link `/invite/CODE`, an address of its own (`/r/` is a shared resume).
Opening it SHALL show, signed in or not, the referrer's first name and last initial (never an email
or an account id), whether the code still works, and the discount on the first payment for each
item that can be charged at a discount. Signed out, it SHALL lead to sign-up or sign-in and bring
the account back to the link. An account that continued from the invite to sign up or sign in, and
can claim, SHALL have the code applied on arrival and SHALL be taken to the plans. A signed-in
account that only opens the link SHALL NOT have the code applied until it chooses to apply it, and
applying it SHALL take it to the plans. The public read SHALL be rate limited per address and SHALL
answer an unknown code with not-found.

#### Scenario: A signed-out visitor opens an invite

- **WHEN** someone who is not signed in opens a live invite link
- **THEN** they see who invited them and the discount per plan, and can continue to sign-up

#### Scenario: A new member arrives on the plans with the discount

- **WHEN** a visitor continues from a live invite, creates an account and returns
- **THEN** the code is applied without another action and the plans page opens with the discount
  on the first payment

#### Scenario: An expired invite says so

- **WHEN** an invite link's code has expired
- **THEN** the page says it has expired and offers no discount

#### Scenario: Opening the link while signed in applies nothing

- **WHEN** a signed-in account with no subscription running opens an invite link
- **THEN** nothing is claimed until the account chooses to apply the code, and applying it opens
  the plans

### Requirement: The plans page shows the discounted first payment

While a referred account has a discount, the plans page SHALL show, for each plan term and for
credits that the discount covers, the first payment at the discounted price next to the catalog
price, and SHALL state the catalog price of every renewal after it. The figure SHALL be computed by
the same rule checkout and the server use. A term the discount does not cover SHALL be shown at its
normal price with no mention of a discount.

#### Scenario: A covered term shows its first payment discounted

- **WHEN** an account within 30 days of its claim views the annual term of a plan whose referral
  plan is configured
- **THEN** the card shows the billed amount less 30% for the first 12 months and the catalog amount
  for every 12 months after

#### Scenario: An uncovered term is sold at its normal price

- **WHEN** a referred account views a term with no referral plan configured
- **THEN** the card shows the catalog price and no discount

### Requirement: Checkout shows the applied code and accepts one

Checkout SHALL show the referral code an account has applied, and the order summary SHALL show the
discount on the selected option, naming the period it covers (the first month, the first 3 months
or the first year of a plan's term). An account that may still use a code SHALL be offered a field
to enter one, filled with the code of the invite it last opened; applying it SHALL claim the code
under the same rules as anywhere else, and the summary SHALL show the discount before anything is
charged. Nothing SHALL be applied without the account pressing Apply.

#### Scenario: A code from the link is filled in at checkout

- **WHEN** an account that opened an invite but did not apply it reaches checkout
- **THEN** the referral code field holds that invite's code, and pressing Apply shows the discount
  in the summary

#### Scenario: An applied code is shown

- **WHEN** an account with an applied code opens checkout for a monthly plan
- **THEN** the page shows the code as applied and a "Referral discount, first month" row

### Requirement: The program is described by its benefit, not its mechanics

The words people read about the program SHALL state what it gives them: the discount a friend gets
on the first payment, and the share a member earns of what the people they invite pay, each as "up
to" the highest figure. They SHALL NOT describe the discount windows, the reduced discount after the
first 30 days, the commission hold, the payout threshold or the commission rate per term. Where a
screen needs a figure, it SHALL show the exact amount the account will be charged.

#### Scenario: The invite card sells without fine print

- **WHEN** someone opens a live invite
- **THEN** it names who invited them and the discount per item, with no day windows or reduced
  rates

### Requirement: A code is claimed once per account

A signed-in account SHALL be able to claim a code from its invite link or by typing it on the
referral page. A claim SHALL be refused when the code is unknown, when it has expired, when it
belongs to the claiming account, when the account has already claimed a code, or when the account has
a subscription running: active, past due, or cancelled with paid time left (a plan granted by hand
counts too). An account whose subscription has ended, or that only bought credits, MAY claim. An accepted claim SHALL record the referrer permanently and SHALL increase the code's
use count. Claims SHALL be rate limited per account.

#### Scenario: A new member claims a code

- **WHEN** an account with no subscription running claims a live code that is not its own
- **THEN** the claim is recorded, the code's use count increases by one, and the account is told
  its discount

#### Scenario: An expired code is refused

- **WHEN** an account claims a code more than 60 days after it was made
- **THEN** the claim is refused as expired and nothing is recorded

#### Scenario: Your own code is refused

- **WHEN** a member claims their own code
- **THEN** the claim is refused

#### Scenario: The referrer cannot change

- **WHEN** an account that already claimed a code claims another
- **THEN** the claim is refused and the first referrer is kept

#### Scenario: An account with a running subscription cannot be referred

- **WHEN** an account with an active subscription, or a cancelled one with paid time left, claims a
  code
- **THEN** the claim is refused

#### Scenario: An ended subscription does not block a code

- **WHEN** an account whose subscription has ended claims a live code
- **THEN** the claim is recorded

### Requirement: A referred account gets a discount on its first payment

An account that claimed a code SHALL get a discount on its first payment after the claim. The
discount SHALL depend on what is bought: 20% on a monthly plan, 25% on a quarterly plan, 30% on an
annual plan and 15% on credits. It SHALL be the full discount for a payment made within 30 days of
the claim, half of it from day 31 to day 60, and none after day 60. The discounted amount SHALL be
computed by the server from the catalog; a request SHALL only ever carry the tier, never a figure.
The discount SHALL be offered only where it can be charged at that tier, and checkout SHALL show it
exactly where it applies.

#### Scenario: Credits are discounted

- **WHEN** a referred account within 30 days of its claim buys credits
- **THEN** the order total is the catalog total less 15%

#### Scenario: A plan's first payment is discounted

- **WHEN** a referred account within 30 days of its claim subscribes to an annual plan whose
  referral plan is configured
- **THEN** its first payment is the term's billed amount less 30%, and later payments are at the
  catalog price

#### Scenario: The discount halves after 30 days

- **WHEN** a referred account starts its first checkout between day 31 and day 60 after claiming
- **THEN** the discount is half the full one, such as 10% on a monthly plan

#### Scenario: The discount ends with the first payment

- **WHEN** a referred account that has paid once starts another checkout
- **THEN** it is charged the catalog price

#### Scenario: No discount after the window

- **WHEN** a referred account starts its first checkout more than 60 days after claiming
- **THEN** it is charged the catalog price

### Requirement: The referrer earns a commission on what the referred account pays

Each payment by a referred account SHALL earn the referrer a commission of 30% for a monthly plan
payment, 20% for a quarterly or annual plan payment, and 25% for credits, computed on the amount
actually paid. A payment SHALL earn only when the account's first payment came within 60 days of the
claim, and only when it is made within 12 months of that first payment. The commission SHALL be
recorded in the same atomic operation that records the purchase, so a payment yields exactly one
commission however many times it is reported.

#### Scenario: A payment earns its rate

- **WHEN** a referred account's monthly plan payment is applied
- **THEN** the referrer has one pending commission of 30% of the amount paid

#### Scenario: A redelivered payment earns once

- **WHEN** the same payment is confirmed on return and also notified by the provider
- **THEN** exactly one commission exists for it

#### Scenario: Payments after 12 months earn nothing

- **WHEN** a referred account pays more than 12 months after its first payment
- **THEN** no commission is recorded

#### Scenario: A late first payment earns nothing

- **WHEN** a referred account's first payment comes more than 60 days after it claimed the code
- **THEN** that payment and every later one earn no commission

### Requirement: A refund reverses the commission it earned

When a payment that earned a commission is refunded or reversed, the commission SHALL be marked
reversed in the same atomic operation that marks the purchase refunded. A reversed commission SHALL
count for nothing; one reversed after it was paid out SHALL count against the payable balance.

#### Scenario: A refunded payment earns nothing

- **WHEN** a referred account's payment is refunded
- **THEN** its commission is reversed and the referrer's earnings no longer include it

### Requirement: Commissions are pending, then payable, then paid

A commission SHALL be pending for 30 days after it was earned, payable afterwards, and paid once a
payout has been recorded against it. The status SHALL be derived from the commission's dates when it
is read, so no scheduled process is required for a commission to become payable.

#### Scenario: A commission becomes payable after the hold

- **WHEN** a commission was earned more than 30 days ago and has not been reversed or paid
- **THEN** it counts as payable

### Requirement: The referrer sees who uses the code and the estimated earnings

The referral page SHALL show the member's code, its link and when it expires, and SHALL show:

- how many people have used the code, split into paying, free and ended;
- the estimated earnings: commission earned so far (net of reversals) plus the commission expected
  on renewals still due within each paying person's 12 months, labelled as an estimate, with what
  has been earned so far beneath it;
- one row per person with their first name and last initial, the date they joined, their status,
  and what they have earned.

A referred person SHALL never be shown by email. A person without a name, or whose account was
deleted, SHALL be shown without one.

#### Scenario: The overview counts people and money

- **WHEN** two people claimed a member's code and one of them pays for a monthly plan
- **THEN** the page shows two people (one paying, one free) and estimated earnings made of the
  earned commission plus the expected commission on that plan's remaining renewals

#### Scenario: A cancelled subscription expects nothing more

- **WHEN** a referred person's subscription is cancelled
- **THEN** that person shows as ended and adds nothing to the expected earnings
