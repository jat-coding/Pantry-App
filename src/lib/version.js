// App version + changelog. Surfaced at the bottom of the Profile page.
// Add a new entry to the TOP of CHANGELOG each release and bump APP_VERSION.

export const APP_VERSION = '1.44.3'

export const CHANGELOG = [
  {
    version: '1.44.3',
    date: '2026-12-13',
    changes: [
      'The bottom tab bar re-syncs to the screen bottom after the keyboard closes or the toolbar collapses, and an automated iPhone check now guards it.',
    ],
  },
  {
    version: '1.44.2',
    date: '2026-12-13',
    changes: [
      'The bottom tab bar now stays fixed at the bottom while you scroll, it no longer slides in and out.',
    ],
  },
  {
    version: '1.44.1',
    date: '2026-12-13',
    changes: [
      'The bottom tab bar can no longer slide off the screen on the grocery list, and tab memory now keeps the Shopping List or What Can I Make? view you were on.',
    ],
  },
  {
    version: '1.44.0',
    date: '2026-12-13',
    changes: [
      'Each tab now remembers where you were: tap off a recipe and back, and it is still open, with your search, filters and scroll spot kept.',
      'Tap the tab you are on to go back to its start page, and tap again to jump to the top.',
    ],
  },
  {
    version: '1.43.0',
    date: '2026-12-10',
    changes: [
      'Recipe page: the photo now fills the top of the screen even when you pull down, and the back, share, edit, delete and heart buttons stay pinned at the top while you scroll.',
      'Unit picker: each ingredient only offers the measurements that fit it. Liquids get fl oz, cup, tbsp, tsp, ml, L, pt, qt and gal. Dry goods get cup, tbsp, tsp and weights. Things you count (eggs, onions, cans) keep their own word.',
      'Slow cooker recipes: the cook time is read from the instructions (low and high hours shown under Cook). Import, new recipes and video imports fill it in when it is missing, and your saved slow cooker recipes were fixed.',
      'The bottom tab bar stays on the bottom edge of the screen, even right after typing in the grocery list.',
    ],
  },
  {
    version: '1.42.0',
    date: '2026-12-10',
    changes: [
      'Smoother taps: buttons now press in a little and spring back, the same feel as Jacked. Small round buttons on the Social screen and recipe page are bigger and easier to hit.',
      'Softer, deeper cards and a warm glow under the main orange button. The bottom bar is a bit more solid so recipe text no longer shows through the icons.',
      'Cleaner wording in a few messages, and headings no longer leave a single word on its own line.',
    ],
  },
  {
    version: '1.41.7',
    date: '2026-12-10',
    changes: [
      'List view: tap the heart on any recipe row to favorite or unfavorite it without opening the recipe. Favorites jump to the top of their category, and unfavoriting puts the recipe back in its usual spot.',
      'PDF preview: the title bar at the top and the button bar at the bottom are solid white instead of frosted glass, so the text is sharp.',
    ],
  },
  {
    version: '1.41.6',
    date: '2026-12-10',
    changes: [
      'Ingredients: a package size is now the amount. "(16 oz) bottle Italian dressing" saves as 16 oz Italian dressing, and "1 package mini pepperoni (5 oz)" as 5 oz mini pepperoni, so they scale and add to the grocery list properly.',
      'Ingredients: side notes in brackets like "(I used Newman\'s Own brand)" or "(you can also use rotini)" are dropped from the name. Labels like "(for the dressing)" and "(optional)" stay. The same cleanup runs on web import, photo and video import, and when you type a recipe in yourself. Your saved recipes were cleaned up too.',
    ],
  },
  {
    version: '1.41.5',
    date: '2026-11-29',
    changes: [
      'PDF preview: the Close and Share bar now sits right on the bottom edge of the iPhone screen, on both Full page and Index card, with no empty strip below it. The same fix reaches the bottom of a friend\'s pantry and the New Post screen.',
      'Home-screen app: the status bar at the top is now solid black. This is what lets screens reach the real bottom edge on iOS 26. To get it, delete the Pantry icon and add it to the Home Screen again.',
    ],
  },
  {
    version: '1.41.4',
    date: '2026-11-29',
    changes: [
      'Cook Mode and the Cook plan: an ingredient now shows once even when a recipe names it two ways or lists it twice (like Grade A maple syrup used in the batter and again poured on top). If it is listed as two amounts, both amounts show together under the first step.',
    ],
  },
  {
    version: '1.41.3',
    date: '2026-11-23',
    changes: [
      'Cook plan: each step now shows the ingredient amounts it needs, like single-recipe Cook Mode. Each ingredient shows once, under the first step that uses it.',
    ],
  },
  {
    version: '1.41.2',
    date: '2026-11-22',
    changes: [
      'Cook Mode: each ingredient now shows only once, under the first step that uses it. Later steps that use the same ingredient no longer repeat it.',
    ],
  },
  {
    version: '1.41.1',
    date: '2026-11-22',
    changes: [
      'Cook plan now builds in buffer time: prep steps get about 25% extra, cooking steps about 15%, at least a couple of minutes each, and food is planned to be ready a few minutes before you eat. The plan shows how much buffer it includes.',
      'All step times now read as "about", and the planner is asked to give conservative times instead of best-case ones.',
    ],
  },
  {
    version: '1.41.0',
    date: '2026-11-22',
    changes: [
      'Cook tab: pick several recipes and tap Cook to get one combined plan that finishes everything together. Set when you want to eat and every step gets a clock time, with what to do while something else bakes or simmers.',
      'The plan flags clashes, like two oven temperatures with one oven, and shows the order it picked. Times the recipe never said are marked as estimates.',
      'Ticked steps stay ticked if the app reloads. Reset or Finish when you are done. Reopening the same recipes opens the saved plan instantly.',
      'Just one recipe? The Cook tab still has a link to continue your last recipe in Cook Mode.',
    ],
  },
  {
    version: '1.40.0',
    date: '2026-11-21',
    changes: [
      'Recipe website import keeps working when our home import service is offline: the page is now fetched a second way, with one quick retry, instead of failing.',
      'Video import shows a clear message when the video service is offline, and points you to website links or the Paste tab.',
    ],
  },
  {
    version: '1.39.9',
    date: '2026-11-20',
    changes: [
      'Imports: amounts written as fractions (like ½ cup) or ranges (like 3-4 slices) now land in the amount box instead of the name, and "c." reads as cup.',
      'Imports: web leftovers like &nbsp;, store prices, "(Note 3)" and broken brackets are cleaned out of ingredient names, and "Instructions" headings no longer show as a step.',
      'Items with no amount (like "salt, to taste") show a dash instead of 0.',
    ],
  },
  {
    version: '1.39.8',
    date: '2026-11-20',
    changes: [
      'Imports: section headings like "Ingredients" or "For the sauce:" no longer show up as a blank ingredient row. Real items without an amount, like "3-4 slices bacon", stay.',
    ],
  },
  {
    version: '1.39.7',
    date: '2026-11-14',
    changes: [
      'Social: My Friends moved back above the Feed. It still starts folded up: tap the title or arrow to open it. The plus button and search by name are right under the title as before.',
    ],
  },
  {
    version: '1.39.6',
    date: '2026-11-14',
    changes: [
      'Social: the Feed now leads the page. My Friends folds up under it: tap the title or arrow to open or close it, and the app remembers your choice.',
      'Search by name moved inside My Friends, right under the title. The plus button still opens the invite menu without opening or closing the list.',
    ],
  },
  {
    version: '1.39.5',
    date: '2026-11-14',
    changes: [
      'Social: inviting a friend moved to a round plus button at the right of the My Friends title. Tap it for Share or Copy link.',
    ],
  },
  {
    version: '1.39.4',
    date: '2026-11-14',
    changes: [
      'Like your friends\' posts: tap the heart at the bottom right of a post. Tap the number next to it to see who liked it.',
      'Delete your own post: tap the trash icon at the top right of it. Your recipe stays.',
      'The bottom tab bar is now always frosted glass. The Tab bar picker is gone from Profile.',
    ],
  },
  {
    version: '1.39.3',
    date: '2026-11-14',
    changes: [
      'Social posts now show the recipe name up top, next to who posted it and when. Tap it to open the recipe.',
      'New Caption box when posting: say something about what you made (optional). It shows under the photo on the feed.',
      'Copy to Pantry on a friend\'s post moved up to the top of the post as a smaller Copy button.',
    ],
  },
  {
    version: '1.39.2',
    date: '2026-11-13',
    changes: [
      'Slimmer page tops: removed the small description line under the titles on My Pantry, Grocery List and Social.',
    ],
  },
  {
    version: '1.39.1',
    date: '2026-11-09',
    changes: [
      'Friend requests no longer double up. Sending again to someone you already asked, opening the same invite link twice, or tapping Add twice now leaves just one request.',
      'Search results show Requested once you\'ve asked someone, instead of offering Add again.',
      'If someone already asked you, tapping Add on them accepts their request instead of sending a second one back.',
      'Any older duplicate requests show as one row, and the Social badge counts each person once.',
    ],
  },
  {
    version: '1.39.0',
    date: '2026-11-08',
    changes: [
      'New Post button on the Social feed: take or choose a photo, pick which of your recipes it goes with (grouped by category, with a search box), and post. It shows at the top of your feed right away.',
      'Each post keeps its own photo. Your recipe\'s own photo is never changed by posting, and you can post the same recipe again any time as a new entry.',
      'Your own posts now show in your feed too. Copy to Pantry on a friend\'s post copies their full recipe with its own photo.',
      'The Post to Social button on a recipe\'s page is gone; the feed\'s Post button is now the one way to post.',
    ],
  },
  {
    version: '1.38.2',
    date: '2026-11-08',
    changes: [
      'The Social feed has a refresh button next to Feed, so you can pull in new posts without reloading the app.',
      'A profile picture that can\'t load now shows the person\'s initial instead of a broken-image icon.',
    ],
  },
  {
    version: '1.38.1',
    date: '2026-11-08',
    changes: [
      'If a friend copied one of your recipes from your pantry page, its photo is now kept when your Social post expires, so their copy never loses its picture.',
    ],
  },
  {
    version: '1.38.0',
    date: '2026-11-08',
    changes: [
      'The Friends tab is now Social. On top of finding friends and viewing their pantries, it has a feed of recipes your friends have posted, newest first, with the full photo, who posted it and when.',
      'Post any of your own recipes to Social from its recipe page. A post leaves the feed by itself after 30 days; the recipe keeps a smaller copy of its photo forever.',
      'Copy to Pantry from the feed checks your recipes first. If it looks a lot like one you already have, it asks before saving. Copies keep their own photo, even after the original post expires.',
    ],
  },
  {
    version: '1.37.0',
    date: '2026-11-06',
    changes: [
      'A friend\'s pantry now has an All / Favorites switch. Favorites shows just the recipes that friend has favorited themselves, as their own curated list, in the same category sections.',
      'Fixed the empty cream strip at the bottom of a friend\'s pantry on iPhone: the page now reaches all the way to the bottom of the screen instead of stopping short and cutting recipes off.',
    ],
  },
  {
    version: '1.36.0',
    date: '2026-11-06',
    changes: [
      'A friend\'s pantry now has the same grid/list view toggle and category sections as My Pantry, instead of one flat grid with no grouping. List view stays pill-free, same as My Pantry.',
    ],
  },
  {
    version: '1.35.0',
    date: '2026-10-22',
    changes: [
      'Friends: search now updates as you type, no Search button to press. Results show a moment after you stop typing, and clearing the box clears the results.',
    ],
  },
  {
    version: '1.34.4',
    date: '2026-10-21',
    changes: [
      'Cook Mode unit picker: an ingredient reading 1/4 cup or more now always defaults to cup, even when it doesn\'t land close to an exact 1/4 or 1/3 cup (e.g. 3 fl oz now shows as 1/3 cup instead of 6 tbsp). Below 1/4 cup still defaults to tbsp/tsp.',
    ],
  },
  {
    version: '1.34.3',
    date: '2026-10-21',
    changes: [
      'Recipe detail: the photo now extends all the way to the top of the screen, behind the status bar, instead of leaving a cream gap above it.',
    ],
  },
  {
    version: '1.34.2',
    date: '2026-10-21',
    changes: [
      'Recipe editor: tapping a step now opens one popup with the step text (editable) and its ingredient picker together, instead of a separate link button. Up/down arrows are back to their original spacing.',
    ],
  },
  {
    version: '1.34.1',
    date: '2026-10-21',
    changes: [
      'Recipe editor: moved step-ingredient picking out of an always-visible chip row and into a popup, opened by a button between each step\'s up/down arrows (shows how many ingredients are linked). Less clutter between steps.',
    ],
  },
  {
    version: '1.34.0',
    date: '2026-10-21',
    changes: [
      'Recipe editor: each step now has a row of ingredient chips under it. Tap the ingredients that step uses and Cook Mode shows exactly those under the step, with their amounts. Works on recipes you create, edit, or import.',
      'Until you tap one, a step keeps matching its ingredients from the step text like before (the chips show what it found). "Match from text" puts a step back on automatic.',
      'Deleting or moving a step, or deleting an ingredient, keeps every step pointing at the right ingredients.',
    ],
  },
  {
    version: '1.33.3',
    date: '2026-10-21',
    changes: [
      'Login/signup: added a show/hide toggle (eye icon) to the password and confirm-password fields.',
    ],
  },
  {
    version: '1.33.2',
    date: '2026-10-21',
    changes: [
      'List view: moved the heart off the title row and above the time, and it now always shows (cream outline, lighter cream fill when not liked) so a liked row and an unliked row line up exactly the same.',
    ],
  },
  {
    version: '1.33.1',
    date: '2026-10-21',
    changes: [
      'List view: removed the category pills from each recipe row so the title has the full width of the row. Wrapping to 2 lines alone wasn\'t enough room for a longer title — this is the actual fix.',
    ],
  },
  {
    version: '1.33.0',
    date: '2026-10-19',
    changes: [
      'A friend\'s pantry now opens on just their recipes. The Remove button and their friends list moved into a menu: tap the three lines at the top right, then pick See their friends or Remove.',
      'Remove still asks "Remove this friend?" before doing anything, and their friends list works the same as before (Add, Requested, Accept, Friends).',
    ],
  },
  {
    version: '1.32.3',
    date: '2026-10-19',
    changes: [
      'Cups now start at 1/4 cup instead of 1/2: an amount that really is about 1/4 or 1/3 cup shows in cups (2 oz of butter is 1/4 cup, 2.4 oz of sugar is 1/3 cup). It only switches when the cup reading is within a teaspoon of the real amount, so 1.5 fl oz still shows as exactly 3 tbsp instead of a too-big 1/4 cup.',
    ],
  },
  {
    version: '1.32.2',
    date: '2026-10-19',
    changes: [
      'Older recipes that list a liquid in plain "oz" (milk, buttermilk, broth, stock, water, juice, oil, cream, half and half, wine, vinegar) now treat it as fluid ounces, so 8 oz of milk shows as 1 cup and you can switch it to tbsp, tsp, fl oz or ml. Nothing in the recipe is changed or re-saved.',
      'Things that only sound like a liquid (cream cheese, sour cream, condensed milk, milk chocolate, tuna in oil) stay in weight.',
    ],
  },
  {
    version: '1.32.1',
    date: '2026-10-19',
    changes: [
      'Cups now round to the nearest quarter or third (1/4, 1/3, 1/2, 2/3, 3/4) instead of the nearest half, so 6 oz of butter shows as 3/4 cup instead of 12 tbsp. Anything half a cup or more defaults to cups; smaller amounts still show in tablespoons or teaspoons, rounded to the nearest half as before.',
    ],
  },
  {
    version: '1.32.0',
    date: '2026-10-19',
    changes: [
      'Ingredients measured by weight in ounces or grams (butter, flour, sugar, brown sugar, baking soda, baking powder, salt, cocoa, oats, vanilla, molasses, honey and other common baking staples) now show in cups, tablespoons or teaspoons by default, rounded to the nearest half. Tap the unit to switch back to oz, lb, g or kg.',
      'Works on every recipe you already have, no re-import needed. Ingredients Pantry can\'t convert reliably (fruit, meat, kosher salt, which weighs twice as much in one brand as another) stay in weight.',
    ],
  },
  {
    version: '1.31.1',
    date: '2026-10-19',
    changes: [
      'Recipe import now tells liquid ingredients (milk, broth, oil, water, etc.) apart from weighed ones, so imported liquids come in as fluid ounces and show in cups/tablespoons/teaspoons by default, like solid ounces already stay in oz/lb.',
    ],
  },
  {
    version: '1.31.0',
    date: '2026-10-19',
    changes: [
      'Recipe PDFs now come in two sizes. In the PDF preview, pick Full page (the same sheet as before) or Index card, a real 4x6 inch recipe card you can print and keep in a recipe box.',
      'The index card keeps the same look: title, serves/prep/cook, ingredients and numbered steps, sized to fit the card. A long recipe carries on onto a second or third card instead of getting cut off or shrunk.',
      'Full page is still the default, and switching back and forth is instant once each size has been made.',
    ],
  },
  {
    version: '1.30.0',
    date: '2026-10-19',
    changes: [
      'New Cook tab in the bottom bar, next to Grocery. Tap it to jump straight into Cook Mode for the recipe you opened last, so you never have to search for what you were just cooking.',
      'If you haven\'t opened a recipe yet, Cook picks the one you hearted most recently. With no recipes at all it shows a short note and an Add a recipe button.',
      'Exit Cook Mode works the same as always: the recipe stays on screen and the tab bar comes back.',
    ],
  },
  {
    version: '1.29.0',
    date: '2026-10-19',
    changes: [
      'Opening a friend\'s pantry now also shows who they are friends with, under their recipes. Tap Add next to anyone you don\'t know yet to send them a friend request.',
      'People you are already friends with show as Friends, people you already sent a request to show as Requested, and anyone who already asked you shows an Accept button, so a request never goes out twice.',
    ],
  },
  {
    version: '1.28.0',
    date: '2026-10-19',
    changes: [
      'The Friends tab now shows a small number when someone has sent you a friend request, so you can see it from any screen without opening Friends. It shows 9+ past nine, updates the moment a request comes in, and goes away once you accept or decline them all.',
    ],
  },
  {
    version: '1.27.0',
    date: '2026-10-19',
    changes: [
      'Pantry and All Recipes are now one screen. My Pantry shows every recipe you have, grouped by category, with the ones you have hearted at the top of each category.',
      'Each category shows up to 4 recipes you haven\'t hearted yet, with a See all button for the rest. Search shows every match. Sort, the grid/list switch and the category chips work across the whole screen.',
      'A recipe in more than one category shows up once, under its first category.',
      'The bottom bar is down to three tabs: Grocery, Pantry and Friends. The separate Recipes tab is gone.',
    ],
  },
  {
    version: '1.26.1',
    date: '2026-10-19',
    changes: [
      'Ingredient rows show the unit right next to the amount instead of after the name, so the quantity reads at a glance. Dropped the redundant converted-amount note that used to repeat next to the ingredient name.',
    ],
  },
  {
    version: '1.26.0',
    date: '2026-10-19',
    changes: [
      'Recipe PDF is now a clean index card: no photo, just the title, a slim Serves/Prep/Cook line, Ingredients, numbered Method and, for imported recipes, the site it came from.',
      'Imported recipes now remember where they came from. An Original button at the bottom of the recipe opens the page or video it was imported from. Recipes imported before this update, or written from scratch, don\'t show it.',
      'Cook Mode shows the exact amounts each step needs right under that step, following your servings and units.',
      'Cook Mode: the Prev/Next bar now sits right at the bottom of the screen instead of floating above an empty gap.',
      'Ingredients measured in fluid ounces now show in cups, tablespoons or teaspoons by default, rounded to the nearest half. You can still switch back to fl oz.',
      'The highlight on the selected bottom tab is now a rounded square that covers the whole icon and label.',
    ],
  },
  {
    version: '1.25.1',
    date: '2026-10-17',
    changes: [
      'PDF preview: the Close and Share buttons now sit right at the bottom of the screen on iPhone, with no empty strip underneath them.',
    ],
  },
  {
    version: '1.25.0',
    date: '2026-10-17',
    changes: [
      'Sharing a recipe as a PDF now shows you the PDF first. Tap the share icon, look over every page, then tap Share to send it or Close to back out.',
    ],
  },
  {
    version: '1.24.0',
    date: '2026-10-17',
    changes: [
      'Recipe PDF: the recipe now reads in one continuous order, like a magazine. Ingredients run down the left column and carry on into the right column if they need to, Method starts in the next free column once Ingredients are done, and anything left over continues at the top left of the next page.',
      'Recipe PDF: Serves, Prep, Cook and Total now sit in one slim line under the title instead of a tall row of icons, leaving more of the page for the recipe.',
    ],
  },
  {
    version: '1.23.0',
    date: '2026-10-17',
    changes: [
      'What Can I Make? now puts the best match first by percentage, so a recipe you have 4 of 4 ingredients for beats one you have 5 of 20 for. A new toggle lets you switch to sorting by most ingredients instead.',
      'Fixed: the same recipe no longer shows up several times under From your friends when more than one friend has a copy of it.',
    ],
  },
  {
    version: '1.22.2',
    date: '2026-10-17',
    changes: [
      'Recipe PDF: the photo now sits at the top, just above the ingredients, and the "From the Kitchen Of" note box is gone.',
      'Fixed: text in the recipe PDF sat slightly lower than intended, which could cut a line in half at a page break on long recipes.',
    ],
  },
  {
    version: '1.22.1',
    date: '2026-10-17',
    changes: [
      'Fixed: the recipe photo now shows up in the shared PDF.',
      'Long recipes now continue onto a second (or third) standard-size page instead of being squeezed onto one tall page. Steps are never split across a page break.',
    ],
  },
  {
    version: '1.22.0',
    date: '2026-10-17',
    changes: [
      'Recipes can now be shared as a nicely formatted PDF \u2014 tap the share icon on any recipe. The PDF uses the servings and units you have dialed in, and opens straight in your share sheet so you can text, email, or save it.',
    ],
  },
  {
    version: '1.21.4',
    date: '2026-10-16',
    changes: [
      'Fixed: a video import could convert "1 stick of butter" to 1/4 cup instead of the correct 1/2 cup.',
    ],
  },
  {
    version: '1.21.3',
    date: '2026-10-15',
    changes: [
      'When a recipe site blocks automatic import, the app now explains why and suggests alternatives — find a printable/PDF version and use the File tab, or paste the recipe text — instead of showing a raw HTTP error code.',
    ],
  },
  {
    version: '1.21.2',
    date: '2026-09-28',
    changes: [
      'Skeleton loaders while data is loading on Recipes, Friends, Grocery List, Profile, and Recipe Detail — no more blank screens or plain "Loading…" text.',
    ],
  },
  {
    version: '1.21.1',
    date: '2026-09-26',
    changes: [
      'Creating an account now asks for your password twice, so a typo can\u2019t lock you out.',
    ],
  },
  {
    version: '1.21.0',
    date: '2026-09-24',
    changes: [
      'Friendships are now mutual: your private recipes are only visible to people you are friends with AND who are friends with you.',
      'Opening a friend\u2019s invite link makes you friends straight away, with nothing for them to tap. Adding someone from search now sends a request they have to accept.',
      'Removing a friend ends the friendship on both sides.',
    ],
  },
  {
    version: '1.20.1',
    date: '2026-09-23',
    changes: [
      'Fixed: a video picked from your camera roll for a BRAND NEW recipe was thrown away when you saved it (editing an existing recipe was fine). Videos now save on new recipes too.',
      'Security: nobody can wipe or edit your friends list any more \u2014 the only change another person can make to it is adding or removing themselves.',
      'Fixed: removing a friend only worked on your side; it now removes the friendship for both of you.',
      'Removed an unused server endpoint that would fetch any web address on request.',
    ],
  },
  {
    version: '1.20.0',
    date: '2026-09-23',
    changes: [
      'You can now choose how the bottom tab bar looks \u2014 frosted glass, a full-width rectangle box, solid white, charcoal, or just the icons with no bar at all. Profile \u2192 Tab bar. The bar also sits flush against the bottom edge.',
      'Tapping \u201cAdd to Grocery List\u201d on a recipe now takes you straight to your grocery list, and each item on the list links back to the recipe it came from.',
      'The Friends tab opens instantly: friends load in the background while you use the rest of the app, the list shows immediately from your last visit, and a friend\u2019s pantry is ready before you tap it.',
      'A small buzz of haptic feedback when you switch tabs, tick off a grocery item, or heart a recipe (Android).',
    ],
  },
  {
    version: '1.19.0',
    date: '2026-09-22',
    changes: [
      'Recipes can now include a short video from your camera roll, alongside or instead of a photo.',
    ],
  },
  {
    version: '1.18.1',
    date: '2026-09-19',
    changes: [
      'The bottom tab bar sits lower on the screen and the + button is smaller, leaving more room for your recipes.',
    ],
  },
  {
    version: '1.18.0',
    date: '2026-09-19',
    changes: [
      'Recipe photos that come from a web link are now saved as our own copy at full quality, so they will not disappear if the original link breaks. Older recipes update the next time you open them.',
    ],
  },
  {
    version: '1.17.5',
    date: '2026-09-19',
    changes: [
      'The Help tour now fits on one screen with no scrolling.',
    ],
  },
  {
    version: '1.17.4',
    date: '2026-09-19',
    changes: [
      'Fixed a crash (Something went wrong screen) on screens that show recipe cards.',
    ],
  },
  {
    version: '1.17.2',
    date: '2026-09-19',
    changes: [
      'The Pantry tab icon now matches the app icon.',
      'Friends: Share and Copy link are now one slim row under the search bar instead of a big card.',
    ],
  },
  {
    version: '1.17.1',
    date: '2026-09-19',
    changes: [
      'Recipe photos that failed to show (blocked by the source site, http links, odd link formats) now load, and if one truly cannot load you see the category icon instead of a blank box.',
    ],
  },
  {
    version: '1.17.0',
    date: '2026-09-16',
    changes: [
      'Every icon in the app now comes from one consistent icon set (Lucide) — tabs, buttons, checkmarks, close and back arrows, the heart, and the no-photo category placeholders — and the last emoji are gone. The app\u2019s home-screen icon is unchanged.',
    ],
  },
  {
    version: '1.16.1',
    date: '2026-09-14',
    changes: [
      'The tab you tap now does a quick little jiggle as the pill slides over to it.',
    ],
  },
  {
    version: '1.16.0',
    date: '2026-09-14',
    changes: [
      'The bottom tab bar now has a peach pill that slides smoothly to whichever tab you tap, instead of the highlight just jumping.',
    ],
  },
  {
    version: '1.15.0',
    date: '2026-09-13',
    changes: [
      'Closing anything now takes you back to the exact screen you came from — back from a recipe, cancelling or saving in the editor, deleting a recipe, and leaving Profile all return to where you were.',
      'Going back puts you at the same spot you had scrolled to, not the top of the list.',
      'A friend\u2019s pantry stays open when you open one of their recipes and come back.',
      'Profile now has a back button.',
    ],
  },
  {
    version: '1.14.0',
    date: '2026-09-13',
    changes: [
      'The import progress bar now tracks the real work — actual download and transcription progress, plus a time estimate that learns from how long recent imports took — instead of a fixed guess.',
      'Recipes imported from a video (YouTube, TikTok, Instagram, Facebook) now use the video\u2019s thumbnail as the recipe photo.',
      'A friend\u2019s pantry no longer gets cut off at the top or bottom on any phone, and the back button now sits cleanly at the top-left and stays there as you scroll.',
    ],
  },
  {
    version: '1.13.1',
    date: '2026-09-12',
    changes: [
      'Cleaner imports: ingredient names no longer carry store/brand/price clutter, and instruction steps strip out video-transcript noise (background-music tags, timestamps, "like and subscribe," filler words) instead of leaving it in the recipe.',
    ],
  },
  {
    version: '1.13.0',
    date: '2026-09-12',
    changes: [
      'Recipe-URL imports now fetch through the same reliable route video links already use, so a slow site can’t get cut off partway through — with the same progress bar and ETA.',
    ],
  },
  {
    version: '1.12.0',
    date: '2026-09-12',
    changes: [
      'Fixed: buttons could get stuck looking pressed/darker after a tap and stay that way until you tapped something else — a known mobile-browser quirk, now fixed app-wide.',
      'Every confirmation popup (delete recipe, remove friend, discard changes, clear grocery list) is now a Pantry-styled popup instead of the browser’s plain gray one.',
    ],
  },
  {
    version: '1.11.3',
    date: '2026-09-12',
    changes: [
      'Fixed: video import could wrongly say a link "took too long to load" even though it was still working — reading a video’s details is now a background check-in instead of one long wait.',
      'TikTok, Instagram, and Facebook links now get the same reliable video-reading path YouTube already had.',
      'Video import now shows a real progress bar with an estimated time remaining instead of a static "this can take a minute or two" message.',
    ],
  },
  {
    version: '1.11.2',
    date: '2026-09-12',
    changes: [
      'Fixed: importing from a YouTube link could get blocked by YouTube’s "confirm you’re not a bot" page. Reading a video’s title/description now happens the same reliable way the deeper video-reading fallback already did.',
    ],
  },
  {
    version: '1.11.1',
    date: '2026-09-12',
    changes: [
      'The "read the video itself" fallback no longer holds one long request open — it checks in a few times a second instead, so it can’t get cut off partway through a longer video.',
    ],
  },
  {
    version: '1.11.0',
    date: '2026-09-12',
    changes: [
      'When a video’s description doesn’t have the recipe, you can now have Pantry actually watch and listen to the video itself to build the recipe — a slower fallback (about a minute), not the default.',
    ],
  },
  {
    version: '1.10.3',
    date: '2026-09-10',
    changes: [
      'Saving an edited recipe now returns you to the screen you opened it from, instead of stranding you on the recipe page.',
      'The Save button now lives in a banner pinned to the top of the recipe editor, so it stays reachable no matter how far you’ve scrolled.',
      'A friend’s pantry now has a floating Back button that follows you as you scroll, not just the one at the very top.',
      'Cook Mode now hides the bottom tab bar — only Prev/Next are shown — until you exit.',
    ],
  },
  {
    version: '1.10.2',
    date: '2026-08-10',
    changes: [
      'Scrolling inside a friend’s pantry no longer scrolls the page behind it — the same fix applies to the import sheet and the help tour.',
    ],
  },
  {
    version: '1.10.1',
    date: '2026-08-09',
    changes: [
      'Unselected category buttons no longer look like they vanished — they stay as clear white chips until you pick them.',
      'The add-recipe menu now opens in the middle of the screen instead of appearing off to the right and jumping into place.',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-08-08',
    changes: [
      'YouTube imports now read the video’s own title and description instead of scraping the page, so recipes written in the description come through much more cleanly.',
      'When a YouTube recipe is only spoken aloud, Pantry now says so and points you to the video’s “Show transcript” button to paste in — and it tells you plainly when a video is private or unavailable.',
      'Adding a photo no longer freezes the screen while the image is being prepared, and repeat photos are much faster.',
    ],
  },
  {
    version: '1.9.1',
    date: '2026-08-02',
    changes: [
      'Fixed: adding a photo to a recipe could hang on “Uploading…” and never finish, most often on Android. Photos now open using far less memory, every step gives up rather than hanging, and you get a clear reason if one can’t be used.',
      'Portrait photos taken on a phone no longer appear sideways.',
      'The starter recipes in a new account are now credited to Pantry rather than to you.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-08-02',
    changes: [
      'Import a recipe straight from a PDF or Word document — the Photo tab is now “File” and takes photos, PDFs, and .docx files.',
      'Scanned and photographed PDFs work too, not just digital ones.',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-08-02',
    changes: [
      'On a recipe, you can now change an ingredient’s unit — the amount converts to match (e.g. 1 cup → 16 tbsp). The unit picker sits at the end of the row, clear of the amount, so it’s never a mis-tap.',
      'Ingredient amounts can now be cleared completely and retyped from scratch, and accept fractions like 1/2.',
      'Cleaner imports: weights now come in as oz/lb instead of grams where sensible, and ingredient names are tidied up — prices, store/brand clutter, and other shopping noise are stripped out.',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-06-18',
    changes: [
      'New floating toolbar with a big + in the middle — add a recipe from any screen.',
      'First-time tour of the app, plus a “?” button on your Pantry to see it again anytime.',
      'Ingredient quantities now accept fractions (½, 1/2, 1 1/2).',
      'Prep and cook time fields can be cleared and retyped freely.',
      'Saving a brand-new recipe now takes you back to your library.',
      'The back arrow on a recipe returns you to where you opened it from.',
      'List view now shows a thumbnail next to each recipe.',
      'Your Profile is now reached from the top-right of the Friends screen.',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-06-14',
    changes: [
      'A warm visual refresh: a new cookbook-style heading font (Fraunces), refined colors, and more polish throughout.',
      'A distinct action color so the main button on each screen clearly stands out.',
      'Category placeholders are now tasteful food icons instead of emoji.',
      'Accessibility upgrades: clear keyboard focus, bigger tap targets, and reduced-motion support.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-06-14',
    changes: [
      'Recipes can now belong to several categories at once (e.g. Snacks and Lunch).',
      'Filter by multiple categories at once on Pantry and All Recipes, and sort your Pantry by newest, A–Z, or cook time.',
      'Recipe photos and profile avatars can be uploaded from your camera roll (stored in the cloud, with a safe fallback).',
      'Friend search is now case-insensitive.',
      'Add a quantity and unit when adding grocery items by hand.',
      '“What Can I Make?” now also suggests your friends’ recipes, with one-tap Copy to Pantry.',
      'More resilient: a friendly recovery screen instead of a blank page if anything ever crashes, plus tighter image handling and visual polish.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-06-12',
    changes: [
      'Share a recipe link (Instagram, TikTok, YouTube…) straight into Pantry — it opens the importer and parses it for you.',
      'Imports now clearly tell you when a recipe couldn’t be built (and why) instead of failing silently or hanging.',
      'Imports can no longer create half-empty recipes — a recipe needs a title, ingredients, and steps to be saved.',
      'Every import step now times out, so the app never gets stuck on “Working…”.',
    ],
  },
  {
    version: '1.3.3',
    date: '2026-06-11',
    changes: [
      'Cook Mode now has an Exit button pinned to the top of the screen.',
    ],
  },
  {
    version: '1.3.2',
    date: '2026-06-11',
    changes: [
      'Cook Mode now auto-centers each step on screen as you move through the recipe.',
      'The Prev/Next step controls now sit above the bottom tab bar instead of behind it.',
    ],
  },
  {
    version: '1.3.1',
    date: '2026-06-10',
    changes: [
      'Fixed for real: importing by pasted text or photo no longer ever blanks the screen — every imported recipe is normalized to a safe shape before it opens in the editor.',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-06-09',
    changes: [
      'Fixed: importing a recipe by pasted text or photo no longer fails to a blank screen.',
      'Ingredient units are now abbreviated (tbsp, tsp, oz…) so long names no longer overlap.',
      'Grocery list now merges duplicate ingredients, even across different unit spellings.',
      "A friend's profile now shows their full pantry with a one-tap “Copy to Pantry”.",
    ],
  },
  {
    version: '1.2.0',
    date: '2026-06-08',
    changes: [
      'Simpler pantry cupboard icon, and a matching new app icon on your home screen.',
      'Category emojis are back on recipe cards and detail pages.',
      'Fixed: creating a recipe now leaves the editor and prevents accidental duplicates.',
      'Fixed: deleting a recipe now returns you to the main page.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-06-08',
    changes: [
      'New monochrome (greyish-black) icon set across the app — including a redesigned pantry-shelf tab icon — and emojis removed from tab headers.',
      'Pantry view toggle moved to its own section above the categories.',
      'Added a "Sauces & Dressings" category.',
      'Recipes can now be deleted from the recipe page.',
      'More reliable URL import (reads JSON-LD + full page), plus a new Video import tab.',
      'Recipe photos can be chosen from your camera roll.',
      'The "Add to Pantry?" prompt now uses the pantry icon.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-06-08',
    changes: [
      'Secure cloud deploy on Vercel — the AI recipe import now runs server-side, so the API key is never exposed.',
      'iPhone-ready layout: Dynamic Island spacing at the top, safe-area room under the tab bar, and pinch-zoom disabled.',
      'New line-style tab icons (no emojis) and a symmetric heart. Grocery moved to the left, Pantry centered.',
      'Pantry now has a grid/list toggle — list view shows title, time, and category.',
      'Invite friends with a shareable link.',
      'Export all your recipes to a formatted Excel file from Profile.',
    ],
  },
]
