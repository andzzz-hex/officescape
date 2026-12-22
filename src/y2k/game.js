// The run itself: player physics, hazards, pickups, the boss and the camera.
import * as THREE from 'three';
import { Pad } from './pad.js';
import { K, FLAVOURS, ZONE_TEXT, HIT, TOAST, ASKS, DEMANDS, EVENTS, HYPNO, dateLabel, isBugged, css } from './config.js';
import { rnd, RNG, clamp } from '../core/rng.js';
import { dayMods } from '../core/run.js';
import { BUBBLES, HIT_TOASTS, PLAYER_REPLIES, PICKUP_TOASTS, emailSubject, fileName } from '../config/text.js';
import { generateDay, BOX } from './level.js';
import { make, portal, floorTile, setFlavour, popups } from './props.js';
import { Person, randomSpec, BOSS_SPEC } from './people.js';
import { U, forget } from './gfx.js';
import { Save } from './save.js';
import { Sfx } from './audio.js';

const laneX = (l) => (l - 1) * K.LANE;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const PEOPLE = new Set(['chatter', 'intern', 'manager', 'ambush']);
const PICK = new Set(['coffee', 'donut', 'headphones', 'file', 'stapler']);

export class Game {
  constructor(gfx, ui) {
    this.gfx = gfx; this.ui = ui; this.geoCache = {}; this.time = 0; this.state = 'idle';
    this.parts = []; this.cast = []; this.ents = []; this.mods = {};
    this._particles();
  }

  _particles() {
    const n = 140, g = new THREE.BufferGeometry();
    this.pp = new Float32Array(n * 3).fill(-99); this.pc = new Float32Array(n * 3); this.pv = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, t: 0 })); this.pi = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3));
    // four-point sparkles
    const m = new THREE.ShaderMaterial({
      vertexColors: true, transparent: true, depthWrite: false, uniforms: { uBend: U.uBend, uS: { value: 1 } },
      vertexShader: 'varying vec3 c; uniform vec2 uBend; uniform float uS; void main(){ c=color; vec3 p=position; float d=max(0.,abs(cameraPosition.z-p.z)-4.); p.xy+=uBend*d*d; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=uS/max(.5,-v.z); }',
      fragmentShader: 'varying vec3 c; void main(){ vec2 p=abs(gl_PointCoord-.5)*2.; float s=sqrt(p.x)+sqrt(p.y); if(s>1.) discard; gl_FragColor=vec4(mix(c,vec3(1.),step(s,.72)),1.); }',
    });
    this.sparks = new THREE.Points(g, m); this.sparks.frustumCulled = false; this.sparks.renderOrder = 5;
    this.gfx.noMirror.add(this.sparks);
  }
  burst(x, y, z, color, n = 8, sp = 4) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) { const k = this.pi = (this.pi + 1) % this.pv.length, v = this.pv[k]; this.pp.set([x, y, z], k * 3); this.pc.set([c.r, c.g, c.b], k * 3); v.x = rnd.range(-1, 1) * sp; v.y = rnd.range(0, 1.3) * sp; v.z = rnd.range(-1, 1) * sp - this.v * 0.6; v.t = rnd.range(0.3, 0.6); }
  }

  // ── Setup ────────────────────────────────────────────────────────────
  clear() {
    const { world, floors, noMirror } = this.gfx;
    const free = (o) => o.traverse((m) => { if (m.material?.userData.own) forget(m.material); });
    free(world); world.clear(); floors.clear();
    for (const o of [...noMirror.children]) if (o !== this.sparks) noMirror.remove(o);
    this.ents = []; this.chunks = new Map(); this.shadows = []; this.boss = null; this.ui.clearBubbles();
  }
  flavourFor(day) { return FLAVOURS[(Save.data.flavour + day - 1) % FLAVOURS.length]; }

  _world(day, dark) {
    this.clear();
    const next = this.flavourFor(day);
    if (this.fl !== next) { for (const p of Object.values(this.geoCache)) Object.values(p).forEach((g) => g.dispose()); this.geoCache = {}; }
    this.fl = next; setFlavour(next, isBugged(day)); U.uShine.value = next.style === 'future' ? 1 : 0.6; U.uLane.value = next.style === 'future' ? 0.75 : 0.45;
    document.documentElement.style.cssText = `--main:${css(next.main)};--deep:${css(next.deep)};--soft:${css(next.soft)};--pop:${css(next.pop)}`;
    this.baseDark = dark ? 0.85 : 0; this.dark = this.baseDark;
    this.fogC = new THREE.Color(next.fog); this.nightC = new THREE.Color(0x0b1420);
    this.player = new Person({ ...Save.data.worker, player: true }, next, this.geoCache);
    this.gfx.world.add(this.player);
    this.shadow = this._shadow(); this.gfx.rearHide = this.player;
    this.v = 0; this.s = 6; this.x = 0; this.y = 0; this.vy = 0; this.lane = 1; this.runT = 0; this.camX = 0;
  }
  _shadow(w = 1.1) { const m = make('shadow'); m.scale.set(w, 1, w); this.gfx.noMirror.add(m); return m; }

  // Attract mode behind the menu
  attract() {
    this._world(1, false);
    this.data = { length: 1e9, items: [], rows: [], exit: 1e9, zones: [] };
    const types = ['openplan', 'hallway', 'cubicles', 'kitchen', 'meeting', 'copy', 'exec'];
    for (let i = 0; i < 400; i++) this.data.zones.push({ type: types[i % 7], s0: i * 64, s1: (i + 1) * 64 });
    this.state = 'attract'; this.s = 40; this.zi = 0; this.itemI = 0;
    const p = this.gfx.post.uniforms; p.uGlitch.value = 0; p.uHyp.value = 0; U.uParty.value = 0; Sfx.party = false; p.uHurt.value = 0; p.uWarp.value = 0;
    this.gfx.rearBox = null; Sfx.mode = 'menu'; Sfx.heat = 0; Sfx.muffled = false;
  }

  start(run) {
    this.run = run;
    const { mods, mod } = dayMods(run); this.mods = mods; this.mod = mod;
    const has = (p) => run.perks.includes(p); this.has = has;
    const day = run.day;
    this._world(day, mods.dark);
    const cr = new RNG(run.seed); this.cast = Array.from({ length: 8 }, () => randomSpec(cr));
    this.base = K.SPEED + Math.min(day, 10) * K.SPEED_DAY - K.SPEED_DAY;
    this.data = generateDay(day, run.seed + day * 7919, mods, this.base);
    this.clock0 = K.FIVE_PM - Math.round(this.data.par * K.CLOCK_SCALE);
    this.elapsed = 0; this.lost = 0; this.lostShown = 0; this.banked = false; this.after5 = false; this.itemI = 0; this.zi = -1; this.files = []; this.combo = 0; this.comboT = 0; this.scoreK = has('bonus') ? 1.25 : 1;
    this.sanity = Math.min(run.sanity, run.maxSanity); this.stress = 0; this.freeHit = has('friday');
    Object.assign(this, { slideT: 0, dashT: 0, dashCd: 0, invT: 0, slowT: 0, boostT: 0, dndT: has('dnd') ? K.DND_S + 2 : 0, slipT: 0, hurt: 0, shake: 0, buf: null, bufT: 0, trailT: 0 });
    this.bossGap = K.BOSS_START; this.bossWait = 0; this.bossSay = 3; this.bossX = 0;
    this.bossV = K.BOSS_SPEED * (1 + (mods.boss - 1) * 0.6) * (has('union') ? 0.93 : 1);
    this.hyp = 0; this.hypHold = 0; this.party = 0; this.evI = -1; this.confT = 0;
    this.emailT = 3.5; this.stormT = 0; this.emailEvery = 2.2 / mods.emails / (1 + day * 0.08) * (has('inbox') ? 1.67 : 1);
    this.boss = new Person(BOSS_SPEC, this.fl, this.geoCache); this.gfx.world.add(this.boss); this.bossSh = this._shadow(1.7);
    const lift = make('liftFrame'); lift.position.z = -this.data.exit; this.lift = lift; lift.visible = false; this.gfx.world.add(lift);
    this.doors = [-1, 1].map((d) => { const o = make('liftDoor'); o.position.set(d * 2.9, 0, -this.data.exit - 0.25); o.visible = false; this.gfx.world.add(o); return o; });
    this.state = 'run'; this.introT = 1.3; this.endT = 0;
    this.gfx.post.uniforms.uGlitch.value = 0; this.glitchT = 6;
    Sfx.mode = 'game'; Sfx.muffled = false;
    this.ui.banner(dateLabel(day), mod ? `Today: ${mod.name.toLowerCase()}` : 'Reach the elevator. Avoid everyone.');
  }

  // ── Input ────────────────────────────────────────────────────────────
  act(a) {
    if (this.state !== 'run') return;
    if (a === 'dash') return this._dash();
    this.buf = a; this.bufT = K.BUFFER_S;
  }
  _input(dt) {
    if (!this.buf || this.slipT > 0) return;
    const a = this.buf; let ok = false;
    if (a === 'left' || a === 'right') {
      const l = this.lane + (a === 'left' ? -1 : 1); ok = true;
      if (l >= 0 && l <= 2) { this.lane = l; Sfx.play('lane'); } else this.shake = Math.max(this.shake, 0.12);
    } else if (a === 'jump' && this.y <= 0.02) { this.vy = K.JUMP_V * (this.has('shoes') ? 1.07 : 1); this.y = 0.03; this.slideT = 0; ok = true; Sfx.play('jump'); this.burst(this.x, 0.1, -this.s, 0xffffff, 4, 2);
    } else if (a === 'slide') {
      if (this.y > 0.02) { this.vy = K.DROP_V; this.wantSlide = true; ok = true; } else { this.slideT = K.SLIDE_S; ok = true; Sfx.play('slide'); }
    }
    this.bufT -= dt; if (ok || this.bufT <= 0) this.buf = null;
  }
  _dash() {
    if (this.dashCd > 0 || this.slipT > 0) return;
    this.dashT = K.DASH_S; this.dashCd = K.DASH_CD * (this.has('cardio') ? 0.65 : 1);
    Pad.rumble(0, 0.35, 90); Sfx.play('dash'); if (!this.has('cardio')) this.addStress(K.STRESS_DASH);
  }

  // ── Condition ────────────────────────────────────────────────────────
  get mult() { return Math.min(K.COMBO_MAX, 1 + Math.floor(this.combo / K.COMBO_STEP)); }
  // `lost` minutes roll onto the display instead of jumping
  get clockNow() { return this.clock0 + this.elapsed * K.CLOCK_SCALE; }
  get clock() { return this.clockNow + this.lostShown; }
  get overtime() { return Math.max(0, Math.floor(this.clockNow + this.lost) - K.FIVE_PM); }
  lose(kind) { if (this.state !== 'run') return; const m = K.LOST[kind]; this.lost += m * 60; this.ui.lost(m); }
  // Books today's overtime exactly once, however the day ends
  bank() {
    if (this.banked) return; this.banked = true;
    const r = this.run, over = this.overtime; r.totalOvertime += over; (r.timesheet = r.timesheet || []).push({ day: r.day, over });
    Save.data.overtime += over; Save.write();
  }
  score(n) { const p = Math.round(n * this.mult * this.scoreK); this.run.score += p; return p; }
  bump(n = 1) { const m = this.mult; this.combo += n; this.comboT = K.COMBO_S; if (this.mult > m) this.ui.pop(`x${this.mult}`); }
  breakCombo() { this.combo = 0; }
  addStress(n) {
    if (this.state !== 'run') return;
    this.stress += n;
    if (this.stress >= 100) { this.stress = 0; this.slowT = 1.6; this.lose('panic'); this._damage(K.PANIC_HIT); this.ui.toast(rnd.pick(HIT_TOASTS.panic), 'bad'); Sfx.play('panic'); }
  }
  hit(n, stress, slow, msg, kind = 'hit') {
    if (this.invT > 0 || this.state !== 'run') return false;
    if (this.freeHit) { this.freeHit = false; this.invT = K.INV_S; this.ui.toast('Telecommuting: that one missed you', 'good'); return false; }
    this.lose(kind); this._damage(n); this.slowT = Math.max(this.slowT, slow); if (msg) this.ui.toast(rnd.pick(msg), 'bad');
    this.breakCombo(); this.addStress(stress); return true;
  }
  _damage(n) {
    this.sanity = Math.max(0, this.sanity - n); this.invT = K.INV_S; this.hurt = 1; this.shake = 0.5; this.run.stats.hits++;
    Pad.rumble(0.9, 0.6, 220); Sfx.play('hit'); this.burst(this.x, 1.2, -this.s - 0.4, 0xffd23c, 14, 6);
    if (this.sanity <= 0) this._burnout();
  }
  chat(e, stress, slow, pool) { // a coworker got you talking
    if (this.invT > 0 || this.state !== 'run') return;
    if (this.freeHit) return this.hit(0);
    this.ui.bubble(e.id, rnd.pick(pool)); this.slowT = Math.max(this.slowT, slow); this.invT = 0.9; this.lose('chat'); this.run.stats.interrupts++; this.breakCombo();
    this.ui.toast(`You: "${rnd.pick(PLAYER_REPLIES)}"`); this.shake = 0.2; Pad.rumble(0.25, 0.5, 260); Sfx.play('talk'); this.addStress(stress);
  }
  dodge(e, x, y) {
    if (e.dodged) return; e.dodged = true;
    this.run.stats.dodges++; this.bump(3); const p = this.score(K.SCORE_DODGE);
    this.ui.toast(`${rnd.pick(PICKUP_TOASTS.dodge)} +${p}`, 'good'); this.burst(x, y, -this.s - 0.5, this.fl.pop, 16, 7); Sfx.play('dodge');
    e.fling = { vx: (x >= this.x ? 1 : -1) * 6, vy: 6 };
  }

  // ── Entities ─────────────────────────────────────────────────────────
  // Slipping past someone who wanted something is the core score source
  evade(e) {
    e.evaded = true; const st = this.run.stats; st.evaded = (st.evaded || 0) + 1; this.bump();
    this.score(K.SCORE_EVADE); this.burst(e.x, 1.3, -this.s, this.fl.pop, 5, 3); Sfx.play('evade', this.combo);
  }
  _ambush(e, dt, d, dnd) {
    if (e.mode === 'idle') {
      if (d > Math.max(13, this.v * K.AMBUSH_S * (this.has('magnet') ? 0.88 : 1)) || dnd) { if (e.kind === 'chair') e.obj.pose('sit', 0, 1); return; }
      // Go for the player's lane; a second ambusher takes a different one, so one lane always stays open
      const taken = this.ents.filter((o) => o !== e && o.type === 'ambush' && o.s === e.s && o.mode !== 'idle').map((o) => o.to);
      let to = this.lane; if (e.kind === 'door' && Math.abs(to - (e.side + 1)) === 2) to = 1;
      if (taken.includes(to)) to = to === 1 ? e.side + 1 : 1;
      if (taken.includes(to)) to = [0, 1, 2].find((l) => !taken.includes(l));
      e.to = to; e.mode = 'go'; e.obj.visible = true; this.ui.bubble(e.id, rnd.pick(e.bossy ? DEMANDS : ASKS), e.bossy ? 'red' : ''); Sfx.play(e.kind === 'door' ? 'door' : 'roll');
    }
    if (e.leaf) e.leaf.rotation.y = damp(e.leaf.rotation.y, e.side > 0 ? -1.75 : 1.75, 13, dt);
    if (e.done) return;
    const dx = laneX(e.to) - e.x, sp = (e.kind === 'door' ? 8 : 9.5) * dt, moving = Math.abs(dx) > 0.05;
    e.x += clamp(dx, -sp, sp);
    if (e.kind === 'chair') { e.obj.pose('sit', e.t * 4, 1); e.obj.rotation.y = damp(e.obj.rotation.y, Math.PI + (moving ? -Math.sign(dx) * 0.8 : Math.sin(e.t * 5) * 0.2), 9, dt); e.obj.rotation.z = moving ? Math.sign(dx) * 0.12 : 0; } else { e.obj.rotation.y = Math.PI + (moving ? -Math.sign(dx) * 1.2 : 0); e.obj.pose(moving ? 'run' : 'wave', e.t * (moving ? 15 : 5), Math.min(1, dt * 16)); }
  }
  _spawn(it) {
    const e = { ...it, id: `e${this._id = (this._id || 0) + 1}`, x: laneX(it.lane), y: 0, t: it.phase || 0 };
    const add = (o) => { this.gfx.world.add(o); return o; };
    if (it.type === 'ambush') {
      e.obj = add(new Person(rnd.pick(this.cast), this.fl, this.geoCache)); e.obj.rotation.y = Math.PI; e.sh = this._shadow(); e.cls = 'person'; e.mode = 'idle'; e.x = it.side * (it.kind === 'door' ? 4.75 : 4.05); e.extra = [];
      if (it.kind === 'chair') e.obj.add(make('chair'));
      else {
        e.obj.visible = false; const box = add(make('popdoor')); box.position.z = -it.s; if (it.side < 0) box.rotation.y = Math.PI;
        e.leaf = add(make('popleaf', it.v)); e.leaf.position.set(it.side * 4.17, 0, -it.s - 0.65); e.extra.push(box, e.leaf); // hinged on the far edge
      }
    } else if (it.type === 'values') { e.obj = add(make('values', it.v)); e.spin = make('spiral'); e.spin.position.set(0, 1.83, 0.07); e.obj.add(e.spin); }
    else if (PEOPLE.has(it.type)) {
      e.obj = add(new Person(rnd.pick(this.cast), this.fl, this.geoCache)); e.obj.rotation.y = Math.PI; e.sh = this._shadow(); e.cls = 'person'; e.mode = 'idle';
      if (it.type === 'manager') { e.strip = make('strip'); e.strip.visible = false; this.gfx.noMirror.add(e.strip); }
    } else if (it.type === 'roller') { e.obj = add(make('chair')); e.sh = this._shadow(); e.cls = 'chair'; }
    else if (it.type === 'email') {
      e.obj = add(make('email')); e.y = 1.32; e.cls = 'email'; e.sh = this._shadow(0.8);
      e.wings = [-1, 1].map((s) => { const w = make('wing'); w.scale.x = s; w.position.set(s * 0.45, 0.1, 0); e.obj.add(w); return w; });
    } else if (PICK.has(it.type)) { e.obj = add(make(it.type)); e.pick = true; e.y = it.y || 1.0; e.sh = this._shadow(0.7); e.obj.scale.setScalar(1.25); }
    else {
      e.obj = add(make(it.type, it.v || 0));
      if (it.popup) { e.pop = new Person(rnd.pick(this.cast), this.fl, this.geoCache); e.pop.rotation.y = Math.PI; e.pop.position.set(0.4, -1.2, -0.5); e.obj.add(e.pop); }
    }
    this.ents.push(e); this._place(e); return e;
  }
  _place(e) { e.obj.position.set(e.x, e.y, -e.s); if (e.sh) e.sh.position.set(e.x, 0, -e.s); if (e.strip) e.strip.position.set(e.x, 0, -e.s + 12); }
  _kill(e) {
    e.gone = true; this.ui.bubble(e.id, null);
    e.obj.traverse((m) => { if (m.material?.userData.own) forget(m.material); });
    e.obj.removeFromParent(); e.sh?.removeFromParent(); e.strip?.removeFromParent(); e.extra?.forEach((o) => o.removeFromParent());
  }

  _update(e, dt, prevS) {
    const d = e.s - this.s; e.t += dt;
    if (e.fling) { e.fling.vy -= 18 * dt; e.x += e.fling.vx * dt; e.y += e.fling.vy * dt; e.s += (this.v + 4) * dt; e.obj.rotation.z -= e.fling.vx * dt * 1.4; this._place(e); if (e.sh) e.sh.visible = false; if (e.y < -4) this._kill(e); return; }
    if (d < -9) return this._kill(e);
    if (e.cls === 'person' && d < -0.7 && !e.done && !e.evaded && e.mode !== 'idle' && this.state === 'run') this.evade(e);
    if (!e.pick && d < -1.3) { e.obj.visible = false; if (e.sh) e.sh.visible = false; } // never block the camera

    if (e.pick) {
      e.obj.rotation.y += dt * 2; e.y = 1 + Math.sin(e.t * 4) * 0.1;
      this._place(e);
      const reach = Math.max(0.65, (this.s - prevS) + 0.4), h = this.slideT > 0 ? 0.55 : 0.95;
      if (d < 0.65 && d > -reach && Math.abs(e.x - this.x) < 0.95 && Math.abs(e.y - this.y - h) < 1.05) this._collect(e);
      return;
    }

    const dnd = this.dndT > 0;
    if (e.type === 'ambush') this._ambush(e, dt, d, dnd);
    else if (e.type === 'values') {
      e.spin.rotation.z -= dt * 4;
      if (!dnd && this.dashT <= 0 && d > 0 && d < K.GAZE && Math.abs(e.x - this.x) < 1.1) this.gazing = true;
    } else if (e.type === 'chatter' || e.type === 'intern') {
      if (e.mode === 'idle' && d < (this.has('magnet') ? 26 : 34) && !dnd) { e.mode = 'go'; this.ui.bubble(e.id, rnd.pick(BUBBLES[e.type])); if (d > 0) Sfx.play('alert'); }
      let moving = false;
      if (e.type === 'chatter' && e.mode === 'go' && d > 6 && !dnd && !e.done) { const dx = this.x - e.x, m = Math.min(Math.abs(dx), (this.has('magnet') ? 1.4 : 2.1) * dt); e.x += Math.sign(dx) * m; moving = Math.abs(dx) > 0.15; }
      if (e.type === 'intern' && !e.done) { e.x = Math.sin(e.t * 1.15) * K.LANE * 1.05; moving = true; }
      e.obj.rotation.y = Math.PI + (moving ? (e.type === 'intern' ? -Math.cos(e.t * 1.15) : -Math.sign(this.x - e.x)) * 0.9 : 0);
      e.obj.pose(moving ? 'walk' : 'wave', e.t * (moving ? 9 : 4), Math.min(1, dt * 12));
    } else if (e.type === 'manager') {
      if (e.mode === 'idle' && d < 62 && !dnd) { e.mode = 'warn'; e.strip.visible = true; this.ui.bubble(e.id, rnd.pick(BUBBLES.manager), 'red'); Sfx.play('alert'); }
      if (e.mode === 'warn' && d < 44) e.mode = 'charge';
      if (e.mode === 'warn') e.strip.children[0].visible = Math.sin(e.t * 18) > -0.4;
      if (e.mode === 'charge' && !e.done) { e.s -= 9 * dt; e.strip.children[0].visible = d > 3; }
      e.obj.pose(e.mode === 'charge' ? 'run' : 'wave', e.t * 13, Math.min(1, dt * 12));
    } else if (e.type === 'roller') { e.x = Math.sin(e.t * 1.5) * K.LANE * 1.15; e.obj.rotation.y += dt * 5; }
    else if (e.type === 'email') { e.s -= 8 * dt; e.obj.rotation.z = Math.sin(e.t * 6) * 0.14; e.wings.forEach((w, i) => { w.rotation.z = Math.sin(e.t * 24) * 0.8 * (i ? 1 : -1); }); }
    if (e.pop) { const up = d < 24 && !dnd; if (up && !e.up) { e.up = true; this.ui.bubble(e.id, rnd.pick(BUBBLES.popup)); Sfx.play('alert'); } e.pop.position.y = damp(e.pop.position.y, up ? 0.15 : -1.2, 9, dt); e.pop.pose('wave', e.t * 5, 1); }
    this._place(e);
    const lab = PEOPLE.has(e.type) || e.pop; if (lab) this.ui.track(e.id, e.x + (e.pop ? 0.4 : 0), 2.25, -e.s, d);

    // Swept collision
    const b = BOX[e.cls];
    if (!b || e.done) return;
    if (d > b.d + 0.25 || d < -b.d - 0.1 - (this.s - prevS)) return;
    if (Math.abs(e.x - this.x) > b.w + 0.22) return;
    const lo = this.y + 0.08, hi = this.y + (this.slideT > 0 ? 0.85 : 1.7);
    if (hi < b.y0 || lo > b.y1) return;
    this._touch(e, dnd);
  }

  _touch(e, dnd) {
    const human = e.cls === 'person', soft = human || e.type === 'email' || e.type === 'roller';
    if (soft && this.dashT > 0) return this.dodge(e, e.x, 1.2);
    if (dnd && (human || e.type === 'email')) { e.done = true; this.burst(e.x, 1.4, -e.s, this.fl.soft, 8); if (e.type === 'email') { this.ui.toast('Auto-reply: out of office', 'good'); this._kill(e); } return; }
    if (e.type === 'values') { // walked straight into the message
      if (this.dashT > 0 || dnd) { e.done = true; e.fling = { vx: (e.x >= this.x ? 1 : -1) * 5, vy: 7 }; return; }
      e.done = true; this.hyp = 1; this.hypHold = 0.9; this.lose('values'); this.breakCombo(); this.addStress(5); e.fling = { vx: 4, vy: 6 }; this.ui.toast(rnd.pick(HYPNO), 'hyp'); Sfx.play('hypno'); return;
    }
    if (this.invT > 0) return;
    e.done = true;
    if (e.type === 'ambush') return e.bossy ? void this.hit(15, 16, 0.85, HIT_TOASTS.manager, 'manager') : this.chat(e, 16, 0.95, ASKS);
    if (e.type === 'chatter') return this.chat(e, 18, 0.95, BUBBLES.chatter);
    if (e.type === 'intern') return this.chat(e, 12, 0.7, BUBBLES.intern);
    if (e.type === 'manager') { this.hit(17, 17, 0.8, HIT_TOASTS.manager, 'manager'); return; }
    if (e.type === 'roller') { if (this.hit(8, 6, 0.5, HIT_TOASTS.roller)) e.fling = { vx: 5, vy: 5 }; return; }
    if (e.type === 'email') { if (this.hit(9, 13, 0.3, null, 'email')) { this.run.stats.emails++; this.ui.toast(emailSubject(rnd), 'bad'); Sfx.play('email'); } return this._kill(e); }
    if (e.type === 'puddle') { this.slipT = 0.55; this.slowT = Math.max(this.slowT, 0.4); this.addStress(6); this.breakCombo(); this.ui.toast(rnd.pick(HIT_TOASTS.puddle), 'bad'); Sfx.play('slip'); this.burst(this.x, 0.2, -this.s, 0x6fd0f2, 14, 5); return; }
    const m = e.type.startsWith('dialog') ? (popups() ? HIT.dialog : e.type === 'dialogHigh' ? HIT.banner : HIT.solid) : /^cable/.test(e.type) ? HIT.cable : e.type === 'bannerHigh' ? HIT.banner : e.type === 'table' ? HIT_TOASTS.vortex : HIT.solid;
    const big = e.cls === 'block';
    if (this.hit(big ? 19 : 12, big ? 15 : 9, big ? 0.85 : 0.55, m) && !e.cls.startsWith('wide')) e.fling = { vx: (e.x >= this.x ? 1 : -1) * 4, vy: 7 };
  }

  _collect(e) {
    const st = this.run.stats, z = -e.s; let n = 30;
    if (e.type === 'coffee') { st.coffee++; this.boostT = K.BOOST_S * (this.has('espresso') ? 2 : 1); this.addStress(K.COFFEE_STRESS); this.ui.toast(rnd.pick(TOAST.coffee), 'good'); Sfx.play('coffee'); }
    if (e.type === 'donut') { this.sanity = Math.min(this.run.maxSanity, this.sanity + K.DONUT_HEAL * (this.has('snacks') ? 2 : 1)); this.ui.toast(rnd.pick(TOAST.donut), 'good'); Sfx.play('donut'); }
    if (e.type === 'headphones') { n = 50; this.dndT = K.DND_S * (this.has('dnd') ? 1.5 : 1); this.ui.toast(rnd.pick(TOAST.headphones), 'good'); Sfx.play('power'); }
    if (e.type === 'file') { n = 100; const f = fileName(rnd); st.files++; this.files.push(f); this.run.files.push(f); this.ui.toast(`Saved ${f}`, 'good'); Sfx.play('file'); }
    if (e.type === 'stapler') { n = 500; this.ui.toast(rnd.pick(TOAST.stapler), 'good'); Sfx.play('stapler'); }
    this.score(n); this.burst(e.x, e.y, z, this.fl.pop, 14, 5); this._kill(e);
  }

  // ── Scenery ──────────────────────────────────────────────────────────
  _scenery(back, ahead) {
    const M = K.MODULE, lo = Math.max(0, Math.floor((this.s - back) / M)), hi = Math.floor(Math.min(this.data.length - 1, this.s + ahead) / M);
    for (const [i, c] of this.chunks) if (i < lo || i > hi) { c.forEach((o) => o.removeFromParent()); this.chunks.delete(i); }
    for (let i = lo; i <= hi; i++) {
      if (this.chunks.has(i)) continue;
      const s = i * M; if (s > this.data.exit) continue;
      const z = this.data.zones.find((q) => s < q.s1); if (!z) continue;
      const fl = this.fl.floors, [col, kind] = fl[z.type === 'hallway' ? 'hall' : z.type === 'elevator' || z.type === 'exec' ? 'exec' : fl[z.type] ? z.type : 'office'];
      const objs = [make(z.type, i % 3), floorTile(col, kind)];
      if (z.s0 === s && ZONE_TEXT[z.type][0] && z.type !== 'start') { const p = portal(ZONE_TEXT[z.type][0]); objs.push(p); }
      if (this.data.events?.some((v) => s >= v.s0 && s < v.s1)) objs.push(make('party', i % 3));
      objs.forEach((o) => { o.position.z = -s; }); this.gfx.world.add(objs[0]); this.gfx.floors.add(objs[1]); for (const o of objs.slice(2)) this.gfx.world.add(o);
      this.chunks.set(i, objs);
    }
  }

  // ── Main step ────────────────────────────────────────────────────────
  step(dt) {
    if (this.state === 'idle' || this.paused) return;
    this.time += dt; U.uTime.value = this.time;
    if (this.state === 'attract') return this._attract(dt);
    const playing = this.state === 'run', prevS = this.s, P = this.player;
    if (playing) this.elapsed += dt;
    this.lostShown = Math.min(this.lost, this.lostShown + dt * Math.max(240, (this.lost - this.lostShown) * 3));
    if (playing && !this.after5 && this.clock >= K.FIVE_PM) { this.after5 = true; this.ui.banner('17:00', 'Unpaid overtime has begun'); Sfx.play('hypno'); }
    for (const k of ['slideT', 'dashT', 'dashCd', 'invT', 'slowT', 'boostT', 'dndT', 'slipT', 'stormT', 'introT']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    if (playing) this.stress = Math.max(0, this.stress - K.STRESS_DECAY * (this.has('zen') ? 2 : 1) * dt);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;

    // speed
    const cruise = this.base * (1 + K.SPEED_RAMP * clamp(this.s / this.data.length, 0, 1));
    let want = cruise * (this.dashT > 0 ? K.DASH_MULT : this.boostT > 0 ? K.BOOST : 1) * (this.dashT > 0 ? 1 : this.slowT > 0 ? K.SLOW : 1 - this.hyp * K.GAZE_SLOW);
    if (this.state === 'win') want = Math.max(0, Math.min(cruise, (this.data.exit + 1.5 - this.s) * 5)); if (this.state === 'dead') want = 0;
    this.v = damp(this.v, want, this.state === 'dead' ? 5 : this.slowT > 0 ? 16 : 6, dt);
    if (playing) this._input(dt);
    this.s += this.v * dt;
    if (playing) this.run.score += (this.s - prevS) * K.SCORE_M * this.scoreK;
    const tx = laneX(this.lane), mx = K.LANE_SPEED * (this.has('shoes') ? 1.35 : 1) * dt, ox = this.x;
    this.x += clamp(tx - this.x, -mx, mx);
    if (this.y > 0 || this.vy > 0) { this.vy -= K.GRAV * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; if (this.wantSlide) { this.slideT = K.SLIDE_S; Sfx.play('slide'); } this.wantSlide = false; } }

    // player model
    this.runT += dt * (5 + this.v * 0.62);
    P.position.set(this.x, this.y, -this.s); P.rotation.y = damp(P.rotation.y, this.slipT > 0 ? P.rotation.y + 9 : clamp((ox - this.x) / dt * 0.03, -0.5, 0.5), this.slipT > 0 ? 1.4 : 16, dt); if (this.slipT <= 0 && Math.abs(P.rotation.y) > 3.2) P.rotation.y %= Math.PI * 2;
    P.rotation.z = damp(P.rotation.z, (ox - this.x) * 0.55, 14, dt);
    const pose = this.state === 'dead' ? 'fall' : this.slipT > 0 ? 'spin' : this.y > 0.05 ? 'jump' : this.slideT > 0 ? 'slide' : this.v < 1 ? 'idle' : 'run';
    P.pose(pose, pose === 'idle' ? this.time * 3 : this.runT, Math.min(1, dt * (pose === 'run' ? 22 : 18)));
    P.visible = !(this.invT > 0 && playing && Math.sin(this.time * 42) > 0.35);
    P.mat.uniforms.uTint.value.set(this.dndT > 0 && (this.dndT > 1.4 || Math.sin(this.time * 24) > 0) ? 0xa8e2ff : 0xffffff);
    P.mat.uniforms.uFlash.value = this.dashT > 0 ? 0.35 : 0;
    this.shadow.position.set(this.x, 0, -this.s); this.shadow.scale.setScalar(1.15 - this.y * 0.25);
    if ((this.dashT > 0 || this.boostT > 0) && (this.trailT -= dt) < 0) { this.trailT = 0.03; this.burst(this.x + rnd.range(-0.3, 0.3), this.y + rnd.range(0.3, 1.5), -this.s + 0.3, this.dashT > 0 ? this.fl.main : 0xffb060, 1, 0.8); }

    // world
    while (this.itemI < this.data.items.length && this.data.items[this.itemI].s < this.s + K.VIEW - 6) this._spawn(this.data.items[this.itemI++]);
    this.gazing = false;
    for (const e of this.ents) if (!e.gone) this._update(e, dt, prevS);
    this._mind(dt, playing);
    if (this.ents.some((e) => e.gone)) this.ents = this.ents.filter((e) => !e.gone);
    this._scenery(14, K.VIEW);
    const liftNear = this.data.exit - this.s < K.VIEW; this.lift.visible = liftNear; this.doors.forEach((d) => { d.visible = liftNear; });
    if (playing) { this._emails(dt); this._zone(); }
    this._boss(dt, playing);
    if (playing && this.s >= this.data.exit - 1) this._win();
    if (this.state === 'win' || this.state === 'dead') this._ending(dt);
    this._particlesStep(dt); this._camera(dt); this._fx(dt);
    if (this.state === 'run' || this.state === 'win') this.ui.hud(this);
  }

  // Company events: party lighting, and how far the values have sunk in
  _mind(dt, playing) {
    const was = this.hyp; if (this.dashT > 0) this.hypHold = 0;
    if (this.hypHold > 0) this.hypHold -= dt;
    else this.hyp = clamp(this.hyp + dt * (playing && this.gazing ? 1 / K.GAZE_S : this.dashT > 0 ? -5 : -1.6), 0, 1);
    if (was < 0.55 && this.hyp >= 0.55 && this.hypHold <= 0) { this.ui.toast(rnd.pick(HYPNO), 'hyp'); Sfx.play('hypno'); }
    const i = this.data.events.findIndex((v) => this.s >= v.s0 && this.s < v.s1);
    if (i >= 0 && i !== this.evI && playing) { this.evI = i; this.ui.banner(...EVENTS[this.data.events[i].kind]); Sfx.play('horn'); }
    this.party = damp(this.party, i >= 0 ? 1 : 0, 3.5, dt); Sfx.party = playing && i >= 0;
    if (i >= 0 && (this.confT -= dt) < 0) { this.confT = 0.05; this.burst(rnd.range(-4, 4), 4, -this.s - rnd.range(3, 16), rnd.pick([0xff3fa4, 0xffd21f, 0x22c8e0, 0x7be03a]), 1, 1); }
  }

  _emails(dt) {
    if ((this.emailT -= dt * (this.stormT > 0 ? 2.6 : 1)) > 0) return;
    // where would it meet the player? keep it clear of obstacle rows
    const ahead = 62, meet = this.s + ahead * this.v / (this.v + 8);
    if (this.v < 6 || meet > this.data.exit - 12 || this.data.rows.some((r) => Math.abs(r - meet) < 4.5)) { this.emailT = 0.12; return; }
    this.emailT = this.emailEvery * rnd.range(0.7, 1.4);
    this._spawn({ type: 'email', s: this.s + ahead, lane: rnd.chance(0.65) ? this.lane : rnd.int(0, 2) });
  }
  _zone() {
    const i = this.data.zones.findIndex((z) => this.s < z.s1); if (i <= this.zi) return;
    this.zi = i; const z = this.data.zones[i], t = ZONE_TEXT[z.type];
    if (i > 0 && t[0] && !this.data.events.some((v) => v.s0 === z.s0)) this.ui.banner(t[0], t[1]);
    if (LENROOM.has(z.type) && rnd.chance(this.mods.emails > 1 ? 0.5 : 0.13)) { this.stormT = 5; this.ui.toast('Reply-all storm!', 'bad'); Sfx.play('email'); }
  }

  _boss(dt, playing) {
    const cruise = this.base * (1 + K.SPEED_RAMP * clamp(this.s / this.data.length, 0, 1));
    if (playing) {
      if (this.bossWait > 0) this.bossWait -= dt;
      this.bossGap = Math.min(K.BOSS_MAX, this.bossGap + (this.v - (this.bossWait > 0 ? 0 : cruise * this.bossV)) * dt);
      if (this.bossGap < 1.3) {
        this.bossGap = K.BOSS_RESET * 0.45; this.bossWait = 1.1; this.ui.bubble('boss', rnd.pick(BUBBLES.boss), 'red');
        this.invT = Math.min(this.invT, 0); if (this.hit(26, 20, 0, HIT_TOASTS.boss, 'boss')) Sfx.play('boss');
      }
      if ((this.bossSay -= dt) < 0) { this.bossSay = rnd.range(3.5, 6); this.ui.camSay(rnd.pick(BUBBLES.boss)); }
    } else if (this.state === 'dead') this.bossGap = damp(this.bossGap, 1.9, 2.2, dt); else this.bossGap += dt * 4;
    this.bossX = damp(this.bossX, this.x * (this.state === 'dead' ? 0 : 1) + (this.state === 'dead' ? this.x + 0.8 : 0), 3, dt);
    const B = this.boss, z = -(this.s - this.bossGap); B.position.set(this.bossX, 0, z); this.bossSh.position.set(this.bossX, 0, z);
    B.pose(this.state === 'dead' && this.bossGap < 2.6 ? 'wave' : 'reach', this.time * 9, 0.4);
    if (this.bossGap < 6) this.ui.track('boss', this.bossX, 2.8, z, 5); else this.ui.bubble('boss', null);
    this.near = clamp(1 - (this.bossGap - 2) / 11, 0, 1); Sfx.heat = playing ? Math.max(this.near, this.dashT > 0 ? 0.7 : 0) : 0;
    const show = playing && this.bossGap < K.BOSS_NEAR; this.gfx.rearBox = this.ui.bossCam(show, this.bossGap);
    if (show) { const r = this.gfx.rear; r.position.set(this.x * 0.6, 2.0, -this.s - 0.5); r.lookAt(this.bossX, 1.5, z); r.fov = clamp(Math.atan(1.75 / (this.bossGap + 0.5)) * 115, 16, 75); }
  }

  _camera(dt) {
    const c = this.gfx.camera, port = this.gfx.portrait, sh = (this.shake = Math.max(0, this.shake - dt * 1.4));
    this.camX = damp(this.camX, this.x * 0.72, 9, dt);
    let dist = port ? 6.4 : 5.4, h = port ? 4.1 : 3.45, look = port ? 1.0 : 1.35, fov = port ? 76 : 62;
    if (this.state === 'win') dist += Math.min(2.6, this.endT * 3);
    fov += this.dashT > 0 ? 13 : this.boostT > 0 ? 6 : 0;
    this.fov = damp(this.fov || fov, fov, 7, dt); c.fov = this.fov; c.clearViewOffset();
    const j = () => rnd.range(-1, 1) * sh * 0.22;
    if (this.state === 'dead') { const a = this.endT * 0.35 + 0.5; c.position.set(this.x + Math.sin(a) * 4.6, 2.1, -this.s + Math.cos(a) * 4.6); c.lookAt(this.x, 0.8, -this.s); return; }
    const intro = this.introT > 0 ? (this.introT / 1.3) ** 2 : 0;
    c.position.set(this.camX + j() + intro * 2.6, h + this.y * 0.22 + j() - intro * 1.4, -this.s + dist - intro * 1.5);
    c.lookAt(this.camX * 0.94 + j(), look + this.y * 0.2, -this.s - 6);
    c.rotation.z += clamp((this.camX - this.x) * 0.02, -0.05, 0.05);
  }

  _fx(dt) {
    const p = this.gfx.post.uniforms, z = this.data.zones[Math.max(0, this.zi)];
    this.dark = damp(this.dark, Math.max(this.baseDark, z?.type === 'server' ? 0.72 : 0), 2.5, dt);
    U.uParty.value = this.party; p.uHyp.value = this.hyp;
    U.uDark.value = Math.max(this.dark, this.party * 0.5); U.uFog.value.copy(this.fogC).lerp(this.nightC, this.dark).lerp(this.partyC || (this.partyC = new THREE.Color(0x3a1a5c)), this.party * 0.8);
    U.uFogD.value.set(this.dark > 0.4 ? 18 : 36, 98 - this.dark * 26); U.uFocus.value.set(this.x, 1.5, -this.s - 5);
    const bx = Math.sin(this.s * 0.006) * 0.0011; U.uBend.value.set(bx, -0.00085);
    this.hurt = Math.max(0, this.hurt - dt * 2.2); p.uHurt.value = Math.max(this.hurt * 0.75, this.near * 0.28 * (0.75 + 0.25 * Math.sin(this.time * 9)));
    p.uWarp.value = damp(p.uWarp.value, this.dashT > 0 ? 1 : 0, 12, dt);
    if (isBugged(this.run.day) && (this.glitchT -= dt) < 0) this.glitchT = rnd.range(4, 9);
    p.uGlitch.value = Math.max(this.hurt * 0.5, isBugged(this.run.day) && this.glitchT < 0.35 ? 0.8 : 0);
    this.sparks.material.uniforms.uS.value = this.gfx.rt.height * 0.32;
  }
  _particlesStep(dt) {
    this.pv.forEach((v, i) => { if (v.t <= 0) return; v.t -= dt; const k = i * 3; if (v.t <= 0) { this.pp[k + 1] = -99; return; } v.y -= 9 * dt; this.pp[k] += v.x * dt; this.pp[k + 1] += v.y * dt; this.pp[k + 2] += v.z * dt; });
    this.sparks.geometry.attributes.position.needsUpdate = this.sparks.geometry.attributes.color.needsUpdate = true;
  }

  _burnout() { this.bank(); this.state = 'dead'; this.endT = 0; this.y = 0; this.gfx.rearBox = null; this.ui.playing(false); Sfx.play('lose'); Sfx.muffled = true; this.run.sanity = 0; }
  _win() {
    this.state = 'win'; this.endT = 0; this.lane = 1; Sfx.play('ding'); Sfx.muffled = true; this.gfx.rearBox = null;
    const r = this.run, secs = Math.floor(this.clockNow + this.lost), over = this.overtime, early = Math.max(0, K.FIVE_PM - secs), k = this.scoreK;
    const bonus = { sanity: Math.round(this.sanity * 10 * k), time: over ? 0 : Math.round((K.ON_TIME + early * 5) * k), files: Math.round(this.files.length * 50 * k) };
    r.score = Math.round(r.score + bonus.sanity + bonus.time + bonus.files); r.sanity = Math.min(r.maxSanity, this.sanity + 30); this.bank();
    this.result = { secs, over, bonus, files: this.files }; Save.record(r); // bank the record now, so quitting between days keeps it
  }
  _ending(dt) {
    this.endT += dt;
    if (this.state === 'win') {
      this.x = damp(this.x, 0, 6, dt); const k = clamp((this.endT - 0.6) / 0.7, 0, 1); this.doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (2.9 - 1.95 * k); });
      if (this.endT > 1.7) { this.state = 'idle'; this.ui.dayEnd(this.run, this.result); }
    } else if (this.endT > 2.3) { this.state = 'idle'; this.ui.gameOver(this.run); }
  }

  _attract(dt) {
    this.v = 6; this.s += this.v * dt; this.runT += dt * 8.8; const P = this.player, c = this.gfx.camera, port = this.gfx.portrait;
    P.position.set(0, 0, -this.s); P.pose('run', this.runT, 1); this.shadow.position.set(0, 0, -this.s);
    this._scenery(70, 30); c.fov = port ? 76 : 46;
    const a = Math.sin(this.time * 0.35) * 0.45; c.position.set(Math.sin(a) * 4.6, 1.5, -this.s - Math.cos(a) * 4.6); c.lookAt(0, 1.05, -this.s);
    const { w, h } = this.gfx; port ? c.setViewOffset(w, h, -w * 0.2, h * 0.2, w, h) : c.setViewOffset(w, h, w * (w > 1200 ? 0.04 : -0.03), -h * 0.06, w, h);
    U.uDark.value = 0; U.uFog.value.copy(this.fogC); U.uFogD.value.set(26, 74); U.uBend.value.set(0.0006, -0.0006);
    this._particlesStep(dt);
  }
}
const LENROOM = new Set(['cubicles', 'openplan', 'kitchen', 'copy', 'meeting', 'server', 'exec']);
