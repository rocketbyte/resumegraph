# template-preview-images — Design

- **Render**: `renderStatic(id, sample, { picture: true })` inside an 816 × 1056 px sheet (8.5in ×
  11in at 96 dpi) with the package's own fonts and stylesheets, so the picture is the template.
- **Scale**: Chrome renders the page at `deviceScaleFactor = 480 / 816`. Text is drawn at the
  reduced size the way a printed page looks from a distance; nothing is enlarged or redrawn.
- **Fill**: each sample holds more than a page. The generator measures where the last line of text
  falls and trims (a course, a volunteering entry, an award, an old role's extra bullets, …) until
  it ends above the bottom margin, so each picture is one full page.
- **Format**: WebP at quality 88 (`cwebp`), 15–35 KB each. Imported as URLs with
  `import.meta.glob`, so they are hashed and cached like other assets.
