# @resumegraph/ui-tokens

The product's visual decisions as CSS custom properties — color, type, space, radius, elevation,
motion — with a light default and a dark override.

It lives outside `apps/web` so every surface the product presents (the app, the marketing site)
renders **one brand from one source**. Nx boundaries forbid app-to-app imports, so a shared brand
has to be a library; copying the values into a second app is how a rebrand ends up half-applied.

CSS only, no JavaScript, depends on nothing.

```css
@import '@resumegraph/ui-tokens/tokens.css';
```
