# InMind Admin

The web console where school admins manage students, teachers, classes, login
codes and announcements. It uses the same Supabase project as the main InMind
app, so **anything you change here changes real data** unless you point it at a
test project.

## Run it

You need Node.js 22.13 or newer.

1. `npm install`
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_ANON_KEY`. Without
   this file the page is blank. Use the public (anon) key only, never the
   service role key: this file is built into the website.
3. `npm run dev`, then open http://localhost:5180

Sign in with an `admin` or `superadmin` account.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app on your computer |
| `npm test` | Runs the automated tests (they never touch the real database) |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Builds the site into `dist/` |

On Vercel, add the same two `VITE_` values under Environment Variables.

## Where things are

| Folder | Contents |
|---|---|
| `src/pages` | One file per screen |
| `src/components` | Shared parts, with pop-up forms in `modals/` |
| `src/lib` | Reading and writing data, sign-in, import rules |
| `tests` | Automated tests |

The database rules and server functions (`commit-import`, `add-parent`,
`reissue_credential`) live in Supabase, not in this repo.

## Things to know before changing code

- **Login codes are shown once.** Only a hash is stored. Any screen that shows
  codes must use `src/lib/useSlipGuard.js`, which asks before the user leaves.
- **Reissuing replaces the password.** The old code and any password the person
  has set stop working at once.
- **Create accounts through `commitBatch`** in `src/lib/importApi.js`. If the
  connection drops, it finds out what was really created and gets new codes.
- **Supabase returns at most 1,000 rows.** Use `fetchAll` in
  `src/lib/queries.js` for any list that can grow.
- **Sections repeat every school year.** Use `currentCohorts` and
  `currentTeachers` so that years are not mixed.
- **Wellbeing data is never shown here**, such as trait scores and check-ins.
