# Stop Asian Hate

An independent, non-commercial website that remembers lives lost, shares published accounts of anti-Asian racism, and helps people create posters to share their experiences or show solidarity.

Website and content: @Hyolynn. Visual identity: [@siyii_iiyis](https://www.instagram.com/siyii_iiyis/). This project is not affiliated with the organisations cited.

## Run locally

Requires Node.js 22.12 or newer. The included `.nvmrc` selects Node 22.22.0.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4173.

## Build

```sh
npm run build
```

The static production website is written to `dist/`. Serve that folder at the root of a static host.

To make a self-contained HTML file with embedded assets:

```sh
npm run export:standalone
```

This creates `standalone.html`.

## Website features

- Memorials with linked sources.
- Personal accounts from Asian Voices Europe's *When Asian Voices Echo* (2024), based on its 2021 survey.
- About, Get involved, and Research and sources pages.
- Poster editor with research quotes, personal stories, solidarity designs, optional signatures, and black or white backgrounds.
- Long personal stories split into multiple downloadable pages.
- PNG download, ZIP download for multiple pages, and file sharing where supported by the browser.
- Mobile sheet with separate editing, quote selection, and preview screens.

The website does not provide an incident-reporting database or a submission backend. Poster content is handled in the browser. Optional voice input uses the browser's speech service.

## Source layout

- `src/pages`: page content and the poster editor.
- `src/components`: navigation, memorials, quote presentation, and reusable controls.
- `src/lib`: research data, source metadata, poster SVG generation, and export helpers.
- `src/*.css`: page styling and responsive layouts.
- `public/assets`: locally hosted images, fonts, geography, and third-party licence notices.
- `scripts/export-standalone.mjs`: standalone HTML exporter.

## Credits and licences

Retain the licence notices supplied in `public/assets`. Third-party materials retain their respective rights; this repository does not grant a blanket licence over referenced research, photographs, visual identity, fonts, or other third-party assets. The conceptual illustrations are described in `ILLUSTRATIONS.md`.
