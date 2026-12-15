/** The listening page's script (`listen.html`, development only; the game build does not include it). */
import { MUSIC_IDS, TRACKS } from './music';
import { Sequencer } from './sequencer';
import { SFX, SFX_IDS, sfxEvents } from './sfx';
import { ChipSynth } from './synth';
import { trackBars, trackSeconds } from './track';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const volume = $<HTMLInputElement>('volume');
const loop = $<HTMLInputElement>('loop');
const tempo = $<HTMLInputElement>('tempo');
const now = $('now');

let synth: ChipSynth | null = null;
let seq: Sequencer | null = null;
let bus: GainNode | null = null;
let activeButton: HTMLButtonElement | null = null;

function engine(): ChipSynth {
  if (!synth) {
    synth = new ChipSynth(new AudioContext());
    synth.setVolume(Number(volume.value));
  }
  void synth.ctx.resume();
  return synth;
}

function stop(): void {
  seq?.stop();
  bus?.disconnect();
  seq = null;
  bus = null;
  activeButton?.classList.remove('on');
  activeButton = null;
}

function playTrack(id: (typeof MUSIC_IDS)[number], btn: HTMLButtonElement): void {
  stop();
  const s = engine();
  const base = TRACKS[id];
  const t = loop.checked ? base : { ...base, loop: null };
  const scale = Number(tempo.value);
  bus = s.bus(1);
  seq = new Sequencer(s, t, bus, s.ctx.currentTime + 0.05, scale);
  seq.onEnd = () => btn.classList.remove('on');
  seq.start();
  btn.classList.add('on');
  activeButton = btn;
  const secs = trackSeconds(base, scale);
  now.innerHTML = '';
  const line = (label: string, text: string) => {
    const p = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = `${label}: `;
    p.append(b, text);
    now.append(p);
  };
  line('Track', base.title);
  line('Tune', base.tune ? `${base.tune}. ${base.origin}` : base.origin);
  line('Tempo', `${Math.round(base.bpm * scale)} beats a minute, ${base.beatsPerBar} beats a bar, ${trackBars(base)} bars, ${secs.toFixed(0)} s${base.loop && loop.checked ? ', looping' : ', once'}`);
}

for (const id of MUSIC_IDS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = TRACKS[id].title;
  b.addEventListener('click', () => playTrack(id, b));
  $('tracks').append(b);
}

for (const id of SFX_IDS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = SFX[id].name;
  b.addEventListener('click', () => {
    const s = engine();
    const when = s.ctx.currentTime + 0.01;
    for (const e of sfxEvents(id)) s.play(e, when + e.time);
    now.textContent = `Sound effect: ${SFX[id].name}`;
  });
  $('sfx').append(b);
}

volume.addEventListener('input', () => synth?.setVolume(Number(volume.value)));
tempo.addEventListener('input', () => {
  $('tempoOut').textContent = `${Number(tempo.value).toFixed(2)}x`;
  seq?.setScale(Number(tempo.value));
});
$('stop').addEventListener('click', stop);
