# Living map

The `#map` page replaces Gallery in the main navigation. It starts at world view with the original campaign SVG, floating glass navigation and shadcn controls. Desktop contributions use the existing Radix Popover; mobile uses the existing Dialog bottom sheet. Category chips compose Radix ToggleGroup primitives and use exactly the report categories already in `researchQuotes.js`.

## Data and publishing

Map stories are independent of `community_posters`. No existing poster is migrated, and signed research quotes never become incident pins. Contributors choose a location before writing, provide a city or area, and can optionally select categories and add a nickname or handle. No account is required and signatures are not verified.

Only a two decimal place coordinate is sent to the backend. The server validates and rounds it again. Text, approximate coordinates, place, selected categories, optional signature and publication time become public immediately. This is a collection of submitted accounts, not verified incidents or an estimate of a city's racism prevalence.

The `map-stories` Edge Function handles publication, reports and contributor removal. It reuses the existing submission limit function. Raw IP addresses are not stored in map tables; a salted hash is used for rate limits and report deduplication. Request bodies are bounded before parsing. UUIDs and content fingerprints make retries idempotent, and an atomic database function publishes a story and its private removal credential together.

Public clients have read access only to published story columns. They cannot insert, edit, remove, read hidden stories, or access reports, ownership records, consent records or removal hashes. Only the Edge Function has privileged credentials.

After publishing, the contributor can copy a private removal link. Its random token is hashed on the server and retained in their browser when local storage is available. Private removal links skip measurement loading, and the token is removed from the address bar when the map consumes it. Removal hides the entry and clears the published text, signature and categories; copies already made by others cannot be recalled.

## Review workflow

In the Supabase dashboard, authorized project maintainers can review `map_story_reports`, inspect the referenced `map_stories` row and set `status` to `hidden` if needed. Set `reviewed_at` on a reviewed story and `resolved_at` on a handled report. Hidden and removed entries disappear from public reads. Reporting does not automatically hide a story, to avoid letting abusive reports silence contributors.

There is no public moderation interface or volunteer account system in this release. Do not give volunteers service keys or owner credentials. Delegated reviewer access needs a separately scoped staff workflow. A recurring human review schedule must be arranged by the project owner; the app does not imply a staffed service.

## Map providers

MapLibre GL JS renders the map, with local Natural Earth geography for world land and borders and OpenFreeMap vector tiles for streets and place labels. The style uses cream land, charcoal water and red story pins. Attribution remains visible. Search uses Photon only when the search form is submitted, not on every keystroke. Device geolocation is requested only after the user presses its button and is used for local navigation; it does not submit a story or automatically select its pin.

Map results are bounded to 500 stories and refetched for the current viewport on pan/zoom. A message asks visitors to zoom in when more records exist. The list control gives a text alternative to interacting with pins. The page is loaded on demand and the map library is not needed on the homepage.

## Deployment

Apply `20261222090000_living_map.sql` and deploy `map-stories` with JWT verification disabled, because this intentionally supports contributions without accounts. Origin checks, server validation, rate limits and private database permissions remain enforced. `supabase/config.jsonc` records this function configuration. Existing poster data and the `share-story` function are unchanged.

Run `npm test` and `npm run build` before publishing the frontend. API, PostgreSQL permission, retry and UI tests use isolated data; they do not post test stories to the public map.

References: [MapLibre](https://maplibre.org/maplibre-gl-js/docs/), [OpenFreeMap](https://openfreemap.org/quick_start/), [Photon](https://photon.komoot.io/).
