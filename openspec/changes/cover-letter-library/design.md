# cover-letter-library — Design

## Decisions

### 1. The same library, not a copy of it

The Documents page's layout toggle, its remembered layout and its date-grouped rendering move into
`features/library` as a `LayoutToggle`, a `useLibraryLayout(key, count)` hook and a
`LibraryGroups` component that takes a card and a row renderer. Documents and cover letters both
use them, each with its own storage key, so a reader can list letters and grid documents.

The item menu's shared parts (trigger, dismissal, Archive or Restore, and the confirmed Delete)
live once in `ItemMenu`. The document and cover-letter menus add only their own entries. The list
rows, now shared, are named `library-row` rather than `doc-row`. The older `doc-card` and `doc-menu`
names stay, because they predate this change and are used throughout the app.

### 2. Archive keeps its first date; delete is final

`setArchived(owner, id, archived, at)` keeps an existing `archived_at` when archiving again, as
documents do. The Firestore version runs in a transaction, so concurrent archives keep one date. Delete removes the letter outright and is confirmed first. A letter belongs to its
résumé, and deleting the résumé already deletes its letters. This adds the letter-only deletion.

### 3. Opening stays inline

Choosing a letter opens it above the list, as it does today. The card and the row are a single
button target that opens the letter. The menu and the résumé link are raised above it.
