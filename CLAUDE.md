# NewsStar

A web app, made for iPhone Safari in portrait, that turns a pasted script plus photos into a 9:16 news Short. A separate app from Blockstar: don't read or change Blockstar for NewsStar work, unless the user asks to copy something over. No build step: plain scripts loaded in order by `index.html`, sharing globals.

## Files
- `js/hero.js`: the Blockstar character (makeRig, dressRig, setFace, setMouth), copied. The rig faces -z. `look` is read from localStorage `blockstar_look`, which works only when both apps share a web address.
- `js/script.js`: `parseScript` (title, intro, stories, sign-off, headline and mood guesses), word timing estimates, and `voiceShape` / `alignWords`, which match the words to the pauses in a recording.
- `js/sound.js`: audio setup, effects (`SFX`) and the live news theme (`musicBeat`). Everything goes through `mix`, which the recorder also hears.
- `js/looks.js`: palettes, backdrops, desks, suits, surprises; `freshStyle` picks a new one of each, never the same twice in a row. The style is saved with the episode; `style.seed` makes camera and photo choices repeatable.
- `js/set.js`: builds the 3D set (`buildSet`), backdrops `DROP`, desks `DESK`, surprise models, picture textures (`picTex`).
- `js/timeline.js`: `buildTimeline(ep)` makes the whole plan `TL`: words, captions, pictures (`reveals`), camera `shots`, sounds `fx`, the surprises `gags`.
- `js/gags.js`: the surprises (`GAG`): name, icon, sound, model (`make`), motion (`tick`) and what the anchor does (`who`). The first five are drawn by `gagTick` in `show.js`.
- `js/interview.js`: the interview script (`parseInterview`, `splitInterview`), the guest's looks, the couch set (`buildCouch`, `IX` to the right of the desk), its plan (`planInterview` makes `TL.iv`), its cameras (`iv*`), the two people (`ivTick`), Lucy on the couch (`lucyIv`) and awake at the news (`playAt`, `lucyPlay`).
- `js/show.js`: draws time `t` of the plan: `stage3D`, then `overlay` on the layout in `V` (see Screen shapes), all into the `stage` canvas (preview and video are the same picture).
- `js/player.js`: play, pause, seek, the iPhone-voice clock and the video recorder.
- `js/music.js`: the user's own songs (the list and files in IndexedDB, `songPrep` cuts out the piece the video needs, always at normal speed) and `stretchVoice`, the faster voice at the same pitch.
- `js/app.js`: the page, saving (IndexedDB `newsstar`), photos, the teleprompter, save and share.

## Rules
- The voice sets the length. The sound clock (`AudioContext`) drives the picture, except with the iPhone voice, where the show waits at each sentence's end.
- Keep words out of the top 130 px, the bottom 300 px and the lower right edge (TikTok and YouTube buttons), and the headline off the anchor's face.
- iPhone voices (Daniel, Samantha, Karen, as in Climate Quest) can't be recorded into the video file by a web page. That mode offers screen recording instead. Wake the voice with a silent word (`voiceWake`), never a blank one, keep the audio session on 'auto' while it reads, and let `phoneTick` ask again when it doesn't start.
- Safari's Reader view pops up when a page looks like an article: `quietText` moves text into `data-t`. Keep long text out of plain paragraphs (in tests read `dataset.t`).
- Safari has no canvas `filter`, limits canvas memory (free big canvases, see `bigClear`), and only starts audio or speech from a tap.
- Add a new backdrop or desk to its list in `looks.js` and its builder in `set.js`. Add a new surprise as one entry in `GAG` plus its sound in `SFX`: it has 2.4 to 4 seconds, everything important must be above the desk top (captions cover the front of the desk), and the joke must land by 2.2 s. `ep.gagN` is how many, spread out by `buildTimeline` into `TL.gags`, never in a sad story or the interview; `ep.gagOff` lists the ones turned off.
- `ep.mode` is `news`, `both` or `iv` (interview only). `ep.segs` always holds every part; the ones the mode doesn't use have `off`, so photos and recordings stay. `rebuild()` makes the list from `ep.src` and `ep.iv` and moves recordings along with their words. Interview lines have type `talk` and `who` (`host` or `guest`). Skip `off` parts everywhere.
- The interview: the camera glides from the desk to the couch, Lucy sits in the middle of the couch, scoots over as the guest walks in, gets petted (`petArm`, `petNow`: a pat on the head, a scratch behind the ear, which she cocks her head into, and a rub down her back; the arm must never come between the camera and her face, on the way up or down either: check every frame with a ray from the camera to her eyes and nose, not a few stills; the guest walks in from the front left for the same reason), hops down to lie on the floor for the rest, and gets up for her two woofs at the last question. If the guest talks too soon to walk in, they start seated.
- Each person has a voice and a tone: `ep.phoneVoice`/`ep.pitch` and `ep.gVoice`/`ep.gPitch`. Recordings change tone through `voiceFx` (same length); an audio file with both people in it is left as it is.
- Lucy's choices (`ep.lucy`, `ep.lucyUp`): asleep, or awake with her ball, her little elephant and a squirrel to chase, on a long low stage behind the desk.
- Lucy is modeled on the owner's real dog (`mkLucy`): mostly white, a few small random black spots, long flat hanging ears like Blockstar's Lucy (the owner prefers that shape) mostly black with a little white, so they show against her white head, freckled muzzle, dark patch at the tail. Don't make her a Dalmatian. Her bed is a plain gray cushion (the owner asked for no blanket and no toy). She (`ep.lucy`, on by default) naps on a cushion beside the anchor (`mkBed`, `lucyTick`); the floor in front of the desk is hidden by the ticker and the apps' buttons. The last part, type `lucy` ("What do you think, Lucy?"), is added by `syncLucy` unless the script ends with its own question to her (`typed`); `TL.bark` times her two woofs: a real recording the owner picked (`js/bark.js`), `BARK_GAP` apart. With an audio file, the added line has its own recording.
- The picture at the top of the app is the idle view (camera `title`): Lucy sits beside the desk, awake, and her bed is hidden.
- The picture runs on the frame clock and leans toward the sound's clock (`smoothT`): never set `Show.t` straight from `AC.currentTime`, it jumps on phones and the camera stutters. Phones that can't hold 60 frames a second drop to a steady 30 (`pace`). Camera moves must be continuous inside a shot.
- Speed (`ep.speed`: buttons for 1, 1.1 and 1.25, or any typed number from 0.5 to 3) only squeezes the voice: words are matched on the original recording, then their times are divided by `TL.sp`, and the plan is built from those times. Never speed up the music, the camera moves or Lucy's bark.
- Words on the set: `onScreen(ep,'tScreen'|'tDesk'|'tCorner')`, empty means the show title. The ticker is `tickerItems` (`ep.tick`: heads, story, rumors, mix, none; `ep.tickIv` false hides it during the interview; with nothing to scroll the bar isn't drawn); rumors are never spoken and always carry a RUMOR label.
- Apart from songs the user adds, all music and effects are made in code, except Lucy's bark. No real logos or copied characters on the set.
- Not built yet: video clips, photos in the interview, two anchors, an in-app AI voice, a list of past episodes.

- Every time a file in `js` or `css` changes, raise the number in all the `?v=` links in `index.html` (`sed -i "s/?v=30/?v=31/g" index.html`). Otherwise Safari can run a new page with old scripts, and new buttons do nothing.

## Testing
Serve the folder and drive it with Playwright (`--use-gl=swiftshader`, `--use-fake-device-for-media-stream`). `stage3D` / `drawShow(t,dt)` can draw any moment for a contact sheet. Chromium here can't make H.264, so real iPhone recordings have to be checked on the phone.

## Lucy's treat time (`js/treats.js`)

`ep.treatN` (0 to 3) unscripted parts in the interview. `treatGaps` (called in `buildTimeline` before the parts are made) opens a gap after one of the guest's answers, moves every later word and take, and splits a single audio file at its quietest moment there. `treatPlan` (from `planInterview`) turns each into steps (`treatSteps`: show, tricks, feed or catch, joy) with sounds and cameras; `lucyTreat`, `treatFolk` and `treatOver` draw them. Petting and the hop to the floor keep clear of treats (`treatHoles`, `treatFree`). To add a treat: `TREATS` and `mkTreat` (only foods that are safe for dogs). To add a trick: `TRICKS`, a pose in `lucyTreat`, sounds in `treatPlan`. Tricks on the rug come before tricks on the couch, and `catch` is always last. No arm may cover Lucy's face.

## Screen shapes (`V` in `js/show.js`)

The preview fills the screen it's on and follows it when the phone is turned (`size()` / `fit()`); a saved video has the shape in `ep.shape` ('tall' or 'wide') and never changes while recording. The overlay is drawn on a sheet 1080 wide (tall, `V.oy` is the extra height above and below 9:16) or 1080 high (wide). Use `V.W`, `V.cx`, `V.cap`, `V.head`, `PX(v)` / `PY(v)` for a projected point and `fillAll(x)` for a full cover, never fixed 1080x1920 numbers. Camera shots are written for 9:16; `lens` and `WIDE_CAM` adapt them, and `buildWide` adds more studio on both sides for wide pictures. Check new things in 9:16, 9:19.5, 16:9 and 19.5:9.

## Opening chat (`js/coldopen.js`)

`ep.chat` (on by default). It runs on negative time, from `-TL.pre` to 0, so the plan never shifts: anything that uses the start of the show or its length must allow for `TL.pre`. `coldPick` chooses the camera person (`CREW`, built by `mkCrew`) and the jokes (`CHATS`, `{n}` is the costume) without repeats. The voices are mumbling sounds, no words. Lines must be short: they all share about 8 seconds.

## Full screen (`js/fullscreen.js`)

iPhone Safari only lets a `<video>` go full screen, so `fsPrime` feeds the `stage` canvas into one and `fsGo` makes that full screen; other browsers use the normal way on `#full`. If it fails, `fsHelp` explains the Home Screen way. This can only be tested on a real iPhone.

Lucy turns round on the side away from the guest when she hops up (`lucyTreat`), or her nose sweeps into their arm.

## Lucy's costumes (`js/costumes.js`)

`ep.pup` is `none`, `random` or a key of `PUPS`; `ep.pupC[key]` holds her two custom colors for that costume. `dressLucy(ep)` puts it on every Lucy (after `buildSet`, in the dressing-up window, at the start of a show). `random` takes a new one (`nextPup`, no repeats) each time a show starts. A costume's `build(w)` adds boxes to her moving parts: `w.H` head, `w.B` body, `w.T`/`w.A` are the colors, `w.TL` tail, `w.F` things on her chest and `w.C` a suit's chest (both hidden while she lies down, or they poke through her face). Nothing may cover her eyes or nose, except glasses, masks and the like. Flags: `tall` (no pats on the hat) and `back` (no back rubs). Check a new one asleep, sitting, dancing and rolling over.

## Catch phrases (`js/catch.js`)

`<Ho ho ho!>` in either script plays the player's own recording there while the voice waits, with a speech bubble (`caOver`) in place of captions. `segWords` makes it one word with `ca` (key), `len` and `rec` ({buf,len,env}, when recorded). `caGaps` opens the time for it inside a recorded voice (cut at its quietest spot); its clip goes in `TL.audio`, or in `TL.fx` as `say` with the iPhone voice, where it is its own item in `TL.sents` that `phoneTick` waits out. Not recorded: the iPhone voice reads it, other voices show a silent bubble, and Make video warns first (`caMiss`). It keeps its own speed whatever `ep.speed` is. The mouth follows its loudness (`caLoud`). Recordings (`CATCH`, IndexedDB key `catches`) are kept for every episode, found by their words without case or punctuation (`caKey`), at most 12 seconds, with effects (`CAFX`) applied by `caOut`. Use `noCa(text)` wherever script text is shown or matched, and `hasVoice(seg)` to ask if a part has anything to read.

## The corner prop and the treats you choose (`js/props.js`)

`ep.prop` (`plant` by default, `none`, `random` or a key of `PROPS`) stands behind the interviewer. `setProp(ep)` puts it there (from `buildCouch`, the window `propOpen`, and at the start of a show, when `random` takes the next one); `propTick(t)` moves it. Host close-ups show only its right half, above the armchair. `ep.treatK` lists the treat for each treat time (`random` or a key of `TREATS`); random ones never repeat a chosen one.

Flat things that lie on each other on the floor need tops at least 0.01 apart. At the same height they flicker as the camera moves (the couch carpet did, against the floor at y 0).

The Christmas tree prop (`js/tree.js`) grows during the interview: scrawny until the guest sits down, then nice, then magnificent, then more gifts in every shot that shows it (`treeShots` tests each camera), changing only on cuts. `treeEnd` adds a last shot of `TREE_END` seconds (`ivtree`) where the rest of the gifts pile up; `TL.hasTree` says the plan has it. In the upright picture `treeLook` moves the couch cameras so the tree is in view. `treeAt(t)` is worked out from the time alone, so seeking works. Bake many small boxes into one mesh with `treeBake` to keep phones fast.

## Cleopatra, the entrance song and the sarcophagus (`js/egypt.js`)

- Look pieces made for her (in `hero.js`, marked 🏺): hair `egypt`, hats `cobra` and `nemes`, bottom `gown` (counts as a dress), glasses `kohl`, neck `collar`, shoes `sandals`. The guest preset is in `GUESTS`.
- `ep.enter` (`none` or a key of `ENTER_SONGS`): `enterGap` stops the talking for `ENTER` seconds between the host's introduction and the guest's first line (`openGap` in `treats.js`, shared with the treats, also cuts a one-file recording in two). `TL.enter` says when. `enterWalk` walks the guest in, camera `iventer`. The song is an SFX (`enter`); `enterResume` plays the rest of it after a pause or a seek. A new song is a function `(t0, from, beats)` of at most 8.6 seconds in `ENTER_SONGS`. If the guest speaks first there's no entrance.
- The prop `sarco` opens in stages 0 to 5 (`sarcShots`, `sarcAt`), changing only on cuts, like the tree. `growEnd` (tree.js) gives both their last shot, and `TL.grow` says which one the plan has. In the last shot the mummy climbs out, dances and takes a selfie (`TL.selfie`).
- `ivTitle` (app.js): one title line above a pasted interview becomes the show's name, the headline and the guest's name.

## Keeping up with the iPhone's voice (`phoneTick` in player.js)

- The iPhone's voice can't be put on the sound clock, and many voices never say which word they're on. `PACE` (localStorage `newsstar_pace`) learns each voice's real speed and start delay from every line. The show's clock then runs a little faster or slower to stay level with the voice: never freeze it for the voice or jump it at a word, since the whole picture moves with it.
- `fine3` (show.js): a phone that can't keep up even at 30 pictures a second draws the 3D smaller, never while recording.
- An iPhone may still say it's speaking just after a line, may end a line without telling, and may start one late. So `phoneTick` never cancels a voice that's finishing, goes on by itself when the voice has gone quiet, and only pauses the show if the voice has never worked in it. The words use `voiceT` (where the voice is); the picture (`Show.t`) follows gently and never stands still.
- `vstat()` writes a "Last play" line under the voice choices (slow pictures, voice restarts), so the user can tell what happened on a phone we can't test.
- `rigBake` (hero.js) merges each joint of a rig into one mesh for each glow color. Parts that move or hide by themselves must be left out of it (like `R.mouth`) or added after `dressRig`.

## Rosa Parks and the bus stop (`js/busstop.js`)

- Look pieces (hero.js, marked 👒): hair `updo`, hat `pillbox`, top `coat50`, neck `pearls`, and glasses `wire`. The expression `smile` has open eyes; `happy` (shut eyes, dark curve) can look like a mustache, so guests use `smile`. She's a real person: keep her dignified, and keep the jokes on the host and the crowd.
- The prop `bus` fills up on cuts (`busShots`, `busAt`; the crowd is drawn from `BUS_WHO` with the look's seed, and the one with the sandwich always comes first). `growEnd` gives it the last shot `ivbus` (`BUS_END` seconds, `TL.bus` is its start): the bus comes, everybody walks along `busWalk` and gets on, then the guest (`busFolk`) takes the front seat, and it drives off. Any guest can be used. The door is on the camera's side so you can see them board.
- Seated on the bus, legs are hidden (they'd poke through its side); `R0` brings the guest's back.

## The couch with two guests (`js/lounge.js`)

A fourth kind of video, `ep.mode==='lounge'` (test with `lgOn(ep)`), with two segments in `ep.lg.kind`: `reddit` and `couple` (couples therapy). Host on the left, a side table, a big couch with both guests and Lucy between them. Its data is `ep.lg` (defaults `LG0`: script, names, looks, and each person's voice, tone and speed); news and interview code doesn't use any of it.

- Script: `parseLounge(src,lg)` gives parts of type `lg` with `who` `host`, `guest` or `guest2`, the story number `st`, reactions `acts` and breaks `br`. Labels are `Host:`, `Guest 1:`, `Guest 2:` or names; titles are `Story: ...` / `Couple: ...`, an AITA/TIFU line, or a short line of its own before a label. Round brackets are kept as words ("my sister (25F)") unless they're a plain direction like "(laughs)". Never cut words from the script. A script with a `Guest 2:` pasted into the news or interview box goes to the couch by itself (`takeLounge`).
- Tags (`LG_ACTS`): `[Lucy Snack Time]` (also `[Lucy Snack Time: bacon]`), `[Verdict: Wrong, Not wrong]`, `[Laugh]`, `[Gasp]` and so on. In a line it's that speaker; on its own line, both guests; "Guest 2 laughs" and "both" work too. Unknown ones are dropped and shown in the hint.
- Timing: `lgGaps` opens the silence for snack time and the signs (`TL.lgQ`, found with `lgBreak(t)`), `lgPlan` fills `TL.lg` (stories, automatic reactions, petting, cameras), `lgShots` / `lgTidy` pick the shots (no holes, no slivers).
- Each person's own speed is `spFor(ep,who)` and tone `pitchFor(ep,who)`; use them, not `TL.sp`, for anything about how long a line takes.
- The guests' inner arm (next to Lucy) only rests, pets (`lgPet`) or feeds (`lgFeed`); gestures and signs use the outer one, so nothing ever covers Lucy's face. Check every frame after changing a pose.
- The TV card (`lgCard`) is our own design. No real site's logo, colors or mascot, and made-up usernames only (`LG_NAMES`). Only the votes or the love meter are redrawn during the show (`lgMeter`, a small canvas).
- The regular guests are `CAST` (Brian, Brianna, Styles, Karina, Simon): about them, look, iPhone voices to try, tone, speed, and habits for the automatic reactions. A name in the script (`Brian: ...`) or a pick on the page (`lgPick`, which also renames the labels) brings all of it. Get a guest's look with `lgLook(ep,i)`; a look designed on the page only counts for the name it was made for (`for1`, `for2`). Their tone and speed (`castTune`) are for the iPhone voices only, never for a recording.
