# Releasing Pro's 300 resumes

What is left of `pro-300-unlimited` (#183) after the build. The change is archived; this list is not done.

## Before the release

- [ ] GitHub billing works, so checks and deploys can run.
- [ ] The cheaper AI version (#180 to #182) is live, and at least 10 real tailored resumes average **under 2 cents** in
      the `[usage]` logs. At the old cost, 300 resumes cost about $33, more than Pro earns. **Do not release otherwise.**
- [ ] The real cost of a new skills assessment is read from Synapset's recorded cost (`llm.generation` events) and
      replaces the 1 cent estimate in `docs/unit-economics.md` §2. Above 2 cents, lower the daily assessment limit first.
- [ ] The new clause in the terms, on accounts used by scripts or shared between people, has been read by the owner.

## The release

- [ ] Deploy the API and web app together, then marketing.
- [ ] In production, in both languages, look at the pricing section, plans page, checkout, sidebar and account screen.
- [ ] Buy credits, and confirm that a resume and its cover letter use one.

## Two weeks later

- [ ] Record in `docs/unit-economics.md`: the average cost, how often the fallback model ran, how much the unlimited
      features are used, and how many accounts a daily limit refused. If real customers reach a limit, raise it or
      publish it.
