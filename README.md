# Adam's Tech Plumbing Limited

Plumbing agency platform: Next.js 15 (App Router) + TypeScript + Supabase. Built by SupremeAmer Tech.

## What it does

**Public:** Home (hero, 5 newest reviews, 3 newest projects), Projects, Testimonials (live, cannot be edited), About (experience, CAC number, team, contact, chat button), Privacy. Guests can send a quick order to WhatsApp without signing in; after about 5 minutes a pop-up offers Google sign-in. Tiny "Built by SupremeAmer Tech" button on every page.

**Customers (Google sign-in):** place an order (maintenance, new project, emergency) with a Google Maps location picker and photos; follow the job (progress, assigned plumber, live plumber location once assigned and until the job ends); accept or decline quotes; pay by bank transfer (reference and receipt photo) or online with Paystack; leave a review in a short chat after a finished job; support chat with an AI assistant that hands over to the admin; in-app notifications.

**Staff:** set availability, see assigned jobs, move a job on (on my way, started, done), add before and after photos, get directions, share live location while on a job.

**Admin:** overview and inbox counts, assign jobs by hand, change status, private note to the plumber, send quotes and invoices, confirm or reject bank transfers, reply to customers (the AI stays quiet while an admin is replying), give people the staff or admin role, post projects, add team members, edit company details and bank details, teach the AI assistant.

## Setup

1. `npm install`
2. Create a Supabase project. In SQL Editor run, in this order: `supabase/schema.sql`, then `supabase/002_operations.sql`, then `supabase/003_visitors.sql` (the admin Visitors page), then `supabase/004_home.sql` (photos, rates, project photos and review approval for the Home page).
3. Google sign-in: Supabase > Authentication > Providers > Google. In Google Cloud Console create a Web OAuth client, add the redirect URI Supabase shows, paste the client ID and secret into Supabase. Under Authentication > URL Configuration set the Site URL to your live address and add `https://YOUR-SITE/auth/callback` and `http://localhost:3000/auth/callback` as redirect URLs.
4. Realtime: `002_operations.sql` adds messages, notifications, jobs and staff_locations to the realtime publication. Check Database > Replication shows them.
5. Storage: the buckets (`job-photos`, `payment-proofs` private, `project-images` public) are created by the SQL files.
6. Google Maps: in Google Cloud enable **Maps JavaScript API** and **Geocoding API**, create an API key, restrict it to your website addresses, and put it in `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. Create a Map ID (Map Management) for `NEXT_PUBLIC_GOOGLE_MAP_ID`.
7. Paystack (optional): put the secret key in `PAYSTACK_SECRET_KEY`. In the Paystack dashboard set the webhook URL to `https://YOUR-SITE/api/paystack/webhook`. Without the key, customers only see bank transfer.
8. AI assistant (optional): set `AI_API_KEY` (Groq by default; any OpenAI-compatible endpoint works through `AI_API_URL` and `AI_MODEL`). Without it, customers get a message saying the admin will reply.
9. Copy `.env.example` to `.env.local` and fill it in. Keys without `NEXT_PUBLIC_` are server-only. Never commit `.env.local`. On Vercel add the same variables in Project Settings > Environment Variables.
10. `npm run dev`. Sign in once with Google, then make yourself admin in the SQL editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

11. In the admin area open **Settings** (company details, bank details), **Team**, **Projects** and **AI knowledge**. Use **People** to give your plumbers the Staff role after they have signed in once.

## Checks

- `npm run typecheck` and `npm test` (54 logic tests: job status rules, order validation, money, geo, chat rules, Paystack signature and amounts, reviews, safe redirects).
- The SQL (tables, row-level security, functions) was run on a real PostgreSQL 16 with 153 behaviour and security checks, and the TypeScript and SQL job-status rules were compared and match.

## Things to edit

- `src/lib/company.ts` defaults, `src/components/Logo.tsx` (placeholder mark; icons in `public/` were made from it), `src/app/privacy/page.tsx` (draft text; have it reviewed), `src/components/BottomNav.tsx` (the admin's bottom buttons are a placeholder until confirmed).

## Good to know

- Reviews cannot be edited or deleted by anyone: a database trigger blocks it.
- A plumber's location is visible to the customer only while the job is assigned, on the way or in progress, and only for that job (enforced by the database, not just the screen).
- Staff location sharing works only while the staff page stays open on the phone.
- Notifications are in-app only. SMS, email or WhatsApp alerts are not included.
- The "time to arrive" is straight-line distance, not road time.
- The AI assistant sends people to the order form instead of creating orders itself, so the location is always chosen by the customer on the map.
- No Content-Security-Policy header is set yet (Maps, Paystack and Supabase load their own scripts). Add one after testing in production. Other security headers are set in `next.config.mjs`.
- Money is stored in minor units (kobo, cents) and the paid amount is always checked against the invoice on the server.


## Home page content (managed in Admin)

- **Site photos**: upload real photos for the banner, About, services and more. Until you do, the site shows a clean illustration.
- **Rates**: the Our Rates section stays hidden until you add a rate. No prices are pre-filled.
- **Projects**: each project has a category, a date and many photos. The Home page shows the 3 newest; visitors click one to see all its photos.
- **Reviews**: a customer can review a finished job once. It appears on the site only after you approve it in Admin > Reviews. You can approve or hide, never edit.
- **Social links**: add them in Admin > Settings and they appear in the footer.

Run `004_home.sql` before using these pages. Until then, reviews and projects still show, and the admin pages explain what is missing.

## Visitor statistics

The admin area has a Visitors page (`/admin/visitors`) and a summary on the overview. Each page view is recorded by
`/api/visit` with a random browser id, the page, the referring website name, country and city (from the hosting
network's headers, so they appear on Vercel), device type and browser name. No IP address and no cookie are kept, a
browser that sends Do Not Track is not counted, admin visits are skipped, and rows older than 180 days are deleted.
It needs `SUPABASE_SERVICE_ROLE_KEY` and the `003_visitors.sql` migration.

## Fonts

The site uses Plus Jakarta Sans from the `@fontsource-variable/plus-jakarta-sans` package, so the build never has to
reach Google. Run `npm install` after updating.
