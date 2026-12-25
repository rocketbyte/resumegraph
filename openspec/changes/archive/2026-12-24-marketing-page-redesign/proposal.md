# marketing-page-redesign

## Why

`public-marketing-site` (#23) built the front door in a hurry, and it shows. The
page is correct — every price on it is generated from the catalog, every claim
is one the product can honour, it renders without script — and it does not sell.

Four things are wrong with it.

- **It argues before it convinces.** The page opens with a mechanism ("Grounded
  rewriting · no invented experience") and a comparison slider. A visitor who
  does not yet know they have a problem is handed the solution's implementation
  detail as the first thing they read. The section that names the pain —
  "Why good resumes get filtered out" — sits _below_ the pitch, so the page
  answers a question it never asked.

- **The middle is three paragraphs in three boxes.** Problem, how-it-works and
  honesty are each rendered as prose in a hairline card. The product's three
  distinctive moments — the posting broken into screenable requirements, the
  interview that acquires truth instead of guessing it, the audit that reports
  what it could not ground — are _described_ where they could be _shown_. The
  honesty section already proves the point works: it draws a little audit panel
  and it is the most persuasive thing on the page. Nothing else does that.

- **It looks like a document, not a product.** Hairline borders, 14px radii, a
  cool grey ground, one accent. It is the same visual grammar as an internal
  admin screen. The app it sells was reskinned twice (#19, #48) toward soft,
  rounded, lifted surfaces; the page that sells it never moved.

- **It pays for a typeface it never sets.** `index.html` requests Source Serif 4
  in four optical-size axes. `site.css` references `--font-serif` nowhere. Every
  visitor downloads a document face to render a page with no document on it.

The reference is [menudoapp.com](https://menudoapp.com) — a consumer finance app
whose landing page does the job this one does not: Poppins throughout, a white
ground, near-black primary actions, very large radii (its cards run to 2.8rem),
a soft tinted secondary surface, and — the part that matters — a middle section
where each capability is a **mock of the product doing it**, captioned in one
sentence. Its narrative order is problem → capability grid → three demonstrated
features → objections → close, which is the order this page needs.

## What Changes

- **Poppins replaces Plus Jakarta Sans on the marketing surface only**, and
  Source Serif 4 is dropped from the page's font request. `apps/web` keeps Plus
  Jakarta Sans: `libs/ui-tokens` is untouched, and the override is scoped to
  `apps/marketing/src/site.css`. The two surfaces are deliberately allowed to
  differ here — a commercial page and an application are different rooms.

- **The page is re-ordered into a sales narrative.** The pain is named first,
  then three demonstrated steps answer it, then the price, the objections, and
  the close.

- **The before/after comparison slider is removed.** A drag-to-reveal over two
  lists of prose clips every visible line mid-word; the fault is the concept, not
  the tuning. Removing it also removes the page's only `<script>`, so the page
  now renders completely with no JavaScript at all.

- **Three "shown, not told" feature blocks**, each a text column beside a mock of
  the real product surface — the posting split into requirements with
  must-have/nice-to-have tags, one recruiter interview question with the
  candidate's own words going in, and the match report stating what is now
  evidenced and what is still worth strengthening. Static markup, no script, no
  screenshots to go stale.

- **One spine instead of three bands.** A capability grid, a "how it works" rail
  and the feature blocks said the same thing three times in ten cards. The three
  demonstrated moments **are** the three steps now, each carrying the time it
  costs, and the other two bands are gone.

- **The visual system is quiet**: white ground, a cool azure brand at one hue,
  large radii, hairlines rather than shadows, and a footer that becomes three
  columns instead of one centred line. No pill eyebrows, no centred stacks — the
  devices that make a page read as generated rather than designed.

- **The copy is repositioned onto the service the product performs**: an AI
  recruiter that reads the posting as a hiring team does, interviews the
  candidate about the work behind their bullets, and writes to the conventions
  recruiters and parsers screen on. Tailoring is the headline; building and
  editing are named as included and cheap, not led with.

  The page stops selling on the pipeline's non-fabrication guarantee. That
  guarantee is unchanged and still enforced — it is simply not a headline: told
  to a candidate it argues about the category instead of the role, and puts the
  product on the defensive in its own first sentence.

- **The same copy constraint still binds it**: every sentence must describe
  something the product actually does. No invented customers, no invented
  numbers, no testimonials, no logo wall.

## Non-goals

- **No change to pricing, plans, or the catalog.** `renderPricing`, the term
  tabs, the credits card and the structured data keep their current behaviour and
  their current tests. This change restyles the plan card; it does not restate a
  price.

- **No change to `libs/ui-tokens`.** The app's palette and typeface are not
  touched. A token this page needs and the library lacks is defined locally, in
  the marketing stylesheet, and stays there.

- **No framework, no build step, and now no client script at all.** The page
  stays static HTML rendered at build time.

- **No dark theme for the marketing page.** It declares `color-scheme: light`
  today and continues to. `dark-mode-tokens` (#55) owns the app's themes.

- **No testimonials, customer logos, counts, or ratings.** The product has no
  customers to quote and a page whose promise is "it will not invent your
  experience" cannot invent its own.

## Impact

- **Affected specs:** `marketing-site` (MODIFIED — the commercial page gains a
  stated narrative order and a stated visual identity; every existing
  requirement about the catalog, static rendering and session-free operation is
  unchanged and unamended).

- **Affected code:** `apps/marketing` only — `index.html`, `src/site.css`,
  `src/content.ts`, `src/render.ts`, `src/render.spec.ts`. No adapter is
  implemented or moved by this change; no port is touched.

- **Cost:** **Zero LLM spend.** Nothing on this page calls a model, and nothing
  in this change adds a call. The page's build-time render is unchanged in kind.

- **PII:** **None, and none becomes possible.** The commercial surface holds no
  session, collects no input, and gains no form — the added sections are static
  markup and the mock panels are invented illustrative text, not a real
  candidate's resume. The existing requirement that this surface carry no
  authentication and no personal data is restated in the delta rather than
  relaxed. No retention path changes because nothing is stored.
