# Cook Mode: multi-recipe combined plan (v1.41.0)

## His words (verbatim, from the locked spec dispatched 2026-11-22)
> Feature: Cook Mode, requested by Mr. Roni. Spec is LOCKED:
> - New "Cook" tab/entry in the app nav. It lists all of the user's recipes; tap to select several (multi-select with clear selected state). A "Cook" button sits at the top right, enabled once 1+ are selected (best with 2+).
> - Pressing Cook builds ONE combined plan from the selected recipes: a single timeline of steps the user ticks through one by one. It shortens total time by interleaving: what can run in tandem, what to do while something else bakes/simmers/rests.
> - The user sets a serve time ("eat at"); the plan works backward from it and shows a start time and a clock time per step. Allow "start now" only as a secondary way if trivial, but serve-time is the primary flow.
> - It flags clashes (e.g. two dishes needing different oven temps, one oven, one burner pot) and suggests an order, shown clearly in the plan.
> - Plan generation uses the Claude API via the existing server-side pattern in api/_lib/recipe.js (latest model per standing rule). Saved steps often have no times, so the model estimates durations; label estimated times as estimates. Cache the plan per selection so reopening does not re-call. Handle failure with a clear retry state, no silent failure. Keep token use small (send only titles, ingredients, steps).
> - Tick state persists while cooking (survives app reload), with a way to reset/finish.
> - No emoji in UI; icons/plain text only. Match the existing design language. PWA and iOS must stay aligned.

## Goal
Pick several recipes on the Cook tab, set when to eat, get one interleaved step list with clock times and clash warnings, tick through it.

## Done when
1. Cook tab (existing bottom-bar slot) lists all his recipes; tapping toggles a visible selected state (check + ring); Cook button top right disabled at 0, enabled at 1+, hint to pick 2+ at 1.
2. Cook -> plan page: serve-time field (primary), Start now (secondary); header shows Start at + Serve at; every step shows a clock time; estimated durations say "est.".
3. Plan comes from POST /api/cook-plan (server-side Claude, key never in browser), payload only titles/ingredients/steps; reopening the same selection makes 0 new calls (cache by selection content hash), counted in Playwright.
4. Clashes (model-reported plus deterministic different-oven-temp overlap) shown in a distinct card with the suggested order.
5. API failure -> visible error card with Retry; Retry re-calls.
6. Ticks survive a page reload; Reset clears ticks; Finish ends the session.
7. npm test + npm run build + check-jsx-imports pass; screenshot full regression of untouched screens (Pantry, Recipe detail, single-recipe Cook Mode, Grocery, Social) at 390px; no page errors.

## Reference
none (match existing app design language).

## Not doing
Nothing from his words. (Existing single-recipe Cook Mode stays; the Cook tab keeps a "Continue" link to it.)

## Tries
5

## Open questions
none blocking.

## Results (try 2 of 5)
1. PASS: 5 rows, Cook disabled at 0, enabled at 1 with "add another" hint, numbered ring + check state (02-cook-two-selected.png).
2. PASS: eat-at 19:00 -> Start 5:34 PM, Ready 7:00 PM, 17 steps each with a clock time, 15 "est." labels; Start now sets start to now.
3. PASS (offline model check): payload is id/title/ingredients/instructions only, 1.46 KB for 2 recipes; 2 calls total across reopen, reload and re-pick (both were the first fetch + retry). Live API call NOT run: no ANTHROPIC_API_KEY on this machine; plan text came from the same prompt run through the claude CLI on claude-sonnet-5-5 and the real server parser.
4. PASS: real model output named the 425F vs 350F oven clash and the sheet-pan clash with suggested order; deterministic backstop unit-tested.
5. PASS: real dev endpoint failure shows "Couldn't build the plan" + Try again; retry re-calls.
6. PASS: 2 of 17 ticked survives reload; Reset -> 0 of 17; Finish clears the session.
7. PASS: 90/90 tests, build, jsx-import check; regression shots of Pantry, Recipe detail, single Cook Mode, Grocery, Social, Profile, desktop width; 0 page errors.
Try 1 fixes: clock wrapped to two lines next to long titles; "While X cooks" wording was wrong for rest/chill steps (now "Meanwhile: <step>").
