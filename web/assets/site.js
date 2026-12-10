/* Dystopiq site: router, smooth scroll, motion, content */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const hasG = !!window.gsap;
if (hasG && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
const DQ = window.DQ = window.DQ || {};

/* ---------- toast ---------- */
let tt; DQ.toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); };
DQ.copy = (txt, label) => { try { navigator.clipboard.writeText(txt).then(() => DQ.toast(label || 'Copied'), () => DQ.toast('Copy blocked here; select and copy manually')); } catch (e) { DQ.toast('Copy blocked here; select and copy manually'); } };

/* ---------- content ---------- */
const tools = [
  ['Dystopiq Vault', 'For holders and traders', [['Quantum-safe account', 'ML-DSA-44 with hybrid ECDSA, verified on Elysium.'], ['One-transaction rotation', 'A fresh post-quantum key on the same address, no migration.']]],
  ['Exposure Scanner', 'For everyone', [['Check any address', 'See whether a public key is already on-chain and what sits behind it.'], ['App readiness', 'Scores for Elysium apps: admin keys, upgrade paths, multisig.']]],
  ['Session keys', 'For traders', [['Full speed', 'Short-lived keys sign orders at 100 ms block speed.'], ['Bounded risk', 'Each session is capped by market, size and time.']]],
  ['Developer SDK', 'For builders', [['A few lines', 'TypeScript and Solidity modules add post-quantum auth to any app.'], ['Tested', 'NIST vectors and fuzzing built into the templates.']]],
  ['Scheme Registry', 'For the ecosystem', [['Crypto-agile', 'An on-chain list of approved schemes and their verifiers.'], ['Future-proof', 'Hyperliquid\'s standard plugs in without redeploying accounts.']]],
  ['Governance Vault', 'For teams and treasuries', [['Post-quantum multisig', 'SLH-DSA and ML-DSA signers with timelocks.'], ['Upgrade safety', 'Admin keys and treasury moves stay safe after Q-Day.']]]
];
const toolSlug = ['holders', 'everyone', 'traders', 'builders', 'ecosystem', 'teams'];
$('#acc').innerHTML = tools.map((t, i) => `<div class="it"><a class="tl" href="#for-${toolSlug[i]}"><span class="ix">0${i + 1}</span><span class="nm">${t[0]}<small>${t[2][0][1]}</small></span><span class="who">${t[1]}</span><span class="pl go" aria-hidden="true"><svg class="arr"><use href="#i-arr"/></svg></span></a></div>`).join('');
const faqs = [
  ['How exposed is my wallet right now?', 'Your funds are safe today: no quantum computer can break ECDSA yet. What is running out is time. Every public key already on-chain becomes a target the day one exists, and Google cut its own estimate of the hardware needed about twentyfold in March 2026. Dystopiq lets you move first, for the cost of one transfer.'],
  ['Do I keep my address?', 'Yes. A Dystopiq account address is fixed when it is created and never changes, even when you rotate keys. Moving in from a regular wallet is a single transfer, done once.'],
  ['Why move before Hyperliquid ships its standard?', 'Because a revealed key cannot be hidden again. Dystopiq protects Elysium accounts now, and the scheme registry adopts Hyperliquid\'s standard the day it lands: same address, no redeploy, no migration.'],
  ['What if ML-DSA itself is broken one day?', 'Large moves need both ECDSA and ML-DSA, so an attacker has to break two different kinds of math at once. If either family weakens, the registry switches accounts to another scheme, such as hash-based SLH-DSA, without touching your funds.'],
  ['What does it cost to use?', 'Everyday transfers within your daily limit use one ECDSA signature, exactly like today. Large moves and settings changes add an on-chain ML-DSA check, and trading runs on session keys at normal cost. Gas for every path is measured and published in the docs.'],
  ['What happens if I lose my device?', 'Name a guardian, such as a second device, a friend or a multisig. It can start a recovery that only completes after three days, and you can cancel it at any time from your own keys.'],
  ['How do I know any of this is real?', 'Open the Proof page: ten checks rebuild keys, signatures and shared secrets in your browser every time you press the button. The contracts ship open source with their full test suite, and an external audit comes before accounts hold significant value.'],
  ['Is Dystopiq part of Kinetiq?', 'No. Dystopiq is an independent team building on Elysium, the Hyperliquid L2 by Kinetiq, and designed to fit both from day one.']
];
$('#faqacc').innerHTML = faqs.map((f, i) => `<div class="it"><button type="button" aria-expanded="false" aria-controls="fp${i}" id="fb${i}"><span class="nm">${f[0]}</span><span class="pl" aria-hidden="true"></span></button><div class="pn" id="fp${i}" role="region" aria-labelledby="fb${i}"><p>${f[1]}</p></div></div>`).join('');
const mq = ['ML-DSA-44', 'FIPS 204', 'Falcon-512', 'Hybrid ECDSA', 'Session keys', 'Crypto-agile', 'Elysium', 'HyperCore', 'SLH-DSA', 'Q-Day ready'];
$('#marq').innerHTML = (mq.map(w => `<span>${w}</span>`).join('')).repeat(2);
const sw = [['Void', '#0b0a10', 'Ground, 70% of every surface'], ['Lavender', '#e7e6f0', 'Ink, light and the logo'], ['Ash', '#a19eb0', 'Secondary text'], ['Signal', '#ff6a3d', 'Threat and warnings only'], ['Lattice', '#9fe2c4', 'Protected and verified states'], ['Slate', '#1a1923', 'Surfaces and cards']];
$('#swatches').innerHTML = sw.map(s => `<div class="sw"><div class="c" style="background:${s[1]}"></div><div class="m"><b>${s[0]}</b><code>${s[1]}</code><span class="mute" style="font-size:13px">${s[2]}</span><button class="copy" type="button" data-hex="${s[1]}" style="justify-self:start;margin-top:6px">Copy hex</button></div></div>`).join('');

/* accordions */
function accordion(root) {
  root.addEventListener('click', e => {
    const b = e.target.closest('.it>button'); if (!b) return;
    const it = b.parentElement, pn = it.querySelector('.pn'), open = !it.classList.contains('open');
    it.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
    if (hasG && !reduce) gsap.to(pn, { height: open ? 'auto' : 0, duration: 0.9, ease: 'expo.out', onComplete: () => window.ScrollTrigger && ScrollTrigger.refresh() });
    else pn.style.height = open ? 'auto' : '0';
    DQ.blip && DQ.blip(open ? 660 : 440);
  });
}
accordion($('#faqacc'));

/* copy buttons */
const markPath = 'M495 185H612V650C612 800 720 905 840 905V1022C720 1022 602 1130 602 1262H485C485 1130 370 1025 247 1025V907C370 907 495 800 495 650Z M548 838C570 890 610 945 662 962C610 980 570 1035 548 1090C526 1035 486 980 432 962C486 945 526 890 548 838Z';
const markBody = c => `<g fill="${c}" fill-rule="evenodd"><path d="${markPath}"/><rect x="720" y="234" width="123" height="124"/><rect x="612" y="358" width="108" height="120"/><rect x="720" y="478" width="123" height="124"/></g>`;
const svgs = {
  mark: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="240 180 610 1090">${markBody('#e7e6f0')}</svg>`,
  'mark-dark': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="240 180 610 1090">${markBody('#0b0a10')}</svg>`,
  lockup: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="240 180 3200 1090"><g transform="translate(0 0)">${markBody('#e7e6f0')}</g><text x="1000" y="1040" font-family="Instrument Serif, serif" font-size="1000" fill="#e7e6f0">Dysto<tspan font-style="italic">piq</tspan></text></svg>`
};
document.addEventListener('click', e => {
  const c = e.target.closest('[data-svg]'); if (c) DQ.copy(svgs[c.dataset.svg], 'SVG copied');
  const h = e.target.closest('[data-hex]'); if (h) DQ.copy(h.dataset.hex, h.dataset.hex + ' copied');
  const k = e.target.closest('[data-copycode]'); if (k) DQ.copy(k.closest('.code').querySelector('pre').textContent, 'Code copied');
});

/* pre-register form */
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#addr').value.trim();
  const ok = /^0x[0-9a-fA-F]{40}$/.test(v) || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
  $('#msg').textContent = ok ? 'Noted. We will reach out as Dystopiq goes live on Elysium. Nothing is stored by this page yet.' : 'Enter a 0x address (42 characters) or an email.';
});

/* ---------- sound ---------- */
let ac = null, master = null, soundOn = false; const snd = $('#snd');
function startAudio() {
  return; /* site is silent by design */
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (!master) {
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 5; f.connect(master);
      [55, 55.4, 82.4, 110.2].forEach((hz, i) => { const o = ac.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'sine'; o.frequency.value = hz; const g = ac.createGain(); g.gain.value = i < 2 ? 0.3 : 0.14; o.connect(g); g.connect(f); o.start(); });
      const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.06; lg.gain.value = 240; l.connect(lg); lg.connect(f.frequency); l.start();
    }
    ac.resume(); master.gain.setTargetAtTime(0.08, ac.currentTime, 1.6); soundOn = true;
  } catch (e) { soundOn = false; }
  snd.classList.toggle('on', soundOn); snd.setAttribute('aria-pressed', soundOn);
}
function stopAudio() { if (master) master.gain.setTargetAtTime(0, ac.currentTime, 0.4); soundOn = false; snd.classList.remove('on'); snd.setAttribute('aria-pressed', 'false'); }
DQ.blip = (hz = 880) => {
  return;
  if (!soundOn || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.04, ac.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.18);
  o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.2);
};
if (snd) snd.remove();
DQ.isSound = () => soundOn;
const splash = { play: () => Promise.resolve(), load() {}, currentTime: 0 };

/* ---------- smooth scroll ---------- */
let lenis = null;
if (window.Lenis && !reduce) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
  if (hasG) { lenis.on('scroll', () => window.ScrollTrigger && ScrollTrigger.update()); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
}
const scrollTo = (y, imm) => lenis ? lenis.scrollTo(y, { immediate: !!imm, duration: 1.6, offset: typeof y === 'number' ? 0 : -70, force: true }) : (typeof y === 'number' ? scrollTo2(y) : y.scrollIntoView({ behavior: imm || reduce ? 'auto' : 'smooth' }));
const scrollTo2 = y => window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });

/* ---------- split text ---------- */
$$('.split').forEach(el => {
  const out = []; let k = 0;
  el.childNodes.forEach(n => {
    const parts = n.nodeType === 3 ? n.textContent.split(/(\s+)/) : [n.outerHTML];
    parts.forEach(p => { if (!p) return; if (/^\s+$/.test(p)) { out.push(' '); return; } out.push(`<span class="w"><span>${p}</span></span>`); k++; });
  });
  el.innerHTML = out.join('');
});

/* ---------- motion ---------- */
const heroEls = $$('#top .split .w>span');
if (hasG && !reduce) {
  gsap.set(heroEls, { yPercent: 115 });
  gsap.set($$('#top .rv'), { y: 40, opacity: 0 });
  $$('.split').forEach(el => {
    if (el.closest('#top')) return;
    const w = $$('.w>span', el);
    gsap.from(w, { yPercent: 115, rotate: 4, duration: 1.5, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 86%' } });
  });
  $$('.rv').forEach(el => {
    if (el.closest('#top')) return;
    gsap.from(el, { y: 50, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  /* threat pin */
  const steps = $$('.th-step'), bars = $$('.th-prog b');
  gsap.set(steps.slice(1), { opacity: 0, y: 60 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#thpin', pin: true, start: 'top top', end: '+=220%', scrub: 1 } });
  tl.to(bars[0], { scaleX: 1, duration: 1, ease: 'none' })
    .to(steps[0], { opacity: 0, y: -60, duration: 0.4 }).to(steps[1], { opacity: 1, y: 0, duration: 0.4 }, '<0.1')
    .to(bars[1], { scaleX: 1, duration: 1, ease: 'none' })
    .to(steps[1], { opacity: 0, y: -60, duration: 0.4 }).to(steps[2], { opacity: 1, y: 0, duration: 0.4 }, '<0.1')
    .to(bars[2], { scaleX: 1, duration: 1, ease: 'none' });
  /* horizontal how-it-works */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 801px)', () => {
    const tr = $('#howtrack');
    gsap.to(tr, { x: () => -(tr.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '#how', pin: true, start: 'top top', end: () => '+=' + (tr.scrollWidth - innerWidth), scrub: 1, invalidateOnRefresh: true } });
  });
  /* mock tilt */
  gsap.from('.mock', { y: 120, rotateX: 14, transformPerspective: 1200, ease: 'none', scrollTrigger: { trigger: '#preview', start: 'top bottom', end: 'center center', scrub: 1 } });
  /* counters */
  $$('.cnt').forEach(el => {
    const to = +el.dataset.to, from = el.dataset.plain ? to - 30 : 0, o = { v: from };
    el.textContent = from;
    gsap.to(o, { v: to, duration: 2.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => el.textContent = Math.round(o.v) });
  });
  /* giant wordmark */
  gsap.from('.giant', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#foot', start: 'top bottom', end: 'bottom bottom', scrub: 1 } });
}

/* marquee driven by scroll velocity */
let mx0 = 0, mdir = -1; const mt = $('#marq');
function marquee() {
  const v = lenis ? lenis.velocity : 0; if (v) mdir = v > 0 ? -1 : 1;
  mx0 += (0.6 + Math.min(Math.abs(v) * 0.35, 14)) * mdir * (reduce ? 0 : 1);
  const half = mt.scrollWidth / 2; if (half) { if (mx0 <= -half) mx0 += half; if (mx0 > 0) mx0 -= half; }
  mt.style.transform = `translate3d(${mx0}px,0,0)`;
}

/* cursor + magnetic */
const cur = $('#cursor'), ctxt = $('#ctxt');
let px = innerWidth / 2, py = innerHeight / 2, nmx = 0, nmy = 0;
addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; nmx = e.clientX / innerWidth - 0.5; nmy = e.clientY / innerHeight - 0.5; });
if (fine && hasG) {
  const qx = gsap.quickTo(cur, 'x', { duration: 0.45, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: 0.45, ease: 'power3' });
  addEventListener('pointermove', e => { qx(e.clientX); qy(e.clientY); });
  document.addEventListener('pointerover', e => {
    const d = e.target.closest('[data-cursor]'), l = e.target.closest('a,button,input,select,textarea,label');
    cur.classList.toggle('big', !!d); cur.classList.toggle('link', !d && !!l);
    if (d) ctxt.textContent = d.dataset.cursor;
  });
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.22, y: (e.clientY - r.top - r.height / 2) * 0.32, duration: 0.6, ease: 'power3' }); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,.4)' }));
    b.addEventListener('pointerenter', () => DQ.blip && DQ.blip(990));
  });
}

/* card light follows the cursor; showcase cards tilt in 3D */
$$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));
if (fine && hasG && !reduce) {
  $$('.hc,.rd,.mock .mock-g,.eco-r').forEach(c => {
    c.setAttribute('data-tilt', '');
    const rx = gsap.quickTo(c, 'rotationX', { duration: 0.8, ease: 'power3' }), ry = gsap.quickTo(c, 'rotationY', { duration: 0.8, ease: 'power3' });
    gsap.set(c, { transformPerspective: 900 });
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); rx(((e.clientY - r.top) / r.height - 0.5) * -7); ry(((e.clientX - r.left) / r.width - 0.5) * 9); });
    c.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}
const hio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); hio.unobserve(e.target); } }), { threshold: 0.35 });
$$('.hc').forEach(c => hio.observe(c));
if (reduce) $$('.hc').forEach(c => c.classList.add('in'));

/* ---------- nav ---------- */
const nav = $('#nav'); let lastY = 0;
function navState(y) {
  const home = route === 'home';
  nav.classList.toggle('solid', y > 40 || !home);
  nav.classList.toggle('hide', home && y > 400 && y > lastY && !$('#mnav').classList.contains('open'));
  lastY = y;
}
$('#burger').addEventListener('click', () => { const o = $('#mnav').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', o); o ? lenis && lenis.stop() : lenis && lenis.start(); });

/* ---------- 3D keyframes ---------- */
const base = { kx: 0, ky: 0, kz: 0, rot: 0, tilt: 0.1, scale: 1, burst: 0, shield: 0, speed: 0, camZ: 9, camY: 0.2, camX: 0, split: 0, pair: 0, bubble: 0, spin: 0, tick: 0 };
const K = (sel, o) => ({ sel, s: Object.assign({}, base, o) });
const kfs = [
  K('#top', { kx: 2.7, rot: -0.35, scale: 1.05 }),
  K('#threat', { kx: 2.8, rot: 0.5, burst: 1, split: 1, scale: 1, camZ: 8.4, tilt: 0.25 }),
  K('#state', { kx: 3.4, kz: -1.5, rot: -0.2, tilt: 0, scale: 1.1, shield: 1, bubble: 1, camZ: 8.6, camY: 0 }),
  K('#how', { kx: 5.3, ky: 2.3, kz: -3, rot: 0.2, shield: 0.6, pair: 1, scale: 0.7, camZ: 10.5 }),
  K('#preview', { kx: -2.4, ky: -2.9, kz: 0, rot: 0, tilt: 1.15, spin: 0.6, shield: 0.8, scale: 0.65, camZ: 9.5 }),
  K('#tools', { kx: 4.6, ky: 2.6, kz: -5, rot: 0, spin: 1, shield: 0.5, scale: 0.8, camZ: 10 }),
  K('#compare', { kx: 3.6, ky: 2.7, kz: -4, rot: 0, pair: 1, shield: 0.7, scale: 0.7, camZ: 10 }),
  K('#clock', { kx: 4.6, ky: 2.5, kz: -3, rot: 0, tilt: 0, tick: 1, burst: 0.55, scale: 0.85, camZ: 11 }),
  K('#eco', { kx: 4.8, ky: 2.8, kz: -6, rot: 0, spin: 0.4, shield: 0.7, scale: 0.8, camZ: 10 }),
  K('#roadmap', { kx: 4.6, ky: 2.6, kz: -4, rot: 0.3, shield: 0.8, scale: 0.8, camZ: 10 }),
  K('#faq', { kx: -5.6, ky: 0, kz: -1.5, rot: -0.3, shield: 0.8, scale: 0.9, camZ: 10 }),
  K('#join', { kx: 0, ky: 2.9, kz: -2, rot: 0, tilt: 0, shield: 1, bubble: 0.7, scale: 0.75, camZ: 8.6 })
];
const other = Object.assign({}, base, { kx: 2.6, kz: -2, scale: 1, shield: 0.7, camZ: 10.5, rot: -0.3 });
let centers = [], diveEnd = 1, docEnd = 2;
function measure() {
  const th = $('#threat'); if (th) { const box = th.parentElement && th.parentElement.classList.contains('pin-spacer') ? th.parentElement : th; diveEnd = Math.max(innerHeight * 0.6, box.getBoundingClientRect().top + scrollY); }
  docEnd = Math.max(diveEnd + 1, document.documentElement.scrollHeight - innerHeight);
  centers = kfs.map(k => { const el = $(k.sel); if (!el) return 0; const box = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el; const r = box.getBoundingClientRect(); return r.top + scrollY + Math.min(r.height, innerHeight) * 0.5; });
}
const cur3 = Object.assign({}, base, kfs[0].s), tgt = Object.assign({}, cur3); DQ.state = cur3;
const sm = x => x * x * (3 - 2 * x);
function target(y) {
  if (route !== 'home') return other;
  const t = y + innerHeight / 2;
  if (t <= centers[0]) return kfs[0].s;
  for (let i = 0; i < kfs.length - 1; i++) {
    if (t < centers[i + 1]) { const f = sm(Math.min(1, Math.max(0, (t - centers[i]) / (centers[i + 1] - centers[i] || 1)))); const a = kfs[i].s, b = kfs[i + 1].s; for (const k in a) tgt[k] = a[k] + (b[k] - a[k]) * f; return tgt; }
  }
  return kfs[kfs.length - 1].s;
}
if (window.ScrollTrigger) ScrollTrigger.addEventListener('refresh', measure);
addEventListener('resize', measure);

/* depth gauge + splash */
let footIn = false; new IntersectionObserver(es => es.forEach(e => footIn = e.isIntersecting), { threshold: 0.05 }).observe($('#foot'));
const dg = $('#depth'), dgv = $('#depthv'), dgm = $('#depthm'); let splashed = false, lastTxt = '';
function depthUI(dv, dp) {
  if (!dg) return;
  dg.classList.toggle('on', route === 'home' && !footIn);
  const m = dv < 0.3 ? 0 : Math.round(Math.min(1, (dv - 0.3) / 0.69) * 40 + dp * 960);
  const txt = m === 0 ? 'Surface' : '\u2212' + m.toLocaleString('en-US') + ' m';
  if (txt !== lastTxt) { dgv.textContent = txt; lastTxt = txt; }
  dgm.style.top = (Math.min(1, m / 1000) * 100) + "%";
  if (dv > 0.3 && !splashed) { splashed = true; if (DQ.isSound && DQ.isSound()) { try { splash.currentTime = 0.8; splash.play().catch(() => {}); } catch (e) {} } }
  if (dv < 0.15) splashed = false;
}

/* main loop */
let vis = true; document.addEventListener('visibilitychange', () => vis = !document.hidden);
let smx = 0, smy = 0;
function tick(t) {
  if (!vis) return;
  const y = lenis ? lenis.scroll : scrollY;
  const g = target(y);
  for (const k in base) cur3[k] += (g[k] - cur3[k]) * (reduce ? 1 : 0.055);
  smx += (nmx - smx) * 0.05; smy += (nmy - smy) * 0.05;
  const dv = route === 'home' ? Math.min(1, Math.max(0, (y - innerHeight * 0.04) / (diveEnd - innerHeight * 0.04))) : 1;
  const dp = route === 'home' ? Math.min(1, Math.max(0, (y - diveEnd) / (docEnd - diveEnd))) : 0.6;
  cur3.dive = (cur3.dive || 0) + (dv - (cur3.dive || 0)) * (reduce ? 1 : 0.12); cur3.deep = (cur3.deep || 0) + (dp - (cur3.deep || 0)) * (reduce ? 1 : 0.08);
  depthUI(cur3.dive, cur3.deep);
  if (window.DQScene) DQScene.render(reduce ? 0 : t, cur3, smx, smy);
  if (route === 'home') marquee();
  navState(y);
}
if (hasG) gsap.ticker.add((time) => tick(time * 1000));
else { const loop = t => { tick(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

/* ---------- router ---------- */
let route = 'home', forSub = null;
const homeIds = new Set(['threat', 'how', 'tools', 'faq', 'join', 'roadmap', 'clock', 'compare', 'eco', 'preview', 'state']);
function parse(h) {
  h = (h || '').replace(/^#/, '');
  if (!h || h === 'home' || h === 'top') return { r: 'home', y: 0 };
  if (h === 'app' || h.startsWith('app-')) return { r: 'app', pane: h.slice(4) || null, y: 0 };
  if (h === 'docs') return { r: 'docs', y: 0 };
  if (h.startsWith('docs-')) return { r: 'docs', el: '#' + h };
  if (h === 'brand') return { r: 'brand', y: 0 };
  if (h === 'proof') return { r: 'proof', y: 0 };
  if (h === 'for' || h.startsWith('for-')) return { r: 'for', sub: h.slice(4) || null, y: 0 };
  if (homeIds.has(h)) return { r: 'home', el: '#' + h };
  return { r: 'home', y: 0 };
}
function setView(r, sub) {
  route = r;
  if (r === 'for') { forSub = sub || null; window.DQF && DQF.render(forSub); }
  if (r === 'proof' && window.DQP) setTimeout(DQP.run, 400);
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + r));
  document.body.className = 'r-' + r;
  document.title = r === 'for' && window.DQF ? DQF.title(forSub) : ({ app: 'App | Dystopiq', docs: 'Docs | Dystopiq', brand: 'Brand kit | Dystopiq', proof: 'Proof | Dystopiq' })[r] || 'Dystopiq | Quantum-safe accounts on Elysium';
  $$('.nav ul a').forEach(a => a.classList.toggle('on', a.dataset.nav === r && r !== 'home'));
  if (window.ScrollTrigger) ScrollTrigger.refresh();
  measure();
}
function land(p, imm) {
  if (p.r === 'app' && DQ.appEnter) DQ.appEnter(p.pane); else if (p.pane && DQ.pane) DQ.pane(p.pane);
  requestAnimationFrame(() => { if (p.el) { const el = $(p.el); if (el) scrollTo(el, imm); } else scrollTo(0, true); });
}
let busy = false;
function go(hash, push) {
  const p = parse(hash);
  $('#mnav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); lenis && lenis.start();
  if (push && location.hash !== hash) { try { history.pushState(null, '', hash); } catch (e) { location.hash = hash; } }
  if (p.r === route && (p.r !== 'for' || (p.sub || null) === forSub)) { land(p, false); return; }
  if (!hasG || reduce || busy) { setView(p.r, p.sub); land(p, true); return; }
  busy = true; DQ.blip && DQ.blip(330);
  const v = $('#veil');
  gsap.timeline({ onComplete: () => busy = false })
    .set(v, { transformOrigin: 'bottom' })
    .to(v, { scaleY: 1, duration: 0.7, ease: 'expo.inOut' })
    .add(() => { setView(p.r, p.sub); if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else window.scrollTo(0, 0); land(p, true); })
    .set(v, { transformOrigin: 'top' })
    .to(v, { scaleY: 0, duration: 0.8, ease: 'expo.inOut', delay: 0.1 });
}
DQ.go = go;
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const h = a.getAttribute('href'); if (h === '#') return;
  e.preventDefault();
  if (a.dataset.paneLink && DQ.pane) { if (route !== 'app') go('#app-' + a.dataset.paneLink, true); else { DQ.pane(a.dataset.paneLink); try { history.pushState(null, '', '#app-' + a.dataset.paneLink); } catch (er) {} scrollTo(0); } return; }
  go(h, true);
});
addEventListener('popstate', () => go(location.hash || '#home', false));

/* ---------- docs ---------- */
const dlinks = $$('.dnav a');
const dio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) dlinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
$$('.doc section').forEach(s => dio.observe(s));
$('#dq').addEventListener('input', e => {
  const q = e.target.value.trim().toLowerCase();
  $$('.doc section').forEach(s => { const hit = !q || s.textContent.toLowerCase().includes(q); s.hidden = !hit; const a = $(`.dnav a[href="#${s.id}"]`); if (a) a.hidden = !hit; });
  if (window.ScrollTrigger) ScrollTrigger.refresh();
});
$('#dtog').addEventListener('click', () => { const o = $('#dnav').classList.toggle('open'); $('#dtog').setAttribute('aria-expanded', o); });

/* ---------- loader ---------- */
const ld = $('#loader'); const prog = { v: 0 }; let goal = 10;
const bump = n => { goal = Math.max(goal, n); };
document.fonts && document.fonts.ready.then(() => bump(60));
if (window.DQScene) bump(85);
addEventListener('load', () => bump(100));
if (document.readyState === 'complete') bump(100);
setTimeout(() => bump(100), 4000);
function ldTick() {
  prog.v += (goal - prog.v) * 0.06 + 0.15; if (prog.v > goal) prog.v = goal;
  $('#ldn').textContent = Math.round(prog.v); $('#ldbar').style.transform = `scaleX(${prog.v / 100})`;
  if (prog.v < 99.5) requestAnimationFrame(ldTick); else { $('#ldn').textContent = '100'; $('#ldb').classList.add('on'); $('#enterQuiet').focus({ preventScroll: true }); }
}
function enter(withSound) {
  if (withSound) startAudio();
  if (window.DQScene && DQScene.unlock) DQScene.unlock();
  try { splash.load(); } catch (e) {}
  if (hasG && !reduce) {
    gsap.to(ld, { yPercent: -100, duration: 1.3, ease: 'expo.inOut', onComplete: () => ld.style.display = 'none' });
    gsap.to(heroEls, { yPercent: 0, duration: 1.8, ease: 'expo.out', stagger: 0.08, delay: 0.55 });
    gsap.to($$('#top .rv'), { y: 0, opacity: 1, duration: 1.6, ease: 'expo.out', stagger: 0.12, delay: 0.95 });
  } else ld.style.display = 'none';
  lenis && lenis.start();
}
$('#enterQuiet').addEventListener('click', () => enter(false));

/* ---------- boot ---------- */
const first = parse(location.hash);
setView(first.r, first.sub);
if (first.r !== 'home' || reduce) { ld.style.display = 'none'; if (hasG) { gsap.set(heroEls, { yPercent: 0 }); gsap.set($$('#top .rv'), { y: 0, opacity: 1 }); } land(first, true); }
else { lenis && lenis.stop(); ldTick(); if (first.el) setTimeout(() => land(first, true), 50); }
addEventListener('load', () => { if (window.ScrollTrigger) ScrollTrigger.refresh(); measure(); });
}
