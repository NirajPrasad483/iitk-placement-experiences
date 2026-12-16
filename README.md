# IITK Placement Experiences (v1)

A members-only website where IIT Kanpur seniors share placement interview experiences.

- Sign in with Google (**@iitk.ac.in only**).
- Only emails that an admin adds can get in.
- Seniors fill a 6-step form (same as the old Google Form), and juniors browse by company, role, branch and batch, or search.
- Anonymous posts show "Anonymous" to everyone except admins.
- Posts go live right away. Admins can hide or delete them, and members can report a post.

**Built with:** Next.js 15 (website) + Supabase (login + database) + Vercel (hosting). All three have free plans.

---

## Part A: One-time setup (about 30 minutes)

### Step 1. Create the Supabase project (database + login)

1. Go to https://supabase.com, sign in, and click **New project**.
2. Pick a name (e.g. `iitk-placements`), a strong database password, and the region closest to you (**Mumbai / ap-south-1**).
3. Wait about 2 minutes until the project is ready.

### Step 2. Create the database tables

1. In Supabase, open **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this folder, copy **everything**, paste it, and click **Run**. It should say "Success".
3. Open `supabase/seed.sql` and **change the two admin emails** at the top to the real ones (Niraj's and yours).
4. Paste it into a new query and click **Run**.

> You can run `schema.sql` again later (for example after an update). It won't delete any data.

### Step 3. Turn on "Sign in with Google"

**3a. In Google Cloud (to get a Client ID and Secret)**

1. Go to https://console.cloud.google.com, then create a project (top bar → New project).
2. Go to **APIs & Services → OAuth consent screen**.
   - User type: **External**. App name: "IITK Placement Experiences". Add your support email.
   - Save. You can leave the app in "Testing" while you try it, but then only "test users" you list can sign in. Click **Publish app** when you're ready for everyone. Basic sign-in (email/profile) does not need Google's review.
3. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - Application type: **Web application**
   - Under **Authorized redirect URIs**, add:
     `https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback`
     (Find the exact URL in Supabase → Authentication → Sign In / Providers → Google.)
4. Copy the **Client ID** and **Client Secret**.

**3b. In Supabase**

1. **Authentication → Sign In / Providers → Google** → turn it on → paste the Client ID and Secret → Save.
2. **Authentication → URL Configuration**:
   - **Site URL**: your live site, e.g. `https://iitk-placements.vercel.app` (use `http://localhost:3000` until you deploy)
   - **Redirect URLs**: add both
     - `http://localhost:3000/**`
     - `https://YOUR-SITE.vercel.app/**`

### Step 4. Run it on your laptop (to test)

You need Node.js 20 or newer.

```bash
cp .env.example .env.local
# open .env.local and paste the values from Supabase -> Project Settings -> API
#   NEXT_PUBLIC_SUPABASE_URL       = Project URL
#   NEXT_PUBLIC_SUPABASE_ANON_KEY  = anon / publishable key
npm install
npm run dev
```

Open http://localhost:3000 and sign in with an admin email from Step 2.

### Step 5. Put it online (Vercel)

1. Push this folder to a **private** GitHub repo.
2. Go to https://vercel.com → **Add New → Project** → import the repo.
3. Under **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   **Do not** add the service role key here.
4. Click **Deploy**. Copy the site URL and add it to Supabase **Site URL** and **Redirect URLs** (Step 3b).

### Step 6. Add your data

1. **Companies:** Admin → Companies → *Bulk import*. Paste one name per line, or upload a CSV of the 200+ companies.
2. **Members:** Admin → Members → paste emails (one per line) or upload a CSV.
3. **Old Google Form answers:** see Part C.

---

## Part B: How the admins use it

| Page | What you can do |
|---|---|
| **Admin → Overview** | Counts, open reports (hide the post or mark the report resolved), latest posts |
| **Admin → Posts** | Every post with the **real name** (even anonymous ones). Approve, hide, unhide, delete. |
| **Admin → Members** | Add emails (bulk), remove, make admin or member, see last login |
| **Admin → Companies** | Approve companies that members added, fix typos, **merge** duplicates ("Goldman Sach" → "Goldman Sachs"), bulk import |
| **Admin → Batches** | Add a new batch each year (e.g. Y27), or hide old ones |
| **Admin → Settings** | Turn "require approval" on or off, and change the allowed email domains (for other IITs later) |

**Safety built in:**
- You can't remove yourself, and the last admin can never be removed.
- Removing someone's email takes away their access at once. Their old post stays (you can delete it from Posts).
- All permission checks also run **inside the database**. So even someone who tampers with the website code can't read anything unless their email is on the list.

---

## Part C: Import the old Google Form responses

1. Open the "Placement Responses" Google Sheet → **File → Download → CSV**.
2. In `.env.local`, add `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API → service_role). Keep this secret and never commit it.
3. Test first. This writes nothing and only shows what would happen:
   ```bash
   node scripts/import-google-form.mjs "Placement Responses.csv" --dry-run
   ```
4. Import for real:
   ```bash
   node scripts/import-google-form.mjs "Placement Responses.csv"
   # add --add-members to also give every responder access
   ```
5. Check Admin → Companies afterwards and merge any duplicate names.

Notes:
- The old form had one big "questions asked" box per company, so it's imported as a single round of type "Other".
- The company they were placed in is marked **Selected**. Other companies are marked **Not sure**.
- It's safe to run twice: the same email + company is skipped.
- Imported posts belong to no website account, so the senior can't edit them. An admin can delete one if the senior wants to re-post it through the website.

---

## Part D: Where things are in the code

```
supabase/schema.sql        all tables, security rules (RLS) and database functions
supabase/seed.sql          first admins, settings, batches, starter companies
scripts/import-google-form.mjs   one-time import of the old form
src/middleware.ts          sends logged-out people to /login
src/lib/constants.ts       dropdown lists (branches, degrees, roles, CTC ranges, round types)
src/app/login              sign-in page
src/app/auth/*             Google callback, sign out, "no access" page
src/app/(member)/page.tsx  browse + search + filters
src/app/(member)/companies company list and one-company page
src/app/(member)/prep      preparation by role
src/app/(member)/stories   one senior's full story (+ report button)
src/app/(member)/submit    the 6-step form
src/app/(member)/me        "my post" (status, edit, delete)
src/app/(member)/admin     admin panel
```

## Part E: Ready for v2

- **Other IITs:** add their domain in Admin → Settings. Every post already has a `college` field (default "IIT Kanpur").
- **Internships:** every post already has a `kind` field (`placement` / `internship`).
- **OA questions:** add `oa` to `ROUND_TYPES` in `src/lib/constants.ts` **and** to the `round_type` check in `supabase/schema.sql`.

## Good to know

- Supabase free projects **pause after about 1 week with no visits**. Open the dashboard and click "Restore" if that happens, or upgrade later.
- The site is marked "noindex", so Google won't list it in search results.
