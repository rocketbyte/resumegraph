## 1. Domain

- [ ] 1.1 `libs/core`: make `application_id` optional on rounds and in the interview schedule item, add the `suggestion` schedule item, and handle its absence in every reader the type checker reports, in `apps/api` and `apps/web`
- [ ] 1.2 `libs/core`: add the schemas and the `GoogleCalendar`, `CalendarConnectionStore` and `CalendarSuggestionStore` ports
- [ ] 1.3 `libs/core`: write `reconcile` and the field merge as pure functions, with one table-driven test for the rules: new, declined, all-day, dismissed, moved, deleted, echo, completed, one side changed, both changed, organized by someone else
- [ ] 1.4 `libs/core`: declare the three stores in `DATA_INVENTORY` and add `calendar.pull` and `calendar.push` to `FailureProcessSchema`

## 2. API: connecting

- [ ] 2.1 `apps/api`: write the Google adapter over `fetch`: token exchange, refresh and revoke, and list, insert, patch, delete, watch and stop, with the answers mapped as in the design's table
- [ ] 2.2 `apps/api`: write the connection store with the encrypted credentials, the lease and the dismissal markers
- [ ] 2.3 `apps/api`: add the authorize, connect, status and disconnect routes, closed to guests and rate limited, and bind the new secrets and settings in `main.ts` and `.env.example`

## 3. API: syncing

- [ ] 3.1 `apps/api`: write the suggestion store with its TTL and index, and `pull` with the first, incremental and full reads
- [ ] 3.2 `apps/api`: write the job in the same transaction as the round for create, edit, cancel, delete and the deletion of an application, and send it once after the response is decided
- [ ] 3.3 `apps/api`: write the push worker with the derived event id, `If-Match`, merge on `412` and `sendUpdates=none`, and send upcoming rounds on connecting
- [ ] 3.4 `apps/api`: add the Google notification webhook and its App Check exemption, and `calendarSyncSweep` for due jobs, due pulls and channel renewal
- [ ] 3.5 `apps/api`: add accept and dismiss, attaching an application through `PATCH /interviews/:id`, `Sync now`, and suggestions and unattached rounds in `GET /schedule`
- [ ] 3.6 `apps/api`: erase the stores on account deletion, disconnecting at Google first, and add them to the export
- [ ] 3.7 `apps/api`: test through the routes with one in-memory Google: a state from another account is refused; no response holds a credential; a dismissed event stays away after a full read; a failed push is retried into one event; a forged notification starts nothing

## 4. Web

- [ ] 4.1 `apps/web`: add the return page that clears the code from the address before telemetry starts, and the connect, sync, reconnect and failure states on the Calendar
- [ ] 4.2 `apps/web`: draw suggestions in the month, week, day and agenda views with Add and Dismiss
- [ ] 4.3 `apps/web`: open the side panel on an added event, with an optional application and Google's fields read-only when someone else organizes it, and use the event's own title where there is no application
- [ ] 4.4 `apps/web`: show the number of suggestions on the Calendar menu item, on desktop and phone
- [ ] 4.5 `apps/web`: add the Google Calendar row to Settings, with its state and Disconnect, and replace "Add to Google" with "Open in Google Calendar" for a synced round
- [ ] 4.6 `apps/web`: one test of the Calendar: add a suggestion, close the panel, and dismiss another; all text in English and Spanish

## 5. Privacy and documents

- [ ] 5.1 `apps/marketing`: add the Google Calendar section to the privacy policy in English and Spanish, with the Limited Use statement
- [ ] 5.2 `apps/api`: document the setup, secrets, TTL policy, retry rows and rotation of the key in `apps/api/README.md` and `docs/data-protection.md`

## 6. Verify

- [ ] 6.1 Run lint, typecheck, test and build for the affected projects and `pnpm exec tsc -b apps/web/tsconfig.spec.json`; check every view with the in-memory Google in a real browser, on desktop and phone sizes
- [ ] 6.2 **Owner:** with a test Google account, connect, add, dismiss, move and delete in both places, remove the access at Google and reconnect, disconnect, and confirm that Sign in with Google still works and that no guest received an email
- [ ] 6.3 **Owner:** create the production OAuth client and secrets before the merge, then submit the app for Google's verification
