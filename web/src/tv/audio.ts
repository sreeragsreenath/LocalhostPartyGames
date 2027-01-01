/** Sound effects and music, played live with Web Audio. */
import { countdownMs } from './countdown.ts';
import { all } from './dom.ts';
import { roundEndsAt, roundIsRunning } from './round.ts';
import { runtime } from './runtime.ts';
import { SONGS, type Song, type SongName } from './songs.ts';
import { save, state } from './state.ts';

let context: AudioContext | undefined;
let musicGain: GainNode | undefined;
let noise: AudioBuffer | undefined;

const VOLUMES = [0.0001, 0.22, 0.5] as const;
const volume = () => VOLUMES[state.music];

/** Browsers allow sound only after a click or key press. */
function wake() {
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') context.resume();
  } catch {
    // No sound on this device. The games work without it.
  }
}

/** Plays notes one after another. `slide` bends each note to that share of its pitch. */
export function tone(notes: number[], length: number, type: OscillatorType = 'triangle', slide = 0) {
  if (!state.effects) return;
  wake();
  const audio = context;
  if (!audio) return;
  if (notes.length > 1 || length > 0.2) duck(notes.length * length);
  notes.forEach((frequency, i) => {
    const start = audio.currentTime + i * length;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slide) oscillator.frequency.linearRampToValueAtTime(frequency * slide, start + length * 1.1);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length * 1.7);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + length * 1.8);
  });
}

/** Turns the music down for a moment, so an effect stands out. */
function duck(seconds: number) {
  if (!musicGain || !context || !state.music) return;
  const now = context.currentTime;
  musicGain.gain.cancelScheduledValues(now);
  musicGain.gain.setTargetAtTime(volume() * 0.35, now, 0.03);
  musicGain.gain.setTargetAtTime(volume(), now + seconds, 0.25);
}

function playNote(
  audio: AudioContext,
  out: AudioNode,
  note: number,
  start: number,
  length: number,
  loudness: number,
  type: OscillatorType,
  cutoff: number,
) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const filter = audio.createBiquadFilter();
  oscillator.type = type;
  oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(loudness, start + Math.min(0.02, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(filter).connect(gain).connect(out);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

function noiseBuffer(audio: AudioContext): AudioBuffer {
  if (noise) return noise;
  noise = audio.createBuffer(1, audio.sampleRate * 0.2, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noise;
}

function playDrum(audio: AudioContext, out: AudioNode, drum: 'kick' | 'snare' | 'hat' | 'tom', start: number) {
  const gain = audio.createGain();
  gain.connect(out);
  if (drum === 'kick' || drum === 'tom') {
    const kick = drum === 'kick';
    const oscillator = audio.createOscillator();
    oscillator.frequency.setValueAtTime(kick ? 150 : 260, start);
    oscillator.frequency.exponentialRampToValueAtTime(kick ? 46 : 150, start + 0.1);
    gain.gain.setValueAtTime(kick ? 0.6 : 0.16, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + (kick ? 0.22 : 0.11));
    oscillator.connect(gain);
    oscillator.start(start);
    oscillator.stop(start + 0.25);
    return;
  }
  const hat = drum === 'hat';
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  source.buffer = noiseBuffer(audio);
  filter.type = hat ? 'highpass' : 'bandpass';
  filter.frequency.value = hat ? 7500 : 1700;
  gain.gain.setValueAtTime(hat ? 0.07 : 0.26, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + (hat ? 0.045 : 0.15));
  source.connect(filter).connect(gain);
  source.start(start);
  source.stop(start + 0.19);
}

/** Plays one sixteenth note of a song. */
function playStep(audio: AudioContext, out: AudioNode, song: Song, step: number, start: number, length: number) {
  const beat = step % 16;
  const chord = song.chords[Math.floor(step / 16) % song.chords.length] ?? [];
  const at = (pattern = '') => (pattern[beat] && pattern[beat] !== '.' ? pattern[beat] : null);
  for (const drum of ['kick', 'snare', 'hat', 'tom'] as const) if (at(song[drum])) playDrum(audio, out, drum, start);

  const bass = chord[Number(at(song.bass) ?? -1)];
  if (bass) playNote(audio, out, bass - (bass > 50 ? 24 : 12), start, length * 2.6, 0.34, 'triangle', 900);
  const arpeggio = chord[Number(at(song.arpeggio) ?? -1)];
  if (arpeggio) playNote(audio, out, arpeggio + 12, start, length * 3, 0.075, 'sawtooth', 1900);
  if (song.pad && beat === 0) {
    for (const note of chord) playNote(audio, out, note, start, length * 17, 0.06, 'sawtooth', 800);
  }

  const lead = song.melody.notes.get(step % song.melody.length);
  if (lead) {
    const loudness = song.leadVolume ?? 1;
    playNote(audio, out, lead.note, start, length * lead.length * 1.05, 0.13 * loudness, 'square', 2100);
    playNote(audio, out, lead.note + 12, start, length * lead.length * 0.6, 0.05 * loudness, 'triangle', 4000);
  }
}

function songForScreen(): SongName {
  switch (runtime.view) {
    case 'count': {
      const seconds = countdownMs() / 1000;
      return seconds <= 0 ? 'auld' : seconds <= 10 ? 'last' : seconds <= 60 ? 'build' : 'night';
    }
    case 'play':
    case 'wall':
      return 'quiz';
    case 'round':
      return roundIsRunning() ? 'round' : 'party';
    case 'board':
    case 'win':
      return 'party';
    default:
      return 'hub';
  }
}

let playing: SongName | null = null;
let step = 0;
let nextStepAt = 0;

/** Schedules the next third of a second of music. */
function scheduleMusic() {
  if (!context) return;
  if (!musicGain) {
    musicGain = context.createGain();
    musicGain.gain.value = volume();
    musicGain.connect(context.createDynamicsCompressor()).connect(context.destination);
  }
  if (!state.music || document.hidden || context.state !== 'running') {
    playing = null;
    return;
  }
  const wanted = songForScreen();
  if (wanted !== playing) {
    playing = wanted;
    step = 0;
    nextStepAt = context.currentTime + 0.06;
  }
  const song = SONGS[wanted];
  const hurry = wanted === 'round' && roundEndsAt() - Date.now() < 10_000 ? 1.25 : 1;
  const length = 60 / song.bpm / 4 / hurry;
  if (nextStepAt < context.currentTime - 0.3) nextStepAt = context.currentTime + 0.05;
  while (nextStepAt < context.currentTime + 0.32) {
    playStep(context, musicGain, song, step++, nextStepAt, length);
    nextStepAt += length;
  }
}

function applyVolume() {
  wake();
  if (!musicGain || !context) return;
  musicGain.gain.cancelScheduledValues(0);
  musicGain.gain.setTargetAtTime(volume(), context.currentTime, 0.03);
}

function drawButtons() {
  for (const button of all('.mus')) button.textContent = `Music: ${['off', 'quiet', 'loud'][state.music]}`;
  for (const button of all('.snd')) button.textContent = `Sound: ${state.effects ? 'on' : 'off'}`;
}

/** What the M key turned off, so that it can turn the same things on again. */
let silenced: { music: 0 | 1 | 2; effects: boolean } | undefined;

function change(settings: { music?: 0 | 1 | 2; effects?: boolean }) {
  Object.assign(state, settings);
  save();
  drawButtons();
  applyVolume();
}

/** The M key: everything off, or back to how it was. */
function toggleAll() {
  if (state.music || state.effects) {
    silenced = { music: state.music, effects: state.effects };
    change({ music: 0, effects: false });
  } else change(silenced ?? { music: 2, effects: true });
}

export function setUpAudio() {
  for (const button of all('.mus')) {
    button.onclick = () => {
      // Loud, quiet, off, and loud again.
      change({ music: ((state.music + 2) % 3) as 0 | 1 | 2 });
    };
  }
  for (const button of all('.snd')) {
    button.onclick = () => {
      change({ effects: !state.effects });
      tone([660], 0.1);
    };
  }
  addEventListener('keydown', (event) => {
    const typing = /INPUT|TEXTAREA/.test((event.target as HTMLElement).tagName);
    if (event.key.toLowerCase() !== 'm' || event.repeat || typing) return;
    if (!event.ctrlKey && !event.metaKey && !event.altKey) toggleAll();
  });
  for (const type of ['pointerup', 'keydown', 'touchend']) addEventListener(type, wake, true);
  setInterval(scheduleMusic, 90);
  drawButtons();
}
