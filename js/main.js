import { Engine, FOUND_TAPES } from './audio.js';
import { ROOMS } from './rooms.js';

const $ = s => document.querySelector(s);
const KEY = 'static-hill-v1';
const fresh = () => ({
  room: 'exterior', radioOn: false, freq: 91.5, faders: [.8, .8, .8, .8],
  breakers: [0, 0, 0, 0, 0], powered: false, onAir: false, tape: 0,
});

const S = fresh();
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* corrupt or blocked storage */ }
if (!ROOMS[S.room]) S.room = 'exterior';

const eng = new Engine();
const stage = $('#stage');
let cur = {}; // the mounted room's { acts, drag, sync, tick, unmount }

const tape = {
  list: [...FOUND_TAPES],
  playing: false,
  current() { return this.list[S.tape % this.list.length]; },
  toggle() {
    this.playing = !this.playing;
    if (this.playing) eng.playTape(this.current(), () => { this.step(1); refresh(); });
    else eng.stopTape();
  },
  step(n) {
    S.tape = (S.tape + n + this.list.length) % this.list.length;
    if (this.playing) eng.playTape(this.current(), () => { this.step(1); refresh(); });
  },
};

const api = { S, eng, tape, radio: {}, say, go, refresh };

function say(text) {
  const el = $('#caption');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth; // restart the fade
  el.classList.add('show');
}

let lockTimer = null;
function refresh() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage blocked */ }
  api.radio = eng.apply(S);
  cur.sync?.();
  // Holding the hill's own frequency for a moment puts the station back on the air.
  const locked = api.radio.station?.secret && !S.onAir;
  if (locked && !lockTimer) {
    lockTimer = setTimeout(() => {
      lockTimer = null;
      if (!api.radio.station?.secret) return;
      S.onAir = true;
      eng.sfx('onair');
      say('The ON AIR sign stutters, then holds. Static Hill is broadcasting again. Go and look at the sky.');
      refresh();
    }, 2500);
  } else if (!locked && lockTimer) {
    clearTimeout(lockTimer);
    lockTimer = null;
  }
}

function render() {
  cur.unmount?.();
  const room = ROOMS[S.room];
  stage.innerHTML = room.svg(S);
  cur = room.mount(api) || {};
  $('#roomname').textContent = room.name;
  $('#label').textContent = '';
  refresh();
}

function go(room) {
  eng.sfx('door');
  stage.classList.add('out');
  setTimeout(() => {
    S.room = room;
    render();
    stage.classList.remove('out');
  }, 280);
}

function activate(el) {
  const d = el.dataset;
  if (d.go) return go(d.go);
  if (d.say) { eng.sfx('click'); return say(d.say); }
  if (d.act) {
    const [name, arg] = d.act.split(':');
    cur.acts?.[name]?.(arg === undefined ? undefined : +arg, el);
    refresh();
  }
}

const target = e => e.target.closest?.('[data-go],[data-say],[data-act]');
stage.addEventListener('click', e => { const el = target(e); if (el) activate(el); });
stage.addEventListener('keydown', e => {
  const el = target(e);
  if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); activate(el); }
});
const showLabel = e => { $('#label').textContent = e.target.closest?.('[data-label]')?.dataset.label || ''; };
stage.addEventListener('pointerover', showLabel);
stage.addEventListener('focusin', showLabel);

// Dragging (tuning dial, faders): convert the pointer to stage coordinates.
let dragging = null;
const stagePoint = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(stage.getScreenCTM().inverse());
stage.addEventListener('pointerdown', e => {
  const el = e.target.closest?.('[data-drag]');
  if (!el) return;
  const [name, arg] = el.dataset.drag.split(':');
  const fn = cur.drag?.[name];
  if (!fn) return;
  dragging = p => fn(p, +arg);
  stage.setPointerCapture(e.pointerId);
  dragging(stagePoint(e));
});
stage.addEventListener('pointermove', e => dragging?.(stagePoint(e)));
const endDrag = () => { dragging = null; };
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

$('#mute').addEventListener('click', e => {
  eng.mute(!eng.muted);
  e.target.textContent = eng.muted ? 'sound: off' : 'sound: on';
});
$('#reset').addEventListener('click', () => {
  if (tape.playing) tape.toggle();
  Object.assign(S, fresh());
  render();
  say('The hill forgets you were ever here.');
});
$('#enter').addEventListener('click', () => {
  eng.start();
  $('#intro').classList.add('gone');
  refresh();
  say(S.onAir ? 'Static Hill is on the air.' : 'The station at the top of the hill went dark years ago. The door is not locked.');
});

// The user's own tracks, listed in tracks/tracks.json, go on the deck first.
fetch('tracks/tracks.json').then(r => r.json()).then(list => {
  const mine = list.filter(t => t.file).map(t => ({ title: t.title || t.file, file: 'tracks/' + t.file }));
  tape.list = [...mine, ...FOUND_TAPES];
  cur.sync?.();
}).catch(() => { /* no manifest: found tapes only */ });

render();
requestAnimationFrame(function frame(ms) {
  cur.tick?.(ms / 1000);
  requestAnimationFrame(frame);
});
