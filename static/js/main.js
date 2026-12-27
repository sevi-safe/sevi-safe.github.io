/* SEVI project page interactions. No dependencies, no build step. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const play = v => { const p = v.play(); if (p) p.catch(() => {}); };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* ---------- Play videos only while they are on screen ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vids = $$('video[data-autoplay]');
  const visible = new Set();
  // Hidden panels and unselected coverage clips never play.
  const eligible = v => visible.has(v) && !v.dataset.userPaused && getComputedStyle(v).visibility !== 'hidden';
  const refresh = () => vids.forEach(v => { if (eligible(v)) { if (v.paused) play(v); } else if (!v.paused) v.pause(); });

  vids.forEach(v => {
    if (v.dataset.rate) {
      const setRate = () => { v.playbackRate = +v.dataset.rate; };
      setRate();
      v.addEventListener('loadedmetadata', setRate);
      v.addEventListener('play', setRate);
    }
    if (calm) v.dataset.userPaused = '1';           // reduced motion: nothing plays until asked
  });
  const io = new IntersectionObserver(es => {
    es.forEach(e => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    refresh();
  }, { rootMargin: '100px 0px', threshold: 0.01 });
  vids.forEach(v => io.observe(v));

  /* ---------- Player bar over every video: play, seek, time, sound (main video only). No full screen: the clips are 1080p or smaller ---------- */
  const fmt = t => { t = isFinite(t) ? t : 0; return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  $$('.player').forEach(box => {
    const list = $$('video', box), cur = () => list.find(v => v.classList.contains('on')) || list[0];
    const bar = document.createElement('div');
    bar.className = 'vbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Video controls');
    bar.innerHTML = `<button type="button" class="b-play">${icon('<path class="i-play" d="M8 5v14l11-7z"/><path class="i-pause" d="M6 5h4v14H6zM14 5h4v14h-4z"/>')}</button>
      <div class="seek" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100"></div>
      <span class="time" aria-hidden="true"></span>
      ${box.classList.contains('hero-video') ? `<button type="button" class="b-mute">${icon('<path d="M3 9v6h4l5 5V4L7 9z"/><path class="i-on wave" d="M15.5 8a4.5 4.5 0 0 1 0 8M18 5a8 8 0 0 1 0 14"/><path class="i-off wave" d="M4 20 20 4"/>')}</button>` : ''}`;
    box.append(bar);
    const playBtn = $('.b-play', bar), seekBar = $('.seek', bar), time = $('.time', bar), mute = $('.b-mute', bar);
    const sync = () => {
      const v = cur(), p = v.duration ? v.currentTime / v.duration * 100 : 0;
      bar.classList.toggle('playing', !v.paused); playBtn.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
      if (mute) { mute.classList.toggle('on', !v.muted); mute.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute'); }
      seekBar.style.setProperty('--p', p + '%'); seekBar.setAttribute('aria-valuenow', Math.round(p));
      seekBar.setAttribute('aria-valuetext', fmt(v.currentTime) + ' of ' + fmt(v.duration));
      time.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration);
    };
    const toggle = () => {
      const v = cur(), pause = !v.paused;
      list.forEach(o => { if (pause) o.dataset.userPaused = '1'; else delete o.dataset.userPaused; });
      if (pause) v.pause(); else play(v);
    };
    const jump = t => { const v = cur(); if (v.duration) { v.currentTime = clamp(t, 0, v.duration - 0.05); sync(); } };
    const seek = e => { const r = seekBar.getBoundingClientRect(); jump((e.clientX - r.left) / r.width * cur().duration); };
    // Touch screens have no hover: the first tap shows the bar for 3 s, a tap while it is up plays or pauses.
    let timer = 0, touch = false, wasUp = false;
    const show = () => { box.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => box.classList.remove('show'), 3000); };
    box.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; wasUp = box.classList.contains('show'); if (touch) show(); });
    box.addEventListener('pointermove', e => { if (touch && e.buttons) show(); });
    playBtn.addEventListener('click', toggle);
    list.forEach(v => {
      v.setAttribute('controlslist', 'nofullscreen');
      v.addEventListener('click', () => { if (!touch || wasUp) toggle(); });
      ['play', 'pause', 'volumechange', 'loadedmetadata', 'timeupdate', 'seeked'].forEach(n => v.addEventListener(n, () => { if (v === cur()) sync(); }));
    });
    if (mute) mute.addEventListener('click', () => { cur().muted = !cur().muted; });
    seekBar.addEventListener('pointerdown', e => { seekBar.setPointerCapture(e.pointerId); seek(e); });
    seekBar.addEventListener('pointermove', e => { if (seekBar.hasPointerCapture(e.pointerId)) seek(e); });
    seekBar.addEventListener('keydown', e => {
      const v = cur(), t = { ArrowLeft: v.currentTime - 3, ArrowRight: v.currentTime + 3, Home: 0, End: v.duration }[e.key];
      if (t !== undefined) { jump(t); e.preventDefault(); }
    });
    sync();
  });

  /* ---------- Button groups ---------- */
  const group = (buttons, onPick) => buttons.forEach((b, i) => b.addEventListener('click', () => {
    buttons.forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); });
    onPick(b, i);
  }));

  /* ---------- Results and analysis tabs (charts live in charts.js) ---------- */
  (() => {
    ['#resultsPanel', '#analysisPanel'].forEach(id => {
      const panel = $(id), views = $$('.analysis-view', panel);
      group($$('.tabs button', panel), (_, i) => views.forEach((v, k) => v.classList.toggle('on', k === i)));
    });
    group($$('button', $('#speedToggle')), b => window.SEVI_CHARTS.speed(b.dataset.key));
  })();

  /* ---------- Training-coverage slider ---------- */
  (() => {
    const clips = $$('.coverage-stage video'), range = $('#coverageRange');
    const LEVELS = [
      ['10%', 'Far above the threshold: every step would trigger recovery.'],
      ['50%', 'Starts below the threshold, then crosses it as the robot nears failure.'],
      ['100%', 'Well supported by data: stays near or below the threshold.']
    ];
    let cur = 0, frame = 0;
    // The clips advance 10 steps per second. Keep the chart in step with the picture.
    const chart = window.SEVI_CHARTS.coverage, sync = () => chart.set(cur, clips[cur].currentTime * 10);
    const follow = () => { frame = 0; sync(); if (!clips[cur].paused) frame = requestAnimationFrame(follow); };
    clips.forEach(c => ['play', 'seeked', 'timeupdate'].forEach(n => c.addEventListener(n, () => { if (!frame) follow(); })));
    chart.seek(step => { const c = clips[cur]; if (c.duration) { c.currentTime = Math.min(step / 10, c.duration - 0.05); sync(); } });
    const show = () => {
      const i = +range.value, t = clips[cur].currentTime;
      if (i !== cur && clips[i].readyState) clips[i].currentTime = Math.min(t, (clips[i].duration || 9) - 0.1);
      cur = i;
      clips.forEach((c, k) => c.classList.toggle('on', k === i));
      $('#coverageOut').textContent = LEVELS[i][0];
      $('#coverageNote').textContent = LEVELS[i][1];
      range.setAttribute('aria-valuetext', LEVELS[i][0]);
      range.style.setProperty('--fill', i * 50 + '%');
      sync();
      refresh();
    };
    range.addEventListener('input', show);
    show();
  })();

  /* ---------- Simulation tasks: two clips in step, with the live log values above them ---------- */
  (() => {
    const DATA = window.SEVI_SIM, panel = $('#simPanel'), examples = $$('#simExamples button'), trained = $$('.sim-trained video');
    const sides = $$('.sim-side', panel).map(el => ({ el, mode: el.dataset.mode, video: $('video', el), state: $('.sim-state', el), bar: $('.sim-bar i', el), result: $('.sim-result', el) }));
    const main = sides.find(s => s.mode === 'on').video, other = sides.find(s => s.mode === 'off').video;
    const STATES = [['Task policy in control', 'task'], ['Recovery policy in control', 'rec'], ['Alarm, but SEVI is off', 'bad']];
    const file = (kind, name) => kind === 'video' ? `static/videos/sim/${name}.mp4?v=1` : `static/images/sim/${name}.jpg?v=1`;
    let task, frame = 0;

    const draw = () => {
      const t = main.currentTime + 0.001, k = Math.max(0, task.examples.findLastIndex(e => t >= e.t)), ex = task.examples[k], m = task.meter;
      examples.forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-pressed', i === k); });
      sides.forEach(s => {
        const log = ex[s.mode], at = t - ex.t, i = log.steps.findLastIndex(p => at >= p[0]), step = log.steps[Math.max(0, i)], over = at >= log.end;
        const [text, kind] = STATES[over ? 0 : i < 0 ? 0 : step[2]];
        s.state.textContent = over ? 'Attempt over' : text;
        s.el.dataset.state = over ? 'over' : kind;
        s.bar.style.width = (i < 0 ? 0 : Math.min(1, step[1] / m.max) * 100) + '%';
        s.bar.classList.toggle('high', i >= 0 && step[1] >= m.limit);
        s.result.hidden = !over; s.result.textContent = log.text;
      });
    };
    const align = far => { if (other.readyState && !other.seeking && Math.abs(other.currentTime - main.currentTime) > far) other.currentTime = main.currentTime; };
    const follow = () => {
      frame = 0; draw();
      if (main.paused) return;
      align(0.12);
      if (other.paused && !main.seeking) play(other);
      frame = requestAnimationFrame(follow);
    };
    const wake = () => { if (!frame) follow(); };
    ['play', 'timeupdate'].forEach(n => main.addEventListener(n, wake));
    main.addEventListener('pause', () => { other.pause(); align(0.02); draw(); });
    ['seeked', 'loadeddata'].forEach(n => main.addEventListener(n, () => { align(0.02); wake(); }));
    other.addEventListener('loadeddata', () => align(0.02));

    const load = (v, name, label) => { v.poster = file('image', name); v.src = file('video', name); v.setAttribute('aria-label', label); };
    const show = b => {
      const key = b.dataset.key, name = b.firstChild.textContent;
      task = DATA[key];
      load(main, key + '_on', name + ' with SEVI on'); load(other, key + '_off', name + ' with SEVI off');
      trained.forEach((v, i) => load(v, `${key}_trained_${i + 1}`, `${name}, successful attempt ${i + 1}`));
      const m = task.meter;
      $$('.sim-label', panel).forEach(e => { e.textContent = m.label; });
      $$('.sim-limit', panel).forEach(e => { e.textContent = m.text; });
      $$('.sim-bar b', panel).forEach(e => { e.style.left = m.limit / m.max * 100 + '%'; });
      draw(); refresh();
    };
    examples.forEach((b, i) => b.addEventListener('click', () => { main.currentTime = task.examples[i].t; draw(); }));
    const tabs = $$('.tabs button', panel);
    group(tabs, show);
    show(tabs[0]);
  })();

  /* ---------- Copy BibTeX ---------- */
  $('#copyBibtex').addEventListener('click', async ev => {
    const b = ev.currentTarget;
    try {
      await navigator.clipboard.writeText($('#bibtexCode').textContent);
      b.textContent = 'Copied'; b.classList.add('copied');
    } catch { b.textContent = 'Select + copy'; }
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('copied'); }, 1800);
  });
})();
