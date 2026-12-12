import './cinema.css';
import 'leaflet/dist/leaflet.css';
import './cinema-map-fixes.css';
import './cinema-profile.css';
import L from 'leaflet';
import worldAtlas from 'world-atlas/countries-110m.json';
import { feature } from 'topojson-client';
import { films } from './cinema-data.js';

const app = document.querySelector('#app');
let selectedFilm = films[0];
let audioContext;
let activeNodes = [];
let stopTimer;
let masterGain;
let panNode;
let isPlaying = false;

app.innerHTML = `
  <div class="site-shell">
    <header class="masthead">
      <a class="wordmark" href="#top" aria-label="回到地图首页"><span class="brand-stamp">耳</span><span>FIELD NOTES<br><i>IN ASIA</i></span></a>
      <div class="masthead-title"><span>一份关于影像与聆听的地图</span><span>AN ATLAS OF CINEMA & SOUND</span></div>
      <div class="head-status"><span class="status-dot"></span><span>立体声已就绪</span></div>
    </header>

    <main id="top">
      <section class="intro-line" aria-label="项目介绍">
        <p>从城市进入电影，再从电影走进声音。</p>
        <p class="intro-count">亚洲选片 <strong>08</strong><span> / 电影地图</span></p>
      </section>

      <section class="atlas" aria-label="亚洲电影交互地图">
        <div class="map-column">
          <div class="map-heading"><span>地图索引 <b>01 — 08</b></span><span>拖动地图 · 点击城市</span></div>
          <div class="map-frame"><div id="film-map" role="application" aria-label="亚洲地图，点击标记选择影片"></div><div class="map-corner map-corner-tl">ASIA / 01</div></div>
          <div class="map-legend"><span><i class="legend-pin"></i>电影发生地</span><span>国界与海岸线 · Natural Earth</span><span class="map-credit">按城市查看影片</span></div>
          <div class="city-strip" aria-label="按城市选择电影"></div>
        </div>

        <aside class="listening-panel" aria-live="polite">
          <div class="panel-kicker"><span>正在聆听 <b class="film-index">01</b></span><span class="live-state"><i></i> SOUND POSTCARD</span></div>
          <div class="film-info"><div class="film-meta"><span class="film-city"></span><span class="film-year"></span></div><h1 class="film-title"></h1><p class="film-original"></p><p class="film-note"></p><div class="credits"><span>导演 <b class="film-director"></b></span><span>音乐 <b class="film-composer"></b></span></div></div>
          <div class="sound-console"><div class="console-top"><div><span class="console-label">原创合成试听</span><span class="sound-title"></span></div><button class="play-toggle" type="button" aria-label="播放原创合成试听"><span class="play-icon">▶</span></button></div><div class="wave-track" aria-label="音量波形"><div class="wave-bars"></div><div class="wave-progress"></div></div><div class="sound-bottom"><span class="sound-description"></span><span class="stereo-label">L <i></i> R</span></div><label class="pan-control"><span>声像</span><input type="range" min="-100" max="100" value="0" aria-label="左右声像"><span class="pan-value">C</span></label><p class="rights-note">原创声景演示，不含影片原声 / 请使用耳机聆听</p></div>
          <div class="film-pagination"><button type="button" class="film-prev" aria-label="上一部电影">←</button><span>沿声音继续旅行</span><button type="button" class="film-next" aria-label="下一部电影">→</button></div>
        </aside>
      </section>

      <section class="author-section" id="about">
        <div class="author-header"><div><span class="author-kicker">AUTHOR / SOUND RECORDIST</span><h2>从现场聆听，<em>到作品完成。</em></h2></div><p>录音艺术背景，持续探索同期录音、影视声音与声音叙事。<br>这些经历和原始声音，是这张地图背后的个人注脚。</p></div>
        <div class="author-profile"><div class="author-signature"><span>声音创作者</span><strong>宦银</strong><small>香港 · 录音艺术</small></div><p>关注影视声音、现场录音与音频后期，能够从声音方案、同期录制到后期编辑协同完成项目，也持续参与内容策划与传播。</p><div class="author-numbers"><span><b>10+</b>参与项目</span><span><b>300万+</b>短剧累计播放</span><span><b>30万+</b>内容浏览</span></div></div>
        <div class="career-audio-grid">
          <div class="career-column"><div class="subsection-heading"><h3>经历</h3><span>EDUCATION & EXPERIENCE</span></div>
            <article class="career-item"><span class="career-date">2026 — 2027</span><div><h4>艺术科技与商业 · 硕士</h4><p>香港岭南大学。关注艺术与科技、设计思维、跨文化交流与艺术市场。</p></div></article>
            <article class="career-item"><span class="career-date">2022 — 2026</span><div><h4>录音艺术 · 本科</h4><p>浙江传媒学院。学习录音声学、同期录音、电影声音设计、音频调控与视听语言。</p></div></article>
            <article class="career-item"><span class="career-date">2024 — 2025</span><div><h4>短剧声音部门负责人</h4><p>设计声音方案，协调同期录音、配音与后期编辑；参与十余部作品，累计播放量 300 万+。</p></div></article>
            <article class="career-item"><span class="career-date">2023</span><div><h4>纪录片录音师 · 北京时差岛文化</h4><p>独立规划并执行现场录音，参与后期音频编辑与导演调整，完成纪录片公映。</p></div></article>
            <div class="skill-ribbon"><span>工作工具</span><p>Pro Tools · Logic Pro · Audition · DaVinci Resolve · Premiere Pro</p></div>
          </div>
          <div class="audio-works"><div class="subsection-heading"><h3>作品原声</h3><span>ORIGINAL AUDIO / STEREO</span></div>
            <article class="audio-work-card"><div class="audio-work-heading"><span>DOCUMENTARY · QINGHAI</span><b>01</b></div><h4>《华彩追月夜》丹正母子篇</h4><p>青海纪录片 · 同期录音与后期声音参与</p><audio controls preload="metadata" src="${import.meta.env.BASE_URL}audio/qinghai-documentary.wav" aria-label="播放青海纪录片丹正母子篇原声音频"></audio><div class="audio-work-meta"><span>纪录片现场原声 · WAV</span><span>09:44 · 单声道</span></div></article>
            <article class="audio-work-card"><div class="audio-work-heading"><span>SHORT FILM · QINGNIAO PLAN</span><b>02</b></div><h4>青鸟计划短片</h4><p>短片原声音轨 · 从成片中提取</p><audio controls preload="metadata" src="${import.meta.env.BASE_URL}audio/qingniao-short-film.wav" aria-label="播放青鸟计划短片原声音频"></audio><div class="audio-work-meta"><span>短片原声 Demo · WAV</span><span>02:48 · 立体声</span></div></article>
          </div>
        </div>
      </section>

      <section class="film-index-section"><div class="index-heading"><span>声音旅程</span><span>FILM INDEX / 2026</span><span>08 CITIES</span></div><div class="film-index-list"></div></section>
    </main>
    <footer><span>FIELD NOTES IN ASIA</span><span>亚洲电影城市与声音索引</span><span>STEREO / 2026</span></footer>
  </div>
`;

const map = L.map('film-map', {
  center: [29, 103], zoom: 3, minZoom: 2, maxZoom: 7, scrollWheelZoom: false,
  zoomControl: false, attributionControl: false
});
const countries = feature(worldAtlas, worldAtlas.objects.countries);
const mapCountries = {
  ...countries,
  features: countries.features.map((country) => {
    if (country.geometry.type !== 'MultiPolygon' || country.properties.name !== 'Russia') return country;
    return {
      ...country,
      geometry: {
        ...country.geometry,
        coordinates: country.geometry.coordinates.filter((polygon) =>
          polygon.every((ring) => ring.every((point, index) =>
            index === 0 || Math.abs(point[0] - ring[index - 1][0]) <= 180
          ))
        )
      }
    };
  })
};
L.geoJSON(mapCountries, {
  style: { color: '#b7b7aa', weight: 0.8, opacity: 0.9, fillColor: '#e9e7dc', fillOpacity: 1 },
  onEachFeature: (country, layer) => layer.bindTooltip(country.properties.name, { sticky: true, className: 'map-tooltip' })
}).addTo(map);
[
  { name: 'RUSSIA', coordinates: [54, 100] },
  { name: 'CHINA', coordinates: [34, 103] },
  { name: 'INDIA', coordinates: [24, 79] },
  { name: 'SOUTH CHINA SEA', coordinates: [13, 114] },
  { name: 'JAPAN', coordinates: [39, 139] }
].forEach(({ name, coordinates }) => {
  L.marker(coordinates, {
    interactive: false,
    icon: L.divIcon({ className: 'geography-label-wrap', html: `<span class="geography-label">${name}</span>`, iconSize: [0, 0] })
  }).addTo(map);
});
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 90 }).addTo(map);

const markers = new Map();
const cityStrip = document.querySelector('.city-strip');
const indexList = document.querySelector('.film-index-list');
const waveBars = document.querySelector('.wave-bars');

function markerIcon(film, active) {
  return L.divIcon({
    className: `cinema-marker-wrap marker-${film.id}`,
    html: `<span class="cinema-marker ${active ? 'is-active' : ''}"><span class="marker-core"></span><span class="marker-label">${film.city}</span></span>`,
    iconSize: [24, 24], iconAnchor: [12, 12]
  });
}

films.forEach((film, index) => {
  const marker = L.marker(film.coordinates, { icon: markerIcon(film, index === 0), title: `${film.city} · ${film.title}`, keyboard: true }).addTo(map);
  marker.on('click', () => selectFilm(index, true));
  marker.bindTooltip(film.city, { direction: 'top', offset: [0, -14], className: 'map-tooltip' });
  markers.set(film.id, marker);
  const cityButton = document.createElement('button');
  cityButton.type = 'button'; cityButton.className = 'city-chip';
  cityButton.innerHTML = `<span>0${index + 1}</span>${film.city}`;
  cityButton.addEventListener('click', () => selectFilm(index, true));
  cityStrip.append(cityButton);
  const row = document.createElement('button');
  row.type = 'button'; row.className = 'film-row';
  row.innerHTML = `<span class="row-number">0${index + 1}</span><span class="row-city">${film.city}<small>${film.country}</small></span><span class="row-film">${film.title}<small>${film.original}</small></span><span class="row-year">${film.year}</span><span class="row-arrow">↗</span>`;
  row.addEventListener('click', () => selectFilm(index, true));
  indexList.append(row);
});

for (let index = 0; index < 38; index += 1) {
  const bar = document.createElement('i');
  const height = 18 + ((index * 37 + (index % 4) * 13) % 70);
  bar.style.setProperty('--bar-height', `${height}%`);
  waveBars.append(bar);
}

function renderFilm() {
  const filmIndex = films.indexOf(selectedFilm);
  document.querySelector('.film-index').textContent = String(filmIndex + 1).padStart(2, '0');
  document.querySelector('.film-city').textContent = `${selectedFilm.region} / ${selectedFilm.country}`;
  document.querySelector('.film-year').textContent = selectedFilm.year;
  document.querySelector('.film-title').textContent = selectedFilm.title;
  document.querySelector('.film-original').textContent = selectedFilm.original;
  document.querySelector('.film-note').textContent = selectedFilm.note;
  document.querySelector('.film-director').textContent = selectedFilm.director;
  document.querySelector('.film-composer').textContent = selectedFilm.composer;
  document.querySelector('.sound-title').textContent = `「${selectedFilm.sound}」`;
  document.querySelector('.sound-description').textContent = selectedFilm.voice;
  document.querySelector('.pan-control input').value = 0;
  document.querySelector('.pan-value').textContent = 'C';
  document.querySelector('.film-prev').disabled = filmIndex === 0;
  document.querySelector('.film-next').disabled = filmIndex === films.length - 1;
  cityStrip.querySelectorAll('.city-chip').forEach((button, index) => button.classList.toggle('is-active', index === filmIndex));
  indexList.querySelectorAll('.film-row').forEach((button, index) => button.classList.toggle('is-active', index === filmIndex));
  films.forEach((film) => markers.get(film.id).setIcon(markerIcon(film, film.id === selectedFilm.id)));
  if (isPlaying) stopAudio();
}

function selectFilm(index, flyTo) {
  selectedFilm = films[index];
  renderFilm();
  if (flyTo) map.flyTo(selectedFilm.coordinates, Math.max(map.getZoom(), 4), { duration: 0.85 });
}

document.querySelector('.film-prev').addEventListener('click', () => selectFilm(Math.max(0, films.indexOf(selectedFilm) - 1), true));
document.querySelector('.film-next').addEventListener('click', () => selectFilm(Math.min(films.length - 1, films.indexOf(selectedFilm) + 1), true));

document.querySelector('.pan-control input').addEventListener('input', (event) => {
  const value = Number(event.currentTarget.value);
  document.querySelector('.pan-value').textContent = value === 0 ? 'C' : value < 0 ? `L${Math.abs(value)}` : `R${value}`;
  if (panNode) panNode.pan.setTargetAtTime(value / 100, audioContext.currentTime, 0.03);
});

function stopAudio() {
  clearTimeout(stopTimer);
  activeNodes.forEach((node) => { try { node.stop(); } catch { /* Nodes may already have stopped. */ } });
  activeNodes = [];
  if (masterGain && audioContext) masterGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.04);
  isPlaying = false;
  document.querySelector('.sound-console').classList.remove('is-playing');
  document.querySelector('.play-toggle').classList.remove('is-playing');
  document.querySelector('.play-toggle').setAttribute('aria-label', '播放原创合成试听');
  document.querySelector('.play-icon').textContent = '▶';
  document.querySelector('.wave-progress').style.width = '0%';
}

function playAudio() {
  audioContext ||= new AudioContext();
  audioContext.resume();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.0001;
  panNode = audioContext.createStereoPanner();
  panNode.pan.value = Number(document.querySelector('.pan-control input').value) / 100;
  masterGain.connect(panNode).connect(audioContext.destination);
  const baseFrequency = [174.61, 146.83, 196, 130.81, 164.81, 110, 82.41, 98][films.indexOf(selectedFilm)];
  const now = audioContext.currentTime;
  const oscillators = [
    { frequency: baseFrequency, type: 'sine', gain: 0.24, detune: 0 },
    { frequency: baseFrequency * 1.5, type: 'triangle', gain: 0.075, detune: -4 },
    { frequency: baseFrequency * 2.01, type: 'sine', gain: 0.08, detune: 3 }
  ];
  oscillators.forEach(({ frequency, type, gain, detune }) => {
    const oscillator = audioContext.createOscillator();
    const voiceGain = audioContext.createGain();
    const tremolo = audioContext.createOscillator();
    const tremoloGain = audioContext.createGain();
    oscillator.type = type; oscillator.frequency.value = frequency; oscillator.detune.value = detune;
    voiceGain.gain.value = gain;
    tremolo.frequency.value = 0.13 + frequency / 1800;
    tremoloGain.gain.value = gain * 0.27;
    tremolo.connect(tremoloGain).connect(voiceGain.gain);
    oscillator.connect(voiceGain).connect(masterGain);
    oscillator.start(now); tremolo.start(now);
    activeNodes.push(oscillator, tremolo);
  });
  const noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
  const channel = noiseBuffer.getChannelData(0);
  for (let index = 0; index < channel.length; index += 1) channel[index] = (Math.random() * 2 - 1) * 0.05;
  const noise = audioContext.createBufferSource();
  const noiseFilter = audioContext.createBiquadFilter();
  const noiseGain = audioContext.createGain();
  noise.buffer = noiseBuffer; noise.loop = true;
  noiseFilter.type = 'lowpass'; noiseFilter.frequency.value = 640;
  noiseGain.gain.value = 0.14;
  noise.connect(noiseFilter).connect(noiseGain).connect(masterGain);
  noise.start(now);
  activeNodes.push(noise);
  masterGain.gain.setTargetAtTime(0.55, now, 0.8);
  isPlaying = true;
  document.querySelector('.sound-console').classList.add('is-playing');
  document.querySelector('.play-toggle').classList.add('is-playing');
  document.querySelector('.play-toggle').setAttribute('aria-label', '停止原创合成试听');
  document.querySelector('.play-icon').textContent = '■';
  document.querySelector('.wave-progress').style.width = '100%';
  stopTimer = window.setTimeout(stopAudio, 16000);
}

document.querySelector('.play-toggle').addEventListener('click', () => isPlaying ? stopAudio() : playAudio());

renderFilm();
window.addEventListener('resize', () => map.invalidateSize());
requestAnimationFrame(() => {
  map.invalidateSize();
  map.fitBounds([[5, 48], [55, 150]], { padding: [28, 28] });
});
