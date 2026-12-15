/** Render every track and sound effect to WAV files in the git-ignored `audio-previews/` folder (`npm run audio:render [id ...]`). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { MUSIC_IDS, TRACKS } from '../src/audio/music';
import { RENDER_RATE, finish, renderEvents, renderTrack, stats, toWav16 } from '../src/audio/render';
import { SFX_IDS, sfxEvents, sfxSeconds } from '../src/audio/sfx';
import { trackSeconds } from '../src/audio/track';

const only = process.argv.slice(2);
mkdirSync('audio-previews', { recursive: true });
const line = (name: string, s: Float32Array) => {
  const st = stats(s);
  console.log(`${name.padEnd(22)} ${(s.length / RENDER_RATE).toFixed(1).padStart(6)} s  peak ${st.peak.toFixed(2)}  rms ${st.rmsDb.toFixed(1)} dB`);
};

for (const id of MUSIC_IDS) {
  if (only.length && !only.includes(id)) continue;
  const t = TRACKS[id];
  const s = renderTrack(t);
  writeFileSync(`audio-previews/${id}.wav`, toWav16(s, RENDER_RATE));
  line(`${id} (${trackSeconds(t).toFixed(1)} s)`, s);
}
for (const id of SFX_IDS) {
  if (only.length && !only.includes(id)) continue;
  const s = finish(renderEvents(sfxEvents(id), sfxSeconds(id)));
  writeFileSync(`audio-previews/sfx-${id}.wav`, toWav16(s, RENDER_RATE));
  line(`sfx-${id}`, s);
}
