# Living map

The `#map` page is the default entry page and replaces Gallery in the main navigation. It starts at world view with the original campaign SVG, floating glass navigation and shadcn controls. Desktop contributions use the existing Radix Popover; mobile uses the existing Dialog bottom sheet. Category chips compose Radix ToggleGroup primitives and use exactly the report categories already in `researchQuotes.js`.

## Data and publishing

Map stories are independent of `community_posters`. No existing poster is migrated, and signed research quotes never become incident pins. Contributors choose a location before writing, provide a city or area, and can optionally select categories and add a nickname or handle. No account is required and signatures are not verified.

Only a two decimal place coordinate is sent to the backend. The server validates and rounds it again. Text, approximate coordinates, place, selected categories, optional signature and publication time become public immediately. This is a collection of submitted accounts, not verified incidents or an estimate of a city's racism prevalence.

The `map-stories` Edge Function handles publication, reports and contributor removal. It reuses the existing submission limit function. Raw IP addresses are not stored in map tables; a salted hash is used for rate limits and report deduplication. Request bodies are bounded before parsing. UUIDs and content fingerprints make retries idempotent, and an atomic database function publishes a story and its private removal credential together.

Public clients have read access only to published story columns. They cannot insert, edit, remove, read hidden stories, or access reports, ownership records, consent records or removal hashes. Only the Edge Function has privileged credentials.

After publishing, the contributor can delete their own story from its story panel. The random ownership token is hashed on the server and retained in their browser when local storage is available. Existing private removal links still work; they skip measurement loading and the token is removed from the address bar when the map consumes it. Removal hides the entry and clears the published text, signature and categories; copies already made by others cannot be recalled.

## Review workflow

In the Supabase dashboard, authorized project maintainers can review `map_story_reports`, inspect the referenced `map_stories` row and set `status` to `hidden` if needed. Set `reviewed_at` on a reviewed story and `resolved_at` on a handled report. Hidden and removed entries disappear from public reads. Reporting does not automatically hide a story, to avoid letting abusive reports silence contributors.

There is no public moderation interface or volunteer account system in this release. Do not give volunteers service keys or owner credentials. Delegated reviewer access needs a separately scoped staff workflow. A recurring human review schedule must be arranged by the project owner; the app does not imply a staffed service.

## Map providers

MapLibre GL JS renders the map, with local Natural Earth geography for world land and borders and OpenFreeMap vector tiles for streets and place labels. The style uses cream land, charcoal water and red story pins. Map attribution is included in the About this map dialog. Search uses Photon after a 350 ms typing pause (at least two characters) or when the search form is submitted. Changing the query cancels earlier requests. Placing or finishing a pin drag also sends its rounded coordinates to Photon reverse geocoding to suggest a city, never an address. The city remains editable; manual edits cancel pending lookups, older lookups are aborted, and failures leave manual entry available. Device geolocation is requested only after the user presses its button and is used for local navigation; it does not submit a story or automatically select its pin.

Map results are bounded to 500 stories and refetched for the current viewport on pan/zoom. A message asks visitors to zoom in when more records exist. If the map cannot render, the Read stories control opens a list of available public stories. The page is loaded on demand; the memorial Home page does not load the map library. Publishing keeps the saved story open on the map, showing its handle, publication date, copy-link button and sharing controls. Ownership is retained locally and the owner can remove their story; the private removal link is no longer displayed. Voice input reuses StoryComposer and shows browser transcripts directly in the story field after the visitor starts it. The Share panel offers a Create a poster action that opens Poster Studio with the original public story and attribution. The Poster Studio menu item offers ready-made designs and custom text. Poster exports do not create map pins.

## Deployment

Apply `20261222090000_living_map.sql` and deploy `map-stories` with JWT verification disabled, because this intentionally supports contributions without accounts. Origin checks, server validation, rate limits and private database permissions remain enforced. `supabase/config.jsonc` records this function configuration. Existing poster data and the `share-story` function are unchanged.

Run `npm test` and `npm run build` before publishing the frontend. API, PostgreSQL permission, retry and UI tests use isolated data; they do not post test stories to the public map.

References: [MapLibre](https://maplibre.org/maplibre-gl-js/docs/), [OpenFreeMap](https://openfreemap.org/quick_start/), [Photon](https://photon.komoot.io/).
