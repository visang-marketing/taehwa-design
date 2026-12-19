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
const form = $('#form'), ref = $('.ref'), status = $('.status', form), send = $('.send');
const SPACE = { cafe: '카페·음식점', office: '사무실', shop: '매장', beauty: '뷰티·병원', etc: '그 밖의 공간' };
const same = $('.same', form);
const setRef = (name, id) => {
  form.elements.ref.value = name;
  $('span', ref).textContent = name ? `참고 현장: ${name}` : '';
  ref.hidden = !name;
  same.hidden = !name;
  $('input', same).checked = Boolean(name);
  $('i', same).textContent = name;
  if (id) $('img', same).src = `img/${id}-1.webp`;
};
$('button', ref).addEventListener('click', () => setRef(''));
$('.ask').addEventListener('click', () => {
  setRef(data[openId].name, openId);
  view.close();
  $('#contact').scrollIntoView();
  const cat = $(`[data-id="${openId}"]`).closest('li').dataset.cat;
  if (!form.elements.space.value) form.elements.space.value = SPACE[cat];
  goStep(1);
});

/* 단계로 나눠 한 번에 한 가지만 묻는다 */
const steps = $$('.step', form), prog = $('.prog', form);
let step = 1;
const goStep = n => {
  step = n;
  steps.forEach((s, i) => { s.hidden = i !== n - 1; });
  prog.dataset.now = n;
  $('.now', prog).textContent = `${steps.length}단계 중 ${n}단계`;
  status.textContent = '';
  $('h3', steps[n - 1]).focus({ preventScroll: true });
  const top = form.getBoundingClientRect().top;
  if (top < 0 || top > innerHeight * .4) form.scrollIntoView({ block: 'start' });
};
const STEP = { 1: ['space', 'size'], 2: ['mood'], 3: [], 4: ['name', 'phone', 'agree'] };
const passStep = n => {
  const bad = STEP[n].filter(k => !check(k));
  if (bad.length) {
    const el = form.elements[bad[0]];
    (el.length ? [...el].find(x => x.offsetParent) : el).focus();
  }
  return !bad.length;
};
$$('.next', form).forEach(b => b.addEventListener('click', () => { if (passStep(step)) goStep(step + 1); }));
$$('.prev', form).forEach(b => b.addEventListener('click', () => goStep(step - 1)));
// 스타일은 하나만 고르면 되니, 손가락이나 마우스로 누르면 '다음'을 찾아 내려가지 않아도 넘어간다. 키보드로 고를 때는 그대로 둔다.
$('.moods', form).addEventListener('click', e => {
  if (e.detail) setTimeout(() => { if (step === 2 && form.elements.mood.value) goStep(3); }, 280);
});

/* 공간 사진: 휴대폰에서 크기를 줄여 보낸다. 다시 그리면서 촬영 위치 정보도 지워진다 */
const MAX = 3, pick = $('#pic'), pics = [], picErr = $('#e-pic');
let working = Promise.resolve();
const shrink = async file => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .8);
  } finally {
    URL.revokeObjectURL(url);
  }
};
const drawPics = () => {
  $('.pics', form).replaceChildren(...pics.map((src, i) => {
    const li = document.createElement('li'), off = Object.assign(document.createElement('button'), { type: 'button', textContent: '지우기' });
    off.setAttribute('aria-label', `사진 ${i + 1} 지우기`);
    off.addEventListener('click', () => { pics.splice(i, 1); picErr.textContent = ''; drawPics(); pick.focus(); });
    li.append(Object.assign(new Image(), { src, alt: `담은 공간 사진 ${i + 1}` }), off);
    return li;
  }));
  $('.add', form).hidden = pics.length >= MAX;
  $('#t-pic').textContent = pics.length ? '사진 더 담기' : '사진 찍기 또는 고르기';
  $('.next', pick.closest('.step')).textContent = pics.length ? '다음' : '사진 없이 다음';
};
pick.addEventListener('change', () => {
  const files = [...pick.files];
  pick.value = '';
  picErr.textContent = '';
  working = working.then(async () => {
    const room = MAX - pics.length;
    let failed = 0;
    for (const f of files.slice(0, room)) {
      try { pics.push(await shrink(f)); } catch { failed++; }
    }
    if (failed) picErr.textContent = '읽을 수 없는 사진이 있습니다. 다른 사진을 골라주시거나, 신청한 뒤 카톡으로 보내주세요.';
    else if (files.length > room) picErr.textContent = '3장까지만 담았습니다.';
    drawPics();
  });
});

const phone = form.elements.phone;
phone.addEventListener('input', () => {
  const d = phone.value.replace(/\D/g, '').slice(0, 11);
  if (d.startsWith('010')) phone.value = [d.slice(0, 3), d.slice(3, 7), d.slice(7)].filter(Boolean).join('-');
});
const checks = {
  space: el => el.value ? '' : '업종을 하나 골라주세요.',
  size: el => el.value ? '' : '평수를 하나 골라주세요. 모르시면 ‘아직 몰라요’를 누르세요.',
  mood: el => el.value ? '' : '스타일을 하나 골라주세요. 고르기 어려우시면 ‘추천받기’를 누르세요.',
  name: el => el.value.trim() ? '' : '이름을 적어주세요.',
  phone: el => /^0\d{8,10}$/.test(el.value.replace(/\D/g, '')) ? '' : '연락받을 번호를 끝까지 적어주세요. 예: 010-1234-5678',
  agree: el => el.checked ? '' : '동의해 주셔야 연락드릴 수 있습니다.'
};
const check = k => {
  const el = form.elements[k], msg = checks[k](el);
  $(`#e-${k}`).textContent = msg;
  if (!el.length) el.setAttribute('aria-invalid', Boolean(msg));
  return !msg;
};
// 칸을 벗어날 때 안내문이 생기거나 사라지면 화면이 밀려 다음 터치가 빗나간다. 그래서 입력하는 동안에만 지운다.
Object.keys(checks).forEach(k => {
  const el = form.elements[k];
  (el.length ? [...el] : [el]).forEach(x => x.addEventListener('input', () => {
    if ($(`#e-${k}`).textContent && !checks[k](el)) check(k);
  }));
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  status.textContent = '';
  if (!passStep(step)) return;
  if (step < steps.length) return goStep(step + 1);
  if (!window.FORM_URL) {
    status.textContent = '아직 문의 접수가 연결되지 않았습니다. 010-9980-0041로 전화 주시면 바로 상담해 드립니다.';
    return;
  }
  const body = new URLSearchParams(new FormData(form));
  body.set('from', new URLSearchParams(location.search).get('utm_source') || document.referrer || '직접 방문');
  send.disabled = true;
  send.textContent = '보내는 중입니다';
  // 응답이 끝내 오지 않으면 '보내는 중'에 갇히지 않게 1분 뒤 멈추고 전화번호를 안내한다
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 60000);
  try {
    await working;
    pics.forEach((src, i) => body.set(`photo${i + 1}`, src.split(',')[1].replaceAll('+', '-').replaceAll('/', '_')));
    const res = await fetch(window.FORM_URL, { method: 'POST', body, signal: stop.signal });
    if (!(await res.json()).ok) throw new Error('rejected');
    const done = $('.done');
    const call = form.elements.call.value;
    $('.d-call', done).textContent = call === '문자 먼저'
      ? '영업일 기준 24시간 안에 문자로 먼저 연락드립니다.'
      : `시안 방향을 정하려고 ${call === '언제든' ? '' : call + '에 '}짧게 전화드립니다. 영업일 기준 24시간 안에 연락드립니다.`;
    $('.d-pic', done).textContent = pics.length
      ? `보내주신 사진 ${pics.length}장으로 시안을 만들어 예상 견적 범위와 함께 보내드립니다.`
      : '공간 사진을 카톡으로 보내주시면 그 사진에 시안을 입혀 보내드립니다.';
    $('.d-kakao', done).hidden = pics.length > 0;
    form.hidden = true;
    done.hidden = false;
    done.focus();
  } catch {
    status.textContent = '전송이 되지 않았습니다. 적으신 내용은 그대로 있으니 다시 눌러주시거나 010-9980-0041로 전화 주세요.';
  } finally {
    clearTimeout(late);
    send.disabled = false;
    send.textContent = '무료 시안 받기';
  }
});

/* 접수 주소가 없으면 폼 대신 전화·카톡만 보여 준다 */
if (!window.FORM_URL) {
  $('#contact').classList.add('noform');
  $('#contact h2').textContent = '견적 문의';
  $('#contact .big').textContent = '전화나 카톡으로 편하게 문의해 주세요.';
}

/* 문의 칸이 보이면 하단 버튼을 숨겨 입력을 가리지 않게 */
new IntersectionObserver(([e]) => $('.dock').classList.toggle('off', e.isIntersecting), { rootMargin: '0px 0px -25% 0px' }).observe($('#contact'));
