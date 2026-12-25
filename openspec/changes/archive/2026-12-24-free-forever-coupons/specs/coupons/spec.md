## ADDED Requirements

### Requirement: Coupons are made only by the operator

Coupons SHALL be made only by an operator command run with the project's admin credentials. Each run
SHALL print the new codes (one by default, `--count` for more) and the target it wrote to. No API
route SHALL create a coupon, and no client SHALL read or write the coupon store. A code SHALL be
12 symbols from the referral code alphabet, accepted regardless of case, spaces and dashes, and
SHALL be stored only as a hash.

#### Scenario: The operator makes ten codes

- **WHEN** the operator runs the command with `--count 10`
- **THEN** ten different codes are printed, and each one can be redeemed

#### Scenario: The store holds no usable code

- **WHEN** the coupon store is read
- **THEN** it holds hashes, dates and the redeeming account id, and no code

### Requirement: A coupon gives one account Pro for free, forever

Redeeming a coupon SHALL, in one atomic write, mark it spent by the account and give the account a
complimentary Pro plan with no end, which no provider bills. A spent coupon SHALL be refused to
every other account. The same account submitting its own coupon again SHALL succeed and change
nothing. Redemption SHALL be refused for an unknown code and for an account that holds a live
subscription, paid or complimentary. Attempts SHALL be rate limited per account.

#### Scenario: A free account redeems a coupon

- **WHEN** an account on the free plan redeems an unused coupon
- **THEN** the account is on Pro, shown as complimentary with no charge, and the coupon is spent

#### Scenario: A spent coupon is refused

- **WHEN** a second account redeems a coupon another account has redeemed
- **THEN** it is refused as already used, and the second account's plan is unchanged

#### Scenario: A paying subscriber is refused

- **WHEN** an account with an active paid subscription redeems a coupon
- **THEN** it is refused, the coupon stays unused, and the paid subscription is unchanged

#### Scenario: An unknown code is refused

- **WHEN** an account redeems a code no coupon matches
- **THEN** it is refused as unknown

### Requirement: Checkout accepts either code and charges nothing after a coupon

The checkout's code field SHALL accept a referral code or a coupon, and SHALL be offered when the
account can claim a referral code or holds no live subscription. After a coupon is redeemed, a
plan checkout SHALL show the whole price taken off and nothing due today, SHALL offer no payment
controls and ask for no card, and SHALL offer a way to start using the plan.

#### Scenario: Redeeming a coupon on checkout

- **WHEN** a free account enters a coupon in the code field on the Pro checkout
- **THEN** the summary shows $0.00 charged today, the payment controls are gone, and "Start
  using Pro" is offered

#### Scenario: A referral code still works in the same field

- **WHEN** an account that can claim one enters a referral code in the field
- **THEN** the referral discount is applied as before

### Requirement: Redeemed coupons are erased with the account

The coupon store SHALL be declared in the data inventory. A coupon redeemed by an account SHALL
be erased when that account is deleted, and the code SHALL stay unusable afterwards.

#### Scenario: Deleting an account that redeemed a coupon

- **WHEN** an account that redeemed a coupon is deleted
- **THEN** that coupon's record is erased, and the code is refused as unknown
