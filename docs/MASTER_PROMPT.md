# LEOKADIA'S PLAYROOM: MASTER BUILD PROMPT

This is the single source of truth. It replaces all earlier prompts about visuals, football, Find Leokadia, Encykleokadia and the iPad. Where it conflicts with docs/LIBRARY_PLAN.md, this file wins.

## CONTENTS
1. What we are building
2. Rules that always apply
3. Tools: what to use and where
4. Making the pictures on a free online GPU
5. Art style
6. Leokadia and the supporting cast
7. How to make each type of picture
8. Existing screens and games: new visuals
9. New game: Football
10. New section: Find Leokadia
11. New section: Encykleokadia
12. Sound, voice and language
13. iPad behaviour and performance
14. Quality checks
15. Folders and records
16. Order of work, with stops for approval
17. Definition of finished

---

## 1. WHAT WE ARE BUILDING

A premium English and Polish learning app for a very young child, used on an iPad in Safari and added to the Home Screen. It must feel like one beautiful, funny, living picture book.

| Job | What it means |
|---|---|
| A. Visual rebuild | Replace every picture, scene, character and background in the existing app |
| B. Football | New flick-to-score game with 5 levels |
| C. Find Leokadia | New search-and-find section: 10 crowded scenes, 15 finds each |
| D. Encykleokadia | New encyclopedia with an interactive world map, videos and sounds |

**What must survive:** all 15 existing games, English and Polish voices, voice recordings, family photos, sticker book, break timer, grown-ups' corner, backup, offline use and toddler-proof touch.

**Existing games:** Let's count, Find the number, How many?, Number train, Pop in order, Animals, Vehicles, My face, Feeding time, Big and small, Colours, Shapes, Memory pairs, Finger painting, Who's this?

**Not part of this job:** the other sections in docs/LIBRARY_PLAN.md. Keep that plan for later and do not start on it.

---

## 2. RULES THAT ALWAYS APPLY

**Protect the work**
- Commit the current working version first. Work on a new branch called `visual-rebuild`.
- Do not change the live website until I say yes.
- Keep the Vite + TypeScript structure, GSAP motion, activity system and tests.
- Existing photos, recordings, stickers and settings on the device must still be there after the update.

**Protect privacy**
- The repository is public. Never commit family photos, passwords, keys or personal details.
- Never upload family photos or voice recordings to Kaggle, Colab or any other online service.
- Tell me if anything private is already in the repository. Do not delete it without asking.

**Be honest**
- Never say something works unless you have tested it, or that a picture is good unless you have looked at it.
- If something cannot be done as described, tell me and offer the closest good alternative. Do not quietly simplify it.
- Never use a placeholder in a finished screen.
- Do not spend money or create accounts. Ask me first.

**Avoid memory problems**
- This PC has about 15.5 GB of memory. Never run an image model and the voice generator at the same time.

---

## 3. TOOLS: WHAT TO USE AND WHERE

| Tool or source | Where to get it | Use it for | Never use it for |
|---|---|---|---|
| FLUX.2 klein 4B | https://huggingface.co/black-forest-labs/FLUX.2-klein-4B | Characters, scenes, backgrounds, animals, food, objects, rewards, app icon | Text, numbers, flags, maps, small icons |
| Kaggle Notebooks | https://www.kaggle.com | Running the image model on a free GPU | App code, private files |
| Google Colab | https://colab.research.google.com | Backup if Kaggle is unavailable | App code, private files |
| rembg | https://github.com/danielgatis/rembg | Transparent cut-outs | Full backgrounds |
| Fluent Emoji (already in the app) | https://github.com/microsoft/fluentui-emoji | Control icons: home, back, sound, hint, settings, star, tick | Characters or learning pictures |
| OpenMoji | https://github.com/hfg-gmuend/openmoji | Country flags | Anything else |
| Natural Earth | https://www.naturalearthdata.com | Country shapes for the map | Decoration |
| Wikimedia Commons | https://commons.wikimedia.org | Real photos, videos and sounds in Encykleokadia | Games |
| NASA | https://images.nasa.gov | Real space photos and videos | Games |
| GSAP (already in the app) | This project | Movement and animation | - |
| Code | This project | Layout, text, letters, numbers, buttons, exact shapes, sparkles | Characters, scenes or illustrated objects |

**Licences:** check every tool, model and file before using it, including the separate model that rembg uses. Record the source, author, licence and link in CREDITS.md and on the existing credits page. Show the OpenMoji credit.

---

## 4. MAKING THE PICTURES ON A FREE ONLINE GPU

The app is built on this PC. The pictures are made online, downloaded once and added to the app. The iPad only ever loads finished files.

1. Check this PC's graphics card. If it can run FLUX.2 klein 4B at a good speed, use it and skip Kaggle.
2. Otherwise use Kaggle, with Google Colab as backup.
3. Write one ready-to-run notebook, `tools/make-art.ipynb`, that:
   - installs fixed versions of everything it needs
   - downloads the model from its official page
   - reads the picture list from `art/manifest.json`
   - makes each picture, saves it immediately, and records its seed and settings
   - skips pictures that already exist
   - removes backgrounds where the list asks for it
   - makes contact sheets of small previews for quick checking
   - stops cleanly before the session limit and packages everything into one ZIP
4. Run it as a normal notebook. Do not use ComfyUI or another web interface, because Colab restricts those on its free version.
5. On Kaggle, use the T4 GPU option. Test which number format works on that card, and check that pictures do not come out black or damaged.
6. Only upload prompts and approved cartoon reference sheets.
7. Give me simple click-by-click steps for: signing in, verifying my phone if asked, switching on the GPU and internet, uploading the notebook, running it, downloading the ZIP, and where to put it on this PC.
8. Make 10 test pictures first. Report the time per picture, total pictures needed, total GPU hours, and how many weeks that is within the free allowance.

**STOP for my approval after the 10 test pictures.** If the total is too high, suggest sharing more characters between scenes. Never reduce the quality or crowd size without asking.

---

## 5. ART STYLE

Warm, premium European picture-book illustration.

- Hand-inked dark brown outlines, slightly uneven, never pure black
- Soft gouache and watercolour texture with clean, bright colours
- Rounded, friendly shapes, expressive faces and funny body language
- Light from the top left with soft shadows
- Plenty of detail, with the main subject instantly clear

| Colour | Code | Main use |
|---|---|---|
| Cream | #FFF6E5 | Backgrounds, paper |
| Sunshine | #FFC83D | Leokadia, rewards, main buttons |
| Coral red | #F2594B | Accents, bows |
| Sky | #5BB8E8 | Sky, water, calm areas |
| Leaf | #6BBF59 | Nature, success |
| Plum | #7B5EA7 | Night, magic |
| Ink brown | #3B2A25 | Outlines and text |

**Start every picture prompt with this exact text:**

> Hand-inked children's picture-book illustration, warm dark-brown outlines, soft gouache and watercolour texture, bright cheerful colours, rounded friendly shapes, gentle light from the top left, original character design.

Then describe, in this order: the subject, what it is doing, its expression, the viewpoint, and the background. Describe what you want to see, not what you do not want.

**The finished art must not look like:** plastic 3D, stock clip-art, plain geometric shapes, purple-blue gradients, anime, photographs inside games, or any existing book, film, game or cartoon character.

---

## 6. LEOKADIA AND THE SUPPORTING CAST

### Leokadia
- Cheerful cartoon little girl with big curious eyes and rosy cheeks
- Blonde hair in two bunches with red bows
- Yellow raincoat, red wellies, small brown teddy under one arm

She is an original drawing. Do not use real photos of her as a reference.

Make in this order:
1. Four different versions for me to choose from
2. My choice from the front, side, back and three-quarter view
3. Expressions: happy, laughing, surprised, thinking, sleepy, proud
4. Poses: waving, pointing, jumping, clapping, running, sitting, dancing, peeking, holding a magnifying glass
5. Football outfit: same face, hair and bows, plain yellow shirt, red shorts, boots. Poses: ready, running up, kicking, cheering, lifting a trophy, giggling after a miss

Use the approved sheet as a reference image for every later picture of her. Reject any picture where her face, hair or bows change. On themed pages, add only one accessory.

### Supporting cast
Make a reference sheet for each:
- **Clumsy stork:** goalkeeper, guide and accidental troublemaker
- **Hungry fox:** always after someone's food
- **Tiny dragon:** excitable, sneezes sparks
- **Sleepy bear:** falls asleep anywhere, appears on the break screen

---

## 7. HOW TO MAKE EACH TYPE OF PICTURE

**Characters and objects**
- One subject or small group per picture, whole body visible, with space around it
- Plain flat background in a colour not found in the subject
- 1024 x 1024 or larger, then remove the background
- Clean the edges, trim empty space, and check on both light and dark backgrounds

**Backgrounds**
- iPad landscape 4:3, with important content away from the edges
- Calm space where buttons and game pieces go
- Separate back, middle and front layers for gentle depth
- A portrait version or safe crop for each

**Moving characters**
- Use a small set of matching poses, or separate parts such as eyes, arms and wings
- Movement is made with GSAP, not video

**Text and numbers**
- The image model never draws words, letters or numbers. Add them with code, using the app's existing fonts with full Polish letters: ą ć ę ł ń ó ś ź ż.

**Anything that must be exact**
- Counts, colours being taught, and geometric shapes are controlled by code. Never trust a generated picture of "seven apples". Make one apple and place it seven times.

---

## 8. EXISTING SCREENS AND GAMES: NEW VISUALS

First list every screen and every picture in it. Then rebuild all of them. The way each game works stays the same.

| Screen | New visual idea |
|---|---|
| Start and intro | Leokadia opens the playroom door, toys tumble in, the letters of her name land, she waves. Keep the current timing and one-tap skip |
| Home | A magical playroom. Each section is a real object: number blocks, picture-word shelf, paint table, family photo wall, football by the garden door, magnifying glass for Find Leokadia, globe for Encykleokadia. Each moves gently and reacts when tapped |
| Let's count | Sunny farmyard with countable animals |
| Find the number | Numbers carried by balloons at a funfair |
| How many? | Objects on a market stall tray |
| Number train | Illustrated train, stations and animal passengers |
| Pop in order | Underwater bubble world |
| Animals, Vehicles | One unmistakable picture per word on a calm background |
| My face | Large illustrated face with separate tappable parts |
| Feeding time | Animals at a picnic table, each with a funny eating reaction |
| Big and small | The same object at two clearly different sizes |
| Colours | Balloons floating over a town. Colours stay exact |
| Shapes | Wooden toy workshop. Shapes stay exact and drawn by code |
| Memory pairs | Illustrated card backs and animal cards |
| Finger painting | Artist's table with crayons and paper |
| Who's this? | Warm picture frames on a living-room wall. Photos stay on the device |
| Stickers and rewards | Illustrated sticker book, stamps, passport and full-screen celebration |
| Break screen | Leokadia and the sleepy bear resting |
| Grown-ups' corner | Calm, tidy, easy to read, little decoration |
| App icon | Leokadia's face on sunshine yellow, clear at small size, no text |

Only show a section on Home when it works.

---

## 9. NEW GAME: FOOTBALL, FLICK TO SCORE

Build as `src/activities/sport/football.ts`, using the app's existing activity structure.

### The scene
- Bright village pitch seen from behind the ball, with a large goal, net, trees and a small stand
- Funny animal crowd that waves scarves, jumps and dances after a goal
- Leokadia beside the ball. The clumsy stork in goal, who dives the wrong way, gets tangled in the net and sits on the ball
- Original kits only. No real clubs, badges, players or logos

### Controls
- Flick the ball towards the goal with one finger. Direction and speed follow the flick.
- A simple tap on the goal also shoots.
- Gently steer near-misses towards the goal.
- The app normally counts a tap only if the finger does not move, so give the flick its own handling. Keep ignoring palms and extra fingers.
- The ball rolls, spins, casts a shadow, gets smaller with distance and makes the net bulge.
- The ball returns to her feet within 2 seconds.
- A miss is always funny: it bounces off the post, lands in a bucket, or the fox brings it back. No failure sound.

### The 5 levels
| Level | Name | What happens |
|---|---|---|
| 1 | Open goal | Big empty goal, almost every kick scores |
| 2 | Small goal | Smaller target in changing positions |
| 3 | Moving goalkeeper | The stork moves slowly and predictably, then a little faster |
| 4 | Called targets | "Score in the yellow corner!" "Hit number 7!" |
| 5 | Penalty shoot-out | "Kick 7 goals!" Each goal is counted aloud and lights up a football on the scoreboard |

- Three successes in a row moves up. Two misses in a row makes it easier. The level is saved.
- Numbers respect the maximum set in the grown-ups' corner.
- Every round ends in success. No timer and no losing.

### Learning
Counting, numbers, colours, left and right, high and low, big and small, fast and slow. Words: ball, goal, kick, goalkeeper, net, boots, team.

### Sound and reward
- Kick, bounce, net, soft whistle and happy crowd. The crowd gets quieter when the voice speaks. No loud horns.
- Trophy lift with confetti, a football sticker, and bronze, silver and gold badges.

### Finished when
- All 5 levels work by flick and by tap
- The ball never gets stuck or disappears
- Palms and second fingers never cause a shot
- It is smooth on iPad, in landscape and portrait, and offline

---

## 10. NEW SECTION: FIND LEOKADIA

Ten huge, crowded, funny, chaotic scenes in the spirit of a classic search-and-find picture book. All characters, outfits and scenes must be original. If I attach an example picture, use it only to judge how busy a scene should feel.

### Look
- High, slightly tilted bird's-eye view, tiny characters, thin outlines, bright colours
- Filled edge to edge, with at least 200 characters and objects visible
- At least 20 visual jokes per scene: chases, spills, things stuck on heads, animals stealing food, people asleep in silly places, queues going wrong
- Friendly slapstick only. Nothing scary, violent or gory

### How to build each scene
- Never generate one giant crowd picture. Make a wide background and place separate cut-outs on it by code.
- Per scene, prepare at least 40 different funny groups of 2 to 5 characters, 40 single characters or animals, 30 props, the 15 items and Leokadia.
- Same raised viewpoint, scale, light and outline thickness throughout.
- Objects lower in the scene overlap those behind. Add small shadows so nothing floats.
- Repeated pictures must be far apart.
- Store item names, positions, sizes and tap areas in one data file per scene.

### Leokadia
- Hidden once per scene, partly covered but always recognisable, in a different area each time
- Wears one small themed accessory
- A few lookalikes, each with one obvious difference

### The 10 scenes: find Leokadia plus these 15
1. **Poland, market square:** dragon, pierogi, pretzel, stork, accordion, trumpet player, folk doll, painted egg, jar of pickles, bison, gingerbread heart, flower crown, horse and carriage, mushroom basket, Polish flag
2. **England, London in the rain:** red bus, phone box, teapot, corgi, royal guard, umbrella, crown, fish and chips, black taxi, postbox, bowler hat, scone, fox, football, pigeon wearing a tie
3. **Ancient Egypt, building the pyramids:** mummy tangled in bandages, camel in sunglasses, sphinx, cat statue, scarab beetle, golden mask, crocodile, papyrus scroll, boat, palm tree, snake in a basket, pharaoh, broken pot, harp, feather fan
4. **Aztecs, temple festival:** feather headdress, jaguar, cocoa cup, corn, drum, parrot, sun stone, cactus, canoe, turkey, chilli pepper, clay whistle, rubber ball, axolotl, jade necklace
5. **Space, busy moon base:** rocket, green alien, moon buggy, astronaut dog, flying saucer, telescope, robot, ringed planet, cheese, satellite, space burger, comet, floating sock, jetpack, moon flag
6. **African safari, watering hole:** lion, elephant, giraffe in a scarf, zebra, hippo, rhino, meerkat, ostrich, monkey with a camera, jeep, binoculars, tent, flamingo, warthog, picnic basket
7. **Japan, blossom festival:** sushi, bullet train, paper lantern, koi fish, sumo wrestler, kite, folding fan, lucky cat, bowl of noodles, origami crane, snow monkey, drum, goldfish balloon, temple gate, wooden sandals
8. **Brazil, carnival:** toucan, samba dancer, football, coconut, sloth, tambourine, carnival float, pineapple, butterfly, hammock, surfboard, kite, feather mask, whistle, capybara
9. **Arctic, winter games:** polar bear, igloo, husky sled, walrus, snowman, ice skates, narwhal, fishing rod, woolly hat, hot chocolate, seal, reindeer, snowy owl, skis, lost mitten
10. **Under the sea, mermaid city:** octopus, treasure chest, submarine, seahorse, crab, mermaid, shipwreck, starfish, diver, whale, pearl, anchor, turtle, clownfish, message in a bottle

Each item appears exactly once as a findable item and is never fully covered. If the crowd needs a similar object, make it clearly different, or let it count as correct too.

### How it plays
- Choose a scene from 10 large picture buttons that show progress.
- Each scene is much larger than the screen. Drag to move, pinch to zoom, plus big + and - buttons. A drag never counts as a tap.
- The app blocks zoom everywhere else. Allow it here using the app's own controls, not browser zoom.
- Correct: the item wiggles, gets a circle, plays a happy sound, and its name is spoken.
- Wrong: a gentle, funny reaction. No failure sound, timer or lost points.
- At least 15 other things per scene do something silly when tapped.
- Hint button: moves to the right area and makes the item sparkle.
- Finding everything triggers a big celebration and a stamp.

### The pop-up find list
- A tab at the bottom opens and closes the list with one tap. It starts closed.
- When closed, it still shows progress, such as 7/15, and whether Leokadia has been found.
- When open, it shows all 15 items as pictures with names, with Leokadia first. Found items get a green tick and fade slightly.
- Tapping a picture says its name.
- Progress saves automatically, with a reset button for each scene.

---

## 11. NEW SECTION: ENCYKLEOKADIA

A picture encyclopedia: tap, look, listen, watch. It must work without reading. If a world map section already exists, keep what works and turn it into this. Do not make a second map.

### Opening and map
- A big illustrated book opens onto a full-screen world map. Leokadia is the guide.
- Country shapes from Natural Earth, decorated with small animated landmarks, animals and vehicles that make sounds.
- Drag to move, pinch or use big + and - buttons to zoom.
- Tap a country: it lifts up, its name is spoken, and its page opens. Give small countries a large tap area.

### First 12 countries
Poland, England, Ireland, Germany, Italy, Egypt, Kenya, India, Japan, Australia, Brazil, Mexico.

### Each country page
| Tile | Content |
|---|---|
| Hello | Flag, plus "hello" and "thank you" in a local language |
| Places | 4 landmarks or landscapes |
| Animals | 4 animals with real sounds |
| Food | 4 local dishes |
| Music | 3 traditional instruments to tap and hear, plus a short piece of music |
| Festivals and clothes | 3 celebrations or traditional outfits |
| Children | Everyday life and one local game |
| Watch | 3 short videos |

Each item has a large real photo, its name, one short spoken sentence, and a "tell me more" button with a second fact.

### Other ways in
- Picture tabs: Animals, Food, Music, Places, Space, Oceans, Dinosaurs, Weather, My Body
- Picture A-Z in English and Polish, including Polish letters
- "Surprise me" button

### Real media
- Use only files that are public domain or licensed for reuse. Save them in the project. No YouTube embeds, adverts or outside links.
- Videos 10 to 40 seconds, H.264 MP4, playing inside the page with one big play/pause button.
- Watch every video and listen to every sound in full before including it.
- One sound at a time, and a mute button always visible.
- If no suitable file exists, leave the tile out and tell me. Never use a fake sound.

### Accuracy and respect
- Check every fact, name and translation against a reliable source, and record that source.
- Show modern everyday life as well as traditions. No stereotypes.
- Use real photos to teach real things. Illustrations are for decoration and guidance.

### Rewards
- Passport stamp for visiting, gold stamp for finishing a country
- Favourites page
- Optional 3-question picture game with a gentle second try
- Links both ways where a country also has a Find Leokadia scene

---

## 12. SOUND, VOICE AND LANGUAGE
- Everything appears and is spoken in English and Polish, following the app's language settings.
- Use the app's existing voice system. Use family voices when ready, with the current computer voices until then.
- Put every new Polish word and sentence in the phrase table for Marta to approve before making the audio. Check number forms, for example "dwa gole" and "pięć goli".
- For "hello" and "thank you" in other languages, use a real licensed recording or a good voice for that language. Leave out poor ones.
- Speech is always clearer and louder than effects and music.
- No sudden, harsh or frightening sounds.

---

## 13. IPAD BEHAVIOUR AND PERFORMANCE

**Layout**
- Landscape first, portrait supported, safe areas respected
- Buttons at least 64 px with clear space between them
- Home always in the same corner, keeping the press-and-hold rule

**Touch**
- Nothing depends on hover, reading, right-click or precise tapping
- Keep blocking browser zoom, text selection, long-press menus and page bounce

**Movement**
- Page changes under half a second. Nothing flashes.
- No more than three things moving on their own at once, except celebrations, the football crowd and busy scenes
- Only animate what is on screen. Respect Reduce Motion.

**Sound on iPad**
- The first tap unlocks sound. Sound must still work after the iPad is locked, or the app is left and reopened.

**Speed and storage**
- WebP pictures at the size needed for a Retina screen, no larger
- Split big scenes into tiles of 1024 px or smaller. Group small pictures into sprite sheets.
- Unload a section's pictures and videos when leaving it, so Safari does not run out of memory
- First screen under 3 MB. All artwork under 300 MB. Encykleokadia media under 500 MB. No file over 50 MB.
- The app currently saves everything for offline use on the first visit. Change this: save the core app first, then let me choose which big sections to download in the grown-ups' corner, showing size and progress.
- New versions must replace old saved files properly and never interrupt a game.

---

## 14. QUALITY CHECKS

**Look at every picture. Remake it if there is:**
- a wrong number of fingers, arms, legs, wings or eyes, or a melted face
- fake writing, a signature or a watermark
- a style, colour, light, viewpoint or outline that does not match
- a rough cut-out, missing part or coloured edge
- anything frightening, or a cultural stereotype
- an object a young child could not recognise straight away
- Leokadia looking different from her approved sheet
- a strong resemblance to an existing character

**Check every screen:**
- Screenshots at iPad sizes, landscape and portrait
- No cut-off text, overlaps, tiny buttons or blank pictures
- Every tap area matches its picture
- Every sound and video plays

**Check every Find Leokadia scene automatically:** all 15 items and Leokadia exist, can be tapped, are not fully covered, and are far enough from the edges.

Keep the existing tests passing and add new ones for football, Find Leokadia and Encykleokadia. Test in WebKit, the engine Safari uses.

---

## 15. FOLDERS AND RECORDS
- `docs/MASTER_PROMPT.md`: this file
- `docs/PROGRESS.md`: what is done, what is next, my decisions and any problems. Update it after every step
- `art/manifest.json`: prompt, seed, settings, reference, status and final filename for every picture
- `art/references`: approved cartoon character sheets
- `art/source`: large originals, kept on this PC and out of the repository
- `tools/make-art.ipynb`: picture-making notebook
- `CREDITS.md`: every source and licence
- Final pictures: follow the project's structure, in folders for characters, objects, backgrounds, football, find-leokadia, encykleokadia, rewards and ui
- Clear file names, such as `stork-goalkeeper-dive.webp`

At the start of every new session, read this file and `docs/PROGRESS.md`, then continue from the next unfinished step.

---

## 16. ORDER OF WORK

At every STOP, show me the result and wait for my answer.

| Step | Work | Stop? |
|---|---|---|
| 1 | Save this file, create the branch, check the PC, list all existing screens, and estimate the number of pictures | **STOP** |
| 2 | Build the notebook, give me the Kaggle steps, make 10 test pictures and report the time needed | **STOP** |
| 3 | Four style samples: character, animal, object, background. Then four Leokadia versions | **STOP** |
| 4 | Full character sheets for Leokadia, football Leokadia and the supporting cast | **STOP** |
| 5 | Home screen and Let's count, working in the app | **STOP** |
| 6 | Football, all 5 levels, ready to try on the iPad | **STOP** |
| 7 | The other 14 existing games and all remaining screens. Send screenshots of each | **STOP** |
| 8 | Find Leokadia: Poland only, at full crowd density | **STOP** |
| 9 | Find Leokadia: the other nine scenes | **STOP** |
| 10 | Encykleokadia: book, map and Poland only | **STOP** |
| 11 | Encykleokadia: the other 11 countries, topic tabs and A-Z | **STOP** |
| 12 | Full test, credits and iPad checklist. Publish only when I say yes | **STOP** |

To let me try a step on the iPad before publishing, suggest a safe preview method and ask before setting it up.

---

## 17. DEFINITION OF FINISHED
- No old code-drawn characters, scenes or illustrated objects remain
- Every screen looks as if the same artist made it
- All 15 original games and football work in English and Polish
- All 10 Find Leokadia scenes can be completed
- All 12 countries, the topic tabs and A-Z work, with real, licensed media
- Family photos, recordings, stickers and settings are still there after updating
- The app works offline for downloaded sections, and after locking and reopening the iPad
- No blank pictures, silent buttons or broken videos
- All tests pass and the credits are complete
- I have a short checklist for the real iPad
- The live website changes only after I approve it

**Start with step 1 only.**
