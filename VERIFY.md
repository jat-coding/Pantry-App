# VERIFY.md — Pantry-App

How to check work on this project for real.

## Build

- `npm run build` (Vite) must succeed with no new console errors/warnings. **Vite/esbuild
  does not catch a component used in JSX with no import** (confirmed 2026-09-19: v1.17.1
  shipped to prod with `RecipeCard` using `SafeImage` with no import, crashing live for
  him, and a clean `npm run build` the whole time). Before any push: `node
  scripts/check-jsx-imports.mjs` must also pass (exit 0) -- it flags exactly that class of
  bug. It's a regex-based stopgap, not a real parser (no ESLint dependency in this repo
  yet); false positives are possible on an unusual pattern, but it has zero on the real
  `src/` tree as of 2026-10-20.
- Any scripted multi-file edit (a sed/python replace run across several files, not a
  hand-edit) should run through `scripts/assert-edit-hash.sh <file...> -- <command...>`
  (repo root) -- it asserts each named file's content actually changed, catching a no-op
  substitution whose pattern silently matched nothing (the other half of the 2026-09-19
  incident: the scripted import-replace's own assert only checked the new name appeared
  somewhere, which was already true from an unrelated import).
- `npm test` (node:test, `tests/*.test.js`, added 2026-10-19) covers the unit conversion
  logic in `src/lib/scaling.js` and the JSX-import checker itself
  (`tests/check-jsx-imports.test.js`, added 2026-10-20), and the step -> ingredient link
  re-pointing in `src/lib/stepLinks.js` (`tests/stepLinks.test.js`, added 2026-10-21).
  `tests/friendRequests.test.js` (added 2026-11-09) covers the friend-request dedup rules in
  `src/lib/friendRequests.js`. `tests/emulator/friend-requests.sh` (NOT part of `npm test`;
  needs Java, pulls firebase-tools via npx) runs the real `src/lib/firestore.js` friend
  functions against the real `firestore.rules` in the Firestore emulator: repeat send,
  concurrent double tap, invite link opened twice, reverse-direction add, legacy duplicates.
  `tests/postLikes.test.js` (v1.39.4) covers the like map helpers and which photo a manual
  post delete may remove. `tests/emulator/posts.sh` (same setup as friend-requests.sh) runs
  likes/unlike/delete against the real rules: friend + poster may like, a non-friend can't,
  nobody can touch another person's like or smuggle another field in with a like, only the
  poster deletes. Run it after ANY change to the `posts` rules.
  `tests/directFetch.test.js` + `tests/pageFetchFallback.test.js` (v1.40.0) cover the
  bridge-down fallback for URL import: SSRF guard (private/loopback/CGNAT/metadata IPs,
  every DNS answer, each redirect hop), size cap, timeout, one retry, and the client
  switching to the direct fetch when the bridge start/status call breaks. To simulate the
  bridge being down for real, call the `api/recipe-proxy-start.js` handler with
  `VIDEO_BRIDGE_URL=https://bridge-down.invalid` and check it answers `via: 'direct'`.
  Known limit: sites with bot protection (allrecipes, seriouseats, sallysbakingaddiction,
  budgetbytes, cookieandkate) 403 a plain fetch; only the bridge's headless browser gets
  those, so during a bridge outage they still fail with the "site blocked" message.
  Nothing else has test coverage —
  don't claim it does; a task card's "Done when" checks are the verification for everything
  else.

## Run locally

- `npm run dev` — Vite dev server. Check `vite.config.js` / terminal output for the
  actual port each run (not fixed across sessions); report both the Mac/desktop-local
  URL and the Tailscale URL for any "done" local-preview report (standing rule).
- **Fixed 2026-10-21**: a real `.env` now exists on this machine (desktop), pulled from
  the live production JS bundle — the six `VITE_FIREBASE_*` values are public
  client-side config (not secret; Vercel's own env store marks them "sensitive"
  write-only, so they can't be read back via API, but they're already shipped in every
  visitor's browser). The standing dev/preview server at `:8091` now actually mounts
  instead of white-screening on `auth/invalid-api-key`. If `.env` goes missing again
  (new machine, wiped worktree), re-pull it: `curl` the prod `index.html`, grab the
  `/assets/index-*.js` hash, `grep -oE '(apiKey|authDomain|projectId|storageBucket
  |messagingSenderId|appId):"[^"]*"' bundle.js`. `ANTHROPIC_API_KEY` is NOT in `.env` —
  that one's a real secret, not needed just to render the UI; recipe-import parsing
  will fail gracefully without it, same as before.
- Still true for anything that needs a before-2026-10-21 state check: the HTTP 200
  from the dev server was never proof the app mounted — always confirm Firebase
  actually initializes (screenshot or `page.on('pageerror')`), don't just check the
  status code.
- Client app only — Firebase (auth/data) + `/api/*` Vercel serverless functions
  (recipe-extraction AI, etc.) are the two moving parts; most UI work only touches the
  client.

## Deploy

- Production: `git push origin main` → Vercel auto-deploys from `origin/main` to
  pantry-app-nu-nine.vercel.app. Never push without his explicit go-ahead (standing
  rule — he says when).
- Verify a prod push landed by curling the deployed JS bundle for the new version
  string / changed text, not by trusting the push succeeded silently.

## Every commit

- Bump `APP_VERSION` in `src/lib/version.js` and add a dated `CHANGELOG` entry in
  user-facing language (standing rule, no exceptions).
- Any new per-item inline control (chips, extra buttons, helper text) added under a
  repeating list row (a recipe step, an ingredient row, etc.) defaults to a popup/modal
  behind one icon button, not an always-visible row — he said so explicitly 2026-10-21
  after v1.34.0 shipped inline step-ingredient chips he called clutter. Ask first if a
  task seems to call for genuinely inline controls.
- When the goal is explicitly "fewer controls/less clutter," prefer making an existing
  element (a text field, a row) the tap target into a combined popup over adding a new
  dedicated button for it, even a small icon one — 2026-10-21, a `ListChecks` button
  added between a step's arrows was itself judged one control too many a round later.

## Screens/data that matter for most feature work

- Any full-bleed header image (a hero photo meant to reach the top of the screen) must
  cancel `main`'s safe-area-aware top padding (`Layout.jsx`'s
  `pt-[calc(env(safe-area-inset-top)+1.25rem)]`) with the matching negative margin, not
  just a flat `-mt-5` — a flat value leaves a cream gap above the image exactly the
  height of the notch/status-bar inset on a real phone, invisible in a desktop/headless
  browser where that inset is 0 (RecipeDetail's hero, fixed 2026-10-21). Any absolutely
  positioned buttons over that image need the same inset added to their top offset so
  they don't end up under the status bar.
- Recipe Detail (`src/pages/RecipeDetail.jsx`) — the most-touched page: Cook Mode,
  ingredient scaling/unit switching, add-to-grocery, edit/delete all live here and are
  easy to regress with an unrelated change.
- A recipe with no image, no video, and a short ingredient/instruction list (edge case:
  nothing breaks on minimal data).
- A recipe whose image went through `src/lib/imageSnapshot.js` (Firebase Storage URL)
  vs. one that hasn't (raw source URL) — different CORS behavior for anything that reads
  pixels off an `<img>` (canvas, html2canvas, etc.).
- iPhone viewport width (390px) — this is a phone-first app; also sanity-check desktop
  width since there's a sidebar layout at `sm:` breakpoint.

## Cook Mode step ingredients — added after a 2026-11-22 send-back

- Each ingredient shows under the FIRST step that uses it and never again (display-only;
  saved `stepIngredientLinks` untouched). Check on a long real recipe (his "The Best Brussels
  Sprouts Recipe", 21 steps: balsamic under step 14 only, cayenne under 16, black pepper under
  10): count repeated ingredient lines across all blocks = 0, and Next then Prev keeps it.
  Script: `artifacts/pantry-cook-once/click.mjs` (guest mode + injected recipe).
- Combined Cook plan (v1.41.3): same once-only rule across the whole timeline, keyed by recipe +
  ingredient row. Check with a real model plan (artifacts/pantry-cook-plan/plan-2-4.json via
  `artifacts/pantry-cookplan-amounts/click.mjs`): repeated lines 0 AND every ingredient placed
  somewhere (the model rewords steps, so a strict matcher silently drops "chicken thighs" etc.).
  The plan uses the matcher's `{ loose: true }` mode; single Cook Mode must not.
- v1.41.4 (2026-11-29, 3rd round): the once-only rule is ONE shared pass,
  `src/lib/stepNeedsOnce.js` `onceAcrossSteps`, keyed by normalized ingredient identity
  (`ingredientIdentity`: ignores qty, case, plural, "Grade A", prep words; keeps brown vs white
  sugar, sea salt vs salt apart). Both views render only its output; rows of one ingredient fold
  into one line with both amounts. `tests/stepNeedsOnce.test.js` has the maple syrup + balsamic
  cases and a guard that every page matching steps to ingredients calls `onceAcrossSteps`. Real
  render check: `artifacts/pantry-dedupe-r3/click.mjs` (banana bread + Brussels sprouts in Cook
  Mode and a real model plan), repeats counted by identity, must be 0. Also check which build he
  is on: the fix is not live until pushed.
- After any change to `stepIngredients.js`, diff old vs new matcher output over all saved
  recipes (read-only runQuery through scripts/broker/firebase-api) and read the changed steps.

## Recipe PDF export (`src/lib/recipePdf.jsx`) — added after a 2026-10-17 send-back

- Generate a PDF for a recipe that has a real Firebase-Storage photo (not just a recipe
  with no image) and actually open the output file — confirm the photo renders, not just
  that `loadPhoto()` didn't throw.
- Generate a PDF for a recipe with a long instructions list (15+ steps) and confirm the
  method text isn't clipped/overlapping and flows onto a second PDF page rather than
  being squeezed onto one.

## Ingredient units / conversion (`src/lib/scaling.js`) — added after a 2026-10-19 send-back

- A weight-unit (oz/g/lb) ingredient with a recognizable name (butter, flour, sugar,
  baking soda, salt...) must offer and default to cup/tbsp/tsp on Recipe Detail and in
  Cook Mode. Check a real cookie-style recipe, not just a liquid one: v1.26.0 only
  handled fl oz and left the common case (weighed baking staples) on g/kg/oz/lb.
- An unrecognized weighed ingredient (e.g. banana) must stay weight-only — no guessed
  conversion.
- Run `npm test` after any change to scaling.js; add a case for the new behavior.
- Read his original instruction literally before scoping something out in "Not doing":
  if he said "oz", that means every oz, not only the subset that's easy.
- The cup-vs-tbsp/tsp default (`defaultUnitFor`) is a single threshold on the real
  quantity — >= 1/4 cup shows as cup, below shows as tbsp/tsp — not a "how close is it
  to an exact fraction" tolerance (2026-10-21 send-back: 3 fl oz / 0.375 cup was stuck
  in tbsp because it wasn't close enough to 1/3 cup). Test an amount meaningfully above
  1/4 cup but not near any exact fraction landmark.

## Recipe list-view row layout (`src/pages/Pantry.jsx`, `RecipeListView`) — added after a 2026-10-21 send-back

- Any list-row layout change must be checked against a genuinely long real recipe title
  (not a short test fixture) at 390px width, and the full title must read within its
  allotted lines — wrapping/line-clamp alone doesn't fix a title that's unreadable if a
  fixed-width sibling column (category pills, etc.) is still eating most of the row.

## Step -> ingredient links (`stepIngredientLinks`, `src/lib/stepLinks.js`) — added 2026-10-21 (v1.34.0)

- `stepIngredientLinks` is keyed by step position and holds ingredient positions. Any new
  code that removes, reorders, inserts mid-list, filters or merges `ingredients` or
  `instructions` (editor, save, `sanitizeRecipe`, an importer reshaping a saved recipe, a
  migration) must re-point it through `stepLinks.js` (`remapStepLinks` + `keepMap`, or the
  `linksAfter*` helpers), and get a case in `tests/stepLinks.test.js`. A screenshot of the
  happy path will not catch a stale index: the wrong ingredient just shows under a step.
- `createRecipe` in `src/lib/firestore.js` writes an explicit field list: a new recipe
  field must be added there too or new recipes silently drop it (edits don't, since
  `updateRecipe` passes the object through). Check both create and edit paths.
- Cook Mode check: one step with explicit picks shows exactly those; a step without picks
  still shows the text-matched ingredients (`stepIngredientIndexes`, unchanged).
- Browser click-through without a login: Browse as Guest, then client-side navigate
  (`history.pushState` + `popstate`) to `/recipe/guest-0/edit` or `/new`. Guests can't
  save to Firestore; `/new` autosaves the form to `localStorage['pantry-draft-new']`, which
  is the readable proof of what Save would send. Script used:
  `/home/roni/agent/artifacts/pantry-step-links/click-through.mjs`.

## Search / live-as-you-type lists (`src/pages/Friends.jsx`, `fs.searchUsers`) -- added 2026-10-22 (v1.35.0)

- Count lookups, don't eyeball them: type a full name fast (one `pressSequentially`, ~60ms
  per key) and assert exactly one query per settled pause, plus a stale-response case
  (change the term while a lookup is in flight; the late answer must not show). Harness:
  `/home/roni/agent/artifacts/pantry-friends-search/live-search.mjs` (fake auth + fixture
  users via the real range bounds; real Firestore needs a signed-in uid).
- Before calling a string literal a bug, check its bytes (`od -c`). `searchUsers`' upper
  bound was a raw invisible U+F8FF that read as `t + ''` and got written up as an
  exact-match bug. It is now the escape `'\uf8ff'`; keep invisible characters as escapes.

## Cook plan (multi-recipe, `src/pages/CookPlan.jsx`, `api/_lib/cookPlan.js`) -- added 2026-11-22 (v1.41.0)

- `npm test` covers `tests/cookPlan.test.js` (payload trimming, cache key, schedule math, oven-clash backstop, reply parsing).
- Click-through: `/home/roni/agent/artifacts/pantry-cook-plan/click-through.mjs` (guest + a 425F sheet-pan fixture
  recipe injected into the guest samples so an oven clash exists). It counts `/api/cook-plan` calls: reopening or
  re-picking the same recipes must make zero new calls; ticks must survive a reload.
- No `ANTHROPIC_API_KEY` on this machine: the real endpoint answers the "not configured" error (that is the retry-state
  check). Plan content was checked by running the exact server prompt through the claude CLI on the same model id and
  the real `planFromText` parser (`/tmp`-style script in the artifact folder notes). First real API call happens on Vercel.

### Cook plan timing buffers (v1.41.1, 2026-11-22)

- Buffers are applied on the client by `withBuffers` in `src/lib/cookPlan.js` (so cached plans get them too):
  hands-on 25%, hands-off 15%, floor 2 min (1 min for steps under 5 min), by stretching the time axis so order,
  overlaps and "Meanwhile" pairings are unchanged; then a slack gap (10% of the work time, 5 to 15 min) before eat-at.
- Check: Food ready = eat-at minus the slack, the last step ends exactly at Food ready, the "Includes N min buffer"
  line is visible, every step reads "about N min", and the Total tile stays on one line at 390px.
- Click-through: `/home/roni/agent/artifacts/pantry-cook-buffers/click-buffers.mjs`.
- The model prompt must keep its "Be conservative with every duration" line (unit test asserts it).

## Images all broken at once -- check Storage billing FIRST (2026-11-08 incident)

- If avatars and Storage-hosted recipe photos all break together, `curl -sD- '<a firebasestorage
  download URL>'` before reading any code. 2026-11-08 it returned `402 "The billing account for
  the owning project is disabled in state closed"` for every object, including admin
  (`scripts/broker/firebase-api --host storage.googleapis.com`) downloads, while object
  metadata/listing still worked and every referenced file still existed. That is a billing
  wall, not a code bug and not deleted files. Missing-file check: list the bucket via the
  broker and diff against every `imageUrl`/`imageUrlCompressed`/`avatarUrl` in Firestore.
- Avatars render through `SafeImage` with the initial-letter fallback (v1.38.2), so a dead
  avatar URL shows the initial, not a broken-image glyph.

## iPhone home-screen bottom edge — added after a 2026-11-27 send-back

- `apple-mobile-web-app-status-bar-style` must stay `black` (opaque). With `black-translucent`
  iOS 26.1+ leaves an unpaintable strip one status bar tall under every fixed overlay; no CSS or
  push-down reaches it (Jacked proved this 2026-10-22). Don't re-add a `screen.height -
  innerHeight` push-down: with an opaque bar it shoves bottom bars off the screen.
- Full-screen overlays with a bottom bar (PDF preview etc.): run
  `artifacts/pantry-pdf-footer-flush/measure.mjs <label> <base-url>`. It renders 390x844 (Safari-like)
  and 390x797 standalone (opaque bar, `navigator.standalone`, screen 844) with a 34px bottom
  inset (CDP `Emulation.setSafeAreaInsetsOverride`) and needs footer bottom == innerHeight on
  both tabs. A plain 390x844 render passes even with the bug, so it alone proves nothing.
- The meta is read only at Add to Home Screen: the phone check needs the icon deleted and re-added.

## Tab bar pinned at the bottom (every push) — added after the 2026-12-13 send-backs

- Tab bar stays at the visible bottom on every tab and state, on every iPhone size:
  `npm run check:tabbar:gate` must print `tabbar-gate: PASS`. The local pre-push hook
  (`scripts/install-hooks.sh`) runs it before every push and blocks the push on a FAIL.
