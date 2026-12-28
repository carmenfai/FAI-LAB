# FAI LAB
Build the evidence.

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
| Visual design | `app/globals.css`, `components/`, `components/scene/` (3D) |

Pages: `/`, `/archive`, `/experiments/[slug]`, `/reports/[id]`, `/subject-file`, `/studio`.

## Two modes
**Local (no setup).** Everything works, and reports stay in the visitor's own browser. The Subject File says so. Studio is open to anyone who finds it, but it only changes their own browser.

**Connected.** Visitors sign in by email link, get a subject number and see their file on any device. Reports are readable only by the person who wrote them, admins included. Studio opens only for admins and publishes to everyone at once.

## Put it online
1. Push this folder to a GitHub repository and import it at vercel.com. No settings are needed for local mode.
2. For accounts, create a project at supabase.com.
3. In its SQL editor, paste and run `supabase/migrations/0001_fai_lab.sql`.
4. In Authentication > URL Configuration, set Site URL to your address and add `https://YOUR-ADDRESS/subject-file` to the redirect URLs.
5. In Authentication, connect your own email sender (custom SMTP). The built-in one is for testing and is tightly limited.
6. In Vercel, add the variables listed in `.env.example`, then redeploy.
7. Sign in once on your site, then make yourself an admin in the SQL editor:

       insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';

8. Open `/studio` on your site. New experiments appear without a redeploy.

Before inviting members, publish a privacy policy: reports hold personal reflections.

## Link a film
In `/studio`, choose the experiment and paste the YouTube link. Or set `youtubeId` in `content/experiments.ts`.

## Assets
The spine, lettering, lab kit and all twelve X-ray plates were made for this site. The typeface is Archivo (SIL Open Font License, included in `app/fonts`).
`npm run preview:static` bundles the same components as a static folder.
