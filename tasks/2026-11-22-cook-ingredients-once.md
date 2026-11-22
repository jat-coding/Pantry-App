# Cook Mode: each ingredient only once (v1.41.2)

## His words
(11/22 1:46PM, with a Cook Mode screenshot of The Best Brussels Sprouts Recipe, Step 14/21,
balsamic vinegar 3 tbsp listed under step 14 and again under step 15)
> "Ingredients should only be mentioned once in instructions"

## Goal
In a cook view, an ingredient's amount shows under the first step that uses it and is not
repeated under later steps that use it again.

## Done when
1. The Best Brussels Sprouts Recipe (his real data, 21 steps) in Cook Mode at 390px: step 14
   shows balsamic vinegar, step 15 shows no ingredient block; 0 ingredient lines repeated across
   all 21 steps (counted in Playwright).
2. Next to 15 then Prev back to 14: same result (balsamic still under 14 only).
3. Saved stepIngredientLinks untouched (display-only; unit test asserts input lists unchanged).
4. Combined Cook plan: same rule per recipe ingredient row (same ingredient in two recipes = two rows).
5. npm test, npm run build, check-jsx-imports pass; 0 page errors; non-Cook-Mode recipe view unchanged.
6. iOS/native Pantry checked; PWA and iOS aligned.

## Reference
none (his screenshot is the bug, not a style bar).

## Not doing
Nothing from his words.

## Tries
5

## Open questions
- Combined Cook plan shows no ingredient amounts under its steps at all today, so there is
  nothing to repeat there. Rule is ready (keyed by recipe + row) if he wants amounts added there.

## Results (try 2 of 5)
1. PASS: steps with blocks: 2 sprouts, 6 bacon, 10 salt/black pepper/garlic powder, 14 balsamic,
   16 maple/brown sugar/cayenne; repeated lines 0. Shot 01-step14-balsamic-once.png.
2. PASS: after Next+Prev, step 14 = balsamic, step 15 = none, counter Step 14/21.
3. PASS: firestore untouched (read-only export used); test "does not touch the input lists".
4. N/A in UI: plan view has no ingredient blocks. Helper tested with recipe-keyed rows.
5. PASS: 97/97 tests, build, jsx check, 0 page errors, 0 blocks outside Cook Mode.
6. PASS: no native iOS project in the repo; iPhone uses the PWA, so one change covers both.
Try 1 found: the text matcher let "cayenne pepper"'s fallback word steal "black pepper" in step
10, so with first-use-only cayenne would have moved off step 16. Matcher now does all full-name
matches before any last-word fallback. Across his 152 saved recipes, 35 of 804 steps' auto
matches change; the ones read are corrections (green onion vs yellow onion, peanut butter vs
butter, beef broth no longer pulling ground beef).
