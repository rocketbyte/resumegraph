# library-density — Design

## Decisions

### 1. The layout is a per-device preference, not an address

The origin filter and the archived view describe which documents are shown, so they are in the
address and can be shared. Grid or list is how the owner likes to read, on this screen. It lives in
`localStorage`, wrapped so that a blocked storage falls back to the default. The default depends on
the library's size (more than eight means a list), because a grid of three is friendlier and a grid
of thirty is not.

### 2. Groups come from the creation date

The summary carries `created_at` and nothing more recent, so the groups use it. The buckets are
calendar-based in the reader's timezone: Today, This week (the last 7 days), This month (the last
30 days), and Earlier. Buckets keep the list's newest-first order.

### 3. One quick action, two layouts

The cover-letter link and the tailor-to-job button, with their rules (finished and tailored means a
letter, finished and blank means tailoring), move into one `DocumentQuickAction` that both the
card and the row render. Otherwise the two views would drift.

### 4. The row is one link, like the card

Each row stretches its title link across itself and raises the actions above it, which is the card's
existing pattern. The whole row is a single target, and the menu and the quick action stay separate
buttons.
