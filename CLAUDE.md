# NewsStar

A web app, made for iPhone Safari in portrait, that turns a pasted script plus photos into a 9:16 news Short. A separate app from Blockstar: don't read or change Blockstar for NewsStar work, unless the user asks to copy something over. No build step: plain scripts loaded in order by `index.html`, sharing globals.

## Files
- `js/hero.js`: the Blockstar character (makeRig, dressRig, setFace, setMouth), copied. The rig faces -z. `look` is read from localStorage `blockstar_look`, which works only when both apps share a web address.
- `js/script.js`: `parseScript` (title, intro, stories, sign-off, headline and mood guesses), word timing estimates, and `voiceShape` / `alignWords`, which match the words to the pauses in a recording.
- `js/sound.js`: audio setup, effects (`SFX`) and the live news theme (`musicBeat`). Everything goes through `mix`, which the recorder also hears.
- `js/looks.js`: palettes, backdrops, desks, suits, surprises; `freshStyle` picks a new one of each, never the same twice in a row. The style is saved with the episode; `style.seed` makes camera and photo choices repeatable.
- `js/set.js`: builds the 3D set (`buildSet`), backdrops `DROP`, desks `DESK`, surprise models, picture textures (`picTex`).
- `js/timeline.js`: `buildTimeline(ep)` makes the whole plan `TL`: words, captions, pictures (`reveals`), camera `shots`, sounds `fx`, the surprises `gags`.
- `js/show.js`: draws time `t` of the plan: `stage3D`, then `overlay` on the 1080x1920 layout, all into the `stage` canvas (preview and video are the same picture).
- `js/player.js`: play, pause, seek, the iPhone-voice clock and the video recorder.
- `js/music.js`: the user's own songs (the list and files in IndexedDB, `songPrep` cuts out the piece the video needs, always at normal speed) and `stretchVoice`, the faster voice at the same pitch.
- `js/app.js`: the page, saving (IndexedDB `newsstar`), photos, the teleprompter, save and share.

## Rules
- The voice sets the length. The sound clock (`AudioContext`) drives the picture, except with the iPhone voice, where the show waits at each sentence's end.
- Keep words out of the top 130 px, the bottom 300 px and the lower right edge (TikTok and YouTube buttons), and the headline off the anchor's face.
- iPhone voices (Daniel, Samantha, Karen, as in Climate Quest) can't be recorded into the video file by a web page. That mode offers screen recording instead. Wake the voice with a silent word (`voiceWake`), never a blank one, keep the audio session on 'auto' while it reads, and let `phoneTick` ask again when it doesn't start.
- Safari's Reader view pops up when a page looks like an article: `quietText` moves text into `data-t`. Keep long text out of plain paragraphs (in tests read `dataset.t`).
- Safari has no canvas `filter`, limits canvas memory (free big canvases, see `bigClear`), and only starts audio or speech from a tap.
- Add a new surprise, backdrop or desk to its list in `looks.js` and its builder in `set.js` (`ep.gagN` is how many surprises, spread out by `buildTimeline` into `TL.gags`, never in a sad story; a surprise also needs `gagTick` in `show.js` and a sound in `timeline.js`).
- Lucy is modeled on the owner's real dog (`mkLucy`): mostly white, a few small random black spots, long flat hanging ears like Blockstar's Lucy (the owner prefers that shape) mostly black with a little white, so they show against her white head, freckled muzzle, dark patch at the tail. Don't make her a Dalmatian. Her bed is a plain gray cushion (the owner asked for no blanket and no toy). She (`ep.lucy`, on by default) naps on a cushion beside the anchor (`mkBed`, `lucyTick`); the floor in front of the desk is hidden by the ticker and the apps' buttons. The last part, type `lucy` ("What do you think, Lucy?"), is added by `syncLucy` unless the script ends with its own question to her (`typed`); `TL.bark` times her two woofs: a real recording the owner picked (`js/bark.js`), `BARK_GAP` apart. With an audio file, the added line has its own recording.
- The picture at the top of the app is the idle view (camera `title`): Lucy sits beside the desk, awake, and her bed is hidden.
- The picture runs on the frame clock and leans toward the sound's clock (`smoothT`): never set `Show.t` straight from `AC.currentTime`, it jumps on phones and the camera stutters. Phones that can't hold 60 frames a second drop to a steady 30 (`pace`). Camera moves must be continuous inside a shot.
- Speed (`ep.speed`: buttons for 1, 1.1 and 1.25, or any typed number from 0.5 to 3) only squeezes the voice: words are matched on the original recording, then their times are divided by `TL.sp`, and the plan is built from those times. Never speed up the music, the camera moves or Lucy's bark.
- Words on the set: `onScreen(ep,'tScreen'|'tDesk'|'tCorner')`, empty means the show title. The ticker is `tickerItems` (`ep.tick`: heads, story, rumors, mix); rumors are never spoken and always carry a RUMOR label.
- Apart from songs the user adds, all music and effects are made in code, except Lucy's bark. No real logos or copied characters on the set.
- Not built yet: video clips, two anchors, an in-app AI voice, a list of past episodes.

- Every time a file in `js` or `css` changes, raise the number in all the `?v=` links in `index.html` (`sed -i "s/?v=11/?v=12/g" index.html`). Otherwise Safari can run a new page with old scripts, and new buttons do nothing.

## Testing
Serve the folder and drive it with Playwright (`--use-gl=swiftshader`, `--use-fake-device-for-media-stream`). `stage3D` / `drawShow(t,dt)` can draw any moment for a contact sheet. Chromium here can't make H.264, so real iPhone recordings have to be checked on the phone.
