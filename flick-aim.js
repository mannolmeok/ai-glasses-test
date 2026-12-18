// flick-aim.js — [t111 시안 → t116 테스트판 기본] 튕기는 지우개를 직접 조준해서 튕긴다 (?flick=old 면 예전처럼 누르면 바로 3초 유인)
// 12-08 승민 (다시 보기 보드 r_flick '다 — 그대로, 그사이 감독관이 돌아볼 수 있어요'):
//   ① 장비 키(Q E R 중 지우개 자리)나 버튼을 누르면 고개가 0.3초에 내 책상 위로 내려가 손과 지우개가 보인다
//   ② 세기 막대가 1.2초 주기로 오르내린다 → 한 번 더 누른 순간(휴대폰은 화면 아무 데나 톡)의 세기로 튕긴다
//   ③ 지우개가 책상 위를 스치고 오른쪽 통로 바닥을 튀며 날아간다.
//      세게 → 멀리: 감독관들이 떨어진 자리를 본다 (1.5~4초, 셀수록 오래)
//      약하게(막대 아래 1/4) → 내 책상 옆 바닥에 떨어져 가장 가까운 감독관이 주우러 내 자리까지 온다 (그동안 스캔하면 위험)
//   ④ 원래 시점으로.
// 조준하는 동안에도 시간은 흐르고 감독관은 움직인다. 튕기는 순간 누가 나를 보고 있으면 적발 (12-05 승민 규칙 그대로).
// 지우개는 시험 내내 내 책상 오른쪽에 놓여 있다가, 날아간 자리에 남는다 (주우러 온 감독관이 집으면 사라짐).
//   내 책상 옆에 떨어진 지우개를 주우러 오던 감독관이 딴 일로 빠지면(나를 붙잡아 묻기 · 순간이동 · 새 교시) 바닥에 남지 않게:
//   묻던 감독관은 묻기를 마치고 그 자리에서 마저 줍고(resume, stealth-branch.js 가 부른다), 그 밖엔 잠시 뒤 손이 빈 감독관이 주우러 온다.
// 교실형 시험장(책상 줄이 있는 방)에서만 켜진다. 면접·집·보스는 예전처럼 누르면 바로 유인. 숫자는 다 임시값.
// t116: 기본으로 켬. 상점에서 사서 가방에 넣은 지우개(E.it.has.flick)를 시험에서 쓸 때만 조준한다 — 기본 지급은 없다.
// 게임 규칙은 items.js(EFFECT.flick·ptrDown·noScan·update·drawHud), 손은 me-carve.js(window.flickHand),
// 감독관이 바라보는 자리는 world3d.js(staffPlace 의 s.lookP), 입력 막기는 game.js 가 FLK.busy() 로 본다.
const FLK = (() => {
  const ON = new URLSearchParams(location.search).get('flick') !== 'old'; // t116 기본 켬 (?flick=aim 도 그대로 켬)
  const T = { dip: 0.3, per: 1.2, weak: 0.25, see: 0.9, back: 0.45, look: [1.5, 4], g: 9, pick: 0.7, re: [0.45, 0.4], again: 1.5 }; // re: 묻기를 마친 감독관이 마저 줍기까지 · 주운 뒤 서 있는 초 · again: 줍던 사람이 빠진 뒤 다른 감독관이 오기까지
  const lerp = (a, b, k) => a + (b - a) * k, ease = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) * (1 - x), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  let S = null;
  function X() { const x = typeof WORLD !== 'undefined' && WORLD.flk ? WORLD.flk() : null; return x && E && x.tier === E.tier ? x : null; }
  function on() { return ON && !!E && !!E.it && !!E.it.on && !!(E.it.has && E.it.has.flick) && !!X(); } // 가방에 넣은 지우개가 있을 때만
  function st() { if (!S || S.E !== E) S = { E, st: null, t: 0, p: 0, used: false, gone: false, pick: null, path: null, si: 0, rest: null, lk: null, last: 0 }; return S; }
  function busy() { return ON && !!S && S.E === E && !!S.st; }
  function wait() { return busy() && S.st === 'aim'; }
  function rest(x) { const P = x.paper.position; return { x: P.x + 0.24, y: P.y - 0.003, z: P.z - 0.06 }; } // 시험지 오른쪽 · 책상 앞쪽 (저승 촛불과 안 겹치게)

  // ---- 소리 ----
  function snd(kind, vol, x) {
    try {
      const pan = x != null && S && S.rest ? cl((x - S.rest.x) / 2.5, -0.9, 0.9) : 0.3;
      if (kind === 'flick') { toneAt(1250, 0.02, 'square', 0.045, 0, 0.3); noiseAt(0.03, 0.09, 0, 3800, 1.4, 0.3); } // 딱
      else if (kind === 'tok') { const v = vol || 0.1; toneAt(330 + Math.random() * 90, 0.04, 'triangle', v, 0, pan); noiseAt(0.025, v * 0.7, 0, 2400, 2, pan); } // 고무 지우개가 바닥에 톡
      else if (kind === 'slide') noiseAt(0.2, 0.028, 0, 1600, 0.8, pan); // 스르륵
      else if (kind === 'pick') toneAt(600, 0.035, 'triangle', 0.04, 0, pan); // 집어 듦
    } catch (_) { }
  }

  // ---- 날아갈 길: 책상 위 미끄러짐 → 포물선으로 튀기 → 바닥에서 미끄러져 멈춤 ----
  function plan(x, s) {
    const g = T.g, r = s.rest, y0 = r.y, segs = []; let t = 0;
    const add = sg => { sg.t0 = t; t += sg.T; sg.t1 = t; segs.push(sg); return sg; };
    const arc = (a, b, H) => { const ta = Math.sqrt(2 * Math.max(0.001, H - a.y) / g), tb = Math.sqrt(2 * Math.max(0.001, H - b.y) / g); return { kind: 'arc', a, b, H, ta, T: ta + tb }; };
    const slide = (a, b, T0, lin) => ({ kind: 'slide', a, b, T: T0, lin });
    const p1 = { x: r.x + 0.05, y: y0, z: r.z - 0.02 };
    add(slide(r, p1, 0.06, true));
    if (s.weak) { // 책상 오른쪽 끝에서 떨어져 내 자리 옆 바닥에
      const e = { x: x.my.x + 0.37, y: y0, z: p1.z - 0.01 }; add(slide(p1, e, 0.14, true));
      const f1 = { x: x.my.x + 0.5 + rng() * 0.04, y: 0, z: e.z - 0.04 }; add(arc(e, f1, y0 + 0.03)).snd = 1;
      const f2 = { x: f1.x + 0.1, y: 0, z: f1.z - 0.06 }, a2 = add(arc(f1, f2, 0.05)); a2.snd = 0.45; a2.react = true;
      const f3 = { x: f2.x + 0.04, y: 0, z: f2.z - 0.03 }; add(slide(f2, f3, 0.2));
      return { segs, T: t, end: f3, landT: a2.t1 };
    }
    const q = s.q, dMax = Math.max(1.6, p1.z - (x.zFront + 0.4)), d = lerp(1.3, dMax, q);
    const Lx = x.AR + (rng() - 0.5) * 0.3, Lz = p1.z - d, fr = q < 0.34 ? [0.94] : q < 0.67 ? [0.62, 0.32] : [0.5, 0.28, 0.16]; // 셀수록 바닥에서 여러 번 튄다
    const pt = k => ({ x: lerp(p1.x, Lx, Math.min(1, k * 1.8)), y: 0, z: lerp(p1.z, Lz, k) }); // 첫 도약에 통로로 넘어가 통로를 따라 앞으로
    let a = p1, k = 0, last = null;
    fr.forEach((f, i) => { k += f; const b = pt(k), H = i === 0 ? y0 + 0.1 + 0.28 * q : (0.16 + 0.22 * q) * Math.pow(0.5, i - 1); last = add(arc(a, b, H)); last.snd = Math.pow(0.7, i); a = b; });
    last.react = true;
    const e = pt(1); add(slide(a, e, 0.22 + 0.15 * q));
    return { segs, T: t, end: e, landT: last.t1 };
  }
  function at(P, t) { // 그 시각의 지우개 자리
    let sg = P.segs[P.segs.length - 1]; for (const x of P.segs) if (t < x.t1) { sg = x; break; }
    const u = cl((t - sg.t0) / sg.T, 0, 1);
    if (sg.kind === 'slide') { const e = sg.lin ? u : out(u); return { x: lerp(sg.a.x, sg.b.x, e), y: lerp(sg.a.y, sg.b.y, e), z: lerp(sg.a.z, sg.b.z, e) }; }
    const tt = u * sg.T, y = tt < sg.ta ? sg.H - 0.5 * T.g * (sg.ta - tt) ** 2 : sg.H - 0.5 * T.g * (tt - sg.ta) ** 2;
    return { x: lerp(sg.a.x, sg.b.x, u), y: Math.max(sg.b.y, y), z: lerp(sg.a.z, sg.b.z, u) };
  }

  // ---- 게임 규칙 (items.js 가 부른다) ----
  function start() { const s = st(), x = X(); if (!x) return false; s.rest = s.rest || rest(x); s.st = 'dip'; s.t = 0; s.p = 0; sfx.turn(); return true; }
  function fire() { // 한 번 더 누른 순간
    const s = st(); if (s.st !== 'aim') return false;
    const w = E.staff.find(o => o.phase === 'watch' && !o.out && !(o.blink > 0) && !o.bribed);
    if (w) { s.st = null; E.sus = 1; E.source = { how: 'watch', by: w }; getCaught(); return true; } // 12-05 승민: 나를 볼 때 튕기면 적발
    const x = X(); if (!x) { s.st = null; return false; }
    s.p0 = s.p; s.weak = s.p < T.weak; s.q = s.weak ? 0 : (s.p - T.weak) / (1 - T.weak);
    s.path = plan(x, s); s.si = 0; s.st = 'fly'; s.t = 0; s.used = true; s.lk = null; snd('flick');
    return true;
  }
  const ok = o => !o.fixed && !o.out && !o.bossCtl && !(o.blink > 0) && o.type !== 'webcam' && !o.check && !o.help && !o.peek && ['stand', 'walk', 'tell', 'watch'].includes(o.phase); // 손이 빈 감독관
  function call(s) { // 내 자리 옆에 떨어진 지우개: 가장 가까운 감독관이 주우러 온다 (오른쪽 통로 먼저)
    const my = typeof WORLD !== 'undefined' && WORLD.uwMyU ? WORLD.uwMyU() : 0.45;
    const c = E.staff.filter(ok).sort((a, b) => (a.side === 'R' ? 0 : 1) - (b.side === 'R' ? 0 : 1) || Math.abs(a.u - my) - Math.abs(b.u - my))[0];
    if (c) { c.check = { kind: 'eraser', stage: 'go', k: 0, t: 0, u0: c.u, go: cl(Math.abs(c.u - my) * 3.2, 1.2, 2.6) }; c.phase = 'check'; c.t = 0; s.pick = c; }
  }
  const lying = s => !!s && s.E === E && s.used && s.weak && !s.gone && !!s.path && s.st !== 'fly'; // 내 책상 옆 바닥에 지우개가 떨어져 있다
  function resume(o, u0) { // stealth-branch.js: 지우개를 주우러 와 있던(오던) 감독관이 나를 붙잡아 묻기를 마쳤다 → 그 자리에서 마저 줍고 돌아간다. 주울 게 없으면 false
    if (!ON || !lying(S) || !o) return false;
    o.check = { kind: 'eraser', stage: 'at', k: 1, t: T.re[0] + T.re[1], pk: T.re[0], u0: u0 != null ? u0 : o.u }; o.phase = 'check'; S.pick = o; return true;
  }
  function react(s) { // 지우개가 마지막으로 바닥에 닿았다
    const L = s.path.end;
    if (s.weak) { call(s); return; }
    const dur = lerp(T.look[0], T.look[1], s.q); // 셀수록 멀리 가서 오래 본다
    for (const o of E.staff) if (ok(o)) { setPhase(o, 'stand', dur); o.away = true; o.lookP = { x: L.x, z: L.z }; }
  }
  function step(dt) { // ITEMS.update 가 매 프레임
    if (!ON || !S || S.E !== E) return;
    const s = S;
    if (s.pick) { const c = s.pick.check; if (!c || c.kind !== 'eraser') s.pick = null; else if (c.stage === 'at' && !s.gone && (c.pk != null ? (c.pk -= dt) <= 0 : tune.check_time - c.t > T.pick)) { s.gone = true; snd('pick', 0, s.path && s.path.end.x); } } // pk: 묻기 뒤 마저 줍는 감독관
    if (lying(s) && !s.pick && !s.st && !E.caught && !E.over && !E.intro && !(E.start > 0) && !(E.breakT > 0) && !E.finalQ) { s.lone = (s.lone || 0) + dt; if (s.lone >= T.again) { s.lone = 0; call(s); } } else s.lone = 0; // 줍던 감독관이 딴 일로 빠졌다(순간이동 · 새 교시): 잠시 뒤 손이 빈 감독관이 주우러 온다
    if (!s.st) return;
    if (E.caught || E.over || E.intro || E.start > 0 || E.breakT > 0 || E.finalQ) { s.st = null; return; } // 끊기면 바로 원래 시점 (조준만 했으면 쓴 것으로 안 셈)
    s.t += dt;
    if (s.st === 'dip' && s.t >= T.dip) { s.st = 'aim'; s.t = 0; }
    if (s.st === 'aim') { const ph = (s.t / T.per) % 1; s.p = ph < 0.5 ? ph * 2 : 2 - ph * 2; } // 0 → 1 → 0
    else if (s.st === 'fly') {
      const P = s.path;
      while (s.si < P.segs.length && s.t >= P.segs[s.si].t1) { const sg = P.segs[s.si++];
        if (sg.kind === 'arc') { const d = Math.hypot(sg.b.x - s.rest.x, sg.b.z - s.rest.z); snd('tok', 0.12 * (sg.snd || 1) * cl(1.6 / (1 + d * 0.45), 0.3, 1), sg.b.x); }
        if (sg.react) { react(s); if (!s.weak) snd('slide', 0, sg.b.x); } }
      if (s.t >= P.T) { s.st = 'see'; s.t = 0; }
    } else if (s.st === 'see' && s.t >= T.see) { s.st = 'back'; s.t = 0; }
    else if (s.st === 'back' && s.t >= T.back) s.st = null;
  }

  // ---- 안경 화면: 지우개 옆 세기 막대 (아래 1/4 = 내 자리 옆에 떨어지는 칸) ----
  function draw(k, L, INK) {
    if (busy() && S.path && (S.st === 'fly' || S.st === 'see') && WORLD.projEx) return track(k, L, INK);
    if (!busy() || (S.st !== 'aim' && S.st !== 'dip') || !S.rest || !WORLD.projEx) return;
    const r = S.rest, pt = WORLD.projEx(r.x + 0.04, r.y + 0.03, r.z); if (!pt) return;
    const a = S.st === 'dip' ? cl(S.t / T.dip, 0, 1) : 1, b = k.b, h = 74, w = 8, x = Math.round(cl(pt[0] + 34, 60, L.W - 24)), y = Math.round(cl(pt[1] - h + 10, 24, L.H - h - 12));
    const f = S.st === 'aim' ? S.p : 0, fy = y + h * (1 - f);
    b.globalAlpha = 0.55 * a; k.R(x - 3, y - 3, w + 6, h + 6, '#05060a');
    b.globalAlpha = 0.45 * a; k.R(x, y + h * (1 - T.weak), w, h * T.weak, '#ff5a4a');
    b.globalAlpha = 0.95 * a; k.R(x, fy, w, y + h - fy, f < T.weak ? '#ff8a7a' : INK);
    b.globalAlpha = a; k.frame(x - 1, y - 1, w + 2, h + 2, INK, 1); k.R(x - 4, Math.round(fy) - 1, w + 8, 2, '#ffffff');
    b.globalAlpha = 1;
  }

  function track(k, L, INK) { // 날아가는 지우개를 안경이 잡아 준다: 모서리 괄호 + 지나온 자리 점 몇 개 (글씨 없음)
    const s = S, P = s.path, b = k.b, tt = s.st === 'fly' ? s.t : P.T, p = at(P, tt), c = WORLD.projEx(p.x, p.y + 0.013, p.z); if (!c) return;
    const a = s.st === 'see' ? cl(1 - (s.t - T.see + 0.35) / 0.35, 0, 1) : 1; if (a <= 0) return;
    for (let i = 1; i <= 7; i++) { const t0 = tt - i * 0.06; if (t0 < 0.05) break; const q = at(P, t0), d = WORLD.projEx(q.x, q.y + 0.013, q.z); if (!d) continue; b.globalAlpha = a * 0.55 * (1 - i / 8); k.R(Math.round(d[0]) - 1, Math.round(d[1]) - 1, 2, 2, INK); }
    const r = s.st === 'see' ? 9 + 2 * Math.max(0, Math.sin(s.t * 9)) : 9, x = Math.round(c[0]), y = Math.round(c[1]), l = 5;
    b.globalAlpha = a * 0.95;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.R(x + sx * r - (sx > 0 ? 1 : 0), y + sy * r - (sy > 0 ? 1 : 0), -sx * l, 1, INK); k.R(x + sx * r - (sx > 0 ? 1 : 0), y + sy * r - (sy > 0 ? 1 : 0), 1, -sy * l, INK); }
    b.globalAlpha = 1;
  }

  // ---- 3D: 지우개 · 카메라 ----
  const V3 = THREE.Vector3;
  let GEO = null, GEOW = false, M = null;
  function load() { // assets/gear/g_eraser (상점 그림과 같은 목각 지우개). 가장 긴 변(z) 1, 바닥 y=0
    if (GEO || GEOW) return; GEOW = true;
    fetch('assets/gear/g_eraser.json?v=g1').then(r => r.json()).then(m => {
      const t0 = atob(m.data), a = new Uint8Array(t0.length); for (let i = 0; i < t0.length; i++) a[i] = t0.charCodeAt(i); const buf = a.buffer; let o = 0; const take = n => { const c = buf.slice(o, o + n); o += n; return c; };
      const q = new Int16Array(take(m.n * 6)), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = q[i] / m.q;
      const uv = new Float32Array(take(m.n * 8)), ix = new Uint16Array(take(m.tris * 6)), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); g.computeBoundingBox();
      const tx = new THREE.Texture(), img = new Image(); tx.flipY = false; tx.anisotropy = 4;
      img.onload = () => { tx.image = img; tx.needsUpdate = true; GEO = { g, map: tx }; if (M) dress(M); };
      img.src = 'assets/gear/g_eraser.jpg?v=g1';
    }).catch(e => console.warn('flick eraser', e));
  }
  const SC = 0.055, HY = 0.241; // 길이 5.5cm · 가운데 높이(모델 단위)
  function dress(m) { if (!GEO || m.model) return; const mm = new THREE.Mesh(GEO.g, new THREE.MeshLambertMaterial({ map: GEO.map })); mm.scale.setScalar(SC); mm.position.y = -HY * SC; m.body.remove(m.box); m.body.add(mm); m.model = mm; }
  function meshFor(EX) {
    if (M && M.sc === EX.scene) return M;
    if (M && M.sc) M.sc.remove(M.g);
    const g = new THREE.Group(), body = new THREE.Group(), box = new THREE.Group(); body.position.y = HY * SC; g.add(body); body.add(box);
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.055), new THREE.MeshLambertMaterial({ color: 0xf2efe6 })), m2 = new THREE.Mesh(new THREE.BoxGeometry(0.0255, 0.0275, 0.034), new THREE.MeshLambertMaterial({ color: 0x2b5f8a }));
    m2.position.z = 0.008; box.add(m1, m2); // 모델이 오기 전: 흰 고무 + 파란 종이 띠
    EX.scene.add(g); M = { sc: EX.scene, g, body, box, model: null }; load(); dress(M); return M;
  }
  function pose(p, tx, ty, tz, fov) { const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z; return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), fov }; }
  function mix(a, b, w) { return { x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), z: lerp(a.z, b.z, w), yaw: lerp(a.yaw, b.yaw, w), pitch: lerp(a.pitch, b.pitch, w), fov: lerp(a.fov, b.fov, w) }; }
  if (ON) (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E0, nowT, EX, cam) => {
    const x = X(), R = E0.it, has = !!(x && x === EX && R && R.on && R.has && R.has.flick);
    if (!has) { if (M && M.sc === EX.scene) M.g.visible = false; return; }
    const s = st(), m = meshFor(EX); s.rest = s.rest || rest(EX);
    const dtD = cl(nowT - (s.last || nowT), 0, 0.1); s.last = nowT;
    // 지우개 자리
    m.g.visible = !s.gone && !(R.uses.flick > 0 && !s.used);
    if (s.st === 'fly' && s.path) { const P = s.path, p = at(P, s.t), lt = cl(s.t / P.landT, 0, 1);
      m.g.position.set(p.x, p.y, p.z); m.g.rotation.y = 1.27 + (s.weak ? 0.8 : 2.2) * out(cl(s.t / P.T, 0, 1)); m.body.rotation.z = -Math.PI * (s.weak ? 2 : 4 + 2 * Math.round(s.q * 3)) * out(lt); }
    else if (s.used && s.path) { const e = s.path.end; m.g.position.set(e.x, e.y, e.z); m.g.rotation.y = 1.27 + (s.weak ? 0.8 : 2.2); m.body.rotation.z = 0; }
    else { m.g.position.set(s.rest.x, s.rest.y, s.rest.z); m.g.rotation.y = 1.27; m.body.rotation.z = 0; } // 가만히: 긴 쪽이 책상 가로로 (살짝 비스듬)
    if (!s.st) return;
    // 카메라: 늘 쓰던 시점(std)에서 조준 시점으로 내려갔다가, 날아가는 지우개를 따라가고, 다시 돌아온다
    const std = { x: cam.position.x, y: cam.position.y, z: cam.position.z, yaw: cam.rotation.y, pitch: cam.rotation.x, fov: cam.fov };
    const r = s.rest, aimP = { x: r.x - 0.05, y: r.y + 0.16, z: r.z + 0.42 }, aim = pose(aimP, EX.AR, r.y - 0.24, r.z - 3.2, 54);
    let me = aim, w = 1;
    if (s.st === 'dip') w = ease(cl(s.t / T.dip, 0, 1));
    else if (s.st === 'aim') { const br = Math.sin(nowT * 1.7) * 0.004; me = Object.assign({}, aim, { pitch: aim.pitch + br }); }
    else { // fly · see · back: 눈높이로 올라오며 지우개(멈춘 뒤엔 그 자리)를 본다
      const P = s.path, tgt = s.st === 'fly' ? at(P, s.t) : P.end;
      if (!s.lk) s.lk = { x: r.x + (EX.AR - r.x) * 0.25, y: r.y - 0.05, z: r.z - 0.8 };
      const kk = 1 - Math.exp(-dtD * 11); s.lk.x += (tgt.x - s.lk.x) * kk; s.lk.y += (tgt.y - s.lk.y) * kk; s.lk.z += (tgt.z - s.lk.z) * kk;
      const up = s.st === 'fly' ? ease(cl(s.t / 0.4, 0, 1)) : 1, top = s.weak ? { x: std.x + 0.45, y: std.y - 0.1, z: std.z - 0.22 } : { x: std.x + 0.18, y: std.y - 0.02, z: std.z } /* 세게: 오른쪽 통로 쪽으로 살짝 몸을 빼서 · 약하게: 책상 오른쪽으로 몸을 기울여 바닥을 내려다본다 (소매에 안 가리게) */, pos = { x: lerp(aimP.x, top.x, up), y: lerp(aimP.y, top.y, up), z: lerp(aimP.z, top.z, up) };
      const dist = Math.hypot(s.lk.x - pos.x, s.lk.y - pos.y, s.lk.z - pos.z);
      me = mix(aim, pose(pos, s.lk.x, s.lk.y, s.lk.z, s.weak ? 52 : cl(60 - dist * 4, 36, 56)), up);
      if (s.st === 'back') w = 1 - ease(cl(s.t / T.back, 0, 1));
    }
    const f = mix(std, me, w);
    cam.position.set(f.x, f.y, f.z); cam.rotation.y = f.yaw; cam.rotation.x = f.pitch;
    if (Math.abs(cam.fov - f.fov) > 0.01) { cam.fov = f.fov; cam.updateProjectionMatrix(); }
  });

  // ---- 손: 조준하는 동안 오른손이 지우개 뒤로, 튕길 때 앞으로 툭 (me-carve.js 가 묻는다) ----
  window.flickHand = U => {
    if (!busy() || !S.rest || !U || !U.REST) return null;
    const s = S, r = s.rest, R0 = U.REST.tip, aimT = new V3(r.x + 0.035, r.y + 0.016, r.z + 0.07), hitT = new V3(r.x + 0.02, r.y + 0.014, r.z - 0.03), pull = z => aimT.clone().add(new V3(0, 0.004, 0.035 * z));
    let tip;
    if (s.st === 'dip') tip = R0.clone().lerp(aimT, ease(cl(s.t / T.dip, 0, 1)));
    else if (s.st === 'aim') tip = pull(s.p); // 셀수록 손이 뒤로 당겨진다
    else if (s.st === 'fly' && s.t < 0.12) tip = pull(s.p0).lerp(hitT, cl(s.t / 0.07, 0, 1));
    else if (s.st === 'fly') tip = hitT.clone().lerp(R0, ease(cl((s.t - 0.12) / 0.3, 0, 1)));
    else tip = R0.clone();
    return { t: tip, b: U.backR };
  };

  return { ON, on, busy, wait, start, fire, step, draw, resume, dbg: () => S }; // dbg: 점검용
})();
