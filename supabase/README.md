# Community gallery backend

Project: `gkubcvvsiumzykjiwxho` (EU West). The database migration and `share-story` function were deployed on 17 December 2026.

The browser has only a public publishable key. It can read the public columns of `community_posters` and public PNG URLs. Uploads go through the Edge Function; there are no public database write or Storage upload policies. The service-role key comes from the function environment and must never be added to the frontend or repository.

## Publishing rules

- A personal story can be submitted with or without a signature. Research quotes require a signature and must exactly match `src/lib/researchQuotes.js`.
- Unchanged solidarity posters remain downloads only.
- Clicking “Share with the community” is the explicit publishing action. Opening or dismissing the dialog submits nothing. Publishing includes the exact downloaded pages and their optional personal details.
- Stories are grouped by normalized text, location, tags, template and background. Quotes are grouped by research reference, template and background. Signatures do not create extra cards.
- The first poster remains on display. A normalized signature contributes once to a group’s count. Anonymous repeat stories use a protected connection hash. Counts are not verified people.
- Submission UUIDs and fingerprints make retries idempotent. Database advisory locks serialize group updates.
- Limits: 12,000 text characters, 24 PNG pages, 2 MiB per image, 12 MiB per request, 5 attempts per connection per hour and 500 overall per day. Raw connection addresses are not saved in these tables.

`community_submissions` and `community_submission_limits` are private. Consent version is `public-gallery-v2`. No poster is submitted during a download or native social share without the separate public-sharing consent.

## Performance

The editor is loaded on demand, so gallery visitors do not download its poster templates. Gallery pages are cached in memory for 30 seconds and concurrent reads share one request. A confirmed submission clears this cache. The first four gallery images load eagerly; later cards load as they approach the viewport. Original PNG files remain unchanged.

Sharing runs in `eu-west-1`, alongside this project's database and Storage. The function allows the SDK's `x-region` header. Uploads run in batches of up to three pages while preserving page order. On failure, the batch settles before cleanup so no successful sibling upload is missed. Deploy the function before publishing the regional frontend invocation.

The standalone HTML export uses a separate single-bundle build in `work/standalone-dist`; the hosted build keeps its editor chunk separate.

## Maintenance

Use Node 22.12 or later. `npm test` runs isolated API, database-permission and UI tests; `npm run build` produces the website. Tests do not publish fake gallery entries.

After a Supabase CLI login, future database/function changes can be applied from this directory’s parent with:

```sh
npx supabase link --project-ref gkubcvvsiumzykjiwxho
npx supabase db push --remote --dry-run
npx supabase db push --remote --yes
npx supabase functions deploy share-story --remote=gkubcvvsiumzykjiwxho --no-verify-jwt --use-api --yes
```

Keep the server quote snapshot `supabase/functions/_shared/researchQuotes.js` identical to `src/lib/researchQuotes.js`; a test enforces this. The function validates references but does not verify the truth of personal experiences or identities, and publication is immediate after consent.

To remove an entry as project owner, first save its `image_paths`, delete its row from `community_posters` in the Supabase dashboard (private submissions cascade), then delete those saved paths from the `community-posters` Storage bucket. Copies already downloaded by others cannot be recalled. Do not grant browser delete access.

Failed uploads clean up their own files. An ambiguous network failure during the database commit deliberately keeps the images so a successful publication is not broken; retry the same submission UUID. Periodically compare Storage files with `community_posters.image_paths` to remove unreferenced attempts after a safe grace period.

Official references: [Storage access control](https://supabase.com/docs/guides/storage/security/access-control), [Edge Function deployment](https://supabase.com/docs/guides/functions/deploy), [function configuration](https://supabase.com/docs/guides/functions/function-configuration).
