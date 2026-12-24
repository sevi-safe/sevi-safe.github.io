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
