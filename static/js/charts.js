/* Charts for the SEVI page: plain SVG, redrawn at the width of their container. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const D = window.SEVI_DATA;
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // One color per method, the same in every chart.
  const COLOR = {
    'SERL': '#E07B39', 'SAC': '#8664b8', 'SAC-C': '#C2923A', 'SQRL': '#4f86c6',
    'SEVI w/o uncertainty': '#b5569a', 'SEVI': '#3f8f4f',
    'MC Dropout': '#C2923A', 'Ensemble': '#8664b8',
    'Risk only': '#b5569a', 'Uncertainty only': '#7a8fd0', 'Risk + uncertainty': '#3f8f4f'
  };

  /* ---------- Small helpers ---------- */
  const el = (n, a = {}, t) => {
    const e = document.createElementNS(NS, n);
    for (const k in a) e.setAttribute(k, a[k]);
    if (t != null) e.textContent = t;
    return e;
  };
  const html = (n, t, c) => { const e = document.createElement(n); if (t != null) e.textContent = t; if (c) e.className = c; return e; };
  // Draw when the host first gets a width, and again whenever that width changes.
  const mount = (host, draw) => {
    let last = 0;
    const go = force => { const w = Math.round(host.clientWidth); if (w && (force || w !== last)) { last = w; host.replaceChildren(draw(w)); } };
    new ResizeObserver(() => requestAnimationFrame(() => go(false))).observe(host);
    go(false);
    return () => go(true);
  };
  const legend = (host, names, cls) => names.forEach(n => {
    const s = html('span'), i = html('i', null, cls); i.style.background = COLOR[n]; s.append(i, n); host.append(s);
  });
  const table = (host, head, rows) => {
    const t = html('table'), h = html('thead'), b = html('tbody'), hr = html('tr');
    head.forEach(x => { const c = html('th', x); c.scope = 'col'; hr.append(c); });
    rows.forEach(r => { const tr = html('tr'); r.forEach((x, i) => { const c = html(i ? 'td' : 'th', x); if (!i) c.scope = 'row'; tr.append(c); }); b.append(tr); });
    h.append(hr); t.append(h, b); host.append(t);
  };

  /* ---------- Tooltip ---------- */
  const tip = $('#tooltip');
  const hideTip = () => { tip.hidden = true; };
  const showTip = (x, y, title, rows) => {
    tip.replaceChildren(html('div', title), ...rows.map(r => {
      const d = html('div'), i = html('i'); i.style.background = r.color;
      if (r.color) d.append(i);
      d.append(html('b', r.value), r.name || ''); return d;
    }));
    tip.hidden = false;
    const t = tip.getBoundingClientRect();
    tip.style.left = clamp(x - t.width / 2, 6, innerWidth - t.width - 6) + 'px';
    tip.style.top = (y - t.height - 10 > 6 ? y - t.height - 10 : y + 18) + 'px';
  };
  addEventListener('scroll', hideTip, { passive: true });

  const barMark = (o, parts) => {
    const g = el('g', { class: 'bar', tabindex: 0, role: 'img', 'aria-label': `${o.name}: ${o.value}` });
    g.append(...parts);
    const show = () => { const r = g.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top + 6, o.name, [{ value: o.value }]); };
    ['pointerenter', 'focus'].forEach(n => g.addEventListener(n, show));
    ['pointerleave', 'blur'].forEach(n => g.addEventListener(n, hideTip));
    return g;
  };

  /* ---------- Vertical bars. groups: [{label, bars: [{name, color, v, value, label, ours}]}] ---------- */
  const columns = ({ title, label, groups, top, step, fmt, H = 190 }) => W => {
    const L = 34, T = title ? 34 : 18, named = groups.some(g => g.label), B = H - (named ? 26 : 5);
    const y = v => B - v / top * (B - T);
    const s = el('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': label });
    if (title) s.append(el('text', { class: 'ttl', x: L, y: 12 }, title));
    for (let v = 0; v <= top + 1e-9; v += step) {
      s.append(el('line', { class: 'grid', x1: L, x2: W, y1: y(v), y2: y(v) }));
      s.append(el('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, fmt(v)));
    }
    const band = (W - L) / groups.length, pad = named ? band * 0.08 : 0;
    groups.forEach((g, gi) => {
      const pitch = (band - 2 * pad) / g.bars.length, bw = Math.min(24, pitch * 0.62);
      g.bars.forEach((b, i) => {
        const x0 = L + band * gi + pad + pitch * i, x = x0 + (pitch - bw) / 2, yy = y(b.v), h = B - yy;
        s.append(barMark({ name: g.label ? `${b.name}, ${g.label}` : b.name, value: b.value }, [
          el('rect', { class: 'hit', x: x0, y: T - 14, width: pitch, height: B - T + 14, fill: 'transparent' }),
          el('rect', { class: 'edge', x: x + 3, y: yy + 1.5, width: bw, height: Math.max(0, h - 0.5) }),
          el('rect', { class: 'fill', x, y: yy, width: bw, height: h, fill: b.color }),
          el('text', { class: 'val' + (b.ours ? ' ours' : ''), x: x + bw / 2 + 1, y: yy - 7, 'text-anchor': 'middle', style: pitch < 29 ? 'font-size:11px' : '' }, b.label)
        ]));
      });
      if (g.label) s.append(el('text', { class: 'name', x: L + band * (gi + 0.5), y: H - 5, 'text-anchor': 'middle' }, W < 330 ? g.label.split(' ')[0] : g.label));
    });
    return s;
  };

  /* ---------- Horizontal bars ---------- */
  const rowsChart = ({ label, bars, top }) => W => {
    const row = 38, L = 88, R = 44, H = bars.length * row, bh = 20;
    const s = el('svg', { class: 'chart', viewBox: `0 0 ${W} ${H + 4}`, role: 'group', 'aria-label': label });
    s.append(el('line', { class: 'grid', x1: L, x2: L, y1: 0, y2: H }));
    bars.forEach((b, i) => {
      const y = i * row + (row - bh) / 2, w = b.v / top * (W - L - R);
      s.append(barMark(b, [
        el('rect', { class: 'hit', x: 0, y: i * row, width: W, height: row, fill: 'transparent' }),
        el('text', { class: 'name' + (b.ours ? ' ours' : ''), x: L - 10, y: y + bh / 2 + 5, 'text-anchor': 'end' }, b.name),
        el('rect', { class: 'edge', x: L, y: y + 3, width: w + 2, height: bh }),
        el('rect', { class: 'fill', x: L, y, width: w, height: bh, fill: b.color }),
        el('text', { class: 'val' + (b.ours ? ' ours' : ''), x: L + w + 9, y: y + bh / 2 + 5 }, b.label)
      ]));
    });
    return s;
  };

  /* ---------- Lines. series: [{name, end, color, y: [...], ours}], x is the array index ---------- */
  const lines = ({ title, label, series, top, step, fmt, xStep, xName, xFmt, every, endWidth = 40, H = 220, peers }) => W => {
    const n = series[0].y.length - 1, L = 36, R = endWidth, T = title ? 34 : 12, B = H - 42;
    const x = i => L + i / n * (W - L - R), y = v => B - v / top * (B - T);
    const s = el('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, tabindex: 0, role: 'img', 'aria-label': `${label}. Use the arrow keys to read values.` });
    if (title) s.append(el('text', { class: 'ttl', x: L, y: 12 }, title));
    for (let v = 0; v <= top + 1e-9; v += step) {
      s.append(el('line', { class: 'grid', x1: L, x2: W - R, y1: y(v), y2: y(v) }));
      s.append(el('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end' }, fmt(v)));
    }
    const gap = (W - L - R) / n * xStep < 32 ? xStep * 2 : xStep;
    for (let i = 0; i <= n; i += gap) s.append(el('text', { x: x(i), y: B + 18, 'text-anchor': 'middle' }, i));
    s.append(el('text', { class: 'name', x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle' }, xName));

    const path = a => a.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
    series.forEach(q => s.append(el('path', { class: 'line', d: path(q.y), stroke: q.color })));
    series.forEach(q => { for (let i = 0; i <= n; i += every) s.append(el('circle', { class: 'mark', cx: x(i), cy: y(q.y[i]), r: 4, fill: q.color })); });

    // End labels, nudged apart when two lines finish close together.
    const ends = series.map(q => ({ q, y: y(q.y[n]) })).sort((a, b) => a.y - b.y);
    ends.forEach((e, i) => { if (i && e.y - ends[i - 1].y < 15) e.y = ends[i - 1].y + 15; });
    const over = Math.max(0, ends[ends.length - 1].y - B);
    ends.forEach(e => s.append(el('text', { class: 'val' + (e.q.ours ? ' ours' : ''), x: W - R + 9, y: e.y + 4 - over }, e.q.end)));

    // Crosshair, shared between charts that have the same peers list.
    const cross = el('line', { class: 'cross', y1: T, y2: B, visibility: 'hidden' });
    const dots = series.map(q => el('circle', { class: 'mark', r: 5.5, fill: q.color, visibility: 'hidden' }));
    s.append(cross, ...dots);
    const mark = i => {
      const vis = i == null ? 'hidden' : 'visible';
      [cross, ...dots].forEach(e => e.setAttribute('visibility', vis));
      if (i == null) return;
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i));
      dots.forEach((d, k) => { d.setAttribute('cx', x(i)); d.setAttribute('cy', y(series[k].y[i])); });
    };
    const group = peers || {}, key = label;
    group[key] = mark;
    let at = n;
    const read = (i, cx, cy) => {
      at = i; Object.values(group).forEach(f => f(i));
      showTip(cx, cy, xFmt(i), series.map(q => ({ color: q.color, name: q.name, value: q.fmt ? q.fmt(q.y[i]) : q.y[i].toFixed(2) })));
    };
    const clear = () => { Object.values(group).forEach(f => f(null)); hideTip(); };
    s.addEventListener('pointermove', e => {
      const r = s.getBoundingClientRect();
      read(Math.round(clamp((e.clientX - r.left) * W / r.width - L, 0, W - L - R) / (W - L - R) * n), e.clientX, r.top + T);
    });
    s.addEventListener('pointerleave', clear);
    s.addEventListener('blur', clear);
    s.addEventListener('keydown', e => {
      const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (!d) return;
      e.preventDefault();
      const r = s.getBoundingClientRect(), i = clamp(at + d, 0, n);
      read(i, r.left + x(i), r.top + T);
    });
    return s;
  };

  const f2 = v => v.toFixed(2);
  const pm = (a, unit = '') => `${a[0] < 10 ? f2(a[0]) : a[0]} ± ${a[1] < 1 ? f2(a[1]) : a[1]}${unit}`;
  const niceStep = m => [5, 10, 20, 25, 50, 100, 150, 200].find(s => s * 4 >= m);

  /* ---------- Main results: one row of three charts per tab ---------- */
  (() => {
    const { tasks, success, unsafe } = D.results, methods = Object.keys(success);
    legend($('#resultsLegend'), methods);
    const row = (host, data, name, f, scale) => tasks.forEach(([task, where], t) => {
      const g = html('div', null, 'chart-group'), h = html('h3', task), c = html('div');
      h.append(html('small', where)); g.append(h, c); host.append(g);
      const bars = methods.map(m => ({ name: m, ours: m === 'SEVI', color: COLOR[m], v: data[m][t][0], value: `${pm(data[m][t])} ${name.toLowerCase()}`, label: f(data[m][t][0]) }));
      mount(c, columns({ label: `${name}, ${task}`, groups: [{ bars }], fmt: f, H: 230, ...scale(Math.max(...bars.map(b => b.v))) }));
    });
    row($('#unsafeCharts'), unsafe, 'Unsafe events', String, max => { const step = niceStep(max); return { step, top: step * Math.ceil(max / step) }; });
    row($('#successCharts'), success, 'Success rate', f2, () => ({ step: 0.25, top: 1 }));
  })();

  /* ---------- Learning curves ---------- */
  (() => {
    const names = ['SQRL', 'SEVI'], peers = {}, f1 = v => v.toFixed(1), sec = v => v.toFixed(1) + ' s';
    legend($('#learningLegend'), names, 'dot');
    [['success', 'Success rate ↑', 1, 0.25, f2, f2], ['intervention', 'Intervention rate ↓', 1, 0.25, f2, f2], ['cycle', 'Cycle time (s) ↓', 15, 5, String, f1]].forEach(([k, title, top, step, fmt, end]) => {
      const host = html('div'); $('#learningCharts').append(host);
      mount(host, lines({
        title, label: title.slice(0, -2) + ' during training', top, step, fmt, peers, every: 25, xStep: 25,
        xName: 'Training time (min)', xFmt: i => i + ' min',
        series: names.map(m => ({ name: m, color: COLOR[m], y: D.learning[m][k], end: end(D.learning[m][k][175]), ours: m === 'SEVI', fmt: k === 'cycle' ? sec : f2 }))
      }));
    });
    const L = D.learning;
    table($('#learningTable'), ['Minute', 'Success, SQRL', 'Success, SEVI', 'Intervention, SQRL', 'Intervention, SEVI', 'Cycle time, SQRL', 'Cycle time, SEVI'],
      [0, 25, 50, 75, 100, 125, 150, 175].map(i => [i, f2(L.SQRL.success[i]), f2(L.SEVI.success[i]), f2(L.SQRL.intervention[i]), f2(L.SEVI.intervention[i]), sec(L.SQRL.cycle[i]), sec(L.SEVI.cycle[i])]));
  })();

  /* ---------- Analysis: speed ---------- */
  let platform = 'real';
  const speedBars = (k, top, unit) => W => rowsChart({
    label: k === 'ms' ? 'Latency' : 'Normalized detection time', top,
    bars: Object.entries(D.latency[platform]).map(([name, d]) => ({ name, color: COLOR[name], ours: name === 'SEVI', v: d[k][0], label: f2(d[k][0]), value: pm(d[k], unit) }))
  })(W);
  // Same scale for both platforms, so switching between them is a fair comparison.
  const redraw = [mount($('#latencyChart'), speedBars('ms', 8.5, ' ms')), mount($('#detectChart'), speedBars('dt', 0.55, ''))];

  /* ---------- Analysis: gating ---------- */
  (() => {
    const G = D.gating, gates = Object.keys(G.success);
    legend($('#gatingLegend'), gates);
    const groups = (k, f) => G.tasks.map((t, i) => ({ label: t, bars: gates.map(g => ({ name: g, color: COLOR[g], ours: g === 'Risk + uncertainty', v: G[k][g][i][0], label: f(G[k][g][i][0]), value: pm(G[k][g][i]) })) }));
    mount($('#gatingSuccess'), columns({ label: 'Success rate by gate', groups: groups('success', f2), top: 1, step: 0.25, fmt: f2, H: 250 }));
    mount($('#gatingUnsafe'), columns({ label: 'Unsafe events by gate', groups: groups('unsafe', String), top: 400, step: 100, fmt: String, H: 250 }));
  })();

  /* ---------- Data coverage: the uncertainty curve, drawn in step with the clip that is playing ---------- */
  const coverage = (() => {
    const { threshold, levels, y: runs } = D.coverageRuns, last = runs[0].length - 1;
    let level = 0, step = 0, update = () => {}, onSeek = () => {};
    mount($('#coverageChart'), W => {
      const H = W < 500 ? 230 : 270, L = 34, R = 46, T = 10, B = H - 42, top = 1.25;
      const x = i => L + i / 100 * (W - L - R), y = v => B - v / top * (B - T), at = y(threshold);
      const pts = a => a.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
      const s = el('svg', { class: 'chart live', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Epistemic uncertainty at each step of the clip. With 10% of the data it stays above the recovery threshold of 0.45, with 50% it crosses it, and with 100% it stays near or below it.' });
      s.append(el('rect', { class: 'zone-rec', x: L, y: T, width: W - L - R, height: at - T }), el('rect', { class: 'zone-task', x: L, y: at, width: W - L - R, height: B - at }));
      for (let v = 0; v <= 1.001; v += 0.2) s.append(el('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end' }, v.toFixed(1)));
      for (let i = 0; i <= 100; i += 20) s.append(el('text', { x: x(i), y: B + 18, 'text-anchor': 'middle' }, i));
      s.append(el('text', { class: 'name', x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle' }, 'Step'));
      s.append(el('line', { class: 'thr', x1: L, x2: W - R, y1: at, y2: at }));
      s.append(el('text', { class: 'zone', x: W - R - 9, y: B - 10, 'text-anchor': 'end' }, 'Enough evidence'), el('text', { class: 'zone', x: L + 9, y: T + 18 }, 'Recovery'));
      const ghosts = runs.map(r => el('path', { class: 'ghost', d: pts(r) })), names = runs.map((r, k) => el('text', { class: 'val', x: W - R + 7, y: y(r[last]) + 4 }, levels[k]));
      const line = el('path', { class: 'line' }), dot = el('circle', { class: 'mark', r: 5.5 }), read = el('text', { class: 'read' });
      s.append(...ghosts, ...names, line, dot, read);
      update = () => {
        const r = runs[level], p = clamp(step, 0, last), i = Math.floor(p), v = r[i] + ((r[i + 1] ?? r[i]) - r[i]) * (p - i), px = x(p), py = y(v);
        ghosts.forEach((g, k) => { g.style.display = k === level ? 'none' : ''; }); names.forEach((g, k) => g.classList.toggle('ours', k === level));
        line.setAttribute('d', pts(r.slice(0, i + 1)) + `L${px.toFixed(1)} ${py.toFixed(1)}`);
        dot.setAttribute('cx', px); dot.setAttribute('cy', py);
        const flip = px > W - R - 60; read.setAttribute('x', px + (flip ? -10 : 10)); read.setAttribute('y', py - 11); read.setAttribute('text-anchor', flip ? 'end' : 'start'); read.textContent = f2(v);
      };
      update();
      const seek = e => { const b = s.getBoundingClientRect(); onSeek(clamp(((e.clientX - b.left) * W / b.width - L) / (W - L - R) * 100, 0, last)); };
      s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); seek(e); });
      s.addEventListener('pointermove', e => { if (s.hasPointerCapture(e.pointerId)) seek(e); });
      return s;
    });
    return { set: (l, p) => { level = l; step = p; update(); }, seek: f => { onSeek = f; } };
  })();

  window.SEVI_CHARTS = { coverage, speed: p => { platform = p; redraw.forEach(f => f()); } };
})();
