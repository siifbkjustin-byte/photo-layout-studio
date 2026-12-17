'use strict';
/* Calendar date pages (the lower half of a wall calendar): month grid, holidays, events, date photos. */
(function () {
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  function nthWeekday(y, m, wd, n) { // n-th weekday (1-based) of month; n = -1 means last
    if (n > 0) {
      const first = new Date(y, m, 1).getDay();
      return 1 + ((wd - first + 7) % 7) + (n - 1) * 7;
    }
    const last = daysIn(y, m);
    const lw = new Date(y, m, last).getDay();
    return last - ((lw - wd + 7) % 7);
  }
  function easter(y) { // Anonymous Gregorian algorithm
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31) - 1, day = ((h + l - 7 * m + 114) % 31) + 1;
    return { m: month, d: day };
  }
  // ---------------------------------------------------------------- astronomy (Meeus)
  const rad = (d) => (d * Math.PI) / 180;
  const jdToDate = (jd) => new Date((jd - 2440587.5) * 86400000);
  /** Moon phases in a year: [{date: Date (local), phase: 0 new | 1 first quarter | 2 full | 3 last quarter}] */
  function moonPhases(year) {
    const out = [];
    const k0 = Math.floor((year - 2000) * 12.3685) - 2;
    for (let kk = k0; kk < k0 + 16; kk++) {
      for (let ph = 0; ph < 4; ph++) {
        const k = kk + ph / 4;
        const T = k / 1236.85;
        let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
        const E = 1 - 0.002516 * T - 0.0000074 * T * T;
        const M = rad(2.5534 + 29.1053567 * k - 0.0000014 * T * T - 0.00000011 * T ** 3);
        const Mp = rad(201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T ** 3 - 0.000000058 * T ** 4);
        const F = rad(160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T ** 3 + 0.000000011 * T ** 4);
        const Om = rad(124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T ** 3);
        const sin = Math.sin, cos = Math.cos;
        let c;
        if (ph === 0 || ph === 2) {
          const a = ph === 0 ? [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208] : [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209];
          c = a[0] * sin(Mp) + a[1] * E * sin(M) + a[2] * sin(2 * Mp) + a[3] * sin(2 * F) + a[4] * E * sin(Mp - M) + a[5] * E * sin(Mp + M) + a[6] * E * E * sin(2 * M)
            - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M) - 0.00042 * sin(3 * Mp)
            + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(Om);
        } else {
          c = -0.62801 * sin(Mp) + 0.17172 * E * sin(M) - 0.01183 * E * sin(Mp + M) + 0.00862 * sin(2 * Mp) + 0.00804 * sin(2 * F)
            + 0.00454 * E * sin(Mp - M) + 0.00204 * E * E * sin(2 * M) - 0.0018 * sin(Mp - 2 * F) - 0.0007 * sin(Mp + 2 * F)
            - 0.0004 * sin(3 * Mp) - 0.00034 * E * sin(2 * Mp - M) + 0.00032 * E * sin(M + 2 * F) + 0.00032 * E * sin(M - 2 * F)
            - 0.00028 * E * E * sin(Mp + 2 * M) + 0.00027 * E * sin(2 * Mp + M) - 0.00017 * sin(Om);
          const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M) + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F);
          c += ph === 1 ? W : -W;
        }
        jde += c - 69 / 86400; // TT to UT, roughly
        const date = jdToDate(jde);
        if (date.getFullYear() === year) out.push({ date, phase: ph });
      }
    }
    return out.sort((a, b) => a.date - b.date);
  }
  /** Equinoxes and solstices (mean values, accurate to well under a day). */
  function seasons(year) {
    const Y = (year - 2000) / 1000;
    const jde = [
      2451623.80984 + 365242.37404 * Y + 0.05169 * Y * Y - 0.00411 * Y ** 3 - 0.00057 * Y ** 4,
      2451716.56767 + 365241.62603 * Y + 0.00325 * Y * Y + 0.00888 * Y ** 3 - 0.0003 * Y ** 4,
      2451810.21715 + 365242.01767 * Y - 0.11575 * Y * Y + 0.00337 * Y ** 3 + 0.00078 * Y ** 4,
      2451900.05952 + 365242.74049 * Y - 0.06223 * Y * Y - 0.00823 * Y ** 3 + 0.00032 * Y ** 4,
    ];
    return jde.map((j) => jdToDate(j - 69 / 86400));
  }

  // ---------------------------------------------------------------- built-in date groups
  const fixed = (m, d) => () => ({ m, d });
  const nth = (m, wd, n) => (y) => ({ m, d: nthWeekday(y, m, wd, n) });
  const fromEaster = (off) => (y) => { const e = easter(y); const dt = new Date(y, e.m, e.d + off); return { m: dt.getMonth(), d: dt.getDate() }; };
  const MOON = ['New moon', 'First quarter moon', 'Full moon', 'Last quarter moon'];
  const MOON_SYM = ['●', '◐', '○', '◑'];
  const GROUPS = [
    { id: 'us', name: 'US holidays', on: true, items: [
      { key: 'newyear', name: "New Year's Day", gen: fixed(0, 1) },
      { key: 'mlk', name: 'Martin Luther King Jr. Day', gen: nth(0, 1, 3) },
      { key: 'presidents', name: "Presidents' Day", gen: nth(1, 1, 3) },
      { key: 'memorial', name: 'Memorial Day', gen: nth(4, 1, -1) },
      { key: 'juneteenth', name: 'Juneteenth', gen: fixed(5, 19) },
      { key: 'independence', name: 'Independence Day', gen: fixed(6, 4) },
      { key: 'labor', name: 'Labor Day', gen: nth(8, 1, 1) },
      { key: 'indigenous', name: "Indigenous Peoples' Day", gen: nth(9, 1, 2) },
      { key: 'veterans', name: 'Veterans Day', gen: fixed(10, 11) },
      { key: 'thanksgiving', name: 'Thanksgiving', gen: nth(10, 4, 4) },
      { key: 'christmas', name: 'Christmas Day', gen: fixed(11, 25) },
    ] },
    { id: 'alaska', name: 'Alaska holidays', on: true, items: [
      { key: 'seward', name: "Seward's Day", gen: nth(2, 1, -1) },
      { key: 'alaskaday', name: 'Alaska Day', gen: fixed(9, 18) },
    ] },
    { id: 'observances', name: 'Popular observances', on: true, items: [
      { key: 'groundhog', name: 'Groundhog Day', gen: fixed(1, 2) },
      { key: 'valentine', name: "Valentine's Day", gen: fixed(1, 14) },
      { key: 'stpatrick', name: "St. Patrick's Day", gen: fixed(2, 17) },
      { key: 'aprilfools', name: "April Fools' Day", gen: fixed(3, 1) },
      { key: 'easter', name: 'Easter', gen: fromEaster(0) },
      { key: 'earthday', name: 'Earth Day', gen: fixed(3, 22) },
      { key: 'mothers', name: "Mother's Day", gen: nth(4, 0, 2) },
      { key: 'flagday', name: 'Flag Day', gen: fixed(5, 14) },
      { key: 'fathers', name: "Father's Day", gen: nth(5, 0, 3) },
      { key: 'halloween', name: 'Halloween', gen: fixed(9, 31) },
      { key: 'xmaseve', name: 'Christmas Eve', gen: fixed(11, 24) },
      { key: 'nye', name: "New Year's Eve", gen: fixed(11, 31) },
    ] },
    { id: 'religious', name: 'Christian holy days', on: false, items: [
      { key: 'ashwed', name: 'Ash Wednesday', gen: fromEaster(-46) },
      { key: 'palmsun', name: 'Palm Sunday', gen: fromEaster(-7) },
      { key: 'goodfri', name: 'Good Friday', gen: fromEaster(-2) },
      { key: 'pentecost', name: 'Pentecost', gen: fromEaster(49) },
    ] },
    { id: 'dst', name: 'Daylight saving time', on: true, items: [
      { key: 'dstbegin', name: 'Daylight Saving Time begins', gen: nth(2, 0, 2) },
      { key: 'dstend', name: 'Daylight Saving Time ends', gen: nth(10, 0, 1) },
    ] },
    { id: 'seasons', name: 'Seasons (equinoxes and solstices)', on: false, items: ['Spring begins', 'Summer begins', 'Fall begins', 'Winter begins'].map((name, i) => ({
      key: 'season' + i, name, gen: (y) => { const d = seasons(y)[i]; return { m: d.getMonth(), d: d.getDate() }; },
    })) },
    { id: 'moon', name: 'Moon phases', on: false, items: MOON.map((name, ph) => ({ key: 'moon' + ph, name, sym: MOON_SYM[ph], phase: ph })) },
  ];

  function calendarConfig(project) {
    const c = project.calendar || {};
    const groups = {};
    GROUPS.forEach((g) => { groups[g.id] = c.groups && c.groups[g.id] != null ? !!c.groups[g.id] : g.on; });
    return { groups, hidden: c.hidden || [], sets: c.sets || [], colorBySet: !!c.colorBySet, moonSymbols: c.moonSymbols !== false };
  }

  /** All built-in dates for a year that are switched on: [{m, d, name, key, group}] */
  function builtinDates(project, y, includeHidden) {
    const cfg = calendarConfig(project);
    const out = [];
    GROUPS.forEach((g) => {
      if (!cfg.groups[g.id] && !includeHidden) return;
      g.items.forEach((it) => {
        const hidden = cfg.hidden.includes(g.id + ':' + it.key);
        if (hidden && !includeHidden) return;
        if (g.id === 'moon') {
          moonPhases(y).filter((p) => p.phase === it.phase).forEach((p) => out.push({
            m: p.date.getMonth(), d: p.date.getDate(), name: (cfg.moonSymbols ? it.sym + ' ' : '') + it.name, key: g.id + ':' + it.key, group: g.id, hidden, groupOn: cfg.groups[g.id],
          }));
        } else {
          const r = it.gen(y);
          out.push({ m: r.m, d: r.d, name: it.name, key: g.id + ':' + it.key, group: g.id, hidden, groupOn: cfg.groups[g.id] });
        }
      });
    });
    return out;
  }
  /** Back-compat: list used by older code paths. */
  function holidays(y) { return builtinDates({ calendar: {} }, y).map((h) => ({ m: h.m, d: h.d, name: h.name })); }

  function defaults() {
    return { weekStart: 0, holidays: true, minis: true, font: 'Century Gothic', headColor: '#2c2a28', numColor: '#2c2a28',
      eventColor: '#2c2a28', holidayColor: '#6b625a', cellColor: '#ffffff', cellAlpha: 0.88, gridLines: false,
      // date number and event lettering (any of these can also be set date by date in page.dayStyles)
      numShow: true, numAlpha: 1, numScale: 1, numFont: '', numBold: true, numPos: 'tr', badgeColor: '#ffffff', badgeAlpha: 0.85,
      evAlpha: 1, evScale: 1, evFont: '', bandColor: '#ffffff', bandAlpha: 0.82 };
  }

  /** Events for a page's month: built-in dates (if on for this page) plus the calendar sets included in the project.
      Returns map day -> [{text, holiday, color}] */
  function eventsFor(project, page) {
    const y = page.year, m = page.month, cal = { ...defaults(), ...(page.cal || {}) };
    const cfg = calendarConfig(project);
    const map = {};
    const add = (d, item) => { (map[d] = map[d] || []).push(item); };
    if (cal.holidays) builtinDates(project, y).filter((h) => h.m === m).forEach((h) => add(h.d, { text: h.name, holiday: true }));
    const sets = (window.CalSets || []).filter((st) => cfg.sets.includes(st.id));
    sets.forEach((st) => (st.events || []).forEach((ev) => {
      if (ev.m !== m) return;
      if (ev.y != null && ev.y !== '' && +ev.y !== y) return;
      if (ev.d > daysIn(y, m)) return;
      // the same event can sit in several lists; print it once
      const key = String(ev.text || '').trim().toLowerCase();
      if ((map[ev.d] || []).some((it) => !it.holiday && String(it.text || '').trim().toLowerCase() === key)) return;
      add(ev.d, { text: ev.text, holiday: false, color: cfg.colorBySet ? st.color : null, set: st.id });
    }));
    (project.events || []).forEach((ev) => { // projects from before calendar sets
      if (ev.m !== m || (ev.y != null && ev.y !== '' && +ev.y !== y) || ev.d > daysIn(y, m)) return;
      add(ev.d, { text: ev.text, holiday: false });
    });
    return map;
  }

  /** Geometry of the month grid in inches. */
  function layout(project, page) {
    const W = project.size.w, H = project.size.h;
    const cal = { ...defaults(), ...(page.cal || {}) };
    const k = Math.min(W / 11, H / 8.5);
    const m = 0.38 * k;
    const headH = H * 0.13;
    const dowH = 0.26 * k;
    const first = (new Date(page.year, page.month, 1).getDay() - cal.weekStart + 7) % 7;
    const nDays = daysIn(page.year, page.month);
    const rows = Math.ceil((first + nDays) / 7);
    const gap = 0.06 * k;
    const gx = m, gy = m + headH + dowH, gw = W - 2 * m, gh = H - gy - m;
    const cw = (gw - 6 * gap) / 7, ch = (gh - (rows - 1) * gap) / rows;
    const cells = [];
    for (let i = 0; i < rows * 7; i++) {
      const r = Math.floor(i / 7), c = i % 7;
      const day = i - first + 1;
      cells.push({ x: gx + c * (cw + gap), y: gy + r * (ch + gap), w: cw, h: ch, day: day >= 1 && day <= nDays ? day : null, index: i });
    }
    return { W, H, m, k, headH, dowH, gx, gy, gw, gh, cw, ch, rows, first, nDays, cells, cal };
  }

  function drawMini(ctx, x, y, w, h, year, month, cal, ppi, color) {
    const k = ppi;
    ctx.save();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleH = h * 0.2;
    ctx.font = `700 ${Math.min(titleH * 0.7, w * 0.1) * k}px ${cal.font}`;
    ctx.fillText(MONTHS[month].toUpperCase() + ' ' + year, (x + w / 2) * k, (y + titleH * 0.55) * k);
    const first = (new Date(year, month, 1).getDay() - cal.weekStart + 7) % 7;
    const n = daysIn(year, month);
    const rows = 7;
    const cw = w / 7, rh = (h - titleH) / rows;
    ctx.font = `400 ${Math.min(rh * 0.68, cw * 0.55) * k}px ${cal.font}`;
    for (let c = 0; c < 7; c++) ctx.fillText(DOW[(c + cal.weekStart) % 7][0], (x + cw * (c + 0.5)) * k, (y + titleH + rh * 0.5) * k);
    for (let d = 1; d <= n; d++) {
      const i = first + d - 1;
      const r = Math.floor(i / 7) + 1, c = i % 7;
      ctx.fillText(String(d), (x + cw * (c + 0.5)) * k, (y + titleH + rh * (r + 0.5)) * k);
    }
    ctx.restore();
  }

  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function draw(ctx, project, page, ppi, env) {
    const R = window.Render;
    const L = layout(project, page);
    const cal = L.cal;
    const k = ppi;
    // header: MONTH spaced out on the left, year on the right
    ctx.save();
    ctx.fillStyle = cal.headColor;
    ctx.textBaseline = 'alphabetic';
    const fs = L.headH * 0.5;
    ctx.font = `400 ${fs * k}px ${cal.font}`;
    ctx.letterSpacing = `${fs * 0.22 * k}px`;
    const baseY = (L.m + L.headH * 0.72) * k;
    ctx.textAlign = 'left';
    ctx.fillText(MONTHS[page.month].toUpperCase(), (L.gx + 0.05 * L.k) * k, baseY);
    ctx.textAlign = 'right';
    ctx.fillText(String(page.year), (L.gx + L.gw) * k, baseY);
    ctx.letterSpacing = '0px';
    // weekday labels
    ctx.font = `700 ${Math.min(L.dowH * 0.5, L.cw * 0.1) * k}px ${cal.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < 7; c++) {
      ctx.fillText(DOW[(c + cal.weekStart) % 7].toUpperCase(), (L.gx + c * (L.cw + (L.gw - 7 * L.cw) / 6) + L.cw / 2) * k, (L.gy - L.dowH * 0.45) * k);
    }
    ctx.restore();

    const events = eventsFor(project, page);
    const numSize = Math.min(L.ch * 0.17, L.cw * 0.13);
    const evSize = Math.min(L.ch * 0.12, L.cw * 0.092);
    const emptyCells = L.cells.filter((c) => !c.day && c.index >= L.first);
    const leading = L.cells.filter((c) => !c.day && c.index < L.first);

    L.cells.forEach((cell) => {
      const x = cell.x * k, y = cell.y * k, w = cell.w * k, h = cell.h * k;
      const ds = cell.day && page.dayStyles ? page.dayStyles[cell.day] : null;
      const st = ds ? { ...cal, ...ds } : cal;
      ctx.save();
      ctx.fillStyle = hexA(st.cellColor, cell.day ? st.cellAlpha : cal.cellAlpha * 0.45);
      ctx.fillRect(x, y, w, h);
      if (cal.gridLines) { ctx.strokeStyle = hexA(cal.numColor, 0.25); ctx.lineWidth = Math.max(1, 0.01 * k); ctx.strokeRect(x, y, w, h); }
      ctx.restore();
      if (!cell.day) return;
      const ph = page.dayPhotos && page.dayPhotos[cell.day];
      const src = ph ? env.getPhoto(ph.path) : null;
      if (src) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        R.drawPhoto(ctx, src.img, src.w, src.h, ph, { x: cell.x, y: cell.y, w: cell.w, h: cell.h }, k);
        ctx.restore();
      } else if (ph && env.editor) {
        R.drawEmptySlot(ctx, { x: cell.x, y: cell.y, w: cell.w, h: cell.h }, k, env.isMissing && env.isMissing(ph.path));
      }
      // date number (or the date's own text)
      if (st.numShow !== false) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        const ns = numSize * Math.max(0.3, st.numScale || 1);
        const label = st.numText != null && String(st.numText).trim() !== '' ? String(st.numText) : String(cell.day);
        ctx.font = `${st.numBold === false ? 400 : 700} ${ns * k}px ${st.numFont || st.font}`;
        const pos = st.numPos || 'tr';
        const tw = ctx.measureText(label).width;
        let nx, ny, left, top;
        if (pos === 'c') {
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          nx = x + w / 2; ny = y + h * 0.44;
          left = nx - tw / 2; top = ny - ns * 0.5 * k;
        } else {
          ctx.textBaseline = 'top';
          ny = y + numSize * 0.28 * k; top = ny;
          if (pos === 'tl') { ctx.textAlign = 'left'; nx = x + numSize * 0.35 * k; left = nx; }
          else if (pos === 'tc') { ctx.textAlign = 'center'; nx = x + w / 2; left = nx - tw / 2; }
          else { ctx.textAlign = 'right'; nx = x + w - numSize * 0.35 * k; left = nx - tw; }
        }
        if (src && st.badgeAlpha > 0) {
          ctx.fillStyle = hexA(st.badgeColor || '#ffffff', st.badgeAlpha);
          R.roundRectPath(ctx, left - ns * 0.22 * k, top - ns * 0.12 * k, tw + ns * 0.44 * k, ns * 1.15 * k, ns * 0.2 * k);
          ctx.fill();
        }
        ctx.globalAlpha = st.numAlpha == null ? 1 : st.numAlpha;
        ctx.fillStyle = st.numColor;
        ctx.fillText(label, nx, ny);
        ctx.restore();
      }
      // events
      const evs = events[cell.day] || [];
      if (evs.length) {
        ctx.save();
        const es = evSize * Math.max(0.3, st.evScale || 1);
        const pad = es * 0.35;
        const evFont = st.evFont || st.font;
        ctx.font = `400 ${es * k}px ${evFont}`;
        const lines = [];
        evs.forEach((ev) => R.wrapLines(ctx, ev.text, w - pad * 2 * k).forEach((ln) => lines.push({ ln, holiday: ev.holiday, color: ev.color })));
        const maxLines = Math.max(1, Math.floor((cell.h * 0.62) / (es * 1.15)));
        const shown = lines.slice(-maxLines);
        const lh = es * 1.15 * k;
        let ly = y + h - pad * k - lh * shown.length + lh / 2;
        if (src && st.bandAlpha > 0) {
          ctx.fillStyle = hexA(st.bandColor || '#ffffff', st.bandAlpha);
          ctx.fillRect(x, ly - lh / 2 - pad * 0.5 * k, w, lh * shown.length + pad * 1.2 * k);
        }
        ctx.globalAlpha = st.evAlpha == null ? 1 : st.evAlpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const dayColor = ds && ds.eventColor; // a color set on this date recolors all of its events
        shown.forEach(({ ln, holiday, color }) => {
          ctx.fillStyle = dayColor || (holiday ? cal.holidayColor : (color || cal.eventColor));
          ctx.font = `${holiday ? 'italic 400' : '600'} ${es * k}px ${evFont}`;
          ctx.fillText(ln, x + w / 2, ly);
          ly += lh;
        });
        ctx.restore();
      }
    });

    // mini calendars for the previous and next month
    if (cal.minis) {
      const prev = page.month === 0 ? { y: page.year - 1, m: 11 } : { y: page.year, m: page.month - 1 };
      const next = page.month === 11 ? { y: page.year + 1, m: 0 } : { y: page.year, m: page.month + 1 };
      const spots = emptyCells.length >= 2 ? [emptyCells[emptyCells.length - 2], emptyCells[emptyCells.length - 1]]
        : emptyCells.length === 1 && leading.length ? [leading[0], emptyCells[0]]
          : leading.length >= 2 ? [leading[0], leading[1]] : [];
      if (spots.length === 2) {
        [[spots[0], prev], [spots[1], next]].forEach(([c, mm]) => {
          const pad = Math.min(c.w, c.h) * 0.08;
          drawMini(ctx, c.x + pad, c.y + pad, c.w - 2 * pad, c.h - 2 * pad, mm.y, mm.m, cal, k, cal.numColor);
        });
      }
    }
  }

  /** Style keys a single date can override. numText (what prints in place of the number) is per date only. */
  const DAY_STYLE_KEYS = ['numShow', 'numText', 'numColor', 'numAlpha', 'numScale', 'numFont', 'numBold', 'numPos', 'badgeColor', 'badgeAlpha',
    'eventColor', 'evAlpha', 'evScale', 'evFont', 'bandColor', 'bandAlpha', 'cellColor', 'cellAlpha'];

  window.Cal = { DAY_STYLE_KEYS, MONTHS, holidays, eventsFor, layout, draw, defaults, daysIn, GROUPS, builtinDates, calendarConfig, moonPhases, seasons };
})();
