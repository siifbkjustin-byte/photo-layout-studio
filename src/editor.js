'use strict';
/* Photo editor: crop window locked to the photo spot's shape, a free crop range for "show the whole photo",
   rotate/mirror, filters and adjustments. Opens as its own window, or mounts inside another panel (the date panel). */
(function () {
  const R = window.Render;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /** Convert the stored zoom/ox/oy into a crop window (fractions of the rotated image). */
  function windowFromPhoto(photo, ew, eh, aspect) {
    const maxW = ew / eh > aspect ? eh * aspect : ew; // px in rotated image space
    const zoom = Math.max(1, photo.zoom || 1);
    const vw = maxW / zoom, vh = vw / aspect;
    const left = ((ew - vw) / 2) * (1 - clamp(photo.ox || 0, -1, 1));
    const top = ((eh - vh) / 2) * (1 - clamp(photo.oy || 0, -1, 1));
    return { x: left / ew, y: top / eh, w: vw / ew, h: vh / eh };
  }
  /** Convert a crop window back to zoom/ox/oy. */
  function photoFromWindow(win, ew, eh, aspect) {
    const maxW = ew / eh > aspect ? eh * aspect : ew;
    const vw = win.w * ew, vh = win.h * eh;
    const zoom = maxW / vw;
    const L = win.x * ew, T = win.y * eh;
    const ox = ew - vw > 0.5 ? 1 - (2 * L) / (ew - vw) : 0;
    const oy = eh - vh > 0.5 ? 1 - (2 * T) / (eh - vh) : 0;
    return { zoom: Math.max(1, zoom), ox: clamp(ox, -1, 1), oy: clamp(oy, -1, 1) };
  }
  /**
   * Carry a photo's framing into a spot of a different shape: same center, about the same amount of the picture,
   * kept inside the photo. iw/ih are the image's pixel size (any scale), unrotated.
   */
  function refit(photo, iw, ih, fromAspect, toAspect) {
    const out = JSON.parse(JSON.stringify(photo));
    if (!iw || !ih || !(fromAspect > 0) || !(toAspect > 0) || photo.fit === 'contain' || Math.abs(fromAspect - toAspect) < 1e-3) return out;
    const swap = ((photo.rot90 || 0) % 180 + 180) % 180 !== 0;
    const ew = swap ? ih : iw, eh = swap ? iw : ih;
    const a = windowFromPhoto(photo, ew, eh, fromAspect);
    const cx = (a.x + a.w / 2) * ew, cy = (a.y + a.h / 2) * eh;
    const area = a.w * ew * a.h * eh;
    const maxW = ew / eh > toAspect ? eh * toAspect : ew;
    const vw = Math.min(maxW, Math.sqrt(area * toAspect)), vh = vw / toAspect;
    const win = { w: vw / ew, h: vh / eh, x: clamp(cx - vw / 2, 0, ew - vw) / ew, y: clamp(cy - vh / 2, 0, eh - vh) / eh };
    Object.assign(out, photoFromWindow(win, ew, eh, toAspect));
    return out;
  }

  function magicStats(src) {
    const c = document.createElement('canvas');
    const s = 64 / Math.max(src.w, src.h);
    c.width = Math.max(1, Math.round(src.w * s)); c.height = Math.max(1, Math.round(src.h * s));
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src.img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const lum = [];
    let satSum = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      lum.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      satSum += mx ? (mx - mn) / mx : 0;
    }
    lum.sort((a, b) => a - b);
    const lo = lum[Math.floor(lum.length * 0.01)], hi = lum[Math.floor(lum.length * 0.99)];
    const sat = satSum / (d.length / 4);
    const mid = (lo + hi) / 2 || 0.5;
    return {
      b: clamp(0.52 / mid, 0.88, 1.3),
      c: clamp(0.92 / Math.max(0.2, hi - lo), 1.0, 1.4),
      s: clamp(1 + (0.42 - sat) * 1.1, 1.05, 1.45),
    };
  }

  const controlsHtml = (compact) => `
    <label class="pe-row pe-zoomrow">Zoom <input type="range" data-pe="zoom" min="100" max="600" value="100"></label>
    <div class="row gap wrap">
      <button class="btn ghost small" data-pe="rotL" title="Rotate left">⟲ Left</button>
      <button class="btn ghost small" data-pe="rotR" title="Rotate right">⟳ Right</button>
      <button class="btn ghost small" data-pe="flip">Mirror</button>
      <button class="btn ghost small" data-pe="center">Center</button>
    </div>
    <label class="check small"><input type="checkbox" data-pe="whole"> Show the whole photo (no cropping to the box shape)</label>
    <div class="pe-croprow" hidden>
      <p class="muted small">Drag the edges or corners of the dashed box to trim the photo. Whatever is inside shows whole, fitted to the box.</p>
      <button class="link" data-pe="cropReset">Use the full photo</button>
    </div>
    ${compact ? '<details class="pe-more"><summary>Filters and adjustments</summary>' : ''}
    <h3>Filters</h3>
    <div class="pe-filters ${compact ? 'strip' : ''}" data-pe="filters"></div>
    <h3>Adjust</h3>
    <label class="pe-row">Brightness <input type="range" data-pe="b" min="50" max="160" value="100"></label>
    <label class="pe-row">Contrast <input type="range" data-pe="c" min="50" max="160" value="100"></label>
    <label class="pe-row">Saturation <input type="range" data-pe="s" min="0" max="200" value="100"></label>
    <div class="row space"><button class="link" data-pe="resetAdj">Reset adjustments</button><button class="link" data-pe="resetAll">Reset everything</button></div>
    ${compact ? '</details>' : ''}`;

  /**
   * mount({ photo, src:{img,w,h}, aspect, stage: element for the picture, controls: element for the controls,
   *         compact, onChange(photo) }) -> { output(), destroy(), redraw() }
   * aspect = width / height of the photo spot.
   */
  function mount(opts) {
    const photo = JSON.parse(JSON.stringify(opts.photo));
    photo.filter = photo.filter || (photo.bw ? 'bw' : photo.sepia ? 'sepia' : 'none');
    delete photo.bw; delete photo.sepia;
    photo.adj = photo.adj || { b: 1, c: 1, s: 1 };
    const src = opts.src;
    const aspect = opts.aspect;
    const eff = () => ((photo.rot90 || 0) % 180 ? { ew: src.h, eh: src.w } : { ew: src.w, eh: src.h });
    let win = windowFromPhoto(photo, eff().ew, eff().eh, aspect);
    let crop = photo.crop && photo.crop.w > 0 ? { ...photo.crop } : { x: 0, y: 0, w: 1, h: 1 };

    const stage = opts.stage, ctl = opts.controls;
    stage.classList.add('pe-stage');
    stage.innerHTML = '<canvas></canvas>';
    ctl.innerHTML = controlsHtml(!!opts.compact);
    const q = (k) => ctl.querySelector(`[data-pe="${k}"]`);
    const cv = stage.querySelector('canvas');
    let view = null;
    const dpr = window.devicePixelRatio || 1;
    const whole = () => photo.fit === 'contain';

    function output() {
      const { ew, eh } = eff();
      const z = photoFromWindow(win, ew, eh, aspect);
      const out = { ...photo, zoom: whole() ? 1 : z.zoom, ox: whole() ? 0 : z.ox, oy: whole() ? 0 : z.oy };
      if (out.adj && out.adj.b === 1 && out.adj.c === 1 && out.adj.s === 1) delete out.adj;
      if (whole() && !(crop.w >= 0.999 && crop.h >= 0.999)) out.crop = { x: +crop.x.toFixed(4), y: +crop.y.toFixed(4), w: +crop.w.toFixed(4), h: +crop.h.toFixed(4) };
      else delete out.crop;
      return out;
    }
    let changeQueued = false;
    function changed() {
      if (!opts.onChange || changeQueued) return;
      changeQueued = true;
      requestAnimationFrame(() => { changeQueued = false; if (!dead) opts.onChange(output()); });
    }

    function drawImageEff(ctx, x, y, w, h, filterCss) {
      const rot = ((photo.rot90 || 0) % 360 + 360) % 360;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((rot * Math.PI) / 180);
      if (photo.flip) ctx.scale(-1, 1);
      if (filterCss) ctx.filter = filterCss;
      const swap = rot % 180 !== 0;
      const dw = swap ? h : w, dh = swap ? w : h;
      ctx.drawImage(src.img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }
    function shade(ctx, w, h, rx, ry, rw, rh) {
      ctx.fillStyle = 'rgba(20,18,16,0.58)';
      ctx.fillRect(0, 0, w, ry); ctx.fillRect(0, ry + rh, w, h - ry - rh);
      ctx.fillRect(0, ry, rx, rh); ctx.fillRect(rx + rw, ry, w - rx - rw, rh);
    }

    function draw() {
      if (dead) return;
      const { ew, eh } = eff();
      const bw = stage.clientWidth - 24, bh = stage.clientHeight - 24;
      if (bw < 10 || bh < 10) return;
      const s = Math.min(bw / ew, bh / eh);
      const w = ew * s, h = eh * s;
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      view = { s, w, h };
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      drawImageEff(ctx, 0, 0, w, h, R.photoFilter(photo));
      if (whole()) {
        const rx = crop.x * w, ry = crop.y * h, rw = crop.w * w, rh = crop.h * h;
        shade(ctx, w, h, rx, ry, rw, rh);
        ctx.save();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.restore();
        ctx.fillStyle = '#fff';
        [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]].forEach(([hx, hy]) => ctx.fillRect(hx - 6, hy - 6, 12, 12));
        [[rx + rw / 2, ry], [rx + rw / 2, ry + rh]].forEach(([hx, hy]) => ctx.fillRect(hx - 9, hy - 3, 18, 6));
        [[rx, ry + rh / 2], [rx + rw, ry + rh / 2]].forEach(([hx, hy]) => ctx.fillRect(hx - 3, hy - 9, 6, 18));
      } else {
        const rx = win.x * w, ry = win.y * h, rw = win.w * w, rh = win.h * h;
        shade(ctx, w, h, rx, ry, rw, rh);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
        for (let i = 1; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(rx + (rw * i) / 3, ry); ctx.lineTo(rx + (rw * i) / 3, ry + rh); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(rx, ry + (rh * i) / 3); ctx.lineTo(rx + rw, ry + (rh * i) / 3); ctx.stroke();
        }
        ctx.fillStyle = '#fff';
        [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]].forEach(([hx, hy]) => { ctx.fillRect(hx - 6, hy - 6, 12, 12); });
      }
      changed();
    }
    function syncMode() {
      ctl.querySelector('.pe-zoomrow').hidden = whole();
      ctl.querySelector('.pe-croprow').hidden = !whole();
      q('center').hidden = whole();
      q('whole').checked = whole();
    }

    function maxWin() {
      const { ew, eh } = eff();
      return ew / eh > aspect ? { w: (eh * aspect) / ew, h: 1 } : { w: 1, h: ew / aspect / eh };
    }
    function setWinSize(fw) {
      const { ew, eh } = eff();
      const mx = maxWin();
      const w = clamp(fw, mx.w * 0.06, mx.w);
      const h = (w * ew) / aspect / eh;
      const cx = win.x + win.w / 2, cy = win.y + win.h / 2;
      win = { w, h, x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h) };
    }
    function syncZoom() { q('zoom').value = Math.round((maxWin().w / win.w) * 100); }
    function centerWin() { win.x = (1 - win.w) / 2; win.y = (1 - win.h) / 2; }

    // filters
    const fWrap = q('filters');
    const keys = Object.keys(R.FILTERS);
    fWrap.innerHTML = keys.map((k) => `<button class="pe-f" data-f="${k}"><canvas></canvas><span>${R.FILTERS[k].name}</span></button>`).join('');
    function drawFilterThumbs() {
      const { ew, eh } = eff();
      const tw = opts.compact ? 60 : 76, th = Math.round((tw * eh) / ew);
      [...fWrap.querySelectorAll('.pe-f')].forEach((b) => {
        const c = b.querySelector('canvas');
        const hh = Math.min(tw, th);
        c.width = tw * dpr; c.height = hh * dpr;
        c.style.width = tw + 'px'; c.style.height = hh + 'px';
        const ctx = c.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const k = b.dataset.f;
        const fake = { filter: k, magic: photo.magic, adj: null };
        if (k === 'magic' && !photo.magic) fake.magic = magicStats(src);
        const scale = Math.max(tw / ew, hh / eh);
        drawImageEff(ctx, (tw - ew * scale) / 2, (hh - eh * scale) / 2, ew * scale, eh * scale, R.photoFilter(fake));
        b.classList.toggle('on', photo.filter === k);
      });
    }
    fWrap.addEventListener('click', (e) => {
      const b = e.target.closest('.pe-f'); if (!b) return;
      photo.filter = b.dataset.f;
      if (photo.filter === 'magic' && !photo.magic) photo.magic = magicStats(src);
      [...fWrap.querySelectorAll('.pe-f')].forEach((x) => x.classList.toggle('on', x === b));
      draw();
    });

    const adj = { b: 'b', c: 'c', s: 's' };
    Object.keys(adj).forEach((key) => {
      const el = q(key);
      el.value = Math.round((photo.adj[key] == null ? 1 : photo.adj[key]) * 100);
      el.addEventListener('input', () => { photo.adj[key] = el.value / 100; draw(); });
    });
    q('resetAdj').addEventListener('click', () => {
      photo.adj = { b: 1, c: 1, s: 1 };
      Object.keys(adj).forEach((k) => { q(k).value = 100; });
      draw();
    });
    q('resetAll').addEventListener('click', () => {
      photo.adj = { b: 1, c: 1, s: 1 }; photo.filter = 'none'; photo.rot90 = 0; photo.flip = false; photo.fit = 'cover';
      Object.keys(adj).forEach((k) => { q(k).value = 100; });
      crop = { x: 0, y: 0, w: 1, h: 1 };
      const mx = maxWin(); win = { ...mx, x: 0, y: 0 }; centerWin();
      syncMode(); syncZoom(); drawFilterThumbs(); draw();
    });
    q('whole').addEventListener('change', (e) => { photo.fit = e.target.checked ? 'contain' : 'cover'; syncMode(); draw(); });
    q('cropReset').addEventListener('click', () => { crop = { x: 0, y: 0, w: 1, h: 1 }; draw(); });
    q('zoom').addEventListener('input', (e) => { setWinSize(maxWin().w / (e.target.value / 100)); draw(); });
    function rotate(d) {
      photo.rot90 = (((photo.rot90 || 0) + d) % 360 + 360) % 360;
      const mx = maxWin(); win = { ...mx, x: 0, y: 0 }; centerWin();
      crop = { x: 0, y: 0, w: 1, h: 1 };
      syncZoom(); drawFilterThumbs(); draw();
    }
    q('rotL').addEventListener('click', () => rotate(-90));
    q('rotR').addEventListener('click', () => rotate(90));
    q('flip').addEventListener('click', () => {
      photo.flip = !photo.flip;
      // keep the trimmed part on the same subject: mirroring runs along the photo's own width
      if ((photo.rot90 || 0) % 180) crop.y = 1 - crop.y - crop.h; else crop.x = 1 - crop.x - crop.w;
      drawFilterThumbs(); draw();
    });
    q('center').addEventListener('click', () => { centerWin(); draw(); });

    // dragging: the crop window (cover) or the trim box (whole photo)
    let drag = null;
    const MINC = 0.05;
    function hitCrop(px, py) {
      const tx = 12 / view.w, ty = 12 / view.h;
      const L = crop.x, T = crop.y, Rr = crop.x + crop.w, B = crop.y + crop.h;
      const nearX = (v) => Math.abs(px - v) < tx, nearY = (v) => Math.abs(py - v) < ty;
      const inX = px > L - tx && px < Rr + tx, inY = py > T - ty && py < B + ty;
      let m = '';
      if (inX && nearY(T)) m += 'n'; else if (inX && nearY(B)) m += 's';
      if (inY && nearX(L)) m += 'w'; else if (inY && nearX(Rr)) m += 'e';
      if (m) return m;
      return px > L && px < Rr && py > T && py < B ? 'move' : null;
    }
    const CURSOR = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize', move: 'move' };
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect();
      const px = (e.clientX - r.left) / view.w, py = (e.clientY - r.top) / view.h;
      if (whole()) {
        const mode = hitCrop(px, py);
        if (!mode) return;
        drag = { kind: 'crop', mode, px, py, orig: { ...crop } };
        cv.setPointerCapture(e.pointerId);
        return;
      }
      const tol = 14 / view.w, tolY = 14 / view.h;
      const corners = { nw: [win.x, win.y], ne: [win.x + win.w, win.y], sw: [win.x, win.y + win.h], se: [win.x + win.w, win.y + win.h] };
      let mode = null;
      for (const [k, [cx, cy]] of Object.entries(corners)) if (Math.abs(px - cx) < tol && Math.abs(py - cy) < tolY) mode = k;
      if (!mode && px > win.x && px < win.x + win.w && py > win.y && py < win.y + win.h) mode = 'move';
      if (!mode) {
        win.x = clamp(px - win.w / 2, 0, 1 - win.w); win.y = clamp(py - win.h / 2, 0, 1 - win.h);
        mode = 'move';
        draw();
      }
      drag = { kind: 'win', mode, px, py, orig: { ...win } };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      const px = (e.clientX - r.left) / view.w, py = (e.clientY - r.top) / view.h;
      if (!drag) {
        if (whole()) { cv.style.cursor = CURSOR[hitCrop(px, py)] || 'default'; return; }
        const near = (a, b, t) => Math.abs(a - b) < t;
        const t = 14 / view.w, ty = 14 / view.h;
        const onC = (near(px, win.x, t) || near(px, win.x + win.w, t)) && (near(py, win.y, ty) || near(py, win.y + win.h, ty));
        cv.style.cursor = onC ? 'nwse-resize' : (px > win.x && px < win.x + win.w && py > win.y && py < win.y + win.h) ? 'move' : 'crosshair';
        return;
      }
      const o = drag.orig;
      const dx = px - drag.px, dy = py - drag.py;
      if (drag.kind === 'crop') {
        if (drag.mode === 'move') {
          crop.x = clamp(o.x + dx, 0, 1 - o.w);
          crop.y = clamp(o.y + dy, 0, 1 - o.h);
        } else {
          let L = o.x, T = o.y, Rr = o.x + o.w, B = o.y + o.h;
          if (drag.mode.includes('w')) L = clamp(o.x + dx, 0, Rr - MINC);
          if (drag.mode.includes('e')) Rr = clamp(o.x + o.w + dx, L + MINC, 1);
          if (drag.mode.includes('n')) T = clamp(o.y + dy, 0, B - MINC);
          if (drag.mode.includes('s')) B = clamp(o.y + o.h + dy, T + MINC, 1);
          crop = { x: L, y: T, w: Rr - L, h: B - T };
        }
        draw();
        return;
      }
      if (drag.mode === 'move') {
        win.x = clamp(o.x + dx, 0, 1 - o.w);
        win.y = clamp(o.y + dy, 0, 1 - o.h);
      } else {
        const { ew, eh } = eff();
        const ax = drag.mode.includes('w') ? o.x + o.w : o.x;
        const ay = drag.mode.includes('n') ? o.y + o.h : o.y;
        let w = Math.abs(px - ax);
        const hFromW = (ww) => (ww * ew) / aspect / eh;
        const roomW = drag.mode.includes('w') ? ax : 1 - ax;
        const roomH = drag.mode.includes('n') ? ay : 1 - ay;
        const mx = maxWin();
        w = clamp(w, mx.w * 0.06, Math.min(roomW, (roomH * aspect * eh) / ew));
        const h = hFromW(w);
        win = { w, h, x: drag.mode.includes('w') ? ax - w : ax, y: drag.mode.includes('n') ? ay - h : ay };
        syncZoom();
      }
      draw();
    });
    const end = () => { drag = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => {
      if (whole()) return;
      e.preventDefault();
      setWinSize(win.w * (e.deltaY < 0 ? 1 / 1.08 : 1.08));
      syncZoom(); draw();
    }, { passive: false });

    let dead = false;
    const ro = new ResizeObserver(() => draw());
    ro.observe(stage);
    syncMode();
    requestAnimationFrame(() => { syncZoom(); draw(); drawFilterThumbs(); });
    return {
      output,
      redraw: draw,
      destroy() { dead = true; ro.disconnect(); stage.innerHTML = ''; ctl.innerHTML = ''; },
    };
  }

  /** open({ photo, src, aspect, onDone(photo) }) as its own window */
  function open(opts) {
    const back = document.getElementById('modalBack');
    const modal = document.getElementById('modal');
    modal.classList.add('wide');
    modal.innerHTML = `
      <div class="pe">
        <div class="pe-stage" id="peStage"></div>
        <div class="pe-side">
          <h2>Edit photo</h2>
          <p class="muted small">Drag the window to choose what shows. Drag a corner to size it. The window matches the shape of the photo spot.</p>
          <div class="pe-ctl" id="peCtl"></div>
          <div class="actions"><button class="btn ghost" id="peCancel">Cancel</button><button class="btn primary" id="peDone">Done</button></div>
        </div>
      </div>`;
    back.hidden = false;
    const ed = mount({ photo: opts.photo, src: opts.src, aspect: opts.aspect, stage: modal.querySelector('#peStage'), controls: modal.querySelector('#peCtl') });
    function close() {
      ed.destroy();
      modal.classList.remove('wide');
      back.hidden = true;
      modal.innerHTML = '';
      document.removeEventListener('keydown', onKey, true);
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'Enter' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.stopPropagation(); modal.querySelector('#peDone').click(); }
    }
    document.addEventListener('keydown', onKey, true);
    modal.querySelector('#peCancel').addEventListener('click', close);
    modal.querySelector('#peDone').addEventListener('click', () => {
      const out = ed.output();
      close();
      opts.onDone(out);
    });
  }

  window.PhotoEditor = { open, mount, refit, windowFromPhoto, photoFromWindow };
})();
