# Gridiron IQ

**Player personnel and roster intelligence for a college football staff.** Gridiron IQ turns the roster into a live picture of next season's needs. It ranks prospects against those needs on one consistent rubric and keeps recruiting and NFL-scout logistics in one place. The whole staff works from the same live data.

Built with Next.js, Supabase (Postgres, auth and realtime) and Vercel.

## What it does

| Screen | Purpose |
|---|---|
| **Roster** | The live roster by position group, with depth, eligibility left, status and early-entry/transfer risk. Every edit recalculates everything else for every user. |
| **Needs** | A need score for each position group: starters lost (60%) plus projected depth versus target (40%), counting incoming commits and weighted for positional value. Each group lists the uncommitted prospects that best address it, with the reasons in plain English. Downloads as a PDF needs memo. |
| **Prospect board** | High school, transfer and JUCO prospects graded 1–10 in six categories, combined with position-specific weights into a 0–100 composite. Each evaluation has a projection, role, confidence level, three strengths, three concerns, items to verify, a film link and notes. Each one exports as a PDF report. |
| **Compare** | Up to three prospects side by side, with a radar overlay and a recommendation against the group's need. |
| **Recruiting** | A board with a column per stage, from Identified to Enrolled, plus owners, next actions and overdue follow-ups. |
| **NFL scouts** | A log of club contacts, practice visits, pro days, and film, info and medical requests with due dates, plus the players drawing NFL interest. |
| **Settings** | Roster targets, rubric weights, team name and season, staff access, public demo mode, and CSV import/export. |

## Deploy your own (about 20 minutes)

### 1. Database: Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste in all of `supabase/schema.sql` and click **Run**.
3. Run `supabase/seed.sql` the same way. This loads the 2026 UCF roster (109 players) and the 18 verbal commits in the 2027 class.
4. Make yourself the first admin. Run this with your own email:
   ```sql
   insert into public.staff (email, role) values ('you@example.com', 'admin');
   ```
5. Under **Authentication → URL Configuration**, set **Site URL** to your Vercel address once you have it (step 2). Add `http://localhost:3000` under Redirect URLs for local development.
6. Under **Project Settings → API**, copy the **Project URL** and the **anon public** key.

### 2. Hosting: Vercel
1. Push this folder to a GitHub repository.
2. At [vercel.com](https://vercel.com), click **Add New → Project** and import the repository. It's detected as Next.js automatically.
3. Add two environment variables, then click **Deploy**:
   - `NEXT_PUBLIC_SUPABASE_URL`: the Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the anon key
4. Optional: add a custom domain under **Settings → Domains**.

### 3. Sign in
Open your site, click **Staff sign in** and enter your email. Supabase emails you a one-time link. To give other staff access, add their emails in **Settings → Staff access**.

### Local development
```bash
npm install
cp .env.example .env.local   # fill in the two values
npm run dev                  # http://localhost:3000
```

## Sharing it with reviewers

Turn on **Settings → Public demo**. Anyone with the link can then browse every screen read-only, with no account. Turn it off when you're done. Editing always requires a staff sign-in.

## Security model

- Row-level security on every table. Only emails in `staff` can edit. Reads are limited to staff unless public demo is on.
- Only admins can manage staff, turn on public demo, or rename the team. The database enforces this, not just the UI.
- Every change records who made it and when (`updated_by` and `updated_at`).
- Only the public anon key reaches the browser. There are no server secrets in the app.

## Architecture

```
src/
  app/                 Next.js routes (one page per screen, plus /login)
  components/          Screens, the prospect evaluation sheet and shared UI
  lib/model.ts         Domain types and analytics: need scores, composites, matching (pure functions)
  lib/store.tsx        Data layer: loads tables, keeps them live via Supabase Realtime, writes changes
  lib/exports.ts       PDF reports (jsPDF) and CSV downloads
supabase/
  schema.sql           Tables, row-level security, audit triggers, realtime
  seed.sql             Public roster and commit data
```

All analytics live in `lib/model.ts` as pure functions, so the scoring logic is easy to read, test and tune.

## Data sources and caveats

- **Roster:** the official 2026 roster at ucfknights.com, as of Nov 30, 2026.
- **2027 commits:** ESPN's UCF recruiting class page, as of Nov 30, 2026. Verbal commitments change, so update stages as players sign.
- **NFL interest:** players named to the 2026 Shriners Children's East-West Bowl watch list are pre-flagged.
- **Eligibility:** estimated from listed class. Seniors listed without a redshirt are marked **verify** because they may have a year left. Confirm with compliance.
- **Grades:** all evaluations are blank by design. Every grade in the app is entered by staff.

Gridiron IQ is an independent project. It isn't an official product of, or endorsed by, UCF or any NFL club, and it contains no confidential information from any organization.
