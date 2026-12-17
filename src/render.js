'use strict';
/* Page geometry and drawing. Everything is computed in inches and drawn in pixels (inches * ppi). */
(function () {
  function pageMargin(project, page) {
    return page.fullBleed ? 0 : page.style.margin;
  }

  function slotRect(project, page, slot) {
    const W = project.size.w, H = project.size.h;
    const m = pageMargin(project, page);
    const g = page.style.gutter;
    const iw = W - 2 * m, ih = H - 2 * m;
    if (slot.kind === 'free') {
      return { x: m + slot.fx * iw, y: m + slot.fy * ih, w: slot.fw * iw, h: slot.fh * ih, rot: slot.rot || 0 };
    }
    const x0 = m + slot.fx * (iw + g);
    const y0 = m + slot.fy * (ih + g);
    const x1 = m + (slot.fx + slot.fw) * (iw + g) - g;
    const y1 = m + (slot.fy + slot.fh) * (ih + g) - g;
    return { x: x0, y: y0, w: Math.max(0.05, x1 - x0), h: Math.max(0.05, y1 - y0), rot: slot.rot || 0 };
  }

  /** Inner photo area of a slot (polaroid frames leave a white border, thicker at the bottom). */
  function photoArea(slot, r) {
    if (slot.frame === 'polaroid') {
      const pad = Math.min(r.w, r.h) * 0.055;
      return { x: -r.w / 2 + pad, y: -r.h / 2 + pad, w: r.w - 2 * pad, h: r.h - pad - Math.max(pad * 3.2, r.h * 0.16) };
    }
    return { x: -r.w / 2, y: -r.h / 2, w: r.w, h: r.h };
  }

  function roundRectPath(ctx, x, y, w, h, rad) {
    const rr = Math.max(0, Math.min(rad, w / 2, h / 2));
    ctx.beginPath();
    if (rr <= 0) { ctx.rect(x, y, w, h); return; }
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /** Where the image lands inside a w x h box (box centered at 0,0) given zoom/pan/fit/rotation. */
  /** Crop range used with "show the whole photo": {x,y,w,h} fractions of the rotated image, or null for the full photo. */
  function cropOf(photo) {
    const c = photo && photo.fit === 'contain' && photo.crop;
    if (!c || !(c.w > 0) || !(c.h > 0)) return null;
    if (c.w >= 0.999 && c.h >= 0.999) return null;
    return c;
  }
  function imagePlacement(photo, iw, ih, w, h) {
    const rot = ((photo.rot90 || 0) % 360 + 360) % 360;
    const swap = rot === 90 || rot === 270;
    const ew = swap ? ih : iw, eh = swap ? iw : ih;
    const crop = cropOf(photo);
    if (crop) { // the cropped part shows whole, centered in the box
      const s = Math.min(w / (crop.w * ew), h / (crop.h * eh));
      const dw = ew * s, dh = eh * s;
      return { s, rot, cx: -(crop.x + crop.w / 2 - 0.5) * dw, cy: -(crop.y + crop.h / 2 - 0.5) * dh, ex: 0, ey: 0, dw, dh, clip: { w: crop.w * dw, h: crop.h * dh } };
    }
    const base = photo.fit === 'contain' ? Math.min(w / ew, h / eh) : Math.max(w / ew, h / eh);
    const s = base * (photo.zoom || 1);
    const dw = ew * s, dh = eh * s;
    const ex = Math.max(0, (dw - w) / 2), ey = Math.max(0, (dh - h) / 2);
    const ox = Math.max(-1, Math.min(1, photo.ox || 0)), oy = Math.max(-1, Math.min(1, photo.oy || 0));
    return { s, rot, cx: ox * ex, cy: oy * ey, ex, ey, dw, dh };
  }

  const FILTERS = {
    none: { name: 'Original', css: '' },
    magic: { name: 'Magic color', css: '' },
    bw: { name: 'Black & white', css: 'grayscale(1) contrast(1.05)' },
    sepia: { name: 'Sepia', css: 'sepia(0.9) contrast(1.04)' },
    vivid: { name: 'Vivid', css: 'saturate(1.45) contrast(1.08)' },
    warm: { name: 'Warm', css: 'sepia(0.22) saturate(1.25) brightness(1.03)' },
    cool: { name: 'Cool', css: 'saturate(0.92) hue-rotate(12deg) brightness(1.04)' },
    vintage: { name: 'Vintage', css: 'sepia(0.42) contrast(0.88) brightness(1.08) saturate(0.85)' },
    matte: { name: 'Matte', css: 'contrast(0.8) brightness(1.12) saturate(0.92)' },
    soft: { name: 'Soft glow', css: 'brightness(1.08) contrast(0.9) saturate(1.12)' },
    noir: { name: 'Noir', css: 'grayscale(1) contrast(1.4) brightness(0.95)' },
    fade: { name: 'Faded', css: 'grayscale(0.35) contrast(0.85) brightness(1.1)' },
  };
  /** CSS filter string for a photo: preset filter, then manual adjustments. */
  function photoFilter(photo) {
    const out = [];
    const key = photo.filter || (photo.bw ? 'bw' : photo.sepia ? 'sepia' : 'none');
    if (key === 'magic') {
      const m = photo.magic || { b: 1.04, c: 1.12, s: 1.28 };
      out.push(`brightness(${m.b.toFixed(3)}) contrast(${m.c.toFixed(3)}) saturate(${m.s.toFixed(3)})`);
    } else if (FILTERS[key] && FILTERS[key].css) out.push(FILTERS[key].css);
    const a = photo.adj;
    if (a) {
      if (a.b != null && a.b !== 1) out.push(`brightness(${a.b})`);
      if (a.c != null && a.c !== 1) out.push(`contrast(${a.c})`);
      if (a.s != null && a.s !== 1) out.push(`saturate(${a.s})`);
    }
    return out.join(' ');
  }

  function drawPhoto(ctx, img, iw, ih, photo, area, ppi) {
    const w = area.w * ppi, h = area.h * ppi;
    const p = imagePlacement(photo, iw, ih, w, h);
    ctx.save();
    if (p.clip) { ctx.beginPath(); ctx.rect(area.x * ppi + (w - p.clip.w) / 2, area.y * ppi + (h - p.clip.h) / 2, p.clip.w, p.clip.h); ctx.clip(); }
    ctx.translate(area.x * ppi + w / 2 + p.cx, area.y * ppi + h / 2 + p.cy);
    ctx.rotate((p.rot * Math.PI) / 180);
    if (photo.flip) ctx.scale(-1, 1);
    const f = photoFilter(photo);
    if (f) ctx.filter = f;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (-iw * p.s) / 2, (-ih * p.s) / 2, iw * p.s, ih * p.s);
    ctx.restore();
  }

  function drawEmptySlot(ctx, area, ppi, missing) {
    const x = area.x * ppi, y = area.y * ppi, w = area.w * ppi, h = area.h * ppi;
    ctx.fillStyle = missing ? 'rgba(244,214,206,0.95)' : 'rgba(232,228,222,0.92)';
    ctx.fillRect(x, y, w, h);
    const s = Math.min(w, h) * 0.18;
    ctx.strokeStyle = 'rgba(120,112,104,0.75)';
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.lineJoin = 'round';
    const cx = x + w / 2, cy = y + h / 2;
    ctx.strokeRect(cx - s, cy - s * 0.72, s * 2, s * 1.44);
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.8, cy + s * 0.55);
    ctx.lineTo(cx - s * 0.25, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.15, cy + s * 0.3);
    ctx.lineTo(cx + s * 0.45, cy + s * 0.05);
    ctx.lineTo(cx + s * 0.8, cy + s * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + s * 0.45, cy - s * 0.35, s * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawCover(ctx, img, iw, ih, W, H) {
    const s = Math.max(W / iw, H / ih);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
  }

  function drawBackground(ctx, project, page, ppi, env) {
    const W = project.size.w * ppi, H = project.size.h * ppi;
    const bg = page.bg || { type: 'color', color: '#ffffff' };
    ctx.fillStyle = bg.type === 'color' ? bg.color || '#ffffff' : '#ffffff';
    ctx.fillRect(0, 0, W, H);
    if (bg.type === 'preset' || bg.type === 'image') {
      const src = bg.type === 'preset' ? env.getBackground(bg.id) : env.getPhoto(bg.path);
      if (src) {
        ctx.save();
        if (bg.flipV || bg.flipH) {
          ctx.translate(bg.flipH ? W : 0, bg.flipV ? H : 0);
          ctx.scale(bg.flipH ? -1 : 1, bg.flipV ? -1 : 1);
        }
        drawCover(ctx, src.img, src.w, src.h, W, H);
        ctx.restore();
      }
    }
  }

  function wrapLines(ctx, text, maxW) {
    const out = [];
    String(text || '').split('\n').forEach((para) => {
      const words = para.split(/(\s+)/);
      let line = '';
      words.forEach((wd) => {
        const test = line + wd;
        if (ctx.measureText(test).width > maxW && line.trim()) { out.push(line.trimEnd()); line = wd.trimStart(); } else line = test;
      });
      out.push(line);
    });
    return out;
  }

  function drawText(ctx, project, t, ppi) {
    const W = project.size.w, H = project.size.h;
    const x = t.fx * W * ppi, y = t.fy * H * ppi, w = t.fw * W * ppi, h = t.fh * H * ppi;
    const px = (t.size / 72) * ppi;
    ctx.save();
    if (t.bg && t.bg !== 'transparent') {
      ctx.globalAlpha = t.bgAlpha == null ? 0.8 : t.bgAlpha;
      ctx.fillStyle = t.bg;
      roundRectPath(ctx, x, y, w, h, px * 0.3);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.font = `${t.italic ? 'italic ' : ''}${t.bold ? '700' : '400'} ${px}px ${t.font || 'Georgia'}`;
    ctx.fillStyle = t.color || '#222';
    ctx.textBaseline = 'middle';
    ctx.textAlign = t.align || 'center';
    if (t.letter) ctx.letterSpacing = `${(t.letter / 100) * px}px`;
    const pad = px * 0.25;
    const lines = wrapLines(ctx, t.text, w - pad * 2);
    const lh = px * 1.2;
    const total = lh * lines.length;
    let ty = y + h / 2 - total / 2 + lh / 2;
    const tx = t.align === 'left' ? x + pad : t.align === 'right' ? x + w - pad : x + w / 2;
    if (t.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = px * 0.25; ctx.shadowOffsetY = px * 0.05; }
    lines.forEach((ln) => { ctx.fillText(ln, tx, ty); ty += lh; });
    ctx.restore();
  }

  /** sticker geometry in inches: center, width, height, rotation */
  function stickerRect(project, st, aspect) {
    const W = project.size.w, H = project.size.h;
    const w = st.fw * W, h = w * (aspect || 1);
    return { cx: st.fx * W, cy: st.fy * H, w, h, rot: st.rot || 0 };
  }
  let tintCanvas = null;
  /** recolor a sticker like an ink stamp: keeps its shading and alpha, swaps the hue */
  function tinted(img, pw, ph, color) {
    if (!tintCanvas) tintCanvas = document.createElement('canvas');
    const c = tintCanvas;
    c.width = pw; c.height = ph;
    const x = c.getContext('2d');
    x.clearRect(0, 0, pw, ph);
    x.filter = 'grayscale(1) brightness(1.35) contrast(1.15)';
    x.drawImage(img, 0, 0, pw, ph);
    x.filter = 'none';
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = color;
    x.fillRect(0, 0, pw, ph);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(img, 0, 0, pw, ph);
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  function drawStickers(ctx, project, page, ppi, env, behind) {
    const list = (page.stickers || []).filter((st) => !!st.behind === behind);
    if (!list.length || !env.getSticker) return;
    list.forEach((st) => {
      const src = env.getSticker(st.sid);
      if (!src) return;
      const r = stickerRect(project, st, src.h / src.w);
      const pw = Math.max(1, Math.round(r.w * ppi)), ph = Math.max(1, Math.round(r.h * ppi));
      ctx.save();
      ctx.translate(r.cx * ppi, r.cy * ppi);
      if (r.rot) ctx.rotate((r.rot * Math.PI) / 180);
      if (st.flip) ctx.scale(-1, 1);
      ctx.globalAlpha = st.opacity == null ? 1 : st.opacity;
      const im = st.tint ? tinted(src.img, Math.min(pw, 4000), Math.min(ph, 4000), st.tint) : src.img;
      ctx.drawImage(im, -pw / 2, -ph / 2, pw, ph);
      ctx.restore();
    });
  }

  /**
   * Draw a whole page.
   * env: { getPhoto(path) -> {img,w,h}|null, getBackground(id) -> {img,w,h}|null, editor: bool, guides: bool }
   */
  function renderPage(ctx, project, page, ppi, env) {
    const st = page.style;
    drawBackground(ctx, project, page, ppi, env);
    drawStickers(ctx, project, page, ppi, env, true);
    if (page.kind === 'grid' && window.Cal) {
      window.Cal.draw(ctx, project, page, ppi, env);
      drawStickers(ctx, project, page, ppi, env, false);
      (page.texts || []).forEach((t) => drawText(ctx, project, t, ppi));
      drawGuides(ctx, project, ppi, env);
      return;
    }
    page.slots.forEach((slot) => {
      const r = slotRect(project, page, slot);
      const area = photoArea(slot, r);
      const src = slot.photo ? env.getPhoto(slot.photo.path) : null;
      if (!src && !env.editor && slot.frame !== 'polaroid') return; // empty slots are left out of exports
      ctx.save();
      ctx.translate((r.x + r.w / 2) * ppi, (r.y + r.h / 2) * ppi);
      if (r.rot) ctx.rotate((r.rot * Math.PI) / 180);
      const radius = (slot.frame === 'polaroid' ? 0.02 : st.radius || 0) * ppi;
      const wantShadow = st.shadow || page.layoutShadow || slot.frame === 'polaroid';
      if (wantShadow || slot.frame === 'polaroid') {
        ctx.save();
        if (wantShadow) {
          ctx.shadowColor = 'rgba(0,0,0,0.32)';
          ctx.shadowBlur = 0.12 * ppi;
          ctx.shadowOffsetX = 0.025 * ppi;
          ctx.shadowOffsetY = 0.04 * ppi;
        }
        ctx.fillStyle = slot.frame === 'polaroid' ? '#fdfcf9' : st.borderW > 0 ? st.borderColor : '#ffffff';
        roundRectPath(ctx, (-r.w / 2) * ppi, (-r.h / 2) * ppi, r.w * ppi, r.h * ppi, radius);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      roundRectPath(ctx, area.x * ppi, area.y * ppi, area.w * ppi, area.h * ppi, slot.frame === 'polaroid' ? 0 : radius);
      ctx.clip();
      if (src) drawPhoto(ctx, src.img, src.w, src.h, slot.photo, area, ppi);
      else if (env.editor) drawEmptySlot(ctx, area, ppi, slot.photo && env.isMissing && env.isMissing(slot.photo.path));
      if (st.borderW > 0 && slot.frame !== 'polaroid') {
        ctx.lineWidth = st.borderW * 2 * ppi;
        ctx.strokeStyle = st.borderColor;
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    });
    drawStickers(ctx, project, page, ppi, env, false);
    (page.texts || []).forEach((t) => drawText(ctx, project, t, ppi));
    drawGuides(ctx, project, ppi, env);
  }

  /** Safe-area line: keep faces and text inside it. On a calendar the spiral edge gets a wider margin and a tinted band. */
  function drawGuides(ctx, project, ppi, env) {
    if (!env.editor || !env.guides) return;
    const W = project.size.w, H = project.size.h;
    const safe = project.safe == null ? 0.25 : project.safe;
    const sp = env.spiralEdge ? Math.max(safe, project.spiral == null ? 0.375 : project.spiral) : safe;
    const top = env.spiralEdge === 'top' ? sp : safe, bottom = env.spiralEdge === 'bottom' ? sp : safe;
    ctx.save();
    if (env.spiralEdge) {
      ctx.fillStyle = 'rgba(214,73,51,0.10)';
      if (env.spiralEdge === 'top') ctx.fillRect(0, 0, W * ppi, top * ppi); else ctx.fillRect(0, (H - bottom) * ppi, W * ppi, bottom * ppi);
      ctx.fillStyle = 'rgba(160,52,34,0.9)';
      ctx.font = `600 ${Math.max(9, 0.11 * ppi)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('spiral edge', (W / 2) * ppi, env.spiralEdge === 'top' ? (top / 2) * ppi : (H - bottom / 2) * ppi);
    }
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(214,73,51,0.8)';
    ctx.strokeRect(safe * ppi, top * ppi, (W - 2 * safe) * ppi, (H - top - bottom) * ppi);
    ctx.restore();
  }

  window.Render = { cropOf, stickerRect, drawStickers, slotRect, photoArea, imagePlacement, renderPage, roundRectPath, drawPhoto, drawEmptySlot, drawCover, drawBackground, photoFilter, FILTERS, wrapLines };
})();
