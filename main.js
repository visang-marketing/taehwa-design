const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 첫 화면: 도면 → 3D 시안 → 완공 사진 → 다른 현장들 */
if (!calm) {
  const MOVE = 'cubic-bezier(.33,0,.12,1)', OUT = 'cubic-bezier(.22,1,.36,1)', PUSH = 'cubic-bezier(.55,0,.9,.4)';
  const hero = $('.hero'), plan = $('.plan'), render = $('.render'), draw = $('.plan svg'), scan = $('.scan'), bloom = $('.bloom');
  const shots = $$('.shots img'), capB = $('.cap b'), capS = $('.cap span'), pause = $('.pause');
  const anims = new Set();
  const go = (el, frames, opt) => {
    const a = el.animate(frames, { fill: 'both', ...opt });
    anims.add(a);
    return a;
  };
  const label = (b, s = '') => { capB.textContent = b; capS.textContent = s; };
  const word = (el, delay) => go(el, [
    { opacity: 0, filter: 'blur(10px)', transform: 'translateY(26px)' },
    { opacity: 1, filter: 'blur(0)', transform: 'none' }
  ], { duration: 700, delay, easing: OUT });

  let stopped = false, visible = true, left = 0, since = 0, timer, next;
  const running = () => !stopped && visible && !document.hidden;
  const arm = () => { clearTimeout(timer); since = performance.now(); timer = setTimeout(() => next(), left); };
  const wait = (ms, fn) => { left = ms; next = fn; if (running()) arm(); };
  let wasRunning = true;
  const sync = () => {
    const on = running();
    if (on === wasRunning) return;
    wasRunning = on;
    anims.forEach(a => { if (a.playState !== 'finished') on ? a.play() : a.pause(); });
    if (on) arm(); else { clearTimeout(timer); left = Math.max(0, left - (performance.now() - since)); }
  };

  const drift = el => go(el, [{ scale: 1.05 }, { scale: 1 }], { duration: 5200, easing: OUT });
  let cur = 0, z = 1;
  const cycle = () => {
    const from = shots[cur], to = shots[cur = (cur + 1) % shots.length];
    const show = () => {
      label('완공', to.dataset.cap);
      to.style.zIndex = ++z;
      to.style.visibility = 'visible';
      go(to, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1100, easing: MOVE });
      go(from, [{ translate: '0 0' }, { translate: '-7% 0' }], { duration: 1100, easing: MOVE, fill: 'none' });
      drift(to);
      wait(3600, cycle);
    };
    if (!to.src) to.src = to.dataset.src;
    to.decode().then(show, () => wait(200, cycle));
  };

  const intro = () => {
    plan.style.visibility = 'visible';
    shots[0].style.visibility = 'hidden';
    label('도면');
    $$('path,ellipse', draw).forEach((p, i) => {
      p.setAttribute('pathLength', 1);
      go(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 950, delay: 150 + i * 42, easing: MOVE });
    });
    go(render, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1000, delay: 1900, easing: MOVE });
    go(scan, [{ opacity: 0, transform: 'none', offset: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .9 }, { opacity: 0, transform: `translateY(-${plan.offsetHeight}px)` }], { duration: 1000, delay: 1900, easing: MOVE });
    go(draw, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 2400 });
    word($('.w.a'), 500);
    word($('.w.b'), 4150);
    wait(2300, () => {
      label('3D 시안', '광고·콘텐츠 기업 오피스');
      go(plan, [{ scale: 1, filter: 'blur(0)' }, { scale: 3.2, filter: 'blur(7px)' }], { duration: 800, delay: 1150, easing: PUSH });
      go(bloom, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: .85, transform: 'scale(.8)', offset: .5 }, { opacity: 0, transform: 'scale(1)' }], { duration: 900, delay: 1500, easing: 'ease-in-out' });
      wait(1900, () => {
        plan.style.visibility = 'hidden';
        shots[0].style.visibility = 'visible';
        label('완공', shots[0].dataset.cap);
        drift(shots[0]);
        wait(3800, cycle);
      });
    });
  };

  pause.addEventListener('click', () => {
    stopped = !stopped;
    pause.setAttribute('aria-pressed', stopped);
    pause.setAttribute('aria-label', stopped ? '움직임 다시 보기' : '움직임 멈추기');
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(hero);
  render.decode().then(intro, () => wait(3000, cycle));
}

/* 포트폴리오 고르기 */
const grid = $('.grid'), more = $('.more');
$('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const f = b.dataset.filter;
  $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
  grid.dataset.filter = f;
  $$('.card').forEach(c => { c.hidden = f !== 'all' && c.dataset.cat !== f; });
  more.hidden = f !== 'all' || grid.classList.contains('open');
});
more.addEventListener('click', () => {
  grid.classList.add('open');
  more.hidden = true;
  $('.extra button').focus({ preventScroll: true });
});

/* 사진 크게 보기 */
const data = JSON.parse($('#data').textContent);
const view = $('#view'), reel = $('.reel'), count = $('.ct');
let total = 1, openId = '', meta = '', caps = [];
const at = () => Math.round(reel.scrollLeft / reel.clientWidth);
const tick = () => {
  count.textContent = `${at() + 1} / ${total}`;
  $('header p', view).textContent = [caps[at()], meta].filter(Boolean).join(' · ');
};
const slide = d => reel.scrollTo({ left: Math.min(total - 1, Math.max(0, at() + d)) * reel.clientWidth, behavior: calm ? 'auto' : 'smooth' });
const openView = (name, info, srcs, labels = []) => {
  $('#v-name').textContent = name;
  meta = info;
  caps = labels;
  reel.replaceChildren(...srcs.map((s, i) => Object.assign(new Image(), { loading: i > 1 ? 'lazy' : 'eager', src: s, alt: `${name} 사진 ${i + 1}` })));
  total = srcs.length;
  $('.nav', view).hidden = total < 2;
  document.documentElement.style.overflow = 'hidden';
  view.showModal();
  reel.scrollLeft = 0;
  tick();
};
grid.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  openId = b.dataset.id;
  const p = data[openId];
  $('.act', view).hidden = false;
  $('.post', view).hidden = !p.post;
  $('.post', view).href = `https://blog.naver.com/${p.post}`;
  openView(p.name, p.meta, Array.from({ length: p.n }, (_, i) => `img/${openId}-${i + 1}.webp`), p.caps);
});
$('.certs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  $('.act', view).hidden = true;
  openView(b.dataset.name, b.dataset.note + (innerWidth < 900 ? ' · 누르면 확대' : ''), [`img/${b.dataset.cert}.webp`]);
  view.classList.add('doc');
});
reel.addEventListener('click', () => { if (view.classList.contains('doc')) view.classList.toggle('zoom'); });
reel.addEventListener('scroll', tick, { passive: true });
$('.pv').addEventListener('click', () => slide(-1));
$('.nx').addEventListener('click', () => slide(1));
view.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); slide(e.key === 'ArrowLeft' ? -1 : 1); }
});
$('.x').addEventListener('click', () => view.close());
view.addEventListener('close', () => { view.classList.remove('doc', 'zoom'); document.documentElement.style.overflow = ''; });

/* 공사 전후 */
$('.ba input').addEventListener('input', e => $('.ba-box').style.setProperty('--x', e.target.value + '%'));

/* 문의 폼 */
const form = $('#form'), ref = $('.ref'), status = $('.status'), send = $('.send');
const setRef = name => {
  form.elements.ref.value = name;
  $('span', ref).textContent = name ? `참고 현장: ${name}` : '';
  ref.hidden = !name;
};
$('button', ref).addEventListener('click', () => setRef(''));
$('.ask').addEventListener('click', () => {
  setRef(data[openId].name);
  view.close();
  $('#contact').scrollIntoView();
  form.elements.name.focus({ preventScroll: true });
});

const phone = form.elements.phone;
phone.addEventListener('input', () => {
  const d = phone.value.replace(/\D/g, '').slice(0, 11);
  if (d.startsWith('010')) phone.value = [d.slice(0, 3), d.slice(3, 7), d.slice(7)].filter(Boolean).join('-');
});
const checks = {
  name: el => el.value.trim() ? '' : '이름을 적어주세요.',
  phone: el => /^0\d{8,10}$/.test(el.value.replace(/\D/g, '')) ? '' : '연락받을 번호를 끝까지 적어주세요. 예: 010-1234-5678',
  agree: el => el.checked ? '' : '동의해 주셔야 연락드릴 수 있습니다.'
};
const check = k => {
  const el = form.elements[k], msg = checks[k](el);
  $(`#e-${k}`).textContent = msg;
  el.setAttribute('aria-invalid', Boolean(msg));
  return !msg;
};
// 칸을 벗어날 때 안내문이 생기거나 사라지면 화면이 밀려 다음 터치가 빗나간다. 그래서 입력하는 동안에만 지운다.
Object.keys(checks).forEach(k => form.elements[k].addEventListener('input', e => {
  if (e.target.getAttribute('aria-invalid') === 'true' && !checks[k](e.target)) check(k);
}));

form.addEventListener('submit', async e => {
  e.preventDefault();
  status.textContent = '';
  const bad = Object.keys(checks).filter(k => !check(k));
  if (bad.length) return form.elements[bad[0]].focus();
  if (!window.FORM_URL) {
    status.textContent = '아직 문의 접수가 연결되지 않았습니다. 010-9980-0041로 전화 주시면 바로 상담해 드립니다.';
    return;
  }
  const body = new URLSearchParams(new FormData(form));
  body.set('from', new URLSearchParams(location.search).get('utm_source') || document.referrer || '직접 방문');
  send.disabled = true;
  send.textContent = '보내는 중입니다';
  try {
    const res = await fetch(window.FORM_URL, { method: 'POST', body });
    if (!(await res.json()).ok) throw new Error('rejected');
    const done = $('.done');
    $('span', done).textContent = { 전화: '전화로', 문자: '문자로', 카카오톡: '카카오톡으로' }[form.elements.reply.value];
    form.hidden = true;
    done.hidden = false;
    done.focus();
  } catch {
    status.textContent = '전송이 되지 않았습니다. 적으신 내용은 그대로 있으니 다시 눌러주시거나 010-9980-0041로 전화 주세요.';
  } finally {
    send.disabled = false;
    send.textContent = '견적 문의 보내기';
  }
});

/* 접수 주소가 없으면 폼 대신 전화·카톡만 보여 준다 */
if (!window.FORM_URL) {
  $('#contact').classList.add('noform');
  $('#contact .big').textContent = '전화나 카톡으로 편하게 문의해 주세요.';
}

/* 문의 칸이 보이면 하단 버튼을 숨겨 입력을 가리지 않게 */
new IntersectionObserver(([e]) => $('.dock').classList.toggle('off', e.isIntersecting), { rootMargin: '0px 0px -25% 0px' }).observe($('#contact'));
