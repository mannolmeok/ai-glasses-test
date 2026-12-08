// [새 틀 5단계 ③ → t104] 시험장 장치 — 12-06 17:17 승민 최종안 '고친 C' 의 공통 10곳 중, 12-07 10:11 승민 피드백 뒤 남은 셋
//   캘리포니아 탐지견: 시험 시작 전에 개가 가방 냄새를 맡고, 가방 속 장비 하나를 무작위로 물어 간다 (압수 · 조사실처럼 아주 가져감)
//   신들의 수능 메두사: 레이더·안경 화면에 안 잡힌다 (고개를 들어 봐야 안다)
//   12-08 승민: 총감독은 아테네(새 목각, 말도 아테네가 한다). 메두사(새 목각)는 저승 망자처럼 돌아다니는 장치 — 통로를 떠돌다가 내가 시험지를 내려다보면
//     쉭쉭 다가와 내 책상 앞에서 시험지를 내려다본다(시험지에 뱀 그림자). 그때 고개를 들면 눈이 마주쳐 3초 굳는다. ?medusa=old 면 예전(아테나 자리에 선 메두사)
//   12-07 뺀 것: 편입 복도 감독관 · 7급 화장실 동행 · 감정평가사 투명 칸막이 · LEET 교시마다 감독관 교대 · SAT 매수된 시험장 · GRE 멀리서 보는 관찰자 · USMLE 쉬는 시간 재검사
//   12-07 10:44 승민: 저승 심장 저울도 뺌 (저승엔 장치가 이미 많다. '평균 의심도 구간 지키기'는 다른 시험 후보로 기록만)
//   12-07 승민 규칙: 게임 속 사건을 글씨(라벨)로 알리지 않는다 → 모습·움직임·소리로. 감독관이 하는 말(자막)만 남긴다
// 새 틀(GLASS.ON)에서만 켜진다. ?venue=old 이면 예전 시험장.
// game.js 가 가방 장비를 정하기 전(dogPick)·시험 시작·매 프레임·시험 끝의 정해진 자리에서 VEN.* 를 부른다. 이 파일은 game.js 보다 먼저 읽힌다
const VEN = (() => {
  const Q = new URLSearchParams(location.search), ON = typeof GLASS !== 'undefined' && GLASS.ON && Q.get('venue') !== 'old';
  const KIND = { calbar: 'dog', gods: 'medusa' };
  const STONE = 3; // 임시값: 메두사와 눈이 마주치면 3초 굳음
  const MED_OLD = Q.get('medusa') === 'old'; // 예전 메두사: 감독관 한 명이 메두사가 되어 지켜보는 동안 고개를 들면 굳음
  const D_IN = 0.8, D_BARK = 2.0, D_DIG = 2.25, D_UP = 2.75, D_OUT = 3.2, D_GONE = 4.3, D_END = 5.2, D_NONE = 3.2; // 탐지견 장면 시각 (물어 갈 때 / 빈 가방이면 D_NONE 에 끝)
  const kind = () => ON && typeof E !== 'undefined' && E && E.ven ? E.ven.kind : null;
  const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; };

  // ---- 탐지견: 가방 장비를 정하기 전에 물어 갈 것 하나를 정한다 (game.js startExam: ITEMS.examStart 바로 앞) ----
  let PICK = null;
  function dogPick(T) {
    PICK = null; if (!ON || STATE.titleBuild || !T || KIND[T.id] !== 'dog' || typeof ITEMS === 'undefined') return;
    const S = ITEMS.st(), packed = S.pack.filter(id => S.own.includes(id)); PICK = { id: null, name: '' };
    if (!packed.length) return;
    const id = packed[Math.floor(rng() * packed.length)], d = ITEMS.DEF[id];
    S.own = S.own.filter(x => x !== id); S.pack = S.pack.filter(x => x !== id); // 압수: 가진 것에서도 빠진다 (조사실 압수처럼)
    PICK.id = id; PICK.name = d ? d.n : id;
    addNews('reg', `${T.name} 입실 탐지견이 ${PICK.name}${josa(PICK.name, '을', '를')} 물어 갔다 (압수)`); save();
  }

  // ---- 시험 시작 (game.js: BOON.bagIntro 다음) ----
  function start(E0, T, N) {
    E0.ven = null; if (!ON || STATE.titleBuild || !KIND[T.id]) return;
    const k = KIND[T.id], V = E0.ven = { kind: k, pt: 0 };
    if (k === 'medusa') { V.stone = 0; V.meet = 0; V.n = 0;
      if (MED_OLD) { const s = E0.staff.find(x => x.name === '아테나' || x.name === '아테네') || E0.staff.find(x => !x.fixed); if (s) { s.name = '메두사'; s.medusa = true; V.med = s; } }
      else V.mz = { phase: 'roam', t: between(tune.medusa_gap_min, tune.medusa_gap_max) * 0.7, side: rng() < 0.5 ? 'L' : 'R', u: 0.86, du: -1, k: 0, stay: 0, hiss: 0, wait: 0 }; }
    else if (k === 'dog') { const P = PICK || { id: null }; PICK = null; V.took = P.id ? { id: P.id, name: P.name } : null;
      if (typeof BOON !== 'undefined' && BOON.bagGeo) BOON.bagGeo({ THREE }); // 가방 모델을 미리 읽어 둔다
      if (!E0.intro) E0.intro = { kind: 'dog', t: 0, dur: V.took ? D_END : D_NONE, took: V.took }; }
  }

  // ---- 매 프레임 (game.js: 감독관 움직인 뒤, 의심 계산 전) ----
  function step(dt) {
    const V = ON && E && E.ven; if (!V) return; V.pt += dt;
    if (V.kind === 'medusa') medStep(V, dt);
  }
  const hiss = (dur, vol, delay = 0) => noiseAt(dur, vol, delay, 6200, 0.9); // 뱀 쉭쉭 (높은 잡음)
  const stoneSfx = () => { toneAt(90, 0.45, 'sawtooth', 0.12); toneAt(60, 0.6, 'square', 0.08, 0.12); noiseAt(0.5, 0.06, 0.05, 500, 0.8); }; // 돌로 굳는 소리
  function medStep(V, dt) { // 예전: 메두사가 나를 보는 동안 고개를 들면(시험지가 아닌 곳을 보면) 0.2초 만에 3초 굳는다 · 새: 아래 mzStep
    if (V.stone > 0) { V.stone -= dt; E.holding = false; if (V.stone <= 0) { V.stone = 0; toneAt(420, 0.08, 'triangle', 0.06); if (E.view === 'medlook') { E.view = 'front'; E.viewT = 0; } } return; }
    if (V.mz) return mzStep(V, V.mz, dt);
    const M = V.med, look = !!M && !M.out && !(M.blink > 0) && M.phase === 'watch', up = E.view !== 'paper';
    if (look && up) { V.meet += dt; if (V.meet >= 0.2) { V.stone = STONE; V.meet = 0; V.n++; E.holding = false; stoneSfx(); } }
    else V.meet = 0;
  }
  function mzStep(V, g, dt) { // 새 메두사 (망자와 같은 틀): 떠돌기 → (시험지를 내려다볼 때) 쉭쉭 다가오기 → 내 책상 앞에서 시험지 내려다보기 → 물러나기
    if (E.over || E.caught || E.start > 0 || E.breakT > 0 || E.finalQ || E.intro) return;
    if (g.phase === 'roam') {
      g.u += g.du * dt * 0.05; if (g.u < 0.08) { g.u = 0.08; g.du = 1; } else if (g.u > 0.92) { g.u = 0.92; g.du = -1; }
      g.t -= dt;
      if (g.t <= 0) { if (E.view === 'paper' && E.viewT >= 1) { Object.assign(g, { phase: 'come', k: 0, from: { side: g.side, u: g.u } }); hiss(0.6, 0.05); hiss(0.4, 0.04, 0.5); } else g.t = 0.8; } // 시험지를 내려다볼 때만 다가온다
    } else if (g.phase === 'come') { g.k += dt / 1.3;
      if (g.k >= 1) { if (E.view !== 'paper') mzGo(g, 0); else Object.assign(g, { phase: 'over', k: 0, stay: between(tune.medusa_stay_min, tune.medusa_stay_max), hiss: 0.2 }); } // 쳐다보고 있으면 그냥 물러난다
    } else if (g.phase === 'over') { g.k += dt; g.hiss -= dt;
      if (g.hiss <= 0) { g.hiss = 0.6 + rng() * 0.5; hiss(0.35, 0.035); } // 머리 위에서 계속 쉭쉭
      if (E.view === 'front' && E.viewT >= 0.35) { // 올려다봤다: 내려다보던 메두사와 눈이 마주쳐 굳는다 (그녀 얼굴을 올려다본 채로)
        V.stone = STONE; V.n++; E.holding = false; stoneSfx(); if (WORLD.hasView && WORLD.hasView('medlook')) { E.view = 'medlook'; E.viewT = 0; } mzGo(g, 0.3); return; }
      if (g.k >= g.stay) mzGo(g, 0);
    } else if (g.phase === 'go') { if (g.wait > 0) { g.wait -= dt; return; } g.k += dt / 1.2;
      if (g.k >= 1) Object.assign(g, { phase: 'roam', side: g.to.side, u: g.to.u, du: rng() < 0.5 ? 1 : -1, t: between(tune.medusa_gap_min, tune.medusa_gap_max) }); }
  }
  function mzGo(g, wait) { Object.assign(g, { phase: 'go', k: 0, wait, to: { side: rng() < 0.5 ? 'L' : 'R', u: 0.2 + rng() * 0.6 } }); }

  // ---- 메두사는 레이더·안경 화면에 안 잡힌다: 렌즈를 그리는 동안만 '그냥 서 있는' 것처럼 (3D 메두사는 그대로 돌아보고, 눈이 초록으로 빛난다) ----
  const MASK = { watch: 1, tell: 1, peek: 1, check: 1 };
  function medMask(E0, fn) {
    const V = ON && E0 && E0.ven, M = V && V.kind === 'medusa' ? V.med : null; if (!M) return fn();
    const ph = M.phase, pre = M.pre; if (MASK[ph]) M.phase = 'stand'; M.pre = false;
    try { return fn(); } finally { M.phase = ph; M.pre = pre; }
  }
  function hidden(s) { return !!(s && s.medusa && kind() === 'medusa'); } // game.js 뉴럴링코 '예감' 소리에서 뺀다

  // ---- 의심 계산 ----
  function frozen() { return kind() === 'medusa' && E.ven.stone > 0; }

  // ---- 렌즈 위 표시 (drawExamHud 를 감싼다) ----
  function drawHud(k, L, E0, now) {
    const V = ON && E0 && E0.ven; if (!V || E0.caught || E0.over || E0.intro) return;
    const b = k.b, W = L.W, HH = L.H;
    if (V.kind === 'medusa' && V.stone > 0) { // 돌처럼 굳는다: 시야가 잿빛 돌이 되고 금이 간다 (글씨 없음)
      const f = Math.min(1, Math.max(0, STONE - V.stone - (V.mz ? 0.35 : 0)) / 0.25) * Math.min(1, V.stone / 0.35); // 새 메두사: 눈이 마주친 뒤 0.35초는 그녀 얼굴이 보이고 그다음 잿빛으로
      b.save(); b.globalAlpha = 0.5 * f; b.fillStyle = '#8c8c86'; b.fillRect(0, 0, W, HH); b.globalAlpha = 0.6 * f; b.strokeStyle = '#3a3a36'; b.lineWidth = 2.5; b.beginPath();
      [[0.2, 0], [0.32, 0.3], [0.26, 0.55], [0.4, 1]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); [[0.82, 0], [0.7, 0.35], [0.78, 0.7], [0.66, 1]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); [[0.32, 0.3], [0.45, 0.38]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); [[0.7, 0.35], [0.58, 0.47]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); b.stroke(); b.restore();
    }
  }
  // ---- 입실 장면: 탐지견 (E.intro.kind === 'dog') ----
  function introStep(I, at) { // game.js 입실 장면 고리: 킁킁 → (물어 갈 게 있으면) 컹! → 가방에 코를 박고 물어 꺼낸다 → 물고 나간다
    for (const s of [0.95, 1.15, 1.35, 1.55, 1.75]) if (at(s)) noiseAt(0.06, 0.05, 0, 2400, 1.4, 0.4);
    if (!I.took) { if (at(2.0)) toneAt(520, 0.06, 'triangle', 0.05); return; }
    if (at(D_BARK)) { toneAt(300, 0.07, 'square', 0.12); toneAt(210, 0.1, 'sawtooth', 0.1, 0.05); }
    if (at(D_DIG + 0.15)) noiseAt(0.18, 0.06, 0, 900, 0.9, 0.4); // 가방 속을 뒤적이는 소리
    if (at(D_UP)) sfx.hand();
    for (const s of [D_OUT + 0.1, D_OUT + 0.35, D_OUT + 0.6]) if (at(s)) toneAt(1500, 0.02, 'triangle', 0.03, 0, 0.6); // 발톱 소리가 멀어진다
  }
  function drawDogIntro(k, L, E0, now) { // 감독관 말만 (보스 가방 걷기와 같은 자리)
    const I = E0.intro, t = I.t, W = L.W, HH = L.H, who = E0.T.staff[0].name;
    const line = I.took && t >= D_UP - 0.2 ? `${I.took.name}${josa(I.took.name, '은', '는')} 압수합니다.` : '입실 전에 탐지견 검사가 있겠습니다.';
    k.SUB(`${who}: "${line}"`, W / 2, HH - 48, 12, '#ffffff', 'center');
  }

  // ---- 3D (world3d.js 가 BOON.world 다음에 부른다) ----
  function world(E0, now, A) {
    const V = ON && E0 && E0.ven, EX = A.EX; if (!EX || !EX.scene) return;
    if (DOG && DOG.sc !== EX.scene) DOG = null;
    if (MZ3 && (!V || !V.mz || MZ3.sc !== EX.scene)) { MZ3.m.root.visible = false; if (MZ3.m.carve) MZ3.m.carve.visible = false; MZ3.shadow.visible = false; if (MZ3.sc !== EX.scene) MZ3 = null; }
    if (!V) { if (DOG) DOG.root.visible = false; return; }
    if (V.kind === 'medusa') { if (V.mz) medusaWalk3d(E0, V, now, A); else medusa3d(V, now, A); }
    if (V.kind === 'dog') dog3d(E0, now, A);
  }
  let MZ3 = null;
  function snakeShade(g, now) { // 머리 위에 선 메두사가 시험지에 드리우는 그림자: 둥근 머리 + 꿈틀대는 뱀 여덟 가닥 (글씨 없음)
    g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 6, 64, 64, 34); gr.addColorStop(0, 'rgba(0,0,0,0.66)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.fillStyle = 'rgba(0,0,0,0.5)'; g.lineCap = 'round'; g.lineWidth = 5;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; let hx = 64, hy = 64; g.beginPath();
      for (let k = 0; k <= 10; k++) { const r = 18 + k * 4, w = Math.sin(k * 0.9 + now * 6 + i * 1.7) * 4.5 * (k / 10); hx = 64 + Math.cos(a) * r - Math.sin(a) * w; hy = 64 + Math.sin(a) * r + Math.cos(a) * w; if (k) g.lineTo(hx, hy); else g.moveTo(hx, hy); }
      g.stroke(); g.beginPath(); g.ellipse(hx, hy, 6, 4, a, 0, 7); g.fill(); }
  }
  function medusaWalk3d(E0, V, now, A) { // 새 메두사: 목각 메두사가 통로를 걷다가 내 책상 앞으로 와서 시험지를 내려다본다. 레이더·시야 부채꼴 없음
    const EX = A.EX, g = V.mz; if (!EX.my || EX.AL == null || !EX.eye) return;
    if (!MZ3) { const m = A.makeStaff('medusa', '메두사'); if (!m) return; if (m.cone) m.cone.visible = false; EX.scene.add(m.root);
      const tx = A.canvasTex(128, 128, true), sh = A.plane(EX.scene, 0.46, 0.46, new A.THREE.MeshBasicMaterial({ map: tx.t, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 }), EX.my.x, 0.7468, EX.my.z - 0.1, -Math.PI / 2); sh.visible = false;
      MZ3 = { m, sc: EX.scene, shadow: sh, tx }; }
    if (EX.views && !EX.views.medlook) EX.views.medlook = { yaw: 0, pitch: 0.3, fov: 60 }; // 눈이 마주친 순간: 내려다보는 메두사의 얼굴
    const m = MZ3.m, L = A.lerp, K = A.clamp, over = { x: EX.my.x, z: EX.my.z - 0.62 }, aisle = (side, u) => ({ x: (side === 'L' ? EX.AL : EX.AR) + (side === 'L' ? 0.22 : -0.22), z: L(EX.zBack, EX.zFront, u) });
    let p, yaw, lean = 0, hp = 0.15, moving = true, pres = 0;
    if (g.phase === 'roam') { p = aisle(g.side, g.u); yaw = g.du > 0 ? Math.PI : 0; }
    else if (g.phase === 'come') { const a = aisle(g.from.side, g.from.u), k = A.ease(K(g.k, 0, 1)); p = { x: L(a.x, over.x, k), z: L(a.z, over.z, k) }; yaw = Math.atan2(over.x - a.x, over.z - a.z); lean = 0.12 * k; pres = k; moving = k < 0.98; }
    else if (g.phase === 'over' || (g.phase === 'go' && g.wait > 0)) { p = V.stone > 0 ? { x: over.x, z: over.z - 0.3 } : over; yaw = Math.atan2(EX.eye.x - over.x, EX.eye.z - over.z); lean = V.stone > 0 ? 0 : 0.2; hp = V.stone > 0 ? 0.25 : 0.75; moving = false; pres = 1; } // 내 책상 너머로 몸을 숙여 시험지를 내려다본다 (시험지를 보는 동안은 화면 밖)
    else { const b = aisle(g.to.side, g.to.u), k = A.ease(K(g.k, 0, 1)); p = { x: L(over.x, b.x, k), z: L(over.z, b.z, k) }; yaw = Math.atan2(b.x - over.x, b.z - over.z); lean = 0.2 * (1 - k); pres = 1 - k; }
    m.root.visible = true; A.poseModel(m, { x: p.x, y: 0, z: p.z, yaw, moving, walk: now * 1.6, phase: 'stand', now, headPitch: hp, hidden: false });
    if (m.cone) m.cone.visible = false; m.body.rotation.x = lean;
    if (window.PROCTOR_GEN) PROCTOR_GEN.pose(m, { p: { x: p.x, y: 0, z: p.z, moving }, now, scene: EX.scene, snap: A.snap, extra: { bend: lean * 2 } });
    const q = m.carve && m.carve.visible ? m.carve.userData : null; // 눈이 마주칠 때 노란 두 눈이 빛난다 (모델 텍스처의 눈 자리, 머리 뼈에 붙임)
    if (q && q.B && q.D && q.D.name === 'medusa1' && MZ3.eyeHost !== m.carve) { const j = q.D.J.Head, sk = q.mesh && q.mesh.skeleton;
      if (j != null && sk && sk.boneInverses[j]) { const em = new A.THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, opacity: 0, fog: false }), eg = new A.THREE.SphereGeometry(0.017, 8, 6);
        for (const e of [[-0.048, 1.056, 0.172], [0.062, 1.058, 0.17]]) { const me = new A.THREE.Mesh(eg, em); me.position.set(e[0], e[1], e[2]).applyMatrix4(sk.boneInverses[j]); q.B[j].add(me); }
        MZ3.eyes = em; MZ3.eyeHost = m.carve; } }
    if (MZ3.eyes) MZ3.eyes.opacity += ((V.stone > 0 ? 1 : 0) - MZ3.eyes.opacity) * 0.35;
    const sh = MZ3.shadow, P = EX.paper ? EX.paper.position : { x: EX.my.x, z: EX.my.z - 0.02 }; sh.visible = pres > 0.01; sh.material.opacity = 0.55 * pres;
    if (sh.visible) { sh.position.set(P.x, 0.7468, P.z - 0.08); snakeShade(MZ3.tx.g, now); MZ3.tx.t.needsUpdate = true; }
  }
  let MED = null;
  function medusa3d(V, now, A) { // 메두사: 목각 머리 뼈에 뱀 머리카락을 붙이고, 나를 볼 때 눈이 초록으로 빛난다. 시선 뿔은 늘 끈다 (레이더에 안 잡힘)
    const i = V.med ? E.staff.indexOf(V.med) : -1, mm = i >= 0 ? A.EX.staff[i] : null, m = mm, host = m && m.carve && m.carve.userData && m.carve.userData.B ? m.carve : null;
    if (mm && mm.cone) mm.cone.visible = false;
    if (!host) return;
    if (!MED || MED.host !== host) { MED = snakeHair(host, A); if (!MED) return; }
    const look = V.med.phase === 'watch' && !V.med.out && !(V.med.blink > 0);
    MED.em.opacity += ((look ? 1 : 0.12) - MED.em.opacity) * 0.3;
    MED.snakes.forEach((s, k) => s.quaternion.copy(s.userData.q0).multiply(MED.tq.setFromAxisAngle(MED.ax, Math.sin(now * (look ? 6 : 2.6) + k * 0.9) * (look ? 0.35 : 0.18))));
  }
  function snakeHair(host, A) { // 머리 뼈 좌표에서 머리 꼭짓점들의 크기를 재서, 머리 크기에 맞춘 뱀 11마리와 두 눈을 붙인다
    const { THREE } = A, q = host.userData, j = q.D && q.D.J ? q.D.J.Head : null, bone = j != null ? q.B[j] : null, mesh = q.mesh, sk = mesh && mesh.skeleton; if (!bone || !sk || !sk.boneInverses[j]) return null;
    const Mi = sk.boneInverses[j], pa = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex.array, sw = mesh.geometry.attributes.skinWeight.array;
    const up = new THREE.Vector3(0, 1, 0).transformDirection(Mi), f0 = new THREE.Vector3(0, 0, 1).transformDirection(Mi), x = new THREE.Vector3().crossVectors(up, f0).normalize(), fw = new THREE.Vector3().crossVectors(x, up).normalize();
    const v = new THREE.Vector3(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < pa.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (si[i * 4 + c] === j) w += sw[i * 4 + c]; if (w < 0.5) continue; v.fromBufferAttribute(pa, i).applyMatrix4(Mi); const p = [v.dot(x), v.dot(up), v.dot(fw)]; for (let c = 0; c < 3; c++) { if (p[c] < lo[c]) lo[c] = p[c]; if (p[c] > hi[c]) hi[c] = p[c]; } }
    if (!(hi[1] > lo[1])) return null;
    const rx = (hi[0] - lo[0]) / 2, h = hi[1] - lo[1], rz = (hi[2] - lo[2]) / 2, R = (rx + rz) / 2, g = new THREE.Group();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, fw)); g.position.copy(x).multiplyScalar((lo[0] + hi[0]) / 2).addScaledVector(up, hi[1] - 0.2 * h).addScaledVector(fw, (lo[2] + hi[2]) / 2); // g: x 오른쪽 · y 위 · z 얼굴 앞, 정수리 조금 아래
    const sm = new THREE.MeshLambertMaterial({ color: 0x4f9a3e, emissive: 0x16380f, flatShading: true }), hm = new THREE.MeshLambertMaterial({ color: 0x2f6e28, emissive: 0x0e260a, flatShading: true }), tm = new THREE.MeshBasicMaterial({ color: 0xc0392b });
    const len = 0.55 * h, th = 0.1 * R, body = new THREE.CylinderGeometry(th * 0.55, th, len, 5); body.translate(0, len / 2, 0); const hg = new THREE.BoxGeometry(th * 2, th * 1.3, th * 2.6), tg = new THREE.BoxGeometry(th * 0.3, th * 0.2, th * 1.2);
    const snakes = [], N = 11;
    for (let k = 0; k < N; k++) { const a = 0.6 + (Math.PI * 2 - 1.2) * k / (N - 1), s = new THREE.Group(); s.position.set(Math.sin(a) * R * 0.82, (k % 2) * 0.06 * h, Math.cos(a) * R * 0.82); // 얼굴 앞(±0.6 rad)은 비운다
      s.userData.q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a) * 0.85, 0.55, Math.cos(a) * 0.85).normalize()); s.quaternion.copy(s.userData.q0);
      s.add(new THREE.Mesh(body, sm)); const hd = new THREE.Mesh(hg, hm); hd.position.set(0, len + th * 0.3, th * 0.5); hd.rotation.x = -0.5; s.add(hd); const tn = new THREE.Mesh(tg, tm); tn.position.set(0, len + th * 0.2, th * 1.9); s.add(tn); g.add(s); snakes.push(s); }
    const em = new THREE.MeshBasicMaterial({ color: 0x6aff8a, transparent: true, opacity: 0.12, fog: false }), eg = new THREE.SphereGeometry(0.11 * R, 8, 6);
    for (const sx of [-0.32, 0.32]) { const e = new THREE.Mesh(eg, em); e.position.set(sx * rx, -0.36 * h, rz * 1.02); g.add(e); } // 두 눈 (평소엔 희미, 나를 볼 때 초록으로)
    bone.add(g); return { host, g, snakes, em, ax: new THREE.Vector3(1, 0, 0), tq: new THREE.Quaternion() };
  }
  let DOG = null;
  function itemTile(THREE, id) { // 물어 간 장비: 상점과 같은 도형 그림을 붙인 작은 상자 (개가 입에 문다)
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#e9ecf2'; g.fillRect(0, 0, 64, 64); try { const d = ITEMS.DEF[id]; if (d) ITEMS.icon(g, d, 4, 4, 56); } catch (_) { }
    const t = new THREE.CanvasTexture(c), face = new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false }), side = new THREE.MeshBasicMaterial({ color: 0xc9ced8, transparent: true, fog: false });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.04), [side, side, side, side, face, face]); m.renderOrder = 9993; m.onBeforeRender = r => r.clearDepth(); return m;
  }
  function dog3d(E0, now, A) { // 입실 탐지견: 화면 오른쪽 아래 내 가방에 코를 대고 킁킁 → 컹! → 가방에 코를 박고 장비 하나를 물어 꺼내 → 문 채로 오른쪽으로 나간다
    const I = E0.intro && E0.intro.kind === 'dog' ? E0.intro : null;
    if (!I) { if (DOG) DOG.root.visible = false; return; }
    const GEO = typeof BOON !== 'undefined' && BOON.bagGeo ? BOON.bagGeo(A) : null, { THREE } = A;
    if (!DOG) { const root = new THREE.Group(), top = (m, ro) => { m.renderOrder = ro; m.material.transparent = true; m.material.fog = false; m.onBeforeRender = r => r.clearDepth(); return m; };
      const bagP = new THREE.Group(); root.add(bagP); const dog = new THREE.Group(); root.add(dog);
      const box = (w, h, d, c, x, y, z, p = dog) => { const m = top(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.3), flatShading: true })), 9992); m.position.set(x, y, z); p.add(m); return m; }; // 셰퍼드: 갈색 몸 · 검은 등·주둥이·귀
      box(0.5, 0.26, 0.26, 0x7a4a22, 0.42, -0.02, 0); box(0.42, 0.06, 0.27, 0x2a1c12, 0.46, 0.1, 0); const head = new THREE.Group(); dog.add(head); // 목·몸 (화면 밖으로) · 머리
      box(0.26, 0.22, 0.22, 0x8a5428, 0, 0, 0, head); box(0.16, 0.1, 0.14, 0x3a2818, -0.19, -0.04, 0, head); box(0.05, 0.05, 0.06, 0x141414, -0.28, -0.02, 0, head); // 머리 · 주둥이 · 코
      box(0.04, 0.17, 0.09, 0x22160e, 0.02, 0.17, 0.08, head).rotation.x = 0.25; box(0.04, 0.17, 0.09, 0x22160e, 0.02, 0.17, -0.08, head).rotation.x = -0.25; // 쫑긋 선 귀
      box(0.03, 0.03, 0.03, 0x101010, -0.08, 0.06, 0.07, head); box(0.03, 0.03, 0.03, 0x101010, -0.08, 0.06, -0.07, head); // 눈
      box(0.06, 0.05, 0.27, 0xc0392b, 0.15, -0.06, 0); // 목줄
      const jaw = box(0.15, 0.035, 0.12, 0x3a2818, -0.18, -0.1, 0, head); // 아래턱 (물 때 벌어진다)
      A.EX.scene.add(root); DOG = { root, bagP, dog, head, jaw, bag: null, sc: A.EX.scene, tile: null, tileId: null }; }
    if (GEO && !DOG.bag) { const bm = new THREE.Mesh(GEO.g, new THREE.MeshLambertMaterial({ map: GEO.tx, emissive: 0x3a3024 })); bm.renderOrder = 9990; bm.material.transparent = true; bm.material.fog = false; bm.onBeforeRender = r => r.clearDepth(); bm.rotation.y = -Math.PI / 2; DOG.bagP.add(bm); DOG.bag = bm; }
    const took = I.took; if (took && DOG.tileId !== took.id) { if (DOG.tile) DOG.head.remove(DOG.tile); DOG.tile = itemTile(THREE, took.id); DOG.tile.position.set(-0.31, -0.08, 0); DOG.tile.rotation.set(0, Math.PI / 2, 0.2); DOG.head.add(DOG.tile); DOG.tileId = took.id; }
    const cam = A.EX.cam, t = I.t, ease = A.ease, clamp = A.clamp, lerp = A.lerp; DOG.root.visible = true; DOG.root.position.copy(cam.position); DOG.root.quaternion.copy(cam.quaternion);
    const end = took ? D_END : D_NONE, S = 0.16, bx = 0.1, by = -0.1 - (1 - ease(clamp(t / 0.35, 0, 1))) * 0.25 - ease(clamp((t - (end - 0.55)) / 0.5, 0, 1)) * 0.25, bz = -0.45; // 가방: 올라왔다가 끝에 내려간다
    DOG.bagP.position.set(bx, by, bz); DOG.bagP.rotation.set(0.15, -0.45, 0); DOG.bagP.scale.setScalar(S);
    const inn = ease(clamp((t - 0.2) / (D_IN - 0.2), 0, 1)), outT = took ? D_OUT : 2.2, out = ease(clamp((t - outT) / (took ? D_GONE - D_OUT : 0.8), 0, 1));
    const bark = took ? clamp(1 - Math.abs(t - D_BARK - 0.08) / 0.12, 0, 1) : 0, dig = took ? ease(clamp((t - D_DIG) / 0.25, 0, 1)) * (1 - ease(clamp((t - D_UP + 0.15) / 0.3, 0, 1))) : 0, sniff = t > D_IN && t < (took ? D_BARK : 2.0) ? 1 : 0;
    DOG.dog.position.set(lerp(0.55, bx + 0.07, inn) + out * 0.55, by + 0.02 + Math.sin(now * 18) * 0.004 * sniff - dig * 0.035, bz + 0.02); DOG.dog.scale.setScalar(0.22); DOG.dog.rotation.set(0, 0.25, 0.15 + dig * 0.35 - (took && t > D_UP ? 0.12 : 0));
    DOG.head.rotation.z = bark * 0.5 + Math.sin(now * 22) * 0.04 * sniff + dig * 0.25; DOG.head.position.y = bark * 0.08;
    DOG.jaw.rotation.z = took && t > D_UP - 0.3 ? 0.12 : (bark + dig) * 0.25; // 문 채로는 턱을 살짝 벌린다
    if (DOG.tile) { DOG.tile.visible = !!took && t >= D_UP - 0.12; const s = clamp((t - (D_UP - 0.12)) / 0.12, 0, 1); DOG.tile.scale.setScalar(0.6 + 0.4 * s); }
  }

  if (ON) { // 렌즈 그리기 · 입실 장면을 감싼다 (boss-boon.js 처럼 전역 함수 덮기)
    const h0 = drawExamHud; drawExamHud = function (k, L, E0, now, H) { const r = medMask(E0, () => h0(k, L, E0, now, H)); drawHud(k, L, E0, now); return r; };
    const i0 = drawIntro; drawIntro = function (k, L, E0, now) { if (E0 && E0.intro && E0.intro.kind === 'dog') return drawDogIntro(k, L, E0, now); return i0(k, L, E0, now); };
  }

  function medusaOn() { return kind() === 'medusa' && !!(E.ven && E.ven.mz); } // 새 메두사(돌아다니는 장치)가 있는 시험인가
  return { ON, KIND, dogPick, start, step, hidden, frozen, introStep, world, medusaOn };
})();
