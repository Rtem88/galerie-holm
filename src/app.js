import { WORKS, ARTISTS, HALLS, SPACES, fmt } from './data.js';
import { initHero } from './hero.js';
import { initRoom } from './room.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const byId = id => WORKS.find(w => w.id === id);
const LUND = WORKS.filter(w => w.artist.id === 'lund');

gsap.registerPlugin(ScrollTrigger);

/* ---------------- smooth scroll ---------------- */
const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
window.lenis = lenis;
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
const go = target => lenis.scrollTo(target, { offset: 0, duration: 1.6 });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.getAttribute('href')); }));

/* ---------------- loader + hero ---------------- */
const loader = $('#loader'), pct = $('#loaderPct');
let loaderDone = false;
const finishLoader = () => { if (loaderDone) return; loaderDone = true; pct.textContent = '100%'; setTimeout(() => loader.classList.add('is-done'), 250); };
setTimeout(finishLoader, 7000);

const hero = initHero({
  canvas: $('#heroCanvas'), section: $('#entry'), works: WORKS, tag: $('#heroTag'),
  onProgress: p => { pct.textContent = Math.round(p * 100) + '%'; },
  onReady: finishLoader,
  onOpen: w => openWork(w),
});
ScrollTrigger.create({ trigger: '#entry', start: 'top top', end: 'bottom top', onUpdate: s => hero.setScroll(s.progress) });

/* ---------------- bar: clock, progress ---------------- */
const clock = $('#clock');
const tickClock = () => { clock.textContent = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' }).format(new Date()); };
tickClock(); setInterval(tickClock, 15000);
lenis.on('scroll', ({ progress }) => { $('#progress').style.transform = `scaleX(${progress})`; });

/* ---------------- gallery plan ---------------- */
const planMap = $('#planMap');
const shapes = { 0: 'r-wide', 4: 'r-wide r-tall', 7: 'r-wide', 12: 'r-wide' };
planMap.style.gridAutoFlow = 'dense';
planMap.innerHTML = HALLS.map(([n, t, id], i) => `<button class="plan-room ${shapes[i] || ''}" data-go="${id}"><em>${n}</em>${t}</button>`).join('');
$('#planBtn').addEventListener('click', () => {
  const open = $('#plan').classList.toggle('is-open');
  $('#planBtn').setAttribute('aria-expanded', open);
});
planMap.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  $('#plan').classList.remove('is-open'); go('#' + b.dataset.go);
});
document.addEventListener('click', e => { if (!e.target.closest('#plan')) $('#plan').classList.remove('is-open'); });
const setHall = i => {
  const [n, t, id] = HALLS[i];
  $('#planN').textContent = n; $('#planT').textContent = t;
  $$('.plan-room').forEach((el, k) => el.classList.toggle('is-on', k === i));
  $$('.bar-nav a').forEach(a => a.classList.toggle('is-on', a.getAttribute('href') === '#' + id || (id === 'artist' && a.getAttribute('href') === '#artist')));
};
const hallEls = $$('[data-hall]');
let curHall = -1;
const trackHall = () => {
  const mid = innerHeight * 0.5;
  let k = 0;
  for (const el of hallEls) if (el.getBoundingClientRect().top <= mid) k = +el.dataset.hall;
  if (k !== curHall) { curHall = k; setHall(k); }
};
lenis.on('scroll', trackHall);
addEventListener('resize', trackHall);
trackHall();

/* ---------------- reveals ---------------- */
$$('.reveal').forEach(el => gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
$$('.reveal-words').forEach(el => {
  el.innerHTML = el.innerHTML.split(/(\s+)/).map(w => /^\s+$/.test(w) ? w : `<span class="w">${w}</span>`).join('');
  const words = $$('.w', el);
  ScrollTrigger.create({ trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true,
    onUpdate: s => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => { w.style.opacity = i < n ? 1 : 0.12; }); } });
});
gsap.to('.task-photo img', { scale: 1, ease: 'none', scrollTrigger: { trigger: '.task-photo', start: 'top bottom', end: 'bottom top', scrub: true } });

$$('[data-count]').forEach(el => {
  const to = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
  const o = { v: 0 };
  ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'expo.out', onUpdate: () => { el.textContent = pre + Math.round(o.v) + suf; } }) });
});
ScrollTrigger.create({ trigger: '#strike', start: 'top 75%', once: true, onEnter: () => $('#strike').classList.add('is-on') });
// moving dots on the flow arrows
$$('.flow-arrow').forEach((a, i) => { const d = document.createElement('i'); d.style.animationDelay = i * 1.2 + 's'; a.appendChild(d); });

/* ---------------- 03 visitors ---------------- */
const ROLES = {
  buyer: { img: SPACES.spotlit, lead: 'Приходить подивитися — лишається, бо тут як у галереї.', steps: [
    ['Головна й виставки', 'Кураторська добірка замість нескінченної стрічки.'],
    ['Каталог', 'Чотири фільтри: техніка, розмір, ціна, митець.'],
    ['Сторінка роботи', 'Zoom до фактури, розмір, рама, ціна.'],
    ['Запит митцю', 'Один клік — і митець отримує лист. Далі розмова напряму.']] },
  artist: { img: SPACES.easel, lead: 'Отримує власну залу й керує нею сам — без листування з адміністратором.', steps: [
    ['Реєстрація', 'Пошта й пароль, кабінет готовий за хвилину.'],
    ['Профіль і роботи', 'Фото до 15 МБ — платформа сама стисне й підготує zoom.'],
    ['Модерація', 'Куратор схвалює роботу — вона з’являється у вітрині.'],
    ['Запити й тариф', 'Листи від покупців і передплата Pro за $20 на місяць.']] },
  curator: { img: SPACES.hall, lead: 'Власник платформи тримає рівень і бачить гроші.', steps: [
    ['Черга модерації', 'Схвалити або відхилити — митцю автоматично йде лист.'],
    ['Митці', 'Хто на якому тарифі, скільки робіт, хто давно не заходив.'],
    ['Тарифи', 'Активні передплати й неуспішні списання.'],
    ['Експозиція', 'Які роботи висять на головній — вирішує куратор.']] },
};
function setRole(k) {
  const r = ROLES[k];
  $$('.role').forEach(b => b.classList.toggle('is-on', b.dataset.role === k));
  const ph = $('#rolePhoto');
  gsap.to([ph, '#roleLead', '#roleSteps'], { opacity: 0, y: 10, duration: 0.2, onComplete: () => {
    ph.src = r.img; $('#roleLead').textContent = r.lead;
    $('#roleSteps').innerHTML = r.steps.map(([b, s]) => `<li><div><b>${b}</b><span>${s}</span></div></li>`).join('');
    gsap.fromTo([ph, '#roleLead', '#roleSteps'], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'expo.out' });
  } });
}
$$('.role').forEach(b => b.addEventListener('click', () => setRole(b.dataset.role)));
setRole('buyer');

/* ---------------- 04 360 hall ---------------- */
document.fonts.ready.then(() => {
  initRoom({
    section: $('#h360'), canvas: $('#roomCanvas'), works: LUND,
    ui: { cap: $('#h360Cap'), count: $('#h360Count'), ticks: $('#h360Ticks'), hint: $('#h360Hint'), mapWorks: $('#h360MapWorks'), dot: $('#h360Dot'), cone: $('#h360Cone') },
    onOpen: w => showRoomCard(w),
  });
});
function showRoomCard(w) {
  const c = $('#h360Card');
  c.hidden = false;
  c.innerHTML = `<button class="x" aria-label="Закрити">✕</button><img src="${w.img}" alt=""><small>${w.artist.name} · ${w.year}</small><h4>${w.title}</h4><p>${w.tech} · ${w.size} · <b>${fmt(w.price)}</b></p><button class="btn" data-go>Сторінка роботи →</button>`;
  gsap.fromTo(c, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' });
  $('.x', c).onclick = () => { c.hidden = true; };
  $('[data-go]', c).onclick = () => { c.hidden = true; openWork(w); };
}

/* ---------------- 04 artist cabinet ---------------- */
const ST = { pub: ['Опубліковано', 'st-pub'], mod: ['На модерації', 'st-mod'], draft: ['Чернетка', 'st-draft'], sold: ['Продано', 'st-sold'], hid: ['Приховано', 'st-hid'] };
let cabWorks = LUND.map((w, i) => ({ w, st: ['pub', 'pub', 'mod', 'pub', 'draft', 'pub', 'sold', 'pub'][i] }));
let cabPlan = 'pro';
function renderCab(newId) {
  let shown = 0;
  $('#cabGrid').innerHTML = cabWorks.map(({ w, st }) => {
    let s = st;
    if (cabPlan === 'free' && (st === 'pub' || st === 'mod')) { shown++; if (shown > 3) s = 'hid'; }
    return `<div class="cab-card ${s === 'hid' ? 'is-hidden' : ''} ${w.id === newId ? 'is-new' : ''}"><div class="im"><img src="${w.thumb}" alt=""></div><span class="st ${ST[s][1]}">${ST[s][0]}</span><b>${w.title}</b></div>`;
  }).join('');
  $('#cabWorksN').textContent = cabWorks.length;
}
renderCab();
const tabsFor = (root) => $$('.win-tab', root).forEach(t => t.addEventListener('click', () => {
  $$('.win-tab', root).forEach(x => x.classList.toggle('is-on', x === t));
  $$('.pane', root).forEach(p => p.classList.toggle('is-on', p.dataset.pane === t.dataset.tab));
}));
tabsFor($('#cab')); tabsFor($('#adm'));

const uploadPool = ['w27', 'w25', 'w22'].map(byId);
$('#uploadBtn').addEventListener('click', () => {
  const pipe = $('#pipe'); const btn = $('#uploadBtn');
  if (btn.disabled) return;
  const next = uploadPool.shift(); if (!next) { btn.textContent = 'Ліміт демо'; return; }
  btn.disabled = true; pipe.hidden = false;
  const steps = $$('.pipe-steps li', pipe); steps.forEach(s => s.classList.remove('is-on'));
  gsap.fromTo('#pipeFill', { width: '0%' }, { width: '100%', duration: 2.6, ease: 'power1.inOut',
    onUpdate() { const k = Math.floor(this.progress() * 5); steps.forEach((s, i) => s.classList.toggle('is-on', i < k || this.progress() === 1)); },
    onComplete: () => { cabWorks.unshift({ w: { ...next, artist: LUND[0].artist }, st: 'mod' }); renderCab(next.id); setTimeout(() => { pipe.hidden = true; btn.disabled = false; }, 900); } });
});

const INBOX = [
  ['w02', 'Ганна К. · Відень', 'Чи можлива доставка до Відня і чи є робота в меншому розмірі?', '2 год тому', true],
  ['w15', 'Олівер Н. · Осло', 'Хочу подивитися роботу наживо. Ви будете в Осло у грудні?', 'вчора', true],
  ['w05', 'Ірена М. · Київ', 'Купую для офісу, потрібен рахунок на компанію.', '3 дні тому', false],
];
$('#inbox').innerHTML = INBOX.map(([id, who, msg, when, isNew], i) => `<li data-i="${i}"><img src="${byId(id).thumb}" alt=""><div><b>${who}</b> <small>· «${byId(id).title}» · ${when}</small><p>${msg}</p></div><span class="tag ${isNew ? '' : 'is-read'}">${isNew ? 'Новий' : 'Відповіли'}</span></li>`).join('');
$('#inbox').addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; const t = $('.tag', li); t.classList.add('is-read'); t.textContent = 'Прочитано'; });

$$('.tier').forEach(t => t.addEventListener('click', () => {
  cabPlan = t.dataset.plan;
  $$('.tier').forEach(x => { x.classList.toggle('is-on', x === t); $('em', x).textContent = x === t ? 'Поточний' : 'Обрати'; });
  $('#cabPlanLabel').textContent = cabPlan === 'pro' ? 'Pro · $20/міс' : 'Вільний · 3 роботи';
  const bill = $('#bill');
  bill.classList.toggle('is-warn', cabPlan === 'free');
  bill.innerHTML = cabPlan === 'pro'
    ? '<span>Автоматичне списання щомісяця</span><span>Наступне: 18 грудня</span><span>Квитанція — на пошту</span>'
    : '<span>Роботи понад 3 приховано — не видалено</span><span>Поверніться на Pro — усе повернеться</span>';
  renderCab();
}));

/* ---------------- 05 catalog ---------------- */
const F = { tech: 'all', size: 'all', price: 3000, artist: 'all' };
const techs = ['Олія', 'Акрил', 'Змішана техніка', 'Акварель'];
$('[data-f=tech]').innerHTML = ['Усі', ...techs].map((t, i) => `<button class="chip ${i ? '' : 'is-on'}" data-v="${i ? t : 'all'}">${t}</button>`).join('');
$('[data-f=size]').innerHTML = [['all', 'Усі'], ['S', 'S · до 70 см'], ['M', 'M'], ['L', 'L · від 100 см']].map(([v, t], i) => `<button class="chip ${i ? '' : 'is-on'}" data-v="${v}">${t}</button>`).join('');
$('#artistSel').innerHTML = '<option value="all">Усі митці</option>' + ARTISTS.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
$('#catGrid').innerHTML = WORKS.map(w => `<article class="card" data-id="${w.id}"><div class="im"><img src="${w.thumb}" alt="${w.title}" loading="lazy"><span class="open">Відкрити</span></div><div class="meta"><div>${w.title}<br><span>${w.artist.name}</span></div><div>${fmt(w.price)}<br><span>${w.size.replace(' см', '')}</span></div></div></article>`).join('');
$$('#filters .chips').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  $$('.chip', g).forEach(c => c.classList.toggle('is-on', c === b));
  F[g.dataset.f] = b.dataset.v; applyFilters();
}));
$('#priceRange').addEventListener('input', e => { F.price = +e.target.value; $('#priceOut').textContent = fmt(F.price); applyFilters(); });
$('#artistSel').addEventListener('change', e => { F.artist = e.target.value; applyFilters(); });
const countEl = $('#catCount'); const cnt = { v: WORKS.length };
function applyFilters() {
  let n = 0;
  $$('#catGrid .card').forEach(c => {
    const w = byId(c.dataset.id);
    const ok = (F.tech === 'all' || w.tech === F.tech) && (F.size === 'all' || w.sizeClass === F.size) && w.price <= F.price && (F.artist === 'all' || w.artist.id === F.artist);
    const was = !c.classList.contains('is-out');
    c.classList.toggle('is-out', !ok);
    if (ok && !was) { c.classList.remove('is-in'); void c.offsetWidth; c.classList.add('is-in'); }
    if (ok) n++;
  });
  gsap.to(cnt, { v: n, duration: 0.5, ease: 'power2.out', onUpdate: () => { countEl.textContent = Math.round(cnt.v); } });
  $('#catEmpty').hidden = n > 0;
  ScrollTrigger.refresh();
}
$('#catGrid').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openWork(byId(c.dataset.id)); });

/* ---------------- 06 work ---------------- */
let current = byId('w02');
function setWork(w) {
  current = w;
  const img = $('#workImg');
  img.style.opacity = 0;
  const pre = new Image(); pre.src = w.img;
  pre.onload = () => { img.src = w.img; img.alt = w.title; img.style.opacity = 1; };
  $('#workArtist').textContent = `${w.artist.name} · ${w.artist.city}`;
  $('#workTitle').textContent = w.title;
  $('#workTech').textContent = w.tech;
  $('#workSize').textContent = w.size;
  $('#workYear').textContent = w.year;
  $('#workPrice').textContent = fmt(w.price);
  $('#workScale').textContent = `${w.size} · масштаб стіни`;
  const k = Math.min(1, Math.max(0.55, Math.max(w.wcm, w.hcm) / 140));
  img.style.maxHeight = `${Math.round(52 * k)}vh`;
  $('#askDoneText').textContent = `${w.artist.name} отримує лист і відповість вам напряму.`;
  $('#askForm').hidden = true; $('#askDone').hidden = true; $('#askOpen').hidden = false;
  const more = WORKS.filter(x => x.artist.id === w.artist.id && x.id !== w.id);
  const list = (more.length ? more : WORKS.filter(x => x.id !== w.id)).slice(0, 6);
  $('#moreRow').innerHTML = list.map(x => `<button data-id="${x.id}"><img src="${x.thumb}" alt=""><span>${x.title} · ${fmt(x.price)}</span></button>`).join('');
}
function openWork(w) { setWork(w); go('#work'); }
setWork(current);
$('#moreRow').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { setWork(byId(b.dataset.id)); go('#work'); } });
$$('.frames button').forEach(b => b.addEventListener('click', () => {
  $$('.frames button').forEach(x => x.classList.toggle('is-on', x === b));
  $('#workFrame').dataset.frame = b.dataset.frame;
}));
$('#askOpen').addEventListener('click', () => { $('#askOpen').hidden = true; $('#askForm').hidden = false; gsap.from('#askForm > *', { opacity: 0, y: 10, stagger: 0.05, duration: 0.5 }); });
$('#ask').addEventListener('submit', e => { e.preventDefault(); $('#askForm').hidden = true; $('#askDone').hidden = false; });
$('#askReset').addEventListener('click', () => { $('#askDone').hidden = true; $('#askOpen').hidden = false; });
// zoom viewer
const zoom = $('#zoom'), zImg = $('#zoomImg');
const openZoom = () => { zImg.src = current.img; zoom.hidden = false; lenis.stop(); };
const closeZoom = () => { zoom.hidden = true; lenis.start(); };
$('#workFrame').addEventListener('click', openZoom);
$('#workZoomBtn').addEventListener('click', openZoom);
zoom.addEventListener('click', closeZoom);
addEventListener('keydown', e => { if (e.key === 'Escape' && !zoom.hidden) closeZoom(); });
zoom.addEventListener('pointermove', e => {
  const r = zImg.getBoundingClientRect();
  const ox = Math.max(0, r.width - innerWidth) / 2, oy = Math.max(0, r.height - innerHeight) / 2;
  const x = (0.5 - e.clientX / innerWidth) * 2 * ox, y = (0.5 - e.clientY / innerHeight) * 2 * oy;
  zImg.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
});

/* ---------------- 07 curator ---------------- */
const QUEUE = ['w07', 'w18', 'w26', 'w13', 'w10', 'w21'];
let mA = 0, mR = 0, queue = [...QUEUE];
function renderQueue() {
  $('#modList').innerHTML = queue.map(id => { const w = byId(id); return `<div class="mod" data-id="${id}"><img src="${w.thumb}" alt=""><div><b>${w.title}</b><small>${w.artist.name} · ${w.tech} · ${w.size} · ${fmt(w.price)}</small></div><div class="mod-act"><button class="mod-no">Відхилити</button><button class="mod-ok">Схвалити</button></div></div>`; }).join('');
  $('#mQ').textContent = queue.length; $('#mA').textContent = mA; $('#mR').textContent = mR;
  $('#modBadge').textContent = queue.length;
  $('#modEmpty').hidden = queue.length > 0;
}
renderQueue();
$('#modList').addEventListener('click', e => {
  const ok = e.target.closest('.mod-ok'), no = e.target.closest('.mod-no');
  if (!ok && !no) return;
  const row = e.target.closest('.mod');
  row.classList.add(ok ? 'is-ok' : 'is-no');
  ok ? mA++ : mR++;
  setTimeout(() => { queue = queue.filter(x => x !== row.dataset.id); renderQueue(); }, 450);
});
$('#modReset').addEventListener('click', () => { queue = [...QUEUE]; mA = mR = 0; renderQueue(); });
$('#artTbl tbody').innerHTML = ARTISTS.map(a => `<tr><td>${a.name}</td><td>${a.city}</td><td><span class="pill ${a.plan === 'Pro' ? 'pro' : ''}">${a.plan}</span></td><td>${WORKS.filter(w => w.artist.id === a.id).length}</td><td>${a.plan === 'Pro' ? 'Активний' : 'Безкоштовно'}</td></tr>`).join('');
const pro = ARTISTS.filter(a => a.plan === 'Pro').length;
$('#tarStats').innerHTML = `<div><b>${pro}</b><small>на Pro</small></div><div><b>${ARTISTS.length - pro}</b><small>на Вільному</small></div><div><b>${fmt(pro * 20)}</b><small>на місяць, демо</small></div>`;
let expo = ['w15', 'w01', 'w17'];
const expoPool = ['w15', 'w01', 'w17', 'w04', 'w08', 'w10', 'w13', 'w16', 'w19', 'w22', 'w25', 'w28'];
function renderExpo() {
  $('#expoGrid').innerHTML = expoPool.map(id => { const k = expo.indexOf(id); return `<button data-id="${id}" class="${k > -1 ? 'is-on' : ''}"><img src="${byId(id).thumb}" alt=""><em>${k + 1}</em></button>`; }).join('');
  $('#expoPrev').innerHTML = Array.from({ length: 6 }, (_, i) => `<div>${expo[i] ? `<img src="${byId(expo[i]).thumb}" alt="">` : ''}</div>`).join('');
  $('#expoN').textContent = `${expo.length} / 6`;
}
renderExpo();
$('#expoGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const id = b.dataset.id;
  if (expo.includes(id)) expo = expo.filter(x => x !== id); else if (expo.length < 6) expo.push(id);
  renderExpo();
});

/* ---------------- 08 revenue ---------------- */
let tariff = 20;
const COST = 600, MAXN = 100, MAXY = 3000;
const svg = $('#revSvg');
const X = n => 40 + (n / MAXN) * 540, Y = v => 310 - (v / MAXY) * 290;
function renderRev() {
  const n = +$('#revRange').value;
  const be = Math.ceil(COST / tariff);
  const inc = n * tariff, res = inc - COST;
  $('#revN').textContent = n;
  $('#revIn').textContent = fmt(inc);
  $('#revRes').textContent = (res < 0 ? '−' : '+') + fmt(Math.abs(res));
  const rr = $('.rev-res'); rr.classList.toggle('is-plus', res >= 0); rr.classList.toggle('is-minus', res < 0);
  $('#revBe').innerHTML = `Беззбитковість: <b>${be}</b> митців`;
  const grid = [0, 1000, 2000, 3000].map(v => `<line x1="40" x2="580" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(20,19,15,.1)"/><text x="0" y="${Y(v) + 4}" font-size="11" fill="#8E8A80">$${v / 1000 ? v / 1000 + 'k' : 0}</text>`).join('')
    + [0, 25, 50, 75, 100].map(v => `<text x="${X(v)}" y="334" font-size="11" fill="#8E8A80" text-anchor="middle">${v}</text>`).join('');
  const loss = `M${X(0)},${Y(COST)} L${X(be)},${Y(COST)} L${X(0)},${Y(0)}Z`;
  const gain = `M${X(be)},${Y(COST)} L${X(MAXN)},${Y(COST)} L${X(MAXN)},${Y(Math.min(MAXY, MAXN * tariff))}Z`;
  svg.innerHTML = `${grid}
    <path d="${loss}" fill="rgba(180,81,43,.14)"/>
    <path d="${gain}" fill="rgba(29,122,70,.12)"/>
    <line x1="${X(0)}" x2="${X(MAXN)}" y1="${Y(COST)}" y2="${Y(COST)}" stroke="#14130F" stroke-dasharray="4 4"/>
    <text x="${X(MAXN)}" y="${Y(COST) - 8}" font-size="11" text-anchor="end" fill="#14130F">утримання ≈$600</text>
    <line x1="${X(0)}" y1="${Y(0)}" x2="${X(MAXN)}" y2="${Y(Math.min(MAXY, MAXN * tariff))}" stroke="#14130F" stroke-width="2"/>
    <line x1="${X(n)}" x2="${X(n)}" y1="${Y(0)}" y2="${Y(MAXY)}" stroke="#FF6A28" stroke-width="1.5"/>
    <circle cx="${X(n)}" cy="${Y(inc)}" r="7" fill="#FF6A28" stroke="#FAF9F6" stroke-width="3"/>
    <circle cx="${X(be)}" cy="${Y(COST)}" r="5" fill="#14130F"/>`;
}
$('#revRange').addEventListener('input', renderRev);
$$('.rev-tariff button').forEach(b => b.addEventListener('click', () => { tariff = +b.dataset.t; $$('.rev-tariff button').forEach(x => x.classList.toggle('is-on', x === b)); renderRev(); }));
renderRev();
ScrollTrigger.create({ trigger: '.rev', start: 'top 70%', once: true, onEnter: () => {
  const o = { v: 0 }; gsap.to(o, { v: 34, duration: 2, ease: 'power2.inOut', onUpdate: () => { $('#revRange').value = Math.round(o.v); renderRev(); } });
} });

/* ---------------- 09 mobile ---------------- */
const t = id => byId(id);
$('.ps-home').innerHTML = `<div class="ps-bar"><span>Galerie Holm</span><span>☰</span></div><div class="ps-hero"><img src="${t('w15').thumb}" alt=""><b>Північне<br>світло</b></div><div class="ps-row">${['w01', 'w17'].map(id => `<div><img src="${t(id).thumb}" alt=""><span>${t(id).title}</span></div>`).join('')}</div>`;
$('.ps-cat').innerHTML = `<div class="ps-bar"><span>Каталог</span><span>28</span></div><div class="ps-chips"><i>Усі</i><i>Олія</i><i>Акрил</i><i>Розмір</i><i>Ціна</i></div><div class="ps-row">${['w02', 'w10', 'w16', 'w22', 'w13', 'w28'].map(id => `<div><img src="${t(id).thumb}" alt=""><span>${t(id).title} · ${fmt(t(id).price)}</span></div>`).join('')}</div>`;
$('.ps-work').innerHTML = `<div class="ps-bar"><span>←</span><span>♡</span></div><img src="${t('w02').thumb}" alt=""><h5>${t('w02').title}</h5><p>Марта Лунд · Олія · 90 × 120 см</p><p style="color:#14130F;font-weight:600;font-size:15px">${fmt(t('w02').price)}</p><span class="b">Надіслати запит</span>`;
let mobI = 0, mobTimer;
function setMob(i) {
  mobI = i; $('#phoneTrack').style.transform = `translateX(${-i * 100}%)`;
  $$('#mobTabs button').forEach((b, k) => b.classList.toggle('is-on', k === i));
}
$$('#mobTabs button').forEach(b => b.addEventListener('click', () => { setMob(+b.dataset.s); clearInterval(mobTimer); }));
ScrollTrigger.create({ trigger: '.phone', start: 'top 80%', end: 'bottom top',
  onToggle: s => { clearInterval(mobTimer); if (s.isActive) mobTimer = setInterval(() => setMob((mobI + 1) % 3), 3200); } });

/* ---------------- 10 stages ---------------- */
const STAGES = [
  ['Занурення і структура', '1 тиждень', [[1, 2]], 'Карта екранів і технічне завдання — фіксуємо їх у договорі.', ['Сценарії трьох ролей', 'Карта екранів', 'Технічне завдання', 'Відповіді на відкриті питання']],
  ['Дизайн', '2–3 тижні', [[2, 4], [4, 5, 'opt']], 'Ключові екрани для десктопу. Два раунди правок, далі — приймання дизайну.', ['Дизайн-система: шрифти, кольори, сітка', 'Головна, каталог, сторінка роботи', 'Профіль митця і виставки', 'Кабінет митця й адмінка']],
  ['Розробка вітрини', '2 тижні', [[5, 7]], 'Публічна частина, яку бачить покупець, — повністю адаптивна.', ['Головна й виставки', 'Каталог з чотирма фільтрами', 'Сторінка роботи із zoom', 'Медіа-пайплайн і структура під пошук']],
  ['Кабінет митця + адмінка', '3 тижні', [[7, 10]], 'Усе, що працює за лаштунками: акаунти, роботи, оплати, листи.', ['Реєстрація й профіль', 'Завантаження робіт і статуси', 'Запити від покупців', 'Тарифи, автоматична передплата, листи', 'Модерація, митці, експозиція']],
  ['Тестування і запуск', '1 тиждень', [[10, 11]], 'Перевірка на реальних пристроях, наповнення і передача.', ['Тести на телефонах і десктопах', '30 робіт і 10 профілів митців', 'Запуск на вашому домені', 'Доступи й коротка інструкція']],
];
$('#ganttWeeks').innerHTML = Array.from({ length: 10 }, (_, i) => `<span>Т${i + 1}</span>`).join('');
$('#acc').innerHTML = STAGES.map(([name, dur, bars, desc, items], i) => `
  <div class="acc-item ${i === 0 ? 'is-open' : ''}">
    <button class="acc-btn"><span class="acc-name"><em>0${i + 1}</em>${name}</span>
      <span class="acc-bar">${bars.map(([a, b, o]) => `<i class="${o || ''}" style="grid-column:${a}/${b}">${o ? '+1' : dur}</i>`).join('')}</span></button>
    <div class="acc-body"><div><div class="acc-in"><p><b>Результат</b>${desc}</p><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></div></div></div>
  </div>`).join('');
$$('.acc-btn').forEach(b => b.addEventListener('click', () => {
  const it = b.parentElement, open = it.classList.contains('is-open');
  $$('.acc-item').forEach(x => x.classList.remove('is-open'));
  if (!open) it.classList.add('is-open');
  setTimeout(() => ScrollTrigger.refresh(), 650);
}));
ScrollTrigger.create({ trigger: '#acc', start: 'top 75%', once: true, onEnter: () => {
  $('#acc').classList.add('is-on');
  $$('.acc-bar i').forEach((el, i) => { el.style.transitionDelay = i * 0.12 + 's'; });
} });

/* ---------------- 12 price ---------------- */
ScrollTrigger.create({ trigger: '#priceBig', start: 'top 80%', once: true, onEnter: () => {
  const o = { v: 0 };
  gsap.to(o, { v: 5600, duration: 2.2, ease: 'expo.out', onUpdate: () => { $('#priceBig').textContent = '$' + Math.round(o.v).toLocaleString('en-US').replace(',', ' '); } });
} });
ScrollTrigger.create({ trigger: '#pay', start: 'top 85%', once: true, onEnter: () => $('#pay').classList.add('is-on') });

addEventListener('load', () => ScrollTrigger.refresh());
