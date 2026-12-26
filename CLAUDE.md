# Lightreader — working notes

**Sunrise, sunset, day length and twilight for a postcode.** A sister tool to
Clockmaker and Backtimer (`JohnBaish/clockwheel`), Flowcharter
(`JohnBaish/flowcharter`) and Hindcaster (`JohnBaish/hindcaster`), for
`lightreader.baish.net` (to be confirmed).

Read these first, in this order:

1. `SPEC.md`: John's spec, drafted with him in a Claude chat on 27 October
   2026. It is his document; record agreed changes in it, but don't reword it.
2. `PLAN.md`: the staged build and the open questions. Work one stage at a
   time, on its branch.
3. `HOUSE-STYLE.md`: the shared look and ways of working. Copied from
   clockwheel on 2026-11-17 (commit `ba9c802`).
   Clockwheel holds the master copy; if it has changed, re-copy it and note
   that here. The same goes for `SEO-HANDOVER.md` and
   `.claude/skills/fresh-look/`.
4. `design/mockups/`: the four mock-ups from the chat, as John uploaded them
   (renamed only). `top-of-page.html` option B (the sky ribbon),
   `compare.html` option C, `year-tables.html` C then B, and
   `your-times.html` option B were chosen. They load fonts from Google; the
   site itself self-hosts them, as the other tools do.

Key points:

- John is not a developer. Explain plainly and briefly, say what he needs to
  do, and use British spelling. He decides the wording.
- Agree before building anything significant. Show rendered previews before
  wiring anything in.
- Build on a branch and merge to `main` only when John says so.
- Check in a real browser at 1200px, and at 390px with touch emulation, and
  say what couldn't be checked.
- **No made-up figures**, including in examples and mock-ups (SPEC §2).
- **Nothing is sent:** every calculation runs in the browser, and the
  postcode lookup uses bundled data.
- The repo is **public** (John, 27 October: to avoid the limits that come
  with a private repo). It holds no one else's raw data, unlike Hindcaster.
- Add a dated entry below for every change.
- **Project tracker:** when something significant changes (a stage finished, a decision made, something goes live or is parked), update this project's file and its line in `INDEX.md` in `JohnBaish/baish.net-directory`, following that repo's README, straight to its `main` (John's standing permission, even when this session was given its own branch). Before committing there, run `node site/check-tracker.mjs` in that repo and fix anything it lists.

## Layout

- **The page** (Vite + React + TypeScript): `src/App.tsx` (header with the postcode pill,
  Today, the sky ribbon, the sentence groups, "About these figures", the footer; the last
  postcode in `localStorage`, key `lightreader.postcode`), `src/components/` (`SkyRibbon`,
  `Sentences`, `PostcodeBox`, `About`, `LightAt`, `Compare`). The sentences and "Is it
  light at…?" are worked out in a worker that stays running (`src/lib/sentences.worker.ts`,
  `src/lib/useSky.ts`) so today and the ribbon show at once; the times are kept in
  `localStorage`, key `lightreader.times` (`src/lib/times.ts`).
- **The figures:** `src/lib/sun.ts` (Astronomy Engine; twilight times worked out only when
  read), `bands.ts`, `format.ts`, `year.ts`, `ribbon.ts` (the next 24 hours and where its
  labels go, and Compare's midnight-to-midnight days), `headline.ts` (the top card),
  `lightAtYear.ts` (each time's year strip), `compare.ts` (reading the Compare box with
  chrono-node, and its sentences), `postcode.ts` (the bundled list, `src/data/outcodes.json`), `ukPlaces.ts`
  (`src/data/ukPlaces.json`), `src/lib/sentences/` (every group in SPEC §6).
- **Checks:** `npm run check` (figures, sentences, page), `npm run build`, `npm run lint`.
- **Sheets for John:** `npm run figures-sheet`, `npm run sentence-sheet [<html>]`,
  `npm run compare-metno [<cache>]` (needs `NODE_USE_ENV_PROXY=1` here).
- **Data builds:** `npm run outcodes <Hindcaster's data/outcodes.json>`,
  `npm run uk-places <OS Open Names Data folder>`.

## Log

### December 20th 2026: "Use my location": mock-ups for John (branch `claude/sleepy-hamilton-kzv5x7`, not merged; Claude Code)

**John** asked for "Use my location" beside the postcode box, and agreed the approach: the nearest postcode district,
found on the device; only the district kept, never the position; a message outside England or when not allowed.
**Found while testing:** a distance limit alone can't work. Kielder is 23.5 km from its district centre (NE48), but Cardiff
is 21 km from Weston-super-Mare's, so no limit lets in one and keeps out the other. So places in Wales or Scotland are refused
using the countries' outlines: ONS "Countries (December 2023) Boundaries UK BUC" (downloaded today; Open Government Licence,
credit line to confirm), kept only near England and simplified to about a kilometre (`src/data/border.json`, 17 KB, 5.6 KB
compressed, loaded only when the button is tapped). Anywhere else over 35 km from a district centre (at sea, abroad) is refused
too: Lundy is 34.8 km from Bideford's, Calais 44.3 km from Dover's. Tested: Caversham → RG4; Kielder, Alwinton, Cross Fell,
Princetown, Holy Island, St Agnes, Longtown, Cornhill-on-Tweed, 19 km off Brighton → their nearest district; Cardiff, Monmouth,
Wrexham, Knighton, Hay-on-Wye (town), Gretna, Coldstream, Edinburgh → refused as Wales or Scotland; Calais, Douglas → refused.
Chepstow (right on the border) comes out as Thornbury (BS35): places within about a kilometre of the border may land either side.
**What:** `src/lib/locate.ts` (`placeFor()`, `devicePosition()`; a rough, quick fix, up to 15 seconds); in `PostcodeBox.tsx`, "or
[Use my location]" under the box (44px on a phone), "Finding your location…" while waiting, then it chooses the district exactly as
typing would, or shows one of the messages; the note under the box now ends "nothing you type, and no location, is sent anywhere by
Lightreader." All wording drafts. Pictures `design/previews/use-my-location-2026-12-20/` (`sheet-*.png`: button, Wales, outside
England, not allowed, found; phone 390px with touch and computer 1200px, light and dark), script `shot.cjs`. **Checked:** tsc,
lint, build; Chromium with a faked position: each message as above, only `lightreader.postcode` stored (RG4), no errors, no sideways
scroll. **Couldn't check:** a real phone's permission prompt, or the Home Screen version. **Still to do once agreed:** the spec, the
opening page's "How do I use Lightreader?", "About these figures", the footer and the credit line; a build script for the outlines.
**Then (same day), John:** use the other sites' location picture. The button now has Trainchecker's "locate" target (Lucide's
drawing at stroke width 2.75, from its `Icon.tsx`) instead of an arrow. Pictures refreshed; tsc, lint, build; no errors.

### December 26th 2026: "Use my location" in the opening page's help and "About these figures" (branch `claude/sleepy-hamilton-kzv5x7`, not merged; Claude Code)

**John** agreed all three drafts. `OpeningAbout.tsx`: "Type a postcode, or use your location, and Lightreader shows…";
step 1 adds "Or tap “Use my location”, and Lightreader will find your postcode district for you."; the closing line adds
", and if you use your location, only the postcode district it finds is kept." `About.tsx`: "If you use your location,
Lightreader uses the nearest postcode district." after the Astronomy Engine sentence. **Verified:** tsc, lint, checks
(14 + 18 + 16), build; Chromium at 390px with touch and 1200px, light and dark: the wording as above, no errors, no sideways
scroll. Pictures `design/previews/use-my-location-2026-12-20/wording/`.

### December 20th 2026: "Use my location" live (branch `claude/sleepy-hamilton-kzv5x7`, merged the same day; Claude Code)

**John:** "No changes to the wording. Please merge to Main." Before merging: `devicePosition()` moved to
`src/lib/devicePosition.ts` so the checks (run in Node) can load `locate.ts`; the outlines are imported
as JSON explicitly; a check of `placeFor` (Caversham, Kielder, Holy Island, Longtown found; Cardiff,
Monmouth, Wrexham, Gretna, Edinburgh refused by country; Calais, Douglas refused as far away); the footer
gains the ONS credit, "Country outlines for "Use my location": Source: Office for National Statistics
licensed under the Open Government Licence v.3.0." (ONS's usual wording; John to change if he likes);
SPEC §1 annotated. **Verified:** tsc, lint, checks (14 + 18 + 16), build; Chromium at 390px with touch
and 1200px, faked positions: RG4 chosen and only the district stored, the Wales and outside-England
messages, the credit shown, no errors, no sideways scroll. **Not done:** the opening page's "How do I use
Lightreader?" and "About these figures" don't mention the button yet (new wording for John); a build
script for `border.json` (made by a one-off script from the ONS download). **Couldn't check:** a real
phone's permission prompt, or the Home Screen version.

### December 19th 2026: phone ribbon labels kept level with their dashes: mock-ups (branch `claude/sleepy-hamilton-kzv5x7`, not merged; Claude Code)

**John** (from his iPhone at 06:34): with 8 minutes of very dark left, the phone ribbon's labels are pushed down a line
each (`spreadLabels`), so "06:42 Dark" sits beside the 07:26 dash. It happens whenever the next change is less than about 40
minutes away. A mock-up switch in `SkyRibbon.tsx`, phone only: `?ribbon=stretch` stretches the stage we're in now
just enough for the first change's label to sit level with its dash, only when a label would otherwise be nearer
another dash than its own (John's rule); the rest stays to scale. `?ribbon=lines` keeps the scale and joins each moved label to its
dash with an angled line (`.ribbon-vlead`). Pictures in `design/previews/ribbon-labels-2026-12-19/` (each picture shows the page as it is now,
stretched, then with lines, for Caversham at 06:34 and 15:40 on December 19th and 21:05 on June 21st 2027, light and dark, 390px with touch),
script `shot.cjs`. Checked: tsc, lint, build; no errors, no sideways scroll. Waiting for John's choice; the switch to be removed once he chooses.
**Round 2 (same day), John:** the angled lines hinder reading, and stretching misleads unless marked. Three more, same
times (`round2/`, each picture: now, pointer, hatch, dashed): `?ribbon=pointer` (his idea) keeps the strip to scale but starts it
lower, with one angled line from its top up to "Now"; `?ribbon=hatch` stretches as before with the added part hatched;
`?ribbon=dashed` outlines the stretched block. Checked as before.
**Round 3 (same day), John:** the first stretched version plus one angled line from "Now" down to where now really falls
in the stretched block (`?ribbon=stretchline`), and a variant with the part above now faded (`?ribbon=stretchfade`).
`round3/`, each picture: now, stretched, stretched with line, with line and fade. Checked as before.
**Built and live (same day), John:** the third (stretched with the line), not the fade, which looked like a different stage of
light. Mock-up switch removed. `openingStretch()` in `ribbon.ts`: when the first change's dash is less than a line (21px)
below the top, the stage we're in is drawn taller by enough for its label to sit level with it (room added above "now",
the rest to scale); `SkyRibbon.tsx` draws the angled line (`.ribbon-vlead`) from the "Now" words down to where now is.
A first draft also stretched when labels drifted further down (stages shorter than a line, e.g. March evenings), which
a stretch at the top can't fix; narrowed to the first change only. Midday ("12:01 Sun highest" a minute after "Now")
is covered too. Computer unchanged. **Verified:** tsc, lint, checks (14 + 18 + 15, new cases for `openingStretch`),
build; Chromium at 390px with touch, light and dark, December 19th at 05:50, 06:34, 10:00, 12:00 and 15:40, June 21st
2027 at 21:05 and March 20th 2027 at 17:30: the line only where wanted, the first four labels level with their dashes
(summer within 5px; March's later labels drift as before), the fold opening and closing; at 1200px no line; no errors,
no sideways scroll. Pictures `final/`. **Couldn't check:** a real phone over time (John will, live).
Merged to `main` at John's word; Vercel's production build completed. The branch was then deleted with "Delete merged branches" (trial run, then the real run); `main` is the only branch.
**Round 4 (same day, branch `claude/sleepy-hamilton-kzv5x7`, not merged), John:** on March 20th 2027 at 17:30 the
labels further down still drift onto the wrong dashes (spring and autumn twilight stages are 34 to 41 minutes, 16 to 20px, less
than a line); keep the stages in proportion and try angled lines. Mock-up switch: `?ribbon=lines` (labels as now, an angled line
only for a label more than half a line from its dash) and `?ribbon=centre` (`centreLabels()` in `ribbon.ts`: each crowded run
centred on its dashes, some labels above their dash and some below, lines only where still needed; the opening run gets a
little more room above "now" to centre too). `round4/`, each picture: now, lines, centre; March 20th at 17:30 and March 21st at 03:45,
December 19th at 06:34, June 21st at 21:05, light and dark, 390px with touch. Checks 14 + 18 + 15, tsc, lint, build; no
errors, no sideways scroll. Waiting for John's choice.
**Option B built and live (same day), John:** "go with option B … merge straight to Main". Mock-up switch removed; the phone ribbon
always uses `centreLabels()` (replacing `spreadLabels`, now gone): each crowded run of labels centred on its dashes, "Now" keeping
the first line; when the top is stretched, a little more room above now so the first run can centre; an angled line only for a
label still more than half a line from its dash. Computer unchanged. **Verified:** tsc, lint, checks (14 + 18 + 15; `centreLabels`
cases in place of `spreadLabels`), build; Chromium at 390px with touch, light and dark, March 20th 2027 17:30, March 21st 03:45,
December 19th 06:34, 10:00 and 12:00, June 21st 2027 21:05: every label level with its dash, no errors, no sideways scroll; at 1200px
the computer ribbon as before. Pictures `final-b/`. **Couldn't check:** a real phone over time. Merged to `main`.

### November 29th 2026: "Getting light" and "Getting dark" in Day by day; live (branch `claude/half-light-lightreader-layout-0dtncw`, merged the same day; Claude Code)

**John:** the phone cards' "Half-light 07:05 – 16:39" read as if half-light lasted all day (the two times are when it
starts in the morning and ends in the evening). **Phone cards:** two rows, "Getting light 07:05 – 07:44" (half-light
starts to sunrise) and "Getting dark 16:00 – 16:39" (sunset to dark), daylight length on the right (John's idea and
look). Below 390px the spacing tightens so each row stays on one line; below 340px each label sits above its times.
**Computer table:** grouped headings, "Getting light" over "Starts" and "Sunrise", "Getting dark" over "Sunset" and
"Dark", then "Very dark" and "Daylight"; the six time columns are equal widths, with a narrow gap between groups.
Each group is tinted in its colour from the key (John chose option C of three, light and dark); in dark mode the very-dark
column uses a lighter violet, since the band colour is darker than the card. **Verified:** tsc, lint, `npm run check`,
build; Chromium at 1200px and 844×390, and 390, 375, 360 and 320px with touch, light and dark, RG4 and TD15 in June and
December: no errors, no sideways scroll, nothing spilling out of a card; "Print this month" is one A4 page with the
new headings. **Couldn't check:** a real phone. **Live** at John's word: `main` fast-forwarded, the new
build checked on lightreader.baish.net, and the branch deleted with "Delete merged branches" (trial run, then the
real run). Then, at John's word, `claude/adoring-davinci-drczxf` (Nightreader's early work, since moved to its own
repo, never merged here) deleted with the same job, trial run first; kept as the tag
`archive/claude/adoring-davinci-drczxf`. `main` is now the only branch.

### November 27th 2026: a Home Screen icon, short name and manifest; live (`main`; Claude Code)

A Home Screen icon (`public/apple-touch-icon.png`, drawn from the favicon, John's choice, made in clockwheel's `design/home-icons/`), the short name and a web app manifest (start "/"), so "Add to Home Screen" on an iPhone offers the short name and opens the front page (house style §7; tried first on Trainchecker). Checks and build clean. Not checked: a real iPhone.

### 2026-11-17 — words with a shared picture; the place in the address (branch `claude/happy-turing-3so1yn`, not merged)

**John** (after the share tests): every Share button sends a sentence, a link to the same place, and a title. His
wording: "The light in Caversham (RG4) over 24 hours from 09:46 on November 17th, from Lightreader.", "The year in light
for Caversham (RG4), from Lightreader." (", with May 20th marked" for a chosen day), "Pace of change in the day’s length
in Caversham (RG4), from Lightreader." (John, reworded the same day) Titles "Lightreader: Next 24 hours" and so on. `ShareWords`, `shareWords()`
and `deliver(…, words)` in `src/lib/shareImage.ts`; `monthDay()` in `format.ts`. **The place now goes in the address**
(`#RG4`, as Nightreader): a link opens on that place without changing the one the device remembers; anything else after
"#" is ignored (`hashDistrict`, `showInAddress` in `App.tsx`). **Checked:** tsc, lint, `npm run check` (15), build; in
Chromium as an iPhone 13, the share sheet replaced by a recorder: the words and links above for `#RG4`, a remembered RG1,
`#RG4` over a remembered RG1 (RG1 still remembered), and `#nonsense`; no errors. **Live** at John's word.

### 2026-11-17 — a share test page (branch `claude/happy-turing-3so1yn`, then live for an Android test)

**John:** find out what each app puts in the text box beside a shared picture. Every site's Share button sends only a
title (the card's heading), with no text or link. `public/share-test.html` is a stand-alone page (not linked from the
site, `noindex`): nine buttons sharing the same test picture (no real figures), each with a different mix of title, text
and link (`https://lightreader.baish.net/#RG4`, to see whether the part after "#" survives), numbered in the words so
the results can be read back. For John's iPhone, and an Android phone if a friend helps. **Checked:** the page in
Chromium at 1200px and 390px with touch: no errors, no sideways scroll (headless Chromium can't share, so the buttons
themselves weren't tried).
**John's iPhone results** (WhatsApp, Gmail, Messages): the text is used everywhere and the title nowhere; the
picture is always kept; a link sent separately gives Gmail the subject "Lightreader", Messages a preview card, and moves
"Save Image" under View More. **Made live** at John's word so a friend can test Android without a Vercel login
(tests 8 and 7). **Android results** (WhatsApp, Gmail): WhatsApp the same as iPhone for both; Gmail left the
subject empty for both. Recommendations unchanged. **Page removed** the same day.

### 2026-11-14 — dark mode colours: options 5 and 7 built and live (branch `dark-colours`, merged)

**John:** build 5 and 7 and make them live, with Claude's defaults (the chosen-day panel lighter than its card, as on
Riverwatcher). **What (`global.css`, one block at the end, dark mode on screen only):** the page `#24211e` (was `#2a2723`);
cards lifted with a shadow; the year card's chosen-day panel `#403b35` with a soft shadow, its links `#ea9862`; each "Is it light
at…?" time edged in today's light at that time (daylight `#d8b46e`, half-light `#c27a48`, dark `#a58ba0`, and very dark
`#9a86c4` and true night `#7d78c0` 7px wide), all at least 3:1 against the card. Small sunken pieces (the postcode pill, the time
chips, the day cards) keep the page colour, so they're a step darker too. Light mode and printing unchanged. **Verified:**
`tsc -b`, lint, checks, build; Chromium, a first visit and RG4, at 1200px, 390px and 844×390 with touch, light and dark: no
errors, no sideways scroll; the edges and panel looked at on a phone. **Couldn't check:** a real phone or Mac.

### 2026-11-14 — dark mode colour review: options 5 and 7 together, mocked up (design only, straight to `main`)

After Riverwatcher's review (its `design/previews/dark-review-2026-11-13/`), John asked to see the same pairing here: option 5, colour
tied to each item's state, and option 7, clearer layers (page `#24211e`, raised panels `#403b35`). Mock-ups by adding CSS in the browser
only to the built site (nothing in the app changed), dark mode, at 1200px and 390px with touch. Here: each "Is it light at…?" time edged in its light today (daylight gold, half-light orange, the darker three in lightened violets and thicker); option 7 as Riverwatcher's, with the year card's chosen-day panel a step lighter rather than darker. Heading bands across every sentence card were tried and dropped: they carried no meaning. New edge colours checked
at least 3:1 against the cards; text unchanged. Pictures (`now.png`, `opt57.png`), CSS and `shot.cjs` in
`design/previews/dark-review-2026-11-14/`. No errors, no sideways scroll. Waiting for John's choice.

### 2026-11-09 — the share buttons just under the charts (same branch, not merged)

**John:** in "The year in light" and "Pace of change" the button belongs immediately under the chart. It now follows the year
ribbon's key (before the chosen day's detail) and the pace chart (before its sentences). **Verified:** `tsc -b`, lint, checks,
build; Chromium at 1200px, 390px and 844×390 with touch, light and dark: buttons in place, copying and saving as before, a
chosen day kept after a tap inside the card and gone after one outside; no errors, no sideways scroll.

### 2026-11-09 — "Copy chart" / "Share chart" on three charts; tapping away from the year (branch `claude/amazing-albattani-t8s1nk`, not merged)

**John:** Refueller's and Riverwatcher's chart sharing for "Next 24 hours", "The year in light" (the ribbon only, not the
comparison under a chosen day) and "Pace of change"; and a click or tap away from the year card removes a chosen day's line.
**What:** `src/components/ShareButton.tsx` (from Riverwatcher), `src/lib/shareImage.ts` (`ribbonImage`, `yearImage`,
`paceImage`: each picture in the light colours, headed "LIGHTREADER" and the card's own heading, with the place, the dates
and the credit line; drafts for John: "From 14:15 on Monday November 9th: Light now, 2h 9m left."), `src/lib/tapAway.ts`
(listens for a real click, so a scroll or the hidden link that saves a picture doesn't count). Buttons under each chart
(`.share-row`), hidden in print. The year picture shows today's line and, if one is chosen, the chosen day's. **Verified:**
`tsc -b`, lint, checks, build; Chromium at 1200px, 390px and 844×390 with touch, light and dark (RG1): all three copied (pictures
read back) or saved; a chosen day stays after a tap inside the card or on its share button, and goes after a tap outside; no
errors, no sideways scroll. **Couldn't check:** a real phone's share sheet, Safari's clipboard.

### 2026-10-27 — spec read; mock-ups moved; plan drafted (branch `claude/nice-goodall-j1r6wu`)

**What:** moved John's four mock-ups from the top of the repo to
`design/mockups/` with plain names (`Lightreader Mockups (2).html` →
`top-of-page.html`, `Lightreader Compare.html` → `compare.html`,
`Lightreader Tables.html` → `year-tables.html`, `Lightreader Your Times.html`
→ `your-times.html`), with their contents unchanged. Copied `HOUSE-STYLE.md`,
`SEO-HANDOVER.md`, `.claude/skills/fresh-look/` and `.gitignore` from
Hindcaster. Wrote `PLAN.md` and this file. No app code yet.

**Checked (SPEC §11):**

- **Astronomy Engine** (npm `astronomy-engine` 2.1.19, MIT, published
  December 2023). `SearchRiseSet` finds when the *top* of the sun's disc
  reaches 34′ below the horizon (refraction), using the sun's true size on
  that date. At the sunset it finds, the centre is 0.835° below on 27 October
  and 0.837° below on 12 December, against the spec's 0.833°. That
  difference is less than a second of time, so the convention matches.
  `SearchAltitude` uses the centre without refraction, which is right for
  the 6°, 12° and 18° boundaries.
- **The spec's Reading examples:** for the RG1 district centre (from
  Hindcaster's `outcodes.json`, 51.4517° N, 0.9698° W, converted from the
  National Grid here), Astronomy Engine gives sunrise 06:48:22 and sunset
  16:46:21 today, half-light ending at 17:20:56, and sunset 15:54:58 on
  12 December. The spec gives 06:48:23 and 15:54:59, so it agrees to within
  a second. Today's headline is therefore "06:48", and daylight is 9h 58m
  (the spec's 06:49 and 9h 57m are Astral's figures).
- **chrono-node:** MIT licence. The latest version, 2.10.3, came out on
  12 October 2026. Pin an exact version that is at least two weeks old when
  stage 4 starts.
- **Postcode data:** Hindcaster's `data/outcodes.json` has 2,210 English
  postcode districts (at least half their postcodes in England). Each has its
  middle in National Grid metres and a place name, from OS Open Names, which
  covers what Lightreader needs. It needs converting to latitude and
  longitude. Its three credit lines (OS, Royal Mail, National Statistics)
  come with it.
- **Town data for directions:** OS Open Names (Open Government Licence) is
  the obvious source; it isn't built yet (PLAN stage 6).

**Couldn't be checked:** MET Norway's Sunrise 3.0 (`api.met.no` isn't an
allowed host here); the subdomain (John, in Vercel).

**For John:** the questions at the end of `PLAN.md`. Two come from the house
style: 24-hour times, and the dark-mode page colours.

### 2026-10-27 — John's answers; stage 1 built (branch `claude/nice-goodall-j1r6wu`)

**John decided:** Lightreader's 24-hour times ("06:49") are a deliberate
exception to the house style's "9.30am", like Clockmaker's ("we tried various
looks and this was the best"); dark mode uses Hindcaster's colours (house style
§2), not the spec's darker set; he allowed `api.met.no`; start stage 1. SPEC §4
updated to match. **To do in clockwheel when there's access:** add Lightreader
to the house style's list of 24-hour exceptions (§15).

**Branch:** stages 0 and 1 are both on this session's branch,
`claude/nice-goodall-j1r6wu` (the session can only push there), not on
`stage-1-figures` as PLAN first said.

**What:** Vite + React + TypeScript set up as Hindcaster's, with the same tool
versions (from its lock file) and `astronomy-engine` pinned at 2.1.19; the page
is a placeholder line until stage 3.
- `src/lib/sun.ts`: every event for a place and a UK day. A day's morning
  events are those between the solar midnight before its noon and the noon;
  its evening events run from the noon to the next solar midnight. So
  "tonight" stays with the evening it starts, even when true night begins
  after midnight in May. Missing events are `null` (rule E).
- `src/lib/bands.ts`: the five labels and `bandAt()`, from one timeline of
  changes, for everything that colours or answers "is it light".
- `src/lib/format.ts`: times (rounded on the instant, then read in UK time),
  dates, durations, the 16-point compass. `src/lib/year.ts`: six months either
  side, both ends included (366 days for today). Copied from Hindcaster:
  `ukTime.ts`, `words.ts`, `scripts/lib/grid.ts` (with a new `fromBritishGrid`).
- `scripts/build-outcodes.ts` (`npm run outcodes <Hindcaster's
  data/outcodes.json>`): `src/data/outcodes.json`, the 2,210 English districts
  as latitude, longitude and place (81 KB, 30 KB compressed), with the three
  credit lines.
- `scripts/check-figures.ts` (`npm run check`, 14 checks).
- `scripts/compare-metno.ts` (`npm run compare-metno [<cache folder>]`):
  `design/metno-comparison.md`. Node's `fetch` needs `NODE_USE_ENV_PROXY=1` in
  this container to use the proxy.
- `scripts/figures-sheet.ts` (`npm run figures-sheet`):
  `design/figures-sheet-2026-10-27.md`, every example in the spec recomputed.

**Found:**
- **MET Norway, all of 2027, six places from Penzance to Berwick (4,380
  times):** MET Norway drops the seconds rather than rounding (its times run
  from 62 seconds before ours to 3 after). Measured against that, our time
  falls outside its minute 114 times, by at most 3.3 seconds (Reading's
  sunrise on January 21st 2027). Directions agree to 0.02°; the compass word
  differs twice, both within 0.02° of the line between two points. Because we
  round and MET Norway doesn't, the page will often show a minute later than
  MET Norway's own figures. That's the agreed rounding, not an error.
- **The spec's examples:** 19 of 31 lines come out the same. The 12 that
  differ are mostly a minute either side, because the spec's examples came
  partly from Astral, for example: sunrise 06:48, not 06:49; 9h 58m of
  daylight; the shortest day 7h 50m; the latest sunrise 08:09 from December
  26th to January 4th; earliest sunset 15:55 from December 9th to 16th;
  "dark at 17:30 until Monday February 1st"; Christmas sunrise 08:08 and
  7h 51m.
- **No true night in Reading next summer: May 23rd to July 19th 2027**, not
  the spec's May 17th to July 22nd (Astral). Checked independently: the sun's
  lowest point on each night, found by stepping through the night every 30
  seconds, first fails to reach 18° below on May 23rd, and reaches it again on
  July 20th. That matches the textbook rule: no true night at 51.45° N while
  the sun's declination is above 20.55°.
- **Rule G in practice:** the darkest morning is a near-tie, December 31st
  (07:29:22) and January 1st (07:29:23), so both would be named; the latest
  sunrises, December 30th and 31st, are 0.012 seconds apart.
- The spec's "Sunday February 14th" was a Saturday in 2026.
- A whole year for one place takes about 0.3 seconds in Node here. To measure
  on a phone in stage 3; it may want working out a little at a time.

**Mistakes on the way:** a first draft of the clock-change check had guessed
times (07:44, 06:46) instead of computed ones (07:43, 06:45); caught by the
check itself and replaced with the real figures. `pkill -f` with the pattern in
its own command line stopped the calling shell, as Hindcaster's notes warn.
Nothing was lost.

**Verified:** `npm run build`, `npm run lint` (clean), `npm run check`
(14 passed). No screen to check in a browser yet.
**Couldn't be checked:** Lerwick and Aberdeen's figures (their fixed points
wait for PLAN question 7); twilight times against an outside source (MET
Norway gives none).

### 2026-10-27 — stage 2 built: the sentences (branch `claude/nice-goodall-j1r6wu`)

**John** asked to go ahead with stage 2. Questions 4, 5, 7 and 8 are still open,
so question 4's wording is drafted for him and "Across the UK" uses provisional
points.

**What:** `src/lib/sentences/`, one file per group, plain functions of a
`SkyContext` (place, name, today, now, and the sun's figures from 400 days back
to 400 ahead; `context.ts` has the shared rules: clock seconds for rule A, the
minute shown for rule C, runs for rule B, near-ties for rule G, clock changes).
`index.ts` gives every group in the spec's order. `src/lib/ukPlaces.ts`: Lerwick
and Penzance at their OS Open Names town points (October 2026 download,
checksum matched OS's; in the scratchpad only), provisional until question 7.
Fonts `@fontsource/caprasimo` and `figtree` added at Hindcaster's versions (for
the PDF now, the page later). `scripts/check-sentences.ts` (second part of
`npm run check`, 10 checks, including every group for Reading today) and
`scripts/sentence-sheet.ts` (`npm run sentence-sheet [<html>]`):
`design/sentence-sheet-2026-10-27.md`, ten days and places, with 12 numbered
points for John; the PDF is made from the HTML with the fresh-look
`make-pdf.mjs`.

**Rules worked out on the way (all in the sheet for John):**
- "Close to the fastest they ever change" when the change is at least 90% of
  the year's fastest (today 3m 41s; fastest 3m 58s, March 18th 2027).
- A record against the way the times are going is the clocks' doing and isn't
  said (October 25th: "the earliest sunrise since September"). "Since the
  clocks went back" when the day it goes back to is the day before a change.
- "Coming up" names every whole hour crossed, both ways, leaving out the
  clock-change day itself and thresholds lasting more than 240 days.
- Both dates in a "from … to …" get the year when either needs it.
- "Across the UK" leaves out a fixed place within 25 km of the visitor.
- Rule G names both near-tied days often with exact times: the earliest sunset
  (December 12th and 13th, 0.44 seconds apart), the darkest mornings for 07:30
  (December 31st and January 1st).

**Mistakes on the way:** two expectations in the new checks were my guesses,
not computed (the "since the clocks went back" date; the darkest evening for
12:00). The checks failed, I looked at the real figures, and the code was
right both times; the checks now use the real results. Breaking rule A on
purpose (30 days to 2) makes the checks fail, as it should.

**Verified:** `npm run build`, `npm run lint` (clean), `npm run check` (14 + 10).
**Not yet:** working out all the sentences takes about 0.7 seconds in Node
(800 days of figures); to be cut down in stage 3 before it runs on phones.

### 2026-10-27 — John's answers to the open questions (branch `claude/nice-goodall-j1r6wu`)

**John:** no surprises in the figures sheet or the MET Norway comparison; Lerwick and
Aberdeen at their town centres; question 4's wording drafted (as in the sentence
sheet); question 5, Compare accepts places outside England "if easily done" (stage 4);
question 7, Penzance at its postcode district centre (TR18), and the places shown
should be "the closest big places to the extremes"; question 8, the address is
`lightreader.baish.net`. SPEC §1 and §8 and PLAN updated. Penzance in
`src/lib/ukPlaces.ts` moved from its OS town point to the TR18 centre (about 250 m
apart; today's sentences don't change). Checks 14 + 10. He is now reading the
sentence sheet.

### 2026-10-27 — "Across the UK" from John's short list; one record line dropped (branch `claude/nice-goodall-j1r6wu`)

**John** meant "the closest big places to the extremes" as the places at the two ends
of whatever is compared that day, not the UK's geographical extremes. Shown options A
(cities), B (cities and towns) and a short list; **he chose the short list, without
Northern Ireland.** He also spotted that "The shortest day since Monday February
16th." and "Today's daylight matches Monday February 16th's." say the same thing, and
preferred the second.

**What:** `scripts/build-uk-places.ts` (`npm run uk-places <Open Names Data folder>`)
writes `src/data/ukPlaces.json`: the 69 cities in OS Open Names (not the City of
London or the City of Westminster; Newport, Swansea and St Davids in English), plus
Lerwick, Stornoway, Dover and Lowestoft at their Open Names points and Penzance at
TR18: 74 places. `src/lib/ukPlaces.ts` loads it; `acrossUk.ts` picks the earliest and
latest sunset, and separately the least and most daylight, each day, leaving out any
place within 25 km of the visitor, and says "earlier still" or "later still" when the
visitor is beyond both ends. `records.ts`: "Today's daylight matches …" replaces "The
shortest (longest) day since …" when both would show. Sentence sheet regenerated; its
points 1–12 keep their numbers, and the records change is point 13.

**Results:** today, sunset from 16:21 in Lerwick to 17:08 in Penzance (the spec's
example, exactly); on June 21st 2027, from 21:14 in Dover to 22:35 in Stornoway, and
daylight from Penzance (least) to Lerwick (most). **Correction:** in chat I'd said the
spec's "Lerwick to Penzance" was right by luck and that today's latest sunset was in
the Isles of Scilly or Truro; that was for the lists without Penzance. With the short
list, Penzance is the latest.

**Verified:** `npm run build`, lint, `npm run check` (14 + 10). Working out all the
sentences now takes about 0.9 seconds in Node (74 more places for one day); still to be
cut down in stage 3.

### 2026-10-27 — John's answers on the sentence sheet (branch `claude/nice-goodall-j1r6wu`)

**John:** 1 agreed (the rate wording); 2 yes (name both near-tied days); 3 only some
"Coming up" lines, with firm suggestions from me; 4 put the spring repeat in one line;
5 "the shortest day for a year"; 6 fine; 7 "True night returns on …"; 8 fine, but he
may need more examples; 9–13 fine.

**What:**
- `comingUp.ts`: of the whole hours crossed, only the soonest for sunrise and the
  soonest for sunset that makes a line (my suggestion, put to John in the sheet);
  turning points and the clock change as before. Between two and six lines on the
  14 examples (five today). The spring repeat: "First sunrise at 06:00 or earlier:
  Tuesday March 23rd, and again after the clocks go forward, on Tuesday April 20th."
  (only a repeat within 60 days, with a clock change in between, counts; a first
  try matched the same date a year on).
- `records.ts`: a record a year or more back says "for a year" (or "for more than a
  year" beyond 366 days) instead of the date.
- `darkness.ts`: "True night returns on …" inside the summer weeks without one.
- Sentence sheet: points 3, 4, 5 and 7 marked decided; point 8 explained with four
  more examples (K–N: Newcastle and Middlesbrough on the longest day, Berwick on May
  25th, Newcastle on July 10th). 125 English districts have nights that don't get very
  dark, from three around the longest day (Middlesbrough, Barnard Castle) to 38 at
  Berwick (June 2nd to July 9th 2027).
- Checks 14 + 12; breaking the 60-day limit on purpose makes them fail.

### 2026-10-27 — Vercel project created

John created the Vercel project. Its first build, of `main`, failed with "vite: command
not found", as expected: `main` holds only the spec and the mock-ups, with no
`package.json` (Hindcaster's first build failed the same way). This entry is the push
that starts the branch's own preview build. Preview link pattern (HOUSE-STYLE §10):
`https://lightreader-git-claude-nice-goodall-j1r6wu-john-baish.vercel.app` (to confirm
from Vercel's status on the commit).

### 2026-10-27 — the far-north wording: option B (branch `claude/nice-goodall-j1r6wu`)

The branch's first Vercel preview built successfully (status "Deployment has completed",
14:09 UTC); its address can't be opened from this container (`*.vercel.app` is refused).

**John chose option B** for "at its darkest the sky is dark": where a light label could
be read as an ordinary word, it's a tag in its band colour, with "only" so it reads as
a limit. The sentences carry the tag as `{{dark}}` (`bandTag()` in
`src/lib/sentences/words.ts`); `plainText()` turns it into "dark" in quotation marks,
and `sentenceParts()` splits a sentence for the page (stage 3). Used in three
sentences: "No true night tonight: at its darkest the sky only reaches [Very dark]."
and "… only reaches [Dark]." (`darkness.ts`), and "The sky never reaches [Very dark]
tonight: it's [Dark] from 22:58 to 03:22." (`today.ts`). "Very dark or true night from
… to …" and "It's dark at 17:30 until …" stay as words (SPEC §4 defines "dark" in a
sentence). The sentence sheet's PDF shows the tags in the spec's light-mode band colours;
its Markdown uses quotation marks. All 13 points are now decided. Checks 14 + 12.

### 2026-10-27 — stage 3 built: the page, light mode (branch `claude/nice-goodall-j1r6wu`)

**John** said yes to stage 3.

**What:** the page from the approved mock-up (option B), on the shared base copied from
Hindcaster (`organic.css`; the shared part of `global.css`; `responsive.ts`; the postcode
reader and error wording of its chooser; the safety net; the footer), with
`@vercel/analytics` at Hindcaster's version.
- Header: logo (the mock-up's sun on the horizon), "Lightreader", the pill "Reading (RG1)"
  with Change (44px on a phone). First visit: a heading, one line and the postcode box.
- Today: the kicker and "Sunrise 06:48 · Sunset 16:46", nothing else (SPEC §5).
- The sky ribbon (`src/lib/ribbon.ts`, `SkyRibbon.tsx`): to scale, now to the same time
  tomorrow, moving on each minute. Computer: "Now" just left of the strip; labels alternate
  above and below, moving to the other side or a far row when they'd touch, and a far-row
  line never crosses a near-row label (`placeLabels`). Phone: upright, true night longer
  than three hours folded to 40px with a zigzag and its length, labels spaced so none
  overlap (`spreadLabels`), "Wed" before times after midnight.
- The sentence groups as cards, two to a row on a computer, the tags in band colours.
  "Is it light at…?" waits for stage 4; directions are compass-only until stage 6.
- "About these figures" and the footer: **draft wording for John**, including the three
  postcode credit lines and "Calculated with Astronomy Engine (MIT licence)".

**Speed:** the sentences took about 1.5 seconds in the browser here; with twilight times
worked out only when a sentence reads them, and each solar midnight reused for the next
day, about 1 second (408 ms in Node, was about 900). The figures sheet and sentence sheet
come out byte for byte the same. Slowing the browser's processor didn't slow the worker
(CDP throttling seems not to reach it), so the time on a real phone isn't known.

**Mistakes on the way, caught in the browser:** "Sunrise 06:48 · Sunset 16:46" broke into
four lines on a phone; "Now" collided with the midnight divider and with changes only
minutes later (now beside the strip on a computer, and always first on a phone); a far-row
label's line ran through "Now 15:40". A quoting slip broke the new check file once.

**Verified:** `npx tsc -b`, `oxlint` (clean), `npm run check` (14 + 12 + 4; new: the
ribbon covers 24 hours band by band as `bandAt` says, Reading's ticks at 09:02, labels
never overlap, the postcode reader). In Chromium at 1200px and at 390px with touch:
Reading at 09:02 today, Reading on a winter evening, Berwick at 22:30 on midsummer night,
four more ribbons (summer evening, spring dawn), the first visit, a Welsh postcode refused
with Hindcaster's wording, "rg4 7hn" typed, Change, Cancel, a new postcode, a reload: no
script errors, no sideways scroll, all four fonts loaded where used. The one failed load is
Vercel's statistics script, which exists only on Vercel. Screenshots in
`design/previews/stage3-*.png`.
**Couldn't be checked:** a real phone; the Vercel preview itself (blocked here).

### 2026-10-27 — John's first look at the page (branch `claude/nice-goodall-j1r6wu`)

**John** ("I love this"), on an iPhone, asked to stay at stage 3 for some changes:
- **The top card** changes once the sun is highest (`src/lib/headline.ts`): before, "Today ·
  Tuesday October 27th" with "Sunrise 06:48 · Sunset 16:46"; from then on, "Today · …" with
  "Sunset 16:46" and "Tomorrow · Wednesday October 28th" with "Sunrise 06:50" (side by side on
  a computer, stacked on a phone). He asked for wording suggestions for the headings; these
  are drafts, with alternatives put to him.
- **Folded true night** on a phone 80px tall (was 40).
- **The key** in two groups that stay together, so "Very dark" sits beside "True night" when
  it wraps on a phone.
- **Today:** the daylight on its own line ("9h 58m of daylight.").
- **Darkness** now starts with "Very dark or true night from 18:00 to 05:36." (moved from
  Today, with its far-north version).
- **Across the UK:** the ends among the cities, with one of the five edge towns in brackets
  when it goes further ("from 16:35 in Norwich (16:21 in Lerwick) to 17:05 in Truro (17:08 in
  Penzance)"); the five are marked `edge` in `src/data/ukPlaces.json` (rebuilt from the same
  Open Names download).
- **"Direction of sunrise and sunset"** as the heading (the towns still come in stage 6).
- **To come back to:** John will review the landing page (before a postcode is entered);
  noted in PLAN.

SPEC §5 and §6 annotated with the changes. **Verified:** `npx tsc -b`, `oxlint`, `npm run
check` (14 + 12 + 5; new: the top card before and after the sun is highest). In Chromium at
1200px, 390px and 375px with touch, at 09:02 and at 15:00 today, a winter evening and
Berwick's midsummer night: no script errors, no sideways scroll. Screenshots in
`design/previews/stage3-*.png` refreshed.

### 2026-10-27 — PARKED (John stepped away)

Everything is committed and pushed to `claude/nice-goodall-j1r6wu`, **not merged**
(`main` still has only the spec and the mock-ups). Nothing is half-done; `npm run check`,
lint and the build pass, and the Vercel preview built.

**Waiting on John:**
1. The top card's headings: "Today" / "Tomorrow" (as built), A by time of day ("This
   evening", "Tomorrow morning"), or B by event ("Today's sunset", "Tomorrow's sunrise").
2. Anything else from his look at the page; then stage 4 ("Is it light at…?" and Compare).
3. Later: the landing page review and the draft wording ("About these figures", footer).

### 2026-10-28 — John's answers; stage 4 built: "Is it light at…?" and Compare (branch `claude/nice-goodall-j1r6wu`)

**John:** option B for the top card's headings ("Today's sunset · …", "Tomorrow's sunrise ·
…"); the folded true night to open when tapped; "This fortnight" to give each time's
difference from today in brackets; go ahead with stage 4.

**What:**
- `headline.ts`: option B. `SkyRibbon.tsx`: tapping the fold or its note ("(folded: tap to
  open)") opens true night out to scale, the strip growing longer (470px to 684px today)
  with the rest unchanged; tapping again folds it. `fortnight.ts`: "the sun rose at 07:36
  (48m later) and set at 18:00 (1h 14m later)", "rises at 07:01 (12m later)": by the clock
  from exact times (rule H; 07:01 against 06:48 is 12m 3x s, so "12m").
- **"Is it light at…?"** (`LightAt.tsx`, `lightAtYear.ts`, `times.ts`): chips with ✕, "+ Add
  a time" (the phone's own time picker), up to six, "Saved on this device only"; a first
  visit starts with 07:30 and 17:30 (draft); for each time a pill ("Dark today"), the year
  strip (six months either side, today marked, months beneath, one letter on a phone) and
  its two sentences. The strip uses each change at the minute shown, so it agrees with the
  sentences (checked day by day). Sits straight after "Coming up", across the full width.
- **Compare** (`Compare.tsx`, `compare.ts`): one box ("Try Christmas, 14/7 or TR18"), the
  three quick choices, the echo ("Comparing with Friday December 25th 2026"), paired
  midnight-to-midnight ribbons with the hours and key, the BST note, and the spec's
  sentences for a date ahead, a date behind, and a place (tense by whether each moment has
  passed there yet). Reads dates with `chrono-node` 2.10.3 (MIT, published 12 October 2026,
  pinned), plus "Christmas", "Christmas Day", "longest day", "shortest day" (worked out for
  the place), "last …" (the one before), and "march 28" (chrono read it as March of the year
  28). Places: an English postcode, or any of the 74 big places by name (John: places outside
  England "if easily done").
- The worker now stays running and keeps the place's figures, so changing the times is quick.

**Results:** all three of the spec's Compare examples come out as written, apart from the
known minute-or-so differences (Christmas sunrise 08:08 and 7h 51m; July 14th 05:03 and
22:00; Aberdeen's sunset 16:35:31, shown 16:36).

**Verified:** `npx tsc -b`, `oxlint`, `npm run check` (14 + 12 + 8; new: reading the box,
the three Compare examples, the strip against the sentences). In Chromium at 1200px and
390px with touch: Compare with Christmas, last July 14th, Aberdeen, CF10 (refused), the
"Shortest day" button; adding 21:00 and removing 07:30, kept after a reload; tapping the fold
open and shut; the full page at 09:02 and 15:00: no script errors, no sideways scroll.
Screenshots `design/previews/stage4-*.png`. The page's script grew from 130 to 150 KB
compressed (chrono-node); it could be loaded only when Compare is first used, if wanted.
**Couldn't be checked:** a real phone; the Vercel preview (blocked here).

### 2026-10-28 — a chosen time goes in at once; more Compare chips noted (branch `claude/nice-goodall-j1r6wu`)

**John** asked for a time chosen in "Is it light at…?" to go in when the picker's tick is
pressed, without "Add"; and noted he'd like more quick choices in Compare (in PLAN, "For
John to come back to"). He also said a first visit keeps 07:30 and 17:30, and to go on.

**What (`LightAt.tsx`):** the time goes in when the box loses focus (a phone picker's tick
or Done, or clicking away) and, on a touch screen, when the picker confirms. On a computer
the box's typed changes don't count, because "07:3" already reads as 07:03; Enter and Add
still work. Cancel doesn't add what was in the box; an empty box clicked away from stays
open.

**Verified:** `npx tsc -b`, lint, build. In Chromium at 1200px (choosing then clicking away
adds; Cancel doesn't; Enter adds; an empty box stays open) and at 390px with touch (the
picker's confirm adds at once): saved after each, no errors, no sideways scroll.
**Couldn't be checked:** the real iPhone and Android pickers.

### 2026-10-28 — stage 5 built: the year (branch `claude/nice-goodall-j1r6wu`)

**John:** keep 07:30 and 17:30 for a first visit; go on with stage 5.

**What:**
- `src/lib/yearView.ts`: worked out in the worker (a `year` message; `useSky` returns
  `year`), from the same figures as the sentences. `yearChanges()` now takes the context,
  so the year's changes are worked out once for "Is it light at…?" and the ribbon (the same
  result either way, checked). Each change is taken at the minute shown (rule C).
  - The ribbon: each day from UK midnight to midnight by the clock, so the clock changes
    show as steps; in the hour the clocks go back, the second pass simply carries on.
  - The tables: whole months for the 13 months the span touches, with the clock-change
    rows ("Clocks went back on Sunday October 25th. Times from here are GMT."; "go forward
    … BST" for the coming one).
- `src/components/Year.tsx`, after Compare.
  - "The year in light": an SVG drawn in days and minutes and stretched to fit. It has hour
    lines, month labels (one letter on a phone), a today line and the chosen day's line.
    Tap or click a day (arrow keys on a computer) to fill the detail card ("See all of May"
    opens that month at that day).
  - "Day by day": the 13 month buttons, grouped under 2026 and 2027, with today's month
    ringed. When a month is open: arrows, Close and "Print this month". Each month is a
    table on a computer and compact cards on a phone, with today highlighted.
- Printing a month gives one A4 page: the place, the month and its table.
- Rule E: a time that doesn't happen shows "never" in the table, and "the sky never gets
  very dark" (or "Half-light all night") in the detail card. Both are drafts.

**SPEC §9's "to check":** the strips in May and August draw correctly. Each strip is cut at
midnight from one timeline, so true night that starts after midnight (Reading, May 20th:
very dark to 00:17, then true night) is in the right place; this is now a check.

**Figures:** the October table matches the mock-up apart from one cell: October 7th's
half-light ends at 19:01 (19:01:29), where the mock-up had 19:02. Berwick never gets very
dark from June 2nd to July 9th; on June 1st very dark comes at 00:48, after midnight, and
is shown under that date.

**Verified:**
- `npx tsc -b`, lint, `npm run check` (14 + 12 + 9; new: every strip from midnight to
  midnight; daylight on the strip matches the table's sunrise and sunset every day; today's
  row and detail; both clock-change rows; May 20th; Berwick at midsummer).
- In Chromium at 1200px and 390px with touch: today's detail; tapping May 20th, then the
  arrow key to the 21st; "See all of May" opening May with the day marked; October's clock
  row and today; next month; Close; Berwick's June; printing a month (one page). The year
  shows about one second after the page opens. No errors, no sideways scroll.
- Screenshots `design/previews/stage5-*.png`.

**Couldn't be checked:** a real phone; the Vercel preview (blocked here).

### 2026-10-28 — the iPhone time picker fixed; Compare works like "Is it light at…?" (branch `claude/nice-goodall-j1r6wu`)

**John (on his iPhone):** "+ Add a time" opened the picker, then closed it a second later,
adding the current time. **Cause:** an iPhone fills in the current time the moment its
picker opens, and the page added a time on the first change (the touch-screen rule from
earlier today). **Fix (`LightAt.tsx`):** a time goes in only when the box loses focus (the
picker closed with its tick, or clicking away), never on a change; a loss of focus within
half a second of gaining it is ignored. Enter and Add still work.

**John (a change of plan for Compare):** model it on "Is it light at…?": the quick
choices go, and what's added is saved as chips with "Saved on this device only".
**What:** `src/lib/comparisons.ts` (`lightreader.compare`, up to six, in the order added,
kept as typed so "Christmas" always means the next one; repeats ignored). In `Compare.tsx`,
the chips have ✕ and "+ Add a date or place"; the box shows when adding, and always while
nothing's saved. Each comparison has its echo, ribbons, clock note and sentences, and the
key comes once at the end. A postcode is saved under its name ("Penzance (TR18)"), which
`readTarget()` now reads back. `QUICK` is removed; the earlier note about more chips is
superseded.

**Verified:** `npx tsc -b`, lint, `npm run check` (14 + 12 + 10; new: saved comparisons
read back, repeats ignored). In Chromium at 1200px and 390px with touch: the box filled
with a time while focused adds nothing; closing it adds that time. In Compare: Christmas,
Aberdeen and TR18 added; CF10 refused with its message and Cancel; a repeat ignored; one
removed; kept after a reload. No errors, no sideways scroll. Screenshots
`design/previews/stage4-compare-chips-*.png`.
**Couldn't be checked:** a real iPhone's picker.

### 2026-10-28 — Compare's wording; the year drawn more quickly (branch `claude/nice-goodall-j1r6wu`)

**John:** "Your selections will only be saved on this device." before anything's saved in
Compare (was "What you add is saved on this device only."); "never" and the other year
wording are fine; "Is it light at…?" works on his iPhone now; stage 5 looks great. He found
the page slow to load.

**Speed:** measured here, today and the ribbon show at about 0.25 seconds; the sentences,
the times and the year together at about 1.1 seconds. In Node the worker's part is about
0.6 seconds: the sun's figures for 800 days (about 0.2), the sentences (0.15), the year's
twilight times (0.13), "Is it light at…?" (0.05) and the year view. Two changes:
- The year view no longer searches every change of light for each day, and reads the
  clock without `Intl` except on the two clock-change days (about 120 to 40 milliseconds).
- The year ribbon is drawn as five shapes, one per band, instead of about 2,900 boxes
  (looks the same; quicker for a phone to draw).
The rest is the figures themselves. How long it takes on John's iPhone isn't known.

**Verified:** `npx tsc -b`, lint, `npm run check` (14 + 12 + 10; the ribbon still agrees
with the tables every day); the stage 4 and 5 browser runs at 1200px and 390px with touch:
no errors, no sideways scroll.

### 2026-10-28 — the opening page's wording, for John (branch `claude/nice-goodall-j1r6wu`)

John asked for the wording a first-time visitor sees, to redraft it. Written out word for
word in `design/landing-wording-2026-10-28.md` (top bar, the opening card, its messages,
"About these figures", the footer and credits). Docs only. Noticed while checking: the
build keeps Astronomy Engine's MIT notice in the worker's script but not in the main
script, which also includes the library; noted for stage 7 in PLAN.

### 2026-10-28 — stage 6: the "roughly over …" places, with a sheet for John (branch `claude/nice-goodall-j1r6wu`)

**John's rule:** towns and cities, plus the places postcode districts are named after;
within 8° of the sun's direction; 3 to 25 miles away; the nearest first; when none (often
the sea), the compass point alone; Welsh names in English.

**What:**
- `scripts/build-towns.ts` (`npm run towns <Open Names Data folder>`) writes
  `src/data/towns.json` from the same October 2026 Open Names download: 1,603 places within
  45 km of an English district's middle (48 KB, 20 KB compressed).
  - The towns and cities, plus each district's place at its own Open Names point. Either
    half of a double name counts, and hyphens are ignored.
  - "City of Westminster" reads as "Westminster", and "City of London" as "the City of
    London".
  - Only the districts named "London" have no place of that name.
- `src/lib/towns.ts`: `townToward()`, with the bearing and distance along the earth's
  surface.
- `directions.ts`: "The sun rises in the east-south-east, roughly over Windlesham, and sets in
  the west-south-west, roughly over Thatcham." Behind `withTowns`, off on the page until John
  has checked the sheet.
- `scripts/directions-sheet.ts` (`npm run directions-sheet`) writes
  `design/directions-sheet-2026-10-27.md`:
  - how often a place is found across all 2,210 districts (84 to 87%);
  - today's sentence for one district in each of the 100 postcode areas;
  - the shortest and longest days' places, with distances and how far off line.

**Verified:** `npx tsc -b`, lint, `npm run check` (unchanged; the page doesn't show the
places yet).

### 2026-10-28 — John's wording for the opening page; the month buttons lined up (branch `claude/nice-goodall-j1r6wu`)

**John:**
- The opening line is now "Check when the light comes and goes anywhere in England, today
  and through the year, in UK local time." (was "When the light comes and goes where you
  are, … in UK clock time.").
- The footer says "stores your recent selections" (was "your last postcode").
- In "Day by day" on his iPhone, a month that wraps should sit under April, not under the
  year.

**What:**
- `App.tsx`: the two wording changes, also in `design/landing-wording-2026-10-28.md`.
- `Year.tsx` and `global.css`: each year's months sit in their own box beside the year.
  On a phone they're equal columns, five to a row at 390px and 375px (2026: April to
  August, then September to December under them; 2027: January to April). A computer
  still has one row.

**Verified:** `npx tsc -b`, lint, `npm run check` (14 + 12 + 10); in Chromium at 1200px, and
at 390px and 375px with touch: the months' positions line up; the year card and tables as
before; no errors, no sideways scroll.

### 2026-10-28 — stage 6, second version: "between … and … (near …)" (branch `claude/nice-goodall-j1r6wu`)

**John** found the first sheet's places too obscure, and asked for "rises between Town/City
and Town/City (near smaller place name)".

**What (`src/lib/towns.ts`, `describeToward()`):**
- **Between:** the nearest town or city on each side of the sun's direction, within 20°
  and 3 to 25 miles, named left then right as you face the sun.
- **In brackets:** the nearest smaller place (one a postcode district is named after) within
  8° of the line, if there is one.
- **With no town on one side:** "roughly over" a town or city within 8°.
- **With neither:** the compass point alone.
- `src/data/towns.json` now marks the towns and cities (`npm run towns` rebuilt from the
  same download).
- The 20° was chosen after trying 30°, which reached for small towns further round (Reading:
  "Tadley and Thatcham").
- The sheet is regenerated with the new wording and how often each kind is used: "between"
  72 to 77%, "roughly over" 11 to 13%, the compass alone 12 to 16%.

**Verified:** `npx tsc -b`, lint, `npm run check` (unchanged; not on the page yet).

### 2026-10-28 — the year ribbon: a handle hints that the line moves (branch `claude/nice-goodall-j1r6wu`)

**John:** "The Year In Light is beautiful", but it isn't obvious the line can be moved;
asked for a very subtle pointer. **What (`Year.tsx`, `global.css`):** a small rounded handle
with "‹›" at the top of the chosen day's line (today's at first), kept inside the chart at
the ends; the line can now be dragged as well as tapped; the note under the card reads "Tap
or slide along the year to see a day's times." on a phone and "Click or drag along the year
to see a day's times, or use the arrow keys." on a computer (drafts).
**Verified:** `npx tsc -b`, lint, build; in Chromium at 1200px and 390px with touch: dragging
from today to mid-June shows Saturday June 20th, tapping and the arrow keys as before, no
errors, no sideways scroll. Picture `design/previews/stage5-year-handle-narrow.png`.

### 2026-10-28 — the places on the page (branch `claude/nice-goodall-j1r6wu`)

**John:** the year ribbon's handle "is great", and so is the second sheet of places. The
places are now in the "Direction of sunrise and sunset" card (`directionSentences(ctx,
true)`). Reading today: "The sun rises in the east-south-east, between Bracknell and
Wokingham (near Bagshot), and sets in the west-south-west, roughly over Thatcham."
**Verified:** `npx tsc -b`, lint, `npm run check` (14 + 12 + 11; new: Reading's places, Brighton's
sunset over the sea, the visitor's own place never named; Reading's full set of sentences
updated); in Chromium at 1200px and 390px with touch, Reading, Brighton and Darlington (no
places either way): the card as above, the sentences in about a second as before, no errors,
no sideways scroll. Pictures `design/previews/stage6-directions-*.png`.

### 2026-10-28 — stage 7 begun: dark mode (branch `claude/nice-goodall-j1r6wu`)

**John:** he had redrafted the opening wording in chat (the line under the heading and the
footer's "recent selections", both already in); go on to stage 7.

**What:** dark mode copied from Hindcaster (HOUSE-STYLE §2):
- `src/lib/theme.ts` (key `lightreader.theme`) and `src/components/ThemeSwitch.tsx`, at the
  top right.
- A few lines in `index.html` set dark mode before the page draws.
- `global.css` has Hindcaster's dark tokens plus SPEC §4's dark band colours. Ink is kept on
  the daylight and half-light tags, and the page background colour is used for the text of
  the open month's button.
- Screen only, so printing is always light.
- On a phone the switch sits beside "Lightreader", with the postcode pill on the row below.
- The footer's "stores your recent selections" already covers the choice.

**Verified:** `npx tsc -b`, lint, `npm run check` (14 + 12 + 11). In Chromium at 1200px and
390px with touch:
- the switch on the first visit; still dark after choosing RG1 and a reload;
- the whole page looked over in dark (ribbon, sentences, "Is it light at…?", Compare, the
  year, October's day cards);
- printing gives white;
- switching back clears the stored choice;
- the stage 4 and 5 runs in light as before;
- no errors, no sideways scroll.

Pictures `design/previews/stage7-dark-*.png`. **Couldn't be checked:** a real phone; Safari's
toolbar colour.

### 2026-10-28 — stage 7: favicon options for John (branch `claude/nice-goodall-j1r6wu`)

Three options in `design/favicon-options/`, drawn to the house recipe (HOUSE-STYLE §7):
A, a terracotta half sun on an ink horizon, cream with a terracotta ring; B, the page's
logo (an arc of sun on the horizon); C, A on solid terracotta. `design/favicon-options.html`
(from Hindcaster's) shows them at 16, 32, 48 and 96px beside the other five icons in a row
of tabs; renders `design/previews/favicon-options.png` and `-1x.png`. At a real 16px, A and
C read as a sun on the horizon; B's arc thins to a curl. Nothing wired in yet.

### 2026-10-28 — the opening page's wording agreed

John: apart from his two changes (the line under the heading and "your recent selections"),
the rest of the opening page's wording is fine as it stands. `design/landing-wording-2026-10-28.md`
marked agreed. Docs only.

### 2026-10-28 — icon A chosen; the search description agreed (branch `claude/nice-goodall-j1r6wu`)

**John:** dark mode "looks really really good"; icon A ("really good"); the search
description to end "and compared with dates or places you choose." (139 characters, so it
fits: "Free sunrise, sunset and twilight times for any postcode in England: today, through
the year, and compared with dates or places you choose."). **What:** `public/favicon.svg`
(option A), linked from `index.html`; the build copies it. The description goes in with the
title and the rest of the search tags once the title is confirmed (PLAN).

### 2026-10-28 — search title and description in; link-preview picture drafted (branch `claude/nice-goodall-j1r6wu`)

**John:** the title is fine; go ahead with the link-preview picture.
**What:** `index.html` now has the title "Lightreader – sunrise, sunset and twilight times in
England", the agreed description and the canonical link to `https://lightreader.baish.net/`;
`public/robots.txt` and `public/sitemap.xml` as Hindcaster's. The picture:
`design/og-lightreader.html` (from Hindcaster's, same layout and fonts loaded by path), with
icon A's half sun drawn large, "Lightreader" and the tagline "Sunrise, sunset and twilight /
for your postcode." (the opening heading; for John). Rendered at 1200×630 to
`design/previews/og-lightreader.png`; Caprasimo and Figtree 600 confirmed loaded. Waiting for
John's approval before it goes in `public/` with the `og:` and `twitter:` tags.
**Verified:** build (robots.txt and sitemap.xml copied; the tags in the built page).

### 2026-10-28 — link-preview picture: two taglines for John (branch `claude/nice-goodall-j1r6wu`)

John: the picture is right; try "Sunrise, sunset and light-based facts for places you
choose.", or "English places". Both rendered (`design/previews/og-lightreader-a.png` and
`-b.png`, together in `og-lightreader-options.png`), broken after "facts"; both fit on two
lines, fonts loaded. Waiting for his choice.

### 2026-10-28 — link-preview picture in (branch `claude/nice-goodall-j1r6wu`)

**John:** "English places". `design/og-lightreader.html` now has "Sunrise, sunset and
light-based facts / for English places you choose."; rendered again from it (byte for byte
the same as the option shown) to `public/og-lightreader.png`. `index.html` has the `og:` and
`twitter:` tags (title "Lightreader", that line as the description, the picture and the
address on `https://lightreader.baish.net/`, so previews work once the domain is set up).
Sizes as Hindcaster's: title Caprasimo 72px, tagline Figtree 600 at 27px (Hindcaster's file
says these came unchanged from clockwheel's Clockmaker template; clockwheel's own file
wasn't checked from here). **Verified:** build (the picture and six `og:` tags in `dist`).

### 2026-10-28 — licence notices kept in the built scripts (branch `claude/nice-goodall-j1r6wu`)

**John:** go ahead with the Astronomy Engine notice. **Found:** the build kept the libraries'
licence comments in the worker's script but dropped every one from the main script
(Astronomy Engine's MIT notice and React's `@license` lines alike). **What:**
`vite.config.ts` sets `build.rolldownOptions.output.comments.legal: true`, so both scripts
keep them (the main script about 2 KB larger, 154 KB compressed). **Verified:** the built
main script now holds "Copyright (c) 2019-2023 Don Cross" and React's five `@license` lines;
`npx tsc -b`, lint, `npm run check` (14 + 12 + 11); the stage 5 browser run at 1200px and
390px with touch, no errors, no sideways scroll.

John will run `/fresh-look` in a new thread (with a prompt drafted here), on this branch.

### 2026-10-28 — the fresh look's handover received (branch `claude/nice-goodall-j1r6wu`)

John ran `/fresh-look` in a separate thread (review of commit `4a01d20`; nothing changed
there) and passed on its handover, now `design/fresh-look-handover-2026-10-27.md`: Part A
the report (findings 2.1–6.3, left alone 7.1–7.12), Part B John's own amendments J1–J10
with the review's checks, Part C the open decisions and a combined order. Looked up for
6.1: TR22's middle is 0.5 km from St Agnes (Isles of Scilly); MK20's (6 postcodes) is beside
Caldecote, 1.5 km from Newport Pagnell; SO97 (15 postcodes, none with a place in Open Names)
lies between North Stoneham and Swaythling, Southampton. The open decisions went to John as
one numbered list; nothing built yet.

### 2026-10-28 — the fresh look's fixes and John's amendments (branch `claude/nice-goodall-j1r6wu`)

**The review:** `/fresh-look` of commit `4a01d20`, in a separate thread
(`design/fresh-look-handover-2026-10-27.md`). Its findings, one line each:
- 2.1 the last sentence card alone on a computer;
- 2.2 "about the same daylight" four times at the equinoxes;
- 2.3 "the longest day since the clocks went back";
- 3.1 three "darkest" days named, two a year apart;
- 3.2 midday times name the darkest evening;
- 4.1 "last Friday" read as a year ago;
- 4.2 your own place compared with itself;
- 4.3 a town typed by name refused without saying why;
- 4.4 "25.12" refused;
- 4.5 Compare's hint cut short on a phone;
- 5.1 a phone swipe over the year ribbon changes the day;
- 5.2 "See all of …" doesn't scroll when that month is open;
- 6.1 three districts named "null";
- 6.2 two double names with a slash;
- 6.3 controls under 44px on a phone;
- 7.1–7.12 left alone.

**John's amendments:**
- J1 This fortnight's daylight line only across a clock change;
- J2 "latest sunrise since" (already there);
- J3 "won't set before … until";
- J4 shortest and longest day with days from now and the difference;
- J5 a new wording for "It's dark at 05:15 until …";
- J6 Darkness: the length, and "No true night" within ten weeks;
- J7 Across the UK's sunset sentence;
- J8 no brackets in the daylight sentence;
- J9 directions in two bullets, without the longest day;
- J10 the year card compared with today.

**John decided (28 October):**
- **Agreed as recommended:** 6.1 (St Agnes, Newport Pagnell, Southampton, and the
  postcode whenever a name is missing), 4.3 (a), 4.5 (a), J1, J4 ("of daylight"), J6, J7,
  J8 with 2.2 ("about the same amount of daylight"), J9, and mock-ups for J10.
- **J3:** an addition, not a replacement; "16:00", and keep the eight-month limit. Which
  sentence is still to settle.
- **J5:** it was to replace "It's dark at 05:15 until Friday April 23rd."; keep the site's
  own words. The wording is still to settle.
- **To look at later:** 2.1, 2.3, 3.2, 4.4, 5.2 and 6.3.
- **Built without asking:** 3.1, 4.1, 4.2, 5.1 and 6.2, as plain faults.

**What:**
- `scripts/build-outcodes.ts`: `NAMED` for TR22, MK20 and SO97, and one name for a double
  name (Hay-on-Wye, St Just). `src/data/outcodes.json` was rebuilt, and exactly those five
  districts changed. `towns.json` was rebuilt and gains St Agnes.
- `district()` falls back to the postcode for a missing name.
- `lightAt.ts`: only the first run of near-tied darkest days.
- `compare.ts`:
  - "last Friday" and "last week" are read by chrono whole;
  - the refusal now reads "That isn't a date or place Lightreader knows. Try one like
    Christmas or 14/7. For a town in England, type its postcode (like TR18). Cities can be
    typed by name."
- `Compare.tsx`:
  - the hint is "Christmas, 14/7 or TR18";
  - your own district, or a named place within 2 miles, gives "That's where you are: see
    above."
- `Year.tsx`: a mouse picks at once; a finger picks on a tap or once it moves sideways, so a
  vertical swipe scrolls without changing the day.
- `fortnight.ts`, `comingUp.ts`, `darkness.ts` (`CLOCK_CHANGE_NOTICE_DAYS`), `acrossUk.ts`
  and `directions.ts`: J1, J4, J6, J7, J8 with 2.2, and J9.
- SPEC §6 annotated.
- **J10 mock-up:** both versions are built into the page behind `?j10=a` and `?j10=b`, to
  remove once John chooses (`DayAgainstToday` in `Year.tsx`).
  - (a): "Sunrise 05:05 (1h 43m earlier) · Sunset 20:56 (4h 10m later)", "15h 51m of
    daylight (5h 53m more than today). Half-light 04:23 to 21:39; very dark from 22:39.",
    and the BST note.
  - (b): Compare's two strips and sentences.
  - Pictures: `design/previews/j10-options-*.png`.

**Results (real figures):**
- Reading's Coming up: "Shortest day: Monday December 21st, 55 days from now, with 7h 50m of
  daylight, 2h 8m less than today."
- Darkness: "Very dark or true night from 18:00 to 05:36 (11h 36m)."
- The equinox sentence shows in Reading on March 18th and 19th 2027.
- "No true night from …" first shows on March 13th 2028, 70 days ahead.

**Verified:**
- `npx tsc -b`, lint, `npm run check` (14 + 14 + 12). Reading's full set of sentences is
  updated to the real new wording. New checks cover 3.1, J1, 2.2/J8, J6's ten weeks, the
  district names, "last Friday" and the town message.
- In Chromium at 1200px and 390px with touch:
  - Compare with RG1 ("That's where you are"), "Last friday" (Friday October 23rd) and the
    new hint;
  - on a phone, a vertical swipe over the ribbon leaves today chosen, while a tap and a
    sideways drag pick;
  - a mouse click picks;
  - no errors, no sideways scroll.
- Before-and-after pictures: `design/previews/fl-before-*.png` and `fl-after-*.png`.

**Couldn't be checked:** a real phone's swipe.

### 2026-10-28 — John's second round on the fresh look (branch `claude/nice-goodall-j1r6wu`)

**John:**
- **J10:** option B, with the chosen day's strip above today's.
- **J3:** dropped, as duplication.
- **J5:** yes to both wordings.
- **2.1:** he didn't follow the point, so it's to be explained again.
- **2.3, 3.2, 4.4, 5.2 and 6.3:** yes.

**What:**
- `Year.tsx`: option B for any day other than today. The chosen day's strip comes first,
  then today's, then the BST note and `compareDate()`'s sentences. The `?j10` mock-up switch
  and option A are gone.
- `compare.ts`: `clockNote()` names the day itself when it's in today's month ("Wednesday
  October 7th's times are in BST…"), since the year card can pick one.
- `lightAt.ts` (J5): "Half-light starts by 05:15 from Saturday April 24th." /
  "Half-light lasts past 17:30 from Tuesday February 2nd." The latter replaces "It's dark at
  17:30 until Monday February 1st." "Past" rather than John's "until 17:30 or later",
  because a half-light ending on the minute counts as dark (rule C).
  - John's example date was April 23rd; that is the last dark day, so half-light first
    reaches 05:15 on the 24th.
  - A clock change ending the run adds ", when the clocks go forward/back".
- `lightAt.ts` (3.2): daylight all year gives one sentence, "12:00 is always daylight here."
  The second sentence ("The sun is always up at 12:00 here.") is dropped as the same thing.
- `records.ts` (2.3): the shortest and longest day records always give the date.
- `compare.ts` (4.4): "25.12" and "25-12" are read as "25/12".
- `Year.tsx` (5.2): "See all of …" scrolls to the day even when that month is already open.
- `global.css` (6.3), on a phone:
  - the postcode and Compare boxes and their buttons are 44px;
  - "See all of …" and the fold note are 44px;
  - the chips' ✕ keeps its look, with a 44px tap area around it.
- SPEC §6 and §9 annotated.

**Verified:**
- `npx tsc -b`, lint, `npm run check` (14 + 14 + 12). Checks updated with real figures: Reading's
  17:30 sentence, 05:15 and 19:00, 12:00 and 16:00 (the 3.1 check moved to 16:00, now 12:00
  is "always daylight"), the longest-day record on February 17th 2027, and "25.12" and
  "14-7-2027".
- In Chromium:
  - at 390px with touch: the boxes, buttons, link and fold note are 44px; October open,
    October 7th chosen on the ribbon, "See all of October" scrolls to its row;
  - J10 at 1200px and 390px, May 20th against today;
  - the stage 5, Compare and swipe runs again;
  - no errors, no sideways scroll.
- Pictures: `design/previews/j10-final-*.png`, `j10-b-chosen-narrow.png`, and `fl-after-*.png`
  refreshed.

### 2026-10-28 — a lone sentence card stretches across (branch `claude/nice-goodall-j1r6wu`)

**John:** yes to 2.1, once explained. **What (`Sentences.tsx`):** on a computer, a card left
alone at the end of a run of cards (before "Is it light at…?" or at the end) gets
`group-wide`, so today "Direction of sunrise and sunset" spans both columns. Phones are
unchanged (one column). **Verified:** `npx tsc -b`, lint, `npm run check` (14 + 14 + 12); in
Chromium at 1200px and 390px with touch, no errors, no sideways scroll;
`design/previews/fl-after-sentences-wide.png` refreshed.

### 2026-10-28 — merged to `main`: live on the Vercel address

John: "make it live … on the Vercel address unless you can think of a reason not to". No
reason found: `main` held only the first two commits (the spec and mock-ups), so it was
fast-forwarded to the branch at `403e6a6`; `npm run check` (14 + 14 + 12), lint and the build
passed first. Vercel's statuses on that commit show two builds, the branch preview and the
production build of `main`, both "Deployment has completed" (22:04 UTC). The production
address can't be opened from here. The search and link-preview tags already name
`https://lightreader.baish.net/`, so they'll be right once John adds that domain. **Still for
John:** add `lightreader.baish.net` to the lightreader project in Vercel (not another
project), switch on Web Analytics, then Search Console, the baish.net hub card and the
overview PDF (PLAN stage 7). In clockwheel, when there's access: Lightreader on the house
style's list of 24-hour exceptions.

### 2026-10-28 — "Looking ahead"; side-by-side cards centred (branch `claude/nice-goodall-j1r6wu`, not yet on `main`)

**John:** "Coming up" renamed "Looking ahead" (the heading in `sentences/index.ts`, the
`after` key in `App.tsx`, the check); and Darkness to sit vertically centred against Across
the UK. **What:** `.groups` now centres side-by-side cards (`align-items: center`), which
does that, but also floats "Records and runs" halfway down beside the much taller "Looking
ahead"; picture `design/previews/fl-after-sentences-wide.png` sent to John to decide
whether to keep it for every pair. **Verified:** `npx tsc -b`, lint, `npm run check`
(14 + 14 + 12); 1200px and 390px with touch, no errors, no sideways scroll. Not merged.

### 2026-10-28 — the sentence cards arranged automatically (branch `claude/nice-goodall-j1r6wu`, not yet on `main`)

**John:** rather than centring every pair, "auto arrange placement and width of boxes": in
today's case Today, This fortnight and Records and runs one above the other on the left, and
Looking ahead on the right.

**What:** `src/lib/layout.ts` (`arrange()`, `bestSplit()`) and `CardRun` in `Sentences.tsx`
replace the two-to-a-row grid, the centring tried before and the lone-card rule. On a
computer:
- each run of cards between full-width ones keeps its order, reading down the left column
  then down the right;
- the split is where the two columns are most even, the least empty space beside the shorter;
- with three or more cards, the last may instead span the width under the two columns, when
  that leaves less empty space;
- two single cards side by side are centred on each other, which gives John's Darkness
  against Across the UK;
- heights are measured as drawn, and again whenever a card changes size (ResizeObserver).
  Only cards in a column are measured, so the choice can't flip back and forth.

On a phone the columns stack, so the order is unchanged. Today in Reading, Brighton and
Berwick: Today, This fortnight and Records and runs on the left; Looking ahead on the right;
Darkness centred beside Across the UK, with Direction across the foot.

**Also found and fixed:** 4.2's distance check in `Compare.tsx` imported `towns.ts`, which put
the whole town list into the main script (155 KB compressed went to 177 KB, the build's
500 KB warning). That version is live on `main` now. The bearing and distance sum moved to
`src/lib/geo.ts`; the main script is back to 155 KB compressed.

**Verified:** `npx tsc -b`, lint, `npm run check` (14 + 14 + 13; new: `arrange()` on today's and
the bottom run's real heights). In Chromium at 1200px (also 900px) for RG1, TD15 and BN1, and
at 390px with touch: no errors, no sideways scroll, the phone order unchanged; the stage 5 run
again. Pictures `design/previews/layout-*.png`.

### 2026-10-28 — "Looking ahead" and the arranged cards live

John said put them live. `main` fast-forwarded to `b7ddd2c`; Vercel's production build of
`main` completed at 22:20 UTC (its status on the commit). Addresses given to John, by the
pattern in HOUSE-STYLE §10 (not opened from here): `https://lightreader-git-main-john-baish.vercel.app`
(the branch address of `main`, always the latest live build), and probably
`https://lightreader.vercel.app` or `https://lightreader-john-baish.vercel.app` as the
production address.

### 2026-10-28 — PARKED for the night

Everything is committed and pushed; `main` and `claude/nice-goodall-j1r6wu` are the same
(`e4561c9` plus this note). John confirmed `https://lightreader.vercel.app` works. Link
previews show no picture yet, as expected: the `og:image` points at
`https://lightreader.baish.net/`, which isn't set up (John agreed to leave the tags as they
are). Nothing is half-done.

**For the morning (John's steps first):**
1. Add `lightreader.baish.net` to the **lightreader** project in Vercel, and switch on Web
   Analytics.
2. Search Console: submit the sitemap and request indexing.
3. The baish.net hub card for Lightreader, the overview PDF, and Lightreader in the house
   style's 24-hour exceptions (all in clockwheel; needs access).

### 2026-10-28 — a note for the morning: the top card after dark

John, just before stopping: once it's dark, the top card could switch to tomorrow's sunrise
and tomorrow's sunset. Noted in PLAN ("For John to come back to") with the two points to
settle (which moment is "dark"; the headings); nothing built. Docs only.

### 2026-10-28 — the top card after dark; the next equinox; Compare's hint (branch `claude/nice-goodall-j1r6wu`, not yet on `main`)

**John:** agreed the after-dark top card (dark = half-light over; "Tomorrow · …" with sunrise
and sunset); Compare's example postcode BS1; the next equinox in "Looking ahead" with its date,
days from now and sunset.

**What:**
- `headline.ts`: from the minute half-light ends (as shown, rule C), "Tomorrow · Thursday
  October 29th" with "Sunrise 06:52 · Sunset 16:43" (stacked on a phone). No change where
  half-light lasts all night.
- `comingUp.ts`: `equinoxLine()`, from Astronomy Engine's `Seasons()` (UK date of the moment;
  checked against the published 2026–2028 equinoxes), always shown and sorted by date with the
  rest: "Spring equinox: Saturday March 20th, 143 days from now, with sunset at 18:16."; "today"
  or "tomorrow, …" when close. Draft wording.
- `Compare.tsx`: the hint reads "Christmas, 14/7 or BS1". The refusal message still says "(like
  TR18)".

**Figures checked independently** with `SearchRiseSet` for Reading: sunset 18:16:29 on March
20th 2027, 19:00:34 BST on September 23rd 2027, tomorrow 06:50:07 / 16:44:27 (for the check's
date). **Verified:** `npx tsc -b`, lint, `npm run check` (14 + 15 + 13; new: the equinox on
four dates, the top card at 17:20 and 17:21). In Chromium at 1200px and 390px with touch, Reading
at 17:00 and 18:30 today: no errors, no sideways scroll. Pictures
`design/previews/after-dark-*.png`, `looking-ahead-equinox-narrow.png`, `compare-bs1-narrow.png`.


### 2026-10-28 — Compare's refusal example KT12; live

**John:** Compare's message for something it doesn't know now says "type its postcode (like
KT12)" (was TR18; `compare.ts`). Then he said put it live: `main` fast-forwarded to the branch,
with the top card after dark, the next equinox and the BS1 hint. **Verified:** `npx tsc -b`,
lint, build, `npm run check` (14 + 15 + 13).

### 2026-10-28 — the ribbon's "Now" and brackets: mock-ups for John (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John** (from his phone at 05:45) asked for "Now 05:46 Dark" (the light now) and brackets
like "06:15 (1h 29m)". Built as a switch for the mock-ups only (`MOCK` in `SkyRibbon.tsx`,
`?ribbon=a` or `?ribbon=b`; without it the ribbon is as live): both add the light now after
"Now" ("Daylight" in the day, the key's word); **A** gives each change's time from now ("06:15
(29m)"), **B** how long the light it leads into lasts ("06:15 (35m) Half-light", and "Now 05:46
Dark (29m left)" on a phone). On a computer the bracket would crowd the labels where changes
come close (tried first: they overlapped), so there it's a third line under the word, and the
label rows are taller. Pictures `design/previews/ribbon-now-options-*.png` (Caversham, RG4, dark
mode, 05:46 and 13:00). No errors, no sideways scroll. Waiting for John's choice; to be tidied
before going live.

### 2026-10-28 — "Now 05:46 Dark (29m left)" (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** the brackets on every change looked cluttered; keep only the light now and how long
it has left. **What:** the mock-up switch and options A and B are gone; the other labels are
as live. `nowLight()` in `ribbon.ts` (from the minutes shown); phone: "Now 05:46 Dark (29m
left)"; computer: "NOW / 05:46 / Dark / 29m left" beside the strip, which stays the same
height. **Verified:** `npx tsc -b`, lint, build, `npm run check` (14 + 15 + 14; new: RG4 at
05:46, 13:00 and 20:00). Chromium at 1200px and 390px with touch, dark mode: no errors, no
sideways scroll. Pictures `design/previews/ribbon-now-left-*.png`.

### 2026-10-28 — "Light", plain words on a phone, no repeated length (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** "Light" rather than "Daylight" after "Now" (matches "Dark", echoes the name; the key
keeps "Daylight"); on a phone "Dark (29m left)" not bold; when it's true night now, the fold's
note drops the length the "Now" line already gives ("True night (folded: tap to open)").
**Verified:** checks 14 + 15 + 14, tsc, lint, build; Chromium at 1200px and 390px with touch at
05:46, 13:00 and 20:00: no errors, no sideways scroll. Pictures refreshed.

### 2026-10-28 — "tap to extend"; the Now line live

**John:** the fold's note says "(folded: tap to extend)" (was "tap to open"); then put it live.
`main` fast-forwarded to the branch, with "Now 05:46 Dark (29m left)", "Light", and no repeated
true-night length. **Verified:** checks 14 + 15 + 14, tsc, lint, build; Chromium at 1200px and
390px with touch: no errors, no sideways scroll.

### 2026-10-28 — "Looking back"; live

**John:** "Records and runs" renamed "Looking back" (pairs with "Looking ahead"; the card
usually has two or three lines: at most three, none on about a week round the longest day).
`sentences/index.ts`, the check, SPEC §6 annotated. Then live: `main` fast-forwarded.
**Verified:** checks 14 + 15 + 14, tsc, lint, build; Chromium at 1200px and 390px with touch
(RG1, TD15, BN1): the card arranged as before, no errors, no sideways scroll.

### 2026-10-28 — no weekdays in Looking back, Looking ahead and "Is it light at…?" (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** remove the days of the week in those three, unless the date is one to six days
ahead, when the day goes in brackets. **What:** `dayIn()` and `daysIn()` in
`sentences/words.ts` (the year as before, over 300 days away), used by `records.ts`,
`comingUp.ts` and `lightAt.ts`: "The sun rises after 07:00 from November 3rd (Tuesday) to
February 23rd.", "Earliest sunset: … from December 8th to December 17th", "Half-light lasts
past 17:30 from February 2nd." Today itself has no bracket ("December 11th and December 12th
(Saturday)" on the 11th). Other groups, Compare and the year card keep their weekdays.
**Verified:** checks 14 + 16 + 14 (every expectation updated to the real output; new: the rule
at 0, 1, 6 and 7 days, past dates, the year); tsc, lint, build; Chromium at 1200px and 390px
with touch: no errors, no sideways scroll.

### 2026-10-28 — the year card's chosen day: mock-ups (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** remove the red date heading when a day is chosen, at least on a phone; the strip's
label in full ("Saturday January 16th", was "Sat January 16th"); no weekday in the sentences
("On January 16th the sun rises …"). Compare unchanged. **What:** `kicker-chosen` hidden on a
phone (`global.css`), kept on a computer for now; today's own detail keeps its heading (there's
no strip to name it). `compareDate(…, weekday = true)`: the year card passes `false`. The
label column on a computer is 175px in the year card so the full name fits on one line.
Pictures `design/previews/year-day-phone.png`, `-computer-a.png` (heading kept),
`-computer-b.png` (heading removed, shown by adding the phone's rule in the browser only).
**Verified:** checks 14 + 16 + 14, tsc, lint, build; no errors, no sideways scroll.

### 2026-10-28 — option B for the year card; "1h 12m" kept together; live

**John:** option B (no heading above a chosen day on a computer either; today keeps its
heading); keep "1h 12m" together everywhere; put it live, with the weekday change from earlier
this morning. **What:** `.kicker-chosen` hidden at every width; `duration()` in `format.ts` joins
hours and minutes with a non-breaking space (the checks' expected strings use ` `). `main`
fast-forwarded. Pictures `design/previews/year-day-phone.png` and `year-day-computer.png`.
**Verified:** checks 14 + 16 + 14, tsc, lint, build; Chromium at 1200px and 390px with touch
(year card, sentence cards, the ribbon's Now line): no errors, no sideways scroll.

### 2026-10-28 — PARKED

Everything is committed and live; `main` and the branch are the same. Nothing is half-done.
**For John:** the `lightreader.baish.net` domain and Web Analytics in Vercel, then Search
Console. **Needs clockwheel access:** the baish.net hub card, the overview PDF, and Lightreader
in the house style's list of 24-hour exceptions.

### 2026-10-28 — "Pace of change": mock-ups for John (branch `claude/nice-goodall-j1r6wu`; nothing on the page)

**John** asked for design options for a new card before "Day by day": a line of daylight
gained or lost each day over the year, today marked, and two sentences under it. Three options
for Caversham (RG4): **A** the line with the area above zero in the daylight colour and below
in the very-dark colour, labelled "Days getting longer/shorter"; **B** the line alone; **C**
today's figure large, a short chart under it. `design/pace-of-change-mockup.html` (a standalone
page; it loads the built stylesheet from `dist/`, so copy it into `dist/` after `npm run build`
to view), pictures `design/previews/pace-of-change-computer.png` (light) and `-phone.png`
(dark). **Real figures** (sun.ts, checked separately with `SearchRiseSet`): today −3m 40s a day
(219.8 s); over the next week daylight falls by 25m, 4.2% (9h 54m to 9h 29m); the fastest loss in
the span is 234.5 s a day on September 24th, 25th and 26th (a near-tie, shown 3m 54s); the
fastest gain 238.2 s on March 18th and 19th 2027 (3m 58s). Wording drafted. No errors, no
sideways scroll at 1200px or 390px with touch.

### 2026-10-28 — "Pace of change" built, option A (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** option A on phone and computer; "around" for near-tied days; "was" once the
fastest has passed, then the fastest of the other way to come. **What:** `src/lib/pace.ts`
(worked out in the worker with the year; `YearView.pace`), `src/components/Pace.tsx` between
"The year in light" and "Day by day", styles `.pace-*` in `global.css`. The sentences (drafts):
"Daylight is shrinking by 3m 40s a day, and by 4.2% (25m) over the next week."; while the season's
fastest is ahead, "The most it shrinks in a year is 3m 54s a day, around September 25th."; once
past, "The most it shrank was …" and "It will grow fastest around March 18th, by 3m 58s a day."
Days within half a second of the fastest are a near-tie, and the middle one is named. The y-axis
reaches 4m 50s either way (Berwick's fastest is 4m 38s). **Verified:** checks 14 + 16 + 15 (new:
RG4 on October 28th, September 1st and December 25th, with real figures); tsc, lint, build;
Chromium at 1200px and 900px, and 390px and 375px with touch, light and dark (RG4, TD15, TR18): no
errors, no sideways scroll. Pictures `design/previews/pace-built-*.png`.

### 2026-10-28 — "About these figures" off the opening page (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** remove "About these figures" from the page a first-time visitor sees before
entering a postcode. **What:** `App.tsx` shows `<About />` only once a postcode is chosen
(also while changing postcode, as the figures are still below); `design/landing-wording-2026-10-28.md`
noted. **Verified:** checks 14 + 16 + 15, tsc, lint, build; Chromium at 1200px and 390px with
touch: the opening page has only the heading, line, box and footer; after typing RG4, "About
these figures" is at the foot; no errors, no sideways scroll.

### 2026-10-28 — the top card's middle state from sunset (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** "Today's sunset" and "Tomorrow's sunrise" from sunset, not once the sun is highest.
**What:** `headline.ts`: today's sunrise and sunset until sunset (at the minute shown, like the
change at dark); then today's sunset and tomorrow's sunrise; then, once dark, tomorrow's sunrise
and sunset. SPEC §5 annotated. **Verified:** checks 14 + 16 + 15 (the top card at 11:48, 16:45,
16:46, 17:20, 17:21 and 22:00, Reading, October 27th); tsc, lint, build; Chromium at 1200px and
390px with touch at 12:00, 16:50 and 18:30: the three states, no errors, no sideways scroll.
**Mistake on the way:** rewriting the top card's check removed the "Now … left" check beside it;
caught by the type check and put back unchanged.

### 2026-10-28 — side-by-side cards line up at the top again; "Reading's is at …" out (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** undo the centring that moved Darkness down beside Across the UK, and remove "Caversham's
is at 16:44" from Across the UK. **What:** `.group-pair` removed (`Sentences.tsx`, `global.css`), so
two single cards side by side line up at the top like the rest. `acrossUk.ts`: the visitor's own
sunset is said only when it's beyond both ends ("; Penzance's is later still, at 17:08."). Checks
updated (Reading today and at midsummer). **Verified:** checks 14 + 16 + 15, tsc, lint, build;
Chromium at 1200px (Darkness and Across the UK both start at the same height) and 390px with touch:
no errors, no sideways scroll. Picture `design/previews/darkness-across-top.png`.

### 2026-10-28 — Pace of change wording; the day table centred (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** "reducing"/"reduces" and "increasing"/"increases" (not shrinking or growing); once the
fastest has passed, "The most it reduces is 3m 54s a day, which happened this year around September
25th."; then "It will increase fastest around March 18th, by 3m 58s a day."; the note under the chart
removed; in "Day by day" the times centred under their headings. **What:** `pace.ts`, `Pace.tsx`,
`global.css` (every column but the date centred; the clock-change rows unchanged). A season's
fastest always falls in the same calendar year as the rest of that season to date, so "this year"
is always true. **Verified:** checks 14 + 16 + 15 (expectations updated to the new wording); tsc,
lint, build; Chromium at 1200px and 390px with touch: no errors, no sideways scroll. Picture
`design/previews/day-table-centred.png`.

### 2026-10-28 — live: Pace of change and the rest

**John:** make it all live. `main` fast-forwarded to the branch: "Pace of change", "About these
figures" off the opening page, the top card's middle state from sunset, side-by-side cards lined up
at the top, Across the UK without the visitor's own sunset, the Pace of change wording and the
centred day table. **Verified:** checks 14 + 16 + 15, tsc, lint, build first.

### 2026-10-28 — the equinox line without its sunset (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** drop "with sunset at …" from the equinox line: "Spring equinox: March 20th, 143 days
from now." (`comingUp.ts`; checks and SPEC §6 updated). **Verified:** checks 14 + 16 + 15, tsc,
lint, build.

### 2026-10-28 — side-by-side cards fill their columns: for John to look at (branch `claude/nice-goodall-j1r6wu`, not on `main`)

**John:** could the blank space beside a shorter column be the card's own shading instead (This
fortnight, Darkness)? **What:** the last card in each column stretches to fill it (`.group-col >
.group:last-child { flex: 1 0 auto }`, columns stretched), so both columns end level. The
arrangement measures each card's own height (top to the end of its sentences plus padding,
`naturalHeight()` in `Sentences.tsx`), so the stretching can't change which column a card goes in.
Phones unchanged (one column). **Verified:** checks 14 + 16 + 15, tsc, lint, build; Chromium at
1200px (light and dark) and 900px (RG4, TD15): both columns end at the same height, the layout
stays put, no errors, no sideways scroll; 390px with touch unchanged. Pictures
`design/previews/cards-filled-*.png`. Held with the equinox change until John has seen it.

### 2026-10-28 — live: the equinox line and the filled columns

**John:** "I love this. Make it all live." `main` fast-forwarded to the branch: the equinox line
without its sunset, and the last card in each column filling it. **Verified:** checks 14 + 16 + 15,
tsc, lint, build first.

### 2026-10-28 — on the baish.net hub (clockwheel `eeb5c73`)

**John:** the site is live at `lightreader.baish.net`; the hub card to use the link-preview
wording; search description option A. **What (in `JohnBaish/clockwheel`):** `landing.html` gains
a Lightreader card after Hindcaster ("Sunrise, sunset and light-based facts for English places
you choose."); the hub's search description becomes "Free browser tools by John Baish: radio
clocks, backtiming, flowcharts, yesterday's weather, and sunrise and sunset times." (naming every
tool came to 191 characters); `SEO-HANDOVER.md` gains Lightreader's column. Merged to clockwheel's
`main`; both Vercel builds completed. Pictures `design/previews/baish-hub-lightreader-*.png`.
**Still to do:** the overview PDF and the 24-hour exceptions in clockwheel's house style; John's
Search Console steps (Lightreader's sitemap and indexing; re-request indexing of www.baish.net for
the new description).

### 2026-10-28 — PARKED

Everything is committed and live (Lightreader `main` and the branch the same; clockwheel `main`
has the hub card). Nothing is half-done. **Waiting on John:**
1. Search Console: Lightreader's sitemap and Request indexing; re-request www.baish.net.
2. Whether to add searchable text to the opening page (a short folded "what it is" section, or a
   shorter "About these figures"); drafts offered, not written.
3. Then, in clockwheel: the overview PDF, and Lightreader on the house style's list of 24-hour
   exceptions (§15).

### 2026-10-29 — dark mode follows the device (branch `claude/sharp-ritchie-uzbr9y`, merged)

Dark mode now follows the device's own light or dark setting until the visitor uses the switch (John,
replacing "light by default"). Only a choice that differs from the device is kept (`'light'` or
`'dark'`); setting the switch back to match the device removes it, and the page then changes live
when the device does. `src/lib/theme.ts` and the script in `index.html` (same rule, before the page
draws). `HOUSE-STYLE.md` re-copied from clockwheel `cba1629` (§2: every tool has dark mode, following
the device; §16: built in from the start).

**Verified:** `npx tsc -b`, lint, `npm run check`, build. In Chromium at 1200px, and 390px with touch:
a light device opens light and a dark one dark; the switch keeps the other choice across a reload;
switching back to match the device clears it; with nothing kept, the page follows the device changing
live, and a kept choice isn't overridden; printing stays light; blocked storage follows the device and
the switch still works; no errors, no sideways scroll (34 checks per site). **Couldn't be checked:** a
real phone changing at dusk. Merged to `main` at John's word.

### 2026-10-29 — project tracker line (notes only, straight to `main`)

At John's request: a line in the key points asking future sessions to update
this project's file in the project tracker (`JohnBaish/baish.net-directory`)
when something significant changes.

### 2026-10-29 — house style re-copied (notes only, straight to `main`)

From clockwheel `aa12cd6`: §10 describes the project tracker
(`JohnBaish/baish.net-directory`) and when to update it; §16 adds the tracker to
starting a new tool. No app code changed.

### 2026-10-30 — sharper dark-mode text (branch `dark-text-smoothing`, merged the same day)

Macs draw light text on a dark page with heavy, soft edges, most of all the Caprasimo headings (found in
Riverwatcher's mock-up; "way better" with finer smoothing, John, on a MacBook). `global.css`, in the
screen-only dark block straight after the dark colours: `:root[data-theme="dark"] body {
-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }`. Only macOS browsers use it;
light mode unchanged. Dark mode always sets `data-theme="dark"`, including when following the device
(checked in `theme.ts` and `index.html`). `HOUSE-STYLE.md` re-copied from clockwheel `674122d` (§2 the
smoothing rule; §3 never bold Caprasimo).

**Verified:** build, lint (known warnings only), `npm run check`. In Chromium at 1200px and 390px with
touch, light and dark devices, every main screen: smoothing `antialiased` in dark only, `auto` in light; no
errors; no sideways scroll. No element drawn in Caprasimo above weight 400 (no faked bold) on any screen.
**Couldn't be checked:** how a Mac actually draws the text (this container runs Linux); John to look on
his MacBook.

### 2026-10-31 — house style re-copied (notes only, straight to `main`)

From clockwheel `1335025`: §10 asks sessions to run `node site/check-tracker.mjs` in
`JohnBaish/baish.net-directory` before committing tracker changes, as does the tracker line in the
key points above (John). No app code changed.

### 2026-10-31 — house style re-copied (notes only, straight to `main`)

From clockwheel `9edeea5`: tracker changes go straight to the tracker's `main`, John's standing
permission even when a session was given its own branch (§10 and the tracker line in the key points
above). No app code changed.

### 2026-10-31 — Search Console done (John)

**John:** point 1 of the parked list is done: Lightreader's sitemap submitted and indexing
requested in Search Console, and indexing requested again for www.baish.net (SEO-HANDOVER
checklist items 16–17). **Still waiting on John:** whether to add searchable text to the opening
page; then, in clockwheel, the overview PDF and Lightreader on the house style's list of 24-hour
exceptions (§15). Docs only.

### 2026-11-01 — house style re-copied: Lightreader's 24-hour times; in the overview (notes only, straight to `main`)

From clockwheel `b31863e` (from the Refueller session): §15 now lists Lightreader's 24-hour times ("06:48") as an agreed
exception beside Clockmaker's (John, 27 October), and §1 and §16 describe the baish.net overview in two parts. Lightreader
has its own section in clockwheel's `design/overview/baish-net-overview.md` and four pages in
`baish-net-pictures-2026-11-01.pdf`, from the live site. That clears the second next step left by the October 28th park.
No app code changed.

### 2026-11-01 — house style re-copied: tidy branches as you go (notes only, straight to `main`)

From clockwheel `a6cb099`: §10 now asks sessions to delete a branch as soon as it's merged, keep unmerged ones only for
work worth returning to (noted in the project's notes), tag dead unmerged work before deleting, check merged status with
full history (cloud copies are often shallow), and list branches for John to delete, as cloud sessions can't (John).
No app code changed.

### 2026-11-01 — "Delete merged branches" workflow (straight to `main`)

A "Delete merged branches" workflow (`.github/workflows/tidy-branches.yml`, Run workflow only, nothing scheduled): deletes only branches fully merged into `main`, never `main`, and only if a branch hasn't moved since it was checked; "Only list" (ticked by default) changes nothing; named unmerged branches can be added, each kept as an `archive/<name>` tag first. Added because cloud sessions can't delete branches (John: automate it, with no danger to the websites; the sites build from `main`, and deletions made by the job start no other workflows). Tested against a pretend GitHub here: the trial changed nothing; the real run deleted the merged branch and the named one (kept as a tag), and refused `main`. House style re-copied from clockwheel (§10 mentions it).

### 2026-11-01 — house style re-copied: sessions delete merged branches themselves (notes only, straight to `main`)

From clockwheel `5086657`: §10 now asks a session to run the "Delete merged branches" workflow itself after a merge (trial run
first, then the real run, then check the branches are gone and log it), rather than listing branches for John (John). No app code
changed.

### 2026-11-09 — house style and fresh look re-copied (notes only, straight to `main`)

From clockwheel `49cbf9e`: §6 adds "A phone held sideways" (a short screen is `max-height: 500px`; keep the top small; no chart, map or pop-up taller than the screen; draggable things shorter than it; 16px boxes), §10 and §11 check at 844×390 with touch too, and the fresh-look review now does every pass sideways as well (its `SKILL.md` and report template, re-copied); also the November 5th §2 section on reviewing dark mode colours. No app code changed.

### 2026-11-14 — house style re-copied (notes only, straight to `main`)

From clockwheel: §2 now records the darker dark page (`#24211e`), the card shadow, raised panels
`#403b35` with `#ea9862` accents, and coloured state edges. No app code changed.

### 2026-11-23 — searchable text on the opening page: a draft for John (branch `claude/busy-meitner-3z7m8h`, not merged)

**John** asked for the opening-page text (SEO-HANDOVER step 9) to be drafted and mocked up. `src/components/OpeningAbout.tsx`,
modelled on standalone Backtimer's folded sections (styles `.opening-about` in `global.css`, copied from Backtimer's): under the
postcode card, only before a postcode is chosen, a heading "Free sunrise, sunset and twilight times for England" and three closed
parts: "What does Lightreader show?", "Civil, nautical and astronomical twilight" (the four bands with their swatches) and "How
do I use Lightreader?". Draft wording. Fact checked: England's southern tip is about 49.96° N, so the sun stays above 18° below
the horizon at midnight whenever its declination is above about 22.0°, which happens for some weeks round every midsummer.
**Verified:** tsc, lint, build, `npm run check` (14 + 16 + 15); Chromium at 1200px and 390px with touch, light and dark: no
errors, no sideways scroll, the fold lines 39px (computer) and 46px (phone), and the section gone once a postcode is chosen.
Pictures `design/previews/opening-text-2026-11-23/`.

**Live (2026-11-23):** John: "No changes. Let's publish it." `main` fast-forwarded to the branch, wording exactly as drafted.
For John: in Search Console, URL Inspection of `https://lightreader.baish.net/`, then Request indexing.

### December 17th 2026: "Share this month" in the Home Screen version; phone prints without blank pages (branch `claude/charming-carson-oz9z09`, merged and live the same day; Claude Code)

**John:** "Print this month" did nothing at all in the Home Screen version (a Home Screen app has no printing). He chose
option A: there, the button becomes "Share this month", a picture of the month for the share sheet, with the chosen day
marked. **What:** `isHomeScreenApp()` (`display-mode: standalone`, or Safari's `navigator.standalone`) and `monthImage()`
in `src/lib/shareImage.ts`: the computer's table in the light colours (groups tinted, today's row tinted with its tag,
the day chosen with "See all of …" with a dark bar), heading "Day by day", the place and month, the credit line. Words
(drafts): "Day by day in Caversham (RG4), December 2026, from Lightreader." (", with December 22nd marked" for a chosen
day), title "Lightreader: Day by day". Safari and computers keep "Print this month". **Also:** a test print at phone
width gave the table then two blank pages (the page swapped from the cards to the table part-way through printing);
the button now draws the table first (`printing` in `Year.tsx`), giving one page. **Verified:** tsc, lint, checks
(14 + 18 + 15), build; Chromium with the Home Screen mode faked: the button, the picture (today, and December 22nd
marked), the share words, no errors, no sideways scroll; Safari mode and computer still "Print this month"; test prints
at 390, 375 and 1200px one A4 page each. **Couldn't check:** a real iPhone (the share sheet offering Print for a
picture; Safari's own print). **For later (John):** similar buttons in the other sites may also do nothing from a Home
Screen icon. The other sites were fixed the same way the same day (see clockwheel's and flowcharter's notes). Then
the branch was deleted with "Delete merged branches" (trial run first, then the real run); `main` is the only branch.

### 2026-12-10 — "today" and "tomorrow" in place of dates: mock-ups for John (branch `claude/cool-archimedes-iwmu11`, not merged)

**John** asked which dates turn into "today" and so on as the days pass. Few did: runs started "from December 10th" on
December 10th, tomorrow was "December 26th (Saturday)", and a turning point vanished on the day itself (no "Shortest
day: today"). **What:** `dayIn()`/`daysIn()` (`sentences/words.ts`) give "today" and "tomorrow" (weekday brackets two to
six days ahead), with `onDay()` for "on …"; `comingUp.ts` lets today be a turning point (yesterday added to its list; a
run starts no earlier than today), "Shortest day: tomorrow, with …", "Spring equinox: tomorrow."; `lightAt.ts` "until the
clocks go forward tomorrow", and "Even today, the darkest evening, half-light ends at 16:35." Covers Looking ahead,
Looking back, "Is it light at…?" and Pace of change. **Then (John, same day):** "from today" was misleading when the
run began earlier, so a run now shows from its real first day (the list looks back 30 days, `RUN_LOOK_BACK`) and the
line stays until the run ends: "Earliest sunset: 15:55, every day from December 8th to December 17th", "…the very
earliest are on December 12th and today", then "were" once they've gone; the shortest and longest day go after their
day. The old code cut every run at the day looked at, so on December 10th it said "from December 10th"; checked
against Astronomy Engine directly: RG4 sunset shows 15:55 from December 8th to 17th, sunrise 08:09 from December 25th
to January 5th. **Verified:** tsc, lint, build, checks
(14 + 17 + 15; new: the countdown on December 10th to 30th); Chromium as an iPhone 13, dark, clock set to
December 10th, 12th, 14th, 17th, 21st, 25th and 31st: the card as above, no errors, no sideways scroll. Pictures
`design/previews/today-tomorrow-2026-12-10/`.
**Then (John, same day):** option B, the "Now" tag, and weekday alone for recent past days. `dayIn()`: "yesterday", and
two to six days back the weekday alone ("Tuesday"). A run that includes today starts with `NOW` ("{{now}} ", in
`words.ts`; `Sentences.tsx` draws it as `.now-tag`, accent-700 with the page colour as text; `plainText` "Now: "), reads
"every day since Tuesday and until December 17th" ("every day from today until …", "… ending today"), drops "Within that
period", and sorts first; "Shortest day: today" is tagged too. Tied days don't mix "Saturday and yesterday" (both by
weekday). Pace of change drops "around" for a named day ("which happened yesterday", "which it reaches tomorrow",
"which happened on Thursday"). Checks 14 + 18 + 15; pictures refreshed (phone light and dark, computer), no errors, no
sideways scroll.
**Then (John, same day):** the hour lines too: a short run we're in now ("**Now** The sun rises after 08:00, every day since
Sunday and until January 17th"), found by looking back `LONGEST_RUN_DAYS`, takes its event's place at the top; only runs
no longer than Looking ahead's window (`sinceUntil()`), so "after 06:00 since August 22nd" never shows. A year scanned
day by day for RG4: Now hour lines only for the winter runs (before 16:00, November 30th to December 25th; after 08:00,
December 13th to January 17th). Today's card gains "Now The sun sets before 16:00 …" in place of "First sunset at 16:00 or
later: December 26th". Checks 14 + 18 + 15, lint, build; Chromium as an iPhone 13 and at 1200px, December 10th and 13th:
no errors, no sideways scroll, sentences in about a second as before. **Live** at John's word.

