# Changelog

**English** · [Polski](#polski)

Every finished change bumps the last number of the version (0.1.1, 0.1.2…). The version is shown in the main menu footer.

## Launcher 1.3.0

A new version of the launcher only, not released yet. The game is unchanged.

- **Several game servers.** Each address has its own button on the start screen, its own name and its own choice of where the game loads from: this computer or the server. The server you already had joins the list by itself.
- A server that is switched off now can be added too, and home addresses do not need `http://`.
- **Tidier options.** Four tabs: SERVERS, GRAPHICS, SONGS and LAUNCHER. Stage and note details are folded under one button.

## 0.6.27

- **The 3, 2, 1 countdown after a pause** now also shows when the song is resumed from a guitar or a gamepad. Before, the song only went back.
- **About screen** describes online play, the guitar school, replays, song filters and the new Chart Forge.

## 0.6.26

- **CONCERT FRAMES has a new choice, EVERY OTHER FRAME:** the crowd, the band and the lights are drawn in every other frame on any screen, also at 60 and 120 Hz. The notes keep every frame.
- **Automatic on fast screens:** back to drawing the whole concert in every other frame, which is less work for the graphics card than the strips from 0.6.25.

## 0.6.25

- **Guitar switched off = pause:** in the app the game now also checks the list of devices in Windows, so a wireless Xbox One guitar that was switched off stops the song.
- **Back from a pause:** the song goes back 3 seconds and counts 3, 2, 1. That part is already scored, so nothing is judged twice.
- **CONCERT FRAMES in the settings:** choose how often the crowd, the band and the lights are drawn (120, 60, 40, 30 or 20 at most); the notes keep every frame. The concert is drawn in strips over several frames, so no single frame has to carry all of it.
- **Sparks from the shop drawn anew:** all of them now have a body of light like the default flames, with smaller shapes that no longer cover the notes.
- **Interface styles:** the four from the shop are redrawn and there are eight new ones: LED scoreboard, Denim vest, Comic book, Tube amp, Hologram, Forged steel, Neon sign and Gold record.
- **Clearer names in the PLAY menu:** LOCAL MULTIPLAYER and ONLINE MULTIPLAYER.

## 0.6.24

- **Smoother on fast monitors:** from about 165 frames per second the stage refreshes every other frame and the notes in every frame. At 5120×1440 and 240 Hz about 170 late frames in the 42-second test song became 7–10. The new setting STAGE EVERY OTHER FRAME turns it off.
- **Lighter lamps:** the graphics card no longer computes lamps where they do not shine. The picture is the same and the stage takes 16–20% less time.
- **Sharper stage at low sharpness:** faces and strings are clearer when the stage has fewer pixels than the screen.
- **Songs kept on the disk:** in the app, with the game taken from this computer, songs you played from a server do not download again (up to 2 GB, the oldest give way).
- **Results:** a FULL COMBO ribbon with rays, and the earned UC count up from zero.
- **Lobby and WHO IS PLAYING?** show the players' pictures and nick styles.

## 0.6.23

- **Play online:** a room for 2–4 people, each at their own computer. The host picks the song, everyone picks their own part and level, the song starts for all at once and the scores show live next to the track.
- **Interface styles** in the shop: Minimal, Tape deck, Concert poster and 80s arcade. Everything stays in its place, also with several players.

## 0.6.22

- **Crossroads in the campaign:** after a stage you choose the road: the festival has harder songs and pays ×1.25, the quiet club keeps to the plan.
- **Your band:** a name, a sign and a colour, shown on the stage screen during the campaign and on your player page.
- **The band's bus** gets better with every few finished tours, from an old van to a double-decker coach.
- **Tours with a rule** from the second campaign on: no swaps (pay ×1.1) or all in blue, where only blue stars clear a song (pay ×1.5).
- **Songs for the tour** can be filtered by genre, decade, favourites or a saved setlist.

## 0.6.21

- **Song goals:** three small tasks before every song in solo play and the campaign, chosen from the notes and your earlier plays. Completed ones give UC and experience.
- **Guitar school** (PLAY menu): eleven short lessons, from first notes to HOPOs, taps and Ultra phrases, each at three speeds.
- **Your weak spots:** sections where you hit the fewest notes, one step away from practice.

## 0.6.20

- **Unison phrases in co-op:** when the parts have an Ultra phrase in the same place and everyone hits it, each player gets another quarter of the Ultra meter.
- **Volume of my part, vocals, drums and the rest of the band** in songs with separate instrument files. Settings have a new SOUND tab.
- **Input viewer:** pressed frets, strum, whammy and the timing of the last note next to the track, also in replays.
- **Fewer flashes:** stage lights that do not pulse and no red track after a miss.
- **Saved setlists work as playlists:** a new group in the song filters.

## 0.6.19

- **Show by request** (PLAY menu): before every song the game proposes five songs, each for a different reason, such as an artist, a decade or something you have not played yet. In multiplayer everyone votes with their frets.
- **New modifiers:** all HOPOs, all taps and open notes played as green. Each set keeps its own scores.
- **Song speed from 50% to 150%** in steps of 5%. A slowed down song pays no UC.

## 0.6.18

- **Replays.** Watch any play again on the same track and stage: WATCH on the results screen (F4 / View) or in the details of a score. ← → skips five seconds, the pause shows the exact time.
- **A play can be reproduced to the point.** The engine now runs on a fixed 4 ms grid regardless of the monitor, and every press is saved with it. Plays from this version on have replays, older ones do not.
- The results button that starts the song again is now called PLAY AGAIN in English.

## 0.6.17

- **A disconnected guitar or pad pauses the song.** The pause says whose device it is and when it works again; with several players it pauses for everyone.
- **Even song volume.** Quiet and loud recordings play at a similar level in songs, previews and menu music. Measured once before the song; can be turned off in the settings.
- **PRACTICE THIS SPOT** in the pause menu loops the last 10 seconds. While practising, the pause also changes the speed and returns to the whole song.
- Practice has its own start and end, moved by one second, and speeds from 30% to 100% in steps of 5%.

## 0.6.16

- **Song filters.** Filter the library by genre, decade, difficulty, length, part, charter, lyrics, favourites and your own progress (not played, below 5 stars, no blue stars, no full combo). Several values work at once and each shows how many songs it leaves. Open them with the FILTERS button or Tab / X.
- **Better search.** It ignores accents and punctuation (`acdc` finds AC/DC), forgives typos when nothing matches exactly, and understands fields: `genre: metal; year: 198; charter: neversoft`.
- **Random song** and three new sort orders: year, length and my stars. Random setlist songs follow the filters too.
- Removed the built-in Megasong, which had no notes.

## 0.6.15

- The ABOUT screen describes the campaign, the shop and the launcher.
- New screenshots in the README files.

## 0.6.14

- Nobody's picture is bent by default: MONITOR CURVATURE starts at FLAT, and on 16:9 it never does anything.
- On a curved monitor the stage is bent only as much as its curvature asks for. Before, it was bent more, and in motion everything at the edges of the screen seemed to swim.

## 0.6.13

- The audience farther from the camera has round elbows and smooth arms: the light shapes of the models keep more triangles in the arms, and a new, lightest shape is used only deep in the hall. Raised arms are straighter, the lifted shoulder is now counted in.
- The two weakest models of the audience are gone.
- MONITOR CURVATURE instead of the percentage: choose 1000R, 1500R, 1800R and so on, or a flat monitor, and the game fits the stage to it. It works in the free camera too.

## 0.6.12

- The audience moves like people at a concert: raised arms swing from the shoulder and are nearly straight, seen from every side, instead of bent arms with drooping hands. Arms no longer go flat when somebody changes the movement: the graphics card now turns every joint in order instead of mixing two finished bodies.
- Only the best models stand in the front rows, the plainer ones moved deeper into the hall.
- PICTURE CURVE in the settings of the graphics: how much the stage is bent on a screen wider than 16:9, from none to 125%.
- QUICK PLAY SOLO is now above CAMPAIGN in the menu.

## 0.6.11

- The audience has new hands and arms: joints in the fingers and thumbs, wrists and elbows measured on every model, and new movements. Fists are fists, raised arms are nearly straight, claps meet above the head, and some people reach a hand towards the stage. No more stiff open palms beside the head.
- Screens wider than 16:9 no longer stretch the stage at the edges. The concert is drawn wider and bent back on its way to the screen, and shots of one musician turn the camera, so the rest of the band is in the picture too. 16:9 looks as before.
- The app gives the processes of the game priority over background programs while its window is in front.

## 0.6.10

- The game writes down every late frame of a song: when it came, how long it took, what most likely held it and what was happening then (camera, Ultra, stars, whammy). Settings, GRAPHICS, FRAME LOG copies the last ten songs. A logged-in player's report also goes to the game server (last 200, with the name of the graphics card and the screen size, no nick in the text).
- The performance test now also plays a 40 second test song with your settings: every camera shot, Ultra, stars turning blue, solo, long notes, whammy, misses and karaoke. It shows the average, the worst half second, lost frames and their reason.
- The frame counter (F3) shows how many frames the song has lost.
- Fewer lost frames: the clock and the time left on the stage no longer send a new picture to the graphics card every second, the audience seen from behind the band uses lighter models from a little closer, the first notice of the evening is prepared before the song, and a song starts only when frames come evenly. In a very dense song at 5120×1440 and a limit of 120: 6 lost frames instead of 72.

## 0.6.9

- Campaign: a song you have already passed stays on the tour with its stars and earnings when its file is removed from the library. Before, a random song took its place.

## 0.6.8

- Held chords work like in Clone Hero: letting go of one fret ends only that note, the rest keeps going and scoring. A wrong higher fret still ends all of them.
- Whammy is a real pitch bend of up to a semitone in the audio thread, without crackling.
- The controls picked in "Who is playing?" stay for the whole song, whatever is used to leave the pause menu.
- A bubble in the menus tells which guitar or pad was connected, and guitar profiles are named after the model.
- The app remembers the size and place of its window.
- High scores open with all tables, and the table is picked from a list.
- Shop: hearts on items and "Random from favourites" for tracks, Ultra colours and sparks, in the game and on /stats.
- Glows of shop sparks fade out softly instead of ending in a line between the frets.
- Narrower "Who is playing?" window and a smaller cursor.

## 0.6.7

- **New hit rules, close to Clone Hero (Classic, the default for everyone):** ±70 ms window that stays the same at any song speed, a held fret hits HOPOs and taps, other notes can be played while holding a long note, an extra strum spoils the Ultra phrase and breaks a held note, but costs nothing before the first note and in long breaks. New star thresholds; solos no longer count towards stars.
- **Simplified = the rules from before 0.6, to the point.** Choose the rules in settings, before a song, in the lobby (one set for everyone) and when starting a campaign. A campaign keeps its rules to the end; campaigns already started keep the old ones.
- **Separate score tables:** older scores stay in the Simplified tables, Classic starts empty. Ghosts, rivals, records, setlists and /stats follow the same split.
- **Pay:** campaign songs pay ×1.5 with the Classic rules, because stars are harder to get there; the blue-star bonus in quick play is ×1.5 too.
- **Guitars work without the wizard:** the game knows CRKD, PDP Riffmaster and Jaguar, Rock Band 4 (Xbox One), Xbox 360 guitars, and PS3, PS4, PS5 and Wii guitars, and offers a ready-made profile with tilt for Ultra (adjustable threshold). Not checked on real hardware yet; control settings have a button that copies the guitar's data for a report.
- **Calibration follows the song speed:** at 150% the game used to judge up to 50 ms off with a 100 ms calibration.
- **Input recording** with every online score, so a future rule change can be recalculated.
- **/admin → Library:** problems have buttons that fix them (rename to .zip or move to the trash), one by one or all at once.

## 0.5.84

- Administrator panel, Library: "Who sings" and "Library problems" are now above the song list. The bin stays at the bottom.

## 0.5.83

- Multiplayer results: the word OUT no longer overlaps the accuracy column.
- Songs whose song.ini is saved as UTF-16 (some fan packs) now show their title and artist. The library is read again once after the update.

## 0.5.82

- **The game knows more singers from the start.** The built-in list of who sings with which artist has grown from 164 to 491 artists, so the right singer comes on stage sooner and without asking the internet. Data: MusicBrainz (CC0).
- The 80s banner no longer has a thick line on one side of the horizon.

## 0.5.81

- **Multiplayer, tidier top of the screen.** The song time bar no longer covers scores and nicks. Each player's nick, score and stars stand on their own dark strip. With three players side by side the nick gets its own line, so long nicks with a badge fit.
- Fixed: with several players a bright leftover could stay in the bottom corner of the screen for the whole song.
- Campaign with friends: the hint at the bottom no longer mentions the game mode, which cannot be changed there.

## 0.5.80

- **New player page in the stats.** A banner with your framed picture, level and numbers at the top, a showcase of chosen achievements, your most played artists, and achievements grouped with medals, progress bars and how many players have each one.
- **Make the page your own.** In "My profile" pick one of nine colours and up to six achievements for the showcase. Six simple banners and frames are free, 29 more (many of them animated) are in the shop for Ultcoins. The frame and banner also show in the profile box in the main menu.
- **25 new achievements**, for example for different songs, blue stars, long combos, all four difficulties of one song, 150% tempo, being a guest on someone's tour and shopping. Past scores count, so some may appear at once.
- Fixed: the achievements for 30 hours of play and for 5 finished campaigns had no name.

## 0.5.79

- Campaign: three new events: live television (all or pennies), a harsh critic (accuracy decides) and playing in the street (whatever lands in the hat).
- Campaign: about 130 new texts (what happened at the venue, adventures on the road, newspaper headlines after a show, the small print in contracts), 40 new sponsors and 30 new tour names. Events and most texts no longer repeat within one tour.

## 0.5.78

- Shop: 19 new animated nicks: a rainbow wave, bouncing, swinging and flipping letters, a glitch, high voltage, molten lava, aurora, a hologram and more.
- Shop: a new BADGE tab with 28 drawings that stand beside your nick, in the game and on the statistics page: horns, wings, dragons, skulls, a crown, a cup of coffee and more. Most of them move.

## 0.5.77

- Shop: every track pattern was redrawn with two colours and raised edges, and there are five new ones: sheet music, skulls and bones, hellfire, peacock feathers and dragon scales.
- Shop: every hit effect is now a full animation above the fret, like the default fire: spinning coins, real lightning, a rising skull, streamers and more. New: water splash, cherry petals, fireworks, plasma ball and phoenix.
- Shop: 18 new Ultra colours, most of them flowing; two colours of the flow run along the track at the same time.

## 0.5.76

- Campaign with friends: before a campaign song choose ADD PLAYERS and up to three more players join in the lobby, each with their own part and level. The tour and its stars belong to the owner; every player with a profile earns Ultcoins for their own result and level, guests play without pay. A better replay of the same song pays the difference.
- Songs outside the campaign pay a little too: 50 / 100 / 150 / 200 UC for finishing on easy / medium / hard / expert, and the same again for blue stars (five stars with 98% accuracy). The same song played again on the same day pays half. Songs under a minute do not pay.
- Results show what was earned, also separately for each player in multiplayer.

## 0.5.75

- Turning the stars into the Ultra colour (five stars with rank S) should no longer slow the game down. The picture was downloaded only at that moment, in the middle of the song, and coloured by the graphics card in every frame. Now it is ready before the song starts.

## 0.5.74

- Low picture quality keeps 3D notes. On an old laptop 2D notes did not add any frames. A computer that already has low quality gets 3D notes by itself; a choice made by hand (CUSTOM) stays.
- Launcher 1.2.4 has the same change.

## 0.5.73

- New PERFORMANCE TEST in the settings: several seconds of the concert in Ultra, in high and medium quality and in two shots. At the end it shows the average and the lowest frame rate, the best quality for this computer and the frame limit it should hold. Choosing AUTOMATIC quality from the list starts it too.
- The short check before the first concert now always says what it chose, also when it is high.
- Fewer lost frames: the memory left after loading is cleaned before the song starts (in the desktop app), texts of the game are prepared under the curtain, the song waits for menu music still being decoded, and the app is no longer asked about a setting in every frame.
- The frame counter also shows the average and the lowest frame rate of the song.
- Settings have two tabs: GAME AND SOUND, and GRAPHICS. Page Up and Page Down switch them, as does ← → on the tabs.

## 0.5.72

- New setting PICTURE QUALITY: automatic, high, medium or low. Automatic checks in about a second before the first concert what the computer can handle and picks a level. If the game was slow for a large part of a song, it moves one level down afterwards and says so.
- The parts of the picture can also be set one by one: AUDIENCE (full hall, half, front rows, none), DANCERS, SHOTS FROM BEHIND THE BAND, LIGHT ON THE BAND and EDGE SMOOTHING. Quality then shows CUSTOM.
- Medium quality takes about a fifth less time for each frame than high, and about a third less in the shots from behind the band. Low swaps the concert for a still picture and 2D notes.
- Launcher 1.2.3 has the same settings.

## 0.5.71

- Fixed: with 2D notes the notes were drawn as white squares (since 0.5.68).
- FRAME LIMIT takes any value: ← → changes it by 5, Enter shows the rates your monitor can show evenly and a field for your own number.
- New setting COUNTER POSITION. By default the frame counter now stands at the bottom, to the right of the track, where it covers nothing.
- The multiplier beside the track is a flat black disc with lamps and digits instead of a 3D model.
- The cells of the Ultra bar are centred.
- Launcher 1.2.2, not released yet: stage sharpness, 2D or 3D notes, the frame limit and the frame counter can be set before the game starts. The game and the launcher share them.
- A plan for further speed-ups, with measurements: `docs/plan-wydajnosc.md` (in Polish).

## 0.5.70

- The game stays smooth when a lot is going on. On a 5120×1440 monitor at 240 Hz it used to fall to about 195 frames a second in Ultra, now it holds 240.
- People in the hall are drawn one by one: only those in the picture, and as finely as their distance needs. Up close they look the same.
- New setting STAGE SHARPNESS: automatic, full, medium or low. Automatic gives way a little when the graphics card cannot keep up with the monitor. Notes and text are always fully sharp.
- New setting FRAME LIMIT. It offers only rates your monitor can show evenly, for example 240, 120, 80, 60 and 48 at 240 Hz.
- New frame counter, `F3` or the FRAME COUNTER setting. The old debug overlay is now `Shift` + `F3`.
- Desktop app: on a laptop with two graphics cards the game asks for the faster one.

## 0.5.69

- First public release for Ultra Hero Launcher 1.2.1: download the launcher once, and it downloads and updates the game and itself. The game itself is the same as 0.5.68.
- New screenshots and a guide to the launcher in both READMEs.

## 0.5.68

- No more short freezes in a song. The whole hall, the audience, all kinds of notes and the hit effects now go to the graphics card before the song starts, not when the camera first turns to them.
- The dancers keep dancing when the crowd is unhappy, only slower. They rest during a pause.
- App: several song folders at once. The game reads them with all their subfolders as one library, and a disconnected drive does not erase the choice.
- Launcher 1.2.0, not released yet: it updates itself with one button, has a list of song folders and one clear message when the game file is ready to install.

## 0.5.67

- New stars made from the author's 3D model: gold and grey. Five stars with rank S take the player's Ultra colour everywhere, also while playing.
- Main menu has the MENU header. MY PROFILE also opens with the mouse. The nick plates at the bottom are lower and have a fixed minimum width.
- Shop: a note that Ultcoins are earned only in the campaign and cannot be bought with real money.
- Options: the description follows the row under the mouse.
- Highway: the crowd sign sits exactly on the end of its bar, the word ULTRA beside the Ultra bar is gone.
- App with a server set: the game comes from this computer by default.
- Launcher 1.1.0, not released yet: an ordinary folder instead of a single file, the game downloads into the launcher's folder, a window and texts that grow with the screen, removing downloaded versions, shortcuts on the desktop and in the Start menu.

## 0.5.66

- STAGE ON THIS COMPUTER in the options: as in the profile, always the 3D concert or a still picture. The same player can have the concert on a fast computer and a picture on a slow one.
- Launcher, first version, not released yet: downloads and updates the game, starts it locally or with the server, keeps the options of the computer and the previous version of the game (`docs/plan-launcher.md`).
- The app can start without the server for one session (`--local`) and keeps the saved address.

## 0.5.65

- Main menu: the level of the main player with avatar and nick beside the shortcuts. A click (or PROFILES → MY PROFILE) opens a small card with progress, achievements, Ultcoins and a link to the full profile.
- SHOP is in the main menu, between PLAY and OPTIONS. The nicks at the bottom are smaller plates without avatars.
- The Ultra meter is a row of small screens in a black case, in multiplayer too. The multiplier dial is smaller, the crowd rail has rounded ends and its sign sits closer to the track.
- A new dancer on the right podium; both dancers keep the real look of their clothes.

## 0.5.64

- Desktop app with a game server set: a new option LOAD THE GAME. "From this computer" takes the game and its graphics from the app and asks the server only for songs, profiles and scores. "From the server" loads everything, as before, and stays the default for now.
- The app and the server compare two compatibility numbers. When they do not fit, the app loads the game from the server by itself and says why.
- Options and logged-in profiles move between the two ways.
- Messages of the game (a server that does not answer, a network error) are visible in the menus too; before they showed only during a song.

## 0.5.63

- Shorter main menu: PLAY (campaign, quick play solo, multiplayer, high scores), OPTIONS, INFO (how to play, about) and PROFILES (shop, manage, log out).
- Pause menu: the selection has the same cyan arrows as the rest of the game.
- Song select on a server where only the administrator looks after the library: no lines about browser storage and where the song comes from, the list and the details are longer.
- Smaller multiplier dial in black and a crowd icon as big as the crowd meter.
- The audience stands in deeper shade and the dancers' skin no longer shines. People no longer flatten when they change from one dance to another.

## 0.5.62

- New stage equipment: moving head lamps that really turn after their beams, floor monitors in front of the musicians, a metal crowd barrier and wall lamps in the hall.
- The jumping bars beside the screen are now LED tubes: each has its own black housing with diodes and hangs on the wall. They no longer run into the amplifiers.
- The orange posts above the amplifiers are gone.

## 0.5.61

- New multiplier gauge beside the highway: a round dial whose twelve lamps show how close the next multiplier is. ×1 is grey, ×2 gold, ×3 green, ×4 purple, and during Ultra it glows in your Ultra colour.
- The crowd meter moved to the left edge of the highway. It is a rail with lamps and a crowd icon, shines in your Ultra colour when the audience is happy, fades when it is bored and pulses red before you fail.
- Audience: better models in the front rows, no more man in a cap, no holes. New, more natural clapping, cheering and raised arms that no longer deform the body.
- Dancers: matt skin, no skin showing on the hair.
- The camera no longer switches to a shot almost the same as the usual one, which looked like a freeze.
- Game server: the buttons for adding own songs and refreshing the library are now hidden for players. The administrator can turn each of them on in /admin → Library. The app without a server works as before.
- /admin → Library: refresh the library, recalculate it from scratch and look up the missing singers.

## 0.5.60

- New people in the audience: 12 different models with much more detail in faces, hair and clothes, most of all in the front rows. People with the same face never stand side by side.
- One dancer looks exactly like the original model again, with her own hair. The other one is a new model. Both are much more detailed.
- Lamps from the back of the hall now shine towards the stage, so the audience stands in half-shadow with light behind it.
- The two singers never make the same movement at the same time, also while waiting and during a pause.
- On slower computers the game lowers the detail of the audience by itself.
- The game now comes with a list of 164 artists and who sings for them, so the right singer performs without asking the internet.

## 0.5.59

- The audience is no longer an army of clones: ten different people with detailed faces instead of two, each with their own hair, skin tone, shirt, trousers and build. There are about 160 of them now.
- The bar and the bartender are gone, the audience stands there too. The two podiums are now at the back wall, left and right of the Ultra Hero sign.
- The two dancers are two different women.
- Free camera: dancers and audience no longer disappear when you turn away from the stage.

## 0.5.58

- The club has an audience: about 80 people in groups all over the hall, two dancers on lit podiums and a bartender. They move with the tempo and the mood of the song.
- New digital clock with the current time on the brick wall of the stage.
- The stage screen shows the time left in the song, a bar that gets shorter, title and artist close together, and digital columns in the colour of your Ultra.
- New bar under the Ultra Hero sign. The mixing desk and the door in that wall are gone, the side door is dark and its exit sign is easy to see.
- Four posters of the band on the side walls. The speakers on stage are no longer covered by the truss.
- During a pause the whole band goes over to waiting.
- Vocalists: raised arms no longer pull the body along, no gaps under the arms, a steadier chest and a straight right wrist. One dance of the male vocalist is gone.
- Free camera: 2 is the male vocalist, 3 the female one, counted from the left.

## 0.5.57

- A synth or guitar lead is less often taken for singing. In the built-in instrumental song both singers dance.
- Singers no longer switch to waiting for a split second between two lines.
- New screenshots of the band and the club in the README.

## 0.5.56

- The whole band is now part of the game: every download, server and build shows the same five musicians with their own animations.
- New male vocalist: singing, lively waiting, dances and two farewells.
- The Underground is a whole club: hall, mixing desk, bar, doors, pillars and lamps behind the audience area. New camera shots from behind the band.
- New amplifier stacks. The screen on stage shows the time, song title and artist.
- Vocals are now found in songs without a separate vocal track, notes or lyrics (e.g. "Immigrant Song", "Wishmaster").
- The server finds out who sings from the free MusicBrainz database (can be turned off with `SINGER_LOOKUP=0` or at /admin).
- When vocals start late the singers begin a slow dance, and in instrumental songs they dance all the way through.
- Dances follow the tempo of the song without moving too slowly or too fast.
- The female vocalist has a new dance and also bows at the end.

## 0.5.55

- Vocalists: after singing they hold for a moment, then wait, and only then start to dance.
- Female vocalist: softer passes between animations, longer when she has to turn or move further.
- Her long dance no longer slides across the floor: she walks in steps, one foot after the other.
- Her legs bend in the groin, and the waistband of her shorts keeps its place and shape.

## 0.5.54

- Female vocalist: the belly and chest keep their shape while dancing.
- The turning dance no longer slides suddenly to the side.
- Livelier waiting: swaying, steps, looking around. Removed one waiting clip and one dance.

## 0.5.53

- Female vocalist: raised arms no longer pull the side of her chest and her hair, and the shoulders keep their shape.
- Removed the dark patches under her arms.
- Removed one dance (the former 5/9).

## 0.5.52

- Female vocalist: recorded dances no longer twist her feet, wrists and hips, and her face keeps its shape when the head turns.
- The dance from the author's film: straighter legs.
- Softer light on the female vocalist: no more black patches under her nose, lips and chin.

## 0.5.51

- Female vocalist: seven new dances from real motion recordings, made by the author in Meshy. The main one comes from the author's own film.
- After the show she bows and waves with her whole body; while waiting she sometimes talks to the people with her hands.
- Recorded movement is cleaned: feet stay where they are put down, hands and the microphone keep out of the body, and the dance follows the beat of the song near its own speed.

## 0.5.50

- Female vocalist: two dances remain (side steps and jumping with the crowd), three others are gone. New ones will come from real motion recordings.

## 0.5.49

- Female vocalist: four weaker dances (former 2, 3, 7 and 8) are gone, five remain.
- While dancing she keeps her elbows by her body, and her arms flow instead of stopping in every pose.
- The two dances that bounced oddly now shift the weight calmly.

## 0.5.48

- Female vocalist: the rumba, the flowing arms and the turning dance are redone with wider steps and stronger hips. Two new dances: leaning to the front row with arms in the air, and a loose groove with fists at the chest. Nine in total.
- She keeps her arms closer to the body in every movement.

## 0.5.47

- Female vocalist: three new, smoother dances (rumba, flowing arms, side-on groove) instead of the headbanging one, seven in total.
- Her hand no longer goes behind the head when she touches her hair.

## 0.5.46

- New original animations for the female vocalist: three ways of waiting (stretching, looking around, waving to people), four of singing, five dances and a goodbye to the crowd. Singing and dancing follow the tempo of the song.
- She now keeps the microphone in her hand all the time, also while dancing and waiting.

## 0.5.45

- The bassist and the guitarist no longer look frozen while waiting: they shift their weight, step, tap a foot, look around and play a few quiet notes. Each has their own 32-second sequence.

## 0.5.44

- Bassist: the fingers of the right hand no longer spread sideways, and a pluck is a small movement.
- Guitarist: the fingers of the left hand keep a natural arch, also the ones that are not playing.

## 0.5.43

- The guitarist has his own animations instead of Mixamo: standing, slow and fast playing, head banging and a separate movement for solos. His left hand frets the chords and the right one plays with a pick.
- Bassist: the right thumb has a natural shape and the fingers move more calmly.

## 0.5.42

- The bassist has her own animations instead of Mixamo: standing, slow playing, fast expressive playing, and swaying with head banging. Her fingers meet the strings and the movement follows the tempo of the song.
- The bass hangs on a strap over her shoulder and back.

## 0.5.41

- Drummer: the body no longer deforms while he plays. Waist, belly and back keep their shape, the shoulders follow the arms and the arms are not wrung.

## 0.5.40

- The Underground: the drummer has new animations of our own (idle, slow, fast, head banging). He holds the sticks in his fists, hits the drums and cymbals and plays in time with the song. In Ultra and solos he bangs his head.
- The rig, the clips and the script that makes them are in the repository. The other musicians will follow.

## 0.5.39

- Player level grows much faster: ten times more experience per song and gentler level thresholds. Level 50 takes about 30 hours of play.
- Stricter stars: 4★ from 2.2 and 5★ from 3.5 times the base score (was 1.85 and 3.08).

## 0.5.38

- Campaign: PLAY AGAIN after a finished song keeps its result. Failing a song you have already passed takes nothing away and no longer counts as a loss.
- Campaign pay by difficulty: easy pays 50% less than medium, medium is unchanged, hard and expert pay clearly more. The story screens play the offered song, or a random song from the next stage.
- Songs that fail to load are retried, a failed load returns to the campaign, and previews no longer stay in memory during long sessions.
- Recently played appears reliably and shows all tables by default.
- New player settings: highway angle and highway length. Highway width now also limits the size in multiplayer.
- The game remembers each player's last control profile, part and difficulty, also in the multiplayer lobby.
- Calibration runs on the light menu background, without the stage.
- Achievements: new thresholds (200 and 500 songs, 30 hours, 5 campaigns, 40,000 UC in one campaign) and three new ones for spending in the shop.

## 0.5.37

- Close gaps under the vocalist’s arms and smooth shoulder deformation.

## 0.5.36

- Raise both knee pivots on the optional vocalist and preserve foot motion across 23 clips.

## 0.5.35

- Compress and cache optional stage models individually. Update the bassist, fix hair stretching during raised-arm poses and verify team builds against a model manifest.

## 0.5.34

- Preserve the new local vocalist’s material maps and skip the older face correction.

## 0.5.33

- Expanded song casting with automatic fallback. Updated club lights, band materials, bass and drum grips, and dance transitions. Campaign now offers separate control preset, strum and failure options.

## 0.5.32

- Added recording-specific vocal casting and improved microphone clearance, finger poses and shoulder skinning.

## 0.5.31

- Fixed twisted arms in the male singer’s idle clips and added a farewell wave for both singers.

## 0.5.30

- Added randomized idle animations for both singers and a raised drum platform with three steps on the local stage.

## 0.5.29

- Repositioned the band, fixed microphone drift and expanded the local dance rotation.

## 0.5.28

- Added individual animation controls to stage inspection. Performers wait for music and vocals. Improved vocal casting, microphone grip and vocalist materials.

## 0.5.27

- Added two optional vocalists to the local stage. Vocal stems, MIDI notes and karaoke timing guide singing, dancing and camera close-ups.

## 0.5.26

- Added the optional lead guitarist and Red Explorer to the local stage with eight blended animations and individual finger placement.

## 0.5.25

- Adjusted both drumstick grips and turned the bassist slightly towards the highway.

## 0.5.24

- Added optional drummer support to the local stage build with six blended takes, a full kit, hand-held sticks and camera cuts.

## 0.5.23

- Adjusted the bassist’s right elbow and kept the stage preview open during screenshots. Only Escape exits the preview.

## 0.5.22

- Added a free-camera stage preview for development.

## 0.5.21

- Adjusted the bassist’s arms, finger placement and instrument tilt during all nine animations and transitions.

## 0.5.20

- Retired the previous Underground lineup and crowd. The optional local stage now features one bassist with nine blended Mixamo performances.

## 0.5.19

- Reduced the WSE singer’s sway and corrected waist stretching during weight shifts.

## 0.5.18

- Corrected sideways knee bending during the WSE singer’s weight shifts.

## 0.5.17

- The optional WSE vocalist now alternates hip tilt and shifts her weight between both legs.

## 0.5.16

- Added a beat-driven hip sway to the local vocalist, steadier guitar picking and a tempo limit for fast songs. The smaller bottom-right controls hint appears once per browser profile for newcomers without scores.

## 0.5.15

- Optional local stage pack — Claire plays the Tolu bass and 38 Singing WSE Girl moves a handheld microphone in time with the music. Removed the old mouth deformation.

## 0.5.14

- The local quartet spreads out around the highway, with bass on the left and guitar on the right. Reworked the guitarist's look, bass arm weights, drummer grip and facial motion.

## 0.5.13

- The optional local Underground lineup now supports a four-piece band with a standing microphone, PRS guitar, Tolu bass and a drummer in an Ultra Hero shirt. The standard build keeps its original cast.

## 0.5.12

- The Underground waits for the stage and audio before starting. Close-ups leave room for the highway, speaker stacks sit against the back wall and the solo counter has a smaller cyan label.
- In the optional local pack, the drummer grips both sticks, dancers stand further back and the photographer works from the side of the pit.

## 0.5.11

- The Underground switches camera angles in single-player, follows one randomly selected guitarist for each solo, and keeps the highway fixed. A separate local build supports an optional band and audience pack.

## 0.5.10

- The Underground adds beat-driven crowd gestures, guitar hand tracking, improved outfits, smoother speaker rims and scene antialiasing. Result grades now have a metallic relief.

## 0.5.9

- The results shield uses upright Barlow Semi Condensed Black. Search focus, charts and score details share the navy and cyan palette. Each profile starts on The Underground and remembers its own stage. The first player sets the shared stage in multiplayer.

## 0.5.8

- Restyled live notifications and moved them away from score rows. Solo progress and countdown now follow the highway edge on dark translucent panels.

## 0.5.7

- Filled the sides of raised frets, switched grades to upright bold and brought Quaternius characters to the stage and audience.

## 0.5.6

- Set letter grades in Barlow Semi Condensed Black Italic in song selection, results and the tutorial.

## 0.5.5

- Reworked The Underground with two distinct performers, contoured electric guitars, varied audience silhouettes, hand gestures and detailed speaker cabinets.

## 0.5.4

- Removed legacy selection arrows and shadows, kept smaller hit judgements below the Ultra meter and filled the cursor white.

## 0.5.3

- Held sustains keep the corresponding 3D fret raised. The Underground is now the default gameplay background for new settings.
- Added clickable mute and fullscreen controls, links to stats and GitHub, a new arrow cursor and bold player names with Polish glyphs.
- Made song rows opaque, refreshed sorting and tooltips, and condensed the high score list.

## 0.5.2

- Fixed oversized generated difficulty icons in campaign song details. Each difficulty now keeps its own column.
- Refined text size and contrast across menus, setlists, scores and web dashboards. Added vector icons, new tour illustrations and updated the playing guide.
- Keep the library usable if the browser cannot estimate storage usage.

## 0.5.1

- Added The Underground, an optional 3D venue with moving lights, musicians and a crowd. Ultra uses the player's selected light colour.
- Fixed the initial menu background and clipped multiplayer mode names.

## 0.5.0

- New panoramic main menu, neon branding and dark desktop icon. Updated game screens, HUD, lyrics, stats and administration.
- Choose a black or static menu backdrop for gameplay. Previous stages remain available as Legacy.

## 0.4.78

- Pick controls before playing a campaign song or gig, independently of solo.
- Pressed keys light up and hits lift the buttons. Hit particles burst from the raised fret and whammy ramps smoothly.
- Refined moving highway engravings, full-length Ultra rails and longer lighting falloff.

## 0.4.77

- HOPO and TAP notes now match strum notes in size in both 3D and 2D. HOPO keeps its white glow. TAP has a dark cap and a subtle chevron pattern in the lane colour.

## 0.4.76

- All 20 highways now have textured inlays that brighten with the streak and pulse on the beat. Ultra lights the lower neck in the player's chosen colour.
- Gothic cathedral, Celtic knot and Northern runes replace the planks, checkerboard and tape. Existing purchases carry over. Lava and ice have quieter cracks.
- Hit flames cast a soft glow on each moving fret button.

## 0.4.75

- Ultra Blaze is now the default hit effect. Classic sparks remain free in the game and on the stats page. Other equipped effects stay selected.
- Flames follow the moving fret button with a soft oval glow at the base.

## 0.4.74

- Three new shop tracks feature spiders and webs. Choose Silver Weaver, Crimson Widow or Emerald Venom.
- Sparks run along both edges during Ultra in each player's chosen colour. Ultra Blaze adds golden flames to successful hits and changes colour during Ultra.

## 0.4.73

- The highway is opaque. Smoother strings and thinner beat lines match the model preview while following the song's timing.
- HOPO notes glow as soon as they appear. Rounded sustain tips keep their shape in perspective.

## 0.4.72

- 3D notes and frets are now the default in solo and multiplayer. Switch back to 2D in Options under Notes and Frets.
- HOPO notes glow, Ultra stars rotate and held sustains light up. Missed notes travel past the frets. Broken and missed sustains turn grey.
- Lava and Cracked Ice now have separate textures in the game and shop.

## 0.4.71

- Bigger shop: 90 items instead of 34. New tracks with patterns (stage planks, checkerboard, hazard tape, 80s grid, waves, cracked ice, space), more Ultra colours, spark shapes, nick effects and titles. All prices are higher, to match what a campaign really pays.
- Track, Ultra and sparks can be set to random: a different owned one in every song (from two owned).
- A bought Ultra colour also changes the stage lights, the screen, the glow over the stage and the hit flashes. In multiplayer the stage takes the colour of the player who turned Ultra on.
- The shop is also on /stats: anyone can look, buying needs logging in. The title no longer shows in the main menu, only on the player page.

## 0.4.70

- SHOP in the main menu: spend Ultcoins from the campaign on 15 nick colours, 5 track themes, 4 Ultra colours, 4 kinds of hit sparks and 6 titles, with a live preview. Looks only, never an advantage; what was free stays free.
- Your nick colour shows in the game and on /stats, the track look works in multiplayer for each player separately, the title shows in the main menu and on the player page.

## 0.4.69

- 12 campaign achievements: finished campaigns (1, 3, 10), a tour without a failed song, the last offer played, 5 stars on every song, total earnings (10 thousand to 1 million Ultcoins) and 100,000 Ultcoins in one campaign. They count back for campaigns already played and stay after a campaign is deleted.
- When several achievements come at once, the notices wait for their turn instead of disappearing.

## 0.4.68

- /stats, profile editing: the About me field fills the height of its card.

## 0.4.67

- Campaign: below expert, the last offer after the final stage is now drawn from the easier songs of the higher level (it used to come from the harder half). On expert it is still one of the hardest songs.
- /stats: "My profile" opens your player page; editing is one click away there. The profile picture is changed in the first card of the edit page, so the separate picture card is gone.
- /stats: profile pictures next to nicks in Scores, Best scores and the other tables; the player search is in one line with the heading.

## 0.4.66

- Campaign: a STATS tab after the stages (left / right). It shows the whole tour: earnings and where the money came from, stars, total score, accuracy, best combo, full combos, attempts, fails, play time, crowd mood, rivals beaten and the progress of each stage. Crowd mood is recorded from this version on.
- /stats: new Campaigns tab with an Ultcoin ranking and every player's tours; click a tour for its numbers, stages and songs. The player page shows the Ultcoin balance and the player's tours.
- Profiles menu: Ultcoin balance next to the nick.
- /stats, Scores: the search box is in one line with the heading.

## 0.4.65

- Calibration hint (results screen, /stats): less sensitive. It appears when the median hit in a song is at least 20 ms early or late (was 6 ms), because smaller differences between songs are normal.

## 0.4.64

- /stats: scores played in a campaign have a tour bus icon (name and stage on hover). Score details show the concert tour: its name, the stage and venue of the song, what the song paid, and the whole tour so far (earnings, stars, songs cleared, attempts).
- Campaign: if the last cleared stage has no offer yet (campaigns played before 0.4.63), it now appears by itself when you open the campaign.

## 0.4.63

- Campaign: something can happen between stages. After a cleared stage you may get an offer, to accept, decline or leave for later: a song the crowd demands (bonus for a happy crowd), a song for the sponsor (×1.5 to ×2), live radio (Precision, bonus for accuracy), a bet with a rival's ghost (stake ×3 or half of it back), a sound failure (110% tempo, bonus for finishing) or a charity concert (no pay, but a higher next sponsor advance).
- Campaign: challenge a rival. When another player has a saved run on a campaign song, F4 (View on a pad) plays it against their ghost; beating them pays an extra half of the song's pay, once per song. Losing costs nothing.
- Campaign: one last offer after the final stage: a song one level harder than the campaign, paid ×3.
- The limit of 20 campaigns per player is gone.
- Admin page: the Campaign filter in the event log works.

## 0.4.62 (2026-12-18)

- Campaign: the stage numbers are centred under the tour name.

## 0.4.61 (2026-12-18)

- Campaign: songs of 6 minutes or more pay more, in proportion to their length (6 minutes ×1.5, 8 minutes ×2, a 31-minute album ×7.7). They stand out on the stage list, with the multiplier under the length.
- Campaign: the SWAP button is gone from the list. The shortcut (Insert, RB, orange + green on a guitar) opens the window with the price and the question.

## 0.4.60 (2026-12-18)

- Campaign: long recordings (whole albums too) are back on the tour. Every song shows its length in its own column, and songs of 8 minutes or more stand out with an amber background and a LONG SONG label.
- Campaign: swap a song you have not passed yet for another random one of similar difficulty for 500 Ultcoins (Insert, RB, orange + green on a guitar, or the SWAP button). The stage screen now shows your Ultcoin balance.
- Song lengths that are missing or wrong in song.ini are worked out from the chart. Your files are not changed.

## 0.4.59 (2026-12-18)

- Campaign: recordings longer than 12 minutes (whole albums in one file) are no longer picked. In existing campaigns, one you have not passed yet is replaced with a similar song when you open the campaign.
- Campaign: the length is shown next to each song. Impossible lengths from song.ini (over 3 hours) are ignored.

## 0.4.58 (2026-12-18)

- Campaign: a story between the stages. After a cleared stage you see how the show went (depending on your stars), a contract from a made-up sponsor with the advance, and the next venue with its songs. A new tour starts with its own opening, and the last stage ends with a finale and the whole tour in numbers.
- Campaign: Del / Y / the yellow fret on the stage screen shows the story again. The pictures are placeholders for now.

## 0.4.57 (2026-12-18)

- /stats: "Recently played" on the overview is now a small table like the Scores tab (last 8 finished games, click a row for details).
- /stats: the player page no longer has the separate "Time played" card; the total stays at the top.

## 0.4.56 (2026-12-18)

- Main menu: the logo shrinks just enough when the menu has many items, so it no longer runs into the hint at the bottom.
- Campaign: the selected song plays as a preview (menu music only on the campaign list), each song shows its cover, and Tab / X / the blue fret opens the song details (parts and levels, both difficulty ratings, length, album, best score, server record). PgUp / PgDn, or the orange fret + strum, moves between stages.
- Club scene: the crowd moves smoothly, with all 80 frames per person (32 before) and continuous blending between them. The crowd loads in the background.

## 0.4.55 (2026-12-18)

- Time played is now really measured: every attempt counts, also failed and quit songs and practice (only while playing: no menus, pauses, loading or autoplay). The player page on /stats shows what the time is made of. Scores from before this version keep their old estimate.
- Event log: failed, quit and practised songs with the time played.

## 0.4.54 (2026-12-18)

- Campaign: the tour now also draws songs whose chosen difficulty is generated by the game ("(auto)"), so almost the whole library takes part. A song with a real part still uses the real one. The difficulty of generated parts is estimated more accurately.

## 0.4.53 (2026-12-18)

- Campaign, step 3 (screens): CAMPAIGN in the main menu (above PLAY SOLO, with the server). The list shows your campaigns (stage, stars, Ultcoins, last played) and your Ultcoin balance; Del twice deletes a campaign (earned Ultcoins stay). NEW CAMPAIGN: a random themed name (← → another, Enter types your own), instrument and difficulty with the number of songs for each, START THE TOUR. The tour is built from your library (without built-in songs, the metronome and hidden songs), from the easiest to the hardest. The stage screen: the concert venue, the stage tabs (locked ones with a padlock), 5 songs with stars, earned Ultcoins and the payout for the next star, and a bar towards the next stage. A campaign song always has fail on and no modifiers; the results show the payout and the stage stars, a failure is counted, and CONTINUE / QUIT go back to the stage. Songs that left the library are replaced with similar ones from the same part of the tour.

## 0.4.52 (2026-12-18)

- Campaign, step 2 (server, nothing visible in the game yet): campaigns are stored on the server per profile (up to 20), with their tour, current stage and every song's best stars, score, plays and failures. The server computes Ultcoin payouts itself (only improvements pay, a failed attempt pays nothing), opens the next stage after 12 stars or all songs passed with a sponsor advance, and finishes the campaign after the last stage. Every payout goes to an Ultcoin ledger; the balance is in the profile (/api/me). Renaming, replacing a song that left the library, and deleting a campaign (earned Ultcoins stay). New log entries: campaign started, song played, stage cleared, campaign finished, campaign deleted (in /admin under Campaign and in the in-game log). The payout and stage rules are one module shared by the game and the server.

## 0.4.51 (2026-12-18)

- Admin panel, Library: the songs built into the game (Rock Theme Song and the 120 BPM metronome) are now on the list, at the top, marked "built into the game", and can be hidden (they have no file on the server, so there is no Delete). A hidden one disappears from song select on that server; calibration still uses the metronome.

## 0.4.50 (2026-12-18)

- The mouse cursor hides as soon as you use the keyboard, a gamepad or a guitar (everywhere, not only during a song) and comes back instantly when you move, click or scroll the mouse.
- Song select: hovering a difficulty bar shows a tooltip. The first bar is the rating built into the song file (song.ini), the second is [UHR] Ultra Hero Rating, generated by the game from the notes (with the raw value).

## 0.4.49 (2026-12-18)

- High scores, score details: the tiles, analysis and sections now scroll together as one page instead of separately.
- Main menu: the profile picture sits right next to the player's nick.
- Song select: next to the difficulty bar from the song file there is a second bar with a gauge icon, the difficulty rated by the game from the chart (the hardest real part of the instrument, on the same 0–6 scale). It is computed once during the scan (about 2 ms per song), so it costs nothing while browsing.
- Plan: Chart Forge gets a DIFFICULTY tab that writes the missing difficulty to song.ini and .sng files (or replaces it with the game's rating on request), saving to new files or in place.

## 0.4.48 (2026-12-18)

- Campaign, step 1 (data, nothing visible in the game yet): the library scan now measures how hard each part is from its chart (notes per second on average and in the densest 10 s, chords, HOPOs and taps), so the first scan after the update reads the songs again. New pure modules with tests: the tour generator (8 stages of 5 songs from easiest to hardest, seeded, smaller tours for small libraries, missing songs replaced from the same slice), Ultcoin payouts (stars × difficulty × stage, only improvements pay), the stage threshold (12 stars or every song passed) and sponsor advances. Content lists in Polish and English: 163 campaign names, 81 sponsors, 8 venue tiers of 10–11 places.

## 0.4.47 (2026-12-18)

- The level next to nicks at the bottom of the main menu is gone (author's call). The level stays on /stats and in the level-up bubble.

## 0.4.46 (2026-12-18)

- /stats without horizontal scrolling: table text wraps (numbers stay whole), the tab row wraps, the player page has Recently played and Records one under the other at full width, Co-op and Recently played on the overview too; High scores put the song list above the table below 1500 px; the players table and the score board are tighter (rank and stars in one column). Checked at 1920 and 1280 px.
- Players tab: search players by nick.
- Level: on /stats a smaller circle without the „level” label, pixel digits (fits 3 digits); at the bottom of the game's main menu a gold circle with the number instead of „Lv. 1”.

## 0.4.45 (2026-12-18)

- /stats: log in with the same nick and password as in the game (LOG IN in the header, the same 5-attempt lock; the token lives only in this browser tab). „My profile” (`#me`), free: profile picture (any image, cropped to a square and shrunk to 128 px in the browser, up to 64 KB), „about me” (up to 300 characters, plain text), favourite song (suggestions from the server library), password change (logs out every other device) and logging out other devices.
- The picture, description and favourite song show on the player page; the picture also in the Players table and next to the nick at the bottom of the game's main menu. „Edit your profile” on your own page.
- /admin: the profile window shows the picture and description and can remove them; log entries for /stats logins, profile changes, password changes and logging out other devices (new „My profile” filter).
- Server: table `profile_look`, `/api/profile/look|avatar|password|sessions`, public `GET /api/avatar?nick=&v=` (only real images by file header), `look` in `/api/me` and on the player page, `avatar` in `/api/stats` players. A /stats login does not show the login bubble in games.

## 0.4.44 (2026-12-18)

- /stats: every player name links to the player page (Results, High scores, Recently played, Now playing, Co-op, Setlists and their runs, the score detail window). Guests and deleted profiles stay plain text. A click on the name in the score detail window closes it and opens the player page.

## 0.4.43 (2026-12-17)

- Player level and achievements (plan 0.5 step 6). Every finished song gives experience (stars × difficulty × accuracy); levels need more experience each time, like in Diablo (level 99 at most). 20 general achievements: songs finished (1, 10, 100, 500, 1000), hours played (1, 10, 50), 100% accuracy, full combo, every Ultra phrase, flawless solo (10+ notes), beaten ghost, whole setlist, Sudden death, 125% tempo or faster, levels 5 / 10 / 25 / 50. Everything is computed from saved scores, so existing profiles get their level and achievements backwards (older scores without play length count as 3.5 min; full combo for old scores = 100% accuracy).
- In the game: a gold bubble when you unlock an achievement or reach a new level (also with live notices off), level next to logged-in nicks at the bottom of the main menu. Works without the server too (local scores).
- /stats: Level and Achievements columns in Players, a click on a nick opens the player page: level with an experience bar, games, time played, every achievement with the date it was unlocked, recently played and records.
- Server: column `scores.feats`, `progress` in `/api/me` and in the answer after saving a score or a setlist run, `GET /api/stats/player?nick=`.

## 0.4.42 (2026-12-17)

- Song select in MULTIPLAYER: the SETLIST button next to PLAY is back (it was hidden together with PRACTICE, which stays solo only); quick add (Insert / RB / orange + green) works there too.

## 0.4.41 (2026-12-17)

- Setlists in multiplayer: PLAY SETLIST in MULTIPLAYER opens the lobby with the setlist name; each player plays every song with their own instrument and difficulty (the closest part the song has). Results show the next song (break or the button), a failed song can be skipped, and the summary shows the winner or band score per song and each player's totals. Every player with a profile saves their own run and song scores under their own setlist key and table; without the server runs are saved in the browser.

## 0.4.40 (2026-12-17)

- Setlist BREAK: new default NONE (first on the list): no countdown, the results wait until the player presses the button to play the next song. 5–30 s still count down and start the next song by themselves.

## 0.4.39 (2026-12-17)

- Song select: Insert (pad RB, guitar orange + green) adds the selected song with the chosen part straight to the current setlist (a new one when empty), without opening the setlist menu; a short message in the middle of the screen confirms it.
- Results during a setlist: the setlist line sits right under the result windows (rank badge a bit smaller, windows a bit lower), so it fits on 16:9, 16:10 and 4:3 and no longer covers the hint.
- The pause menu looks like the main menu again (plain items with arrows, no panels).

## 0.4.38 (2026-12-17)

- Setlist saving by name: SAVE with a name already typed saves right away (it asks for a name only when there is none); a name the player has not used yet creates a new setlist, a name they already saved turns the button into OVERWRITE (with DELETE). SAVE AS NEW is gone.
- Fixed: after the first save every later save overwrote the same setlist, even under a new name.
- Each player has their own names: two players can both have a setlist with the same name; the server overwrites only within one profile.
- Saving, overwriting, deleting and loading show a short message in the middle of the screen.

## 0.4.37 (2026-12-17)

- The setlist menu has a fixed height: the song list area keeps its full size even when empty, so the layout does not jump when songs are added.

## 0.4.36 (2026-12-17)

- Setlist SAVE / LOAD / CLEAR buttons look like the value boxes (Jersey 10, light blue on a dark box).

## 0.4.35 (2026-12-17)

- Setlist menu 600 px wide: RANDOM FROM FAVOURITES / RANDOM / BREAK in one row, NAME and VISIBILITY in another, ten songs visible at once. ← → changes the value, ↑ ↓ (strum) goes one by one.

## 0.4.34 (2026-12-17)

- Setlist menu squeezed: lower rows, 13 px song rows, SAVE / LOAD / CLEAR (and OVERWRITE / AS NEW / DELETE) side by side with PLAY SETLIST centred below; ↑ ↓ (strum) still goes one by one, ← → moves along the row. The menu no longer runs off the screen with many songs.

## 0.4.33 (2026-12-17)

- Setlist songs: ← → changes the level, Enter picks any part (instrument and level), PgUp/PgDn (orange fret + strum, Shift + ↑ ↓) moves the song, Del removes it.
- Setlists get a custom NAME, PUBLIC / PRIVATE visibility, SAVE (overwrite) and SAVE AS NEW; saved setlists live on the server (per profile, up to 100) or in the browser without a server.
- LOAD opens a setlist browser with MINE / ALL tabs (all public setlists on the server), search by name, author or song, author, song count, plays and record; Del deletes your own.
- Runs of private setlists stay out of the public played list.
- Song rows in the setlist menu without background and border, the selected one marked with a bar.
- /stats: Co-op and Recently played moved from Players to the bottom of the overview.

## 0.4.32 (2026-12-17)

- Setlists, part B: SAVE keeps the setlist in the player's profile (without a profile in the browser), LOAD lists your saved setlists and every setlist anyone has played on the server (name, author, songs, times played, record), so you can play someone else's setlist; DELETE SAVED removes one.
- Every setlist has its own table, separate per strum mode and modifiers: the same songs in the same order = the same table, whatever the name. The summary shows the table with your run highlighted. Runs with autoplay are not saved.
- Collected for /stats: every run (songs, per-song results, total, stars, accuracy, break, time, device, mode) and which scores were played inside a setlist; the event log has a setlist entry.
- /stats: a new Setlists tab (played setlists, search, tables per mode, every run with all songs) and a Setlists tile in the overview.
- Song select: Enter on the part or the difficulty no longer starts the game, it moves to PLAY.

## 0.4.31 (2026-12-17)

- Setlist screen: the songs sit in their own vertically scrolling box (the selected one always in view), rows are much shorter and the buttons smaller, so a long setlist no longer spills off the screen.

## 0.4.30 (2026-12-17)

- Setlists (0.5 plan step 5, part A, solo): a SETLIST button next to PRACTICE in the song panel opens the setlist screen: add the selected song (with its part), add random songs (3/5/8/10, from favourites or from the whole library), reorder or remove songs (Enter on a song), break between songs (5/10/20/30 s or none) and PLAY SETLIST.
- The set plays song after song: the results screen shows the next song with a countdown (Enter = now), a failed song can be skipped (SKIP SONG), and the end of the set opens a summary with every song, rank, stars, accuracy and the total score (PLAY AGAIN / SONG SELECT).
- Saved setlists with their own total score table and multiplayer setlists come next (part B).

## 0.4.29 (2026-12-17)

- **Fix: failing right after the start.** After a finished song the old song kept running; while the next song was loading, the game restarted the old one, counted its notes as misses and the crowd booed you off before the new song began. The old song now stops at once.
- **Calibrator on the guitar**: the strum bar now counts (the calibrator opened from the settings used the keyboard profile, which has no pad buttons). The hint shows the strum when the profile has no pad strum.
- **Guitar icon** next to a guitar control profile in "Who's playing?" and the lobby (it showed a pad).
- **Rival list as a table**: wide, fixed size and scrollable, with who, score, rank, stars, accuracy, combo, device and strum mode, and date. Every score with a recorded run is a ghost now, not only each player's best; MY BEST and BEST stay on top, then the rest from the best score down. Hold ↑ ↓ to scroll; PgUp / PgDn (orange fret + strum) jumps to the next player's best.
- **HUD**: multiplier, combo and ghost keep fixed places (the ghost no longer jumps when the combo appears).
- **Tabs with the guitar**: on the results screen and in High scores the yellow fret + strum switches tabs (strum down = right); the d-pad still works.

## 0.4.28 (2026-12-17)

- **"Who's playing?"**: Enter on a row no longer starts the song. It opens the list of values (like the lobby and the settings), and only PLAY starts. ← → still change the value directly.
- **Rival list**: the RIVAL row lists every ghost with its score. Ghosts that played in the other strum mode can be picked too (marked on the list); modifiers still have to match. "My best" and "Best" prefer your strum mode.
- **Ghost bar**: under the difference to the ghost, a bar from the middle leans right in green when you are ahead and left in red when you are behind.
- **Pause menu** is narrower, about as wide as the volume slider under it.

## 0.4.27 (2026-12-17)

- **Ghost duel** (plan 0.5 step 4): every score now stores how the score grew during the song. A new RIVAL row in "Who's playing?" picks the ghost: none, my best, the record or any other player, always from the same table (strum mode and modifiers). During the song the difference to the ghost sits under your score (green ahead, red behind), and the results screen says who won. Without a server the ghost is your own best in this browser. Scores from before this version have no ghost yet. Solo only, not in practice.

## 0.4.26 (2026-12-17)

- **/stats: new score details window** that uses the width of the screen: a header with the title, rank badge, score and stars; the play details as chips (when, player, part, device, mode, modifiers, table and place); big tiles (accuracy, best combo, notes hit, misses, overstrum); timing and frets / note types side by side with a bigger timing chart and coloured fret cards; sections in two columns. Fonts and colours like the game.
- **Calibration info in the details**: whether the player keeps hitting early or late, by how much to change the audio calibration and where to do it in the game (or that the calibration is fine).
- **Settings**: on the calibration rows the value sits in the middle and the CALIBRATOR button at the right edge, so they no longer shift with the value. SHARED CALIBRATION moved up, right under EQUIPMENT SET above the calibrations (still on by default).

## 0.4.25 (2026-12-17)

- **SHARED CALIBRATION** (new setting, kept with the computer, on by default): in multiplayer every player uses the audio and video calibration of the main profile (★) from its current equipment set, because the speakers and the screen are the same for everyone; without logged-in players the browser's calibration. Off = every player uses their own, as before. Solo play is unchanged. The multiplayer lobby shows whose calibration applies.

## 0.4.24 (2026-12-17)

- **ANALYSIS tab on the results screen** (plan 0.5, step 3): timing (too early / on time / too late, median and mean in ms, a chart of hits from −150 to +150 ms), misses per fret (plus overstrums) and note types (single, chords, open, strum, HOPO, taps, sustains held to the end) with their hit rates. ← → switch between SCORE, SECTIONS and ANALYSIS.
- **Calibration suggestion**: when you keep hitting early or late (at least 20 hits, median 6 ms or more), the tab proposes a new audio calibration for your current equipment set; Enter (or a click) sets it.
- **The analysis is saved on the server** with every score (solo and multiplayer). /stats: the score details window shows it in full (timing chart, misses per fret with the number of notes, note types). In the game, the details window in HIGH SCORES shows it too.
- **Practice: SPEED UP** (new row in the practice menu: NO / +5% / +10%). After a clean run of the fragment (no miss, no overstrum) the speed goes up by that step, up to 100%; a clean run at full speed is announced.

## 0.4.23 (2026-12-17)

- **/stats: score details**: clicking a row in Scores or High scores opens a window with everything saved with the score (like the details window in the game's high scores): score, rank, stars, accuracy, best combo, notes hit and misses, date and time, player, part, device, mode, modifiers, table (with the place in High scores) and every section with its hit rate and misses. Esc, a click outside or Close shuts it; the section button in the row still unfolds sections in place.

## 0.4.22 (2026-12-17)

- **Separate score tables** (plan 0.5, step 2, part B): no-strum mode and strum mode have their own tables (no-strum gives an advantage), and every modifier set has its own. Existing scores keep their recorded mode (saved with every score since 0.2.23) and count as without modifiers.
- Results screen: the players' table and your own scores only from the table of this game, with its name under the header; NEW RECORD compares within that table.
- Song select: a TABLE row (from your last control mode and modifiers); best score, server record and the rank on the list come from that table.
- High scores: a table box next to the tabs (Tab / Ⓧ or a click switches: your table, other tables with scores, ALL TABLES); with all tables a modifier tag sits next to the score. Score details show the table.
- /stats and /admin: a modifier tag next to the score; in High scores each part is split into tables with their own places; records count per part and table.

## 0.4.21 (2026-12-17)

- **Modifiers** (plan 0.5, step 2, part A): a MODIFIERS row in the WHO IS PLAYING? box opens a list: PRECISION (hit windows ×0.6: ±27 / ±54 / ±84 ms), SUDDEN DEATH (the first miss or overstrum ends the song, also with failing turned off), ALL STRUMS (HOPOs and taps must be strummed; strum mode only) and SONG SPEED 110 / 125 / 150% (time-stretched without changing pitch). Remembered in the player's profile.
- **Multiplayer lobby**: every player card has a MODIFIERS row (a tick list), and SPEED sits next to GAME and FAIL for the whole game.
- **Mirror**: a new player setting MIRROR (FLIPPED HIGHWAY) puts the green fret on the right. It is not a modifier, scores go to the normal tables.
- Each score now records its modifier set (server column `scores.mods`). Separate score tables per set and for the no-strum mode come in the next version.
- HOW TO PLAY: new section about modifiers and mirror.

## 0.4.20 (2026-12-17)

- **Editing a control profile**: USB GUITAR WIZARD and PAD RUMBLE ON MISS moved to the top, right under the name; RESTORE DEFAULTS stays at the bottom.

## 0.4.19 (2026-12-17)

- **The remaining screens get the new look**, like SETTINGS and "Who's playing?":
  - CONTROLS: the list of control profiles, the people list and editing a profile sit in one frame with a golden title; every row is a panel and the keys and pad buttons are in boxes (an empty slot is dimmed). The "press a key" window and the USB guitar wizard are dark windows with a cyan border in the middle of the screen.
  - In-game admin panel: the profiles list and the event log in the same frame with panel rows; the login, new profile and password forms have fields like value boxes and golden OK / grey BACK buttons; deleting a profile has a red button.
  - PRACTICE: FROM, TO and SPEED as rows with a value box, PRACTICE in gold without arrows.
  - PAUSE and FAILED: options as panels; the volume slider moved a bit lower so it stays under the pause frame (also with six options in practice).

## 0.4.18 (2026-12-17)

- **PROFILES and LOG OUT without the logo**: the frame sits in the middle of the screen and can use its whole height, so six logged-in players and both options fit before the list has to scroll.

## 0.4.17 (2026-12-17)

- **New look of the PROFILES and LOG OUT screens** (and the login start screen), in the style of "Who's playing?": golden title with lines, each logged-in player a row panel with the nick on the left and a box on the right (★ MAIN in gold, MAKE MAIN dimmed; LOG OUT in red), the other options as panels with golden text (LOG OUT EVERYONE in red). With more than four entries the logo gets smaller, so everything fits.

## 0.4.16 (2026-12-17)

- **New look of the ABOUT THE PROJECT screen**, in the style of SETTINGS and HOW TO PLAY: one frame over the whole height with a golden title, every part (what Ultra Hero is, principles, licences and credits) a panel with a golden heading, list points with a small cyan arrow, the game version in a pixel-font box at the end. Enter no longer closes the screen.

## 0.4.15 (2026-12-17)

- **New look of the HOW TO PLAY screen**, in the style of SETTINGS and HIGH SCORES: one frame over the whole height with a golden title, the introduction in its own panel, every mechanic a panel with the picture in a dark box on the left and the description on the right. ↑ ↓ select a section (the list follows it), PgUp / PgDn jump by four. Enter no longer closes the screen.

## 0.4.14 (2026-12-17)

- **SETTINGS order**: PLAYER first, then all of the player's own settings (marked with a dot), and below them the settings that stay with the computer (volumes, keys, language, full screen, background and so on).
- **Miss sound is a player setting now** (like muting the part on a miss).
- **Manual calibration in 1 ms steps** instead of 5 ms. Holding ← → on a gamepad or a guitar now repeats and speeds up, like holding a key on the keyboard.
- **Setting descriptions show the buttons of the device in use** (gamepad, guitar or keyboard) instead of always "Enter", "← →" and "Del".

## 0.4.13 (2026-12-17)

- **Equipment sets for calibration**: a new EQUIPMENT SET row in SETTINGS (under CONTROLS). A set keeps both calibrations, audio and video, for one place you play (e.g. "Living room – speakers", "Desk – headphones"), so switching equipment no longer means calibrating again. Enter opens the list: pick the active set, + NEW SET (named by you, starts from the current values), rename the active one, Del deletes a set. ← → switch sets directly. Sets belong to the player's profile on the server; every device remembers its own active set. Without a logged-in player the sets belong to the browser. The calibrator shows which set it is saving to.
- **Video calibration belongs to the player now** (until now it stayed with the browser while audio calibration was the player's). In multiplayer every highway uses its player's video calibration.
- The current calibrations become the first set automatically.

## 0.4.12 (2026-12-17)

- **SETTINGS: Enter on a setting with several values opens the list of all of them** (player, note speed, highway width, language, background), the same list as the sort menu and the lobby. ← → still change the value directly.
- **Calibrations are clearer**: instead of AUTO the value box has a golden ▶ CALIBRATOR button, the hint says "Enter calibrator" and the descriptions start with what the calibrator does. Audio calibration is now above video calibration, because the video one builds on it.
- **CONTROLS moved up**, right under PLAYER (second row).

## 0.4.11 (2026-12-17)

- **New look of the SETTINGS screen**, in the style of WHO IS PLAYING?, the lobby and HIGH SCORES: one frame over the whole height with a golden title, every setting a row panel with its value in a pixel-font box on the right (volumes as a bar, on/off with ✔ / ✖, AUTO and PROFILES as small golden buttons, lists show just the current value, no arrows), the description in a panel beside the list. Clicking the left half of a value lowers it, the right half raises it. With profiles, a small dot marks the player's own settings.

## 0.4.10 (2026-12-17)

- **Score details on HIGH SCORES**: Enter (or a second click on the selected row) opens a window with everything saved about the score instead of going back to the menu: when it was set, player, part, device and mode, score, rank, stars, accuracy, longest combo, misses out of all notes, and the sections like in /stats (bar, percent, hits, misses, the weakest one marked). Sections are kept on the server only, so without a server the window says so. Enter, Backspace or the right mouse button close it.

## 0.4.9 (2026-12-17)

- **New look of the HIGH SCORES screen** (after the approved mockup, in the style of WHO IS PLAYING? and the lobby): one frame over the whole height (taller screens show more rows), a golden title with glowing lines instead of the picture, the tabs in one box, search with a magnifier, every song a panel and every score a row panel with the place (1 gold, 2 silver, 3 bronze), part, player (yours with ★), icons, the score in a pixel-font box, a glowing rank and stars. ↑ ↓ select a row, ← → tabs.
- **New RECENTLY PLAYED tab** (first on the left), like Scores in /stats: every game from the newest, with the date, song, part, player and score. With a server it covers all players and loads more while scrolling; the search asks the server. Without a server it lists the scores of this browser.

## 0.4.8 (2026-12-17)

- **Tab in the multiplayer lobby depends on where the selection is**: on the GAME / FAIL row it switches between the two (Shift+Tab too), at the players it goes to the next player as before. The same for the pad and guitar button; the hint at the bottom says what it does right now.
- **Enter on a row opens a list of its values** (players, controls, mode, part, level, game, fail) that looks like the sort menu in song select: ↑ ↓ select, Enter or a click chooses, Backspace closes. Enter alone no longer starts the game: only on the PLAY button (or PgDn and then Enter).

## 0.4.7 (2026-12-17)

- **The multiplayer lobby shrinks itself when it does not fit**: with logged-in profiles every card has one more row (PLAYER) and the frame went over the PLAY button and the hints. Now the frame is scaled down to the space above the hints (also live when the window changes size); when there is room it keeps the full size.
- **PLAY in the lobby has no ▶ ◀ arrows**: the selection is shown by the brighter button with a glow.

## 0.4.6 (2026-12-17)

- **PLAY in the multiplayer lobby is a button with its own background** (golden, brighter with a glow when selected, grey while there are too few players), instead of bare text on the frame.
- **Clicking the key hints at the bottom of the screen no longer goes back.** The hints were a hidden back button (lobby, settings, controls, high scores, how to play, about) or a continue button (multiplayer results); now they are plain text. The right mouse button and the mouse back button still go back. The buttons on the results screen stay.

## 0.4.5 (2026-12-17)

- **The MULTIPLAYER lobby in the style of WHO IS PLAYING?**: everything in one frame like the menus, a golden title with glowing lines, every row a small panel with its value in a box (Jersey 10 pixel font) with an icon (keyboard or pad, strum or no strum, a star for the main profile, a tick or a cross), no arrows (clicking the left or right half of a box changes the value), golden PLAY with ▶ ◀ when selected.

## 0.4.4 (2026-12-17)

- **Fix: chords with one sustained note.** In a chord where only some notes have a tail (e.g. red without a tail + blue with a long tail), letting go of the red fret also dropped the blue tail. Now only the frets of notes whose tail is still running have to be held; in chords with tails of different lengths, the fret of a tail that has ended can be released.

## 0.4.3 (2026-12-17)

- **New look of the WHO IS PLAYING? box** (after the author's mockup, the frame stays): every row is a small panel, the name on the left, the value in a box of fixed width on the right, centred, in the Jersey 10 pixel font with an icon (keyboard or pad, strum or no strum, a tick or a cross); no arrows (← → change the value). The title and PLAY are golden with a glow, the title has glowing lines at its sides.
- **The crowd meter has rounded ends and is shorter.**

## 0.4.2 (2026-12-17)

- **The crowd meter lies along the right edge of the highway**, in the highway's own perspective, so it follows the highway at any width, scale and multiplayer layout. It goes from orange to green as the crowd warms up and pulses red when it gets bored.
- **SONG FAILED screen with an icon** (a broken guitar by the author) above the box.
- **Multiplayer:** the bottom of the screen under the highways is filled with the highway colour, so the crowd no longer shows through below them.
- **WHO IS PLAYING? in two columns:** names on the left in a plain font, values on the right in the pixel font and another colour.
- **Fix:** starting a multiplayer game with the song you had just practised used the practice clip and tempo; now the song loads again from the start at normal speed.

## 0.4.1 (2026-12-17)

- **Crowd meter and failing.** A vertical meter next to the highway rises when you hit notes and drops on misses; when it turns red the crowd stands still, and at zero the song is failed: the SONG FAILED screen says when it happened and offers TRY AGAIN, PRACTICE THIS PART (the section where you failed) and QUIT. Failing is on by default but forgiving: from the start it takes about 20 misses in a row, and hitting two notes out of three keeps the meter steady. Failed songs are not saved.
- **The FAIL switch is always at hand**: a FAIL row in the WHO IS PLAYING? box, remembered in the player's profile; in multiplayer a FAIL setting for the whole game in the lobby, next to versus / co-op.
- **Co-op:** a player whose meter runs out drops out (dark lane, OUT) and comes back when another player activates Ultra; the band fails only when everyone is out. **Versus:** a player who drops out stays out, the rest play on, and the results list them last without a place.
- Practice never fails. New How to play section about the crowd meter.

## 0.4.0 (2026-12-16)

The club release. Everything since 0.3.41 (0.3.42–0.3.60) in one place:

- **Live club stage, the new default background.** An illustrated club (Gemini art, upscaled) with a band animated in Wan 2.2: guitarist, singer, bassist and drummer, each a closed 40-frame loop that follows the song's tempo (one loop = 8 beats). In front of the stage a crowd of 20 different people seen from behind, each with their own 32-frame animation; the better you play, the more of them cheer and jump. Light beams in the note colours, everything turns blue in Ultra, wide screens show the whole hall with balconies.
- **DYNAMIC CLUB** (default for everyone): the empty hall with just the guitarist in the menus, the whole band and crowd while playing. Options → Background also has EMPTY CLUB, CLUB, the old pixel STAGE and DARK.
- **Music videos** (`video.webm` / `.mp4` in the song folder or .sng, `video_start_time` from song.ini) play muted on the club's LED screen, in sync with the song; the MUSIC VIDEOS setting turns them off.
- **Chart Forge 1.0.0**, a separate Windows app that writes the generated Hard / Medium / Easy difficulties into `notes.mid`, `notes.chart` and `.sng` files, so they also work in Clone Hero and YARG.
- Highway width: the default is the former 80%, shown as 100%.
- HUD: the combo counter sits under the multiplier.
- README, About screen and all game screenshots updated.

## 0.3.60 (2026-12-16)

- HUD: the combo counter now sits right under the multiplier in the top-left corner.

## 0.3.59 (2026-12-16)

- CLUB stage: the singer (with the mic stand) and the drummer (with the whole kit) no longer bob up and down on the beat; their movement comes only from the animation.

## 0.3.58 (2026-12-16)

- The LIVE CLUB background is now called DYNAMIC CLUB.
- Crowd: the same person no longer stands next to themselves. Each spot gets the person whose nearest copy (in this row and the neighbouring ones) is furthest away; a person repeats in a row only every 8–20 places.

## 0.3.57 (2026-12-16)

- New default background LIVE CLUB (for everyone, once): an empty hall with the guitarist in the menus, the whole band and crowd while playing. EMPTY CLUB and CLUB stay selectable.
- Smoother crowd: 32 frames per person instead of 16, from the same videos.

## 0.3.56 (2026-12-16)

- CLUB stage: a new crowd made of 20 single people seen from behind (everyone faces the stage), each animated with Wan 2.2 and placed in rows with depth, random mirroring and their own loop offset. The more the crowd is excited, the more people cheer with their hands up; the rest stand and sway.
- `tools/wan_band.py crowd-*`: cutting people out of the Gemini pictures, ComfyUI queue and per-person sheets. The old crowd strips are gone.

## 0.3.55 (2026-12-16)

- CLUB stage: the bassist stands a bit further from the drummer and in front of the cymbals.

## 0.3.54 (2026-12-16)

- CLUB stage: the whole band is now animated with Wan 2.2 (first and last frame = the Gemini character, so every loop closes smoothly): guitarist, singer, bassist and drummer, 40 frames each. The skeleton singer is gone.
- New `tools/wan_band.py`: start frames on green, ComfyUI queue and sprite sheets from the generated frames.

## 0.3.53 (2026-12-16)

- EMPTY CLUB: the musician left on stage is now the guitarist with the black guitar (0.3.52 kept the bassist by mistake).

## 0.3.52 (2026-12-16)

- New default background EMPTY CLUB: the CLUB stage with its lights and LED screen, but without the crowd and with only the bassist, standing where the singer was. Saved settings switch to it once; CLUB, STAGE and DARK stay available in the settings.

## 0.3.51 (2026-12-16)

- CLUB background: the singer is now animated with a skeleton instead of frame swaps: body bounce and lean, head nods and a free arm that gestures to the crowd, all in time with the song. The microphone cable is gone.
- CLUB background: the stage floor is back to the original art (the stretched planks at the front edge from 0.3.47 are removed).

## 0.3.50 (2026-12-16)

- CLUB background: fixed the thin dark line above the crowd and the musicians. Frames in the sprite sheets now have a transparent gap between them, and the crowd frames are cut at their real edges.

## 0.3.49 (2026-12-16)

- New separate app **Ultra Hero Chart Forge** (Windows, its own release, version 1.0.0): pick a song library folder, it finds which instruments are missing Hard / Medium / Easy and writes those difficulties into the charts (`notes.mid`, `notes.chart`, `.sng`) with the same rules the game uses. Output to a new folder (default, only changed songs) or replacing the originals with optional `.bak` copies; every written file is read back and checked.

## 0.3.48 (2026-12-16)

- Music videos now play on the CLUB stage's LED screen instead of covering the whole background, and only with the CLUB background. The setting is renamed MUSIC VIDEOS (turn it off to never play them).

## 0.3.47 (2026-12-16)

- CLUB is now the default background (also switched on once for existing settings); the static stage option is gone (CLUB, STAGE, DARK remain).
- Music videos: a song's video (`video.webm` / `.mp4` in its folder or .sng, start from `video_start_time` in song.ini) plays muted behind the highway, synced to the music, paused with the game; on ultrawide screens the stage stays visible at the sides. New setting MUSIC VIDEO BACKGROUND (on by default).
- Highway width: the default is now the former 80% for everyone (applied once to existing settings and players), shown as 100%; the scale reads 80%, 90%, 100%, 110%, 120%.
- CLUB background: the stage floor reaches further down, so the dark stage edge no longer shows between the crowd's heads.

## 0.3.46 (2026-12-16)

- CLUB (TEST) background: the singer's microphone cable and the bassist's guitar cable are removed, since the empty stage has nothing to plug them into.

## 0.3.45 (2026-12-16)

- CLUB (TEST) background: new empty stage artwork without microphones, monitors and cables on the floor, so the band no longer stands on equipment.

## 0.3.44 (2026-12-16)

- CLUB (TEST) background: new artwork with real transparency and many more animation frames (guitarist 32, singer, bassist and drummer 24 each, crowd 5). Animation follows the song's tempo: the musicians' whole loop lasts 8 beats, the crowd changes pose once per beat (slower than before). In Ultra the lamp beams turn blue and the whole stage takes on a light blue tint.

## 0.3.43 (2026-12-16)

- CLUB (TEST) background: smoother and faster animation (musicians 4 frames per beat instead of 2, crowd changes every half beat, frames cross-fade into each other, musicians nod and sway to the beat, the crowd jumps smoothly); cleaner cut-outs without pink edges; no people on the balconies (they faced the wrong way).

## 0.3.42 (2026-12-16)

- New background option CLUB (TEST) in Settings → Background: an illustrated club stage from the author's artwork (drawn smoothly at screen resolution under the highway). Musicians and crowd move to the song's beat, the crowd jumps harder with a good combo, lamp beams in note colours (blue in Ultra) and an LED screen pulse with the music. Wide screens see balconies with people; the old stage stays available.

## 0.3.41 (2026-12-16)

- About screen: describes what came after 0.3.0 (practice and karaoke, song library with favourites and sorting, keys part, video calibration, Xbox One guitars in the desktop app).

## 0.3.40 (2026-12-16)

- Song list: an Ultra best score (rank S with 5 stars) shows a blue S like the Ultra stars, and the selected song with such a score gets a blue frame. Rank A is yellow like the stars.

## 0.3.39 (2026-12-16)

- Fixed: a song could start with the metronome's notes instead of its own. The song preview or menu music freed the song's data while the game was still loading it, so the audio was there but the notes were not. Songs being loaded are no longer freed, and if the notes go missing anyway the game reads them again before starting.
- /stats Scores: the table fits without horizontal scrolling (date and time in two lines, part with the "played on" icons, rank with stars, smaller text).

## 0.3.38 (2026-12-16)

- "Press any key" with a pad or guitar now only wakes the main menu. Before, the button also picked PLAY SOLO from the hidden menu, so the game jumped straight to song select.

## 0.3.37 (2026-12-16)

- HIGHWAY WIDTH is now a player setting (each profile keeps its own), like note speed.
- The miss sound is much louder (it was about −31 dB and got lost under the music). It plays on every song; only muting the part on a miss needs a separate guitar track.

## 0.3.36 (2026-12-16)

- New note art (normal, HOPO, TAP) drawn at the game camera's angle; notes are no longer flattened with distance, so they keep their 3D look along the whole highway.
- Settings: HIGHWAY WIDTH (60–100%) makes the solo highway smaller, closer to other games; the strike line stays in place.

## 0.3.35 (2026-12-16)

- Hints show pixel-art icons instead of button names: guitar frets and strum bar, d-pad, A/B/X/Y, LB and View on a pad.
- Song select: in the part panel the yellow fret (pad Y, keyboard Del) cycles the difficulty, so the guitar does not need the d-pad. Songs without a score show only the heart, at the right edge.
- Calibration: on a guitar the frets now work as SAVE / REPEAT / CANCEL after the result (before, the fret was taken as a note). In video calibration the text box sits at the top so it does not cover the highway.
- /stats Scores tab: max combo, number of misses and the sections strip (click to see where the misses were), like in High scores.

## 0.3.34 (2026-12-16)

- New artwork from the author for the frets (idle ring, pressed, hit flash) and for HOPO notes (a lighter set instead of whitening the normal notes), in the game and in HOW TO PLAY.

## 0.3.33 (2026-12-16)

- New note artwork from the author: smooth, high-resolution notes (normal, star, TAP with a black centre and star TAP) in the game and in HOW TO PLAY.

## 0.3.32 (2026-12-16)

- Notes: TAP notes now have a black centre (also the star versions), so they stand out from HOPOs; HOW TO PLAY shows the new icons.
- Whammy: on a star note the tail turns Ultra blue, and the whammy bar now always bends the sound of the part (pitch bend with a light vibrato, no drift from the music).
- Misses: a short muted-string sound (setting MISS SOUND), a red flash of the strike line and track edges, and a pad rumble (can be turned off per control profile: PAD RUMBLE ON MISS).
- In-game bar with the time left to the end of the song (in practice: to the end of the section).
- Video calibration: VIDEO CALIBRATION setting with AUTO (tap to the metronome notes on the highway) moves the notes against the music without changing the judgement.
- Song select: remembers the last song and the sort/filter (e.g. favourites) per player instead of picking a random song. Songs are grouped (letter, period, play count, difficulty) with PgUp/PgDn (pad: LB / guitar: orange fret + up/down) to jump to the next group. Holding up/down keeps scrolling and speeds up (also with the guitar strum).
- Song list: the stars show your best result on the song; 5 stars with at least 98% accuracy glow in the Ultra colour. Song difficulty is now a bar next to the details.
- Hints show guitar fret colours when you play with a guitar. The confusing "Del/Y delete stored" hint appears only for songs stored in the browser.
- Lyrics: formatting tags in charts (`<b>`, `<i>`, `<color=…>`, e.g. "Elevator Operator") are no longer shown as text; coloured words keep their colour.
- /stats: new Scores tab (every finished game, newest first, search and pages, no deleting); the Games played tile opens it.
- Desktop app: QUIT GAME in the main menu, F5 reloads, and the window is no longer throttled in the background; sound resumes when you come back to the game.

## 0.3.31 (2026-12-13)

- Desktop app: Xbox One guitars (Rock Band 4, e.g. PDP Jaguar through the Xbox Wireless Adapter). Windows gives them only to the focused app through GameInput, so browsers never see them; the app reads them with a small native module (`native/gameinput`) and the game sees a standard "Rock Band 4 Guitar" pad: frets (upper and solo frets), strum, d-pad, Menu/View, whammy and tilt. Set it up with the guitar wizard in a control profile.
- Desktop app: new GAME SERVER setting. The app can play from this computer (as before) or connect to a game server, e.g. a home server with shared songs, profiles and scores. When the saved server does not answer, the app starts locally and says so.

## 0.3.30 (2026-12-12)

- Faster library start: songs inside ZIP files are now stored in the shared library index too, so ZIPs are no longer downloaded and unpacked on every start (two ZIPs took ~25 s). The server library scan no longer waits for the built-in songs (~13 MB of audio) to download. Measured with the full library: a new browser has the list ready in ~1.8 s.

## 0.3.29 (2026-12-11)

- The control profile list in options no longer shows a play mode column (the mode is chosen in the "Who is playing?" box).

## 0.3.28 (2026-12-11)

- The play mode (frets only / with strum) can no longer be changed in Options → Controls, also not from the pause menu during a song. It is chosen only in the "Who is playing?" box before a song (and per player in the multiplayer lobby). Resetting a profile and the guitar wizard no longer change the mode either.

## 0.3.27 (2026-12-11)

- F3 overlay: history of the last 8 game inputs (song time, offset from the frame clock, action, button, held frets, judge result) and the gamepad strum buttons the game actually uses. The history stops in pause, so after a missed strum press Start and take a screenshot.

## 0.3.26 (2026-12-11)

- Input diagnostics in the F3 overlay: current control profile and mode, the last game input (action, device, button, how long ago), held frets, gamepad timestamp lag and what the judge did with the last hit. To track down strum not registering on gamepads.

## 0.3.25 (2026-12-11)

- Countdown to the next notes during long breaks in the pixel font (Jersey 10), like the other HUD counters.

## 0.3.24 (2026-12-11)

- Shared library index in the server database: after a scan the game saves the song descriptions (`/api/library/index`, logged-in profile, files from the song folder only), and every other device takes them from there instead of reading each chart. A new device or browser has the library ready in about a second; only new or changed files are read.
- Keys part: `[*Keyboard]` in .chart and `PART KEYS` in .mid are played like guitar (5 lanes); a separate `keys` track mutes on a miss; shown in the song panel, live "Playing now", /admin and the CSV (levels and track).
- Scan version in the song descriptions (`SCAN_VERSION`): older scan caches are read again once, so keys appear in songs already in the library.

## 0.3.23 (2026-12-11)

- README (EN and PL): the main menu footer under the logo, with the version in the repository; `npm version` updates it by itself (`tools/readme-version.mjs`).

## 0.3.22 (2026-12-11)

- /admin library: feature filters with negation (separate guitar/bass track, karaoke, bass, rhythm, drums, keys, all 4 guitar levels, cover): click once for "has", twice for "has not". Pages of 50 songs.
- /admin library: CSV export of the filtered list (semicolon, UTF-8 with BOM for Excel): parts, levels in the chart, intensity, separate tracks, karaoke, audio tracks, size, file.
- The server reads which difficulty levels each part has in the chart (.chart sections, .mid note ranges); shown as E M H X next to each part.
- "Playing now": the game reports the end of a song (results, quitting, closing the tab); /stats shows a "Playing now" tile (second, instead of co-op scores) and a live list on the Players tab.
- /stats overview: Ranks, Difficulties and Game modes in the second row; "Games per day" fills its card.
- Song list: a faint heart outline next to songs outside the favourites, so it is clear the heart can be clicked.

## 0.3.21 (2026-12-11)

- Song select panel: the middle part (best score, server record, length, album, charter) scrolls with a small scrollbar when it does not fit, so the title and the notes at the bottom stay in place.

## 0.3.20 (2026-12-11)

- Song select: the song title in the panel is no longer cut off at the bottom.

## 0.3.19 (2026-12-11)

- Results screen windows use the main menu frame style (thin violet border with a glow); the title banner stays.

## 0.3.18 (2026-12-11)

- Menu frames are back to the previous look (the pixel frame from 0.3.17 is withdrawn).

## 0.3.17 (2026-12-11)

- Solo counter in the pixel font (hidden while paused).
- Main menu: the now-playing title has a fixed width and slowly scrolls back and forth when too long; the note icon stays in front.
- Menu frames (main menu, pause and other menus) use the pixel frame from the results screen.

## 0.3.16 (2026-12-11)

- Results screen: the current score is highlighted in the top players table again (the server stores its own time, so matching by exact time failed); a note explains when a score is not saved (metronome is a test song, a score of 0).
- Pixel font for the hit counters in game and for empty high-score lists.

## 0.3.15 (2026-12-11)

- Song title in the song select panel and main menu items are back to their previous font (New Rocker).

## 0.3.14 (2026-12-11)

- In-game hints and the song title at the start are shown beside the highway (on the right); in multiplayer between the highways.
- Results screen: window frames clean on all sides, nothing sticks out of the title banner.
- Song select: smaller sort icon (letter height), pixel font for the part, difficulty, best score, server record, length and song title; difficulty stars centred with the label.
- Main menu items in the pixel font (to be checked by the author).

## 0.3.13 (2026-12-11)

- The in-game hint (shown when nobody plays) sits lower, on the highway, in a pixel-art frame.

## 0.3.12 (2026-12-11)

- Results screen polish: no "RANK: X" label above the badge, clean window frames and title banner (bits of the mock-up removed), pixel font on the tabs and nicknames.
- The solo counter sits a little lower, away from the section name.

## 0.3.11 (2026-12-11)

- New results screen based on the author's mock-up: the song title on a banner, the rank on a winged badge, and two windows side by side (score with tiles and judgement bars on the left, top players or your scores on the right with trophies for the top 3). Window frames, the banner and the trophies are cut from the mock-up.
- The section name in game has its own pixel frame, like the karaoke bar.
- Pause is always on top: karaoke and the section name hide while paused.

## 0.3.10 (2026-12-11)

- Song select: a pixel microphone next to the artist and a note at the bottom of the panel when the song has karaoke lyrics.
- /admin → Library: cover art on the left of each song, plus album, year, genre and length, the parts in the chart (playable ones highlighted, with difficulty stars and a speaker when the part has its own audio track), a Karaoke tag and the list of audio tracks.

## 0.3.9 (2026-12-11)

- Karaoke: when a chart has lyrics (.chart lyric/phrase events or the PART VOCALS track in .mid), solo play shows the current line at the top of the screen, words turn gold as they are sung, the next line is smaller below. No scoring. KARAOKE in settings, on by default.

## 0.3.8 (2026-12-11)

- Song details: a pixel speaker icon next to a part that has its own audio track (e.g. guitar.ogg); only those parts are muted when you miss. Its explanation and the generated-difficulty note are now in the pixel font at the very bottom of the panel, under the song length.

## 0.3.7 (2026-12-11)

- Section hits are saved with every score in the server database (sections column; older scores have none). The game does not show them in its tables; /stats → Best scores has a Sections column with a strip of cells (brighter = more hits, tooltip with numbers) and a click opens the list: name, bar, percent, hits and misses, weakest marked.
- Long song titles on the song list and in the details panel slowly scroll back and forth when they do not fit.

## 0.3.6 (2026-12-11)

- Song list rows: heart on the left, then rank, difficulty stars on the right (fixed places as before).

## 0.3.5 (2026-12-11)

- Results split by section: the results screen has SCORE and SECTIONS tabs (← →). SECTIONS lists every section of the chart (or ~20 s parts) with the hit percentage, a bar and the number of misses; the weakest section is marked and selected. Enter (or a click) starts practice of the selected section at the last practice speed.
- The sort button shows its icon and label centred.

## 0.3.4 (2026-12-11)

- Song select: the search field keeps its size when the selected song changes (the song counter has a fixed width).
- The sort button uses the author's pixel sort icon.

## 0.3.3 (2026-12-11)

- Practice mode: a PRACTICE button next to PLAY in song select. Pick the fragment from section to section (songs without sections are split into ~20 s parts) and the speed 100 / 90 / 75 / 60 / 50%; slower speeds keep the original pitch (own time-stretching in a worker, no new libraries). The fragment loops with a 3 s run-up; practice results are not saved and do not count as games.
- In the pause menu during practice: CHANGE PRACTICE (fragment and speed without going back to the list).

## 0.3.2 (2026-12-11)

- Song select: Tab (pad X) opens a sort menu in the middle of the screen (arrows and Enter, like other menus); a new order starts from the top of the list. The sort button has a fixed width and a pixel font.
- Favourites use the author's pixel heart and are toggled with F4 (pad View); the key can be changed in Options (FAVOURITE SONG (KEY)). Songs that are not favourites show no icon.
- Difficulty stars, rank and heart have fixed places in each row.
- Home and End jump to the start and the end of the list.

## 0.3.1 (2026-12-11)

- Song select: the list draws only the visible rows, so it stays smooth with thousands of songs.
- Favourites: Tab (pad X) on a song, or a click on the star, marks it; favourites belong to the default profile on the device (without anyone logged in, to the browser).
- Sorting: Shift+Tab (pad View) or the button next to the search cycles artist, title, recently played, most played, recently added, difficulty and favourites only; the choice is remembered. The selected song stays selected when the order changes.

## 0.3.0 (2026-12-10)

Release that sums up 0.2.1–0.2.25:

- **USB guitar wizard** in the control profile editor: it asks for each fret, strum, whammy, Ultra (tilt or button) and Start, and recognises buttons, axes and the direction switch.
- **Player settings on the server:** control profiles, note speed, colour-blind mode, auto Ultra, mute on miss and per-device calibration belong to the player's profile; guests borrow a player's control profile.
- **SQLite database** for profiles, scores, settings and the event log (imported automatically from the old JSON file). **Every score is kept** and shows what it was played on (keyboard, pad, guitar) and whether with strum, as small pixel icons.
- **`/stats` page** (public: charts, players, every score) and **`/admin` panel** in the browser (event log with filters, profiles, scores, song library with uploads and a bin, database backup).
- **Live notices** in the game when someone logs in, creates a profile or starts a song; **event log** in the in-game administrator panel, including library problems.
- Default control profiles: Keyboard 2 on the right side, "Xbox pad" and "Xbox pad - A in the middle"; mute on miss (on by default); interface uses the extra height of 16:10 and 4:3 screens; menu music title in the corner; macOS full-screen shortcut; many interface fixes.
- Tested in Edge 158 and Firefox 162 (menus, solo and multiplayer, high scores with icons, /stats) and in the portable app.

## 0.2.25 (2026-12-10)

- Main menu: the shortcut hints stay in the top right corner when the game is muted; the "sound off (F8)" badge is drawn below them.

## 0.2.24 (2026-12-10)

- Main menu: the song playing as menu music is shown in the top left corner (title · artist, with a pixel-art note icon), in the same small style as the shortcuts on the right. It disappears when the music stops.

## 0.2.23 (2026-12-10)

- Every score now records what it was played on (keyboard, gamepad or guitar) and the mode (with or without strum). The device is the one the player actually used during the song; a gamepad counts as a guitar when the browser reports a guitar or the control profile came from the guitar wizard.
- Small pixel-art icons show this next to every score: in-game high scores (all scores of a part are listed now), co-op teams, results screen, /stats (high scores and co-op, which now lists every team score) and /admin.
- Older scores are treated as keyboard without strum.

## 0.2.22 (2026-12-10)

- Every score is kept forever: no more limit of 5 per player and part (and 10 co-op teams per song). High scores in the game and on /stats list every attempt, sorted, even if one player plays a song for the hundredth time.
- "Play again" from the pause menu and from the results now counts as a game start (live bubbles, event log, /stats games), like starting from song select.
- /stats: new "Scores" tile (all finished games) next to records; ranks and difficulties count all finished games; the players table has Started and Finished columns.

## 0.2.21 (2026-12-10)

- Song select: the library scan progress ("Reading songs… n / total") is now a pixel-art box in the middle of the screen instead of text in the button row, so the buttons no longer move or change shape during a scan.
- Mute on miss is now on by default, also for players and browsers that saved settings before.

## 0.2.20 (2026-12-10)

- /stats is split into tabs like the admin panel: Overview (tiles and charts, fits on one screen), Players (players, co-op, recently played) and High scores. The live status moved to the tab row; tabs have their own addresses (#players, #scores).

## 0.2.19 (2026-12-10)

- /admin: new Library tab with every song in the server folder (title, artist, charter, file, games, size), search, filters and sorting. Songs can be hidden from the game without touching files, uploaded (.sng, .zip or a whole song folder, in chunks, never overwriting) and deleted to a bin in the song folder, with restore and empty bin. Uploading and deleting need write access to the song folder; hiding always works. All actions go to the event log.
- /stats and /admin: everything is 1.5× larger, cards in a row line up evenly, bigger logo on the admin login.

## 0.2.18 (2026-12-10)

- New **statistics page `/stats`** (public): games per day, most played songs, record ranks, difficulties and game modes, a sortable player table, high scores per part with search, co-op teams and recently played songs. It refreshes live. No sensitive data: no sessions, settings or failed logins.
- New **administrator page `/admin`** in the browser (same password as the in-game panel): overview with charts and server state, event log with filters (type, player, text, dates), profiles (details, new password, log out everywhere, reset settings, delete, new profile), all stored scores with deleting single ones, library problems, and a database backup download.
- New log entries for administrator actions: score deleted, settings reset, logged out everywhere, backup downloaded (also shown in the in-game log).
- Fixed: the desktop app package was missing the server's event log file since 0.2.4.

## 0.2.17 (2026-12-10)

- New option MUTE ON MISS (per player, off by default): a miss or overstrum mutes your instrument's track (guitar, bass or rhythm) until the next hit, like in guitar games. Works with songs that have separate instrument tracks.
- Live notices during a multiplayer game: when the bubbles would cover a player's lane, they are small and sit at the top centre, under the players' scores. Otherwise (solo, or when nothing is covered) they look as before.

## 0.2.16 (2026-12-10)

- Fixed: "How to play" showed no buttons on a pad after keyboard profiles lost their pad buttons in 0.2.15. It now shows the keys of a profile that fits the device you are using.

## 0.2.15 (2026-12-10)

- New default control profiles: Keyboard 1 and Keyboard 2 have keys only (no pad buttons). Keyboard 2 moves to the right side: frets `.` `/` `Num 1` `Num 2` `Num 3`, strum `Num Enter` (down) / `Num 9` (up), Ultra `Num 0`, whammy right Shift. Pad 1 is now "Xbox pad" (unchanged buttons), Pad 2 is "Xbox pad - A in the middle" (frets LT LB A RB RT). Saved profiles that still had the old defaults switch to the new ones; profiles changed by hand stay as they are.
- "Who is playing?" suggests a pad profile when you are playing on a pad (and a keyboard profile on the keyboard) if the last one does not fit.
- Controls → whose profiles: the info line sits at the bottom of the window, in the pixel font.

## 0.2.14 (2026-12-10)

- Player settings live in the player profile on the server (database): control profiles, note speed, colour-blind mode, auto Ultra and calibration (calibration separately for each device, because it depends on speakers and screen). Each player gets them on any device after logging in; a new player starts from the defaults. Volume, fullscreen, language, background, menu music and live notices stay with the computer.
- "Who is playing?" and the multiplayer lobby show the chosen player's own control profiles; a guest picks a profile of one of the logged-in players. Pressing a key from a player's profile in the lobby joins that player. In multiplayer every highway uses its player's note speed, colour-blind mode, calibration and auto Ultra.
- Options: a PLAYER row at the top chooses whose settings you change (logged-in players or guests on this browser); Controls first asks whose profiles to open. Without logged-in players everything works as before (settings in the browser).

## 0.2.13 (2026-12-10)

- USB guitar wizard: Options → Controls → a profile → USB GUITAR WIZARD asks in turn for the five frets, strum down and up, whammy, Ultra (tilt or the Star Power button) and Start, and recognises by itself what the guitar sends: a button, an axis (with its direction and rest position) or a direction switch reported as one axis (common for PS3/Wii and DirectInput guitars). Whammy that rests at one end gets its full travel. Enter skips a step, Esc cancels; at the end the green fret saves and the red one cancels. A guitar with strum switches the profile to strum mode. Tested on a simulated guitar in the browser, not on a real one.
- Fixed: a fret held while the wizard opened no longer stays "stuck" in the game.

## 0.2.12 (2026-12-10)

- Library problems go to the administrator's event log: when the game scans the server's song folder and finds a file it cannot play (for example no 5-fret guitar or bass part, or a broken file), it reports it and the log shows "Library problem: file: reason" in orange. Each problem is logged once, not on every scan. If nobody is logged in during the scan, the report waits for the first login. The server accepts reports only from a logged-in profile and only for files that exist in the song folder.

## 0.2.11 (2026-12-10)

- Fixed: the song select stayed empty when the library had a song without a 5-fret guitar or bass part (for example drums only, or only a 6-fret GHL guitar). Such songs are now skipped and listed under the errors button with the reason; a previous scan of them is read again.

## 0.2.10 (2026-12-10)

- Settings: the option list scrolls when it does not fit (16:9), with the same dark scrollbar as other lists; the selected option always stays visible.
- High scores open on ALL PLAYERS by default (before, the tab fell back to MINE because the server scores arrived a moment later).
- Song select: the focused search field is a slightly lighter purple instead of yellow; PLAY has no triangle icon; the buttons at the bottom (scan the server library, add files, add folder) use the pixel font.
- Multiplayer lobby: the song title uses the main menu font (New Rocker), the artist stays in the pixel font.

## 0.2.9 (2026-12-10)

- Administrator panel: a menu with PROFILES (n), NEW PROFILE, EVENT LOG and LOG OUT. The profile list looks like the event log (nick, created, last seen, parts with a score). Enter on a profile opens its options: CHANGE PASSWORD, DELETE PROFILE, BACK (Del on the list deletes too).
- Deleting a profile keeps its scores: they stay on the high score lists under the old nick. The profile can no longer log in, its sessions end and the nick is free for a new profile.

## 0.2.8 (2026-12-10)

- Fixed the Docker image: it did not include `server/activity.mjs` (the event log, since 0.2.4), so the server did not start in Docker.

## 0.2.7 (2026-12-10)

- The server keeps profiles, sessions, scores, co-op scores and the event log in an SQLite database in one file (`ultrahero.db` in the data folder), using Node's built-in `node:sqlite`, with no separate database server. Every change is saved at once and safely; a crash cannot leave a half-written file.
- On the first start the server imports the old `ultrahero-data.json` and the event log files into the database and keeps the old files next to it with `.imported` added. Nothing to do by hand.

## 0.2.6 (2026-12-10)

- The administrator panel (profile list and event log) has the same dark scrollbar as the song and score lists instead of a white one.

## 0.2.5 (2026-12-10)

- The event log has no limit any more: each event is appended as one line to a monthly file (`logs/YYYY-MM.jsonl` next to the data file), nothing is removed. The administrator panel shows it in pages of 50 (← → or PgUp / PgDn: newer / older), with the page number and the number of all entries. The 0.2.4 log file is moved over automatically.

## 0.2.4 (2026-12-10)

- **Event log** in the administrator panel (EVENT LOG): logins and failed logins, new profiles, logouts, started songs (with players, song and mode) and administrator actions, each with date and time, newest first. The server keeps the last 1000 entries in `ultrahero-log.json` next to the data file; passwords are never logged. Enter refreshes the list.

## 0.2.3 (2026-12-10)

- On screens taller than 16:9 the centre content (logo and menu, pause, "Who is playing?", profiles, lobby, results, in-game messages near the highway) sits in the middle of the screen instead of at the top edge. Hints, footer and corners stay at the edges; list screens still use the full height.
- The Mac full screen shortcut ⌃⌘F in the main menu is drawn with pixel glyphs in the same style as the other hints.

## 0.2.2 (2026-12-10)

- On screens taller than 16:9 (16:10, 4:3) menus and the in-game HUD now use the full height instead of a 16:9 strip. Ultrawide screens keep the interface in the middle 16:9 as before.
- The full screen hint in the main menu shows the right shortcut for the computer: ⌃⌘F on a Mac, F11 elsewhere (also in the Options description).
- Main menu hints are now in the order: mute, volume, full screen.

## 0.2.1 (2026-12-10)

- **Live notifications** on a server: a small pixel-art bubble on the left when someone else logs in, creates a profile or starts a song (solo, versus or co-op, with the players' nicks). It fades after a few seconds. Can be turned off in Options (LIVE NOTIFICATIONS).

## 0.2.0 (2026-12-10)

Release with everything from 0.1.1 and 0.1.2: **local multiplayer for 2–4 players** (versus and co-op with band Ultra and a team leaderboard), **control profiles**, pad sticks, volume keys. Also: the About screen and README describe multiplayer, new screenshots.

## 0.1.2 (2026-12-10)

- Multiplayer: each player sees their own keys under their score (control profile, frets, strum in strum mode, Ultra) for the first seconds of the song and in the pause menu.

## 0.1.1 (2026-12-10)

### Local multiplayer (2–4 players)
- **Multiplayer** in the main menu: pick a song, then players join in the lobby by pressing a fret or strum on their own device (pad or keyboard profile). Keyboard 1 and Keyboard 2 (numpad) count as two devices.
- Each player picks a profile, control profile, mode, part and level. At least 2 players are needed.
- **Versus**: everyone plays for themselves, ranking and winner at the end. **Co-op**: the band score counts.
- **Band Ultra** in co-op: with two players in Ultra at once each gets ×3 instead of ×2, with three or four ×4.
- Highways side by side; four players on 16:9 in a 2×2 grid, in a row on ultrawide screens. Names, scores and stars stay readable at the top of each player's area. The layout adapts live to the window.
- Lobby shortcuts: `Tab` (pad X) next player, `Shift+Tab` previous, `PgUp` game mode, `PgDn` PLAY. The game remembers the lobby.
- **Co-op high scores**: a new CO-OP tab (next to MINE and ALL PLAYERS) with the team score and line-up; a guest who played with a profile is included.

### Controls
- **Control profiles**: Keyboard 1, Keyboard 2 (numpad), Pad 1, Pad 2 and your own (4–8). Each has keyboard keys, pad buttons and its own mode (gamepad mode or strum). Several keys per action.
- "Who is playing?" box before every game, also solo: player, control profile, mode.
- New default keyboard: frets `A S D F G`, strum `Space`, Ultra `X`, whammy `Q`.
- Pad sticks: strum on either stick up/down, whammy on either stick left/right; sticks move around the menus like the D-pad. New control profiles start empty.
- **Volume keys** anywhere: `Num +` / `=` up, `Num −` / `-` down (changeable in Settings), with a brief volume indicator.
- Small `F8` / `F11` / volume hints with icons in the top-right corner of the main menu.

### Other
- Version number in the main menu footer.

## 0.1.0 (2026-12-09)

The first playable release.

- Clone Hero songs: folders with `notes.chart` / `notes.mid` + `song.ini`, `.zip` and `.sng`, multi-track audio.
- Full mechanics: chords, HOPOs and taps, open notes, sustains with whammy, combo and multiplier, Ultra, solos with a bonus, section names.
- Gamepad mode or strum mode; missing difficulties generated from Expert.
- Audio-clock timing with latency calibration.
- Profiles with passwords, several players logged in on one device, shared high scores with search, administrator panel.
- Wide-screen support up to 32:9, Polish and English, How to play screen, remappable keyboard / gamepad / USB guitar.
- Desktop app for Windows (portable .exe) and a home server in Docker.

---

## Polski

Po każdej skończonej zmianie podbijamy ostatnią cyfrę wersji (0.1.1, 0.1.2…). Numer wersji widać w stopce menu głównego.

## Launcher 1.3.0

Nowa wersja samego launchera, jeszcze niewydana. Gra bez zmian.

- **Kilka serwerów gry.** Każdy adres ma własny przycisk na ekranie startowym, własną nazwę i własne ustawienie, skąd brać grę: z tego komputera albo z serwera. Dotychczasowy serwer sam trafia na listę.
- Można dodać też serwer, który teraz jest wyłączony, a przy adresach domowych nie trzeba wpisywać `http://`.
- **Porządek w ustawieniach.** Cztery zakładki: SERWERY, GRAFIKA, UTWORY i LAUNCHER. Szczegóły sceny i nut są zwinięte pod jednym przyciskiem.

## 0.6.27

- **Odliczanie 3, 2, 1 po pauzie** widać teraz także po wznowieniu z gitary lub pada. Wcześniej utwór tylko się cofał.
- **Ekran INFORMACJE** opisuje granie przez serwer, szkołę gitary, powtórki, filtry utworów i nowe Chart Forge.

## 0.6.26

- **KLATKI KONCERTU mają nowy wybór CO DRUGA KLATKA:** publiczność, zespół i światła rysują się w co drugiej klatce na każdym monitorze, także 60 i 120 Hz. Nuty mają zawsze wszystkie klatki.
- **Automatycznie na szybkich monitorach:** wraca rysowanie całego koncertu w co drugiej klatce, bo karta ma wtedy mniej pracy niż przy pasach z 0.6.25.

## 0.6.25

- **Wyłączona gitara = pauza:** w aplikacji gra sprawdza też listę urządzeń w Windows, więc wyłączenie bezprzewodowej gitary Xbox One zatrzymuje utwór.
- **Powrót z pauzy:** utwór cofa się o 3 sekundy i odlicza 3, 2, 1. Ten kawałek jest już policzony, więc nic nie ocenia się drugi raz.
- **KLATKI KONCERTU w ustawieniach:** wybierasz, jak często rysuje się publiczność, zespół i światła (najwyżej 120, 60, 40, 30 albo 20), a nuty mają zawsze wszystkie klatki. Koncert rysuje się pasami w kilku klatkach, więc żadna nie dźwiga całego obrazu.
- **Iskry ze sklepu od nowa:** każde mają teraz ciało ze światła, jak domyślne płomienie, i mniejsze kształty, które nie zasłaniają nut.
- **Style interfejsu:** cztery ze sklepu są narysowane od nowa, a doszło osiem: Tablica LED, Dżinsowa katana, Komiks, Wzmacniacz lampowy, Hologram, Kuta stal, Neon i Złota płyta.
- **Jaśniejsze nazwy w menu GRAJ:** WIELU GRACZY LOKALNIE i WIELU GRACZY ONLINE.

## 0.6.24

- **Płynniej na szybkich monitorach:** od ok. 165 klatek na sekundę scena odświeża się co drugą klatkę, a nuty w każdej. W 5120×1440 przy 240 Hz ok. 170 spóźnionych klatek w 42-sekundowym utworze próbnym spadło do 7–10. Nowe ustawienie SCENA CO DRUGĄ KLATKĘ to wyłącza.
- **Lżejsze lampy:** karta graficzna nie liczy już lamp tam, gdzie nie świecą. Obraz jest ten sam, a scena rysuje się o 16–20% krócej.
- **Wyraźniejsza scena przy niskiej ostrości:** twarze i struny są czytelniejsze, gdy scena ma mniej pikseli niż ekran.
- **Utwory zostają na dysku:** w aplikacji, z grą braną z tego komputera, zagrane utwory z serwera nie pobierają się drugi raz (do 2 GB, najstarsze ustępują).
- **Wyniki:** wstęga PEŁNE COMBO z promieniami, a zarobione UC liczą się od zera.
- **Lobby i „Kto gra?”** pokazują awatary i style nicków graczy.

## 0.6.23

- **Granie przez serwer:** pokój dla 2–4 osób, każda przy swoim komputerze. Prowadzący wybiera utwór, każdy swoją partię i poziom, utwór rusza u wszystkich razem, a wyniki widać na bieżąco obok toru.
- **Style interfejsu** w sklepie: Minimalny, Magnetofon, Plakat koncertowy i Salon gier z lat 80. Wszystko zostaje na swoim miejscu, także przy kilku graczach.

## 0.6.22

- **Rozstaje w kampanii:** po etapie wybierasz drogę: festiwal ma trudniejsze utwory i płaci ×1,25, a spokojny klub trzyma się planu.
- **Twój zespół:** nazwa, znak i kolor, widoczne na ekranie sceny w kampanii i na stronie gracza.
- **Bus zespołu** co kilka ukończonych tras jest lepszy, od starego vana po piętrowy autokar.
- **Trasy z zasadą** od drugiej kampanii: bez wymiany utworów (wypłata ×1,1) albo na niebiesko, gdzie utwór zaliczają tylko niebieskie gwiazdki (wypłata ×1,5).
- **Utwory na trasę** można przefiltrować po gatunku, dekadzie, ulubionych albo zapisanej setliście.

## 0.6.21

- **Cele utworu:** trzy małe zadania przed każdym utworem w grze solo i w kampanii, dobrane do nut i wcześniejszych wyników. Wykonane dają UC i doświadczenie.
- **Szkoła gitary** (menu GRAJ): jedenaście krótkich lekcji, od pierwszych nut po HOPO, tapy i frazy Ultra, każda w trzech tempach.
- **Twoje słabe miejsca:** sekcje, w których trafiasz najmniej nut, a ćwiczenie jest o krok dalej.

## 0.6.20

- **Wspólne frazy w kooperacji:** gdy partie mają frazę Ultra w tym samym miejscu i zagrają ją wszyscy, każdy dostaje dodatkową ćwierć paska Ultra.
- **Głośność mojej partii, wokalu, perkusji i reszty zespołu** w utworach z osobnymi plikami instrumentów. Ustawienia mają nową zakładkę DŹWIĘK.
- **Podgląd wciśnięć:** progi, strum, whammy i różnica od ostatniej nuty obok toru, także w powtórkach.
- **Mniej błysków:** światła sceny nie pulsują, a tor nie robi się czerwony po pudle.
- **Zapisane setlisty działają jak playlisty:** nowa grupa w filtrach utworów.

## 0.6.19

- **Koncert na życzenie** (menu GRAJ): przed każdym utworem gra proponuje pięć piosenek, każdą z innego powodu, np. wykonawca, dekada albo coś jeszcze niegranego. W grze wieloosobowej wszyscy głosują progami.
- **Nowe modyfikatory:** wszystko HOPO, wszystko tap i nuty open grane zielonym. Każdy zestaw ma osobne wyniki.
- **Tempo utworu od 50% do 150%** co 5%. Zwolniony utwór nie daje UC.

## 0.6.18

- **Powtórki.** Każdą grę można obejrzeć jeszcze raz na tym samym torze i scenie: OBEJRZYJ na wynikach (F4 / View) albo w szczegółach wyniku. ← → przewija o pięć sekund, a pauza pokazuje dokładną chwilę.
- **Grę da się odtworzyć co do punktu.** Silnik działa teraz na stałej siatce 4 ms niezależnie od monitora i zapisuje z nią każde naciśnięcie. Powtórki mają gry od tej wersji, starsze nie.

## 0.6.17

- **Odłączona gitara albo pad zatrzymuje utwór.** Pauza mówi, czyje to urządzenie i kiedy znów działa; przy kilku graczach zatrzymuje się gra wszystkich.
- **Równa głośność utworów.** Ciche i głośne nagrania grają podobnie głośno w utworach, podglądach i muzyce w menu. Gra mierzy utwór raz, przed startem; można to wyłączyć w ustawieniach.
- **ĆWICZ TO MIEJSCE** w pauzie zapętla ostatnie 10 sekund. W ćwiczeniach pauza zmienia też tempo i pozwala wrócić do całego utworu.
- Ćwiczenia mają własny początek i koniec, przesuwane co sekundę, oraz tempo od 30% do 100% co 5%.

## 0.6.16

- **Filtry utworów.** Bibliotekę można zawęzić po gatunku, latach, trudności, długości, partii, autorze nut, tekście, ulubionych i własnych postępach (niegrane, poniżej 5 gwiazdek, bez niebieskich gwiazdek, bez pełnego combo). Można łączyć wiele wartości, a przy każdej widać liczbę utworów. Otwiera je przycisk FILTRY albo Tab / X.
- **Lepsze szukanie.** Nie zwraca uwagi na polskie znaki i interpunkcję (`acdc` znajduje AC/DC), wybacza literówki, gdy nic nie pasuje dokładnie, i rozumie pola: `gatunek: metal; rok: 198; autor: neversoft`.
- **Losowy utwór** i trzy nowe sortowania: rok, długość i moje gwiazdki. Losowe utwory setlisty też trzymają się filtrów.
- Usunięty wbudowany utwór Megasong, który nie miał nut.

## 0.6.15

- Ekran INFORMACJE opisuje kampanię, sklep i launcher.
- Nowe zrzuty w plikach README.

## 0.6.14

- Nikomu obraz nie jest domyślnie zaginany: KRZYWIZNA MONITORA zaczyna od PŁASKI, a na 16:9 nigdy nic nie zmienia.
- Na wygiętym monitorze scena jest zaginana tylko o tyle, ile wynika z jego krzywizny. Wcześniej mocniej, przez co w ruchu wszystko na brzegach ekranu jakby pływało.

## 0.6.13

- Publiczność dalej od kamery ma okrągłe łokcie i gładkie ręce: lekkie kształty modeli zachowują w rękach więcej trójkątów, a nowy, najlżejszy jest używany tylko w głębi sali. Uniesione ręce są prostsze, bo liczy się też uniesiony bark.
- Zniknęły dwa najsłabsze modele publiczności.
- KRZYWIZNA MONITORA zamiast procentów: wybierasz 1000R, 1500R, 1800R itd. albo płaski, a gra dopasowuje do niego scenę. Działa też w wolnej kamerze.

## 0.6.12

- Publiczność rusza się jak ludzie na koncercie: uniesione ręce idą z barku i są prawie proste, z każdej strony, a nie zgięte z opadniętymi dłońmi. Ręce nie robią się już płaskie, gdy ktoś zmienia ruch: karta graficzna obraca teraz staw po stawie, zamiast mieszać dwa gotowe ciała.
- W pierwszych rzędach stoją tylko najlepsze modele, prostsze przeszły w głąb sali.
- ZAOKRĄGLENIE OBRAZU w ustawieniach grafiki: jak mocno scena jest zagięta na ekranie szerszym niż 16:9, od zera do 125%.
- SZYBKA GRA SOLO jest teraz w menu nad KAMPANIĄ.

## 0.6.11

- Publiczność ma nowe dłonie i ręce: stawy w palcach i kciukach, nadgarstki i łokcie zmierzone na każdym modelu oraz nowe ruchy. Pięść jest pięścią, uniesione ręce są prawie proste, klaskanie spotyka się nad głową, a część osób wyciąga rękę do sceny. Koniec sztywnych, rozcapierzonych dłoni przy głowie.
- Ekrany szersze niż 16:9 nie rozciągają już sceny na brzegach. Koncert rysuje się szerzej i jest zaginany po drodze na ekran, a w ujęciach na jednego muzyka kamera się obraca, więc widać też resztę zespołu. Na 16:9 nic się nie zmienia.
- Aplikacja daje procesom gry pierwszeństwo przed programami w tle, gdy jej okno jest na wierzchu.

## 0.6.10

- Gra zapisuje każdą spóźnioną klatkę utworu: kiedy wypadła, ile trwała, co ją najpewniej zatrzymało i co się wtedy działo (kamera, Ultra, gwiazdki, whammy). Ustawienia, GRAFIKA, ZAPIS KLATEK kopiuje ostatnie dziesięć utworów. Raport zalogowanego gracza trafia też na serwer gry (200 ostatnich, z nazwą karty graficznej i rozmiarem ekranu, bez nicku w treści).
- Test wydajności gra teraz także 40-sekundowy utwór próbny na Twoich ustawieniach: wszystkie ujęcia kamery, Ultra, niebieskie gwiazdki, solówka, długie nuty, whammy, pudła i karaoke. Pokazuje średnią, najgorsze pół sekundy, zgubione klatki i ich przyczynę.
- Licznik klatek (F3) pokazuje, ile klatek zgubił utwór.
- Mniej zgubionych klatek: zegar i czas do końca na scenie nie wysyłają już co sekundę nowego obrazka na kartę, publiczność w ujęciach zza zespołu ma lżejsze modele od nieco bliższej odległości, pierwszy dymek jest przygotowany przed utworem, a utwór rusza dopiero, gdy klatki idą równo. W bardzo gęstym utworze przy 5120×1440 i limicie 120: 6 zgubionych klatek zamiast 72.

## 0.6.9

- Kampania: zaliczony utwór zostaje na trasie z gwiazdkami i zarobkiem, gdy jego plik zniknie z biblioteki. Wcześniej zastępował go losowy.

## 0.6.8

- Trzymane akordy działają jak w Clone Hero: puszczenie jednego progu kończy tylko tę nutę, a reszta trwa i dalej daje punkty. Zły wyższy próg nadal zrywa wszystko.
- Whammy naprawdę obniża ton, najwyżej o półton, i nie trzeszczy.
- Sterowanie wybrane w „Kto gra?” zostaje na cały utwór, niezależnie od tego, czym wychodzi się z pauzy.
- Dymek w menu mówi, jaka gitara lub pad zostały podłączone, a profile gitar mają nazwę modelu.
- Aplikacja pamięta rozmiar i miejsce okna.
- Najlepsze wyniki otwierają się ze wszystkimi tabelami, a tabelę wybiera się z listy.
- Sklep: serduszka przy rzeczach i „Losowy z ulubionych” dla torów, Ultra i iskier, w grze i na /stats.
- Poświata iskier ze sklepu gaśnie łagodnie, bez twardej linii między progami.
- Węższe okno „Kto gra?” i mniejszy kursor.

## 0.6.7

- **Nowe zasady trafień, bliskie Clone Hero (Klasyczne, domyślne dla wszystkich):** okno ±70 ms takie samo przy każdym tempie, trzymany próg zalicza HOPO i tap, przy trzymanej długiej nucie można grać następne, zbędny strum psuje frazę Ultra i zrywa trzymaną nutę, ale nic nie kosztuje przed pierwszą nutą i w długich przerwach. Nowe progi gwiazdek; solówka nie liczy się już do gwiazdek.
- **Uproszczone = zasady sprzed 0.6, co do punktu.** Zasady wybiera się w ustawieniach, przed utworem, w lobby (jeden zestaw dla wszystkich) i przy nowej kampanii. Kampania trzyma swoje do końca, a rozpoczęte grają po staremu.
- **Osobne tabele wyników:** dawne wyniki zostają w tabelach Uproszczone, Klasyczne zaczynają się puste. Tak samo dzielą się duchy, rywale, rekordy, setlisty i /stats.
- **Zarobek:** w kampanii na zasadach Klasycznych utwory płacą ×1,5, bo o gwiazdki jest tam trudniej; premia za niebieskie gwiazdki w szybkiej grze też jest ×1,5.
- **Gitary działają bez kreatora:** gra zna CRKD, PDP Riffmaster i Jaguar, gitary Rock Band 4 (Xbox One), Xbox 360, PS3, PS4, PS5 i Wii i proponuje gotowy profil z Ultra na przechył (próg do ustawienia). Jeszcze niesprawdzone na prawdziwym sprzęcie; w ustawieniach sterowania jest przycisk, który kopiuje dane gitary do zgłoszenia.
- **Kalibracja uwzględnia tempo utworu:** przy 150% i kalibracji 100 ms ocena myliła się o 50 ms.
- **Zapis naciśnięć** przy każdym wyniku na serwerze, żeby następną zmianę zasad dało się przeliczyć.
- **/admin → Biblioteka:** problemy mają przyciski naprawy (zmiana na .zip albo kosz), po jednym lub wszystkie naraz.

## 0.5.84

- Panel administratora, Biblioteka: „Kto śpiewa” i „Problemy w bibliotece” są teraz nad listą utworów. Kosz zostaje na dole.

## 0.5.83

- Wyniki gry wieloosobowej: napis ODPADŁ nie nachodzi już na celność.
- Utwory z opisem zapisanym w UTF-16 (część paczek fanowskich) mają teraz tytuł i wykonawcę. Po aktualizacji biblioteka raz wczytuje się od nowa.

## 0.5.82

- **Gra od razu zna więcej wokalistów.** Wbudowana lista, kto śpiewa u jakiego wykonawcy, urosła ze 164 do 491 wykonawców, więc na scenę szybciej wychodzi właściwa osoba, bez pytania internetu. Dane: MusicBrainz (CC0).
- Baner „Lata 80.” nie ma już grubej kreski z jednej strony horyzontu.

## 0.5.81

- **Gra wieloosobowa, porządek u góry ekranu.** Pasek czasu utworu nie zasłania już wyników i nicków. Nick, wynik i gwiazdki każdego gracza stoją na własnym ciemnym pasku. Przy trzech graczach obok siebie nick ma osobny wiersz, więc mieszczą się też długie nicki z ozdobą.
- Naprawione: przy kilku graczach w dolnym rogu ekranu mógł przez cały utwór zostawać jasny klin.
- Kampania ze znajomymi: podpowiedź na dole nie wspomina już o trybie gry, którego tam nie da się zmienić.

## 0.5.80

- **Nowa strona gracza w statystykach.** Na górze baner z grafiką w ramce, poziomem i liczbami, pod nim gablota wybranych osiągnięć i najczęściej grani wykonawcy. Osiągnięcia są w grupach, mają medale, paski postępu i liczbę graczy, którzy je zdobyli.
- **Własny wygląd strony.** W „Mój profil” wybierasz jeden z dziewięciu kolorów i do sześciu osiągnięć do gabloty. Sześć prostych banerów i ramek jest za darmo, 29 kolejnych (wiele animowanych) kupisz w sklepie za Ultcoiny. Ramkę i baner widać też w okienku profilu w menu głównym.
- **25 nowych osiągnięć**, np. za różne utwory, niebieskie gwiazdki, długie combo, jeden utwór na wszystkich czterech poziomach, tempo 150%, gościnny występ w cudzej trasie i zakupy. Dawne wyniki się liczą, więc część może pojawić się od razu.
- Naprawione: osiągnięcia za 30 godzin gry i za 5 ukończonych kampanii nie miały nazwy.

## 0.5.79

- Kampania: trzy nowe zdarzenia: telewizja na żywo (wszystko albo grosze), surowy krytyk (decyduje celność) i granie na ulicy (ile wpadnie do kapelusza).
- Kampania: ok. 130 nowych tekstów (co się działo na koncercie, przygody w drodze, nagłówki gazet po występie, drobny druk w umowach), 40 nowych sponsorów i 30 nowych nazw tras. Zdarzenia i większość tekstów nie powtarzają się w jednej trasie.

## 0.5.78

- Sklep: 19 nowych animowanych nicków: tęczowa fala, skaczące, kołyszące się i obracające litery, zakłócenia, wysokie napięcie, płynna lawa, zorza, hologram i inne.
- Sklep: nowa zakładka OZDOBA z 28 rysunkami, które stoją przy nicku w grze i na stronie statystyk: metalowe rogi, skrzydła, smoki, czaszki, korona, kubek kawy i inne. Większość się rusza.

## 0.5.77

- Sklep: każdy wzór toru jest narysowany od nowa, w dwóch kolorach i z wypukłymi krawędziami. Jest też pięć nowych: partytura, czaszki i kości, piekielny ogień, pawie pióra i smocze łuski.
- Sklep: każde iskry to teraz pełna animacja nad progiem, jak domyślny ogień: wirujące monety, prawdziwe błyskawice, wynurzająca się czaszka, serpentyny i inne. Nowe: plusk wody, płatki wiśni, fajerwerki, kula plazmy i feniks.
- Sklep: 18 nowych kolorów Ultra, większość płynna; dwa kolory przejścia biegną wzdłuż toru jednocześnie.

## 0.5.76

- Kampania ze znajomymi: przed utworem kampanii wybierz DODAJ GRACZY, a w lobby dołączy do trzech osób, każda ze swoją partią i poziomem. Trasa i gwiazdki należą do właściciela, a każdy gracz z profilem zarabia Ultcoiny za swój wynik i poziom; goście grają bez zarobku. Lepsza powtórka tego samego utworu płaci różnicę.
- Utwory poza kampanią też trochę płacą: 50 / 100 / 150 / 200 UC za ukończenie na łatwym / średnim / trudnym / ekspercie i drugie tyle za niebieskie gwiazdki (pięć gwiazdek i celność od 98%). Ten sam utwór tego samego dnia płaci połowę. Utwory krótsze niż minuta nie płacą.
- Wyniki pokazują zarobek, w grze wieloosobowej osobno dla każdego gracza.

## 0.5.75

- Zmiana gwiazdek na kolor Ultra (pięć gwiazdek z rangą S) nie powinna już spowalniać gry. Obrazek pobierał się dopiero w tej chwili, w środku utworu, a karta graficzna barwiła go w każdej klatce. Teraz jest gotowy przed startem utworu.

## 0.5.74

- Niska jakość obrazu zostawia nuty 3D. Na starym laptopie nuty 2D nie dodały żadnych klatek. Komputer, który ma już niską jakość, sam dostanie nuty 3D, a ręczny wybór (WŁASNA) zostaje.
- Launcher 1.2.4 ma tę samą zmianę.

## 0.5.73

- Nowy TEST WYDAJNOŚCI w ustawieniach: kilkanaście sekund koncertu w Ultra, w wysokiej i średniej jakości i w dwóch ujęciach. Na końcu pokazuje średnią i najniższą liczbę klatek, najlepszą jakość dla tego komputera i limit klatek, który powinien utrzymać. Włącza go też wybranie z listy jakości AUTOMATYCZNEJ.
- Krótkie sprawdzenie przed pierwszym koncertem zawsze mówi, co wybrało, także gdy to jakość wysoka.
- Mniej zgubionych klatek: pamięć po wczytywaniu sprząta się przed startem utworu (w aplikacji), napisy gry przygotowują się pod kurtyną, utwór czeka na muzykę z menu, która się jeszcze dekoduje, a gra nie pyta już aplikacji o ustawienie w każdej klatce.
- Licznik klatek pokazuje też średnią i najniższą liczbę klatek w utworze.
- Ustawienia mają dwie zakładki: GRA I DŹWIĘK oraz GRAFIKA. Przełączają je Page Up i Page Down albo ← → na zakładkach.

## 0.5.72

- Nowe ustawienie JAKOŚĆ OBRAZU: automatyczna, wysoka, średnia albo niska. Automatyczna przed pierwszym koncertem sprawdza w ok. sekundę, co udźwignie komputer, i wybiera poziom. Gdy gra zwalniała przez dużą część utworu, po nim schodzi o poziom i o tym mówi.
- Części obrazu ustawisz też osobno: PUBLICZNOŚĆ (pełna sala, połowa, pierwsze rzędy, brak), TANCERKI, UJĘCIA ZZA ZESPOŁU, ŚWIATŁO NA ZESPOLE i WYGŁADZANIE KRAWĘDZI. Jakość pokazuje wtedy WŁASNA.
- W średniej jakości klatka trwa o ok. jedną piątą krócej niż w wysokiej, a w ujęciach zza zespołu o ok. jedną trzecią. Niska zamienia koncert w statyczny obraz, a nuty na 2D.
- Launcher 1.2.3 ma te same ustawienia.

## 0.5.71

- Poprawka: przy nutach 2D zamiast nut rysowały się białe kwadraty (od 0.5.68).
- LIMIT KLATEK przyjmuje dowolną wartość: ← → zmienia go co 5, a Enter pokazuje wartości, które monitor wyświetli równo, i pole na własną liczbę.
- Nowe ustawienie MIEJSCE LICZNIKA. Domyślnie licznik klatek stoi teraz na dole, po prawej stronie toru, gdzie niczego nie zasłania.
- Mnożnik obok toru to płaski czarny krąg z lampkami i cyfrą zamiast modelu 3D.
- Kratki paska Ultra są wyśrodkowane.
- Launcher 1.2.2, jeszcze niewydany: ostrość sceny, nuty 2D albo 3D, limit klatek i licznik ustawisz przed startem gry. Gra i launcher mają te ustawienia wspólne.
- Plan dalszego przyspieszania gry z pomiarami: `docs/plan-wydajnosc.md`.

## 0.5.70

- Gra zostaje płynna, gdy dużo się dzieje. Na monitorze 5120×1440 przy 240 Hz spadała w Ultra do ok. 195 klatek na sekundę, teraz trzyma 240.
- Ludzie na sali są rysowani osobno: tylko ci w kadrze i tak szczegółowo, jak wymaga odległość. Z bliska wyglądają tak samo.
- Nowe ustawienie OSTROŚĆ SCENY: automatyczna, pełna, średnia albo niska. Automatyczna trochę ustępuje, gdy karta graficzna nie nadąża za monitorem. Nuty i napisy są zawsze w pełni ostre.
- Nowe ustawienie LIMIT KLATEK. Do wyboru są tylko wartości, które monitor pokaże równo, np. 240, 120, 80, 60 i 48 przy 240 Hz.
- Nowy licznik klatek: `F3` albo ustawienie LICZNIK KLATEK. Dawna nakładka debugowa jest pod `Shift` + `F3`.
- Aplikacja na komputer: na laptopie z dwiema kartami graficznymi gra prosi o tę szybszą.

## 0.5.69

- Pierwsze publiczne wydanie dla Ultra Hero Launchera 1.2.1: launcher pobiera się raz, a on pobiera i aktualizuje grę oraz samego siebie. Sama gra jest taka sama jak 0.5.68.
- Nowe zrzuty ekranu i opis launchera w obu README.

## 0.5.68

- Koniec krótkich przycięć w trakcie utworu. Cała sala, publiczność, wszystkie rodzaje nut i efekty trafień trafiają na kartę graficzną przed startem utworu, a nie przy pierwszym ujęciu, które je pokazuje.
- Tancerki tańczą także wtedy, gdy publiczność jest niezadowolona, tylko wolniej. Odpoczywają w pauzie.
- Aplikacja: kilka folderów z utworami naraz. Gra czyta je razem z podfolderami jako jedną bibliotekę, a odłączony dysk nie kasuje wyboru.
- Launcher 1.2.0, jeszcze niewydany: aktualizuje sam siebie jednym przyciskiem, ma listę folderów z utworami i jeden jasny napis, gdy plik gry jest gotowy do zainstalowania.

## 0.5.67

- Nowe gwiazdki z modelu 3D autora: złote i szare. Pięć gwiazdek z rangą S ma wszędzie kolor Ultra gracza, także w trakcie gry.
- Menu główne ma nagłówek MENU. MÓJ PROFIL otwiera się też myszką. Tabliczki z nickami na dole są niższe i mają stałą najmniejszą szerokość.
- Sklep: informacja, że Ultcoiny zarabia się tylko w kampanii i nie da się ich kupić za prawdziwe pieniądze.
- Ustawienia: opis idzie za wierszem pod myszką.
- Tor: ikona publiczności siedzi dokładnie na końcu paska, napis ULTRA przy pasku Ultra zniknął.
- Aplikacja z ustawionym serwerem: gra domyślnie wczytuje się z tego komputera.
- Launcher 1.1.0, jeszcze niewydany: zwykły folder zamiast jednego pliku, gra pobiera się do folderu launchera, okno i napisy rosną razem z ekranem, można usuwać pobrane wersje, skróty na pulpicie i w menu Start.

## 0.5.66

- SCENA NA TYM KOMPUTERZE w ustawieniach: według profilu, zawsze koncert 3D albo statyczny obraz. Ten sam gracz może mieć koncert na mocnym komputerze, a obraz na słabszym.
- Launcher, pierwsza wersja, jeszcze niewydana: pobiera i aktualizuje grę, uruchamia ją lokalnie albo z serwerem, trzyma ustawienia komputera i poprzednią wersję gry (`docs/plan-launcher.md`).
- Aplikacja może ruszyć bez serwera na jedno uruchomienie (`--local`), a zapisany adres zostaje.

## 0.5.65

- Menu główne: poziom profilu głównego z awatarem i nickiem obok skrótów. Kliknięcie (albo PROFILE → MÓJ PROFIL) otwiera okienko z postępem, osiągnięciami, Ultcoinami i linkiem do pełnego profilu.
- SKLEP jest w menu głównym, między GRAJ a USTAWIENIA. Nicki na dole to mniejsze tabliczki bez awatarów.
- Pasek Ultra to rząd małych ekranów w czarnej obudowie, także w grze wieloosobowej. Mnożnik jest mniejszy, pasek publiczności ma zaokrąglone końce, a jego ikona stoi bliżej toru.
- Nowa tancerka na prawym podeście; obie zachowują prawdziwy wygląd ubrań.

## 0.5.64

- Aplikacja na komputer z ustawionym serwerem gry: nowa opcja SKĄD BRAĆ GRĘ. „Z tego komputera” bierze grę i grafikę z aplikacji, a z serwera tylko utwory, profile i wyniki. „Z serwera” wczytuje wszystko jak dotąd i na razie jest domyślne.
- Aplikacja i serwer porównują dwie liczby zgodności. Gdy nie pasują, aplikacja sama wczytuje grę z serwera i mówi dlaczego.
- Ustawienia i zalogowane profile przechodzą między oboma sposobami.
- Komunikaty gry (serwer nie odpowiada, błąd sieci) widać też w menu; wcześniej były widoczne tylko podczas utworu.

## 0.5.63

- Krótsze menu główne: GRAJ (kampania, szybka gra solo, wielu graczy, najlepsze wyniki), USTAWIENIA, INFORMACJE (jak grać, o projekcie) i PROFILE (sklep, zarządzanie, wylogowanie).
- Menu pauzy: zaznaczenie ma te same błękitne strzałki co reszta gry.
- Wybór utworu na serwerze, gdzie biblioteką zajmuje się tylko administrator: bez informacji o pamięci przeglądarki i pochodzeniu utworu, a lista i szczegóły są dłuższe.
- Mniejszy, czarny licznik mnożnika i ikona publiczności wielkości paska.
- Publiczność stoi w głębszym cieniu, a skóra tancerek już nie błyszczy. Postacie nie spłaszczają się przy przejściu z tańca do tańca.

## 0.5.62

- Nowe wyposażenie sceny: ruchome lampy, które naprawdę obracają się za snopem światła, odsłuchy przed muzykami, metalowa barierka i kinkiety na sali.
- Skaczące paski przy ekranie to teraz tuby LED: każda ma własną czarną obudowę z diodami i wisi na ścianie. Nie wchodzą już na wzmacniacze.
- Zniknęły pomarańczowe słupy nad wzmacniaczami.

## 0.5.61

- Nowy licznik mnożnika przy torze: okrągła tarcza z dwunastoma lampkami, które pokazują, ile brakuje do następnego mnożnika. ×1 jest szary, ×2 złoty, ×3 zielony, ×4 fioletowy, a w trybie Ultra świeci w Twoim kolorze Ultra.
- Pasek publiczności stoi teraz przy lewej krawędzi toru. To szyna z lampkami i ikoną publiczności: świeci w kolorze Ultra, gdy publiczność jest zadowolona, przygasa, gdy się nudzi, i pulsuje na czerwono przed przegraną.
- Publiczność: lepsze modele w pierwszych rzędach, bez pana w czapce i bez dziur. Nowe, naturalniejsze klaskanie, wiwatowanie i uniesione ręce, które nie odkształcają już ciała.
- Tancerki: matowa skóra, bez skóry prześwitującej na włosach.
- Kamera nie przełącza się już na ujęcie prawie takie samo jak zwykłe, co wyglądało jak zacięcie gry.
- Serwer gry: przyciski dodawania własnych utworów i odświeżania biblioteki są teraz ukryte przed graczami. Administrator może włączyć każdy z nich w /admin → Biblioteka. Aplikacja bez serwera działa jak dotąd.
- /admin → Biblioteka: odświeżanie biblioteki, przeliczanie jej od nowa i szukanie brakujących wokalistów.

## 0.5.60

- Nowi ludzie na widowni: 12 różnych modeli z dużo większą liczbą szczegółów twarzy, włosów i ubrań, najwięcej w pierwszych rzędach. Osoby z tą samą twarzą nigdy nie stoją obok siebie.
- Jedna tancerka wygląda znów dokładnie jak oryginalny model, z własnymi włosami. Druga to nowy model. Obie są dużo dokładniejsze.
- Lampy z głębi sali świecą teraz w stronę sceny, więc publiczność stoi w półcieniu, ze światłem za plecami.
- Wokaliści nigdy nie robią naraz tego samego ruchu, także podczas czekania i w pauzie.
- Na słabszym komputerze gra sama zmniejsza szczegóły publiczności.
- Gra ma od razu listę 164 wykonawców z informacją, kto u nich śpiewa, więc właściwa osoba śpiewa bez pytania internetu.

## 0.5.59

- Publiczność to już nie armia klonów: dziesięć różnych osób ze szczegółowymi twarzami zamiast dwóch, każda z własnymi włosami, odcieniem skóry, koszulką, spodniami i budową ciała. Jest ich teraz ok. 160.
- Nie ma już baru i barmana, tam też stoi publiczność. Oba podesty są pod tylną ścianą, po lewej i prawej stronie logo Ultra Hero.
- Tancerki to teraz dwie różne kobiety.
- Wolna kamera: tancerki i publiczność nie znikają, gdy odwrócisz się od sceny.

## 0.5.58

- W klubie jest publiczność: ok. 80 osób w grupkach po całej sali, dwie tancerki na podświetlonych podestach i barman. Ruszają się w tempie i nastroju utworu.
- Nowy zegar cyfrowy z aktualną godziną na ceglanej ścianie sceny.
- Ekran sceny pokazuje czas do końca utworu, skracający się pasek, tytuł i wykonawcę blisko siebie oraz cyfrowe słupki w kolorze Twojego Ultra.
- Nowy bar pod logo Ultra Hero. Stół dźwiękowca i drzwi w tej ścianie zniknęły, boczne drzwi są ciemne, a znak wyjścia dobrze widać.
- Cztery plakaty zespołu na bocznych ścianach. Kratownica nie zasłania już głośników na scenie.
- W pauzie cały zespół przechodzi do czekania.
- Wokaliści: uniesione ręce nie ciągną ciała, nie ma dziur pod pachami, klatka piersiowa jest stabilniejsza, a prawy nadgarstek prosty. Wokalista ma o jeden taniec mniej.
- Wolna kamera: 2 to wokalista, 3 wokalistka, licząc od lewej.

## 0.5.57

- Gra rzadziej bierze solówkę gitary albo syntezatora za śpiew. We wbudowanym utworze instrumentalnym oboje wokaliści tańczą.
- Wokaliści nie przechodzą już na ułamek sekundy do czekania między wersami.
- Nowe zrzuty zespołu i klubu w README.

## 0.5.56

- Cały zespół jest częścią gry: każda wersja (aplikacja, serwer, własny build) pokazuje tych samych pięcioro muzyków z własnymi animacjami.
- Nowy wokalista: śpiew, żywe czekanie, tańce i dwa pożegnania.
- The Underground to cały klub: sala, stół dźwiękowca, bar, drzwi, filary i lampy za miejscem dla publiczności. Nowe ujęcia kamery zza pleców zespołu.
- Nowe głośniki. Ekran na scenie pokazuje godzinę, tytuł i wykonawcę.
- Gra znajduje śpiew także w utworach bez osobnej ścieżki wokalu, nut i tekstu (np. „Immigrant Song”, „Wishmaster”).
- Serwer sprawdza w darmowej bazie MusicBrainz, kto śpiewa (można wyłączyć przez `SINGER_LOOKUP=0` albo na /admin).
- Gdy wokal zaczyna się późno, wokaliści zaczynają powoli tańczyć, a w utworach instrumentalnych tańczą cały czas.
- Tańce idą w tempie utworu, ale nie za wolno i nie za szybko.
- Wokalistka ma nowy taniec i na koniec także się kłania.

## 0.5.55

- Wokaliści: po śpiewie chwilę zostają w pozie, potem czekają i dopiero wtedy zaczynają tańczyć.
- Wokalistka: łagodniejsze przejścia między animacjami, dłuższe, gdy musi się obrócić albo dalej przejść.
- W długim tańcu nie ślizga się już po podłodze: idzie krokami, noga za nogą.
- Nogi zginają się w pachwinie, a pas szortów trzyma miejsce i kształt.

## 0.5.54

- Wokalistka: brzuch i klatka piersiowa trzymają kształt w tańcu.
- Taniec z obrotem nie przesuwa jej już gwałtownie w bok.
- Żywsze czekanie: kołysanie, kroki, rozglądanie się. Usunięte jedno czekanie i jeden taniec.

## 0.5.53

- Wokalistka: podniesione ręce nie ciągną już boku tułowia i włosów, a barki trzymają kształt.
- Usunięte ciemne plamy pod pachami.
- Usunięty jeden taniec (dawny 5/9).

## 0.5.52

- Wokalistka: nagrane tańce nie wykręcają już stóp, nadgarstków i bioder, a twarz nie odkształca się przy ruchach głowy.
- Taniec z filmu autora: prostsze nogi.
- Łagodniejsze światło na wokalistce: bez czarnych plam pod nosem, ustami i brodą.

## 0.5.51

- Wokalistka: siedem nowych tańców z prawdziwych nagrań ruchu, przygotowanych przez autora w Meshy. Główny pochodzi z filmu nagranego przez autora.
- Po koncercie kłania się i macha całym ciałem, a w czekaniu czasem mówi do ludzi, gestykulując.
- Nagrany ruch jest oczyszczony: stopy stoją tam, gdzie je postawi, dłonie i mikrofon nie wchodzą w ciało, a taniec trzyma się bitu utworu blisko swojej naturalnej prędkości.

## 0.5.50

- Wokalistka: zostały dwa tańce (kroki na boki i skakanie z publicznością), trzy pozostałe usunięte. Nowe powstaną z prawdziwych nagrań ruchu.

## 0.5.49

- Wokalistka: usunięte cztery słabsze tańce (dawne 2, 3, 7 i 8), zostało pięć.
- W tańcach trzyma łokcie przy ciele, a ręce ruszają się płynnie, bez zatrzymywania się w każdej pozie.
- Dwa tańce, które dziwnie podskakiwały, mają teraz spokojne przenoszenie ciężaru.

## 0.5.48

- Wokalistka: rumba, taniec z falą rąk i taniec z obrotem ułożone od nowa, z szerszymi krokami i mocniejszą pracą bioder. Dwa nowe tańce: pochylona do pierwszego rzędu z rękami w górze i luźne kołysanie z pięściami przy klatce. Razem dziewięć.
- Ręce trzyma bliżej ciała we wszystkich ruchach.

## 0.5.47

- Wokalistka: trzy nowe, płynniejsze tańce (rumba, taniec z falą rąk, taniec bokiem do widowni) zamiast machania głową, razem siedem.
- Dłoń przy poprawianiu włosów nie wchodzi już za głowę.

## 0.5.46

- Nowe, własne animacje wokalistki: trzy rodzaje czekania (rozciąganie, rozglądanie się, machanie do ludzi), cztery śpiewu, pięć tańców i pożegnanie z publicznością. Śpiew i taniec trzymają się tempa utworu.
- Mikrofon wokalistka ma teraz zawsze w dłoni, także gdy tańczy i czeka.

## 0.5.45

- Basistka i gitarzysta nie stoją już jak zamrożeni, gdy czekają: przenoszą ciężar, robią kroki, przytupują, rozglądają się i cicho przebierają palcami. Każde ma własną, 32-sekundową sekwencję.

## 0.5.44

- Basistka: palce prawej ręki nie rozchodzą się już na boki, a szarpnięcie struny to drobny ruch.
- Gitarzysta: palce lewej ręki układają się w naturalny łuk, także te, które akurat nie grają.

## 0.5.43

- Gitarzysta ma własne animacje zamiast Mixamo: spokojne stanie, wolne i szybkie granie, machanie głową oraz osobny ruch na solówki. Lewa ręka układa akordy na strunach, prawa gra kostką.
- Basistka: kciuk prawej ręki ma naturalny kształt, a palce ruszają się spokojniej.

## 0.5.42

- Basistka ma własne animacje zamiast Mixamo: spokojne stanie, wolne granie, szybkie i ekspresyjne granie oraz kołysanie z machaniem głową. Palce trafiają w struny, a ruch trzyma się tempa utworu.
- Bas wisi na pasku, który idzie przez ramię i plecy.

## 0.5.41

- Perkusista: ciało nie odkształca się już podczas grania. Talia, brzuch i plecy trzymają kształt, barki idą za rękami, a ramiona nie skręcają się jak wyżymane.

## 0.5.40

- The Underground: perkusista ma nowe, własne animacje (czekanie, wolne granie, szybkie granie, machanie głową). Trzyma pałeczki w dłoniach, trafia w bębny i talerze i gra w tempie utworu. W Ultra i solówkach macha głową.
- Szkielet, animacje i program, który je tworzy, są w repozytorium. Pozostali muzycy czekają na taką samą wymianę.

## 0.5.39

- Poziom gracza rośnie dużo szybciej: dziesięć razy więcej doświadczenia za utwór i łagodniejsze progi. Poziom 50 wypada po ok. 30 godzinach grania.
- Ostrzejsze gwiazdki: 4★ od 2,2, a 5★ od 3,5 wyniku bazowego (wcześniej 1,85 i 3,08).

## 0.5.38

- Kampania: JESZCZE RAZ po ukończonym utworze zachowuje jego wynik. Przegrana powtórka zaliczonego utworu niczego nie zabiera i nie liczy się jako przegrana.
- Wypłaty w kampanii według poziomu: łatwy płaci o 50% mniej niż średni, średni bez zmian, trudny i ekspert płacą wyraźnie więcej. Na ekranach historii gra proponowany utwór albo losowy z następnego etapu.
- Utwór, który się nie wczytał, jest pobierany ponownie, po nieudanej próbie gra wraca do kampanii, a podglądy nie zostają w pamięci przy długiej grze.
- Ostatnio grane pojawiają się zawsze i domyślnie pokazują wszystkie tabele.
- Nowe ustawienia gracza: kąt i długość toru. Szerokość toru ogranicza też rozmiar w grze wieloosobowej.
- Gra pamięta ostatni profil sterowania, partię i poziom każdego gracza, także w lobby gry wieloosobowej.
- Kalibracja działa na lekkim tle menu, bez sceny.
- Osiągnięcia: nowe progi (200 i 500 utworów, 30 godzin, 5 kampanii, 40 000 UC w jednej kampanii) i trzy nowe za wydatki w sklepie.

## 0.5.37

- Usunięto prześwity pod pachami wokalistki i wygładzono zgięcia ramion.

## 0.5.36

- Podniesiono osie obu kolan wokalistki i zachowano ruch stóp w 23 animacjach opcjonalnego zespołu.

## 0.5.35

- Skompresowano modele i dodano niezależne buforowanie każdego pliku. Zmieniono basistkę, poprawiono włosy wokalistki przy unoszeniu ramion i dodano kontrolę zgodności modeli.

## 0.5.34

- Nowa lokalna wokalistka korzysta z własnych map materiału bez korekty twarzy starszego modelu.

## 0.5.33

- Rozszerzono obsadę utworów z automatycznym doborem przy braku danych. Poprawiono światła klubu, materiały postaci, ułożenie basu, chwyt pałeczek i przejścia tańca. Kampania pozwala osobno wybrać schemat, strum i przegraną.

## 0.5.32

- Dodano obsadę wybranych nagrań i poprawiono położenie mikrofonów, palce i deformacje ramion.

## 0.5.31

- Poprawiono ułożenie rąk wokalisty podczas oczekiwania. Oboje wokaliści machają na pożegnanie.

## 0.5.30

- Dodano losowe animacje oczekiwania wokalistów i wyższy podest perkusisty z trzema stopniami na lokalnej scenie.

## 0.5.29

- Zmieniono rozstaw zespołu, poprawiono chwyt mikrofonu i rozszerzono zestaw tańców na lokalnej scenie.

## 0.5.28

- Dodano sterowanie animacjami poszczególnych postaci. Zespół czeka na muzykę i śpiew. Poprawiono wybór wokalisty, chwyt mikrofonu i materiały wokalistki.

## 0.5.27

- Lokalna scena obsługuje dwoje wokalistów. Ścieżki wokalu, nuty MIDI i czasy karaoke sterują śpiewem, tańcem i zbliżeniami.

## 0.5.26

- Lokalny wariant sceny obsługuje gitarzystę z Red Explorer, ośmioma animacjami i niezależnym ułożeniem palców.

## 0.5.25

- Poprawiono chwyt obu pałeczek i obrócono basistkę lekko w stronę toru.

## 0.5.24

- Lokalny wariant sceny obsługuje perkusistę z sześcioma animacjami, pełnym zestawem, pałeczkami i zbliżeniami kamery.

## 0.5.23

- Cofnięto prawy łokieć basistki. Robienie zrzutów ekranu nie zamyka podglądu sceny. Wyjście tylko przez Escape.

## 0.5.22

- Dodano podgląd sceny z wolną kamerą do testów.

## 0.5.21

- Poprawiono ułożenie ramion, palców i nachylenie basu we wszystkich dziewięciu animacjach oraz przejściach.

## 0.5.20

- Usunięto poprzedni skład i publiczność The Underground. W lokalnym pakiecie występuje basistka z dziewięcioma animacjami Mixamo i płynnymi przejściami.

## 0.5.19

- Zmniejszono wychylenia wokalistki WSE i ograniczono rozciąganie talii przy zmianie pozy.

## 0.5.18

- Poprawiono uginanie kolan wokalistki WSE podczas przenoszenia ciężaru między nogami.

## 0.5.17

- Wokalistka WSE w lokalnym kwartecie przechyla biodra naprzemiennie i przenosi ciężar między nogami.

## 0.5.16

- Wokalistka lokalnego kwartetu kołysze biodrami, gitarzysta gra głównie nadgarstkiem. Przy szybkich utworach ruch zwalnia względem rytmu. Mniejsza podpowiedź w prawym dolnym rogu pojawia się raz na profil w przeglądarce, tylko bez zapisanych wyników.

## 0.5.15

- Lokalny pakiet sceny — Claire gra na basie Tolu, a 38 Singing WSE Girl porusza mikrofonem w rytm muzyki. Usunięto poprzednią deformację ust.

## 0.5.14

- Lokalny kwartet stoi szerzej po bokach toru, z basem po lewej i gitarą po prawej. Zmieniono wygląd gitarzysty, ruch ręki basistki, chwyt perkusisty i mimikę.

## 0.5.13

- Lokalny wariant The Underground obsługuje kwartet z mikrofonem na statywie, gitarą PRS, basem Tolu i perkusistą w koszulce Ultra Hero. Standardowa wersja zachowuje dotychczasową obsadę.

## 0.5.12

- The Underground przed startem czeka na scenę i dźwięk. Zbliżenia zostawiają miejsce na tor, kolumny stoją pod tylną ścianą, a licznik solówki ma mniejszą, turkusową etykietę.
- W opcjonalnym pakiecie lokalnym perkusistka zaciska dłonie na pałeczkach, tancerki stoją w głębi sceny, a fotografka pracuje z boku pod sceną.

## 0.5.11

- W grze jednoosobowej The Underground zmienia ujęcia i na każdą solówkę losuje jednego gitarzystę. Tor pozostaje nieruchomy. Osobna kompilacja lokalna obsługuje dodatkowe modele zespołu i widowni.

## 0.5.10

- The Underground ma animowane gesty publiczności, ruchy dłoni dopasowane do gitar, poprawione stroje, gładsze obręcze głośników i wygładzanie krawędzi sceny. Litery ocen na tarczy mają metaliczny relief.

## 0.5.9

- Tarcza wyniku używa prostej odmiany Barlow Semi Condensed Black. Wyszukiwanie, wykresy i szczegóły wyniku mają spójną granatowo-turkusową paletę. Każdy profil zaczyna od The Underground i zapamiętuje własny wybór sceny. We wspólnej grze tło wybiera pierwszy gracz.

## 0.5.8

- Powiadomienia na żywo pojawiają się pojedynczo, na ekranie wyników w nagłówku. Licznik solówki i odliczanie mają półprzezroczyste tło i trzymają się górnej krawędzi toru.

## 0.5.7

- Wysunięte progi mają pełne boki w kolorze pasa. Rangi używają prostego Barlow Semi Condensed Bold. Muzycy i publiczność w The Underground korzystają z modeli Quaternius.

## 0.5.6

- Litery rang na liście utworów, w wynikach i poradniku mają krój Barlow Semi Condensed Black Italic.

## 0.5.5

- The Underground ma dwóch wyraźnie różnych muzyków, profilowane gitary, zróżnicowaną publiczność z animowanymi gestami oraz szczegółowe kolumny.

## 0.5.4

- Usunięto stare strzałki i cienie wyboru gracza. Mniejsze oceny trafień pozostają pod paskiem Ultra. Kursor ma białe wypełnienie.

## 0.5.3

- Próg 3D pozostaje wysunięty podczas trzymania ogona. The Underground jest domyślnym tłem gry przy nowych ustawieniach.
- Menu ma klikalne wyciszenie i pełny ekran, linki do statystyk i GitHuba, nowy kursor oraz pogrubione nicki z polskimi znakami.
- Nieprzezroczysta lista utworów, odświeżone sortowanie i dymki oraz bardziej zwarta lista najlepszych wyników.

## 0.5.2

- Poprawiono zbyt duże ikony wygenerowanych poziomów w szczegółach utworu kampanii. Każdy poziom ma własną kolumnę.
- Dostosowano rozmiary i kontrast tekstu w menu, setlistach, wynikach i panelach WWW. Nowe ikony wektorowe, ilustracje trasy i przykłady w „Jak grać”.
- Biblioteka obsługuje brak informacji o zajętym miejscu w przeglądarce.

## 0.5.1

- The Underground to opcjonalna scena 3D z ruchomymi reflektorami, muzykami i publicznością. Podczas Ultra światła przyjmują kolor wybrany przez gracza.
- Poprawiono tło ekranu startowego i przycięte nazwy trybów w lobby.

## 0.5.0

- Panoramiczne menu, neonowe logo i ciemna ikona aplikacji. Odświeżone ekrany gry, HUD, teksty piosenek, statystyki i panel administracyjny.
- Czarne lub statyczne tło z menu podczas gry. Dotychczasowe sceny są dostępne jako Legacy.

## 0.4.78

- Wybór sterowania przed utworem i występem w kampanii, niezależnie od solo.
- Wciśnięte progi świecą, po trafieniu przyciski unoszą się wraz z rozbłyskiem. Więcej cząstek i płynne whammy.
- Odświeżone ruchome wzory torów i dłuższe podświetlenie Ultra z żarzącymi się krawędziami na całej długości.

## 0.4.77

- HOPO i TAP mają teraz rozmiar zwykłych nut w 3D i 2D. HOPO zachowują białą poświatę. TAP wyróżnia ciemny czubek i delikatna jodełka w kolorze nuty.

## 0.4.76

- Wszystkie 20 torów ma wzory rozświetlane przez serię trafień i pulsujące w rytm muzyki. Ultra podświetla dół toru w kolorze z profilu.
- Gotycka katedra, Celtycki splot i Runy północy zastępują deski, szachownicę i taśmę. Zakupy pozostają na kontach. Stonowano lawę i lód.
- Płomienie rzucają miękką poświatę na ruchome przyciski progów.

## 0.4.75

- Ogień Ultra jest teraz domyślnym efektem trafienia. Klasyczne iskry można wybrać bezpłatnie w grze i na stronie statystyk. Pozostałe założone efekty pozostają aktywne.
- Płomień porusza się razem z przyciskiem progu i ma u podstawy miękką, owalną poświatę.

## 0.4.74

- W sklepie pojawiły się trzy tory z pająkami i sieciami. Do wyboru są Srebrny tkacz, Krwawa wdowa i Szmaragdowy jad.
- W czasie Ultra po krawędziach toru biegną iskry w kolorze wybranym przez gracza. Nowy efekt trafienia „Ogień Ultra” zmienia złote płomienie w ogień w kolorze Ultra.

## 0.4.73

- Tor jest nieprzezroczysty. Wygładzone struny i cieńsze linie rytmu wyglądają jak w podglądzie modeli. Odstępy nadal odpowiadają rytmowi utworu.
- HOPO świecą od pojawienia się na torze. Końcówki ogonów są bardziej zaokrąglone także w oddali.

## 0.4.72

- Domyślne nuty i progi 3D w grze solo i wieloosobowej. W ustawieniach pod pozycją „Nuty i progi” można wrócić do 2D.
- HOPO świecą, gwiazdki Ultra obracają się, a trzymane ogony żarzą się. Nuty po pudle jadą za progi. Zerwane i nietrafione ogony szarzeją.
- Lawa i Pęknięty lód mają własne tekstury w grze i sklepie.

## 0.4.71

- Większy sklep: 90 rzeczy zamiast 34. Nowe tory ze wzorami (deski sceny, szachownica, taśma ostrzegawcza, siatka z lat 80., fale, pęknięty lód, kosmos), więcej kolorów Ultra, kształtów iskier, efektów nicku i tytułów. Wszystkie ceny wyższe, dopasowane do tego, ile naprawdę płaci kampania.
- Tor, Ultra i iskry można ustawić na losowe: w każdym utworze inne z kupionych (od dwóch kupionych).
- Kupiony kolor Ultra zmienia też światła sceny, ekran, poświatę na scenie i rozbłyski trafień. W grze wieloosobowej scena świeci w kolorze gracza, który włączył Ultra.
- Sklep jest też na /stats: oglądać może każdy, kupowanie wymaga zalogowania. Tytuł nie pokazuje się już w menu głównym, tylko na stronie gracza.

## 0.4.70

- SKLEP w menu głównym: za Ultcoiny z kampanii kupisz 15 kolorów nicku, 5 motywów toru, 4 kolory Ultra, 4 rodzaje iskier i 6 tytułów, z podglądem na żywo. Tylko wygląd, nigdy przewaga; co było za darmo, zostaje za darmo.
- Kolor nicku widać w grze i na /stats, wygląd toru działa w grze wieloosobowej osobno dla każdego gracza, tytuł widać w menu głównym i na stronie gracza.

## 0.4.69

- 12 osiągnięć kampanii: ukończone kampanie (1, 3, 10), trasa bez przegranego utworu, zagrana ostatnia propozycja, 5 gwiazdek w każdym utworze, łączny zarobek (od 10 tysięcy do miliona Ultcoinów) i 100 000 Ultcoinów w jednej kampanii. Liczą się wstecz za rozegrane kampanie i zostają po usunięciu kampanii.
- Gdy wpada kilka osiągnięć naraz, dymki czekają na swoją kolej, zamiast znikać.

## 0.4.68

- /stats, edycja profilu: pole „O mnie” wypełnia wysokość swojego kafelka.

## 0.4.67

- Kampania: poniżej eksperta ostatnia propozycja po finałowym etapie jest losowana z łatwiejszych utworów wyższego poziomu (wcześniej z trudniejszej połowy). Na ekspercie to dalej jeden z najtrudniejszych utworów.
- /stats: „Mój profil” otwiera Twoją stronę gracza, a edycja jest tam pod jednym przyciskiem. Grafikę zmienia się w pierwszym kafelku edycji, więc osobny kafelek z grafiką zniknął.
- /stats: grafiki profilu przy nickach w Wynikach, Najlepszych wynikach i pozostałych tabelach; szukanie graczy jest w jednej linii z tytułem.

## 0.4.66

- Kampania: zakładka STATYSTYKI za etapami (w lewo / w prawo). Pokazuje całą trasę: zarobek i skąd są pieniądze, gwiazdki, sumę wyników, celność, najdłuższe combo, pełne combo, podejścia, przegrane, czas gry, nastrój publiczności, pokonanych rywali i postęp każdego etapu. Nastrój publiczności zapisuje się od tej wersji.
- /stats: nowa zakładka Kampanie z rankingiem Ultcoinów i trasami wszystkich graczy; kliknięcie trasy pokazuje liczby, etapy i utwory. Strona gracza pokazuje stan konta i jego trasy.
- Menu PROFILE: stan konta Ultcoinów przy nicku.
- /stats, Wyniki: szukanie jest w jednej linii z tytułem.

## 0.4.65

- Podpowiedź kalibracji (ekran wyników, /stats): mniej czuła. Pojawia się, gdy mediana trafień w utworze jest przesunięta o co najmniej 20 ms (wcześniej 6 ms), bo mniejsze różnice między utworami są normalne.

## 0.4.64

- /stats: wyniki zagrane w kampanii mają ikonę busa (nazwa trasy i etap po najechaniu). Szczegóły wyniku pokazują trasę koncertową: nazwę, etap i miejsce koncertu, zarobek z utworu oraz stan całej trasy (zarobek, gwiazdki, zaliczone utwory, podejścia).
- Kampania: jeśli po ostatnio zaliczonym etapie nie było jeszcze propozycji (kampanie grane przed 0.4.63), pojawia się sama po otwarciu kampanii.

## 0.4.63

- Kampania: między etapami coś się dzieje. Po zaliczonym etapie może przyjść propozycja, którą przyjmujesz, odrzucasz albo zostawiasz na później: utwór na żądanie publiczności (premia za zadowoloną salę), utwór dla sponsora (×1,5 do ×2), radio na żywo (Precyzja, premia za celność), zakład z duchem rywala (stawka ×3 albo połowa z powrotem), awaria nagłośnienia (tempo 110%, premia za dogranie) lub koncert charytatywny (bez wypłaty, ale wyższa następna przedpłata sponsora).
- Kampania: wyzwanie rywala. Gdy inny gracz ma zapisany przebieg na utworze kampanii, F4 (View na padzie) uruchamia grę z jego duchem; wygrana daje dodatkowo połowę wypłaty za utwór, raz na utwór. Przegrana nic nie kosztuje.
- Kampania: ostatnia propozycja po finałowym etapie: utwór o poziom trudniejszy niż kampania, płatny ×3.
- Nie ma już limitu 20 kampanii na gracza.
- Strona administratora: działa filtr Kampania w dzienniku zdarzeń.

## 0.4.62 (2026-12-18)

- Kampania: numery etapów stoją na środku, pod nazwą trasy.

## 0.4.61 (2026-12-18)

- Kampania: utwory od 6 minut płacą więcej, proporcjonalnie do długości (6 minut ×1,5, 8 minut ×2, 31-minutowy album ×7,7). Są wyróżnione na liście etapu, a mnożnik stoi pod czasem trwania.
- Kampania: z listy zniknął przycisk WYMIEŃ. Skrót (Insert, RB, na gitarze pomarańczowy + zielony) otwiera okno z ceną i pytaniem.

## 0.4.60 (2026-12-18)

- Kampania: długie nagrania (także całe albumy) wracają na trasę. Czas trwania ma własną kolumnę, a utwory od 8 minut wyróżnia bursztynowe tło i podpis DŁUGI UTWÓR.
- Kampania: niezaliczony utwór można wymienić na inny losowy o podobnej trudności za 500 Ultcoinów (Insert, RB, na gitarze pomarańczowy + zielony albo przycisk WYMIEŃ). Ekran etapu pokazuje teraz stan konta.
- Brakujące i błędne długości utworów z song.ini gra liczy z nut. Plików nie zmienia.

## 0.4.59 (2026-12-18)

- Kampania: nagrania dłuższe niż 12 minut (całe albumy w jednym pliku) nie trafiają już na trasę. W istniejących kampaniach niezaliczony album zamienia się na podobny utwór przy otwarciu kampanii.
- Kampania: przy każdym utworze widać czas trwania. Niemożliwe długości z song.ini (ponad 3 godziny) są pomijane.

## 0.4.58 (2026-12-18)

- Kampania: historia między etapami. Po zaliczonym etapie widać, jak poszedł koncert (zależnie od gwiazdek), kontrakt wymyślonego sponsora z przedpłatą i następne miejsce z listą utworów. Nowa trasa ma własny początek, a ostatni etap kończy się finałem i podsumowaniem trasy w liczbach.
- Kampania: Del / Y / żółty próg na ekranie etapu pokazuje historię jeszcze raz. Obrazki są na razie zastępcze.

## 0.4.57 (2026-12-18)

- /stats: „Ostatnio grane” na Przeglądzie to teraz mała tabela jak w zakładce Wyniki (8 ostatnich ukończonych gier, klik w wiersz pokazuje szczegóły).
- /stats: strona gracza bez osobnego kafelka „Czas gry”; łączny czas zostaje u góry.

## 0.4.56 (2026-12-18)

- Menu główne: gdy menu ma dużo pozycji, logo zmniejsza się o tyle, ile trzeba, i ramka nie wchodzi już na podpowiedź na dole.
- Kampania: zaznaczony utwór gra jako podgląd (muzyka z menu tylko na liście kampanii), przy każdym utworze jest okładka, a Tab / X / niebieski próg otwiera szczegóły utworu (partie i poziomy, obie oceny trudności, długość, album, najlepszy wynik, rekord serwera). PgUp / PgDn albo pomarańczowy próg + strum przechodzi między etapami.
- Scena KLUB: publiczność rusza się płynnie, ma wszystkie 80 klatek na osobę (wcześniej 32) i ciągłe przejścia między nimi. Wczytuje się w tle.

## 0.4.55 (2026-12-18)

- Czas gry jest teraz naprawdę mierzony: liczy się każde podejście, także utwory przegrane, przerwane i ćwiczenia (tylko samo granie: bez menu, pauz, wczytywania i autoplay). Strona gracza na /stats pokazuje, z czego składa się ten czas. Wyniki sprzed tej wersji zachowują dawny szacunek.
- Dziennik zdarzeń: przegrane, przerwane i ćwiczone utwory z czasem grania.

## 0.4.54 (2026-12-18)

- Kampania: trasa losuje też utwory, których wybrany poziom generuje gra („(auto)”), więc bierze udział prawie cała biblioteka. Utwór z prawdziwą partią dalej gra prawdziwą. Trudność partii wygenerowanych jest szacowana dokładniej.

## 0.4.53 (2026-12-18)

- Kampania, krok 3 (ekrany): KAMPANIA w menu głównym (nad GRAJ SOLO, z serwerem). Lista kampanii (etap, gwiazdki, Ultcoiny, ostatnia gra) i stan konta Ultcoinów; Del dwa razy usuwa kampanię (zarobione Ultcoiny zostają). NOWA KAMPANIA: losowa tematyczna nazwa (← → inna, Enter = własna), instrument i poziom z liczbą utworów dla każdego, ZACZNIJ TRASĘ. Trasa powstaje z biblioteki (bez wbudowanych utworów, metronomu i ukrytych), od najłatwiejszych do najtrudniejszych. Ekran etapu: miejsce koncertu, zakładki etapów (zamknięte z kłódką), 5 utworów z gwiazdkami, zarobionymi Ultcoinami i wypłatą za następną gwiazdkę oraz pasek do następnego etapu. Utwór kampanii ma zawsze włączoną przegraną i nie ma modyfikatorów; na wynikach wypłata i gwiazdki etapu, przegrana się liczy, a DALEJ / WYJDŹ wracają na etap. Utwory, których nie ma już w bibliotece, gra zamienia na podobne z tej samej części trasy.

## 0.4.52 (2026-12-18)

- Kampania, krok 2 (serwer, w grze jeszcze niewidoczne): kampanie zapisują się na serwerze przy profilu (do 20), z trasą, bieżącym etapem i dla każdego utworu najlepszymi gwiazdkami, wynikiem, liczbą gier i przegranych. Serwer sam liczy wypłaty Ultcoinów (płaci tylko poprawa, przegrana nic), otwiera następny etap po 12 gwiazdkach albo zaliczeniu wszystkich utworów, z przedpłatą sponsora, i kończy kampanię po ostatnim etapie. Każda wypłata trafia do dziennika Ultcoinów; stan konta jest w profilu (/api/me). Zmiana nazwy, zamiana utworu, którego nie ma już w bibliotece, i usuwanie kampanii (zarobione Ultcoiny zostają). Nowe wpisy w dzienniku: start kampanii, utwór w kampanii, zaliczony etap, koniec kampanii, usunięcie (w /admin w grupie Kampania i w dzienniku w grze). Zasady wypłat i etapów to jeden moduł wspólny dla gry i serwera.

## 0.4.51 (2026-12-18)

- Panel administratora, Biblioteka: utwory wbudowane w grę (Rock Theme Song i metronom 120 BPM) są na liście, na górze, z oznaczeniem „wbudowany w grę”, i można je ukryć (nie mają pliku na serwerze, więc bez Usuń). Ukryty znika z wyboru utworu na tym serwerze; kalibracja dalej używa metronomu.

## 0.4.50 (2026-12-18)

- Kursor myszy znika, gdy tylko użyjesz klawiatury, pada albo gitary (wszędzie, nie tylko w trakcie utworu), i wraca natychmiast po ruchu, kliknięciu albo przewinięciu myszą.
- Wybór utworu: po najechaniu na pasek trudności pojawia się dymek. Pierwszy pasek to ocena wbudowana w plik utworu (song.ini), drugi to [UHR] Ultra Hero Rating, wygenerowana przez grę z nut (z dokładną wartością).

## 0.4.49 (2026-12-18)

- Najlepsze wyniki, szczegóły wyniku: kafelki, analiza i sekcje przewijają się razem jak jedna strona, a nie osobno.
- Menu główne: grafika profilu stoi tuż przy nicku gracza.
- Wybór utworu: obok paska trudności z pliku utworu jest drugi pasek z ikonką wskaźnika, czyli trudność oceniona przez grę z chartu (najtrudniejsza prawdziwa partia instrumentu, ta sama skala 0–6). Liczona raz przy skanie (ok. 2 ms na utwór), więc przeglądanie listy nic nie kosztuje.
- Plan: Chart Forge dostanie zakładkę TRUDNOŚĆ, która dopisze brakującą trudność do song.ini i plików .sng (albo na życzenie zastąpi ją oceną gry), z zapisem do nowych plików albo na miejscu.

## 0.4.48 (2026-12-18)

- Kampania, krok 1 (dane, w grze jeszcze niewidoczne): skan biblioteki mierzy trudność każdej partii z chartu (nuty na sekundę średnio i w najgęstszych 10 s, akordy, HOPO i tapy), więc pierwszy skan po aktualizacji czyta utwory od nowa. Nowe moduły z testami: generator trasy (8 etapów po 5 utworów od najłatwiejszych, z ziarnem, mniejsza trasa przy małej bibliotece, brakujące utwory zastępowane z tej samej części), wypłaty Ultcoinów (gwiazdki × poziom × etap, płaci tylko poprawa), próg etapu (12 gwiazdek albo wszystkie utwory zaliczone) i przedpłaty sponsorów. Treści po polsku i angielsku: 163 nazwy kampanii, 81 sponsorów, 8 poziomów miejsc po 10–11.

## 0.4.47 (2026-12-18)

- Poziom przy nickach na dole menu głównego usunięty (decyzja autora). Poziom zostaje na /stats i w dymku awansu.

## 0.4.46 (2026-12-18)

- /stats bez przewijania w poziomie: tekst w tabelach się łamie (liczby nie), wiersz zakładek się zawija, na stronie gracza Ostatnio grane i Rekordy jedno pod drugim na całą szerokość, w przeglądzie tak samo Kooperacja i Ostatnio grane; Najlepsze wyniki poniżej 1500 px mają listę utworów nad tabelą; tabela graczy i tabela wyników ciaśniejsze (ranga i gwiazdki w jednej kolumnie). Sprawdzone przy 1920 i 1280 px.
- Zakładka Gracze: szukanie gracza po nicku.
- Poziom: na /stats mniejsze kółko bez podpisu „poziom”, pikselowe cyfry (mieści 3 cyfry); na dole menu głównego gry złote kółko z liczbą zamiast „Pz. 1”.

## 0.4.45 (2026-12-18)

- /stats: logowanie tym samym nickiem i hasłem co w grze (ZALOGUJ w nagłówku, ta sama blokada po 5 próbach; token tylko w tej karcie przeglądarki). „Mój profil” (`#me`), za darmo: grafika profilu (dowolny obrazek, przeglądarka przycina go do kwadratu i zmniejsza do 128 px, do 64 KB), opis „o mnie” (do 300 znaków, zwykły tekst), ulubiony utwór (podpowiedzi z biblioteki serwera), zmiana hasła (wylogowuje wszystkie inne urządzenia) i wylogowanie innych urządzeń.
- Grafika, opis i ulubiony utwór widać na stronie gracza; grafikę także w tabeli Gracze i przy nicku na dole menu głównego gry. Na własnej stronie przycisk „Edytuj swój profil”.
- /admin: okno profilu pokazuje grafikę i opis i pozwala je usunąć; w dzienniku logowania na /stats, zmiany profilu, hasła i wylogowania innych urządzeń (nowy filtr „Mój profil”).
- Serwer: tabela `profile_look`, `/api/profile/look|avatar|password|sessions`, publiczne `GET /api/avatar?nick=&v=` (tylko prawdziwe obrazki po nagłówku pliku), `look` w `/api/me` i na stronie gracza, `avatar` przy graczach w `/api/stats`. Logowanie na /stats nie pokazuje dymka logowania w grach.

## 0.4.44 (2026-12-18)

- /stats: każdy nick gracza prowadzi do strony gracza (Wyniki, Najlepsze wyniki, Ostatnio grane, Teraz gra, Kooperacja, Setlisty i ich przebiegi, okno szczegółów wyniku). Goście i usunięte profile zostają zwykłym tekstem. Klik w nick w oknie szczegółów zamyka je i otwiera stronę gracza.

## 0.4.43 (2026-12-17)

- Poziom gracza i osiągnięcia (plan 0.5 krok 6). Każdy ukończony utwór daje doświadczenie (gwiazdki × trudność × celność); kolejne poziomy wymagają coraz więcej, jak w Diablo (najwyżej 99). 20 ogólnych osiągnięć: ukończone utwory (1, 10, 100, 500, 1000), godziny gry (1, 10, 50), 100% celności, pełne combo, wszystkie frazy Ultra, bezbłędna solówka (od 10 nut), pokonany duch, cała setlista, Nagła śmierć, tempo 125% lub szybsze, poziomy 5 / 10 / 25 / 50. Wszystko liczy się z zapisanych wyników, więc istniejące profile dostają poziom i osiągnięcia wstecz (starsze wyniki bez długości gry liczą się po 3,5 min; pełne combo dla starych wyników = 100% celności).
- W grze: złoty dymek przy zdobyciu osiągnięcia i awansie (także przy wyłączonych powiadomieniach na żywo), poziom przy nickach zalogowanych na dole menu głównego. Działa też bez serwera (lokalne wyniki).
- /stats: kolumny Poziom i Osiągnięcia w zakładce Gracze, klik w nick otwiera stronę gracza: poziom z paskiem doświadczenia, gry, czas gry, wszystkie osiągnięcia z datą zdobycia, ostatnio grane i rekordy.
- Serwer: kolumna `scores.feats`, `progress` w `/api/me` i w odpowiedzi po zapisie wyniku i przebiegu setlisty, `GET /api/stats/player?nick=`.

## 0.4.42 (2026-12-17)

- Wybór utworu w trybie WIELU GRACZY: obok GRAJ jest przycisk SETLISTA (był schowany razem z ĆWICZ, które zostaje tylko w grze solo); szybkie dorzucanie (Insert / RB / pomarańczowy + zielony) też działa.

## 0.4.41 (2026-12-17)

- Setlisty w grze wieloosobowej: GRAJ SETLISTĘ w trybie WIELU GRACZY otwiera lobby z nazwą setlisty; każdy gracz gra wszystkie utwory swoim instrumentem i poziomem (najbliższa partia, jaką utwór ma). Wyniki pokazują następny utwór (przerwa albo przycisk), przegrany utwór można pominąć, a podsumowanie pokazuje zwycięzcę albo wynik zespołu w każdym utworze i sumy graczy. Każdy gracz z profilem zapisuje własny przebieg i wyniki utworów pod swoim kluczem setlisty i w swojej tabeli; bez serwera przebiegi zapisują się w przeglądarce.

## 0.4.40 (2026-12-17)

- PRZERWA w setliście: nowa domyślna wartość BRAK (pierwsza na liście): bez odliczania, wyniki czekają, aż gracz naciśnie przycisk i zagra następny utwór. 5–30 s dalej odliczają i same włączają następny utwór.

## 0.4.39 (2026-12-17)

- Wybór utworu: Insert (pad RB, gitara pomarańczowy + zielony) dorzuca zaznaczony utwór z wybraną partią prosto do bieżącej setlisty (gdy pusta, do nowej), bez wchodzenia w menu setlisty; potwierdza to chwilowy napis na środku ekranu.
- Wyniki w setliście: napis setlisty stoi tuż pod oknami wyników (odznaka rangi trochę mniejsza, okna trochę niższe), więc mieści się w 16:9, 16:10 i 4:3 i nie zasłania podpowiedzi.
- Menu pauzy znów wygląda jak menu główne (zwykłe pozycje ze strzałkami, bez paneli).

## 0.4.38 (2026-12-17)

- Zapis setlisty po nazwie: ZAPISZ przy wpisanej nazwie zapisuje od razu (o nazwę pyta tylko, gdy jej nie ma); nazwa, której gracz jeszcze nie ma, tworzy nową setlistę, a nazwa już zapisana zmienia przycisk w NADPISZ (z USUŃ). Przycisku JAKO NOWĄ już nie ma.
- Naprawione: po pierwszym zapisie każdy kolejny nadpisywał tę samą setlistę, nawet pod nową nazwą.
- Każdy gracz ma własne nazwy: dwóch graczy może mieć setlistę o tej samej nazwie; serwer nadpisuje tylko w obrębie jednego profilu.
- Zapis, nadpisanie, usunięcie i wczytanie pokazują chwilowy napis na środku ekranu.

## 0.4.37 (2026-12-17)

- Menu setlisty ma stałą wysokość: miejsce na listę utworów ma pełny rozmiar także bez utworów, więc układ nie skacze po dodaniu utworów.

## 0.4.36 (2026-12-17)

- Przyciski ZAPISZ / WCZYTAJ / WYCZYŚĆ w setliście wyglądają jak okienka wartości (Jersey 10, błękit na ciemnym tle).

## 0.4.35 (2026-12-17)

- Menu setlisty szerokie na 600 px: LOSOWE Z ULUBIONYCH / LOSOWE / PRZERWA w jednym rzędzie, NAZWA i WIDOCZNOŚĆ w drugim, dziesięć utworów widać naraz. ← → zmienia wartość, ↑ ↓ (strum) idzie po kolei.

## 0.4.34 (2026-12-17)

- Menu setlisty ściśnięte: niższe wiersze, utwory po 13 px, ZAPISZ / WCZYTAJ / WYCZYŚĆ (i NADPISZ / JAKO NOWĄ / USUŃ) obok siebie, GRAJ SETLISTĘ pod nimi na środku; ↑ ↓ (strum) dalej idzie po kolei, ← → po rzędzie. Przy wielu utworach menu nie wychodzi już poza ekran.

## 0.4.33 (2026-12-17)

- Utwory w setliście: ← → zmienia poziom, Enter wybiera dowolną partię (instrument i poziom), PgUp/PgDn (pomarańczowy próg + strum, Shift + ↑ ↓) przesuwa utwór, Del usuwa.
- Setlisty mają własną NAZWĘ, WIDOCZNOŚĆ publiczna / prywatna, ZAPISZ (nadpisz) i ZAPISZ JAKO NOWĄ; zapisane setlisty są na serwerze (na profil, do 100), bez serwera w przeglądarce.
- WCZYTAJ otwiera przeglądarkę setlist z zakładkami MOJE / WSZYSTKIE (wszystkie publiczne na serwerze), szukaniem po nazwie, autorze i utworze, autorem, liczbą utworów, gier i rekordem; Del usuwa własne.
- Przebiegi prywatnych setlist nie trafiają na publiczną listę rozegranych.
- Utwory w menu setlisty bez tła i ramki, zaznaczony oznaczony paskiem.
- /stats: Kooperacja i Ostatnio grane przeniesione z Graczy na dół przeglądu.

## 0.4.32 (2026-12-17)

- Setlisty, część B: ZAPISZ trzyma setlistę w profilu gracza (bez profilu w przeglądarce), WCZYTAJ pokazuje zapisane setlisty i każdą setlistę rozegraną przez kogokolwiek na serwerze (nazwa, autor, utwory, ile razy grana, rekord), więc można zagrać czyjąś setlistę; USUŃ Z ZAPISANYCH usuwa zapisaną.
- Każda setlista ma własną tabelę, osobną dla trybu strumu i modyfikatorów: te same utwory w tej samej kolejności = ta sama tabela, niezależnie od nazwy. Podsumowanie pokazuje tabelę z wyróżnionym przebiegiem. Przebiegi z autoplayem się nie zapisują.
- Zbierane do /stats: każdy przebieg (utwory, wynik każdego utworu, suma, gwiazdki, celność, przerwa, czas, urządzenie, tryb) i to, które wyniki zagrano w setliście; dziennik zdarzeń ma wpis o setliście.
- /stats: nowa zakładka Setlisty (rozegrane setlisty, szukanie, tabele na tryb, każdy przebieg ze wszystkimi utworami) i kafelek Setlisty w przeglądzie.
- Wybór utworu: Enter na partii albo poziomie nie zaczyna już gry, tylko przenosi na GRAJ.

## 0.4.31 (2026-12-17)

- Ekran setlisty: utwory są w osobnym pudełku przewijanym w pionie (zaznaczony zawsze widoczny), wiersze dużo niższe, przyciski mniejsze, więc długa setlista nie wychodzi już poza ekran.

## 0.4.30 (2026-12-17)

- Setlisty (krok 5 planu 0.5, część A, solo): przycisk SETLISTA obok ĆWICZ w panelu utworu otwiera ekran setlisty: dodanie zaznaczonego utworu (z jego partią), losowe utwory (3/5/8/10, z ulubionych albo z całej biblioteki), zmiana kolejności i usuwanie (Enter na utworze), przerwa między utworami (5/10/20/30 s albo bez) i GRAJ SETLISTĘ.
- Zestaw gra utwór po utworze: na wynikach napis z następnym utworem i odliczaniem (Enter = od razu), przegrany utwór można pominąć (POMIŃ UTWÓR), a koniec zestawu otwiera podsumowanie z każdym utworem, rangą, gwiazdkami, celnością i sumą punktów (ZAGRAJ JESZCZE RAZ / WYBÓR UTWORU).
- Zapisane setlisty z tabelą wyników łącznych i setlisty w grze wieloosobowej to następna część (B).

## 0.4.29 (2026-12-17)

- **Poprawka: przegrana zaraz po starcie.** Po skończonym utworze stary utwór dalej biegł. Gdy wczytywał się następny, gra zaczynała stary od nowa, liczyła jego nuty jako pudła i publiczność wygwizdywała gracza, zanim nowy utwór w ogóle ruszył. Teraz stary utwór zatrzymuje się od razu.
- **Kalibrator na gitarze**: liczy teraz strum (kalibrator otwarty z ustawień brał profil klawiatury bez przycisków pada). Podpowiedź pokazuje strum, gdy profil nie ma strumu na padzie.
- **Ikona gitary** przy profilu sterowania gitary w „Kto gra?” i w lobby (był pad).
- **Lista rywali jako tabela**: szeroka, o stałym rozmiarze, przewijana; kto, wynik, ranga, gwiazdki, celność, combo, sprzęt i tryb strumu, data. Duchem jest teraz każdy wynik z zapisanym przebiegiem, nie tylko najlepszy gracza. MÓJ REKORD i REKORD na górze, dalej reszta od najlepszego wyniku. Przytrzymane ↑ ↓ przewijają, PgUp / PgDn (pomarańczowy próg + strum) skacze na najlepszy wynik następnego gracza.
- **HUD**: mnożnik, combo i duch mają stałe miejsca (duch nie skacze, gdy pojawia się combo).
- **Zakładki na gitarze**: na ekranie wyników i w najlepszych wynikach żółty próg + strum zmienia zakładkę (strum w dół = w prawo); krzyżak działa dalej.

## 0.4.28 (2026-12-17)

- **„Kto gra?”**: Enter na wierszu nie zaczyna już gry. Otwiera listę wartości (jak w lobby i ustawieniach), a grę zaczyna tylko GRAJ. ← → dalej zmieniają wartość od razu.
- **Lista rywali**: wiersz RYWAL pokazuje na liście każdego ducha z wynikiem. Można wybrać także ducha, który grał w drugim trybie strumu (oznaczony na liście); modyfikatory nadal muszą się zgadzać. „Mój rekord” i „Rekord” najpierw szukają w twoim trybie.
- **Pasek ducha**: pod różnicą do ducha pasek od środka wychyla się w prawo na zielono, gdy prowadzisz, i w lewo na czerwono, gdy przegrywasz.
- **Menu pauzy** jest węższe, mniej więcej jak suwak głośności pod nim.

## 0.4.27 (2026-12-17)

- **Pojedynek z duchem** (plan 0.5 krok 4): każdy wynik zapisuje teraz, jak rósł w trakcie utworu. Nowy wiersz RYWAL w „Kto gra?” wybiera ducha: brak, mój rekord, rekord albo dowolny inny gracz, zawsze z tej samej tabeli (tryb strumu i modyfikatory). W trakcie gry różnica do ducha stoi pod wynikiem (zielona, gdy prowadzisz, czerwona, gdy przegrywasz), a ekran wyników mówi, kto wygrał. Bez serwera duchem jest twój najlepszy wynik w tej przeglądarce. Wyniki sprzed tej wersji nie mają jeszcze ducha. Tylko solo, nie w ćwiczeniach.

## 0.4.26 (2026-12-17)

- **/stats: nowe okno szczegółów wyniku** na całą szerokość ekranu: nagłówek z tytułem, odznaką rangi, wynikiem i gwiazdkami; dane gry jako okienka (kiedy, gracz, partia, urządzenie, tryb, modyfikatory, tabela i miejsce); duże kafelki (celność, najdłuższe combo, trafione nuty, pudła, overstrum); wyczucie czasu oraz progi / rodzaje nut obok siebie, z większym wykresem i kolorowymi kartami progów; sekcje w dwóch kolumnach. Czcionki i kolory jak w grze.
- **Informacja o kalibracji w szczegółach**: czy gracz stale trafia za wcześnie albo za późno, o ile zmienić kalibrację dźwięku i gdzie to zrobić w grze (albo że kalibracja jest w porządku).
- **Ustawienia**: w wierszach kalibracji wartość stoi na środku, a przycisk KALIBRATOR przy prawej krawędzi, więc nie przesuwają się razem z wartością. WSPÓLNA KALIBRACJA przeniesiona wyżej, zaraz pod ZESTAW SPRZĘTU nad kalibracje (nadal domyślnie włączona).

## 0.4.25 (2026-12-17)

- **WSPÓLNA KALIBRACJA** (nowe ustawienie przy komputerze, domyślnie włączone): w grze wieloosobowej wszyscy gracze mają kalibrację dźwięku i obrazu profilu głównego (★) z jego bieżącego zestawu sprzętu, bo głośniki i ekran są dla wszystkich te same; bez zalogowanych kalibrację przeglądarki. Wyłączone = każdy gracz ma swoją, jak dotąd. Gra solo bez zmian. Lobby gry wieloosobowej pokazuje, czyja kalibracja obowiązuje.

## 0.4.24 (2026-12-17)

- **Zakładka ANALIZA na ekranie wyników** (plan 0.5, krok 3): wyczucie czasu (za wcześnie / w punkt / za późno, mediana i średnia w ms, wykres trafień od −150 do +150 ms), pudła na progach (i overstrumy) oraz rodzaje nut (pojedyncze, akordy, open, strum, HOPO, tapy, sustainy dotrzymane do końca) z procentem trafień. ← → przełącza WYNIK, SEKCJE i ANALIZA.
- **Propozycja kalibracji**: gdy stale trafiasz za wcześnie albo za późno (co najmniej 20 trafień, mediana od 6 ms), zakładka proponuje nową kalibrację dźwięku dla bieżącego zestawu sprzętu; Enter (albo klik) ją ustawia.
- **Analiza zapisuje się na serwerze** przy każdym wyniku (solo i w grze wieloosobowej). /stats: okno szczegółów wyniku pokazuje ją w całości (wykres wyczucia czasu, pudła na progach z liczbą nut, rodzaje nut). W grze pokazuje ją też okno szczegółów w NAJLEPSZYCH WYNIKACH.
- **Ćwiczenia: TEMPO ROŚNIE** (nowy wiersz w menu ćwiczeń: NIE / +5% / +10%). Po czystym przejściu fragmentu (bez pudła i overstrumu) tempo rośnie o ten krok, najwyżej do 100%; czyste przejście w pełnym tempie gra ogłasza.

## 0.4.23 (2026-12-17)

- **/stats: szczegóły wyniku**: klik w wiersz w Wynikach albo Najlepszych wynikach otwiera okno ze wszystkim, co zapisujemy przy wyniku (jak okno szczegółów w najlepszych wynikach w grze): wynik, ranga, gwiazdki, celność, najdłuższe combo, trafione nuty i pudła, data i godzina, gracz, partia, urządzenie, tryb, modyfikatory, tabela (w Najlepszych wynikach z miejscem) i każda sekcja z procentem trafień i pudłami. Zamyka Esc, klik obok albo Zamknij; przycisk sekcji w wierszu dalej rozwija je na miejscu.

## 0.4.22 (2026-12-17)

- **Osobne tabele wyników** (plan 0.5, krok 2, część B): tryb bez strumu i ze strumem mają własne tabele (bez strumu daje przewagę), a każdy zestaw modyfikatorów swoją. Dotychczasowe wyniki zachowują zapisany tryb (zapisywany przy każdym wyniku od 0.2.23) i liczą się jako bez modyfikatorów.
- Ekran wyników: tabela graczy i własne wyniki tylko z tabeli tej gry, z jej nazwą pod nagłówkiem; NOWY REKORD liczony w tej tabeli.
- Wybór utworu: wiersz TABELA (z ostatniego trybu sterowania i modyfikatorów); najlepszy wynik, rekord serwera i ranga na liście z tej tabeli.
- Najlepsze wyniki: okienko tabeli obok zakładek (Tab / Ⓧ albo klik przełącza: twoja tabela, inne tabele z wynikami, WSZYSTKIE TABELE); przy wszystkich tabelach znaczek modyfikatorów przy wyniku. Szczegóły wyniku pokazują tabelę.
- /stats i /admin: znaczek modyfikatorów przy wyniku; w Najlepszych wynikach każda partia podzielona na tabele z własnymi miejscami; rekordy liczone na partię i tabelę.

## 0.4.21 (2026-12-17)

- **Modyfikatory** (plan 0.5, krok 2, część A): wiersz MODYFIKATORY w okienku KTO GRA? otwiera listę: PRECYZJA (okna trafień ×0,6: ±27 / ±54 / ±84 ms), NAGŁA ŚMIERĆ (pierwsze pudło lub overstrum kończy utwór, także przy wyłączonej przegranej), WSZYSTKO STRUMEM (HOPO i tapy trzeba strumować; tylko w trybie ze strumem) i TEMPO UTWORU 110 / 125 / 150% (rozciągnięte bez zmiany wysokości dźwięku). Zapamiętane w profilu gracza.
- **Lobby gry wieloosobowej**: każda karta gracza ma wiersz MODYFIKATORY (lista do zaznaczania), a TEMPO stoi obok GRA i PRZEGRANA dla całej gry.
- **Lustro**: nowe ustawienie gracza LUSTRO (TOR ODWRÓCONY) stawia zielony próg po prawej. To nie modyfikator, wyniki trafiają do zwykłych tabel.
- Każdy wynik zapisuje teraz zestaw modyfikatorów (kolumna `scores.mods` na serwerze). Osobne tabele dla zestawów i dla trybu bez strumu będą w następnej wersji.
- JAK GRAĆ: nowa sekcja o modyfikatorach i lustrze.

## 0.4.20 (2026-12-17)

- **Edycja profilu sterowania**: KREATOR GITARY USB i WIBRACJA PADA PRZY PUDLE przeniesione na górę, zaraz pod nazwę; PRZYWRÓĆ DOMYŚLNE zostaje na dole.

## 0.4.19 (2026-12-17)

- **Nowy wygląd pozostałych ekranów**, jak w USTAWIENIACH i „Kto gra?”:
  - STEROWANIE: lista profili sterowania, lista osób i edycja profilu w jednej ramce ze złotym tytułem; każdy wiersz to panel, klawisze i przyciski pada w okienkach (puste miejsce przygaszone). Okienko „naciśnij klawisz” i kreator gitary USB to ciemne okna z błękitną ramką na środku ekranu.
  - Panel administratora w grze: lista profili i dziennik zdarzeń w tej samej ramce z wierszami-panelami; formularze logowania, nowego profilu i hasła mają pola jak okienka wartości oraz złoty przycisk OK i szary WRÓĆ; usuwanie profilu ma czerwony przycisk.
  - ĆWICZENIA: OD, DO i TEMPO jako wiersze z okienkiem wartości, ĆWICZ złote bez strzałek.
  - PAUZA i PRZEGRANA: pozycje jako panele; suwak głośności trochę niżej, żeby był pod ramką pauzy (także przy sześciu pozycjach w ćwiczeniach).

## 0.4.18 (2026-12-17)

- **PROFILE i WYLOGUJ bez logo**: ramka stoi na środku ekranu i może zająć całą wysokość, więc sześciu zalogowanych graczy i obie opcje mieszczą się bez przewijania.

## 0.4.17 (2026-12-17)

- **Nowy wygląd ekranów PROFILE i WYLOGUJ** (oraz ekranu logowania na starcie) w stylu „Kto gra?”: złoty tytuł z liniami, każdy zalogowany gracz jako wiersz-panel z nickiem po lewej i okienkiem po prawej (★ GŁÓWNY na złoto, USTAW GŁÓWNY przygaszone; WYLOGUJ na czerwono), pozostałe pozycje jako panele ze złotym napisem (WYLOGUJ WSZYSTKICH na czerwono). Przy więcej niż czterech pozycjach logo się zmniejsza, żeby wszystko się zmieściło.

## 0.4.16 (2026-12-17)

- **Nowy wygląd ekranu INFORMACJE O PROJEKCIE** w stylu USTAWIEŃ i JAK GRAĆ: jedna ramka na całą wysokość ze złotym tytułem, każda część (czym jest Ultra Hero, założenia, licencje i autorzy) jako panel ze złotym nagłówkiem, punkty listy z małą błękitną strzałką, wersja gry w okienku pikselową czcionką na końcu. Enter nie zamyka już ekranu.

## 0.4.15 (2026-12-17)

- **Nowy wygląd ekranu JAK GRAĆ** w stylu USTAWIEŃ i NAJLEPSZYCH WYNIKÓW: jedna ramka na całą wysokość ze złotym tytułem, wstęp w osobnym panelu, każda mechanika jako panel z obrazkiem w ciemnym okienku po lewej i opisem po prawej. ↑ ↓ zaznacza sekcję (lista przewija się za nią), PgUp / PgDn skacze o cztery. Enter nie zamyka już ekranu.

## 0.4.14 (2026-12-17)

- **Kolejność w USTAWIENIACH**: najpierw GRACZ, potem wszystkie ustawienia gracza (z kropką), a pod nimi ustawienia przy komputerze (głośności, klawisze, język, pełny ekran, tło itd.).
- **Dźwięk pudła jest teraz ustawieniem gracza** (jak wyciszanie partii przy pudle).
- **Ręczna kalibracja co 1 ms** zamiast co 5 ms. Przytrzymanie ← → na padzie albo gitarze powtarza zmianę i przyspiesza, jak przytrzymanie klawisza na klawiaturze.
- **Opisy ustawień pokazują przyciski używanego urządzenia** (pad, gitara albo klawiatura) zamiast zawsze „Enter”, „← →” i „Del”.

## 0.4.13 (2026-12-17)

- **Zestawy sprzętu do kalibracji**: nowy wiersz ZESTAW SPRZĘTU w USTAWIENIACH (pod STEROWANIEM). Zestaw trzyma obie kalibracje, dźwięku i obrazu, dla jednego miejsca gry (np. „Salon – głośniki”, „Biurko – słuchawki”), więc zmiana sprzętu nie wymaga kalibrowania od nowa. Enter otwiera listę: wybór aktywnego zestawu, + NOWY ZESTAW (z własną nazwą, zaczyna od obecnych wartości), zmiana nazwy aktywnego, Del usuwa zestaw. ← → przełącza zestawy od razu. Zestawy należą do profilu gracza na serwerze; każde urządzenie pamięta swój aktywny zestaw. Bez zalogowanego gracza zestawy ma przeglądarka. Kalibrator pokazuje, do którego zestawu zapisuje.
- **Kalibracja obrazu należy teraz do gracza** (dotąd zostawała przy przeglądarce, a dźwięku była gracza). W grze wieloosobowej każdy tor używa kalibracji obrazu swojego gracza.
- Dotychczasowe kalibracje same stają się pierwszym zestawem.

## 0.4.12 (2026-12-17)

- **USTAWIENIA: Enter na ustawieniu z kilkoma wartościami otwiera listę wszystkich** (gracz, prędkość nut, szerokość toru, język, tło), tę samą co menu sortowania i lobby. ← → dalej zmieniają wartość od razu.
- **Kalibracje czytelniejsze**: zamiast AUTO w okienku jest złoty przycisk ▶ KALIBRATOR, podpowiedź mówi „Enter kalibrator”, a opisy zaczynają się od tego, co robi kalibrator. Kalibracja dźwięku jest teraz nad kalibracją obrazu, bo obraz z niej korzysta.
- **STEROWANIE przeniesione wyżej**, zaraz pod GRACZEM (drugi wiersz).

## 0.4.11 (2026-12-17)

- **Nowy wygląd ekranu USTAWIENIA** w stylu „Kto gra?”, lobby i NAJLEPSZYCH WYNIKÓW: jedna ramka na całą wysokość ze złotym tytułem, każde ustawienie jako wiersz-panel z wartością w okienku pikselową czcionką po prawej (głośności jako pasek, włączone/wyłączone z ✔ / ✖, AUTO i PROFILE STEROWANIA jako małe złote przyciski, listy pokazują tylko bieżącą wartość, bez strzałek), opis w panelu obok listy. Kliknięcie w lewą połowę wartości zmniejsza, w prawą zwiększa. Przy profilach mała kropka oznacza ustawienia gracza.

## 0.4.10 (2026-12-17)

- **Szczegóły wyniku w NAJLEPSZYCH WYNIKACH**: Enter (albo drugie kliknięcie w zaznaczony wiersz) otwiera okno ze wszystkim, co zapisano o wyniku, zamiast wracać do menu: kiedy wynik ustalono, gracz, partia, urządzenie i tryb, wynik, ranga, gwiazdki, celność, najdłuższe combo, pudła na tle wszystkich nut oraz sekcje jak w /stats (pasek, procent, trafienia, pudła, najsłabsza wyróżniona). Sekcje są tylko na serwerze, więc bez serwera okno o tym mówi. Enter, Backspace albo prawy przycisk myszy zamykają okno.

## 0.4.9 (2026-12-17)

- **Nowy wygląd ekranu NAJLEPSZE WYNIKI** (według zatwierdzonej makiety, w stylu „Kto gra?” i lobby): jedna ramka na całą wysokość (na wyższych ekranach więcej wierszy), złoty tytuł ze świecącymi liniami zamiast grafiki, zakładki w jednym okienku, szukanie z lupą, każdy utwór jako panel, a każdy wynik jako wiersz-panel z miejscem (1 złote, 2 srebrne, 3 brązowe), partią, graczem (twój z ★), ikonkami, wynikiem w okienku pikselową czcionką, świecącą rangą i gwiazdkami. ↑ ↓ wybór wiersza, ← → zakładki.
- **Nowa zakładka OSTATNIO GRANE** (pierwsza z lewej), jak Wyniki w /stats: każda gra od najnowszej, z datą, utworem, partią, graczem i wynikiem. Z serwerem obejmuje wszystkich graczy i dociąga kolejne przy przewijaniu; szukanie pyta serwer. Bez serwera pokazuje wyniki z tej przeglądarki.

## 0.4.8 (2026-12-17)

- **Tab w lobby WIELU GRACZY zależy od zaznaczenia**: w wierszu GRA / PRZEGRANA przełącza między nimi (Shift+Tab też), przy graczach przechodzi do następnego gracza jak dawniej. Tak samo przycisk pada i gitary; podpowiedź na dole mówi, co robi w tej chwili.
- **Enter na wierszu otwiera listę jego wartości** (gracz, sterowanie, tryb, partia, poziom, gra, przegrana), wyglądającą jak menu sortowania w wyborze utworu: ↑ ↓ wybór, Enter albo kliknięcie wybiera, Backspace zamyka. Sam Enter już nie uruchamia gry: tylko na przycisku GRAJ (albo PgDn i Enter).

## 0.4.7 (2026-12-17)

- **Lobby WIELU GRACZY samo się zmniejsza, gdy się nie mieści**: z zalogowanymi profilami każda karta ma jeden wiersz więcej (GRACZ) i ramka wchodziła na GRAJ i podpowiedzi. Teraz ramka zmniejsza się do miejsca nad podpowiedziami (także na bieżąco przy zmianie rozmiaru okna); gdy miejsca jest dość, zostaje w pełnym rozmiarze.
- **GRAJ w lobby bez strzałek ▶ ◀**: zaznaczenie widać po jaśniejszym przycisku z poświatą.

## 0.4.6 (2026-12-17)

- **GRAJ w lobby WIELU GRACZY to przycisk z własnym tłem** (złoty, przy zaznaczeniu jaśniejszy z poświatą, szary, gdy graczy jest za mało), zamiast samego napisu na ramce.
- **Kliknięcie podpowiedzi klawiszy na dole ekranu już nie cofa.** Podpowiedzi były ukrytym przyciskiem „wróć” (lobby, ustawienia, sterowanie, najlepsze wyniki, jak grać, informacje) albo „dalej” (wyniki gry wieloosobowej); teraz to zwykły tekst. Cofają dalej prawy przycisk myszy i boczny „wstecz”. Przyciski na ekranie wyników zostają.

## 0.4.5 (2026-12-17)

- **Lobby WIELU GRACZY w stylu „Kto gra?”**: całość w jednej ramce jak menu, złoty tytuł ze świecącymi liniami, każdy wiersz to mały panel z wartością w okienku (pikselowa czcionka Jersey 10) z ikonką (klawiatura albo pad, strum albo bez strumu, gwiazdka przy profilu głównym, ptaszek albo krzyżyk), bez strzałek (kliknięcie w lewą albo prawą połowę okienka zmienia wartość), złote GRAJ z ▶ ◀ przy zaznaczeniu.

## 0.4.4 (2026-12-17)

- **Poprawka: akordy z jedną trzymaną nutą.** W akordzie, w którym tylko część nut ma ogon (np. czerwona bez ogona + niebieska z długim ogonem), puszczenie czerwonego progu zrywało też ogon niebieskiej. Teraz trzeba trzymać tylko progi nut, których ogon jeszcze trwa; w akordach z ogonami różnej długości próg skończonego ogona można puścić.

## 0.4.3 (2026-12-17)

- **Nowy wygląd okienka KTO GRA?** (według makiety autora, ramka bez zmian): każdy wiersz to mały panel, nazwa po lewej, wartość po prawej w okienku stałej szerokości, wyśrodkowana, pikselową czcionką Jersey 10, z ikonką (klawiatura albo pad, strum albo bez strumu, ptaszek albo krzyżyk); bez strzałek (← → zmienia wartość). Tytuł i GRAJ złote z poświatą, przy tytule świecące linie.
- **Pasek publiczności ma zaokrąglone końce i jest krótszy.**

## 0.4.2 (2026-12-17)

- **Pasek publiczności leży wzdłuż prawej krawędzi toru**, w perspektywie toru, więc idzie za torem przy każdej szerokości, skali i układzie w grze wieloosobowej. Od pomarańczowego do zielonego, gdy publiczność się rozkręca, czerwony i pulsuje, gdy się nudzi.
- **Ekran PRZEGRANA z ikoną** (połamana gitara autora) nad ramką.
- **Gra wieloosobowa:** dół ekranu pod torami ma kolor toru, więc publiczność już pod nimi nie prześwituje.
- **KTO GRA? w dwóch kolumnach:** nazwy po lewej zwykłą czcionką, wartości po prawej pikselową czcionką i innym kolorem.
- **Poprawka:** gra wieloosobowa z utworem, który chwilę wcześniej był ćwiczony, startowała z fragmentem i tempem z ćwiczeń; teraz utwór wczytuje się od nowa, od początku i w normalnym tempie.

## 0.4.1 (2026-12-17)

- **Pasek publiczności i przegrana.** Pionowy pasek przy torze rośnie przy trafieniach i spada przy pudłach; gdy zrobi się czerwony, publiczność stoi, a przy zerze utwór jest przegrany: ekran PRZEGRANA mówi, kiedy to się stało, i daje JESZCZE RAZ, ĆWICZ TEN FRAGMENT (sekcja, w której przegrałeś) i WYJDŹ. Przegrana jest domyślnie włączona, ale wyrozumiała: od startu trzeba ok. 20 pudeł z rzędu, a trafianie dwóch nut z trzech utrzymuje pasek. Przegrany utwór się nie zapisuje.
- **Przełącznik PRZEGRANA zawsze pod ręką**: wiersz w okienku KTO GRA?, pamiętany w profilu gracza; w grze wieloosobowej ustawienie dla całej gry w lobby, obok rywalizacji / kooperacji.
- **Kooperacja:** gracz z pustym paskiem odpada (ciemny tor, ODPADŁ) i wraca, gdy inny gracz włączy Ultra; zespół przegrywa dopiero, gdy odpadną wszyscy. **Rywalizacja:** gracz, który odpadł, nie wraca, reszta gra dalej, a na wynikach jest na końcu bez miejsca.
- W ćwiczeniach nie da się przegrać. Nowa sekcja o pasku publiczności w JAK GRAĆ.

## 0.4.0 (2026-12-16)

Wydanie klubowe. Wszystko od 0.3.41 (0.3.42–0.3.60) w jednym miejscu:

- **Żywa scena w klubie, nowe domyślne tło.** Ilustrowany klub (grafika z Gemini, powiększona) z zespołem animowanym w Wan 2.2: gitarzysta, wokalista, basista i perkusista, każdy w zamkniętej pętli 40 klatek, która idzie w tempie utworu (jedna pętla = 8 bitów). Przed sceną publiczność z 20 różnych osób widzianych od tyłu, każda z własną animacją z 32 klatek; im lepiej grasz, tym więcej z nich wiwatuje i skacze. Snopy światła w kolorach nut, w Ultra wszystko na niebiesko, szerokie ekrany pokazują całą salę z balkonami.
- **KLUB DYNAMICZNIE** (domyślnie dla wszystkich): w menu pusta sala z samym gitarzystą, w grze cały zespół i publiczność. W Ustawienia → Tło są też PUSTY KLUB, KLUB, dawna pikselowa SCENA i CIEMNE.
- **Teledyski** (`video.webm` / `.mp4` w folderze utworu albo .sng, `video_start_time` z song.ini) lecą bez dźwięku na ekranie LED klubu, równo z utworem; ustawienie TELEDYSKI je wyłącza.
- **Chart Forge 1.0.0**, osobna aplikacja na Windows, która zapisuje wygenerowane poziomy Trudny / Średni / Łatwy do plików `notes.mid`, `notes.chart` i `.sng`, więc działają też w Clone Hero i YARG.
- Szerokość toru: domyślna to dawne 80%, pokazywane jako 100%.
- HUD: licznik combo stoi pod mnożnikiem.
- README, ekran Informacje i wszystkie zrzuty ekranu zaktualizowane.

## 0.3.60 (2026-12-16)

- HUD: licznik combo stoi teraz zaraz pod mnożnikiem w lewym górnym rogu.

## 0.3.59 (2026-12-16)

- Scena KLUB: wokalista (ze statywem) i perkusista (z całym zestawem) nie podskakują już na bit; ruszają się tylko w animacji.

## 0.3.58 (2026-12-16)

- Tło KLUB NA ŻYWO nazywa się teraz KLUB DYNAMICZNIE.
- Publiczność: ta sama osoba nie stoi już obok siebie. Na każde miejsce trafia osoba, której najbliższy sobowtór (w tym rzędzie i w sąsiednich) jest najdalej; w rzędzie powtarza się dopiero co 8–20 miejsc.

## 0.3.57 (2026-12-16)

- Nowe domyślne tło KLUB NA ŻYWO (dla wszystkich, raz): w menu pusta sala z gitarzystą, w grze cały zespół i publiczność. PUSTY KLUB i KLUB dalej do wyboru.
- Płynniejsza publiczność: 32 klatki na osobę zamiast 16, z tych samych filmów.

## 0.3.56 (2026-12-16)

- Scena KLUB: nowa publiczność z 20 pojedynczych osób od tyłu (wszyscy patrzą na scenę), każda animowana w Wan 2.2 i ustawiona w rzędach z głębią, losowym odbiciem i własnym miejscem w pętli. Im większy zapał, tym więcej ludzi szaleje z rękami w górze; reszta stoi i się kołysze.
- `tools/wan_band.py crowd-*`: wycinanie osób z grafik Gemini, kolejka ComfyUI i arkusze osób. Dawne pasy publiczności usunięte.

## 0.3.55 (2026-12-16)

- Scena KLUB: basista odsunięty od perkusisty i stoi przed talerzami (wcześniej gryf chował się za talerzem).

## 0.3.54 (2026-12-16)

- Scena KLUB: cały zespół animowany w Wan 2.2 (pierwsza i ostatnia klatka = postać z Gemini, więc pętla domyka się płynnie): gitarzysta, wokalista, basista i perkusista, po 40 klatek. Szkieletowy wokalista usunięty.
- Nowe narzędzie `tools/wan_band.py`: klatki startowe na zielonym tle, kolejka ComfyUI i arkusze z wygenerowanych klatek.

## 0.3.53 (2026-12-16)

- PUSTY KLUB: na scenie zostaje teraz gitarzysta z czarną gitarą (w 0.3.52 omyłkowo został basista).

## 0.3.52 (2026-12-16)

- Nowe domyślne tło PUSTY KLUB: scena KLUB z lampami i ekranem LED, ale bez publiczności i tylko z basistą, stojącym w miejscu wokalisty. Zapisane ustawienia przełączają się na nie raz; KLUB, SCENA i CIEMNE zostają do wyboru w ustawieniach.

## 0.3.51 (2026-12-16)

- Tło KLUB: wokalista animowany szkieletem zamiast podmiany klatek: ugięcie kolan i przechył, kiwanie głową i wolna ręka gestykulująca do publiczności, wszystko w rytm utworu. Bez kabla mikrofonu.
- Tło KLUB: podłoga sceny znów jak w oryginalnej grafice (usunięte rozciągnięte deski przy krawędzi z 0.3.47).

## 0.3.50 (2026-12-16)

- Tło KLUB: usunięta cienka ciemna linia nad publicznością i muzykami. Klatki w arkuszach mają teraz przezroczysty odstęp, a klatki publiczności są cięte po ich rzeczywistych krawędziach.

## 0.3.49 (2026-12-16)

- Nowa osobna aplikacja **Ultra Hero Chart Forge** (Windows, własne wydanie, wersja 1.0.0): wybierasz folder biblioteki, a ona sprawdza, którym instrumentom brakuje poziomów Trudny / Średni / Łatwy, i dopisuje je do chartów (`notes.mid`, `notes.chart`, `.sng`) według tych samych zasad co gra. Zapis do nowego folderu (domyślnie, tylko zmienione utwory) albo podmiana oryginałów z opcjonalną kopią `.bak`; każdy zapisany plik jest odczytywany ponownie i sprawdzany.

## 0.3.48 (2026-12-16)

- Teledyski lecą teraz na ekranie LED sceny KLUB zamiast na całym tle, i tylko przy tle KLUB. Ustawienie nazywa się TELEDYSKI (wyłączone = teledyski nigdy się nie odtwarzają).

## 0.3.47 (2026-12-16)

- KLUB jest domyślnym tłem (w zapisanych ustawieniach włączony raz); opcja sceny statycznej usunięta (zostają KLUB, SCENA, CIEMNE).
- Teledyski: teledysk utworu (`video.webm` / `.mp4` w folderze lub .sng, początek z `video_start_time` w song.ini) leci w tle za torem bez dźwięku, zgrany z muzyką, staje w pauzie; na ultrawide po bokach zostaje scena. Nowe ustawienie TELEDYSK W TLE (domyślnie włączone).
- Szerokość toru: domyślnie dawne 80% dla wszystkich (raz także w zapisanych ustawieniach i u graczy), pokazywane jako 100%; skala 80%, 90%, 100%, 110%, 120%.
- Tło KLUB: podłoga sceny sięga niżej, więc ciemna krawędź podestu nie prześwituje już między głowami publiczności.

## 0.3.46 (2026-12-16)

- Tło KLUB (TEST): usunięte kable od mikrofonu wokalisty i od gitary basisty, bo na pustej scenie nie miały być do czego podłączone.

## 0.3.45 (2026-12-16)

- Tło KLUB (TEST): nowa pusta scena bez mikrofonów, odsłuchów i kabli na podłodze, więc zespół nie stoi już na sprzęcie.

## 0.3.44 (2026-12-16)

- Tło KLUB (TEST): nowe grafiki z prawdziwą przezroczystością i dużo większą liczbą klatek (gitarzysta 32, wokalista, basista i perkusista po 24, publiczność 5). Animacja idzie w tempie utworu: cała pętla muzyków trwa 8 bitów, publiczność zmienia pozę raz na bit (wolniej niż wcześniej). W Ultra snopy reflektorów robią się niebieskie, a cała scena lekko niebieska.

## 0.3.43 (2026-12-16)

- Tło KLUB (TEST): płynniejsza i szybsza animacja (muzycy 4 klatki na bit zamiast 2, publiczność zmienia pozę co pół bitu, klatki przenikają się, muzycy kiwają się i kołyszą w rytm, publiczność podskakuje płynnie); dokładniejsze wycięcie postaci bez różowych obwódek; bez ludzi na balkonach (byli odwróceni w złą stronę).

## 0.3.42 (2026-12-16)

- Nowa opcja tła KLUB (TEST) w Ustawienia → Tło: scena klubowa z grafik autora (rysowana gładko w rozdzielczości ekranu, pod torem). Muzycy i publiczność ruszają się w bitach utworu, publiczność skacze mocniej przy dobrym combo, snopy z reflektorów w kolorach nut (w Ultra niebieskie) i ekran LED pulsują z muzyką. Na szerokich ekranach widać balkony z ludźmi; dawna scena zostaje do wyboru.

## 0.3.41 (2026-12-16)

- Ekran Informacje: opisuje to, co doszło po 0.3.0 (ćwiczenia i karaoke, biblioteka z ulubionymi i sortowaniem, partia klawiszy, kalibracja obrazu, gitary Xbox One w aplikacji).

## 0.3.40 (2026-12-16)

- Lista utworów: najlepszy wynik Ultra (ranga S z 5 gwiazdkami) ma niebieskie S jak gwiazdki Ultra, a zaznaczony utwór z takim wynikiem niebieską ramkę. Ranga A jest żółta jak gwiazdki.

## 0.3.39 (2026-12-16)

- Poprawka: utwór mógł zacząć się z nutami metronomu zamiast własnymi. Podgląd utworu albo muzyka w menu zwalniały dane utworu, gdy gra jeszcze go wczytywała, więc był dźwięk, ale nie było nut. Wczytywany utwór nie jest już zwalniany, a gdyby nut i tak zabrakło, gra wczytuje je jeszcze raz przed startem.
- /stats, Wyniki: tabela mieści się bez przewijania w poziomie (data i godzina w dwóch liniach, partia z ikonkami „czym”, ranga z gwiazdkami, mniejszy tekst).

## 0.3.38 (2026-12-16)

- „Naciśnij dowolny klawisz” na padzie lub gitarze tylko odsłania menu główne. Wcześniej przycisk wybierał też GRAJ SOLO ze schowanego menu i gra przeskakiwała od razu do wyboru utworu.

## 0.3.37 (2026-12-16)

- SZEROKOŚĆ TORU jest ustawieniem gracza (każdy profil ma swoją), jak prędkość nut.
- Dźwięk pudła jest dużo głośniejszy (miał ok. −31 dB i ginął pod muzyką). Gra przy każdym utworze; tylko wyciszanie partii przy pudle wymaga osobnej ścieżki gitary.

## 0.3.36 (2026-12-16)

- Nowe grafiki nut (zwykłe, HOPO, TAP) narysowane pod kątem kamery gry; nuty nie są już spłaszczane z odległością, więc mają bryłę na całym torze.
- Ustawienia: SZEROKOŚĆ TORU (60–100%) zmniejsza tor w grze solo, bliżej tego, co znasz z innych gier; linia krążków zostaje na miejscu.

## 0.3.35 (2026-12-16)

- Podpowiedzi mają pikselowe ikonki zamiast nazw przycisków: progi i strum gitary, krzyżak, A/B/X/Y, LB i View na padzie.
- Wybór utworu: w panelu partii żółty próg (pad Y, klawiatura Del) przełącza poziom w kółko, więc na gitarze nie trzeba krzyżaka. Utwory bez wyniku mają samo serduszko przy prawej krawędzi.
- Kalibracja: na gitarze progi działają po wyniku jako ZAPISZ / POWTÓRZ / ANULUJ (wcześniej próg brał się za nutę). W kalibracji obrazu ramka z opisem jest u góry i nie zasłania toru.
- /stats, zakładka Wyniki: najdłuższe combo, liczba pudeł i pasek sekcji (klik pokazuje, gdzie były pudła), jak w Najlepszych wynikach.

## 0.3.34 (2026-12-16)

- Nowe grafiki od autora dla krążków progów (pierścień, wciśnięty, rozbłysk trafienia) i nut HOPO (jaśniejszy komplet zamiast rozbielania zwykłych nut), w grze i w JAK GRAĆ.

## 0.3.33 (2026-12-16)

- Nowe grafiki nut od autora: gładkie, w wyższej rozdzielczości (zwykłe, z gwiazdką, TAP z czarnym środkiem i TAP z gwiazdką), w grze i w JAK GRAĆ.

## 0.3.32 (2026-12-16)

- Nuty: TAP ma teraz czarny środek (także wersje z gwiazdką), więc łatwo go odróżnić od HOPO; JAK GRAĆ pokazuje nowe ikony.
- Whammy: na nucie z gwiazdką ogon robi się niebieski jak Ultra, a whammy zawsze zmienia dźwięk partii (wygięcie wysokości z lekkim vibrato, bez rozjazdu z muzyką).
- Pudła: krótki dźwięk stłumionej struny (ustawienie DŹWIĘK PUDŁA), czerwony błysk linii krążków i krawędzi toru oraz wibracja pada (do wyłączenia w profilu sterowania: WIBRACJA PADA PRZY PUDLE).
- W grze pasek z czasem do końca utworu (w ćwiczeniach: do końca fragmentu).
- Kalibracja obrazu: ustawienie KALIBRACJA OBRAZU z AUTO (uderzenia w nuty metronomu na torze) przesuwa nuty względem muzyki, nie zmieniając ocen.
- Wybór utworu: pamięta ostatni utwór i sortowanie/filtr (np. ulubione) dla każdego gracza zamiast losować. Utwory są pogrupowane (litera, okres, liczba gier, trudność), PgUp/PgDn (pad: LB, gitara: pomarańczowy próg + góra/dół) skacze do następnej grupy. Przytrzymanie góra/dół przewija dalej i przyspiesza (także strumem gitary).
- Lista utworów: gwiazdki pokazują Twój najlepszy wynik w utworze; 5 gwiazdek z celnością od 98% świeci kolorem Ultra. Trudność utworu to pasek obok szczegółów.
- Podpowiedzi pokazują kolory progów, gdy grasz gitarą. Niejasna podpowiedź „Del/Y usuń zapisany” jest tylko przy utworach zapisanych w przeglądarce.
- Tekst piosenki: znaczniki formatowania w chartach (`<b>`, `<i>`, `<color=…>`, np. „Elevator Operator”) nie wyświetlają się już jako tekst; kolorowe słowa mają swój kolor.
- /stats: nowa zakładka Wyniki (każda ukończona gra, najnowsze na górze, szukanie i strony, bez usuwania); kafelek „Rozegranych gier” do niej prowadzi.
- Aplikacja na komputer: WYJDŹ Z GRY w menu głównym, F5 odświeża, okno nie jest dławione w tle; po powrocie do gry dźwięk wznawia się sam.

## 0.3.31 (2026-12-13)

- Aplikacja na komputer: gitary Xbox One (Rock Band 4, np. PDP Jaguar przez adapter Xbox). Windows daje je tylko aktywnemu oknu przez GameInput, więc przeglądarki ich nie widzą; aplikacja czyta je małym modułem natywnym (`native/gameinput`), a gra widzi standardowy pad „Rock Band 4 Guitar”: progi (górne i dolne), strum, krzyżak, Menu/View, whammy i przechył. Ustawienie: kreator gitary w profilu sterowania.
- Aplikacja na komputer: nowy wiersz SERWER GRY. Aplikacja gra z tego komputera (jak dotąd) albo łączy się z serwerem gry, np. domowym, ze wspólnymi utworami, profilami i wynikami. Gdy zapisany serwer nie odpowiada, startuje lokalnie i o tym mówi.

## 0.3.30 (2026-12-12)

- Szybszy start biblioteki: utwory z plików ZIP też trafiają do wspólnego indeksu, więc ZIP-y nie są już pobierane i rozpakowywane przy każdym starcie (dwa ZIP-y zajmowały ~25 s). Skan biblioteki serwera nie czeka już na pobranie wbudowanych utworów (~13 MB audio). Pomiar na pełnej bibliotece: nowa przeglądarka ma listę po ~1,8 s.

## 0.3.29 (2026-12-11)

- Lista profili sterowania w ustawieniach nie ma już kolumny trybu gry (tryb wybiera się w okienku „Kto gra?”).

## 0.3.28 (2026-12-11)

- Trybu gry (same progi / ze strumem) nie da się już zmienić w Ustawienia → Sterowanie, także z pauzy w trakcie utworu. Wybiera się go tylko w okienku „Kto gra?” przed utworem (i dla każdego gracza w lobby gry wieloosobowej). Przywracanie domyślnych i kreator gitary też już nie zmieniają trybu.

## 0.3.27 (2026-12-11)

- Nakładka F3: historia ostatnich 8 zdarzeń w grze (czas utworu, odchyłka od zegara klatki, akcja, przycisk, wciśnięte progi, wynik oceny) i przyciski strumu pada, których gra naprawdę używa. W pauzie historia stoi: po nieudanym strumie Start i zrzut ekranu.

## 0.3.26 (2026-12-11)

- Diagnostyka wejścia w nakładce F3: bieżący profil sterowania i tryb, ostatnie zdarzenie gry (akcja, urządzenie, przycisk, ile temu), wciśnięte progi, opóźnienie znacznika czasu pada i co ocena zrobiła z ostatnim uderzeniem. Do szukania błędu: strum na padzie nie łapie.

## 0.3.25 (2026-12-11)

- Odliczanie do następnych nut przy długich przerwach pikselową czcionką (Jersey 10), jak inne liczniki w HUD.

## 0.3.24 (2026-12-11)

- Wspólny indeks biblioteki w bazie serwera: po skanie gra zapisuje opisy utworów (`/api/library/index`, zalogowany profil, tylko pliki z folderu utworów), a każde kolejne urządzenie bierze je stąd zamiast czytać chart z każdego pliku. Nowe urządzenie lub przeglądarka ma bibliotekę gotową po ok. sekundzie; czytane są tylko nowe albo zmienione pliki.
- Partia klawiszy: `[*Keyboard]` w .chart i `PART KEYS` w .mid gra się jak gitarą (5 torów); osobna ścieżka `keys` wycisza się przy pudle; widać ją w panelu utworu, w „Teraz gra”, w /admin i w CSV (poziomy i ścieżka).
- Wersja opisu w skanie (`SCAN_VERSION`): starsza pamięć skanu jest czytana jeszcze raz, więc klawisze pojawią się też w utworach, które już są w bibliotece.

## 0.3.23 (2026-12-11)

- README (PL i EN): stopka z menu głównego pod logo, z wersją z repozytorium; `npm version` aktualizuje ją sam (`tools/readme-version.mjs`).

## 0.3.22 (2026-12-11)

- Biblioteka w /admin: filtry cech z negacją (osobna ścieżka gitary/basu, karaoke, bas, rytmiczna, perkusja, klawisze, 4 poziomy gitary, okładka): jedno kliknięcie „ma”, drugie „nie ma”. Strony po 50 utworów.
- Biblioteka w /admin: eksport przefiltrowanej listy do CSV (średnik, UTF-8 z BOM dla Excela): partie, poziomy w charcie, trudność, osobne ścieżki, karaoke, ścieżki audio, rozmiar, plik.
- Serwer czyta, jakie poziomy trudności ma każda partia w charcie (sekcje .chart, zakresy nut .mid); w /admin jako E M H X przy partii.
- „Teraz gra”: gra zgłasza koniec utworu (wyniki, wyjście, zamknięcie karty); na /stats kafelek „Teraz gra” (drugi, zamiast wyników kooperacji) i lista na żywo w zakładce Gracze.
- Przegląd /stats: Rangi, Poziomy trudności i Tryby gry w drugim rzędzie; „Gry dziennie” wypełnia kartę.
- Lista utworów: delikatny kontur serduszka przy utworach spoza ulubionych, żeby było widać, że można je kliknąć.

## 0.3.21 (2026-12-11)

- Panel utworu: środkowa część (najlepszy wynik, rekord serwera, długość, album, charter) przewija się z małym paskiem, gdy się nie mieści, więc tytuł i wyjaśnienia na dole stoją na miejscu.

## 0.3.20 (2026-12-11)

- Wybór utworu: tytuł utworu w panelu nie jest już ucięty od dołu.

## 0.3.19 (2026-12-11)

- Okna ekranu wyników w stylu ramki menu głównego (cienka fioletowa ramka z poświatą); belka z tytułem zostaje.

## 0.3.18 (2026-12-11)

- Ramki menu wracają do poprzedniego wyglądu (pikselowa ramka z 0.3.17 wycofana).

## 0.3.17 (2026-12-11)

- Licznik solówki pikselową czcionką (schowany w pauzie).
- Menu główne: tytuł grającej muzyki ma stałą szerokość i za długi powoli przewija się w tę i z powrotem; nutka stoi zawsze z przodu.
- Ramki menu (główne, pauza i pozostałe) to pikselowa ramka z ekranu wyników.

## 0.3.16 (2026-12-11)

- Ekran wyników: bieżący wynik znów jest wyróżniony w tabeli najlepszych graczy (serwer zapisuje własny czas, więc dopasowanie po dokładnym czasie zawodziło); dopisek wyjaśnia, kiedy wynik się nie zapisuje (metronom to utwór testowy, wynik 0).
- Pikselowa czcionka liczników trafień w grze i pustych list najlepszych wyników.

## 0.3.15 (2026-12-11)

- Tytuł utworu w panelu wyboru i pozycje menu głównego wracają do poprzedniej czcionki (New Rocker).

## 0.3.14 (2026-12-11)

- Podpowiedzi w grze i tytuł utworu na starcie stoją z boku toru (po prawej), w grze wieloosobowej między torami.
- Ekran wyników: ramki okien czyste ze wszystkich stron, nic nie wystaje z belki tytułu.
- Wybór utworu: mniejsza ikona sortowania (do wysokości liter), pikselowa czcionka partii, trudności, najlepszego wyniku, rekordu serwera, długości i tytułu utworu; gwiazdki trudności wyśrodkowane z napisem.
- Pozycje menu głównego pikselową czcionką (do oceny autora).

## 0.3.13 (2026-12-11)

- Podpowiedź w grze (pokazuje się, gdy nikt nie gra) stoi niżej, na torze, w pikselowej ramce.

## 0.3.12 (2026-12-11)

- Poprawki ekranu wyników: bez napisu „OCENA: X” nad odznaką, czyste ramki okien i belka tytułu (usunięte resztki makiety), pikselowa czcionka na zakładkach i nickach.
- Licznik solówki stoi trochę niżej, z dala od nazwy sekcji.

## 0.3.11 (2026-12-11)

- Nowy ekran wyników według makiety autora: tytuł utworu na belce, ranga na odznace ze skrzydłami i dwa okna obok siebie (wynik z kafelkami i paskami ocen po lewej, najlepsi gracze albo twoje wyniki po prawej, z pucharami dla pierwszej trójki). Ramki okien, belka i puchary są wycięte z makiety.
- Nazwa sekcji w grze ma własną pikselową ramkę, jak pasek karaoke.
- Pauza jest zawsze na wierzchu: w pauzie karaoke i nazwa sekcji znikają.

## 0.3.10 (2026-12-11)

- Wybór utworu: pikselowy mikrofon przy wykonawcy i wyjaśnienie na dole panelu, gdy utwór ma tekst do karaoke.
- /admin → Biblioteka: okładka po lewej przy każdym utworze, do tego album, rok, gatunek i długość, partie w charcie (te do zagrania wyróżnione, z gwiazdkami trudności i głośnikiem przy osobnej ścieżce), znacznik Karaoke i lista ścieżek audio.

## 0.3.9 (2026-12-11)

- Karaoke: gdy chart ma tekst (zdarzenia lyric/phrase w .chart albo ścieżka PART VOCALS w .mid), w grze solo u góry ekranu jest bieżąca linijka, słowa robią się złote w rytmie śpiewu, następna linijka mniejsza pod spodem. Bez punktacji. KARAOKE w ustawieniach, domyślnie włączone.

## 0.3.8 (2026-12-11)

- Panel utworu: pikselowy głośnik przy partii, która ma osobną ścieżkę audio (np. guitar.ogg); tylko takie partie wyciszają się przy pudle. Jego wyjaśnienie i notka o poziomie wygenerowanym przez grę są teraz pikselową czcionką na samym dole panelu, pod długością utworu.

## 0.3.7 (2026-12-11)

- Trafienia w sekcjach zapisują się przy każdym wyniku w bazie serwera (kolumna sections; dawne wyniki ich nie mają). Gra nie pokazuje ich w swoich tabelach; na /stats → Najlepsze wyniki jest kolumna Sekcje z paskiem komórek (jaśniej = więcej trafień, podpowiedź z liczbami), a kliknięcie rozwija listę: nazwa, pasek, procent, trafienia i pudła, najsłabsza wyróżniona.
- Długie tytuły na liście utworów i w panelu podglądu przesuwają się powoli w tę i z powrotem, gdy się nie mieszczą.

## 0.3.6 (2026-12-11)

- Wiersze listy utworów: serduszko z lewej, potem ranga, gwiazdki trudności z prawej (stałe miejsca jak dotąd).

## 0.3.5 (2026-12-11)

- Wyniki z podziałem na sekcje: ekran wyników ma zakładki WYNIK i SEKCJE (← →). W SEKCJACH jest każda sekcja chartu (albo części po ok. 20 s) z procentem trafień, paskiem i liczbą pudeł; najsłabsza jest oznaczona i zaznaczona. Enter (albo kliknięcie) od razu ćwiczy zaznaczoną sekcję w ostatnim tempie ćwiczeń.
- Przycisk sortowania ma ikonkę i napis na środku.

## 0.3.4 (2026-12-11)

- Wybór utworu: szukajka ma stały rozmiar przy zmianie zaznaczonego utworu (licznik utworów ma stałą szerokość).
- Przycisk sortowania ma pikselową ikonkę autora.

## 0.3.3 (2026-12-11)

- Tryb ćwiczeń: przycisk ĆWICZ obok GRAJ w wyborze utworu. Wybór fragmentu od sekcji do sekcji (utwory bez sekcji dzielą się na części po ok. 20 s) i tempa 100 / 90 / 75 / 60 / 50%; wolniejsze tempo zachowuje wysokość dźwięku (własne rozciąganie w osobnym wątku, bez nowych bibliotek). Fragment gra w pętli z 3-sekundowym rozbiegiem; wyniki z ćwiczeń się nie zapisują i nie liczą jako gry.
- W pauzie podczas ćwiczeń: ZMIEŃ ĆWICZENIE (fragment i tempo bez wracania do listy).

## 0.3.2 (2026-12-11)

- Wybór utworu: Tab (pad X) otwiera menu sortowania na środku ekranu (strzałki i Enter, jak inne menu); nowa kolejność zaczyna się od góry listy. Przycisk sortowania ma stałą szerokość i pikselową czcionkę.
- Ulubione mają pikselowe serduszko autora i przełącza się je klawiszem F4 (pad View); klawisz można zmienić w ustawieniach (ULUBIONY UTWÓR (KLAWISZ)). Utwory spoza ulubionych nie mają żadnej ikonki.
- Gwiazdki trudności, ranga i serduszko mają stałe miejsca w wierszu.
- Home i End skaczą na początek i koniec listy.

## 0.3.1 (2026-12-11)

- Wybór utworu: lista rysuje tylko widoczne wiersze, więc zostaje płynna przy tysiącach utworów.
- Ulubione: Tab (pad X) przy utworze albo kliknięcie gwiazdki; ulubione należą do profilu domyślnego na urządzeniu (bez zalogowanych do przeglądarki).
- Sortowanie: Shift+Tab (pad View) albo przycisk obok szukania przełącza: wykonawca, tytuł, ostatnio grane, najczęściej grane, ostatnio dodane, trudność i tylko ulubione; wybór jest zapamiętany. Zaznaczony utwór zostaje zaznaczony po zmianie kolejności.

## 0.3.0 (2026-12-10)

Wydanie zbierające 0.2.1–0.2.25:

- **Kreator gitary USB** w edycji profilu sterowania: prosi po kolei o każdy próg, strum, whammy, Ultra (przechył albo przycisk) i Start i sam rozpoznaje przyciski, osie i przełącznik kierunków.
- **Ustawienia graczy na serwerze:** profile sterowania, prędkość nut, tryb dla daltonistów, automatyczne Ultra, wyciszanie przy pudle i kalibracja (osobno dla urządzenia) należą do profilu gracza; goście pożyczają profil sterowania gracza.
- **Baza SQLite** na profile, wyniki, ustawienia i dziennik zdarzeń (dawny plik JSON wczytuje się sam). **Każdy wynik zostaje** i pokazuje pikselowymi ikonkami, czym grano (klawiatura, pad, gitara) i czy ze strumem.
- **Strona `/stats`** (publiczna: wykresy, gracze, każdy wynik) i **panel `/admin`** w przeglądarce (dziennik z filtrami, profile, wyniki, biblioteka utworów z wgrywaniem i koszem, kopia bazy).
- **Dymki na żywo** w grze, gdy ktoś się zaloguje, założy profil albo zacznie utwór; **dziennik zdarzeń** w panelu administratora w grze, razem z problemami biblioteki.
- Domyślne profile sterowania: Klawiatura 2 po prawej stronie, „Pad XBOX” i „Pad XBOX - A w środku”; wyciszanie przy pudle (domyślnie włączone); interfejs korzysta z wysokości ekranów 16:10 i 4:3; tytuł muzyki z menu w rogu; skrót pełnego ekranu na Macu; wiele poprawek interfejsu.
- Sprawdzone w Edge 158 i Firefoksie 162 (menu, gra solo i wieloosobowa, najlepsze wyniki z ikonkami, /stats) oraz w aplikacji przenośnej.

## 0.2.25 (2026-12-10)

- Menu główne: podpowiedzi skrótów zostają w prawym górnym rogu także przy wyciszeniu; znaczek „dźwięk wył. (F8)” rysuje się pod nimi.

## 0.2.24 (2026-12-10)

- Menu główne: utwór grający jako muzyka w menu jest w lewym górnym rogu (tytuł · wykonawca, z pikselową nutką), tym samym drobnym stylem co skróty po prawej. Znika, gdy muzyka cichnie.

## 0.2.23 (2026-12-10)

- Każdy wynik zapisuje teraz, czym grano (klawiatura, pad albo gitara) i w jakim trybie (ze strumem albo bez). Urządzenie to to, którego gracz naprawdę używał w utworze; pad liczy się jako gitara, gdy przeglądarka zgłasza gitarę albo profil sterowania pochodzi z kreatora gitary.
- Małe pikselowe ikonki pokazują to przy każdym wyniku: w najlepszych wynikach w grze (teraz z wszystkimi wynikami partii), w kooperacji, na ekranie wyników, na /stats (najlepsze wyniki i kooperacja, która pokazuje teraz każdy wynik drużyny) i w /admin.
- Dawne wyniki liczą się jako klawiatura bez strumu.

## 0.2.22 (2026-12-10)

- Każdy wynik zostaje na zawsze: nie ma już limitu 5 na gracza i partię (ani 10 drużyn kooperacji na utwór). Najlepsze wyniki w grze i na /stats pokazują każde podejście, posortowane, nawet gdy jeden gracz gra utwór setny raz.
- „Zagraj ponownie” z pauzy i z ekranu wyników liczy się teraz jako rozpoczęta gra (dymki na żywo, dziennik, gry w /stats), tak jak start z wyboru utworu.
- /stats: nowy kafel „Wyników” (wszystkie ukończone gry) obok rekordów; rangi i poziomy liczą wszystkie ukończone gry; w tabeli graczy kolumny Rozpoczęte i Ukończone.

## 0.2.21 (2026-12-10)

- Wybór utworu: postęp skanu biblioteki („Czytam utwory… n / wszystkie”) pokazuje się w pikselowej ramce na środku ekranu zamiast w rzędzie przycisków, więc przyciski już się nie przesuwają ani nie zmieniają kształtu w trakcie skanu.
- Wyciszanie przy pudle jest teraz domyślnie włączone, także u graczy i w przeglądarkach z wcześniej zapisanymi ustawieniami.

## 0.2.20 (2026-12-10)

- /stats podzielone na zakładki jak w panelu administratora: Przegląd (kafle i wykresy, mieści się na jednym ekranie), Gracze (gracze, kooperacja, ostatnio grane) i Najlepsze wyniki. Stan „na żywo” jest w wierszu zakładek; zakładki mają własne adresy (#players, #scores).

## 0.2.19 (2026-12-10)

- /admin: nowa zakładka Biblioteka ze wszystkimi utworami z folderu serwera (tytuł, wykonawca, charter, plik, gry, rozmiar), szukaniem, filtrami i sortowaniem. Utwór można ukryć przed grą bez ruszania plików, wgrać (.sng, .zip albo cały folder utworu, w kawałkach, bez nadpisywania) i usunąć do kosza w folderze utworów, z przywracaniem i opróżnianiem kosza. Wgrywanie i usuwanie wymagają zapisu do folderu utworów; ukrywanie działa zawsze. Wszystkie działania trafiają do dziennika.
- /stats i /admin: wszystko 1,5× większe, karty w rzędzie równo wyrównane, większe logo przy logowaniu do panelu.

## 0.2.18 (2026-12-10)

- Nowa **strona statystyk `/stats`** (publiczna): gry dziennie, najczęściej grane utwory, rangi rekordów, poziomy i tryby gry, tabela graczy z sortowaniem, najlepsze wyniki każdej partii z szukaniem, drużyny kooperacji i ostatnio grane utwory. Odświeża się na żywo. Bez danych wrażliwych: bez sesji, ustawień i nieudanych logowań.
- Nowa **strona administratora `/admin`** w przeglądarce (to samo hasło co w panelu w grze): przegląd z wykresami i stanem serwera, dziennik zdarzeń z filtrami (rodzaj, gracz, tekst, daty), profile (szczegóły, nowe hasło, wylogowanie wszędzie, reset ustawień, usunięcie, nowy profil), wszystkie zapisane wyniki z usuwaniem pojedynczych, problemy w bibliotece i pobranie kopii bazy.
- Nowe wpisy dziennika dla działań administratora: usunięty wynik, reset ustawień, wylogowanie wszędzie, pobrana kopia bazy (widać je też w dzienniku w grze).
- Poprawka: paczka aplikacji na komputer od 0.2.4 nie zawierała pliku dziennika zdarzeń serwera.

## 0.2.17 (2026-12-10)

- Nowa opcja WYCISZANIE PRZY PUDLE (dla gracza, domyślnie wyłączona): pudło albo overstrum wycisza ścieżkę twojego instrumentu (gitara, bas albo rytmiczna) do następnego trafienia, jak w grach na gitarę. Działa w utworach z osobnymi ścieżkami instrumentów.
- Powiadomienia na żywo w grze wieloosobowej: gdy dymki zasłaniałyby tor gracza, są małe i stoją u góry na środku, pod wynikami graczy. W pozostałych przypadkach (solo albo gdy nic nie zasłaniają) wyglądają jak dotąd.

## 0.2.16 (2026-12-10)

- Poprawka: „Jak grać” nie pokazywało przycisków na padzie, odkąd profile klawiatury w 0.2.15 straciły przyciski pada. Teraz pokazuje klawisze profilu pasującego do urządzenia, którym grasz.

## 0.2.15 (2026-12-10)

- Nowe domyślne profile sterowania: Klawiatura 1 i Klawiatura 2 mają tylko klawisze (bez przycisków pada). Klawiatura 2 przechodzi na prawą stronę: progi `.` `/` `Num 1` `Num 2` `Num 3`, strum `Num Enter` (w dół) / `Num 9` (w górę), Ultra `Num 0`, whammy prawy Shift. Pad 1 to teraz „Pad XBOX” (przyciski bez zmian), Pad 2 to „Pad XBOX - A w środku” (progi LT LB A RB RT). Zapisane profile, które miały jeszcze stare domyślne, przechodzą na nowe; zmienione ręcznie zostają.
- „Kto gra?” podsuwa profil pada, gdy grasz na padzie (a profil klawiatury na klawiaturze), jeśli ostatni nie pasuje.
- Sterowanie → czyje profile: informacja jest na dole okna, pikselową czcionką.

## 0.2.14 (2026-12-10)

- Ustawienia gracza są w jego profilu na serwerze (w bazie): profile sterowania, prędkość nut, tryb dla daltonistów, automatyczne Ultra i kalibracja (kalibracja osobno dla każdego urządzenia, bo zależy od głośników i ekranu). Gracz ma je na każdym urządzeniu po zalogowaniu; nowy gracz zaczyna od domyślnych. Głośności, pełny ekran, język, tło, muzyka w menu i powiadomienia zostają przy komputerze.
- „Kto gra?” i lobby gry wieloosobowej pokazują profile sterowania wybranego gracza; gość wybiera profil któregoś z zalogowanych graczy. Klawisz z profilu gracza w lobby dołącza właśnie tego gracza. W grze wieloosobowej każdy tor ma prędkość nut, tryb dla daltonistów, kalibrację i automatyczne Ultra swojego gracza.
- Ustawienia: wiersz GRACZ na górze wybiera, czyje ustawienia zmieniasz (zalogowani gracze albo goście na tej przeglądarce); STEROWANIE najpierw pyta, czyje profile otworzyć. Bez zalogowanych wszystko działa jak dotąd (ustawienia w przeglądarce).

## 0.2.13 (2026-12-10)

- Kreator gitary USB: Ustawienia → Sterowanie → profil → KREATOR GITARY USB prosi po kolei o pięć progów, strum w dół i w górę, whammy, Ultra (przechył albo przycisk Star Power) i Start, a sam rozpoznaje, co wysyła gitara: przycisk, oś (z kierunkiem i położeniem spoczynku) albo przełącznik kierunków zgłaszany jako jedna oś (częste w gitarach PS3/Wii i DirectInput). Whammy leżące na jednym końcu dostaje cały zakres ruchu. Enter pomija krok, Esc anuluje; na końcu zielony próg zapisuje, czerwony anuluje. Gitara ze strumem przełącza profil na tryb ze strumem. Sprawdzone na udawanej gitarze w przeglądarce, nie na prawdziwej.
- Poprawka: próg wciśnięty w chwili otwarcia kreatora nie zostaje w grze „wiszący”.

## 0.2.12 (2026-12-10)

- Problemy z biblioteką trafiają do dziennika administratora: gdy gra przy skanie folderu utworów serwera znajdzie plik, którego nie da się grać (np. bez partii gitary lub basu na 5 progów albo uszkodzony), zgłasza go, a dziennik pokazuje na pomarańczowo „Problem w bibliotece: plik: powód”. Każdy problem zapisuje się raz, nie przy każdym skanie. Gdy podczas skanu nikt nie jest zalogowany, zgłoszenie czeka na pierwsze logowanie. Serwer przyjmuje zgłoszenia tylko od zalogowanego profilu i tylko o plikach, które są w folderze utworów.

## 0.2.11 (2026-12-10)

- Poprawka: wybór utworu był pusty, gdy w bibliotece był utwór bez partii gitary lub basu na 5 progów (np. sama perkusja albo tylko gitara 6-progowa GHL). Takie utwory są teraz pomijane i widać je z powodem pod przyciskiem błędów; ich dawny skan jest czytany od nowa.

## 0.2.10 (2026-12-10)

- Ustawienia: lista opcji przewija się, gdy się nie mieści (16:9), z ciemnym paskiem jak inne listy; zaznaczona opcja jest zawsze widoczna.
- Najlepsze wyniki otwierają się domyślnie na WSZYSCY GRACZE (wcześniej zakładka wracała na MOJE, bo wyniki z serwera przychodziły chwilę później).
- Wybór utworu: pole szukania z fokusem jest trochę jaśniej fioletowe zamiast żółtego; GRAJ bez ikony trójkąta; przyciski na dole (skanuj bibliotekę serwera, dodaj pliki, dodaj folder) pikselową czcionką.
- Lobby gry wieloosobowej: tytuł utworu czcionką menu głównego (New Rocker), wykonawca dalej pikselowo.

## 0.2.9 (2026-12-10)

- Panel administratora: menu z pozycjami PROFILE (n), NOWY PROFIL, DZIENNIK ZDARZEŃ i WYLOGUJ. Lista profili wygląda jak dziennik zdarzeń (nick, kiedy założony, ostatnio widziany, partie z wynikiem). Enter na profilu otwiera jego opcje: ZMIEŃ HASŁO, USUŃ PROFIL, WRÓĆ (Del na liście też usuwa).
- Usunięcie profilu zostawia jego wyniki: zostają na listach najlepszych wyników pod dawnym nickiem. Na profil nie da się już zalogować, jego sesje wygasają, a nick jest wolny dla nowego profilu.

## 0.2.8 (2026-12-10)

- Poprawiony obraz Dockera: nie zawierał pliku `server/activity.mjs` (dziennik zdarzeń, od 0.2.4), więc serwer w Dockerze nie startował.

## 0.2.7 (2026-12-10)

- Serwer trzyma profile, sesje, wyniki, wyniki kooperacji i dziennik zdarzeń w bazie SQLite w jednym pliku (`ultrahero.db` w folderze danych), przez wbudowany w Node moduł `node:sqlite`, bez osobnego serwera bazy. Każda zmiana zapisuje się od razu i bezpiecznie; awaria nie zostawi w połowie zapisanego pliku.
- Przy pierwszym starcie serwer wczytuje dawny `ultrahero-data.json` i pliki dziennika do bazy, a stare pliki zostawia obok z dopiskiem `.imported`. Nic nie trzeba robić ręcznie.

## 0.2.6 (2026-12-10)

- Panel administratora (lista profili i dziennik zdarzeń) ma ciemny pasek przewijania jak listy utworów i wyników zamiast białego.

## 0.2.5 (2026-12-10)

- Dziennik zdarzeń nie ma już limitu: każde zdarzenie jest dopisywane jako jedna linia do pliku miesiąca (`logs/RRRR-MM.jsonl` obok pliku danych), nic nie jest usuwane. Panel administratora pokazuje go stronami po 50 wpisów (← → albo PgUp / PgDn: nowsze / starsze), z numerem strony i liczbą wszystkich wpisów. Plik dziennika z wersji 0.2.4 przenosi się sam.

## 0.2.4 (2026-12-10)

- **Dziennik zdarzeń** w panelu administratora (DZIENNIK ZDARZEŃ): logowania i nieudane logowania, nowe profile, wylogowania, rozpoczęte utwory (z graczami, utworem i trybem) oraz działania administratora, każde z datą i godziną, najnowsze na górze. Serwer trzyma 1000 ostatnich wpisów w `ultrahero-log.json` obok pliku danych; hasła nigdy nie trafiają do dziennika. Enter odświeża listę.

## 0.2.3 (2026-12-10)

- Na ekranach wyższych niż 16:9 środkowa zawartość (logo i menu, pauza, „Kto gra?”, profile, lobby, wyniki, napisy w grze przy torze) stoi na środku ekranu zamiast przy górnej krawędzi. Podpowiedzi, stopka i rogi zostają przy brzegach, ekrany z listami dalej korzystają z całej wysokości.
- Skrót pełnego ekranu na Macu ⌃⌘F w menu głównym jest narysowany pikselowymi znakami w stylu reszty podpowiedzi.

## 0.2.2 (2026-12-10)

- Na ekranach wyższych niż 16:9 (16:10, 4:3) menu i HUD w grze korzystają z całej wysokości zamiast pasa 16:9. Na ultrawide interfejs zostaje w środkowym 16:9 jak dotąd.
- Podpowiedź pełnego ekranu w menu głównym pokazuje skrót właściwy dla komputera: na Macu ⌃⌘F, gdzie indziej F11 (także w opisie w ustawieniach).
- Podpowiedzi w menu głównym są teraz w kolejności: wyciszenie, głośność, pełny ekran.

## 0.2.1 (2026-12-10)

- **Powiadomienia na żywo** na serwerze: drobny pikselowy dymek po lewej, gdy ktoś inny się zaloguje, założy profil albo zacznie grać utwór (solo, rywalizacja lub kooperacja, z nickami graczy). Znika po kilku sekundach. Można je wyłączyć w ustawieniach (POWIADOMIENIA NA ŻYWO).

## 0.2.0 (2026-12-10)

Wydanie ze wszystkim z 0.1.1 i 0.1.2: **gra wieloosobowa lokalna dla 2–4 graczy** (rywalizacja i kooperacja z Ultra zespołu i tabelą drużyn), **profile sterowania**, gałki pada, klawisze głośności. Do tego: ekran Informacje i README opisują grę wieloosobową, nowe zrzuty ekranu.

## 0.1.2 (2026-12-10)

- Gra wieloosobowa: każdy gracz widzi swoje klawisze pod swoim wynikiem (profil sterowania, progi, strum w trybie ze strumem, Ultra) przez pierwsze sekundy utworu i w pauzie.

## 0.1.1 (2026-12-10)

### Gra wieloosobowa lokalna (2–4 graczy)
- **Wielu graczy** w menu głównym: wybór utworu, potem gracze dołączają w lobby, naciskając próg lub strum na swoim urządzeniu (pad albo profil klawiatury). Klawiatura 1 i Klawiatura 2 (numeryczna) liczą się jako dwa urządzenia.
- Każdy wybiera profil, profil sterowania, tryb, partię i poziom. Potrzeba co najmniej 2 graczy.
- **Rywalizacja**: każdy gra na siebie, na końcu ranking i zwycięzca. **Kooperacja**: liczy się wspólny wynik zespołu.
- **Ultra zespołu** w kooperacji: gdy dwóch graczy ma Ultra naraz, każdy dostaje ×3 zamiast ×2, przy trzech i czterech ×4.
- Tory obok siebie; czterech graczy na 16:9 w siatce 2×2, na ekranach ultrawide w rzędzie. Nicki, wyniki i gwiazdki są czytelne u góry pasa każdego gracza. Układ zmienia się w locie razem z oknem.
- Skróty w lobby: `Tab` (pad X) następny gracz, `Shift+Tab` poprzedni, `PgUp` tryb gry, `PgDn` GRAJ. Gra pamięta lobby.
- **Najlepsze wyniki kooperacji**: nowa zakładka KOOPERACJA (obok MOJE i WSZYSCY GRACZE) z wynikiem drużyny i składem; gość, który grał z profilem, też jest w wyniku.

### Sterowanie
- **Profile sterowania**: Klawiatura 1, Klawiatura 2 (numeryczna), Pad 1, Pad 2 i własne (4–8). Każdy ma klawisze, przyciski pada i własny tryb (bez strumu albo ze strumem). Kilka klawiszy na jedną akcję.
- Okienko „Kto gra?” przed każdą grą, także solo: gracz, profil sterowania, tryb.
- Nowa domyślna klawiatura: progi `A S D F G`, strum `Spacja`, Ultra `X`, whammy `Q`.
- Gałki pada: strum dowolną gałką góra/dół, whammy dowolną gałką lewo/prawo; gałki poruszają po menu jak krzyżak. Nowe profile sterowania są puste.
- **Klawisze głośności** w każdym miejscu: `Num +` / `=` głośniej, `Num −` / `-` ciszej (do zmiany w ustawieniach), z chwilowym wskaźnikiem głośności.
- Drobne podpowiedzi `F8` / `F11` / głośność z ikonkami w prawym górnym rogu menu głównego.

### Inne
- Numer wersji w stopce menu głównego.

## 0.1.0 (2026-12-09)

Pierwsza grywalna wersja.

- Utwory z Clone Hero: foldery z `notes.chart` / `notes.mid` + `song.ini`, `.zip` i `.sng`, dźwięk z wielu ścieżek.
- Pełne mechaniki: akordy, HOPO i tapy, nuty open, sustainy z whammy, combo i mnożnik, Ultra, solówki z bonusem, nazwy sekcji.
- Tryb bez strumu (gamepad mode) albo ze strumem; brakujące poziomy generowane z Experta.
- Synchronizacja z zegarem dźwięku i kalibracja opóźnienia.
- Profile z hasłem, kilku graczy zalogowanych na jednym urządzeniu, wspólne najlepsze wyniki z szukaniem, panel administratora.
- Obsługa szerokich ekranów do 32:9, polski i angielski, ekran Jak grać, zmiana klawiszy / pada / gitary USB.
- Aplikacja na Windows (przenośny .exe) i serwer domowy w Dockerze.
