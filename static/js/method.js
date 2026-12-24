/* Method figure. Choosing a case plays its clip, draws the gripper path in step with it, and updates the panels above.
   The path of each clip is stored in index.html: evenly timed points, green up to data-split, purple after it. */
(() => {
  'use strict';
  const fig = document.getElementById('methodFigure');
  if (!fig) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = 900;                                  // pause on the finished path, ms
  let current = 0, visible = false, touched = false, timer = 0, frame = 0;

  const cards = [...fig.querySelectorAll('.mf-case')].map(el => {
    const svg = el.querySelector('.mf-photo svg');
    const read = c => { const l = svg.querySelector(`.${c}:not(.halo)`); return l ? l.getAttribute('points').split(' ').map(p => p.split(',').map(Number)) : []; };
    const go = read('go'), split = go.length - 1;
    return {
      el, split, pts: go.concat(read('back')), video: el.querySelector('video'), head: svg.querySelector('.head'),
      flag: svg.dataset.flag === '' ? 2 : +svg.dataset.flag,
      go: [...svg.querySelectorAll('.go')], back: [...svg.querySelectorAll('.back')],
    };
  });

  // Draw the path up to u (0 to 1 of the clip).
  const draw = (c, u) => {
    const k = Math.min(1, Math.max(0, u)) * (c.pts.length - 1), i = Math.floor(k), a = c.pts[i], b = c.pts[Math.min(i + 1, c.pts.length - 1)];
    const tip = [0, 1].map(j => +(a[j] + (b[j] - a[j]) * (k - i)).toFixed(1));
    const text = p => p.map(q => q.join()).join(' ');
    const recovering = c.back.length > 0 && k > c.split;
    c.go.forEach(l => l.setAttribute('points', text(recovering ? c.pts.slice(0, c.split + 1) : [...c.pts.slice(0, i + 1), tip])));
    c.back.forEach(l => l.setAttribute('points', recovering ? text([...c.pts.slice(c.split, i + 1), tip]) : ''));
    c.head.setAttribute('cx', tip[0]);
    c.head.setAttribute('cy', tip[1]);
    c.el.classList.toggle('flagged', u >= c.flag);
    c.el.classList.toggle('recovering', recovering);
  };
  const follow = () => {
    const c = cards[current], v = c.video;
    if (v.duration) draw(c, v.currentTime / v.duration);
    frame = v.paused ? 0 : requestAnimationFrame(follow);
  };
  const halt = () => { clearTimeout(timer); cancelAnimationFrame(frame); timer = frame = 0; cards[current].video.pause(); };
  const play = () => {
    const c = cards[current];
    const p = c.video.play();
    if (p) p.then(() => { if (!frame) follow(); }).catch(() => { if (cards[current] === c && visible) draw(c, 1); });
  };
  const show = i => {
    halt();
    const old = cards[current];
    if (old.video.currentTime) old.video.currentTime = 0;
    draw(old, 1);                                    // a resting card shows its whole path
    current = i;
    fig.dataset.case = i;
    cards.forEach((c, k) => { c.el.classList.toggle('on', k === i); c.el.setAttribute('aria-pressed', k === i); });
    if (!visible || (calm && !touched)) return;
    draw(cards[i], 0);
    play();
  };
  const pick = i => { const again = touched && i === current; touched = true; if (!again) show(i); };   // the reader takes over from the slideshow

  cards.forEach((c, i) => {
    draw(c, 1);
    c.el.addEventListener('click', () => pick(i));
    c.el.addEventListener('focus', () => { if (c.el.matches(':focus-visible')) pick(i); });
    c.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); });
    c.video.addEventListener('ended', () => {
      draw(c, 1);
      if (!calm) timer = setTimeout(() => show(touched ? i : (i + 1) % cards.length), HOLD);
    });
  });

  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === visible) return;
    visible = e.isIntersecting;
    if (!visible) halt();
    else if (!calm) { if (cards[current].video.ended) show(current); else play(); }
  }, { threshold: 0.3 }).observe(fig);
})();
