gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* smooth scroll */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const go = target => lenis ? lenis.scrollTo(target, { offset: -20 }) : $(target).scrollIntoView({ behavior: 'smooth' });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (id.length > 1 && $(id)) { e.preventDefault(); go(id); }
}));
$$('[data-order]').forEach(b => b.addEventListener('click', () => {
  go('#contact');
  setTimeout(() => $('#form [name=phone]').focus({ preventScroll: true }), 900);
}));

/* nav hides on scroll down */
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  $('#nav').classList.toggle('hide', y > lastY && y > 300);
  lastY = y;
}, { passive: true });

/* ---------- film: frames scrubbed by scroll ---------- */
const canvas = $('#film'), ctx = canvas.getContext('2d');
const F = window.FILM || { count: 0 };
const frames = [];
let cur = -1;
const poster = new Image();
poster.src = 'img/hero.jpg';

function size() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  draw(cur < 0 ? 0 : cur, true);
}
function cover(img) {
  const cw = canvas.width, ch = canvas.height;
  const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  // кадр зеркалим: грузчики уходят вправо, текст слева их не закрывает.
  // на телефоне держим их в кадре, сдвигая фокус вправо
  const X = (cw - w) * (innerWidth < 820 ? 0.62 : 0.5);
  ctx.setTransform(-1, 0, 0, 1, cw, 0);
  ctx.drawImage(img, cw - X - w, (ch - h) / 2, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function draw(i, force) {
  if (i === cur && !force) return;
  // ближайший уже загруженный кадр, иначе постер
  for (let k = i; k >= 0; k--) {
    const im = frames[k];
    if (im && im.complete && im.naturalWidth) { cur = i; return cover(im); }
  }
  if (poster.complete && poster.naturalWidth) cover(poster);
}
poster.onload = () => draw(0, true);
for (let i = 0; i < F.count; i++) {
  const im = new Image();
  im.src = `film/${String(i + 1).padStart(4, '0')}.jpg`;
  if (i === 0) im.onload = () => draw(0, true);
  frames.push(im);
}
addEventListener('resize', size);
size();

const film = { f: 0 };
const tl = gsap.timeline({
  scrollTrigger: { trigger: '#walk', start: 'top top', end: 'bottom bottom', scrub: reduce ? true : 0.6 }
});
if (F.count) tl.to(film, { f: F.count - 1, ease: 'none', duration: 1, onUpdate: () => draw(Math.round(film.f)) }, 0);
tl.to('#filmBar', { scaleY: 1, ease: 'none', duration: 1 }, 0);
tl.to('.cap-hero', { autoAlpha: 0, y: -60, duration: 0.08 }, 0.1);
const caps = $$('.cap-step');
caps.forEach((c, i) => {
  const at = 0.22 + i * 0.25;
  tl.fromTo(c, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.07 }, at);
  tl.fromTo($('.bignum', c), { yPercent: 30 }, { yPercent: -10, duration: 0.2, ease: 'none' }, at);
  if (i < caps.length - 1) tl.to(c, { autoAlpha: 0, y: -60, duration: 0.06 }, at + 0.17);
});

/* hero intro */
if (!reduce) {
  gsap.from('.cap-hero .ln > span', { yPercent: 115, duration: 1.1, stagger: 0.09, ease: 'expo.out', delay: 0.15 });
  gsap.from('.cap-hero .kicker, .cap-hero .facts li, .cap-hero .hero-cta', { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out', delay: 0.5 });
}

/* reveals */
$$('.reveal').forEach(el => gsap.from(el, {
  y: 70, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
  scrollTrigger: { trigger: el, start: 'top 85%' }
}));
gsap.utils.toArray('.tile, .rev, .price-list li, .calc-box, .form').forEach(el => gsap.from(el, {
  y: 50, autoAlpha: 0, duration: 0.9, ease: 'power3.out',
  scrollTrigger: { trigger: el, start: 'top 90%' }
}));

/* counters */
$$('.count').forEach(el => {
  const to = +el.dataset.to, o = { v: 0 };
  ScrollTrigger.create({
    trigger: el, start: 'top 90%', once: true,
    onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v).toLocaleString('ru-RU') })
  });
});

/* services: horizontal rail on desktop */
gsap.matchMedia().add('(min-width: 821px)', () => {
  const rail = $('#rail');
  const dist = () => rail.scrollWidth - innerWidth;
  gsap.to(rail, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.services-pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true }
  });
});

/* calculator: 300 ₽/ч за грузчика, Газель с водителем +450 ₽/ч (Газель + грузчик = 750) */
const men = $('#men'), hours = $('#hours'), total = $('#total');
const shown = { v: 1800 };
function calc() {
  const car = +$('input[name=car]:checked').value;
  const sum = men.value * hours.value * 300 + car * hours.value;
  $('#oMen').textContent = men.value;
  $('#oHours').textContent = hours.value;
  [men, hours].forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
  gsap.to(shown, { v: sum, duration: 0.5, ease: 'power2.out', onUpdate: () => total.textContent = Math.round(shown.v).toLocaleString('ru-RU') });
}
$$('#calc input').forEach(i => i.addEventListener('input', calc));
calc();

/* form: без бэкенда, только подтверждение */
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  $('.form-ok').hidden = false;
  e.target.querySelector('button').disabled = true;
});

addEventListener('load', () => ScrollTrigger.refresh());
