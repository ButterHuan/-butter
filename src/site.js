import { films } from './cinema-data.js';

const grid = document.querySelector('#city-grid');
const waveBars = document.querySelector('#wave-bars');
const playButton = document.querySelector('#play');
const playIcon = document.querySelector('#play-icon');
const consoleBox = document.querySelector('#console');
const panInput = document.querySelector('#pan');
const panValue = document.querySelector('#pan-value');
const progress = document.querySelector('.wave-progress');

let current = 0;
let audioContext;
let masterGain;
let panNode;
let nodes = [];
let stopTimer;
let playing = false;

const baseFrequencies = [174.61, 146.83, 196, 130.81, 164.81, 110, 82.41, 98];

films.forEach((film, index) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'city-card';
  card.setAttribute('role', 'listitem');
  card.innerHTML = `<span class="num">0${index + 1} / ${film.city}</span><span class="film">${film.title}</span>`;
  card.addEventListener('click', () => selectFilm(index));
  grid.append(card);

  const bar = document.createElement('i');
  bar.style.setProperty('--h', `${18 + ((index * 37 + (index % 4) * 13) % 70)}%`);
  waveBars.append(bar);
});

function render() {
  const film = films[current];
  document.querySelector('#film-index').textContent = String(current + 1).padStart(2, '0');
  document.querySelector('#film-city').textContent = `${film.region} / ${film.country}`;
  document.querySelector('#film-year').textContent = film.year;
  document.querySelector('#film-title').textContent = film.title;
  document.querySelector('#film-original').textContent = film.original;
  document.querySelector('#film-note').textContent = film.note;
  document.querySelector('#film-director').textContent = film.director;
  document.querySelector('#film-composer').textContent = film.composer;
  document.querySelector('#sound-title').textContent = `「${film.sound}」`;
  document.querySelector('#sound-desc').textContent = film.voice;
  document.querySelector('#prev').disabled = current === 0;
  document.querySelector('#next').disabled = current === films.length - 1;
  grid.querySelectorAll('.city-card').forEach((card, index) => card.classList.toggle('is-active', index === current));
  panInput.value = 0;
  panValue.textContent = 'C';
  if (playing) stopAudio();
}

function selectFilm(index) {
  current = Math.max(0, Math.min(films.length - 1, index));
  render();
}

function stopAudio() {
  clearTimeout(stopTimer);
  nodes.forEach((node) => { try { node.stop(); } catch { /* already stopped */ } });
  nodes = [];
  if (masterGain && audioContext) masterGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.04);
  playing = false;
  consoleBox.classList.remove('is-playing');
  playButton.classList.remove('is-playing');
  playButton.setAttribute('aria-label', '播放原创合成试听');
  playIcon.textContent = '▶';
  progress.style.width = '0%';
}

function playAudio() {
  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
  audioContext.resume();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.0001;
  panNode = audioContext.createStereoPanner();
  panNode.pan.value = Number(panInput.value) / 100;
  masterGain.connect(panNode).connect(audioContext.destination);

  const base = baseFrequencies[current];
  const now = audioContext.currentTime;
  [
    { frequency: base, type: 'sine', gain: 0.24, detune: 0 },
    { frequency: base * 1.5, type: 'triangle', gain: 0.075, detune: -4 },
    { frequency: base * 2.01, type: 'sine', gain: 0.08, detune: 3 }
  ].forEach(({ frequency, type, gain, detune }) => {
    const oscillator = audioContext.createOscillator();
    const voice = audioContext.createGain();
    const tremolo = audioContext.createOscillator();
    const tremoloGain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    voice.gain.value = gain;
    tremolo.frequency.value = 0.13 + frequency / 1800;
    tremoloGain.gain.value = gain * 0.27;
    tremolo.connect(tremoloGain).connect(voice.gain);
    oscillator.connect(voice).connect(masterGain);
    oscillator.start(now);
    tremolo.start(now);
    nodes.push(oscillator, tremolo);
  });

  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i += 1) channel[i] = (Math.random() * 2 - 1) * 0.05;
  const noise = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const noiseGain = audioContext.createGain();
  noise.buffer = buffer;
  noise.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = 640;
  noiseGain.gain.value = 0.14;
  noise.connect(filter).connect(noiseGain).connect(masterGain);
  noise.start(now);
  nodes.push(noise);

  masterGain.gain.setTargetAtTime(0.55, now, 0.8);
  playing = true;
  consoleBox.classList.add('is-playing');
  playButton.classList.add('is-playing');
  playButton.setAttribute('aria-label', '停止原创合成试听');
  playIcon.textContent = '■';
  progress.style.width = '100%';
  stopTimer = window.setTimeout(stopAudio, 16000);
}

playButton.addEventListener('click', () => playing ? stopAudio() : playAudio());
document.querySelector('#prev').addEventListener('click', () => selectFilm(current - 1));
document.querySelector('#next').addEventListener('click', () => selectFilm(current + 1));
panInput.addEventListener('input', (event) => {
  const value = Number(event.target.value);
  panValue.textContent = value === 0 ? 'C' : value < 0 ? `L${Math.abs(value)}` : `R${value}`;
  if (panNode && audioContext) panNode.pan.setTargetAtTime(value / 100, audioContext.currentTime, 0.03);
});

render();
