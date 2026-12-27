# AriyaArth website

Static site built with [Astro](https://astro.build). Products, photos and click counts come from Supabase once it is connected.

    npm install
    npm run dev          # work on it
    npm test             # search, enquiry list and database access rules
    npm run build        # test version: sample products, hidden from Google
    npm run build:live   # live version: real products only

## Where things are

- `src/data/site.ts`: phone numbers, address, hours, brands, categories, delivery towns, terms. Parts with a `null` value are left out of the site.
- `src/data/sample-products.json`: samples for the test version only. They never appear in the live version.
- `src/pages`: one file per page. `catalogue.pdf.ts` builds the PDF from the same products.
- `supabase/schema.sql`: tables and who may do what.
- `public/brand`: logo files.

## Connect the admin login (once)

1. Create a project at supabase.com. Run `supabase/schema.sql` in its SQL editor.
2. Authentication > Sign In / Providers: turn off new sign-ups. Authentication > Users: add the owner with a strong password.
3. SQL editor: `insert into public.admins select id from auth.users where email = 'OWNER EMAIL';`
4. In Render, set `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY`. Both are meant to be public; the access rules protect the data. Never put the `service_role` key in this project or in Render.
5. Render > Settings > Deploy Hook: copy the address into Supabase > Edge Functions > Secrets as `RENDER_DEPLOY_HOOK`. Deploy `supabase/functions/rebuild`. This powers "Update website" in the admin page.

Admin page: `/admin/`. Supabase's free plan pauses a project after a week without activity. The website stays up, but the admin page and new builds wait until it is resumed.

## Going live

Only after the owner approves:

    npm run release        # builds the live version and commits it to a local `main`
    git push origin main   # ariyaarth.in changes about a minute later

`main` holds only the built files, because Render serves that branch as it is, with no build step. The source is on the `redesign` branch. To go back, revert the last commit on `main` and push. The old site is on the `urgent-fixes` branch.

"Update website" in the admin page needs Render to build the site itself. When the admin login is connected, change Render to build the `redesign` branch with `npm ci && npm run build:live`, publish directory `dist`, Node 22 or later.
