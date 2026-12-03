import { profile, projects, loadout } from './data.js?v=15';
import { createField } from './field.js?v=15';
import { createBlade } from './blade.js?v=15';
import { sfx } from './audio.js?v=15';
import { createTerminal } from './terminal.js?v=15';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad2 = (n) => String(n).padStart(2, '0');
const ICONS = 'assets/icons.svg';
const icon = (id, cls = '') => `<svg class="ico ${cls}" aria-hidden="true"><use href="${ICONS}#${id}"></use></svg>`;
const host = (u) => { try { return new URL(u).host + new URL(u).pathname.replace(/\/$/, ''); } catch { return u; } };

// ── shared pointer state ─────────────────────────────────────
const pointer = { x: innerWidth * 0.5, y: innerHeight * 0.5, vx: 0, vy: 0, t: performance.now(), inside: false, type: 'mouse' };

// ── engines ──────────────────────────────────────────────────
// The GPU field is built after first paint so shader compilation never
// delays the projects (all callers use `field?.`).
let field = null;
function bootField() {
  const fail = () => { field = null; html.classList.add('no-webgl'); };
  try { field = createField($('#field'), pointer, { reduced, onFail: fail }); } catch (e) { console.warn('[field]', e); }
  if (!field) fail();
}
const blade = createBlade($('#blade'), pointer, { reduced, onSlash: (i) => sfx.shing(i) });

addEventListener('pointermove', (e) => {
  const now = performance.now();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of evs.length ? evs : [e]) blade.addPoint(ev.clientX, ev.clientY, now);
  const dt = Math.max(8, now - pointer.t);
  const vx = ((e.clientX - pointer.x) / dt) * 1000;
  const vy = ((e.clientY - pointer.y) / dt) * 1000;
  pointer.vx = pointer.vx * 0.35 + vx * 0.65;
  pointer.vy = pointer.vy * 0.35 + vy * 0.65;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.t = now;
  pointer.inside = true;
  pointer.type = e.pointerType || 'mouse';
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { pointer.inside = false; });
addEventListener('blur', () => { pointer.inside = false; });

addEventListener('pointerdown', (e) => {
  sfx.unlock();
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.t = performance.now();
  if (e.target.closest('#term')) return;
  field?.shock(e.clientX, e.clientY, 1);
  blade.burst(e.clientX, e.clientY, 14);
  if (!e.target.closest('a, button, input, [role="button"], .card')) sfx.parry();
}, { passive: true });
addEventListener('keydown', () => sfx.unlock(), { passive: true });
// a touch only counts as a user gesture when the finger lifts, so wake audio there too
addEventListener('pointerup', () => sfx.unlock(), { passive: true });

// ── cuts ─────────────────────────────────────────────────────
function screenSlash() {
  const y0 = innerHeight * (0.7 + Math.random() * 0.2), y1 = innerHeight * (0.1 + Math.random() * 0.2);
  blade.slash(-40, y0, innerWidth + 40, y1, { dur: 240, width: 4 });
  field?.shock(innerWidth / 2, (y0 + y1) / 2, 1.4);
  sfx.shing(1);
}

// ── arsenal ──────────────────────────────────────────────────

function cardHTML(p, i) {
  const isLive = !!p.url;
  const idx = `T-${pad2(i + 1)}`;
  const foot = isLive
    ? `<a class="card-enter" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Open ${esc(p.name)} (opens in a new tab)">
         <span>Enter</span>${icon('i-external')}
       </a>
       ${p.access ? `<span class="card-access">${esc(p.access)}</span>` : `<span class="card-host">${esc(host(p.url))}</span>`}`
    : `<span class="card-locked">${icon('i-lock')}<span>${esc(p.privateNote || 'Private build')} · no public link</span></span>`;
  const src = p.source ? `<a class="card-src" href="${esc(p.source)}" target="_blank" rel="noopener">${icon('i-github')}<span>Source</span></a>` : '';
  return `
  <article class="card" data-status="${isLive ? 'live' : 'private'}" data-id="${esc(p.id)}" style="--accent:${esc(p.accent)};--tint:${esc(p.tint || p.accent)};view-transition-name:card-${esc(p.id)}" data-reveal>
    <span class="card-glint" aria-hidden="true"></span>
    <span class="card-denied" aria-hidden="true">ACCESS DENIED</span>
    ${isLive ? `<span class="card-armed" aria-hidden="true">${fine ? 'DOUBLE-CLICK' : 'DOUBLE-TAP'} TO OPEN</span>` : ''}
    <header class="card-top">
      <span class="card-idx">${idx}</span>
      <span class="card-state"><i class="lamp ${isLive ? 'lamp-green' : 'lamp-red'}"></i>${isLive ? 'LIVE' : 'PRIVATE'}</span>
    </header>
    <div class="card-head">
      <div class="emblem"><img src="${esc(p.logo)}" alt="${esc(p.name)} logo" width="56" height="56" loading="lazy" decoding="async"></div>
      <div>
        <h3 class="card-name">${esc(p.name)}</h3>
        <p class="card-tag">${esc(p.tagline)}</p>
      </div>
    </div>
    ${p.role ? `<p class="card-role"><span>ROLE</span>${esc(p.role)}</p>` : ''}
    <p class="card-desc">${esc(p.description)}</p>
    <ul class="chips" aria-label="Built with">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    <footer class="card-foot">${foot}${src}</footer>
  </article>`;
}
const grid = $('#grid');
grid.innerHTML = projects.map(cardHTML).join('');

for (const card of $$('.card', grid)) {
  if (fine && !reduced) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const mx = (e.clientX - r.left) / r.width;
      const my = (e.clientY - r.top) / r.height;
      card.style.setProperty('--rx', `${((0.5 - my) * 7).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${((mx - 0.5) * 9).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(mx * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(my * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }
  card.addEventListener('pointerenter', () => sfx.blip(1700));
  // a double click selects a word by default; not on a card
  card.addEventListener('mousedown', (e) => { if (e.detail > 1 && !e.target.closest('a')) e.preventDefault(); });
  // Live cards open on a double click or double tap, timed here rather than
  // with dblclick, which mobile browsers don't send reliably. One click only
  // says so. The Enter button and Source link stay ordinary one-click links.
  let lastClick = 0;
  const touch = () => {
    const r = card.getBoundingClientRect();
    blade.slash(r.left - 20, r.bottom - 10, r.right + 20, r.top + 10, { dur: 180, width: 3, glow: '#1dff8e' });
    sfx.touch();
    card.classList.remove('armed', 'touched');
    void card.offsetWidth;
    card.classList.add('touched');
  };
  card.addEventListener('click', (e) => {
    if (e.target.closest('.card-src')) return;
    if (card.dataset.status === 'live') {
      if (e.target.closest('.card-enter')) { touch(); return; }
      const now = performance.now();
      const second = now - lastClick < 450;
      lastClick = second ? 0 : now;
      if (!second) {
        sfx.blip(1400);
        card.classList.remove('armed');
        void card.offsetWidth;
        card.classList.add('armed');
        clearTimeout(card._armed);
        card._armed = setTimeout(() => card.classList.remove('armed'), 1600);
        return;
      }
      touch();
      window.open(card.querySelector('.card-enter').href, '_blank', 'noopener');
    } else {
      sfx.denied();
      card.classList.remove('denied');
      void card.offsetWidth;
      card.classList.add('denied');
    }
  });
}

function applyFilter(f) {
  $$('.filters button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
  const run = () => $$('.card', grid).forEach((c) => { c.hidden = !(f === 'all' || c.dataset.status === f); });
  if (document.startViewTransition && !reduced) document.startViewTransition(run);
  else run();
  sfx.blip(1200);
}
$$('.filters button').forEach((b) => b.addEventListener('click', () => applyFilter(b.dataset.filter)));

// ── salle ────────────────────────────────────────────────────
$('#pc-edu').textContent = profile.education;
$('#pc-weapon').textContent = profile.weapon;
$('#bio').innerHTML = profile.bio.map((p) => `<p>${esc(p)}</p>`).join('');
$('#loadout').innerHTML = loadout.map((s) => `
  <div class="slot" data-reveal>
    <div class="slot-head">${icon(s.icon)}<span>${esc(s.slot)}</span><b>${pad2(s.items.length)}</b></div>
    <ul>${s.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>
  </div>`).join('');

// ── salute ───────────────────────────────────────────────────
$('#gh-link').href = profile.githubUrl;
$('#gh-link .lbl').textContent = 'github.com/' + profile.github;
if (profile.email) {
  const a = $('#mail-link');
  a.href = 'mailto:' + profile.email;
  a.querySelector('.lbl').textContent = profile.email;
  a.hidden = false;
}
$('#year').textContent = new Date().getFullYear();

// ── terminal ─────────────────────────────────────────────────
const term = createTerminal({
  root: $('#term'),
  profile, projects, loadout,
  actions: {
    slash: screenSlash,
    touch: () => sfx.touch(),
    denied: () => sfx.denied(),
    sound: (on) => setSound(on),
    soundEnabled: () => sfx.enabled,
  },
});
$$('[data-open-term]').forEach((b) => b.addEventListener('click', () => term.toggle()));

// ── sound toggle ─────────────────────────────────────────────
const sndBtn = $('#snd');
function setSound(on) {
  sfx.setEnabled(on);
  sndBtn.setAttribute('aria-pressed', String(on));
  sndBtn.querySelector('use').setAttribute('href', `${ICONS}#${on ? 'i-sound-on' : 'i-sound-off'}`);
  sndBtn.querySelector('.lbl').textContent = on ? 'SND ON' : 'SND OFF';
  if (on) setTimeout(() => sfx.shing(0.6), 30);
}
setSound(sfx.enabled);
sndBtn.addEventListener('click', () => setSound(!sfx.enabled));

// ── keyboard ─────────────────────────────────────────────────
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let kIdx = 0;
addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  if ((e.key === '`' || e.key === '~') && !typing) { e.preventDefault(); term.toggle(); return; }
  if (e.key === 'Escape' && term.isOpen) { term.close(); return; }
  if (typing) return;
  kIdx = e.key === KONAMI[kIdx] || e.key.toLowerCase() === KONAMI[kIdx] ? kIdx + 1 : (e.key === KONAMI[0] ? 1 : 0);
  if (kIdx === KONAMI.length) {
    kIdx = 0;
    field?.setFlow(3);
    html.classList.add('frenzy');
    screenSlash();
    toast('FRENZY MODE · flèche unlocked (banned in sabre since 1992)');
    setTimeout(() => { field?.setFlow(reduced ? 0.35 : 1); html.classList.remove('frenzy'); }, 7000);
  }
});

// ── toast ────────────────────────────────────────────────────
let toastTimer = 0;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

// ── piste navigation (scroll position as a fencer on the strip) ──
const SECTIONS = ['arsenal', 'salle', 'salute'];
const ANCHORS = [2, 7, 12].map((m) => m / 14); // metres along a 14 m piste
const nav = $('.piste-nav');
const navLinks = $$('.piste-nav a');
let tops = [];
const measure = () => { tops = SECTIONS.map((id) => $('#' + id).getBoundingClientRect().top + scrollY); };
let lastActive = -1;
function updatePiste() {
  const probe = scrollY + innerHeight * 0.4;
  const max = document.documentElement.scrollHeight - innerHeight;
  let i = 0;
  while (i < tops.length - 1 && probe >= tops[i + 1]) i++;
  let p;
  if (scrollY >= max - 2) { p = ANCHORS[ANCHORS.length - 1]; i = ANCHORS.length - 1; }
  else if (i >= tops.length - 1) p = ANCHORS[i];
  else {
    const f = Math.max(0, Math.min(1, (probe - tops[i]) / (tops[i + 1] - tops[i])));
    p = ANCHORS[i] + (ANCHORS[i + 1] - ANCHORS[i]) * f;
  }
  nav.style.setProperty('--p', p.toFixed(4));
  if (i !== lastActive) {
    lastActive = i;
    navLinks.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
}
navLinks.forEach((a, k) => { a.style.setProperty('--x', ANCHORS[k]); });
measure();
new ResizeObserver(() => { measure(); updatePiste(); }).observe(document.body);
document.fonts?.ready.then(() => { measure(); updatePiste(); });

// ── reveal on scroll ─────────────────────────────────────────
const io = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
if (!reduced) html.classList.add('reveal-on');
$$('[data-reveal]').forEach((el, i) => { el.style.setProperty('--d', `${(i % 3) * 70}ms`); io.observe(el); });

// ── main loop ────────────────────────────────────────────────
let last = performance.now();
let lastSY = scrollY;
let moving = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (now - pointer.t > 40) { pointer.vx *= 0.75; pointer.vy *= 0.75; }

  const sy = scrollY;
  if (sy !== lastSY) {
    field?.scroll((sy - lastSY) / Math.max(dt, 1 / 240));
    updatePiste();
    moving = now;
    nav.dataset.moving = 'true';
    lastSY = sy;
  } else if (moving && now - moving > 180) {
    moving = 0;
    nav.dataset.moving = 'false';
  }

  field?.frame(now / 1000, dt);
  blade.frame(now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

updatePiste();
// the field stays calm behind the projects: they come first
requestAnimationFrame(() => setTimeout(() => {
  bootField();
  field?.setGain(reduced ? 0.4 : 0.55);
}, 0));
