## ADDED Requirements

### Requirement: The extension signs in with a token minted for the signed-in caller

The API SHALL expose `POST /auth/extension-token`, which returns a Firebase custom token for the
verified caller's uid and for no other. It SHALL refuse guests (anonymous sign-ins), SHALL be rate
limited per account, and a failure to mint SHALL be reported like any other failure. The token
SHALL carry no claims beyond the uid.

#### Scenario: A signed-in candidate connects the extension

- **WHEN** a caller with a valid ID token calls the endpoint
- **THEN** the response carries a custom token for that caller's uid

#### Scenario: A guest cannot connect

- **WHEN** a guest (anonymous) caller calls the endpoint
- **THEN** it is refused and no token is minted

#### Scenario: Repeated requests are limited

- **WHEN** an account exceeds the hourly limit
- **THEN** further requests are refused until the window resets
