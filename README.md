# jadhav.dev

Karan Jadhav's personal notebook and workshop. A dark site with dated writing, a few personal updates, and a generative drawing in the margin. Built with Next.js, React, and MDX through Contentlayer.

## Run locally

```sh
pnpm install
pnpm dev
```

For the production build:

```sh
pnpm lint
pnpm build
pnpm start
```

## Keep it current

- `src/app/page.tsx` contains the homepage introduction and personal update.
- `src/app/now/page.tsx` is the dated Now page. Update `site.nowUpdated` in `src/lib/site.ts` when its content changes.
- `src/app/about/page.tsx` contains the longer introduction and career background.
- `src/lib/site.ts` contains contact details and workshop project links.
- `content/posts/` contains the MDX articles. Posts marked `published: false` or `noindex: true` are excluded from the public archive and sitemap. Unpublished posts are not accessible; noindex posts can still be opened directly.

Existing article URLs are preserved. The writing archive supports topic filters and text search. Article titles and descriptions have shared element transitions; motion is disabled when the reader requests reduced motion. This installed Next.js version supports `Link` transition types without an experimental configuration flag.

## Interactive pieces

The homepage drawing uses deterministic SVG paths from `src/lib/drawings.ts`. Visitors can choose a style, generate a new variation, and download the current drawing as a standalone SVG. The artwork is an abstract coastal study, not a geographic map.

The Workshop's PgBouncer explorer uses the exact published medians from the 256-client experiment, with a fixed pool budget of 128 connections. It displays recorded results, not a live benchmark. Update its data alongside the source article if those results change.

## Type and assets

Instrument Serif and DM Sans are served locally. Their Open Font Licenses are in `public/fonts/`. WOFF2 files are used in the browser; the regular TTF files are used for generated social images. Illustrations and the favicon are original SVG drawings. The dark palette applies regardless of system theme, including social images and downloaded drawings.
