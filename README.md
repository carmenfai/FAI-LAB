# FAI LAB
The Human Experiment. Build the evidence.

Next.js, Tailwind CSS, React Three Fiber, GSAP ScrollTrigger, Framer Motion, Supabase (accounts and sync), jsPDF.

## Run it
    npm install
    npm run dev      # http://localhost:3000
    npm run build    # production build
    npm test         # checks the database privacy rules

Needs Node 20.9 or newer.

## How it is put together
Four parts, kept separate so each can change on its own.

| Part | Where |
| --- | --- |
| Experiments and departments | `content/experiments.ts`, `content/departments.ts`, plus anything published from `/studio` |
| The laboratory report | `content/report.ts`. The on-screen form, autosave and PDFs are all generated from it |
| Each person's data | `lib/store.ts` (this device), `lib/cloud.ts` (account sync), `supabase/migrations` (database) |
| The research chamber | `components/scene/chamber.ts` (glass, light, floor), `WorldScene.tsx` (specimen, hall, camera), `lib/world.ts` (poses and markers) |
| Visual design | `app/globals.css`, `components/` |

Pages: `/`, `/lab`, `/research`, `/research/[division]`, `/experiments`, `/experiments/[slug]`, `/reports/[id]`, `/subject-files`, `/community`, `/about`, `/studio`.

## Two modes
**Local (no setup).** Everything works, and reports stay in the visitor's own browser. The Subject File says so. Studio is open to anyone who finds it, but it only changes their own browser.

**Connected.** Visitors sign in by email link, get a subject number and see their file on any device. Reports are readable only by the person who wrote them, admins included. Studio opens only for admins and publishes to everyone at once.

## Put it online
1. Push this folder to a GitHub repository and import it at netlify.com. `netlify.toml` holds the build settings.
2. For accounts, create a project at supabase.com.
3. In its SQL editor, paste and run `supabase/migrations/0001_fai_lab.sql`.
4. In Authentication > URL Configuration, set Site URL to your address and add `https://YOUR-ADDRESS/subject-files` to the redirect URLs.
5. In Authentication, connect your own email sender (custom SMTP). The built-in one is for testing and is tightly limited.
6. In Netlify, add the environment variables listed in `.env.example`, then redeploy.
7. Sign in once on your site, then make yourself an admin in the SQL editor:

       insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';

8. Open `/studio` on your site. New experiments appear without a redeploy.

Before inviting members, publish a privacy policy: reports hold personal reflections.

## Link a film
In `/studio`, choose the experiment and paste the YouTube link. Or set `youtubeId` in `content/experiments.ts`.

## Assets
The spine, lettering, lab kit and all twelve X-ray plates were made for this site. The typeface is Archivo (SIL Open Font License, included in `app/fonts`).
`npm run preview:static` bundles the same components as a static folder.

## The Lab Rats sign-up
The form on `/community` uses Netlify Forms. In Netlify, open Forms and turn on form detection, then redeploy once. Sign-ups appear there and can be emailed to you.

## Before you accept sign-ups or sell anything

- `content/site.ts` holds `operator` (legal name), `address` (postal address or PO box), `law` (governing state) and `email`. The policies show each one as soon as it is filled in.
- `components/Legal.tsx` holds the privacy policy, cookie notice, terms, accessibility statement and contact form. Change it whenever the site starts collecting something new.
- Turn on form detection in Netlify (Project configuration, Forms), or the contact and Lab Rats forms will not deliver.
- Do not switch on accounts (Supabase), analytics or a shop until the policies cover them.
