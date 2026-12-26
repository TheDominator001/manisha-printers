/* The hanging gallery: samples on a line that drift past.
   makeGallery(box, products, { onPick }) returns stop(). */
function makeGallery(box, products, { onPick }) {
  const list = products.slice(0, 18), N = list.length;
  if (!N) { box.innerHTML = ''; return () => { }; }
  const M = N * Math.ceil(8 / N) * 2; // enough samples to fill a wide screen and wrap round
  box.innerHTML = `<div class="stage" tabindex="0" role="group" aria-label="Hanging samples. Left and right arrow keys move them, Enter opens the front one."><svg class="rope" aria-hidden="true"><path fill="none"/></svg><div class="world" aria-hidden="true"></div></div>
    <div class="gbar"><div class="now"><b></b><span></span></div>
    <div class="gctl"><button class="round" data-s="-1" aria-label="Previous sample">${icon('left')}</button><button class="round" data-play></button><button class="round" data-s="1" aria-label="Next sample">${icon('right')}</button></div></div>`;
  const q = s => box.querySelector(s), stage = q('.stage'), world = q('.world');
  const slots = Array.from({ length: M }, (_, i) => {
    const p = list[i % N], el = document.createElement('div'); el.className = 'hung';
    el.innerHTML = `<div class="face">${Art.face(p)}<div class="shade"></div></div><div class="face back">${Art.back(p)}</div>${Art.PIN}`;
    world.append(el); return { i, p, el, h: 0, sh: el.querySelector('.shade') };
  });
  const K = 1.25, P = 1500, AUTO = .32;
  let W = 200, H = 280, sp = 160, vw = 1200, ropeY = 40, sag = 24;
  let t = 0, vel = 0, goal = null, hot = null, playing = !calm, drag = null, near = null, shown = null, last = 0, alive = true, seen = true;
  const wrapU = u => ((u + M / 2) % M + M) % M - M / 2, ropeAt = x => ropeY + sag * (1 - (2 * x / vw) ** 2);

  function size() {
    vw = stage.clientWidth; const h = stage.clientHeight; if (!vw) return;
    W = Math.min(250, vw * (vw < 600 ? .5 : .42), (h - 80) / 1.4 / 1.16); H = W * 1.4; sp = Math.max(W * .86, (vw + W) / (M - 1));
    ropeY = Math.max(18, (h - H * 1.08) / 2 - sag);
    for (const s of slots) { s.el.style.width = W * K + 'px'; s.el.style.height = H * K + 'px'; s.el.style.marginLeft = -W * K / 2 + 'px'; }
    q('.rope path').setAttribute('d', `M-20 ${ropeAt(-vw / 2 - 20)}Q${vw / 2} ${ropeY + sag * 2 + 2} ${vw + 20} ${ropeAt(vw / 2 + 20)}`);
  }
  function frame(now) {
    if (!alive) return; requestAnimationFrame(frame);
    if (!seen) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!drag) {
      if (goal != null) { t += (goal - t) * (1 - Math.exp(-dt * (calm ? 60 : 7))); if (Math.abs(goal - t) < .002) { t = goal; goal = null; } }
      else { vel += ((playing && !hot && !document.hidden ? AUTO : 0) - vel) * (1 - Math.exp(-dt * 3.2)); t += vel * dt; }
    }
    let nd = 9;
    for (const s of slots) {
      const u = wrapU(s.i - t);
      s.h += ((s === hot ? 1 : 0) - s.h) * (1 - Math.exp(-dt * (calm ? 60 : 10)));
      const x = u * sp, z = 70 * Math.exp(-u * u * 3) + s.h * 110, y = ropeAt(x) + 4;
      const yaw = -62 * Math.tanh(u * 1.2) * (1 - s.h);
      const sway = calm ? 0 : (Math.sin(now / 1100 + s.i * 1.7) * .9 - vel * 1.5) * (1 - s.h);
      s.x = x * P / (P - z); s.yaw = yaw; s.off = Math.abs(x) > vw / 2 + W * 1.5;
      s.el.style.display = s.off ? 'none' : '';
      if (!s.off) {
        s.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateZ(${sway.toFixed(3)}deg) rotateY(${yaw.toFixed(2)}deg) scale(${(1 / K * (1 + s.h * .08)).toFixed(4)})`;
        s.sh.style.opacity = (Math.min(1, Math.abs(yaw) / 90) * .2).toFixed(3);
      }
      if (Math.abs(u) < nd) { nd = Math.abs(u); near = s; }
    }
    const cur = hot || near;
    if (cur && cur.p !== shown) { shown = cur.p; q('.now b').textContent = cur.p.name; q('.now span').textContent = fromPrice(cur.p); }
  }
  function pick(e) { // the sample whose place on the line is closest to the pointer
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left - vw / 2, y = e.clientY - r.top;
    if (y < ropeY - 10 || y > ropeY + sag + H * 1.16) return null;
    let b = null, bd = W * .62;
    for (const s of slots) { if (s.off) continue; const d = Math.abs(s.x - x); if (d < bd) { bd = d; b = s; } }
    return b;
  }
  const setHot = s => { if (s === hot) return; hot?.el.classList.remove('hot'); hot = s; s?.el.classList.add('hot'); stage.classList.toggle('has-hot', !!s); };
  const open = s => onPick(s.p, { rect: s.el.querySelector('.face').getBoundingClientRect(), yaw: s.yaw });
  const step = d => { setHot(null); goal = Math.round(goal ?? t) + d; vel = 0; };
  const setPlay = p => { playing = p; const b = q('[data-play]'); b.setAttribute('aria-label', p ? 'Pause' : 'Start moving'); b.innerHTML = `<svg class="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="${p ? 'M9 6v12M15 6v12' : 'M8 5l11 7-11 7z'}"/></svg>`; };

  stage.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, t, moved: 0, lx: e.clientX, lt: e.timeStamp, v: 0 }; goal = null; });
  stage.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) { drag.moved = 1; setHot(null); stage.setPointerCapture(e.pointerId); }
      if (drag.moved) { t = drag.t - dx / sp; const d = Math.max(1, e.timeStamp - drag.lt); drag.v = drag.v * .6 - .4 * (e.clientX - drag.lx) / sp / d * 1000; drag.lx = e.clientX; drag.lt = e.timeStamp; }
      return;
    }
    if (e.pointerType === 'mouse') setHot(pick(e));
  });
  const drop = () => { if (drag?.moved) vel = Math.max(-6, Math.min(6, drag.v)); drag = null; };
  stage.addEventListener('pointerup', e => { const tap = drag && !drag.moved; drop(); if (tap) { const s = (e.pointerType === 'mouse' && hot) || pick(e); if (s) open(s); } });
  stage.addEventListener('pointercancel', drop);
  stage.addEventListener('pointerleave', () => setHot(null));
  stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Enter' && near) open(near); else return; e.preventDefault(); });
  q('.gbar').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { setPlay(false); step(+b.dataset.s); } else setPlay(!playing); };
  const ro = new ResizeObserver(size); ro.observe(stage);
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }); io.observe(stage);
  setPlay(playing); size(); requestAnimationFrame(frame);
  return () => { alive = false; ro.disconnect(); io.disconnect(); };
}
