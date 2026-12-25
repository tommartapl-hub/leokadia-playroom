# Progress

Read `docs/MASTER_PROMPT.md` first, then this file, then continue from the next unfinished step.

## Tom's last additions, 25 December 2026 (branch `dinosaurs`, on this PC only, not published)

| Asked for | What was built |
|---|---|
| Dinosaurs | `src/activities/dino`: eggs, digging, feeding, a day in the valley |
| Blink and a second walking pose | Leokadia on Home (`tests/leo.ts`) |
| Slower opening | About 11 seconds, with a tap to go on (`tests/intro.ts`) |
| Pirates, oceans | `src/activities/pirate` and `ocean`; both on the new beach room of Home, with the gems and swimming |
| Gem stones and rocks, with the digging | `src/activities/gems`: dig, crack, polish, collect 12; and a topic "Gems and rocks" in Encykleokadia |
| Values, respect and manners, in Polish and English | "Kind hearts / Dobre serduszka", `src/activities/kind`: 12 short stories with a choice. A less kind choice is never told off, it only shows what happens |
| More countries | France, Spain, Greece, Norway, the USA, Peru, China and South Africa |
| Check everything, add what is missing, bells and whistles | Six games from the library plan that were never built: dot dice, more or less, number trail, make five and ten (src/activities/numbers), mix the colours (art/mix.ts), hide and seek with in, on, under, behind, next to (words/hide.ts). They get harder or easier by themselves (src/core/mind.ts). My treasures (src/ui/treasures.ts): everything collected, on one page. Visitors and evenings on Home (src/ui/visitors.ts). 168 recordings. `npm run test:think` |

`npm run test:adventures` plays all four new games. Pictures are drawn and finished on Kaggle (`tools/build-notebook.ts`, `tools/build-finish.ts`, `tools/place_art.py`).
The voices for these are made on Kaggle too (`voice/kaggle_pack.py`, private dataset, deleted when the recordings are finished; Tom and Marta agreed).
The new Polish lines were checked by Claude and not by Marta; Tom decided this. It is written in `voice/approved-polish.json`.
## Where we were (24 December 2026)

The website has the version of 24 December, commit 0598ac6 (published with Tom's yes; before that it still had the build of 22 December). Tom's review of that version is on the local branch `tom-review-1` (restore point: tag `before-tom-review-1`). Tom said yes to publishing it on 24 December 2026.

### Tom's review, 24 December (branch `tom-review-1`)

| No. | What was found | What changed |
|---|---|---|
| 1 | Resetting was only in the grown-ups' corner | Press-and-hold button on the sticker page |
| 2 | Things on Home were set in rows and took no notice of the painting | `src/ui/rooms.ts`: every thing has a spot in the painting, with a soft shadow |
| 3 | `fitGrid` put a short last row on the left | A short row is centred; one tile alone is avoided |
| 4 | Grandma Bear only said "Yum" | She waves, says "Let's cook!" (`ck_title`, approved) and opens the cooking game |
| 5 | The white box was a rough stand-in goal kept in an old saved copy; the real goal also stood on the fence | Stand-ins never reach a build (`src/core/drafts.ts`); goal, keeper and crowd are placed from the painting; flicks are aimed at the target's height |
| 6 | Bubbles were white on light water | Dark outline, highlight, five colours, different sizes |
| 7 | The website still had the build of 22 December, without Encykleokadia | Big book on Home; button to look for a new version; dot on the gear; message when a section did not load; Update now always reopens the app |
| 8 | Nothing broken | The test now also covers hints, zoom buttons, closing the list, and progress after opening the app again |

`npm run test:review` checks all of this. Things to know: the `[hidden]` rule is now `!important` everywhere, and a new thing on Home needs a spot in `src/ui/rooms.ts`.
Tom asked for no more stops for approval of pictures: build straight through, Tom changes things afterwards.

| Step | Work | Status |
|---|---|---|
| 1-4 | Brief, notebook, style, Leokadia and the cast | Done. Maroon bows, maroon snow boots with a pink stripe |
| 5, 7 | Home, Let's count, the other 14 games, all screens | Painted and tested. The face game uses her painted face; the picnic guests each react in their own way |
| 6 | Football, five levels | Done; the medal, crowd cat and tile still need the last picture batch |
| 8 | Find Leokadia: Poland | Done, full crowd |
| 9 | The other nine scenes | Done |
| 10-11 | Encykleokadia: 12 countries, 5 topics, A-Z | Working, with photographs, 15 films and 42 real sounds, all credited |
| 12 | Full test, credits, iPad checklist | Credits made by `scripts/credits.ts`; checklist in `docs/IPAD_CHECKLIST.md`; full test passed on 24 December (37 parts; the alphabet part after two timing faults in the test itself were corrected). Still to do: record the rest of both voices (`voice/gen.py --voice tom-en --voice marta-pl`; needs about 4.4 GB of free memory, carries on where it stopped), iPad check, publishing |

Added by Tom on 22 December: space game, alphabet, swimming, cooking, foods, phrases, music, stories, puzzles, calm corner, surprise eggs and Guess the egg. All are built and tested.

Waiting for somebody:
- Marta: nothing waiting. All 1,168 lines on the list were approved on 24 December 2026, with no corrections (recorded in `voice/approved-polish.json`). Any Polish line added or changed after that still needs Marta's check.
- Tom: yes to publishing; yes to a WebKit test browser (a download); a safe way to preview on the iPad.

Things to know:
- Sounds: nobody in the building of this app can hear them. Real sounds need a person to listen before they go in. The 42 real sounds in Encykleokadia: Tom was given them to listen to on 24 December 2026 and said they are good. Tom also likes Marta's recorded voice (this is about the voice, not a check of the waiting Polish lines).
- The app saves itself for offline play; the two big sections are saved from the grown-ups' corner (`src/ui/packs.ts`, `packs.json`).
- Pictures that are only stand-ins live in `src/art/preview` and never go into the repository; `node scripts/check-content.ts` counts them.
## This PC (22 December 2026)

- Graphics: Intel built-in graphics only, no NVIDIA card. It cannot run FLUX.2 klein 4B at a useful speed, so pictures are made on Kaggle.
- Processor: Intel Core Ultra 5 235U, 15.5 GB memory, 266 GB free disk.
- The voice generator uses about 4.4 GB. Never run it beside an image model.

## Every screen in the app now, and its pictures

Nearly all current pictures are Fluent Emoji 3D files (103 of them) or shapes drawn by code. "New pictures" counts finished artwork, not attempts.

| Screen | Pictures in it now | New pictures (estimate) |
|---|---|---|
| Start and intro | 10 toys, Leokadia drawn by code | 14 |
| Home (6 tabs, a tile per game) | Tab and tile emoji | 12 |
| Let's count | 10 things to count | 13 |
| Find the number | Code-drawn bubbles | 4 |
| How many? | Same 10 things | 4 |
| Number train | Code-drawn train, emoji passengers | 14 |
| Pop in order | Code-drawn bubbles | 4 |
| Animals | 10 animals | 11 |
| Vehicles | 8 vehicles | 9 |
| My face | Face drawn by code, 5 parts | 12 |
| Feeding time | 5 animals, 5 foods | 21 |
| Big and small | 5 objects | 6 |
| Colours | Balloon in 7 exact colours | 4 |
| Shapes | 6 shapes, stay drawn by code | 2 |
| Memory pairs | Card backs, reused animals | 2 |
| Finger painting | Crayons, tools | 4 |
| Who's this? | Family photos (stay on the device) | 5 |
| Sticker book | 32 stickers on 2 pages | 42 |
| Celebration | Star and confetti | 4 |
| Break screen | Text and emoji | 2 |
| Grown-ups' corner | Controls | 1 |
| App icon | Existing icon | 2 |
| **Existing app, total** | | **about 190** |

Also in the app: Find Leokadia page menu and a playable Poland scene. Both were drawn by code before the brief, so the brief's step 8 replaces the art. The scene engine, find list, hint, saved progress and tests can be kept.

## Picture estimate

| Part | Finished pictures |
|---|---|
| Leokadia (4 versions, views, expressions, poses, football) and 4 supporting characters | about 60 |
| Existing screens | about 190 |
| Football | about 30 |
| Find Leokadia: 10 scenes x about 133 (40 groups, 40 singles, 30 props, 15 items, Leokadia, lookalikes, background layers) | about 1,330 |
| Encykleokadia: book, map decorations, tabs, stamps, A-Z | about 120 |
| **Total** | **about 1,730** |

Allowing 2 to 3 attempts per finished picture: roughly 3,500 to 5,200 pictures to generate. GPU hours are not known until the 10 test pictures are timed in step 2.

## Step 2 results (22 December 2026)

Two private Kaggle runs. Pictures are in `art/source/test-10` (slow setting, bfloat16) and `art/source/test-10-fast` (fast setting, float16).

| | Slow | Fast |
|---|---|---|
| Seconds per picture, one card | 71 | 9 (13 for wide backgrounds) |
| Made | 8 of 10 (backgrounds ran out of memory) | 10 of 10 |
| Cut-out, on the processor | 27 | 25 |

- Fast set, usable as drawn: Leokadia, bear, apple, fox (holds cheese, not a sandwich). Rejected: stork (legs, gloves), dragon (two tails, no arms), cow (extra tail stub, signature-like mark), pierogi group (man has a tail, cook wears two hats), both backgrounds (white ragged border; tiny fake writing under the goal).
- The slow stork, dragon and cow had better bodies. One try each is too few to say whether the fast setting makes more mistakes, but it gives about 7 tries in the time of one.
- Estimate at 3 to 4 tries per finished picture: 5,200 to 6,900 pictures, about 7 to 10 GPU hours on two cards, plus about 8 minutes of setup per session. Free allowance: 30 hours a week. Tiny sample, so check again after step 3.
- Cut-outs: only for approved pictures, in a session without a graphics card. About 10 to 12 hours in total.
- The queue took 30 to 40 minutes each time, so send large batches.
- For later prompts: ask for scenes painted right to all four edges; draw the goal and net separately; state limbs and tail plainly; make crowd people and animals one at a time and group them in code.
## Decisions and notes

- 22 Dec 2026: `docs/MASTER_PROMPT.md` replaces earlier plans, and wins over `docs/LIBRARY_PLAN.md`.
- 22 Dec 2026: Tom renamed the encyclopedia section to "Encykleokadia" (the brief first said "Encyloekadia").
- In Poland, the item "white eagle flag" becomes "Polish flag" at step 8.
- Smallest button is now 64 px (the app currently guarantees 48 px). To be raised as each screen is rebuilt.
- Polish waiting for Marta: `docs/POLISH_FOR_MARTA.md` (rebuild with `node scripts/polish-for-marta.ts`.
- Pushing to `main` publishes the live website automatically, so nothing is pushed to `main` until Tom says yes.

- Rebuild the notebook after changing `art/manifest.json` or `tools/make_art.py`: `node tools/build-notebook.ts`.
- Cut-outs use the BiRefNet model (MIT). Never use rembg's default model: it is not free for all uses.
- The `visual-rebuild` branch was only created at the start of step 2, on this PC. It is not on GitHub.
- 22 Dec 2026: Tom wants to wait for the whole build before publishing. Take the time to get it right; no early release.
- 22 Dec 2026: quality bar for Encykleokadia, the part that matters most to Tom: as if Britannica (trustworthy, rich real media) and Tinybop (beautiful, explorable, tap-to-discover pictures) had made it, with our own spin. Original art and layouts only, nothing copied from either.
- 22 Dec 2026: Tom does not want to check pictures or stop after each step: "I can change what I dont like after so just proceed to build the entire project". This replaces the STOPs in section 16. Still kept: every picture is looked at before use, the live website changes only after Tom says yes, and Marta approves new Polish before it is recorded.
- 22 Dec 2026: Tom picked Leokadia version C (cheeky, messy fringe, small sticking-out bunches) from the descriptions.

## Privacy check of the public repository

- No family photos, passwords, keys or original voice recordings found in the files tracked by git. This checked the current files, not every old version.
- Computer-made copies of Tom's and Marta's voices are already in the repository (chosen by Tom on 22 Dec 2026, before the brief). Question open: is that still wanted?

## Problems to settle later

- Size: the brief allows up to 300 MB of artwork and 500 MB of Encykleokadia media. That is close to the usual 1 GB limit for a GitHub Pages site. Check the limits before step 10.

- Big picture batches are plain lists in `art/lists/<batch>.txt`. Build one with `node tools/build-notebook.ts <batch>`. Kaggle keeps the originals (`playroom-art-<batch>-originals.zip`); only the choosing sheets are downloaded.
- Step 3 result: 72 of 72 made in 7 minutes of drawing (9.6 s each on one card). Stork try 1 is the stork reference; fox and bear references come from the test pictures. All 8 farmyard backgrounds had a rough white painted edge, so backgrounds are cropped by about 6% on each side.
- Reference pictures live in `art/references` and travel inside the notebook.
- 22 Dec 2026: Tom saw the design page (`docs/design/redesign.html`) and approved it ("brilliant"), including Home as a playroom whose objects are the buttons instead of tiles.

## Added by Tom, 22 December 2026: space exploration game

Tom asked for a space game with planets, stars and exploration, as well as the Find Leokadia moon base, either separate or inside Encykleokadia.
Proposed shape (one space world, opened from a rocket on Home and from the Space tab in Encykleokadia, so nothing is built twice):

- Leokadia flies a small rocket. Drag to steer, or tap a planet to fly there. No timer, no crashing, no losing.
- Stops: the Sun (fly past), Mercury, Venus, Earth, the Moon, Mars, Jupiter, Saturn, Uranus, Neptune.
- At each stop: land or fly around, a small funny thing to do, the name in both languages, one short spoken fact and a "tell me more" fact.
- Real photos (public domain, checked) in the Encykleokadia pages; painted pictures in the game. Planet order and names must be right; sizes and distances are simplified.
- Star pictures: join the numbered stars to make a shape. Numbers respect the grown-ups' maximum.
- Reward: a planet stamp for each stop and a space sticker for visiting all.
- New Polish goes to Marta before recording. Every fact gets a recorded source.
- Build after Find Leokadia Poland, together with the Space tab.

## Added by Tom, 22 December 2026: alphabet game

Tom noticed there was no alphabet game and asked for one. The picture A-Z in Encykleokadia stays; this is a separate game, opened from alphabet blocks on Home.
Proposed shape:

- Two alphabets, never mixed: English (26 letters) and Polish (32 letters: a ą b c ć d e ę f g h i j k l ł m n ń o ó p r s ś t u w y z ź ż).
- Meet the letter: a big letter, its sound, and a funny picture for it. Polish letters that rarely or never start a word (ą, ę, ń, y) use a word with the letter inside it.
- Find the letter: hear it, tap it. Choices grow from 2 to 6. Look-alikes (b/d, l/ł) only at the top level.
- What does it start with?: match a picture to its letter.
- Trace the letter: follow the dots with a finger. Very forgiving.
- Build the word: drag letters into place, starting with her name, L-E-O-K-A-D-I-A.
- Levels go up after 3 wins and back after 2 misses. No timer, no losing. A letter sticker for each letter.
- The app draws every letter (Fredoka, with Polish marks checked); pictures never contain letters.
- Letter sounds: Tom will not record anything (22 Dec 2026). Teach each sound through whole words in the existing family voices ("b, as in ball"), which those voices handle better than single sounds. Use a single sound only if a freely licensed real recording is found and checked. Marta still approves new Polish.
- From "Letters & sounds" in docs/LIBRARY_PLAN.md (approved by Tom earlier, set aside by the master brief), now included: Polish letter pairs (ch cz dz dź dż rz sz), matching capitals to small letters, first sounds, spelling short words.
- Starting level: that plan says Leokadia already knows the whole alphabet, so start at letter sounds and first sounds, not at naming letters. Easier levels stay available.
- For the rest of docs/LIBRARY_PLAN.md see "Swimming, cooking and phrases" below.
- Build after Home and the existing games have their new look.

## Added by Tom, 22 December 2026: swimming, cooking and phrases

Tom asked why swimming and cooking were missing and wants them built without having to add anything. Everyday phrases and sentences are included too: Tom asked for them the same day, before the master brief set them aside. Details are in docs/LIBRARY_PLAN.md (Food, Kitchen, Phrases, Sentences, Swimming).

- Swimming: a painted pool with Leokadia in a yellow long-sleeved wetsuit, armbands and goggles. Kick to the flag, blow bubbles, dive for the coloured ring, float like a starfish, jump in and splash. Badges of our own design, not copied from any real swimming scheme. No losing, and no claim that it teaches real swimming or water safety.
- Cooking: pick the ingredients on the picture card, drag them into the bowl, stir, roll, cut, bake, eat. Start with pancakes/naleśniki, pierogi, pizza, cake, sandwich, fruit salad and soup. A grown-up character handles the hot oven and sharp knife. Includes the Polish and English food tables.
- Phrases and sentences: picture situations with a spoken phrase, then building a short sentence from picture tiles.
- All three: English and Polish, levels up after 3 wins and back after 2 misses, stickers, new Polish to Marta.
- Home needs a place for each: pool bag (swimming), toy kitchen (cooking), alphabet blocks, rocket. Lay the room out for all of them from the start.
- Build order after Poland: Home and existing games, cooking, swimming, alphabet, space, phrases; Encykleokadia and the other Find Leokadia scenes run alongside as pictures and media are ready.
- Music, stories, puzzles and the calm corner: added by Tom the same day, see below.

## Added by Tom, 22 December 2026: music, stories, puzzles, calm corner

Tom: "absoloutley add them". Details are in docs/LIBRARY_PLAN.md (Music, Stories, Thinking, Calm corner).

- Music: 12 instruments to tap, copy the rhythm, fast/slow and loud/quiet, free play on keyboard and drums. Instrument sounds are freely licensed real recordings, or made by the app and never described as real. Songs: original or clearly public domain only.
- Stories: 8 to 10 short original picture stories in both languages, starring Leokadia, the stork, the fox and the bear, with a tap-to-answer question on each page.
- Puzzles: jigsaws (4, 6, 9, 12 pieces, cut by the app from our own paintings), simple mazes, shadows, patterns, odd one out, what's missing, what happens next.
- Calm corner: breathing bubble, slow starry sky, lullaby, gentle rain. Dim colours, no rewards, no levels.
- Home: a music box, a story chair, a jigsaw on the floor, a cosy tent. The room now holds many things, so make it wider than the screen, to slide gently left and right, with every object at least 64 px.
- Order: after phrases: puzzles (they reuse finished art), music, calm corner, stories.
- With these, every section of docs/LIBRARY_PLAN.md that Tom approved has a place in the build, except the extra number, word and colour games listed there. Look at those when the existing games get their new look.

## Movement in every game (Tom asked, 22 December 2026)

Tom expects the pictures to move as she plays. Each picture is a still painting, so the app brings it to life:

- Main characters: swap between painted poses (ready, run, kick, cheer) with stretch, squash and hops in between. Idle breathing or swaying when nothing is happening.
- Objects: bounce, wobble, spin, roll or fall when touched, with a sound.
- Backgrounds: gentle drift only (clouds, water, leaves), kept calm behind the game.
- Find Leokadia: a few things on screen move by themselves; everyone reacts when tapped. Never all 200+ at once, to stay smooth on the iPad.
- Done, 25 December 2026: Leokadia blinks, jumps when tapped, walks in when Home opens and goes along from room to room (`src/ui/home.ts`; pictures made from her approved paintings by `tools/leo_moves.py`; test `tests/leo.ts`).
- Word pictures stay mostly still, so the picture is easy to recognise. Calm corner moves very slowly. Respect the device's reduced-motion setting.
- Check smoothness on the real iPad.

## Added by Tom, 22 December 2026: surprise eggs

Leokadia loves surprise eggs. Tom asked whether they should be a game or a reward for achievements. Recommended shape, both, sharing one egg and one toy collection:

- Reward (main part): a real achievement earns an egg: a new level, a football cup, a finished Find Leokadia scene, a swimming badge, a recipe, a country stamp. Ordinary right answers keep giving stickers as now.
- Opening it: peel the foil, crack the chocolate, pop the capsule, click three toy pieces together. Every step is a big, forgiving touch with a sound.
- Toy shelf in the playroom: every toy is kept for good, can be tapped to do its trick, and its name is spoken in both languages. First set: 24 toys in 4 families (farm, space, sea, kitchen).
- Game, always open: Guess the egg. Shake it, hear a clue ("It says moo!"), guess from pictures, then open it to see. Practises words and listening. It has its own practice eggs and does not hand out shelf toys.
- Fair by design: always a new toy until the set is complete, no rare toys, no countdowns, no daily pressure, nothing to buy, never lost. Unopened eggs wait in a basket. An egg never delays or overrides break time.
- Our own egg and toy designs. No Kinder name, colours or look.
- Home: a basket of foil eggs beside the toy shelf.
- New saved data (eggs, toys) must be added without touching existing stickers, photos, recordings or settings.
- Build the reward with football first, so the first cup earns the first egg. The game comes after the alphabet.

## Polish approved, 22 December 2026
Tom replied "checked and approved" after being asked for a check of the 202 waiting Polish lines (football, Find Leokadia, eggs, cooking, swimming), with no corrections in docs/POLISH_FOR_MARTA.md. Family voices for them are being made. Any Polish line added or changed after commit 19485cf still needs Marta's check.

## Added by Tom, 24 December 2026: dinosaurs (branch `dinosaurs`)

`src/activities/dino/dino.ts`, words in `src/content/dino-words.ts`, opened from the garden on Home. Eight dinosaurs.

- Loop: tap a heap of bones, brush the sand away (3, then 4, then 5 pieces), put the skeleton together, it wakes, says its name and one fact, and she feeds it. A sticker each time; a surprise egg at 4 and at 8.
- "Where is...?" opens with the third dinosaur: 2 to 5 to choose from, up after 3 right in a row, down after 2 wrong.
- Fish and meat are never offered together, because a fish-eater might take either.
- Skeletons are cut to their own shape (`cutUp`): long ones upright, tall ones in bands, so no piece is empty.
- Pictures: all 23 in `src/art/painted/dino`. 21 from `dino-1`; the parasaurolophus and the long-neck skeleton from `dino-2`, because `dino-1` drew ducks and two-legged skeletons.
- The valley is try 2 with more grass, made by `tools/dino_valley.py`: in the painting as drawn, the back row hung in the sky.
- Voices are made on Kaggle since 24 December 2026. Tom said yes, for the two voice samples only, to a private dataset that is deleted afterwards; family photos still never go online. Steps: `voice/kaggle_pack.py`, then `tools/voices.ipynb` on Kaggle, then `voice/kaggle_take.py`.
- Polish: the 33 dinosaur lines were checked by Claude, not by Marta, on 25 December 2026. Tom asked for that, based on what Marta had accepted before. Being recorded on Kaggle; until they are in, the device voice speaks here.
- Checked on a real build, 24 December 2026: `tests/dino.ts`, the layout check, the touch checks for the section and the garden, and the rooms part of `tests/review.ts`. The full `npm test` has not been run on this branch.
- `DRAFTS=1` builds quickly with the rough stand-ins, for tests only: `DRAFTS=1 npx vite build --outDir <somewhere else>`, then `DIST=<there> node tests/dino.ts`. Never into `dist`.
