---
paths:
  - 'src/lib/map/**'
  - 'src/lib/entities/membership/region/settings/**'
  - 'src/**/*Map*.svelte'
  - 'src/routes/**/*map*/**'
---

# Maps

- Every OpenLayers map comes from `createBaseMap` (`$lib/map/base/base.svelte.ts`); `.osm-layer` styles
  live only in `app.css`. `StaticMap.svelte` is the exception.
- Never pass a region's `attributions` to an OL layer (admin-written HTML, so XSS); `$lib/map/layers/attribution`
  parses them, and `creditParts` (`@grnyte/shared/map/layers/credit`) reduces the result to text and safe links.
