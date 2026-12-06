// Room scenes. Each room has svg(S) -> markup for the 1600x900 stage, and
// mount(api) -> { acts, drag, sync, tick } wiring its hotspots to the state.

import { rng } from './audio.js';

const $ = id => document.getElementById(id);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const DEFS = `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#04050d"/><stop offset=".7" stop-color="#131a35"/><stop offset="1" stop-color="#2b2444"/>
  </linearGradient>
  <radialGradient id="glowA"><stop offset="0" stop-color="#ffb347" stop-opacity=".7"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
  <radialGradient id="glowR"><stop offset="0" stop-color="#ff3b3b" stop-opacity=".8"/><stop offset="1" stop-color="#ff3b3b" stop-opacity="0"/></radialGradient>
  <radialGradient id="glowM"><stop offset="0" stop-color="#e9e5d2" stop-opacity=".35"/><stop offset="1" stop-color="#e9e5d2" stop-opacity="0"/></radialGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".28"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></linearGradient>
  <linearGradient id="aur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fe3c0" stop-opacity=".9"/><stop offset=".6" stop-color="#7a5cff" stop-opacity=".35"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></linearGradient>
  <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
</defs>`;

function stars(n, seed, maxY = 520) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++)
    s += `<circle class="tw" style="animation-delay:${(r() * 6).toFixed(1)}s" cx="${(r() * 1600) | 0}" cy="${(r() * maxY) | 0}" r="${(r() * 1.4 + .4).toFixed(1)}" fill="#cdd6ff"/>`;
  return s;
}

const hot = (attrs, label, inner) => `<g class="hot" tabindex="0" role="button" aria-label="${label}" data-label="${label}" ${attrs}>${inner}</g>`;
const nav = (label, room) => hot(`data-go="${room}"`, label,
  `<rect class="navbg" x="24" y="824" width="${label.length * 14 + 44}" height="50" rx="25"/><text class="navtx" x="46" y="857">${label}</text>`);

// ---------------------------------------------------------------- exterior
const exterior = {
  name: 'Static Hill',
  svg(S) {
    let tower = '';
    const xl = y => 1040 + (640 - y) / 490 * 34, xr = y => 1120 - (640 - y) / 490 * 34;
    for (let i = 0; i < 10; i++) {
      const y0 = 640 - i * 49, y1 = y0 - 49;
      tower += `<path d="M${xl(y0)} ${y0}L${xr(y1)} ${y1}M${xr(y0)} ${y0}L${xl(y1)} ${y1}M${xl(y1)} ${y1}H${xr(y1)}"/>`;
    }
    const win = S.onAir ? '#ffcf7a' : '#090c17';
    return `${DEFS}<rect width="1600" height="900" fill="url(#sky)"/>${stars(140, 7)}
    <circle cx="1320" cy="170" r="130" fill="url(#glowM)"/><circle cx="1320" cy="170" r="46" fill="#e9e5d2"/>
    <circle cx="1304" cy="158" r="9" fill="#d6d1bc"/><circle cx="1336" cy="186" r="6" fill="#d6d1bc"/>
    <path d="M0 640Q250 560 520 620T1000 600T1600 610V900H0Z" fill="#0e1328"/>
    <g stroke="#2b3352" stroke-width="3" fill="none">${tower}
      <path d="M1040 640L1074 150M1120 640L1086 150M1080 150V100"/><path d="M1062 400Q1000 450 940 470" stroke-width="2"/></g>
    ${S.onAir ? [0, 1, 2].map(i => `<circle class="wave" style="animation-delay:${i}s" cx="1080" cy="96" r="40" fill="none" stroke="#ff7a59" stroke-width="2"/>`).join('') : ''}
    <circle id="beaconGlow" cx="1080" cy="96" r="46" fill="url(#glowR)"/><circle id="beacon" cx="1080" cy="96" r="7" fill="#ff3b3b"/>
    <path d="M0 770Q380 570 820 618Q1250 645 1600 735V900H0Z" fill="#070a14"/>
    <path d="M735 630L640 900H900L790 630Z" fill="#0d1122"/>
    <rect x="548" y="468" width="424" height="16" fill="#1f2642"/><rect x="560" y="484" width="400" height="148" fill="#151a2e"/>
    <path d="M610 468V430M910 468V430" stroke="#2b3352" stroke-width="4"/>
    <text x="760" y="452" text-anchor="middle" font-size="34" letter-spacing="7" fill="#ffb347">STA<tspan class="flick">T</tspan>IC H<tspan class="flick" style="animation-delay:1.7s">I</tspan>LL RA<tspan fill="#3a3320">D</tspan>IO</text>
    <rect x="590" y="515" width="90" height="56" fill="${win}"/><rect x="842" y="515" width="90" height="56" fill="${win}"/>
    <path d="M635 515V571M590 543H680M887 515V571M842 543H932" stroke="#151a2e" stroke-width="4"/>
    <circle class="flick" cx="760" cy="520" r="34" fill="url(#glowA)"/><circle cx="760" cy="520" r="5" fill="#ffcf7a"/>
    ${hot('data-go="lobby"', 'Go inside', `<rect x="728" y="540" width="64" height="92" fill="#27304f"/><rect x="738" y="550" width="44" height="34" fill="#0b0e1a"/><circle cx="782" cy="592" r="3" fill="#ffb347"/>`)}
    ${hot(`data-say="Final notice. Final-final notice. A flyer for a band that never got past the name."`, 'Mailbox',
      `<rect x="440" y="672" width="7" height="60" fill="#2b3352"/><rect x="422" y="650" width="44" height="26" rx="10" fill="#3a4470"/><rect x="462" y="640" width="4" height="18" fill="#ff3b3b"/>`)}
    ${hot(`data-say="Two hundred feet of rust. The red light at the top still blinks, so something in there has power."`, 'Radio tower',
      `<rect x="1035" y="140" width="90" height="330" fill="transparent"/>`)}`;
  },
  mount(api) {
    return {
      tick(t) {
        const on = api.S.onAir ? .35 + api.eng.level() * 2.5 : Math.sin(t * 2.2) > .5 ? 1 : .12;
        $('beacon').setAttribute('opacity', clamp(on + .2, 0, 1));
        $('beaconGlow').setAttribute('opacity', clamp(on, 0, 1));
      },
    };
  },
};

// ------------------------------------------------------------------- lobby
const door = (x, plate, room, extra = '') => hot(`data-go="${room}"`, plate, `
  <rect x="${x - 12}" y="248" width="224" height="394" fill="#0c0f1c"/><rect x="${x}" y="260" width="200" height="382" fill="#262e4d"/>
  <rect x="${x + 20}" y="282" width="160" height="150" fill="#1d2440"/><rect x="${x + 20}" y="456" width="160" height="164" fill="#1d2440"/>
  <circle cx="${x + 176}" cy="446" r="7" fill="#ffb347"/>${extra}
  <rect x="${x + 10}" y="196" width="180" height="38" fill="#0c0f1c"/><text x="${x + 100}" y="222" text-anchor="middle" font-size="19" letter-spacing="2" fill="#c9cfe8">${plate}</text>`);

const lobby = {
  name: 'Lobby',
  svg: () => `${DEFS}<rect width="1600" height="900" fill="#161b2e"/>
    <path d="M0 640H1600V900H0Z" fill="#0c0f1d"/><path d="M0 640H1600" stroke="#2b3352" stroke-width="6"/>
    <path class="flick" d="M740 0H860L1180 640H420Z" fill="url(#cone)"/><rect x="730" y="0" width="140" height="14" fill="#3a4470"/>
    ${door(140, 'STUDIO A', 'booth', '<circle cx="240" cy="356" r="44" fill="#0b0e1a"/>')}
    ${door(520, 'ARCHIVE', 'vault')}
    ${door(900, 'TRANSMITTER', 'transmitter', '<path d="M920 300H1080L1050 330H950Z" fill="#ffb347"/><text x="1000" y="322" text-anchor="middle" font-size="14" fill="#0c0f1c">KEEP OUT</text>')}
    ${hot(`data-say="Stopped at 3:07. The second hand twitches like it still wants to go."`, 'Wall clock',
      `<circle cx="430" cy="150" r="42" fill="#e9e5d2"/><circle cx="430" cy="150" r="42" fill="none" stroke="#0c0f1c" stroke-width="6"/><path d="M430 150L452 150M430 150L436 118" stroke="#0c0f1c" stroke-width="4"/>`)}
    ${hot(`data-say="A poster: 'Static Hill Radio. All night, every night. Nobody listening but you.'"`, 'Poster',
      `<rect x="768" y="300" width="96" height="140" fill="#3b2a55"/><circle cx="816" cy="350" r="26" fill="none" stroke="#ffb347" stroke-width="3"/><circle cx="816" cy="350" r="12" fill="none" stroke="#ffb347" stroke-width="3"/><path d="M784 404H848M784 418H830" stroke="#c9cfe8" stroke-width="3"/>`)}
    ${hot('data-go="roof"', 'Climb to the roof', `
      <rect x="1190" y="120" width="160" height="520" fill="transparent"/><path d="M1210 640V120M1330 640V120" stroke="#3a4470" stroke-width="8"/>
      ${Array.from({ length: 11 }, (_, i) => `<path d="M1210 ${610 - i * 48}H1330" stroke="#3a4470" stroke-width="6"/>`).join('')}
      <rect x="1190" y="60" width="160" height="60" fill="#05060f"/><text x="1270" y="100" text-anchor="middle" font-size="22" fill="#c9cfe8">ROOF</text>`)}
    <rect x="1400" y="700" width="200" height="200" fill="#1d2238"/><rect x="1388" y="686" width="212" height="18" fill="#2b3352"/>
    ${hot('data-act="bell"', 'Desk bell', `<path d="M1430 686A30 26 0 0 1 1490 686Z" fill="#c9a24a"/><circle cx="1460" cy="656" r="5" fill="#c9a24a"/>`)}
    ${hot('data-act="phone"', 'Telephone', `<rect x="1516" y="656" width="70" height="30" rx="6" fill="#7a2330"/><rect x="1508" y="640" width="86" height="16" rx="8" fill="#9a2d3d"/>`)}
    ${nav('Outside', 'exterior')}`,
  mount(api) {
    const lines = [
      'A dial tone, then a voice far away reading out numbers. It hangs up on you.',
      'The line clicks. Somebody is breathing in time with a song you can almost hear.',
      "'You have reached Static Hill. We are off the air. We are always off the air.'",
    ];
    let n = 0;
    return {
      acts: {
        bell() { api.eng.sfx('bell'); api.say('Ding. Nobody comes. The sound hangs around longer than it should.'); },
        phone() {
          const rows = [697, 770, 852, 941], cols = [1209, 1336, 1477];
          [0, 1, 2, 3].forEach(i => setTimeout(() => api.eng.sfx('dtmf', [rows[(n + i) % 4], cols[(n * 2 + i) % 3]]), i * 160));
          api.say(lines[n++ % lines.length]);
        },
      },
    };
  },
};

// ------------------------------------------------------------------- booth
const TUNE_X = 210, TUNE_W = 580, FAD_TOP = 610, FAD_LEN = 170;
const fx = f => TUNE_X + (f - 88) / 20 * TUNE_W;

const booth = {
  name: 'Studio A',
  svg() {
    let ticks = '';
    for (let f = 88; f <= 108; f++)
      ticks += `<path d="M${fx(f)} 690V${f % 4 ? 706 : 716}" stroke="#8088a8" stroke-width="2"/>${f % 4 ? '' : `<text x="${fx(f)}" y="742" text-anchor="middle" font-size="16" fill="#8088a8">${f}</text>`}`;
    const speaker = x => `<rect x="${x}" y="200" width="200" height="280" rx="10" fill="#0c0f1c"/><circle cx="${x + 100}" cy="270" r="30" fill="#1d2440"/>
      <circle cx="${x + 100}" cy="390" r="70" fill="#1d2440"/><circle class="spk" cx="${x + 100}" cy="390" r="40" fill="#2b3352"/>`;
    return `${DEFS}<rect width="1600" height="900" fill="#14182a"/>
    <rect x="330" y="100" width="940" height="310" fill="#0c0f1c"/><rect x="346" y="116" width="908" height="278" fill="#070912"/>
    <path d="M800 394V250M770 250H830M800 250L840 200" stroke="#1d2440" stroke-width="8" fill="none"/><circle cx="846" cy="192" r="16" fill="#1d2440"/>
    <path d="M346 300L640 116M700 394L1000 116" stroke="#10142a" stroke-width="14" opacity=".6"/>
    <rect x="690" y="30" width="220" height="56" rx="6" fill="#0c0f1c"/><text id="onair" x="800" y="70" text-anchor="middle" font-size="32" letter-spacing="6">ON AIR</text>
    ${speaker(60)}${speaker(1340)}
    <path d="M0 520H1600V900H0Z" fill="#1a1f33"/><path d="M0 520H1600L1560 548H40Z" fill="#232943"/>
    <rect x="180" y="560" width="640" height="250" rx="12" fill="#0d101e"/>
    <rect x="210" y="585" width="230" height="72" fill="#05060c"/><text id="freq" x="325" y="640" text-anchor="middle" font-size="50" fill="#ffb347">88.0</text>
    <text x="460" y="606" font-size="15" fill="#8088a8">FM / MHz</text><text id="stname" x="460" y="644" font-size="24" fill="#5fe3c0"></text>
    <g class="hot" id="tuner" tabindex="0" role="slider" aria-label="Tuning dial" data-label="Tuning dial: drag, scroll or arrow keys" data-drag="tune">
      <rect x="${TUNE_X - 10}" y="680" width="${TUNE_W + 20}" height="72" rx="6" fill="#1b2036"/>${ticks}
      <path id="needle" d="M0 684V748" stroke="#ff3b3b" stroke-width="4"/></g>
    ${hot('data-act="radio"', 'Radio power', `<rect x="200" y="758" width="190" height="46" fill="transparent"/><rect x="210" y="766" width="70" height="30" rx="15" fill="#2b3352"/><circle id="rpowKnob" cx="225" cy="781" r="11" fill="#c9cfe8"/><circle id="rpow" cx="304" cy="781" r="7"/><text x="324" y="787" font-size="16" fill="#8088a8">POWER</text>`)}
    <rect x="880" y="560" width="420" height="250" rx="12" fill="#0d101e"/>
    ${['DRM', 'BAS', 'KEY', 'LED'].map((n, i) => {
      const x = 950 + i * 94;
      return `<g class="hot" tabindex="0" role="slider" aria-label="${n} fader" data-label="${n} fader" data-drag="fader:${i}">
        <rect x="${x - 26}" y="${FAD_TOP - 20}" width="52" height="${FAD_LEN + 40}" fill="transparent"/><rect x="${x - 4}" y="${FAD_TOP}" width="8" height="${FAD_LEN}" rx="4" fill="#2b3352"/>
        <rect id="fad${i}" x="${x - 24}" y="0" width="48" height="22" rx="4" fill="#c9cfe8"/></g>
        <text x="${x}" y="584" text-anchor="middle" font-size="15" fill="#8088a8">${n}</text>`;
    }).join('')}
    <rect x="1340" y="560" width="220" height="170" rx="12" fill="#0d101e"/><rect x="1354" y="574" width="192" height="142" fill="#04140f"/>
    <polyline id="scope" fill="none" stroke="#5fe3c0" stroke-width="2.5"/>
    ${hot(`data-say="Cold coffee with a skin on it. The mug says WORLD'S OKAYEST DJ."`, 'Mug', `<rect x="70" y="566" width="46" height="52" rx="5" fill="#9a2d3d"/><path d="M116 578Q140 592 116 606" fill="none" stroke="#9a2d3d" stroke-width="7"/>`)}
    ${hot(`data-say="The live room behind the glass. One microphone, one chair, and the feeling of having just missed someone."`, 'Live room', `<rect x="346" y="116" width="908" height="278" fill="transparent"/>`)}
    ${nav('Lobby', 'lobby')}`;
  },
  mount(api) {
    const { S, eng } = api;
    const tuner = $('tuner');
    const setFreq = f => { S.freq = Math.round(clamp(f, 88, 108) * 10) / 10; api.refresh(); };
    tuner.addEventListener('wheel', e => { e.preventDefault(); setFreq(S.freq + (e.deltaY < 0 ? .1 : -.1)); }, { passive: false });
    tuner.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setFreq(S.freq + .1);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setFreq(S.freq - .1);
    });
    const spk = [...document.querySelectorAll('.spk')];
    return {
      acts: {
        radio() { S.radioOn = !S.radioOn; eng.sfx('switch'); if (S.radioOn) api.say('The receiver warms up. Sweep the dial and see what is still out there.'); },
      },
      drag: {
        tune: p => setFreq(88 + (p.x - TUNE_X) / TUNE_W * 20),
        fader(p, i) { S.faders[i] = clamp((FAD_TOP + FAD_LEN - p.y) / FAD_LEN, 0, 1); api.refresh(); },
      },
      sync() {
        $('freq').textContent = S.freq.toFixed(1);
        $('needle').setAttribute('transform', `translate(${fx(S.freq)})`);
        $('stname').textContent = !S.radioOn ? 'OFF' : api.radio.station ? api.radio.station.name : '~ static ~';
        $('rpow').setAttribute('fill', S.radioOn ? '#5fe3c0' : '#1d2440');
        $('rpowKnob').setAttribute('cx', S.radioOn ? 265 : 225);
        $('onair').setAttribute('fill', S.onAir ? '#ff3b3b' : '#2a1418');
        S.faders.forEach((v, i) => $('fad' + i).setAttribute('y', FAD_TOP + FAD_LEN - v * FAD_LEN - 11));
      },
      tick() {
        const lv = eng.level(), w = eng.wave;
        spk.forEach(c => c.setAttribute('r', 40 + lv * 24));
        if (!w) return;
        let pts = '';
        for (let i = 0; i < 64; i++) pts += `${1354 + i * 3.05},${645 + (w[i * 4] - 128) * .9} `;
        $('scope').setAttribute('points', pts);
      },
    };
  },
};

// ------------------------------------------------------------------- vault
function shelves(x0, seed) {
  const r = rng(seed), cols = ['#3b2a55', '#27304f', '#7a2330', '#2f5d57', '#8a6a2a', '#3a4470', '#c9cfe8'];
  let s = '';
  for (let row = 0; row < 4; row++) {
    const y = 150 + row * 150;
    s += `<rect x="${x0}" y="${y + 100}" width="460" height="12" fill="#2b3352"/>`;
    for (let x = x0 + 8; x < x0 + 430;) {
      const w = 14 + r() * 22, h = 70 + r() * 28;
      if (r() > .12) s += `<rect x="${x.toFixed(0)}" y="${(y + 100 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${cols[(r() * cols.length) | 0]}"/>`;
      x += w + 3;
    }
  }
  return s;
}
const reel = (id, cx) => `<circle cx="${cx}" cy="430" r="88" fill="#0c0f1c"/><g id="${id}"><circle cx="${cx}" cy="430" r="80" fill="#c9cfe8"/>
  ${[0, 120, 240].map(a => `<circle cx="${cx}" cy="388" r="22" fill="#232943" transform="rotate(${a} ${cx} 430)"/>`).join('')}<circle cx="${cx}" cy="430" r="12" fill="#232943"/></g>`;
const deckBtn = (x, act, label, glyph) => hot(`data-act="${act}"`, label,
  `<rect x="${x}" y="640" width="84" height="52" rx="8" fill="#0c0f1c"/><text x="${x + 42}" y="676" text-anchor="middle" font-size="26" fill="#ffb347" ${act === 'play' ? 'id="playGlyph"' : ''}>${glyph}</text>`);

const vault = {
  name: 'Archive',
  svg: () => `${DEFS}<rect width="1600" height="900" fill="#11152a"/><path d="M0 760H1600V900H0Z" fill="#0a0d19"/>
    <path class="flick" d="M770 60H830L1150 760H450Z" fill="url(#cone)"/><path d="M800 0V50" stroke="#3a4470" stroke-width="4"/><circle cx="800" cy="62" r="14" fill="#ffcf7a"/>
    ${hot(`data-say="Thousands of reels, labelled in the same tidy hand. Weather. Dedications. One just says: DO NOT PLAY AFTER MIDNIGHT."`, 'Tape shelves', shelves(50, 21))}
    ${hot(`data-say="Whole years of somebody talking to the dark. The newest box is dated the night the station went quiet."`, 'Tape shelves', shelves(1090, 34))}
    <rect x="560" y="300" width="480" height="460" rx="16" fill="#232943"/><rect x="580" y="320" width="440" height="220" rx="10" fill="#1a1f33"/>
    ${reel('reelL', 690)}${reel('reelR', 910)}<path d="M690 518Q800 560 910 518" fill="none" stroke="#5a3d2a" stroke-width="4"/>
    <rect x="600" y="560" width="400" height="56" fill="#05060c"/><text id="tapename" x="800" y="596" text-anchor="middle" font-size="19" fill="#5fe3c0"></text>
    ${deckBtn(626, 'prev', 'Previous tape', '&#9664;&#9664;')}${deckBtn(758, 'play', 'Play / stop', '&#9654;')}${deckBtn(890, 'next', 'Next tape', '&#9654;&#9654;')}
    ${hot(`data-say="A note in M.'s handwriting: 'Breakers 1, 3, 4. Never 2. I mean it.'"`, 'Pinned note', `
      <g transform="rotate(-5 800 190)"><rect x="700" y="120" width="200" height="140" fill="#e9e5d2"/><circle cx="800" cy="132" r="6" fill="#ff3b3b"/>
      <text x="800" y="172" text-anchor="middle" font-size="20" fill="#27304f" font-family="cursive">BREAKERS</text>
      <text x="800" y="208" text-anchor="middle" font-size="30" fill="#27304f" font-family="cursive">1 &#183; 3 &#183; 4</text>
      <text x="800" y="242" text-anchor="middle" font-size="18" fill="#9a2d3d" font-family="cursive">never 2!!  - M.</text></g>`)}
    ${nav('Lobby', 'lobby')}`,
  mount(api) {
    const { S, tape } = api;
    let angle = 0, last = 0;
    return {
      acts: {
        play() { api.eng.sfx('switch'); tape.toggle(); },
        prev() { api.eng.sfx('click'); tape.step(-1); },
        next() { api.eng.sfx('click'); tape.step(1); },
      },
      sync() {
        $('tapename').textContent = tape.list[S.tape % tape.list.length].title.slice(0, 36);
        $('playGlyph').textContent = tape.playing ? '■' : '▶';
      },
      tick(t) {
        if (tape.playing) angle += (t - last) * 140;
        last = t;
        $('reelL').setAttribute('transform', `rotate(${angle} 690 430)`);
        $('reelR').setAttribute('transform', `rotate(${angle * 1.3} 910 430)`);
      },
    };
  },
};

// ------------------------------------------------------------- transmitter
const PATTERN = [1, 0, 1, 1, 0];

const transmitter = {
  name: 'Transmitter Room',
  svg: () => `${DEFS}<rect width="1600" height="900" fill="#12162a"/><path d="M0 780H1600V900H0Z" fill="#0a0d19"/>
    <path d="M0 80H1600M0 110H1600M130 110V780" stroke="#232943" stroke-width="14" fill="none"/>
    <rect x="200" y="140" width="700" height="640" rx="10" fill="#1c2135"/><rect x="230" y="170" width="640" height="300" fill="#0c0f1c"/>
    ${[0, 1, 2, 3, 4].map(i => {
      const x = 300 + i * 125;
      return `<circle id="tubeGlow${i}" cx="${x}" cy="330" r="85" fill="url(#glowA)"/><rect x="${x - 34}" y="230" width="68" height="170" rx="34" fill="#27304f" opacity=".7"/>
        <rect id="tube${i}" x="${x - 10}" y="270" width="20" height="100" rx="8" fill="#ffb347"/><rect x="${x - 40}" y="400" width="80" height="40" fill="#3a4470"/>`;
    }).join('')}
    <rect x="390" y="510" width="320" height="200" rx="8" fill="#e9e5d2"/><path d="M430 680A120 120 0 0 1 670 680" fill="none" stroke="#27304f" stroke-width="5"/>
    <path d="M628 588A120 120 0 0 1 670 680" fill="none" stroke="#ff3b3b" stroke-width="8"/>
    <path id="meter" d="M550 680V575" stroke="#0c0f1c" stroke-width="5"/><circle cx="550" cy="680" r="10" fill="#0c0f1c"/>
    <text x="550" y="550" text-anchor="middle" font-size="18" fill="#27304f">OUTPUT kW</text>
    <circle id="txlamp" cx="800" cy="610" r="22"/><text x="800" y="664" text-anchor="middle" font-size="16" fill="#8088a8">CARRIER</text>
    <rect x="1000" y="200" width="460" height="460" rx="10" fill="#232943"/><text x="1230" y="250" text-anchor="middle" font-size="22" letter-spacing="4" fill="#c9cfe8">MAIN BREAKERS</text>
    ${[0, 1, 2, 3, 4].map(i => {
      const x = 1060 + i * 85;
      return hot(`data-act="brk:${i}"`, `Breaker ${i + 1}`, `<rect x="${x - 24}" y="300" width="48" height="200" rx="6" fill="#0c0f1c"/>
        <rect id="brk${i}" x="${x - 17}" y="0" width="34" height="80" rx="5" fill="#c9cfe8"/><text x="${x}" y="550" text-anchor="middle" font-size="30" fill="#ffb347">${i + 1}</text>`);
    }).join('')}
    ${hot(`data-say="DANGER: HIGH VOLTAGE. Scratched into the paint underneath: 'M. keeps the sequence with the tapes.'"`, 'Warning sign',
      `<path d="M1230 690L1300 800H1160Z" fill="#ffb347"/><path d="M1238 730L1218 768H1234L1224 790" fill="none" stroke="#0c0f1c" stroke-width="6"/>`)}
    ${nav('Lobby', 'lobby')}`,
  mount(api) {
    const { S, eng } = api;
    let tripTimer;
    const flip = i => {
      S.breakers[i] = S.breakers[i] ? 0 : 1;
      const was = S.powered;
      S.powered = PATTERN.every((v, k) => v === S.breakers[k]);
      if (S.powered && !was) { eng.sfx('powerup'); api.say('The tubes catch, one by one. Somewhere above you the antenna starts to sing.'); }
      if (!S.powered && was) { S.onAir = false; api.say('The carrier drops. The hill goes quiet again.'); }
    };
    return {
      unmount: () => clearTimeout(tripTimer),
      acts: {
        brk(i) {
          eng.sfx('switch');
          flip(i);
          if (i === 1 && S.breakers[1]) {
            api.say('The lights dip. Hot dust and ozone.');
            tripTimer = setTimeout(() => { eng.sfx('buzz'); flip(1); api.say('Breaker 2 trips with a bang.'); api.refresh(); }, 700);
          }
        },
      },
      sync() {
        S.breakers.forEach((on, i) => {
          $('brk' + i).setAttribute('y', on ? 310 : 410);
          $('tube' + i).setAttribute('opacity', on ? 1 : .08);
          $('tubeGlow' + i).setAttribute('opacity', on ? .9 : 0);
        });
        $('txlamp').setAttribute('fill', S.powered ? '#5fe3c0' : '#3a1418');
      },
      tick(t) {
        const n = S.breakers.filter(Boolean).length;
        const a = -60 + n * 18 + (S.powered ? 20 + eng.level() * 40 + Math.sin(t * 9) * 2 : 0);
        $('meter').setAttribute('transform', `rotate(${clamp(a, -60, 60)} 550 680)`);
      },
    };
  },
};

// -------------------------------------------------------------------- roof
const NOTE_STARS = [[180, 150], [330, 300], [470, 110], [610, 240], [760, 90], [860, 330], [960, 170], [1330, 120], [1440, 290], [1520, 80]];
const PENTA = [0, 2, 4, 7, 9];

const roof = {
  name: 'Roof',
  svg: S => `${DEFS}<rect width="1600" height="900" fill="url(#sky)"/>${stars(170, 99, 600)}
    <g id="aurora" filter="url(#soft)">${[0, 1, 2].map(i => `<path id="aur${i}" fill="url(#aur)"/>`).join('')}</g>
    ${NOTE_STARS.map(([x, y], i) => hot(`data-act="star:${i}"`, 'A bright star',
      `<circle cx="${x}" cy="${y}" r="26" fill="transparent"/><path class="tw" style="animation-delay:${i * .7}s" d="M${x} ${y - 13}L${x + 3} ${y - 3}L${x + 13} ${y}L${x + 3} ${y + 3}L${x} ${y + 13}L${x - 3} ${y + 3}L${x - 13} ${y}L${x - 3} ${y - 3}Z" fill="#fff6d6"/>`)).join('')}
    <path d="M0 640Q300 600 700 630T1600 610V900H0Z" fill="#0b0f20"/>
    ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97 + 30) % 1600}" cy="${632 + (i * 37) % 30}" r="1.6" fill="#ffcf7a" opacity=".6"/>`).join('')}
    <path d="M0 720H1600V900H0Z" fill="#12162a"/><rect x="0" y="700" width="1600" height="24" fill="#1c2135"/>
    <g stroke="#3a4470" stroke-width="6" fill="none"><path d="M1180 720V140M1120 720L1180 420L1240 720M1130 300H1230M1145 220H1215M1155 380H1205"/></g>
    ${S.powered ? [0, 1, 2].map(i => `<circle class="wave" style="animation-delay:${i}s" cx="1180" cy="140" r="40" fill="none" stroke="#5fe3c0" stroke-width="2"/>`).join('') : ''}
    <circle cx="1180" cy="136" r="8" fill="${S.powered ? '#5fe3c0' : '#3a4470'}"/>
    ${hot('data-act="box"', 'Junction box', `<rect x="930" y="600" width="170" height="110" rx="6" fill="#232943"/><rect x="946" y="620" width="138" height="46" fill="#05060c"/>
      <text x="1015" y="652" text-anchor="middle" font-size="24" fill="#5fe3c0">${S.powered ? 'TX 103.7' : ''}</text><path d="M1100 660Q1140 680 1150 720" fill="none" stroke="#3a4470" stroke-width="5"/>`)}
    ${hot('data-go="lobby"', 'Hatch', `<rect x="300" y="730" width="200" height="110" fill="#05060c"/><path d="M300 730L340 660H540L500 730Z" fill="#2b3352"/>`)}
    ${nav('Down the ladder', 'lobby')}`,
  mount(api) {
    const { S, eng } = api;
    $('aurora').setAttribute('opacity', S.onAir ? .75 : S.powered ? .4 : 0);
    return {
      acts: {
        star(i, el) {
          eng.sfx('star', 440 * 2 ** ((PENTA[i % 5] + 12 * Math.floor(i / 5) - 9) / 12));
          el.classList.remove('ping');
          void el.getBoundingClientRect(); // restart the animation
          el.classList.add('ping');
        },
        box() {
          api.say(S.powered
            ? 'The display glows: TX 103.7. The hill is transmitting. Is anything tuned in?'
            : 'A junction box with a dead display. The antenna above it is just cold metal.');
        },
      },
      tick(t) {
        if (!S.powered) return;
        const fd = eng.spectrum();
        for (let b = 0; b < 3; b++) {
          let d = '';
          for (let i = 0; i <= 16; i++) {
            const y = 230 + b * 70 - fd[(i * 3 + b * 9) % 96] / 255 * 190 - 30 * Math.sin(t * .5 + i * .6 + b * 2);
            d += `${i ? 'L' : 'M'}${i * 100} ${y.toFixed(0)}`;
          }
          $('aur' + b).setAttribute('d', d + 'L1600 600L0 600Z');
        }
      },
    };
  },
};

export const ROOMS = { exterior, lobby, booth, vault, transmitter, roof };
