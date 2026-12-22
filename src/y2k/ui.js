// All 2D interface: HTML/CSS windows and HUD over the 3D canvas.
import { svgText, CHROME } from './glyphs.js';
import { FLAVOURS, K, PERK_TEXT, TIPS, dateLabel, isBugged, css } from './config.js';
import { Save } from './save.js';
import { Sfx } from './audio.js';
import { RNG, rnd } from '../core/rng.js';
import { newRun, dayMods, fmtClock, fmtDuration, fmtScore } from '../core/run.js';
import { SKINS, HAIR_STYLES, HAIR_COLORS, OUTFITS, ACCESSORIES } from '../config/themes.js';
import { personName, jobTitle, companyName, bossEmail, performanceReview, rankFor, PERKS } from '../config/text.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const win = (title, body, cls = '') => `<section class="win ${cls}"><header><span>${title}</span><i></i><i></i><i></i></header><div class="body">${body}</div></section>`;
const TOUCH = matchMedia('(pointer: coarse)').matches;

export class UI {
  constructor(root) {
    this.root = root; this.bubbles = new Map(); this.last = {};
    this.screen = el('<div id="screen"></div>');
    this.hudEl = el(`<div id="hud" hidden>
      <div class="pod left"><div class="meter san"><b>Sanity</b><span><i></i></span><em></em></div><div class="meter str"><b>Stress</b><span><i></i></span></div><div class="meter spr"><b>Sprint</b><span><i></i></span></div></div>
      <div class="lcd"><div class="clk"></div><small></small><div class="lost"></div></div>
      <div class="pod right"><div class="score"></div><div class="combo"></div></div>
      <div class="dl"><label>Downloading freedom… <b></b></label><span><i></i><u title="The boss"></u></span></div>
      <div class="chips"></div>
      <button class="gel mini pause" aria-label="Pause">II</button>
      <section class="win cam" hidden><header><span>BOSSCAM.EXE</span><i></i></header><div class="feed"><small></small></div><footer></footer></section>
      <button class="gel sprint" ${TOUCH ? '' : 'hidden'}>SPRINT</button>
    </div>`);
    this.labels = el('<div id="labels" aria-hidden="true"></div>');
    this.bannerEl = el('<div id="banner"></div>'); this.toastEl = el('<div id="toast" role="status"></div>'); this.popEl = el('<div id="pop"></div>');
    root.append(this.labels, this.hudEl, this.bannerEl, this.popEl, this.toastEl, this.screen);
    const q = (s) => this.hudEl.querySelector(s);
    this.h = { san: q('.san i'), sanT: q('.san em'), sanM: q('.san'), str: q('.str i'), strM: q('.str'), spr: q('.spr i'), sprM: q('.spr'), clk: q('.clk'), date: q('.lcd small'), lcd: q('.lcd'), lost: q('.lost'), score: q('.score'), combo: q('.combo'), dl: q('.dl i'), dlT: q('.dl b'), boss: q('.dl u'), chips: q('.chips'), cam: q('.cam'), feed: q('.feed'), gap: q('.feed small'), say: q('.cam footer') };
    q('.pause').onclick = () => this.pause();
    q('.sprint').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.game.act('dash'); });
    root.addEventListener('click', (e) => { if (e.target.closest('button')) Sfx.play('click'); });
    const d = Save.data;
    if (!d.name) { d.name = personName(rnd); d.title = jobTitle(rnd); d.company = companyName(rnd); Save.write(); }
  }

  show(html, cls = '') { this.screen.className = cls; this.screen.innerHTML = html; this.screen.hidden = !html; this.enter = null; return (s) => this.screen.querySelector(s); }
  playing(on) { this.hudEl.hidden = !on; this.active = on; if (!on) { this.clearBubbles(); this.h.cam.hidden = true; for (const e of [this.bannerEl, this.toastEl, this.popEl]) e.className = ''; } }

  // Controls line, matching whatever the player is holding
  keys() {
    if (this.pad) { const [j, s, d] = this.pad === 'ps' ? ['✕', '○', '□'] : ['A', 'B', 'X']; return `<kbd>Stick</kbd> lanes <kbd>${j}</kbd> jump <kbd>${s}</kbd> slide <kbd>${d}</kbd> sprint`; }
    return TOUCH ? 'Swipe to switch lane, jump and slide. Double-tap to sprint.' : '<kbd>←</kbd><kbd>→</kbd> lanes <kbd>↑</kbd> jump <kbd>↓</kbd> slide <kbd>Space</kbd> sprint';
  }
  setPad(kind) { this.pad = kind; this.screen.querySelectorAll('.keys').forEach((e) => { e.innerHTML = this.keys(); }); }

  // ── Menu ─────────────────────────────────────────────────────────────
  menu() {
    this.playing(false); this.game.attract(); this._menu();
  }
  _menu() {
    const d = Save.data, w = d.worker;
    const rows = [['Hair', HAIR_STYLES, w, 'hair'], ['Dye', HAIR_COLORS, w, 'hairColor'], ['Skin', SKINS, w, 'skin'], ['Outfit', OUTFITS, w, 'outfit'], ['Extras', ACCESSORIES, w, 'accessory'], ['Office', FLAVOURS, d, 'flavour']];
    const $ = this.show(`
      <div class="logo"><div class="sub">${esc(d.company)}</div>${svgText('OFFICE', { h: 74, weight: 1.45, gap: 2.1, fill: CHROME, outline: 'var(--deep)', skew: 0.16 })}<br>${svgText('ESCAPE', { h: 74, weight: 1.45, gap: 2.1, fill: CHROME, outline: 'var(--deep)', skew: 0.16 })}
        <div class="y2k"><span>It's almost 17:00. Run.</span></div></div>
      ${win('Employee Setup', `
        <div class="who"><strong>${esc(d.name)}</strong><span>${esc(d.title)}</span></div>
        <div class="rows">${rows.map(([l, o, t, k], i) => `<div class="row"><b>${l}</b><button class="arr" data-i="${i}" data-d="-1" aria-label="Previous ${l}">◀</button><span>${esc(o[t[k]].name)}</span><button class="arr" data-i="${i}" data-d="1" aria-label="Next ${l}">▶</button></div>`).join('')}</div>
        <div class="btns"><button class="gel lite" data-a="id">New identity</button><button class="gel lite" data-a="look">Shuffle look</button></div>
        <button class="gel big" data-a="go">Clock in</button>
        <div class="btns opts"><button class="tog" data-t="sound" aria-pressed="${d.sound}">Sound</button><button class="tog" data-t="music" aria-pressed="${d.music}">Music</button><button class="tog" data-a="gfx">${d.gfx ? '128-bit' : '32-bit'}</button></div>
        <p class="fine">${d.best.score ? `Best ${fmtScore(d.best.score)} · reached day ${d.best.day}` : 'No shifts on record. HR is watching.'}${d.overtime ? `<br>Unpaid overtime to date: <b>${fmtDuration(d.overtime)}</b>` : ''}</p>
        <p class="fine keys">${this.keys()}</p>`, 'setup')}`, 'menu');
    const changed = (world) => { Save.write(); if (world) { const g = this.game, s = g.s, t = g.time; g.attract(); g.s = s; g.time = t; } this._menu(); };
    this.screen.querySelectorAll('.arr').forEach((b) => { b.onclick = () => { const [, o, t, k] = rows[b.dataset.i]; t[k] = (t[k] + +b.dataset.d + o.length) % o.length; changed(true); this.screen.querySelector(`.arr[data-i="${b.dataset.i}"][data-d="${b.dataset.d}"]`)?.focus({ preventScroll: true }); }; });
    this.screen.querySelectorAll('.tog[data-t]').forEach((b) => { b.onclick = () => { d[b.dataset.t] = !d[b.dataset.t]; Sfx.sync(); changed(); }; });
    $('[data-a=id]').onclick = () => { d.name = personName(rnd); d.title = jobTitle(rnd); d.company = companyName(rnd); changed(); };
    $('[data-a=look]').onclick = () => { Object.assign(w, { hair: rnd.int(0, 4), hairColor: rnd.int(0, 5), skin: rnd.int(0, 4), outfit: rnd.int(0, 6), accessory: rnd.int(0, 3) }); changed(true); };
    $('[data-a=gfx]').onclick = () => { d.gfx = d.gfx ? 0 : 1; this.game.gfx.setMode(d.gfx); changed(); };
    $('[data-a=go]').onclick = () => this.clockIn(); this.enter = () => this.clockIn();
  }
  clockIn() { const d = Save.data; d.runs++; Save.write(); this.email(newRun()); }

  // ── The boss's email ─────────────────────────────────────────────────
  email(run) {
    this.playing(false);
    const { mod } = dayMods(run), m = bossEmail(new RNG(run.seed + run.day * 313), run.day, mod);
    const fl = this.game.flavourFor(run.day); document.documentElement.style.cssText = `--main:${css(fl.main)};--deep:${css(fl.deep)};--soft:${css(fl.soft)};--pop:${css(fl.pop)}`;
    const date = dateLabel(run.day);
    const $ = this.show(win('You\'ve got mail', `
      <dl><dt>From</dt><dd>The Boss</dd><dt>Sent</dt><dd>${date}, 16:40</dd><dt>Subject</dt><dd><b>${esc(m.subject)}</b></dd></dl>
      <div class="mail">${esc(m.body.split('\n').slice(0, -1).join('\n'))}\n— The Boss</div>
      <div class="note">${mod ? `<b>${esc(mod.name)}</b> ${esc(mod.desc)}` : isBugged(run.day) ? '' : `<b>Tip</b> ${esc(TIPS[(run.day + Save.data.runs) % TIPS.length])}`}${isBugged(run.day) ? ' <b>System error.</b> The office is mostly pop-ups now.' : ''}</div>
      <button class="gel big">Ignore and run</button>`, 'mailwin'), 'center');
    Sfx.play(run.day === 1 ? 'modem' : 'email');
    let gone = false; const go = () => { if (gone) return; gone = true; this.show(''); this.playing(true); this.last = {}; this.h.date.textContent = date; this.game.start(run); };
    $('.big').onclick = go; this.enter = go;
  }

  // Every day of this run so far, and what the company owes (nothing)
  timesheet(run) {
    const t = run.timesheet || [], old = t.slice(0, -5), row = (n, v, c = '') => `<li class="${c}"><span>${n}</span><b>${v}</b></li>`;
    return `<section class="sheet"><h3>Unpaid overtime</h3><ul>${old.length ? row(`Days 1 to ${old.length}`, fmtDuration(old.reduce((a, d) => a + d.over, 0))) : ''}${t.slice(-5).map((d) => row(dateLabel(d.day).toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()), d.over ? fmtDuration(d.over) : 'on time?!', d.day === run.day ? 'now' : '')).join('')}${row('Total unpaid', fmtDuration(run.totalOvertime), 'sum')}</ul></section>`;
  }

  // ── Between days ─────────────────────────────────────────────────────
  dayEnd(run, r) {
    this.playing(false); Sfx.play('win'); Sfx.mode = 'menu'; Sfx.muffled = false;
    const offers = new RNG(run.seed + run.day * 577).sample(PERKS.filter((p) => p.repeat || !run.perks.includes(p.id)), 3);
    this.show(`<div class="head">${svgText('YOU\'RE OUT', { h: 58, weight: 1.45, fill: CHROME, outline: 'var(--deep)', skew: 0.16 })}</div>` + win('Benefits Installer', `
      <p class="lead">${r.over ? `Left at ${fmtClock(r.secs)}, ${fmtDuration(r.over)} late.` : `Left at ${fmtClock(r.secs)}. Before five. Legendary.`}</p>
      <table><tr><td>Sanity left</td><td>+${fmtScore(r.bonus.sanity)}</td></tr><tr><td>${r.over ? 'Overtime pay' : 'Left on time'}</td><td>+${fmtScore(r.bonus.time)}</td></tr><tr><td>Files saved (${r.files.length})</td><td>+${fmtScore(r.bonus.files)}</td></tr><tr class="tot"><td>Score</td><td>${fmtScore(run.score)}</td></tr></table>
      ${this.timesheet(run)}
      <p class="pick">Choose one benefit to install:</p>
      <div class="perks">${offers.map((p) => `<button data-p="${p.id}"><b>${PERK_TEXT[p.id][0]}</b><span>${PERK_TEXT[p.id][1]}</span></button>`).join('')}</div>
      <button class="link">Cash out and quit to menu</button>`, 'inst'), 'center');
    let done = false;
    this.screen.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => {
      if (done) return; done = true; Sfx.play('power'); run.perks.push(b.dataset.p);
      if (b.dataset.p === 'therapy') { run.maxSanity += 30; run.sanity = run.maxSanity; }
      run.day++; b.classList.add('on'); setTimeout(() => this.email(run), 450);
    }; });
    this.screen.querySelector('.link').onclick = () => this.menu();
  }

  gameOver(run) {
    this.playing(false); const rec = Save.record(run), d = Save.data, s = run.stats; Sfx.play('bluescreen');
    const review = performanceReview(rnd, d.name, s).map((l) => `* ${esc(l)}`).join('\n');
    const $ = this.show(`<div class="bsod"><h1><span>Burnout</span></h1>
      <p>A fatal exception 0E has occurred at EMPLOYEE.EXE on ${dateLabel(run.day)}.\nThe current employee will be terminated.</p>
      <p>${review}</p>
      <p>Employee     ${esc(d.name)}\nRank         ${esc(rankFor(run.score))}\nEvaded       ${s.evaded || 0}\nSprinted by  ${s.dodges}\nQuick chats  ${s.interrupts}\nOvertime     ${fmtDuration(run.totalOvertime)} (unpaid)</p>
      <p class="big">SCORE ${fmtScore(run.score)} ${rec ? '<mark>NEW RECORD</mark>' : `<small>best ${fmtScore(d.best.score)}</small>`}</p>
      <p><button data-a="again">Restart shift</button> <button data-a="menu">Quit to menu</button></p></div>`, 'blue');
    Sfx.mode = 'menu';
    $('[data-a=again]').onclick = () => this.clockIn(); $('[data-a=menu]').onclick = () => this.menu();
    setTimeout(() => { if (this.screen.className === 'blue') this.enter = () => this.clockIn(); }, 500);
  }

  pause() {
    const g = this.game; if (g.state !== 'run') return;
    if (g.paused) { g.paused = false; Sfx.muffled = false; this.show(''); return; }
    g.paused = true; Sfx.muffled = true;
    const $ = this.show(win('On a break', '<p class="lead">The boss is also on a break. Somehow.</p><button class="gel big">Resume</button><div class="btns opts"><button class="tog" data-t="sound">Sound</button><button class="tog" data-t="music">Music</button></div><button class="link">Quit to menu</button><p class="fine keys">' + this.keys() + '</p>', 'small'), 'center veil');
    $('.big').onclick = () => this.pause(); this.enter = () => this.pause();
    $('.link').onclick = () => { g.paused = false; g.bank(); Save.record(g.run); this.menu(); };
    this.screen.querySelectorAll('.tog').forEach((b) => { const k = b.dataset.t, set = () => b.setAttribute('aria-pressed', Save.data[k]); set(); b.onclick = () => { Save.data[k] = !Save.data[k]; Save.write(); Sfx.sync(); set(); }; });
  }

  // ── HUD ──────────────────────────────────────────────────────────────
  _set(k, v, fn) { if (this.last[k] !== v) { this.last[k] = v; fn(v); } }
  hud(g) {
    const h = this.h, S = this._set.bind(this), pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100);
    S('san', pct(g.sanity / g.run.maxSanity), (v) => { h.san.style.width = `${v}%`; h.sanM.classList.toggle('low', v < 30); });
    S('sanT', Math.ceil(g.sanity), (v) => { h.sanT.textContent = v; });
    S('str', pct(g.stress / 100), (v) => { h.str.style.width = `${v}%`; h.strM.classList.toggle('low', v > 75); });
    S('spr', pct(1 - g.dashCd / (K.DASH_CD * (g.has('cardio') ? 0.65 : 1))), (v) => { h.spr.style.width = `${v}%`; h.sprM.classList.toggle('rdy', v === 100); });
    S('clk', fmtClock(g.clock), (v) => { h.clk.innerHTML = svgText(v, { h: 26, weight: 0.95 }); });
    S('late', g.clock >= K.FIVE_PM, (v) => h.lcd.classList.toggle('late', v));
    if (g.clock >= K.FIVE_PM) S('ot', fmtClock(g.clock - K.FIVE_PM).replace(/^00:/, ''), (v) => { h.date.textContent = `OVERTIME +${v}`; });
    S('score', fmtScore(g.run.score), (v) => { h.score.innerHTML = svgText(v, { h: 24, weight: 1.2 }); });
    S('combo', g.combo > 1 ? `${g.combo} evaded · x${g.mult}` : '', (v) => { h.combo.textContent = v; });
    const pr = pct(g.s / g.data.exit); S('dl', pr, (v) => { h.dl.style.width = `${v}%`; h.dlT.textContent = `${v}%`; });
    S('boss', Math.round(Math.max(0, (g.s - g.bossGap) / g.data.exit) * 1000) / 10, (v) => { h.boss.style.left = `${v}%`; });
    const c = []; if (g.dndT > 0) c.push(`Do not disturb ${Math.ceil(g.dndT)}`); if (g.boostT > 0) c.push(`Caffeinated ${Math.ceil(g.boostT)}`); if (g.freeHit) c.push('Telecommuting'); if (g.stormT > 0) c.push('Reply-all storm'); if (g.party > 0.5) c.push('Company event'); if (g.hyp > 0.25) c.push(`Brainwashed ${Math.min(10, Math.ceil(g.hyp * 10)) * 10}%`);
    S('chips', c.join('|'), (v) => { h.chips.innerHTML = v ? v.split('|').map((t) => `<span>${t}</span>`).join('') : ''; });
  }
  bossCam(show, gap) {
    this._set('cam', show, (v) => { this.h.cam.hidden = !v; this.rect = null; });
    if (!show) return null;
    this._set('gap', Math.max(0, Math.round(gap)), (v) => { this.h.gap.textContent = `${v} m`; this.h.cam.classList.toggle('low', v < 6); });
    const r = this.h.feed.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height };
  }
  camSay(t) { this.h.say.textContent = t; }

  _anim(e, html, cls = '') { e.className = ''; e.innerHTML = html; void e.offsetWidth; e.className = `on ${cls}`; }
  banner(t, sub = '') { this._anim(this.bannerEl, svgText(t, { h: innerWidth < 600 ? 36 : 54, weight: 1.45, fill: CHROME, outline: 'var(--deep)', skew: 0.16 }) + (sub ? `<div>${esc(sub)}</div>` : '')); }
  lost(min) { this._anim(this.h.lost, `+${min} min`); this.h.lost.classList.add('lost'); }
  toast(t, cls = '') { this._anim(this.toastEl, esc(t), cls); }
  pop(t) { this._anim(this.popEl, svgText(t, { h: 48, weight: 1.6, fill: 'var(--pop)', outline: '#fff', skew: 0.16 })); }

  bubble(id, text, cls = '') {
    let b = this.bubbles.get(id);
    if (text === null) { if (b) { b.remove(); this.bubbles.delete(id); } return; }
    if (!b) { b = el('<div class="bub"></div>'); this.bubbles.set(id, b); this.labels.append(b); }
    b.className = `bub ${cls}`; b.textContent = text;
  }
  track(id, x, y, z, d) {
    const b = this.bubbles.get(id); if (!b) return;
    const p = this.game.gfx.project(x, y, z);
    if (!p || d < 1.5 && id !== 'boss') { b.style.opacity = 0; return; }
    const s = Math.max(0.55, Math.min(1.1, 14 / (d + 6)));
    b.style.opacity = d > 40 ? 0 : 1; b.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%) scale(${s})`; b.style.zIndex = 200 - Math.round(d);
  }
  clearBubbles() { this.bubbles.forEach((b) => b.remove()); this.bubbles.clear(); }
}
