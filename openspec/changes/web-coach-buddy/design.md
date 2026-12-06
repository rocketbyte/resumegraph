# web-coach-buddy — Design

## Which buddy

- **Avo is shown.** The owner compared Avo, the mole and Ari and chose the avocado. It is the
  buddy the spec already describes, so the app and the spec agree again.
- **Ari stays drawn.** A person was considered because the buddy coaches, and a peer can read as
  more trustworthy than a pet in an anxious task. The drawing is kept as an alternate, like the
  mole, so a later change can show it by changing one line in `Buddy`.

## Where it belongs

The rule is "the buddy is on screen when it is doing the work with you". That covers the
tailoring wizard and the interview coach, where the candidate waits for or talks to the coach.
Everywhere else it was decoration:

- **Empty states** take the section's icon (the same Tabler icon as its sidebar row; a search
  icon for "no results", an archive icon for an empty archive), drawn by shadcn's `EmptyMedia`
  icon variant. The words already say what to do.
- **Errors** carry no cartoon; one beside a failed run reads as flippant.
- **Short waits** outside the coach (translating, loading the coach) use the spinner.
- **One per screen.** The analysis screen showed two at once; the sheet's placeholder goes.

## Shape

Every body is drawn on the shared 140×140 canvas with its shoulders under the shared poses' start
points, so the shared arm poses and props (`Laptop`, `Desk`, `Notepad`, `Page`, `DocumentBox`)
line up unchanged. Ari's skin, hair and clothing are `--ari-*` custom properties on the SVG.
Motion uses the shared keyframes: transform and opacity only, and nothing moves under reduced
motion.
