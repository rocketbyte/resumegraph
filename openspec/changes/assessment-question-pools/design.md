# Design

## Context

`skills-assessments-core` serves one cached assessment per topic. Synapset's `POST /v1/pools/next`
returns a slice of a pool as an ordinary assessment, so `paper` and `grade` work unchanged.

## Decisions

### The cursor is read from the provider's paper at grading

Each stored slice carries its `nextCursor`. Grading already fetches the paper, so the route takes
the cursor from there. The alternative, sending it through the browser, would let a client skip or
rewind.

### Grading moves the cursor, not preparing

A paper that is opened and abandoned costs no questions, and a reload gets the same paper because
the cursor and the attempt number have not changed. The seed is the attempt number: identical for
every account at that attempt, which also lets them share a stored slice.

### Start asks, the page does not

The intro reads `GET /assessments`, which touches only our own stores. `prepare` runs on Start and
Retake alone. The take is saved to session storage when the paper arrives, so a reload resumes from
there without asking the service again, and `/take` with no saved attempt returns to the intro.

### One cursor per language

A language is a separate pool, so a position in one means nothing in another. The cursor is stored
per language, keyed by the language the provider's paper reports, not by the request.

### Revisit count is computed, not drawn

Two to four, from a hash of the topic and attempt. A random draw per request would change the paper
on reload.

### A fixed brief per kind of skill

Context and question types are part of a pool's identity. Sending anything derived from a person's
profile text would split pools per account and leak it. Three fixed briefs mean at most three pools
per topic, and the group's name never leaves the app. A misread group only changes the mix of
questions.

### 100 is a request, not a setting of Synapset's

`poolSize` can only lower Synapset's cap, so it is safe in our code, and operators there can still
lower it live.

## Risks

- **Group names are free text.** Classification is a keyword match, so some land on `general`. That
  brief still tests the skill properly.
- **A retake can wait.** Reaching the end of what exists writes the next batch, and the page's
  existing wait covers it. A batch serves several takes.
