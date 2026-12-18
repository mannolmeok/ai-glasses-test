// [평행우주 변호사시험] EMP — 파동이 터지는 순간 스캔하려고 누르고 있을 때만 맞는다. 손을 떼고 있으면 파동이 지나가기만 한다
//   예고: 글 없이 화면만으로 알아챈다. 천장에서 푸른 빛이 번져 책상·손 위로 내려오고(끝이 화면 아래에 닿을 때가 터지기 직전) → 안경 글씨가 위쪽부터 떨리고 잡음 줄이 는다 → 빛이 위로 확 빨려 올라가며 터진다. 전부 예고 길이(tune.multi_emp_warn)에 맞춰 늘고 준다
//   맞으면: 하던 스캔이 사라지고 tune.multi_emp_off 초 동안 스캔이 안 된다. 안경은 꺼지지 않는다 (E.dead 를 쓰지 않는다). 시간이 지나면 저절로 돌아온다
//   연출: 파동이 위에서 내려오며 지나간 줄부터 → 크게 깨짐(가로로 찢기고 어긋남 · 빨강·하늘 색 갈라짐 · 다른 우주의 안경 화면이 겹침) → 군데군데 남은 오류(갈수록 드물게 튄다) → 위에서부터 줄이 맞춰지며 복귀
//   막힌 동안 안경 화면의 '준비' 자리(READY · 필터 준비 · 연속 칸 줄 · 생각 기록)는 다시 켜는 중 + 남은 시간만큼 차는 눈금으로 바뀐다: 그리는 쪽이 back(E) 로 0~1 을 받아 간다
//   깨지는 건 안경 화면 층(HUD 캔버스)뿐이다. 교실(3D)·시험지·카메라·자막·안경테는 그대로 둔다. 화면을 끄거나 어둡게 하거나 번쩍이지 않는다
//   world3d.js 뒤처리가 sky() 로 내려온 빛을 3D 화면에 칠하고 천장 등을 물들인다 / exam-art.js 가 glow()·fuzz() 로 천장 빛과 잡음 줄을 그린다
//   game.js: stepPulse 가 hit(), updateExam 이 step() · E.empHit 로 스캔을 막는다 / exam-art.js drawExamHud 와 game.js 의 장비 방울 그리기가 begin()·end() 로 안경 화면 층을 감싸고 wave() 로 파동을 그린다
const EMPG = (() => {
  const V = { pass: 0.6, big: 1.5, lock: 1.5, gap: [0.6, 1.3], kick: 0.18 }; // 파동이 지나가는 시간 · 크게 깨진 때까지 · 줄이 맞춰지는 시간 · 남은 오류가 튀는 간격(처음 → 나중) · 한 번 튀는 길이 (초, 임시값). 막힌 시간이 바뀌면 남은 오류 구간만 길어지고 짧아진다
  const W = 640, H = 360, RED = '#ff3d62', CYAN = '#38d2ff';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rnd = n => { const x = Math.sin(n * 12.9898 + 4.137) * 43758.5453; return x - Math.floor(x); };
  const err = []; const oops = (w, e) => { const m = w + ': ' + String(e && e.message || e); if (err.length < 12 && !err.includes(m)) err.push(m); };
  const front = t => -20 + 470 * t / V.pass; // 파동 앞줄이 지금 내려온 높이 (화면 좌표 y)

  // ---------- 규칙 ----------
  function hit() { // 파동이 터지는 순간 스캔 중이었다
    E.empHit = { t: 0, dur: tune.multi_emp_off, sd: Math.floor((E.clockT || 0) * 61) % 997, press: false, pr: 0, pt: 9, wn: 0, gh: null };
    E.scan = 0; msHit({ emp: 1 }); sfx.warp();
  }
  function step(dt) { const h = E.empHit; if (!h) return; h.t += dt; h.pt = h.press && !h.was ? 0 : h.pt + dt; h.was = h.press; // pt: 스캔하려고 누른 뒤 지난 시간
    h.wn = clamp(h.wn + (E.pulse && E.pulse.warn > 0 ? dt / 0.15 : -dt / 0.3), 0, 1); if (h.t >= h.dur) E.empHit = null; } // wn: 깨진 채로 다음 예고가 왔다 → 튀는 걸 멈춰 천장의 푸른빛이 보이게 한다
  const back = E0 => E0 && E0.empHit ? clamp(E0.empHit.t / E0.empHit.dur, 0, 0.999) : null; // 막힌 동안 0~1 (다시 켜지기까지), 아니면 null
  const on = () => { const h = typeof E !== 'undefined' && E && E.empHit; return h && !E.caught && !E.result && !E.intro && !(E.over && E.endT > 0.5) && !(typeof STEALTH !== 'undefined' && STEALTH.busy()) ? h : null; }; // 추궁 화면(스텔스 5단계)은 읽혀야 하므로 그동안은 안 찢는다

  // ---------- 예고: 빛이 지금 어디까지 내려왔나 ----------
  const Q = { pull: 0.2, rise: 0.18, tail: 0.14, amp: 2.2 }; // 터지기 직전 빨려 올라가는 시간 · 처음 번지는 시간 · 터진 뒤 천장 빛이 걷히는 시간 (초) · 안경 글씨 떨림 폭 (임시값)
  let fin = null; // 시험이 끝났거나 적발된 때 { e 그 시험, t 그때의 endT }
  function sky() { // { y 빛 끝의 높이 0(맨 위)~1(맨 아래), a 세기 0~1, ph 아래로 흐르는 물결(갈수록 빨라진다), top 천장에 모인 빛 0~1, f 찬 정도, g 빨려 올라가는 정도, t 지난 시간 } 또는 null
    const p = typeof E !== 'undefined' && E && E.T && E.T.pulse === 'emp' && E.pulse; if (!p || !(p.warn > 0 || p.active > 0) || E.start > 0 || E.intro || E.result || E.breakT > 0 || (typeof STEALTH !== 'undefined' && STEALTH.busy())) return null;
    if (!(E.caught || E.over)) fin = null; else if (!fin || fin.e !== E) fin = { e: E, t: E.endT }; // 적발 장면은 endT 가 음수에서 시작하므로 그때부터 지난 시간으로 잰다
    const k = fin ? clamp(1 - (E.endT - fin.t) / 0.25, 0, 1) : 1; if (k <= 0) return null; // 시험이 끝나거나 적발되면 바로 걷힌다
    if (!(p.warn > 0)) { const u = 1 - (0.6 - p.active) / Q.tail; return u > 0 ? { y: 0, a: 0, ph: 0, top: u * k, f: 1, g: 1, t: 0, warn: false } : null; }
    const D = p.dur || tune.multi_emp_warn, t = Math.max(0, D - p.warn), pull = Math.min(Q.pull, D * 0.2), f = clamp(t / (D - pull), 0, 1), g = clamp(1 - p.warn / pull, 0, 1), up = g * g * (3 - 2 * g), in0 = smooth(t / Math.min(Q.rise, D * 0.2));
    return { y: (0.18 + 0.87 * Math.pow(f, 1.35)) * (1 - up), a: in0 * (0.6 + 0.4 * f) * (1 - 0.5 * up) * k, ph: 1.1 * t + 1.3 * t * f, top: in0 * (0.35 + 0.35 * f + 0.3 * up) * k, f, g, t, warn: true };
  }
  const charging = () => { const s = !on() && sky(); return !!(s && s.warn && E.ar && !E.dead && E.pulseCut > 0); }; // 안경 글씨가 떨리는 동안
  function glow(k) { // 천장의 푸른 빛 (안경 글씨 밑)
    const s = sky(); if (!s || s.top <= 0.01) return; const b = k.b, S = b.canvas.width / W, h = H * (0.45 - 0.13 * s.g), a = 0.78 * s.top * (0.94 + 0.06 * Math.sin(s.ph * 6.2832));
    b.save(); b.setTransform(S, 0, 0, S, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; const gr = b.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(150,210,255,${a})`); gr.addColorStop(0.45, `rgba(150,210,255,${a * 0.42})`); gr.addColorStop(1, 'rgba(150,210,255,0)'); b.fillStyle = gr; b.fillRect(0, 0, W, h); b.restore();
  }
  function fuzz(k, now) { // 정전기 잡음 줄: 빛이 내려온 데까지만, 찰수록 많아진다. 짧게 끊어진 줄이라 스캔 줄(화면을 가로지르는 한 줄)과 다르다
    const s = sky(); if (!s || !s.warn || !(E.pulseCut > 0)) return; const b = k.b, n = Math.round((5 + 30 * s.f * s.f) * (1 - 0.6 * s.g)), tk = Math.floor(now * 15), yf = (s.y + 0.06) * H, SH = typeof ITEMS !== 'undefined' && ITEMS.shieldIns ? ITEMS.shieldIns(E) : 0; // SH: 전파 차단 안경줄이 있으면 렌즈 둘레의 막에서 멈춘다
    for (let i = 0; i < n; i++) { const r = rnd(i * 3.1 + tk * 7.7), y = Math.floor(rnd(i * 5.3 + tk * 2.9) * yf), w = 14 + Math.floor(96 * rnd(i * 1.7 + tk) ** 2), x = Math.floor(r * (W + w)) - w, mid = paper() && x + w > 190 && x < 450 && y > 60; // 시험지 글씨 위에는 옅게
      b.globalAlpha = (mid ? 0.22 : 0.5) * (0.5 + 0.5 * s.f) * Math.min(1, E.pulseCut * 1.5); const c = i % 3 ? '#bfe0ff' : '#ffffff';
      if (SH && y > SH && y < H - SH) { const a0 = Math.max(x, 0), a1 = Math.min(x + w, SH), z0 = Math.max(x, W - SH), z1 = Math.min(x + w, W); if (a1 > a0) k.R(a0, y, a1 - a0, 1, c); if (z1 > z0) k.R(z0, y, z1 - z0, 1, c); } else k.R(x, y, w, 1, c); }
    b.globalAlpha = 1;
  }
  function tremble(b, s) { // 떠 둔 안경 화면을 가는 띠로 다시 얹는다: 빛이 닿은 줄만 잔잔하게 떨린다 (화면 전체나 교실은 안 흔든다)
    const w = A1.width, S = w / W, T1 = 6.2832 * (2.6 * s.t + 1.6 * s.t * s.f), T2 = 6.2832 * (3.7 * s.t + 2.2 * s.t * s.f), yf = s.y * H, A = Q.amp * (0.3 + 0.7 * s.f) * Math.min(1, E.pulseCut * 1.5) * (typeof ITEMS !== 'undefined' && ITEMS.shieldIns && ITEMS.shieldIns(E) ? 0.3 : 1);
    raw(b, g => { g.globalCompositeOperation = 'copy'; g.drawImage(A0, 0, 0); g.globalCompositeOperation = 'source-over'; let y0 = 0, d0 = null;
      const put = (a, z, d) => { const p = Math.round(a * S), q = Math.round(z * S) - p; if (q > 0) g.drawImage(A1, 0, p, w, q, d, p, w, q); };
      for (let y = 0; y <= H; y++) { const m = clamp((yf - y) / 50, 0, 1), d = y >= H ? null : Math.round(A * m * S * (0.7 * Math.sin(y * 0.13 + T1) + 0.3 * Math.sin(y * 0.37 - T2))); if (d !== d0) { if (d0 != null) put(y0, y, d0); y0 = y; d0 = d; } } });
  }

  // ---------- 이번 순간의 깨진 모양: 가로 띠 목록 { y, h, dx 어긋남, ch 색 갈라짐, g 겹쳐 비칠 다른 우주 화면, ga 그 세기, gx } + 화면 전체에 옅게 비치는 정도 + 맞춰지는 줄 ----------
  const ROW = { used: [306, 324], chrono: [160, 188], stealth: [326, 352], hack: [306, 326], brain: [234, 250], proto: [112, 138], mil: [284, 312], contact: [316, 340] }; // 다시 켜는 중 글과 눈금이 있는 줄: 튀는 순간에만 조금 어긋난다 (읽혀야 한다)
  const paper = () => E.layout === 'room' && E.view === 'paper'; // 시험지를 보는 중
  function cut(seed, lo, hi) { const a = []; let y = 0, i = 0; while (y < H) { const r = rnd(seed + i * 3.7), h = Math.min(H - y, Math.round(lo + r * r * (hi - lo))); a.push([y, h]); y += h; i++; } return a; }
  function shape(h) {
    const t = h.t, LK = h.dur - V.lock, sd = h.sd, rw = ROW[hudStage(E)] || [0, 0], held = (y, hh) => y < rw[1] && y + hh > rw[0], k0 = E.over ? clamp(1 - E.endT / 0.5, 0, 1) : 1, o = { b: [], l: [], all: 0, dup: 0, dx: 0, line: null };
    if (t >= LK) { // 다시 맞춰짐: 맞춤 줄이 위에서 내려오고, 지나간 줄은 제자리 · 아직인 줄은 어긋난 채
      const p = clamp((t - LK) / V.lock, 0, 1), y = lerp(-8, H + 14, smooth(p)); o.line = y;
      for (let i = 0; i < H / 9; i++) { const y0 = i * 9, k = y0 + 9 <= y ? 0 : clamp((y0 - y) / 110, 0.2, 1) * (0.4 + 0.6 * (1 - p)) * (1 - 0.6 * h.wn) * (held(y0, 9) ? 0.15 : 1); o.b.push({ y: y0, h: 9, dx: k ? (Math.sin(y0 * 0.037 + sd) * 17 + (i % 3 - 1) * 4) * k : 0, ch: 2.6 * k }); }
    } else if (t < V.big) { // 크게 깨짐
      const a = t < V.pass ? 1 : lerp(1, 0.5, (t - V.pass) / (V.big - V.pass)), tk = Math.floor(t * 10), tg = Math.floor(t * 4), yf = t < V.pass ? front(t) : 999;
      cut(sd + tk * 5.3, 5, 48).forEach(([y, hh], i) => { if (y > yf) { o.b.push({ y, h: hh, dx: 0, ch: 0 }); return; }
        const s = sd + tk * 31 + i * 7.1, r = rnd(s), sg = rnd(s + 1) < 0.5 ? -1 : 1, big = r < 0.5; o.b.push({ y, h: hh, dx: sg * (big ? 14 + 74 * Math.pow(rnd(s + 2), 1.6) : 7 * rnd(s + 2)) * a * (held(y, hh) ? 0.35 : 1), ch: (2.4 + 5 * rnd(s + 3)) * a });
        if (big) { const right = rnd(s + 4) < 0.5, len = paper() ? 40 + 100 * rnd(s + 5) : 60 + 260 * rnd(s + 5); o.l.push({ x: right ? W - len : 0, w: len, y, c: Math.floor(rnd(s + 6) * 3), a: 0.75 * a }); } }); // 찢긴 자리의 금: 양 끝에서만 (시험지 위에는 긋지 않는다)
      for (let i = 0; i < 9; i++) { const y = i * 40, s = sd + tg * 17 + i * 5.9; if (y > yf || rnd(s) > 0.72) continue; o.b.push({ y, h: 40, g: rnd(s + 1) < 0.55 ? 0 : 1, ga: (0.75 + 0.25 * rnd(s + 2)) * Math.min(1, a * 1.3), gx: (rnd(s + 3) - 0.5) * 44 * a }); } // 다른 우주의 안경 화면이 띠로 끼어든다 (1초에 네 번만 바뀐다)
      if (t >= V.pass * 0.8) { const c = 1 - smooth((t - 1) / (V.big - 1)); o.all = 0.34 * c; o.dup = 0.34 * c; o.dx = (rnd(sd + tg) < 0.5 ? -1 : 1) * (16 + 12 * rnd(sd + tg * 3)) * a; } // 화면 전체가 옅게 한 번 더 겹쳤다가 크게 깨진 때가 끝나기 전에 걷힌다
    } else { // 군데군데 남은 오류: 대체로 읽히고, 짧게 한 번씩 튄다 (처음엔 자주, 갈수록 드물게). 스캔하려고 누르면 그때 한 번 더 튄다
      const u = t - V.big, len = Math.max(0.01, LK - V.big), f = 1 - u / len, gapAt = x => lerp(V.gap[0], V.gap[1], x / len); let n = 0, u0 = 0; while (u >= u0 + gapAt(u0)) { u0 += gapAt(u0); n++; }
      const a = Math.max(0.4 + 0.4 * f, h.pr * 0.8) * (1 - 0.8 * h.wn), kick = h.wn < 0.5 && (u - u0 < V.kick * (0.9 + 0.5 * rnd(sd + n)) || h.pt < V.kick * 1.6), tk = Math.floor(t * 10);
      if (kick) { cut(sd + tk * 4.1, 8, 60).forEach(([y, hh], i) => { const s = sd + tk * 23 + i * 6.7, r = rnd(s), sg = rnd(s + 1) < 0.5 ? -1 : 1; o.b.push({ y, h: hh, dx: r < 0.4 ? sg * (5 + 34 * rnd(s + 2)) * a * (held(y, hh) ? 0.35 : 1) : 0, ch: r < 0.6 ? 3.4 * a * rnd(s + 3) + 0.6 : 0.6 }); });
        o.all = 0.16 * a; for (let i = 0; i < 9; i++) { const s = sd + n * 19 + i * 4.3; if (rnd(s) < 0.4) o.b.push({ y: i * 40, h: 40, g: rnd(s + 1) < 0.5 ? 0 : 1, ga: 0.5 * a, gx: (rnd(s + 2) - 0.5) * 26 * a }); } } // 다른 우주의 화면은 튀는 순간에만 비친다
      else { const m = []; for (let i = 0; i < 4; i++) { const q = [Math.round(rnd(sd + n * 13 + i * 3.3) * 22) + [18, 112, 196, 300][i], Math.round(6 + 12 * rnd(sd + n * 11 + i)), (rnd(sd + n * 7 + i * 5) < 0.5 ? -1 : 1) * (3 + 8 * rnd(sd + n * 3 + i)) * a]; if (!held(q[0], q[1])) m.push(q); }
        let y = 0; for (const [y0, hh, dx] of m) { o.b.push({ y, h: y0 - y, dx: 0, ch: 0 }); o.b.push({ y: y0, h: hh, dx, ch: 2 * a }); y = y0 + hh; } o.b.push({ y, h: H - y, dx: 0, ch: 0 }); }
    }
    if (k0 < 1) { o.all *= k0; o.dup *= k0; for (const q of o.l) q.a *= k0; for (const q of o.b) { if (q.dx) q.dx *= k0; if (q.ch) q.ch *= k0; if (q.ga) q.ga *= k0; } } // 깨진 채 시험이 끝나면 0.5초에 걸쳐 맞춰진다
    return o;
  }

  // ---------- 다른 우주의 안경 화면: 게임의 진짜 안경 화면 그리기를 값만 바꿔 한 번 그려 둔다 (맞은 순간 두 장) ----------
  const cvs = (c, w, h) => { if (!c) c = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
  let GC = [null, null], A0 = null, A1 = null, T1 = null, T2 = null;
  function ghosts(h, b, now) {
    if (h.gh && h.gw === b.canvas.width) return h.gh; h.gw = b.canvas.width; const st = hudStage(E), n = E.qs.length;
    const two = { used: ['chrono', 'stealth'], chrono: ['used', 'stealth'], stealth: ['used', 'chrono'], brain: ['used', 'chrono'], hack: ['used', 'chrono'] }[st] || ['used', 'chrono'];
    h.gh = two.map((kind, i) => { const c = GC[i] = cvs(GC[i], b.canvas.width, b.canvas.height), g = c.getContext('2d');
      try { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); g.setTransform(b.getTransform()); g.imageSmoothingEnabled = false;
        const k2 = makeKit(g), other = Object.assign({}, E, { timeLeft: clamp(E.timeLeft + [-47, 38][i], 7, 599), qi: (E.qi + [5, 9][i]) % n, sus: [0.62, 0.27][i], scan: 0, ai: false, fb: null, rising: false, hint: null, empHit: null, hudAt: null }), q = other.qs[other.qi], sec = Math.ceil(other.timeLeft);
        if (kind === 'chrono') SCAN.other(g, other, now); else if (kind === 'stealth') STEALTH.other(g, other, now);
        else drawStageHud(k2, LAYOUTS.land, other, now, kind, HUD_INK[kind], sec, 0, true, q); // 'READY' 줄(drawStageFx)은 안 그린다: 막힌 동안 '다시 켜는 중' 과 헷갈린다
      } catch (e) { oops('ghost ' + kind, e); }
      return c; });
    return h.gh;
  }

  // ---------- 안경 화면 층만 따로 떠서 찢기 ----------
  let open = false;
  const raw = (g, f) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; try { f(g); } finally { g.restore(); } };
  const copy = (c, src) => { c = cvs(c, src.width, src.height); raw(c.getContext('2d'), g => { g.globalCompositeOperation = 'copy'; g.drawImage(src, 0, 0); }); return c; };
  const tint = (c, src, col, rows) => { c = cvs(c, src.width, src.height); raw(c.getContext('2d'), g => { if (rows) { g.beginPath(); for (const [y, hh] of rows) g.rect(0, y, c.width, hh); g.clip(); } g.clearRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); g.drawImage(src, 0, 0); }); return c; }; // 그 색 한 가지로. 반투명 칸 바탕은 거의 빠지고 글씨·선만 남는다. rows: 쓸 줄만 칠한다
  function begin(k) { // 지금까지 그린 것을 치워 두고 빈 판에 안경 화면을 그리게 한다
    open = false; if (!on() && !charging()) return; try { A0 = copy(A0, k.b.canvas); raw(k.b, g => g.clearRect(0, 0, A0.width, A0.height)); open = true; } catch (e) { oops('begin', e); }
  }
  function end(k, now, first) { // 그려진 안경 화면을 떠서, 치워 둔 것 위에 찢어진 모양으로 다시 얹는다. first: 다른 우주 화면과 맞춤 줄은 한 프레임에 한 번만
    if (!open) return; open = false; if (!on()) { try { A1 = copy(A1, k.b.canvas); tremble(k.b, sky()); } catch (e) { oops('tremble', e); } return; } const h = on(), b = k.b, cv = b.canvas, w = cv.width, S = w / W;
    try {
      A1 = copy(A1, cv); const o = shape(h), cb = o.b.filter(q => q.g == null && q.ch > 0.4); if (cb.length) { const sum = cb.reduce((a, q) => a + q.h, 0), rows = sum < H * 0.6 ? cb.map(q => [Math.floor(q.y * S), Math.ceil(q.h * S) + 1]) : null; T1 = tint(T1, A1, RED, rows); T2 = tint(T2, A1, CYAN, rows); } const gh = first ? ghosts(h, b, now) : null;
      raw(b, g => { g.globalCompositeOperation = 'copy'; g.drawImage(A0, 0, 0); g.globalCompositeOperation = 'source-over';
        const strip = (src, q, dx) => { const y = Math.round(q.y * S), hh = Math.round((q.y + q.h) * S) - y; if (hh <= 0) return; const x = Math.round(dx * S); g.drawImage(src, 0, y, w, hh, x, y, w, hh); if (x) g.drawImage(src, 0, y, w, hh, x > 0 ? x - w : x + w, y, w, hh); }; // 밀려난 쪽은 반대편으로 이어진다 (빈 자리가 생기지 않게)
        if (gh) { if (o.all > 0.01) { g.globalAlpha = o.all; g.drawImage(gh[0], Math.round(5 * S * Math.sin(h.t * 2.1)), 0); } for (const q of o.b) if (q.g != null) { g.globalAlpha = q.ga; strip(gh[q.g], q, q.gx); } }
        if (o.dup > 0.01) { g.globalAlpha = o.dup; strip(A1, { y: 0, h: H }, o.dx); }
        for (const q of o.b) { if (q.g != null) continue; if (q.ch > 0.4) { g.globalAlpha = 0.8 * clamp(q.ch / 2, 0, 1); strip(T1, q, q.dx - q.ch); strip(T2, q, q.dx + q.ch); } g.globalAlpha = 1; strip(A1, q, q.dx); }
        if (gh) { const ink = HUD_INK[hudStage(E)] || '#9fe0ff'; for (const q of o.l) { g.globalAlpha = q.a; g.fillStyle = [ink, RED, CYAN][q.c]; g.fillRect(Math.round(q.x * S), Math.round(q.y * S), Math.round(q.w * S), Math.max(1, Math.round(S))); } }
        if (gh && o.line != null && o.line > 0 && o.line < H) { const y = o.line * S, gr = g.createLinearGradient(0, y - 16 * S, 0, y), c = HUD_INK[hudStage(E)] || '#9fe0ff', [r, gg, bb] = hexRgb(c); gr.addColorStop(0, `rgba(${r},${gg},${bb},0)`); gr.addColorStop(1, `rgba(${r},${gg},${bb},0.2)`); g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, y - 16 * S, w, 16 * S); g.globalAlpha = 0.8; g.fillStyle = c; g.fillRect(0, Math.round(y), w, Math.max(1, Math.round(S))); }
      });
    } catch (e) { oops('end', e); }
  }

  // ---------- 파동: 천장에서 내려와 지나간다 (맞든 피하든 늘 보인다) ----------
  function wave(k, t) { if (typeof STEALTH !== 'undefined' && STEALTH.busy()) return; // 추궁 동안은 시험이 멈춰 파동도 멈춘다: 호가 화면에 얼어붙어 보이지 않게
    const b = k.b, S = b.canvas.width / W, f = clamp(t / V.pass, 0, 1), y = front(t), cy = -70, fade = 1 - 0.45 * f;
    b.save(); b.setTransform(S, 0, 0, S, 0, 0); b.globalCompositeOperation = 'source-over';
    const arc = (r, a, lw, c) => { if (r <= 2) return; b.globalAlpha = a; b.lineWidth = lw; b.strokeStyle = c; b.beginPath(); b.ellipse(W / 2, cy, r * 1.7 + 90, r, 0, 0, Math.PI); b.stroke(); }, R = y - cy;
    for (let i = 0; i < 9; i++) arc(R - 5 - i * 9, 0.2 * fade * (1 - i / 9), 9.5, '#9fd0ff'); // 뒤에 끌리는 푸른 빛
    arc(R, 0.95 * fade, 3.6, '#e6f4ff'); arc(R - 13, 0.5 * fade, 1.2, '#cfe6ff'); arc(R + 8, 0.35 * fade, 1, '#cfe6ff');
    b.restore();
  }
  return { V, Q, hit, step, on, back, sky, charging, glow, fuzz, begin, end, wave, err, _shape: shape };
})();
