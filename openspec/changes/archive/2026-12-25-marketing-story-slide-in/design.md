## Context

`renderStory` in `apps/marketing/src/render.ts` outputs an `ol.story__stack` of four `li.story__card`, each holding `.story__copy` and `.story__shot`. From 62rem wide, `:nth-child(even)` cards put the screen on the left and the text on the right. Below that, every card is a single column.

`site.css` holds two layers of rules for these cards. The first made them sticky, with the scroll-driven animations `card-land` and `shot-rise`. A later block sets the cards to `position: static` and both animations to `none`. The page allows one inline script, whose hash is in the content security policy, and `render.spec.ts` checks that. `body` has `overflow-x: clip`.

## Goals / Non-Goals

**Goals**

- A soft entrance from alternating sides, in both languages, with no script.
- Content that is never lost: every step is readable without the effect.

**Non-Goals**

- Playing the effect in browsers without scroll-driven animation.
- Bringing back sticky cards.

## Decisions

### 1. CSS scroll-driven animation, not a script

The effect uses `animation-timeline` inside `@supports (animation-timeline: view())`, the pattern this stylesheet already uses. The hidden starting state exists only inside that block, so a browser without support shows finished steps.

_Alternative:_ an `IntersectionObserver` that adds a class and plays the effect once. It reaches more browsers and runs on its own clock, but it adds code to the page's one script, changes the policy's hash, and can leave steps hidden if the script fails. It remains the fallback if the owner finds the scroll-linked movement not soft enough.

### 2. The card sets the timeline; its contents move

Each `.story__card` declares a named `view-timeline`. `.story__copy` and `.story__shot` use it, so both move together. The card stays still, so its background never shows a gap at the screen's edge.

### 3. Direction by position

A custom property on the card, negative by default and positive for `:nth-child(even)`, feeds one shared `@keyframes`. A fifth step would continue the pattern without new rules.

### 4. Short distance, eased, finished early

The starting values are `4rem` of travel from 62rem wide and `1.5rem` below it, from `opacity: 0`, with `var(--ease-out)`. The range starts as the card enters and ends well before it is centred, so nobody reads moving text and a link to `#tailoring` lands on a settled step. The implementer tunes these by eye within the spec.

### 5. Remove the rules this replaces

`shot-rise`, `card-land`, the sticky block and the overrides that cancel them are deleted, checking that the computed layout stays the same. Leaving them would make a later `animation: none` silently win over this effect.

**Tuned during the build.** The range is `entry 10% entry 70%` and the easing is the standard `ease-out`. With `var(--ease-out)` a step was about 90% settled by the time its desktop heading came into view, so the movement could hardly be seen. The end stays at 70% so that a link to a step still lands on a settled one in a short window (740x360, 1280x600). On a phone the screen sits below the text in a tall card, so it has usually arrived before it is on screen.

## Risks / Trade-offs

- [The movement follows the scroll, so it also reverses when scrolling back up] → The range ends early, so this shows only at the bottom edge of the screen.
- [Content starting to the right could widen the page on a phone] → `.story__stack` clips horizontally, and a browser test compares the page's width with the window's.
- [Some visitors see no effect] → Accepted: they get today's page.
- [Removing old rules could change the layout] → Compare full-page screenshots with reduced motion on, before and after.
