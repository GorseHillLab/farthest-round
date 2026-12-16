# Sound (src/audio)

Decided 12-15: open-source sea shanties. A small chip-style synthesizer, short sound effects and a soundtrack of arranged public-domain sea shanties, all computed in the browser: **no audio files, no samples, no network**. Sound is **off by default**; `M` or the Sound button turns it on and the choice is kept in the browser (`farthest-round.sound`). The audio context is only made after the first key press or tap, nothing plays while the tab is hidden, and with reduced motion nothing changes (sound is a separate choice).

## Where the tunes come from (read this before changing a track)
**The melodies are traditional.** Each is a sea shanty or sea song whose tune is centuries old, collected from sailors and printed in the 1800s or earlier. Such tunes are in the public domain: no one owns them. **The arrangements are ours**: the bass line, the chords, the rhythm, the instrument choices and the tempo were written for this game from the tune alone. **No modern recording, transcription or arrangement was copied or consulted**, and the 1985 wagon-trail game's music was not imitated. The melodies were written down from memory of the traditional tunes, simplified to fit eight or sixteen bars; they may differ from the versions you know, and the exact notes are ours. Two of the twelve pieces (the lament and the two stings) are original and use no traditional tune. We only use tunes that are clearly traditional; if a track turns out to be someone's copyrighted arrangement or a modern song, remove it.

| Track id | Used for | Tune | Origin and why it is public domain |
|---|---|---|---|
| `title` | title screen | Spanish Ladies | English naval song, late 1700s; traditional, in print in the 1800s. 3/4, slow waltz. |
| `sailing` | the weekly travel screen; runs faster at crunch and death-march paces, slower for a rest week | Drunken Sailor | Traditional shanty, early 1800s, work song of unknown authorship; D dorian. |
| `outpost` | stores, landmarks, outposts, offers | Haul Away, Joe | Traditional halyard shanty, early 1800s; in print in the 1800s. |
| `ice` | ice crossings, forks, events and crises | Shenandoah (minor) | American river song of the early 1800s taken to sea and sung as a shanty; traditional. Slowed and sparse. |
| `departure` | someone leaves | Leave Her, Johnny | Traditional pumping shanty sung at a voyage's end, mid 1800s. A short phrase. |
| `pitch` | the pitch games | Blow the Man Down | Traditional shanty, early 1800s; quick. |
| `ipo` | IPO ending | Bound for South Australia | Traditional shanty, early to mid 1800s; the second time round an octave up. |
| `steady` | acquisition and ramen-profitable endings | Santiana | Traditional halyard shanty, mid 1800s. |
| `home` | "Everyone comes home" | Shenandoah (major) | As above, in the major, warm and even. |
| `gameover` | zombie and shutdown endings | original | A slow phrase written for this game. |
| `sting-win`, `sting-lose` | the first moment of an ending: `sting-win` for ipo, acquisition, ramen-profitable and "Everyone comes home"; `sting-lose` for zombie and shutdown | original | Short fanfare and short sigh written for this game. |

## How it is built
| File | What it does |
|---|---|
| `track.ts` | The track format: tempo, bars, channels of `[pitch, beats, velocity?]` notes (a number is a MIDI note, `null` a rest, `'tie'` holds the note before), loop bars, `tempoScalable`. The compact note text (`g4:1 r:.5 bb3:.5@.6 ~:1`, `|` between bars, `k s h` for kick, snare, hat) and its parser; events, timing and `validateTrack` (notes in range, whole bars, channels equal, loop points on bar lines, no note across a loop point, no tie with nothing to hold, notes on a sixteenth grid). Pure. |
| `voices.ts` | Shared maths of the voices: the envelope (attack, decay, sustain, release), pulse-wave coefficients, seeded noise, drum filters, vibrato and glide. Pure. |
| `synth.ts` | The Web Audio chip synth: two pulse voices (duty 12.5, 25 or 50 percent, band-limited), a triangle bass, a noise voice for drums, optional vibrato, a master gain and a soft limiter (a fast compressor). Every node stops itself, so a note cannot stick. |
| `sequencer.ts` | `LoopCursor` (walks events through the loop) and `Timeline` (beats to seconds, tempo changes bend only what is booked later) are pure and tested; `Sequencer` books notes about 0.3 s ahead on the audio clock (a short timer only tops up the queue, so its drift never reaches the music). |
| `render.ts` | The offline renderer: the same events mixed to PCM in plain JavaScript, plus loudness stats, an autocorrelation pitch detector and a WAV writer. Used by `tests/audio.test.ts` and `npm run audio:render` (WAVs in `audio-previews/`, not committed). Close to the synth, not sample-identical. |
| `arrange.ts` | Our arrangement engine: a melody, one chord per bar and a style (`waltz`, `shanty`, `sparse`, `hymn`) become lead, harmony, bass and drum channels. The bass lines, chord figures and drum patterns are ours. |
| `music/*.ts` | One file per piece (melody, chords, style, tempo, origin line). |
| `sfx.ts` | The eleven sound effects: menu move, menu choose, back, error, buy, sell, event sting, someone leaves, offer accepted, landmark arrival, pitch result. |
| `scenes.ts` | Which music for which phase and ending, and which sting opens an ending (pure, tested). |
| `manager.ts` | The one API the screens use: `unlockOnFirstGesture()`, `playMusic(id)`, `stopMusic()`, `playSfx(id)`, `setMuted`, `isMuted`, `setPaceTempo(pace)`, `playSting(id)`. Where there is no browser every call does nothing. |
| `listen.ts` | The script of `listen.html` (development only). |

Hooks in the screens are few: `canvas-ui.ts` (menu move, choose, back, error), `screens/common.ts` (`act`: buy, sell, error), `screens/game.ts` (music for the phase, the pace tempo, and the ending sting), `title.ts` (title music), `stops.ts` (arrival), `events.ts` (event sting, someone leaves, offer accepted), `trail.ts` (pitch music and result; the rest-week tempo).

**Ending sting.** When the voyage ends, `game.ts` calls `playSting`: the current music fades out, the sting plays once over silence, and the ending's own music (`ipo`, `steady`, `home`, `gameover`) fades in when the sting has finished. While sound is off (or before the first gesture) the sting is skipped and the ending music simply starts when sound is turned on. **Rest-week tempo.** Choosing rest calls `setPaceTempo('rest')` (scale 0.82) before the week is resolved; the game loop sets the pace tempo again as soon as the week and its reports are done. The `Timeline` bends only notes booked after the change, so the slowdown never jumps.

## Listening
`npm run dev`, then open `http://localhost:5173/listen.html`: a button per track and per effect, a volume slider, a loop toggle, a tempo slider, and the track's name, tune, origin, tempo and length. The page is not part of the game build. `npm run audio:render` writes WAVs to `audio-previews/`.

## Checks (no speaker needed)
`tests/audio.test.ts` validates every track and renders it: not silent, no clipping, loudness between -30 and -8 dB RMS, the right length, a quiet ending, and that the lead melody's first notes sit at the written pitches (autocorrelation). `scripts/audio-check.py` drives a real browser: nothing before a first gesture, muted by default, the context runs after `M`, notes are booked, the choice survives a reload, no console errors. What a machine cannot judge is how it sounds: balance of the three voices, whether a tune is recognisable, tempo, the loop seam and harshness are for a person to listen to.

## On an iPhone
The silent switch on the side of an iPhone mutes web audio unless the page asks to be treated as playback. While the player has sound on, the game asks for that (`navigator.audioSession.type = 'playback'`, Safari 16.4 and later), so the sound they turned on plays even on silent; switching sound off gives the setting back (`'auto'`). Every tap or key also starts a stopped audio context while sound is on, with a one-sample silent sound, because an iPhone can leave a context made on the first touch stopped.
