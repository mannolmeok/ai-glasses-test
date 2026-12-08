// PROTOTYPE - NOT FOR PRODUCTION
// [새 틀 4단계 ②] 타이틀 → 튜토리얼 (12-06 승민 title A '이대로 넣기'): 시작 안경 영상(순찰 내 자리 앞 · 효과음 B)을 게임에 그대로 옮긴다
//  0초 감독관이 내 책상에 시험지를 놓고 왼쪽 통로로 → 등을 따라보다 천천히 두리번 → 필통 지퍼를 열다 눈치 → 안경을 꺼내 씀(13.3초)
//  → 안경 모양 아이콘 + LENS-OS 로고 부팅 → 지금 타이틀 HUD (17.3초 제목 · 이어서 하기 · 새로 하기 · 석차표) → 18.6초부터 감독관이 내 앞 수험생 옆까지 순찰
//  '시험 시작'을 누르면 감독관이 제자리(왼쪽 통로 맨 앞)로 간 뒤 고개를 숙여 시험지를 보고, 튜토리얼이 그 자리·자세를 그대로 이어받는다 (가까이 와 있으면 5초쯤)
//  소리: 2번 살금살금(×1.27, 제목 '쿵'에 첫 박) · 효과음 B(시험지·지퍼·안경·부팅·제목·버튼) · 목각 발소리(가까울수록 크게) · 교실 연필·종이 (초침 없음)
//        브라우저 규칙상 화면을 한 번 누르거나 키를 눌러야 소리가 난다 (그 뒤 소리부터)
//  [12-08 승민] 처음 온 사람은 연출을 한 번 끝까지 본다 · 그다음부터는(또는 저장이 있으면) 연출 중에 누르면 타이틀 화면으로 건너뛴다 · 게임 안에서 타이틀로 돌아오면 안경을 쓴 타이틀 화면부터
//  예전 타이틀(렌즈 반사 영상)은 ?title=old (목각을 끄거나 ?glass=old 여도 예전 타이틀)
'use strict';
(function () {
  const Q = new URLSearchParams(location.search);
  if (Q.get('title') === 'old' || typeof GLASS === 'undefined' || !GLASS.ON || typeof THREE === 'undefined' || typeof scenes === 'undefined' || !scenes.title || typeof WORLD === 'undefined' || !WORLD.renderExam) return;
  if (!window.PROCTOR_GEN || !PROCTOR_GEN._setPose || Q.get('me3d') !== 'carve' || Q.get('room') !== 'wide' || !window.TITLE_LENS) return;
  const LENS = window.TITLE_LENS, OLD = { update: scenes.title.update, draw: scenes.title.draw }; // 준비가 안 되면(목각 모델을 못 받음 등) 예전 타이틀로
  const V3 = THREE.Vector3, QT = THREE.Quaternion, E3 = THREE.Euler;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (a, b, k) => a + (b - a) * k;
  const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const adiff = d => Math.atan2(Math.sin(d), Math.cos(d));
  const G1 = '#74ff8e', G_HI = '#c8ffd8', CREAM = '#f4ecd6', RED = '#ff5a5a', AMBER = '#ffcf5a', CALM = '#9dff8a', PANEL = 'rgba(4,22,12,0.62)';
  const LW = 640, LH = 360;
  let SEED = 7; const rnd = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647;

  // ---------- 시각표 (시안 tbshots3.js 8차와 같은 값) ----------
  const EYE = new V3(0.6, 1.2, 0.42);
  const LSH = 3.65, LOOK = 3.05 + LSH, PEEK = 1.1, G0 = 1.95, BOOT = 2.4, WEAR0 = 5.5, WEAR = WEAR0 + LOOK + PEEK; // 안경이 눈에 닿는 때 13.3초
  const HB = WEAR + BOOT, ARM_T = HB + 2.35, READY_T = HB + 2.7; // 부팅 끝 15.7초 · 버튼을 누를 수 있는 때 18.05초 · 석차표 줄까지 다 뜬 때 18.4초
  const HAND = 1.75; // 감독관이 제자리에 선 뒤 고개를 다 숙이고 튜토리얼로 넘기는 때
  const ht = t => t < G0 + LOOK ? t - LOOK : t < G0 + LOOK + PEEK ? G0 : t - LOOK - PEEK; // 손·필통·안경이 쓰는 시계

  const TG = { t: 0, live: false, wait: 0, off: false, seen: -9, entered: false, sched: 0, ret: null, handed: false, ok3d: false, pr: null };

  // ---------- 안경 (두꺼운 검은 뿔테 · 중고 AI 안경) ----------
  function lensPts(sx, grow) {
    const P = [[-0.024, 0.019], [0.02, 0.021], [0.027, 0.014], [0.025, -0.006], [0.016, -0.018], [-0.012, -0.019], [-0.022, -0.012], [-0.026, 0.006]];
    return P.map(([x, y]) => { const n = Math.hypot(x, y); return [sx * (0.036 + x + x / n * grow), y + y / n * grow * 1.15]; });
  }
  const shapeOf = (pts, C) => { const s = new (C || THREE.Shape)(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  let GL = null;
  function glasses(EX) {
    if (GL && GL.sc === EX.scene) return GL;
    const g = new THREE.Group(), fm = new THREE.MeshLambertMaterial({ color: 0x1b1b1f, flatShading: true }), D = 0.0068;
    for (const sx of [-1, 1]) {
      const o = shapeOf(lensPts(sx, 0.0078)); o.holes.push(shapeOf(lensPts(sx, 0), THREE.Path));
      const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(o, { depth: D, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 1 }), fm); rim.position.z = -D / 2; g.add(rim);
      const lens = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(lensPts(sx, 0.0006))), new THREE.MeshBasicMaterial({ color: 0x9dffc0, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })); g.add(lens);
      const end = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.015, 0.013), fm); end.position.set(sx * 0.0695, 0.012, 0.003); g.add(end);
      const pv = new THREE.Group(); pv.position.set(sx * 0.071, 0.012, 0.009); g.add(pv);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.0095, 0.128), fm); arm.position.set(0, 0, 0.064); pv.add(arm);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.0085, 0.036), fm); tip.position.set(0, -0.012, 0.14); tip.rotation.x = 0.75; pv.add(tip);
      g.userData[sx > 0 ? 'pR' : 'pL'] = pv;
    }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.0075), fm); br.position.set(0, 0.013, 0); g.add(br);
    const cm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0095, 0.007), fm); cm.position.set(-0.058, 0.0185, -0.006); g.add(cm); // 왼쪽 위 작은 카메라
    const eyeM = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.005, 0.002), new THREE.MeshBasicMaterial({ color: 0x0c1a12 })); eyeM.position.set(-0.0605, 0.0185, -0.0098); g.add(eyeM);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.0028, 0.002), new THREE.MeshBasicMaterial({ color: 0x74ff8e })); led.position.set(-0.0545, 0.0185, -0.0098); g.add(led); g.userData.led = led;
    g.traverse(o => { if (o.isMesh) o.renderOrder = 5; });
    EX.scene.add(g); GL = { g, sc: EX.scene }; return GL;
  }
  function fold(g, f) { g.userData.pR.rotation.y = lerp(0.05, -1.5, f); g.userData.pL.rotation.y = lerp(-0.05, 1.53, f); g.userData.pL.position.y = 0.012 + 0.003 * f; }

  // ---------- 목각 손 (me-carve.js 의 손을 그 계산 그대로 원하는 자리에) ----------
  const UPW = new V3(0, 1, 0), BASE = new QT().setFromAxisAngle(UPW, Math.PI);
  function handTo(arm, target, back, roll) {
    const P = arm.P, f0 = P.axis.clone().applyQuaternion(BASE), tipW = P.tip.clone().applyQuaternion(arm.h.quaternion).add(arm.h.position).multiplyScalar(0.92);
    const d = back.clone().normalize().negate(), a = new QT().setFromUnitVectors(f0, d);
    const up = UPW.clone().applyQuaternion(a); up.addScaledVector(d, -up.dot(d)).normalize(); const wP = UPW.clone().addScaledVector(d, -UPW.dot(d)).normalize();
    const th = Math.atan2(new V3().crossVectors(up, wP).dot(d), up.dot(wP));
    const q = new QT().setFromAxisAngle(d, th * 0.85 + (roll == null ? arm.roll : roll)).multiply(a).multiply(BASE);
    arm.g.position.copy(target).sub(tipW.applyQuaternion(q)); arm.g.quaternion.copy(q);
  }

  // ---------- 감독관 걸음: 시험지를 놓고 왼쪽 통로로만 걸어 앞까지 (끝 자리 = 게임이 담임을 세우는 왼쪽 통로 맨 앞 u 0.94) ----------
  const PATH = [[0.02, -0.42], [-0.55, -0.95], [-0.6, -5.52]], SPEED = 0.85, WALK0 = 0.95, HOLDW = 0.28;
  const segL = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1])), TOTAL = segL.reduce((a, b) => a + b, 0), WT1 = WALK0 + TOTAL / SPEED;
  const faceMe = (x, z) => Math.atan2(EYE.x - x, EYE.z - z);
  function walk0(t) {
    let d = Math.max(0, (t - WALK0) * SPEED); const walking = d > 0 && d < TOTAL; d = Math.min(d, TOTAL);
    let i = 0; while (i < segL.length - 1 && d > segL[i]) { d -= segL[i]; i++; }
    const a = PATH[i], b = PATH[i + 1], k = Math.min(1, d / segL[i]), x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k);
    let yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const tEnd = Math.max(WT1, WEAR + 0.45);
    if (t < WALK0 + 0.25) { const y0 = Math.atan2(0.6 - PATH[0][0], 0.02 - PATH[0][1]); yaw = y0 + adiff(yaw - y0) * sm(WALK0 - 0.1, WALK0 + 0.25, t); } // 시험지 쪽을 보고 놓다가 제자리에서 돌아선다
    if (t > tEnd) yaw += adiff(faceMe(x, z) - yaw) * sm(tEnd, tEnd + 0.6, t); // 내가 안경을 쓴 직후 이쪽으로 돌아선다
    const back = !walking && t >= WALK0 && t < tEnd + 0.3;
    return { x, z, yaw, walking, back, st: walking ? 'go' : back ? 'back' : 'watch' };
  }
  // 순찰 (8차, 12-06 승민 '내 자리 앞까지도'): 제자리 → 내 앞 수험생 옆(−0.35,−1.75) 2.6초 봄 → 제자리 → 칠판 앞 왼쪽 끝 → 가운데쯤 → 제자리. 0.7m/초, 걸음 박자는 게임 목각 걸음과 같은 0.28초
  const PAT0 = 18.6, PSP = 0.7, PH = PATH[PATH.length - 1], PW = [[-0.35, -1.75], PH, [-2.7, -6.05], [-1.5, -6.1], PH], PHOLD = [2.6, 1.2, 1.8, 1.2, 2.2];
  const PSEG = (() => { const S = []; let t = PAT0, p = PH, y = faceMe(PH[0], PH[1]);
    for (const [qi, q] of PW.entries()) { const yw = Math.atan2(q[0] - p[0], q[1] - p[1]), d = Math.hypot(q[0] - p[0], q[1] - p[1]), yf = faceMe(q[0], q[1]);
      const dd = Math.hypot(EYE.x - q[0], EYE.z - q[1]) - Math.hypot(EYE.x - p[0], EYE.z - p[1]), st = dd < -1.5 ? 'come' : dd > 1.5 ? 'go' : 'patrol', tw = 0.35 + 0.45 * Math.abs(adiff(yw - y)) / Math.PI;
      S.push({ k: 'turn', t0: t, t1: t + tw, p, y0: y, y1: yw, st }); t += tw;
      S.push({ k: 'walk', t0: t, t1: t + d / PSP, p, q, y0: yw, st }); t += d / PSP;
      S.push({ k: 'turn', t0: t, t1: t + 0.6, p: q, y0: yw, y1: yf, look: true, st }); t += 0.6;
      S.push({ k: 'look', t0: t, t1: t + PHOLD[qi], p: q, y0: yf }); t += PHOLD[qi]; p = q; y = yf; }
    return { S, T: t - PAT0 }; })();
  function patrol(t) {
    const off = Math.floor((t - PAT0) / PSEG.T) * PSEG.T, tt = t - off, S = PSEG.S, s = S.find(x => tt < x.t1) || S[S.length - 1];
    let x = s.p[0], z = s.p[1], yaw = s.y0, st = s.st || 'patrol';
    if (s.k === 'walk') { const k = clamp01((tt - s.t0) / (s.t1 - s.t0)); x = lerp(s.p[0], s.q[0], k); z = lerp(s.p[1], s.q[1], k); }
    else if (s.k === 'turn') { const k = sm(s.t0, s.t1, tt); yaw = s.y0 + adiff(s.y1 - s.y0) * k; if (s.look && k > 0.5) st = 'watch'; }
    else st = 'watch';
    const w = S.find(x => x.k === 'walk' && tt >= x.t0 - 0.05 && tt <= x.t1 + 0.1); // 걷는 자세는 걷기 앞뒤로 조금 걸쳐 섞는다
    return { x, z, yaw, walking: s.k === 'walk', back: false, st, seg: w ? { t0: w.t0 + off, t1: w.t1 + off } : null, leg: s.k === 'walk' ? { q: s.q, t0: s.t0 + off, t1: s.t1 + off, yaw: s.y0 } : null };
  }
  // 시작을 누른 때(tp): 제자리에 있으면 바로, 제자리로 걸어오는 중이면 마저 오고, 아니면 돌아서서 제자리로 걸어간다 → 선 때(P)부터 칠판 쪽으로 돌아서며 고개를 숙인다
  function planReturn(tp) {
    const c = tp >= PAT0 ? patrol(tp) : walk0(tp);
    if (tp < PAT0) return { tp, P: tp, kind: 'home', yA: c.yaw };
    if (c.leg && c.leg.q === PH) return { tp, P: c.leg.t1, kind: 'cont', yA: c.leg.yaw, seg: { t0: c.leg.t0, t1: c.leg.t1 } };
    const dx = PH[0] - c.x, dz = PH[1] - c.z, d = Math.hypot(dx, dz);
    if (d < 0.05) return { tp, P: tp, kind: 'home', yA: c.yaw };
    const yw = Math.atan2(dx, dz), w0 = tp + 0.35 + 0.45 * Math.abs(adiff(yw - c.yaw)) / Math.PI, w1 = w0 + d / PSP;
    return { tp, P: w1, kind: 'walk', x: c.x, z: c.z, y0: c.yaw, yw, yA: yw, w0, w1, seg: { t0: w0, t1: w1 }, fade: c.walking && c.seg ? c.seg : null };
  }
  function prAt(t) {
    const R = TG.ret;
    if (R && t >= R.tp) {
      if (t >= R.P) return { x: PH[0], z: PH[1], yaw: R.yA + adiff(Math.PI - R.yA) * sm(R.P + 0.45, R.P + 1.05, t), walking: false, back: true, st: 'back', seg: R.seg && t <= R.seg.t1 + 0.1 ? R.seg : null }; // 칠판 쪽 = 튜토리얼이 이어받는 '서 있기'와 같은 자세
      if (R.kind === 'cont') return patrol(t);
      if (t < R.w0) return { x: R.x, z: R.z, yaw: R.y0 + adiff(R.yw - R.y0) * sm(R.tp, R.w0, t), walking: false, back: false, st: 'go', fade: R.fade };
      const k = clamp01((t - R.w0) / (R.w1 - R.w0));
      return { x: lerp(R.x, PH[0], k), z: lerp(R.z, PH[1], k), yaw: R.yw, walking: true, back: false, st: 'go', seg: R.seg };
    }
    return t >= PAT0 ? patrol(t) : walk0(t);
  }
  const KEYS0 = [{ lt: -0.24, rt: 0.2, lk: 0, rk: 0.1, la: 0.26, ra: -0.26 }, { lt: 0.03, rt: -0.1, lk: 0, rk: 0.46, la: 0.05, ra: -0.05 }, { lt: 0.2, rt: -0.24, lk: 0.1, rk: 0, la: -0.26, ra: 0.26 }, { lt: -0.1, rt: 0.03, lk: 0.46, rk: 0, la: -0.05, ra: 0.05 }];
  function stepK(t, t0, t1, pitch) { // 게임 목각 걸음(carvestep=smooth)과 같은 박자: 0.28초마다 걸음 자세 다음 장, 시작·끝은 0.25초쯤 걸쳐 섞는다
    const PG = window.PROCTOR_GEN, KK = (PG.KEYS && PG.KEYS.length === 4) ? PG.KEYS : KEYS0;
    const mv = sm(t0 - 0.05, t0 + 0.2, t) * (1 - sm(t1 - 0.25, t1 + 0.05, t));
    const ph = Math.max(0, t - t0) / HOLDW, i0 = Math.floor(ph) % 4, i1 = (i0 + 1) % 4, f = ph - Math.floor(ph), e = f * f * (3 - 2 * f), K = {};
    for (const k of ['lt', 'rt', 'lk', 'rk', 'la', 'ra', 'lean']) K[k] = ((KK[i0][k] || 0) + ((KK[i1][k] || 0) - (KK[i0][k] || 0)) * e) * mv;
    K.pitch = pitch; return { K, i0, i1, e, mv };
  }
  function place(g, x, z, yaw, K) { const u = g.userData; PROCTOR_GEN._setPose(u.D, u.mesh, u.B, Object.assign({}, PROCTOR_GEN.STAND, K || {})); g.position.set(x, 0.004, z); g.rotation.set(0, yaw, 0); g.visible = true; g.updateMatrixWorld(true); }
  function placeWalk(g, w, W) { place(g, w.x, w.z, w.yaw, W.K); const dr = g.userData.D && g.userData.D.drop; if (dr) g.position.y += dr[0] + ((dr[1 + W.i0] + (dr[1 + W.i1] - dr[1 + W.i0]) * W.e) - dr[0]) * W.mv; g.rotation.z = -0.06 * (W.K.lean || 0); g.updateMatrixWorld(true); } // 발이 바닥에 닿게 + 걸음마다 살짝 기우뚱
  const carveOf = m => m && m.carve && m.carve.userData && m.carve.userData.D ? m.carve : null;

  // ---------- 안경 맞춤 지퍼 필통: 바깥 20×9.5×4.2cm. 접은 안경과 펜 두 자루가 딱 들어간다 ----------
  const CL = 0.2, CW = 0.095, CH = 0.03, LH2 = 0.012, WT = 0.008, CPOS = new V3(0.33, 0.744, 0.0), CYAW = Math.PI / 2 + 0.06;
  const qCase = new QT().setFromAxisAngle(UPW, CYAW);
  const ctex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  let CS = null;
  function pencilCase(EX) {
    if (CS && CS.sc === EX.scene) return CS;
    const fab = (base, dark) => ctex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? dark : 'rgba(255,255,255,0.05)'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1); } g.strokeStyle = 'rgba(0,0,0,0.08)'; for (let y = 0; y < h; y += 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
    const outM = new THREE.MeshLambertMaterial({ map: fab('#6d7652', 'rgba(20,28,10,0.12)'), flatShading: true }), inM = new THREE.MeshLambertMaterial({ map: fab('#c3c7c2', 'rgba(40,40,40,0.08)') });
    const zipM = new THREE.MeshLambertMaterial({ color: 0x8b8d8a }), metM = new THREE.MeshLambertMaterial({ color: 0xc9c6bb }), tagM = new THREE.MeshLambertMaterial({ color: 0x2f3a2a });
    const box = (par, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); par.add(o); return o; };
    const g = new THREE.Group(); g.position.copy(CPOS); g.quaternion.copy(qCase);
    box(g, CL, 0.004, CW, outM, 0, 0.002, 0); box(g, CL - 2 * WT, 0.001, CW - 2 * WT, inM, 0, 0.0045, 0);
    for (const sz of [-1, 1]) { box(g, CL, CH, WT, outM, 0, CH / 2, sz * (CW - WT) / 2); box(g, CL - 2 * WT, CH - 0.006, 0.0012, inM, 0, CH / 2 + 0.001, sz * (CW / 2 - WT - 0.0006)); }
    for (const sx of [-1, 1]) { box(g, WT, CH, CW - 2 * WT, outM, sx * (CL - WT) / 2, CH / 2, 0); box(g, 0.0012, CH - 0.006, CW - 2 * WT, inM, sx * (CL / 2 - WT - 0.0006), CH / 2 + 0.001, 0); }
    box(g, CL + 0.002, 0.003, 0.004, zipM, 0, CH - 0.0015, CW / 2 - 0.001); for (const sx of [-1, 1]) box(g, 0.004, 0.003, CW, zipM, sx * (CL / 2 - 0.001), CH - 0.0015, 0.001);
    const pen = (z, col, cap) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.142, 7), new THREE.MeshLambertMaterial({ color: col, flatShading: true })); p.rotation.z = Math.PI / 2; p.position.set(0.006, 0.0095, z); g.add(p);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.03, 7), new THREE.MeshLambertMaterial({ color: cap, flatShading: true })); c.rotation.z = Math.PI / 2; c.position.set(0.006 - 0.058, 0.0095, z); g.add(c); };
    pen(-0.031, 0x22242a, 0x22242a); pen(-0.021, 0xe6dfcf, 0xc23a32);
    const lid = new THREE.Group(); lid.position.set(0, CH, -CW / 2); g.add(lid); // 뚜껑: 왼쪽(경첩) 가장자리를 축으로 열린다
    box(lid, CL, 0.004, CW, outM, 0, LH2 - 0.002, CW / 2); box(lid, CL - 2 * WT, 0.001, CW - 2 * WT, inM, 0, LH2 - 0.0045, CW / 2);
    for (const sz of [0, 1]) box(lid, CL, LH2, WT, outM, 0, LH2 / 2, sz ? CW - WT / 2 : WT / 2);
    for (const sx of [-1, 1]) box(lid, WT, LH2, CW, outM, sx * (CL - WT) / 2, LH2 / 2, CW / 2);
    box(lid, CL + 0.002, 0.003, 0.004, zipM, 0, 0.0015, CW - 0.001); for (const sx of [-1, 1]) box(lid, 0.004, 0.003, CW, zipM, sx * (CL / 2 - 0.001), 0.0015, CW / 2 + 0.001);
    box(lid, 0.05, 0.0012, 0.03, tagM, 0.04, LH2 + 0.0006, CW / 2 + 0.008);
    const pull = new THREE.Group(); pull.position.set(-CL / 2 + 0.012, 0.001, CW + 0.002); lid.add(pull); box(pull, 0.012, 0.005, 0.006, metM, 0, 0, 0); box(pull, 0.006, 0.0025, 0.016, metM, 0, -0.004, 0.009).rotation.x = 0.5;
    g.traverse(o => { if (o.isMesh) o.renderOrder = 4; });
    EX.scene.add(g); CS = { g, lid, pull, sc: EX.scene }; g.updateMatrixWorld(true); return CS;
  }
  const qLie = qCase.clone().multiply(new QT().setFromEuler(new E3(Math.PI / 2, 0, 0))); // 렌즈가 위로, 다리는 접어서 아래로
  const qWorn = new QT(), qMid = qLie.clone().slerp(qWorn, 0.6);
  const CASE = new V3(0, 0.0235, 0.01).applyQuaternion(qCase).add(CPOS);
  const KF = [[0, CASE.x, CASE.y, CASE.z, 0, 1], [2.75, CASE.x, CASE.y, CASE.z, 0, 1], [3.6, 0.45, 0.97, 0.13, 0.6, 1], [4.65, 0.6, 1.135, 0.17, 1, 0], [5.05, 0.6, 1.15, 0.2, 1, 0], [WEAR0, 0.6, 1.188, 0.33, 1, 0]]; // [초, x, y, z, 돌림(0 누움 → 1 씀), 다리 접힘]
  function glKey(t) {
    let i = 0; while (i < KF.length - 2 && t > KF[i + 1][0]) i++;
    const A = KF[i], B = KF[i + 1], k = sm(A[0], B[0], t), q = new QT();
    const r = lerp(A[4], B[4], k); if (r <= 0.6) q.copy(qLie).slerp(qWorn, r); else q.copy(qMid).slerp(qWorn, (r - 0.6) / 0.4);
    const lift = i === 1 ? Math.sin(k * Math.PI) * 0.03 : 0;
    return { p: new V3(lerp(A[1], B[1], k), lerp(A[2], B[2], k) + lift, lerp(A[3], B[3], k)), q, f: lerp(A[5], B[5], sm(0.15, 0.95, k)) };
  }
  // 카메라: 내 눈 자리에서 고개만 [초, 좌우, 위아래, 화각]. 걸어가는 감독관 등 → 천천히 왼쪽 → 오른쪽 → 필통 → 지퍼 반쯤에서 눈만 들어 감독관 → 안경 → 타이틀 화면
  const CAMK = [[0, 0.2, -0.42, 52], [0.95, 0.2, -0.45, 52], [1.75, 0.52, -0.16, 52], [3.45, 0.36, -0.1, 52], [4.35, 0.82, -0.1, 52], [5.05, 0.82, -0.1, 52], [6.25, -0.62, -0.1, 52], [6.95, -0.62, -0.1, 52], [7.55, 0.12, -0.16, 52], [7.75, 0.12, -0.16, 52],
    [4.55 + LSH, 0.28, -0.76, 52], [5.05 + LSH, 0.28, -0.76, 52], [5.35 + LSH, 0.2, -0.12, 52], [5.75 + LSH, 0.2, -0.12, 52], [6.1 + LSH, 0.28, -0.76, 52],
    [6.9 + LSH, 0.27, -0.74, 52], [7.75 + LSH, 0.13, -0.4, 52], [8.65 + LSH, 0.03, -0.1, 52], [WEAR, 0.0, -0.06, 52], [WEAR + BOOT, 0.0, -0.06, 52], [WEAR + BOOT + 1.3, 0.07, -0.33, 60]];
  function camKey(t) { if (t >= CAMK[CAMK.length - 1][0]) return CAMK[CAMK.length - 1].slice(1); let i = 0; while (i < CAMK.length - 2 && t > CAMK[i + 1][0]) i++; const A = CAMK[i], B = CAMK[i + 1], k = sm(A[0], B[0], t); return [lerp(A[1], B[1], k), lerp(A[2], B[2], k), lerp(A[3], B[3], k)]; }
  function paperHome(EX) { const P = EX.paper; if (!P) return; const h = P.userData.home; if (h) { P.position.copy(h.p); P.rotation.copy(h.r); } P.visible = true; }

  // ---------- 3D: 시험장을 그리기 바로 전에 카메라·감독관·손·필통·안경을 놓는다 ----------
  const R3 = { cam: null, near0: null };
  (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E0, nowT, EX, cam) => {
    if (TG.off || scene !== 'title' || !STATE.titleE || E0 !== STATE.titleE) return;
    R3.cam = cam; if (R3.near0 == null) R3.near0 = cam.near;
    const a = carveOf(EX.staff[0]), U = window.__ME;
    TG.ok3d = !!(a && U && U.L && U.R && U.sc === EX.scene && EX.paper);
    if (!TG.ok3d) return;
    const t = TG.t, P = TG.ret ? TG.ret.P : Infinity, pz = t - P;
    for (let i = 1; i < EX.staff.length; i++) { const o = carveOf(EX.staff[i]); if (o) o.visible = false; }
    paperHome(EX); { const d = 1 - sm(0.05, 0.3, t); EX.paper.position.y += 0.05 * d; EX.paper.position.z -= 0.03 * d; EX.paper.position.x -= 0.025 * d; EX.paper.rotation.z = 0.06 * d; } // 감독관이 막 놓은 시험지가 툭
    if (EX.gadget) { EX.gadget.pcase.visible = false; EX.gadget.eraser.visible = false; }
    const h = ht(t), C = pencilCase(EX), open = sm(1.7, 2.15, h) * 0.68 + sm(2.15, 2.4, h) * 0.32; C.lid.rotation.x = -1.95 * open * (1 - sm(4.4, 5.0, h)); C.g.updateMatrixWorld(true); // 다 꺼내면 닫아 둔다
    const gl = glasses(EX), K = glKey(Math.min(h, WEAR0)); gl.g.position.copy(K.p); gl.g.quaternion.copy(K.q); fold(gl.g, K.f); gl.g.visible = t < WEAR; gl.g.updateMatrixWorld(true);
    gl.g.userData.led.material.color.setHex(Math.floor(t * 3) % 2 ? 0x2a7a40 : 0x74ff8e);
    if (pz > 0) U.L.g.visible = U.R.g.visible = true; // 고개를 숙이면 게임(me-carve)이 놓은 쉬는 손 그대로
    else { // 왼손: 필통 옆에서 쉬다가 → 지퍼 손잡이 → 안경 왼쪽 끝을 쥐고 들어 올린다
      const rest = new V3(0.39, 0.748, 0.17), grip = gl.g.localToWorld(new V3(-0.074, -0.004, 0.02)).add(new V3(-0.012, -0.022, 0.02));
      const zip = C.pull.localToWorld(new V3(0.0, 0.004, 0.012)).add(new V3(0.0, -0.004, 0.01));
      const tip = rest.clone().lerp(zip, sm(1.25, 1.7, h)); tip.lerp(grip, sm(2.15, 2.65, h));
      const elbow = new V3(0.3, 0.9, 0.62), backRest = new V3(-0.55, -0.03, 0.83), backUp = elbow.clone().sub(tip).normalize(), back = backRest.clone().lerp(backUp, sm(2.5, 3.5, h)).normalize();
      handTo(U.L, tip, back, lerp(-0.15, 0.9, sm(2.6, 3.9, h)));
      U.L.g.visible = t < WEAR; U.R.g.visible = h < 3.9;
    }
    const w = prAt(t); TG.pr = w; const R = TG.ret, early = R && t >= R.tp;
    if (!early && t >= WALK0 - 0.05 && t <= WT1 + 0.1) placeWalk(a, w, stepK(t, WALK0, WT1, lerp(0.35, 0.08, sm(WALK0 - 0.1, WALK0 + 0.35, t)))); // 고개는 내 책상 내려보기 → 앞 보기
    else if (w.seg) placeWalk(a, w, stepK(t, w.seg.t0, w.seg.t1, 0.08));
    else if (w.fade) placeWalk(a, w, stepK(t, w.fade.t0, R.tp + 0.3, 0.08)); // 누른 순간 걷던 걸음은 0.3초에 걸쳐 멈춘다
    else { const put = 1 - sm(0.3, 0.7, t); place(a, w.x, w.z, w.yaw, t < WALK0 ? { ra: -1.25 * put, la: 0.05 * put, pitch: 0.35 + 0.2 * put } : { pitch: 0.08 }); a.rotation.z = 0; }
    let [yaw, pitch, fov] = camKey(t);
    if (P < Infinity) { const k = sm(P + 0.15, P + 1.05, t), V = (EX.views && EX.views.paper) || { yaw: 0, pitch: -0.83, fov: 40 }; yaw = lerp(yaw, V.yaw, k); pitch = lerp(pitch, V.pitch, k); fov = lerp(fov, V.fov, k); } // 고개를 숙여 시험지 = 게임의 시험지 보기
    cam.position.copy(EYE); cam.rotation.order = 'YXZ'; cam.rotation.set(pitch, yaw, 0); if (Math.abs(cam.fov - fov) > 1e-3) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const near = h > 4.5 && t < WEAR ? 0.006 : R3.near0; if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); } // 눈앞까지 온 안경이 잘리지 않게
    cam.updateMatrixWorld(true);
  });

  // ---------- 안경을 쓴 뒤: 테 (eyewear.js 의 '두꺼운 검은 뿔테'를 그대로) + 테 밖은 흐린 교실 ----------
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.g = c.getContext('2d'); return c; };
  const S1 = mk(8, 8), S2 = mk(8, 8), S3 = mk(8, 8), TMP = mk(8, 8);
  function rimKit() { const K = window.EYEWEAR && EYEWEAR.kit ? EYEWEAR.kit('thick') : null; return K && K.out ? K : null; }
  function blurWorld(b, W, H, K) {
    const wc = document.getElementById('world'); if (!wc || !wc.width || !K.out) return;
    const size = (c, w, h) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.g.imageSmoothingEnabled = true; c.g.clearRect(0, 0, w, h); };
    const w1 = Math.max(8, Math.round(W / 4)), h1 = Math.max(8, Math.round(H / 4)); size(S1, w1, h1); S1.g.drawImage(wc, 0, 0, w1, h1);
    const w2 = Math.max(4, Math.round(w1 / 2)), h2 = Math.max(4, Math.round(h1 / 2)); size(S2, w2, h2); S2.g.drawImage(S1, 0, 0, w2, h2);
    const w3 = Math.max(4, Math.round(w2 / 2)), h3 = Math.max(4, Math.round(h2 / 2)); size(S3, w3, h3); S3.g.drawImage(S2, 0, 0, w3, h3);
    size(TMP, W, H); TMP.g.drawImage(S3, 0, 0, W, H); TMP.g.globalCompositeOperation = 'destination-in'; TMP.g.drawImage(K.out, 0, 0, W, H); TMP.g.globalCompositeOperation = 'source-over';
    b.drawImage(TMP, 0, 0);
  }

  // ---------- 지금 타이틀 HUD (시험 화면 '중고 AI 안경' HUD 자리 그대로: 시작을 누르면 그대로 시험 HUD가 된다) ----------
  const FL = [1, 0, 1, 0, 1, 1], fl = (t, t0) => t < t0 ? 0 : t < t0 + 0.24 ? FL[Math.floor((t - t0) / 0.04)] : 1; // 켜질 때 몇 번 깜빡
  const ST_WORD = { back: '등 돌림', come: '다가오는 중', watch: '주시 중', go: '멀어지는 중', patrol: '순찰 중' }, ST_COL = { back: CALM, come: AMBER, watch: RED, go: AMBER, patrol: AMBER };
  const pad2 = n => String(n).padStart(2, '0');
  const MDL = () => { try { const m = CONFIG.models[G.gear.model]; return m ? m.name : 'AI'; } catch (_) { return 'AI'; } };
  function hud(k, t, tm, s, a, pz) {
    const b = k.b, M = k.M, R = k.R, stc = ST_COL[s.st] || AMBER;
    const X0 = 62, Y0 = 40, CX = LW - 62, CY = Y0 + 2, CY2 = Y0 + 18;
    const pressed = pz > 0, ua = pressed ? 1 - sm(0.08, 0.42, pz) : 1, go = pressed && pz > 0.2; // 시작을 누르면 타이틀에만 있는 줄은 걷히고 시계·문항·의심은 시험 값으로
    const sus = pressed ? s.sus * (1 - sm(0.1, 0.6, pz)) : s.sus, sp = Math.round(sus * 100);
    let al = a * fl(t, 1.05);
    if (al > 0) { b.globalAlpha = al; M('LENS-OS 0.9b', X0, Y0, 9, G1); M('BAT ▮▮▮ 100%', X0, Y0 + 13, 9, G1);
      const n = Math.max(0, Math.min(3, Math.floor((t - 1.15) / 0.12) + 1)), ly = Y0 + 31; b.globalAlpha = al * ua;
      if (ua > 0) { if (n > 0) M('초점 ......... 고정', X0, ly, 7.5, G1); if (n > 1) M('정답 ......... 대기', X0, ly + 11, 7.5, G1);
        if (n > 2) { const w = M('감독관 ....... ', X0, ly + 22, 7.5, G1); if (!(s.st === 'watch' && Math.floor(tm * 4) % 2)) M(ST_WORD[s.st] || '', X0 + w, ly + 22, 7.5, stc); } } }
    al = a * fl(t, 1.2);
    if (al > 0) { const N = 8, bx = LW / 2 - 44, test = t < 1.62, on = test ? Math.round(N * clamp01((t - 1.2) / 0.3)) : Math.round(sus * N);
      b.globalAlpha = al; M('의심', bx - 8, Y0, 9, G1, 'right');
      for (let i = 0; i < N; i++) { b.globalAlpha = al * (i < on ? 1 : 0.3); R(bx + i * 9, Y0 - 5, 6, 10, !test && i < on && sp >= 60 ? RED : G1); }
      b.globalAlpha = al; M(`${test ? 0 : sp}%`, bx + N * 9 + 4, Y0, 9, G1); }
    al = a * fl(t, 1.28);
    if (al > 0) { const sec = Math.ceil(E && E.timeTotal ? E.timeTotal : 60), qt = E && E.qs ? E.qs.length : 5;
      b.globalAlpha = al; M(go ? `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}` : '08:40', CX, CY, 18, G1, 'right'); M(go ? `Q 01/${pad2(qt)}` : '1교시 · 시험 대기', CX, CY2, 8, G1, 'right'); }
    al = a * fl(t, 1.36) * ua;
    if (al > 0) { const cx = 58, cy = 262, r = 28, an = tm * 2.2;
      b.save(); b.globalAlpha = al; b.fillStyle = PANEL; b.beginPath(); b.arc(cx, cy, r, 0, 7); b.fill(); b.strokeStyle = G1; b.lineWidth = 1; b.stroke();
      b.globalAlpha = al * 0.4; b.beginPath(); b.arc(cx, cy, 15, 0, 7); b.stroke();
      b.beginPath(); b.moveTo(cx, cy); b.arc(cx, cy, r, an - 0.5, an); b.closePath(); b.fillStyle = G1; b.globalAlpha = al * 0.18; b.fill(); b.restore();
      b.globalAlpha = al; k.poly([[cx, cy + 6], [cx - 4, cy + 13], [cx + 4, cy + 13]], '#ffffff');
      const x = cx + s.rx * (r - 5), y = cy + 9 + s.rz * (r - 2); k.disc(x, y, 3, stc); if (s.st === 'watch' && Math.floor(tm * 4) % 2 === 0) k.ring(x, y, 5, stc);
      k.T('감독관 레이더', cx, cy + r + 9, 7, '#ffffff', 'center', 500); }
    if (pressed) { b.globalAlpha = a * sm(0.2, 0.6, pz); M('READY', X0, LH - 44, 9, G1); M(MDL(), X0, LH - 31, 7.5, G1); } // 시험 HUD 왼쪽 아래 줄이 미리 들어와 있게
    b.globalAlpha = 1;
  }
  const TBOX = { x: 344, y: 72, w: 292, h: 130 };
  function deco(b, a) { // 제목 둘레 점선 장식 (지금 타이틀과 같은 자리)
    const seg = (x0, x1, y, h, a0, a1) => { const n = Math.max(1, Math.round((x1 - x0) / 6)); for (let i = 0; i < n; i++) { b.globalAlpha = a * (a0 + (a1 - a0) * (i / Math.max(1, n - 1))); b.fillStyle = G1; b.fillRect(Math.round(x0 + (x1 - x0) * i / n), y, Math.ceil((x1 - x0) / n), h); } };
    seg(462, 556, 84, 1, 0.95, 0.15); seg(366, 437, 99, 2, 0.1, 1); seg(388, 446, 105, 1, 0.1, 0.9); seg(360, 431, 112, 2, 0.1, 1); seg(428, 579, 205, 1, 0.1, 1);
    b.globalAlpha = a; b.fillStyle = G1; for (let i = 0; i < 5; i++) for (let r = 0; r < 5; r++) b.fillRect(585 + i * 5 + ((4 - r) * 0.6 | 0), 203 + r, 3, 1); b.globalAlpha = a * 0.85; b.fillRect(618, 206, 8, 1); b.globalAlpha = 1;
  }
  function timeline(t) { return { logo: clamp01((t - 1.35) / 0.26), shake: t > 1.61 && t < 1.86 ? Math.round(Math.sin(t * 97) * 2 * (1 - (t - 1.61) / 0.25)) : 0, btn: t < 1.95 ? 0 : t < 2.35 ? (Math.floor((t - 1.95) * 20) % 2 ? 0.2 : 1) : 1, tick: sm(2.25, 2.7, t) }; }
  // 부팅 (5·6차 c: 안경 모양 아이콘 + 작은 LENS-OS 글자 + 얇은 줄 → 글자가 HUD 왼쪽 위 'LENS-OS' 자리로 줄어든다)
  function bootLogo(k, th) {
    const b = k.b, B = BOOT, cx = 320, cy = 146, WZ = 11, WY = 176;
    const dim = sm(0, 0.25, th) * (1 - sm(B + 0.65, B + 1.1, th));
    if (dim > 0) { b.globalAlpha = 0.74 * dim; b.fillStyle = '#020a05'; b.fillRect(0, 0, LW, LH); b.globalAlpha = 1; }
    if (th < 0.25 || th > B + 1.25) return;
    const ma = 1 - sm(B + 0.45, B + 0.7, th);
    const glow = (fn, a) => { b.save(); b.globalAlpha = a; b.strokeStyle = G1; b.lineWidth = 2; b.shadowColor = G1; b.shadowBlur = 5 * (k.S || HUD_SCALE); b.lineCap = 'round'; b.lineJoin = 'round'; fn(); b.restore(); };
    if (ma > 0) {
      const pd = sm(0.3, 0.85, th); // 선이 한 번에 그려진다
      const lens = sx => { const x = cx + sx * 14, w = 20, h = 15, r = 6; b.moveTo(x - w / 2 + r, cy - h / 2); b.arcTo(x + w / 2, cy - h / 2, x + w / 2, cy + h / 2, r); b.arcTo(x + w / 2, cy + h / 2, x - w / 2, cy + h / 2, r); b.arcTo(x - w / 2, cy + h / 2, x - w / 2, cy - h / 2, r); b.arcTo(x - w / 2, cy - h / 2, x + w / 2, cy - h / 2, r); b.closePath(); };
      if (pd > 0) glow(() => { b.setLineDash([150 * pd, 400]); b.beginPath(); lens(-1); lens(1); b.moveTo(cx - 4, cy - 3); b.quadraticCurveTo(cx, cy - 6, cx + 4, cy - 3); b.stroke(); }, ma);
      const led = sm(0.85, 1.0, th) * (th > 1.0 && th < 1.4 && Math.floor(th * 8) % 2 ? 0.35 : 1); // 왼쪽 위 카메라 불이 한 번 깜빡
      if (led > 0) { b.globalAlpha = ma * led; b.fillStyle = G_HI; b.fillRect(cx - 24 - 1, cy - 11, 3, 3); b.globalAlpha = 1; }
    }
    const ww = k.TW('LENS-OS', WZ, 700), x0 = Math.round(cx - ww / 2);
    const out = sm(B + 0.6, B + 1.02, th), s1 = lerp(1, 9 / WZ, out), ga = 1 - sm(B + 1.05, B + 1.2, th);
    const wa = sm(1.0, 1.35, th) * ga;
    if (wa > 0) { b.save(); b.translate(lerp(x0, 62, out) - s1 * x0, lerp(WY, 40, out) - s1 * WY); b.scale(s1, s1); b.globalAlpha = wa; k.M('LENS-OS', x0, WY, WZ, G1); b.restore(); b.globalAlpha = 1; }
    const lp = sm(1.45, 2.25, th), ly = WY + Math.round(WZ * 0.8); // 얇은 줄이 차오른다 = 켜지는 중
    if (lp > 0 && ma > 0) { b.globalAlpha = ma * 0.25; b.fillStyle = G1; b.fillRect(x0, ly, ww, 1); b.globalAlpha = ma; b.fillRect(x0, ly, Math.round(ww * lp), 1); b.globalAlpha = 1; }
  }
  function rankInfo() {
    const RK = STATE.rank || { k: 0, page: 0 }, rows = rankRows();
    return RK.old ? { k: RK.k, page: RK.page, rows, total: Math.max(NETOLD.total, rows.length), listed: Math.max(NETOLD.total, rows.length), runs: 0, online: true, old: true, canOld: true, wait: !NETOLD.rows || NETOLD.busy }
      : { k: RK.k, page: RK.page, rows, total: rankTotal(rows), listed: netOn() && NET.rows ? Math.max(NET.total, rows.length) : rows.length, runs: rankRuns(), online: netOn() && !!NET.rows, old: false, canOld: netOn() };
  }
  function overlay(k) {
    const b = k.b, W = b.canvas.width, H = b.canvas.height, t = TG.t, tm = t, btns = [], hasSave = G.stats.exams > 0;
    if (t < WEAR) return btns;
    const A = LENS.titleArt(k.S || HUD_SCALE), RK = rankInfo(), rk = RK.k, tp = TG.ret ? TG.ret.tp : null, pz = tp == null ? -9 : t - tp, ua = (tp == null ? 1 : 1 - sm(0.08, 0.42, pz)) * (1 - clamp01(rk * 2.4)); // 시작을 누르거나 석차표를 열면 제목·버튼·줄이 걷힌다
    const K = rimKit(), th = t - WEAR, zi = sm(0, 0.32, th), z = 1 + 0.55 * (1 - zi), ox = W / 2 * (1 - z), oy = H / 2 * (1 - z) - 20 * (H / LH) * (1 - zi); // 쓰는 순간: 테가 화면 밖에서 제자리로 들어온다
    if (K) { b.save(); b.setTransform(z, 0, 0, z, ox, oy); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.imageSmoothingEnabled = true; blurWorld(b, W, H, K); if (K.under) b.drawImage(K.under, 0, 0, W, H); b.restore(); }
    if (rk > 0) { b.globalAlpha = Math.round(0.55 * rk * 8) / 8; b.fillStyle = '#000000'; b.fillRect(0, 0, LW, LH); b.globalAlpha = 1; }
    bootLogo(k, th);
    if (th > 0.5) { b.globalAlpha = 0.08; b.fillStyle = G1; for (let y = 1; y < LH; y += 3) b.fillRect(0, y, LW, 1); b.globalAlpha = 1; } // 렌즈 스캔라인
    const pr = TG.pr || { x: PH[0], z: PH[1], walking: false, back: true, st: 'back' }, dx = pr.x - EYE.x, dz = pr.z - EYE.z, R7 = 7.5;
    const s = { st: pr.st || (pr.walking ? 'go' : pr.back ? 'back' : 'watch'), sus: pr.walking ? 0.2 : pr.back ? 0.12 : 0.31, rx: Math.max(-1, Math.min(1, dx / R7)), rz: Math.max(-1.1, Math.min(0.2, dz / R7)) };
    const hb = th - BOOT; hud(k, hb, tm, s, 1 - 0.35 * rk, pz); // HUD·제목은 부팅이 끝난 뒤 지금 타이틀 순서 그대로
    const P = timeline(hb);
    if (P.logo > 0 && ua > 0) { const e = 1 - Math.pow(1 - P.logo, 3), sc = 1 + 0.24 * (1 - e), al = Math.round(Math.min(1, P.logo * 1.6) * 4) / 4;
      b.save(); if (sc !== 1 || P.shake) { b.translate(495 + P.shake, 146); b.scale(sc, sc); b.translate(-495, -146); } deco(b, al * ua); b.globalAlpha = al * ua; if (A && A.title) b.drawImage(A.title, TBOX.x, TBOX.y, TBOX.w, TBOX.h); b.restore(); b.globalAlpha = 1; }
    if (P.logo >= 1 && ua > 0 && rk <= 0 && STATE.ios && !STATE.standalone) { b.globalAlpha = 0.85 * ua; k.M('아이폰은 공유 → "홈 화면에 추가"로 열면 전체 화면', 621, hasSave ? 312 : 282, 7.5, CREAM, 'right', 500); b.globalAlpha = 1; }
    if (P.btn > 0 && ua > 0) { LENS.startPanel(k, hasSave ? '이어서 하기' : '시험 시작', P.btn * ua, tm); if (hasSave) LENS.newButton(k, STATE.newArm || 0, P.btn * ua, tm);
      if (pz > 0 && pz < 0.22 && Math.floor(pz * 25) % 2 === 0) { b.globalAlpha = 0.55 * ua; k.R(452, 226, 169, 40, G1); b.globalAlpha = 1; } } // 누른 순간 번쩍
    if (P.tick > 0 && ua > 0) { const rows = RK.rows || [], str = rows.length ? rows.slice(0, 10).map((r, i) => `${i + 1}등 ${r.name} ${fmtRunT(r.t)}`).join('   ·   ') + '   ·   ' : '아직 기록이 없습니다 · 엔딩을 보면 석차표에 오릅니다   ·   ';
      LENS.ticker(k, str, Math.round(P.tick * ua * 4) / 4, tm); }
    if (rk > 0) { btns.push(...LENS.rankPanel(k, RK, rk));
      if (rk >= 0.5) { b.globalAlpha = clamp01((rk - 0.5) * 2); k.M('◀ 돌아가기', LW / 2, 334.5, 9, '#ffffff', 'center', 700); b.globalAlpha = 1; }
      if (rk >= 1) btns.push({ x: 0, y: 320, w: LW, h: LH - 320, key: 'rank:close' }); }
    if (K && K.over) { b.save(); b.setTransform(z, 0, 0, z, ox, oy); b.globalAlpha = 1; b.imageSmoothingEnabled = true; b.drawImage(K.over, 0, 0, W, H); b.restore(); } // 테는 HUD 위에
    if (th < 0.16) { b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1 - th / 0.16; b.fillStyle = '#000000'; b.fillRect(0, 0, W, H); b.restore(); } // 쓰는 순간 눈 깜빡
    b.globalAlpha = 1; b.textAlign = 'left';
    if (tp == null && t >= ARM_T && rk <= 0) { btns.push({ x: 0, y: 322, w: LW, h: LH - 322, key: 'rank:open' }, { x: 446, y: 220, w: 181, h: 50, key: 'start' }); if (hasSave) { const N = LENS.NB; btns.push({ x: N.x - 4, y: N.y - 4, w: N.w + 8, h: N.h + 8, key: 'new' }); } }
    return btns;
  }

  // ---------- 소리: 타이틀 시각으로 미리(0.12초) 짜 둔다 ----------
  const LA = 0.12, F = m => 440 * Math.pow(2, (m - 69) / 12), NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const FN = s => { const m = /^([A-G]#?)(-?\d)$/.exec(s); return F((+m[2] + 1) * 12 + NOTE[m[1]]); };
  const TL = { paper: 0.3, zip1: [8.4, 8.65], zip2: [9.75, 10.2], grip: 10.45, unfold: [12.3, 12.42], wear: 13.3, icon: 13.6, led: 14.2, blink: [14.425, 14.675], load: [14.75, 15.55], done: 15.58, shrink: 16.3, hud: [16.75, 16.9, 16.98], logo: 17.05, hit: 17.31, btn: 17.65 };
  const FX = (() => { // 효과음 B (12-06 02:37 승민 정함): 시험지 탁 · 필통 지퍼 · 안경 쥐기 · 다리 펴기 · 쓰기 + 켜짐 · 아이콘 · 카메라 불 · 켜지는 줄 · 준비 끝 · HUD로 줄어듦 · HUD 띡 · 제목 쿵 · 버튼 띠딕
    const L = [], tone = (at, f, dur, type, vol, pan = 0) => L.push(['tone', at, f, dur, type, vol, pan]), noise = (at, dur, vol, f, q, pan = 0) => L.push(['noise', at, dur, vol, f, q, pan]);
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const zipper = (t0, t1, pan) => { const n = Math.round((t1 - t0) / 0.011); for (let i = 0; i < n; i++) { const k = i / (n - 1), env = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.8 + 0.2; noise(t0 + i * 0.011 + (r() - 0.5) * 0.003, 0.012, 0.03 * env, 2400 + 1400 * k, 3, pan); } };
    noise(TL.paper, 0.07, 0.07, 1500, 0.8, -0.15); tone(TL.paper, 165, 0.05, 'triangle', 0.04, -0.15);
    zipper(TL.zip1[0], TL.zip1[1], -0.05); zipper(TL.zip2[0], TL.zip2[1] - 0.05, -0.05); noise(TL.zip2[1], 0.12, 0.02, 520, 0.7, -0.05);
    tone(TL.grip, 2600, 0.012, 'square', 0.012, -0.1); noise(TL.grip, 0.02, 0.018, 4200, 2, -0.1);
    TL.unfold.forEach((t, i) => { tone(t, 1700 + i * 140, 0.018, 'square', 0.022, i ? 0.2 : -0.2); noise(t, 0.016, 0.025, 3800, 2.5, i ? 0.2 : -0.2); });
    noise(TL.wear - 0.12, 0.14, 0.022, 1100, 0.7); tone(TL.wear, 98, 0.6, 'sine', 0.07); [440, 554, 659, 880].forEach((f, i) => tone(TL.wear + 0.03 + i * 0.05, f, 0.06, 'sine', 0.022));
    [659, 784, 988, 1318].forEach((f, i) => tone(TL.icon + i * 0.14, f, 0.07, 'triangle', 0.026));
    tone(TL.led, 1760, 0.05, 'sine', 0.035); TL.blink.forEach(t => tone(t, 2200, 0.01, 'square', 0.008));
    for (let t = TL.load[0]; t < TL.load[1] - 0.01; t += 0.08) tone(t, 1900 + (t - TL.load[0]) * 300, 0.012, 'square', 0.01);
    [784, 1046, 1318].forEach((f, i) => tone(TL.done + i * 0.08, f, 0.09, 'triangle', 0.07));
    noise(TL.shrink, 0.32, 0.012, 2500, 0.6); [1320, 990, 660].forEach((f, i) => tone(TL.shrink + i * 0.07, f, 0.06, 'sine', 0.02));
    TL.hud.forEach(t => tone(t, 1500, 0.02, 'square', 0.02));
    for (let i = 0; i < 5; i++) noise(TL.logo + i * 0.05, 0.06, 0.008 + i * 0.006, 800 + i * 550, 1.2);
    tone(TL.hit, 55, 0.7, 'sine', 0.17); tone(TL.hit, 110, 0.25, 'square', 0.03); noise(TL.hit, 0.28, 0.06, 300, 0.7);
    tone(TL.btn, 1046, 0.05, 'square', 0.03); tone(TL.btn + 0.05, 1568, 0.08, 'square', 0.03);
    return L.sort((a, b) => a[1] - b[1]);
  })();
  // 교실 소리: 가끔 연필·종이 (게임 시험장 소리에서 초침만 뺀 것). 영상과 같은 때, 47.6초 뒤로는 뒤 여섯 개를 25.6초마다
  const AMB = [[3, 'p', 0.56], [5.93, 's', 0.3], [8.93, 'p', -0.53], [12.93, 'p', -0.74], [16, 's', -0.01], [21.93, 's', 0.14], [26.4, 'p', 0.45], [30.5, 's', -0.3], [34.6, 'p', -0.55], [38.9, 's', 0.2], [43.1, 'p', 0.6], [47.6, 's', -0.4]], AMB_T = 25.6;
  // 2번 살금살금 (12-06 01:48 승민 정함): 100BPM 8분음표, E 마이너 까치발 베이스 · 손가락 딱 · 쉐이커, 5~8마디 비브라폰. 크기 ×1.27
  const SPY = { step: 60 / 100 / 2, gain: 1.27,
    bass: [['E2', null, 'G2', null, 'B2', null, 'A#2', 'A2'], ['E2', null, 'G2', null, 'B2', null, 'C3', 'B2'], ['C2', null, 'E2', null, 'G2', null, 'F#2', 'F2'], ['B1', null, 'D#2', null, 'F#2', null, 'A2', 'B2'],
      ['E2', null, 'G2', null, 'B2', null, 'A#2', 'A2'], ['E2', null, 'G2', null, 'B2', null, 'C3', 'B2'], ['A1', null, 'C2', null, 'E2', null, 'D#2', 'D2'], ['B1', null, 'D#2', null, 'F#2', 'A2', 'B2', 'D#3']],
    mel: { 4: [[0, 'B4', 0.9], [4, 'G4', 0.25], [5, 'A4', 0.25], [6, 'B4', 0.5]], 5: [[0, 'E5', 0.6], [2, 'D#5', 0.3], [4, 'D5', 0.3], [6, 'B4', 0.6]], 6: [[0, 'C5', 0.5], [2, 'E5', 0.3], [4, 'A4', 0.9]], 7: [[0, 'D#5', 0.4], [2, 'F#5', 0.4], [4, 'B4', 0.3], [5, 'A4', 0.25], [6, 'F#4', 0.6]] },
    play(i, tone, noise) {
      const s = i % 64, bar = s >> 3, k = s % 8, n = this.bass[bar][k];
      if (n) { const f = FN(n); tone(f, 0.17, 'triangle', 0.11); tone(f * 2, 0.12, 'triangle', 0.035); tone(f * 2, 0.05, 'square', 0.008); }
      noise(0.025, k % 2 ? 0.014 : 0.008, 7000, 1);
      if (k === 2 || k === 6) { noise(0.03, 0.05, 2300, 4); tone(1650, 0.015, 'square', 0.01); }
      if (k === 0 && (bar === 3 || bar === 7)) ['B3', 'D#4', 'F#4', 'A4'].forEach(x => tone(FN(x), 0.09, 'square', 0.009));
      if (k === 0 && bar % 4 === 0) tone(55, 0.14, 'sine', 0.06);
      const mel = this.mel[bar]; if (mel) for (const [kk, x, d] of mel) if (kk === k) { const f = FN(x); tone(f, d, 'sine', 0.06); tone(f * 4, 0.05, 'sine', 0.007); tone(f * 2, d * 0.6, 'triangle', 0.008); }
    } };
  const panAt = (x, z, tc) => { const dx = x - EYE.x, dz = z - EYE.z; return Math.max(-0.85, Math.min(0.85, -Math.sin(Math.atan2(-dx, -dz) - camKey(tc)[0]))); };
  function legsIn(a, z) { // 그 사이에 걷는 구간들: [시작, 끝, 누른 뒤엔 소리 안 냄]
    const L = [[WALK0, WT1, false]], R = TG.ret;
    if (z >= PAT0) { const c0 = Math.max(0, Math.floor((a - PAT0) / PSEG.T) - 1), c1 = Math.floor((z - PAT0) / PSEG.T);
      for (let c = c0; c <= c1; c++) for (const s of PSEG.S) if (s.k === 'walk') { const t0 = s.t0 + c * PSEG.T, t1 = s.t1 + c * PSEG.T; if (t1 + 0.1 > a && t0 < z) L.push([t0, t1, !(R && R.kind === 'cont' && Math.abs(t1 - R.P) < 1e-6)]); } }
    if (R && R.kind === 'walk') L.push([R.w0, R.w1, false]);
    return L;
  }
  function sound(t) {
    const a = TG.sched, z = t + LA; if (z <= a) return; TG.sched = z;
    if (typeof audio === 'undefined' || !audio || muted || audio.ac.state !== 'running') return; // 아직 화면을 안 눌렀으면 그 사이 소리는 건너뛴다
    const dl = x => Math.max(0, x - t), R = TG.ret, open = STATE.rank && STATE.rank.open;
    for (const e of FX) if (e[1] > a && e[1] <= z) { if (e[0] === 'tone') toneAt(e[2], e[3], e[4], e[5], dl(e[1]), e[6]); else noiseAt(e[2], e[3], dl(e[1]), e[4], e[5], e[6]); }
    if (CONFIG.sound && CONFIG.sound.amb !== false) { // 교실 연필·종이
      const amb = (at, kind, pan) => { if (at <= a || at > z) return; if (kind === 'p') for (let j = 0; j < 4; j++) noiseAt(0.05, 0.02, dl(at) + j * 0.07, 3200, 2, pan); else noiseAt(0.25, 0.025, dl(at), 900, 0.8, pan); };
      for (const [t0, kind, pan] of AMB) amb(t0, kind, pan);
      for (let c = Math.max(1, Math.floor((a - AMB[6][0]) / AMB_T)); AMB[6][0] + c * AMB_T <= z; c++) for (let i = 6; i < AMB.length; i++) amb(AMB[i][0] + c * AMB_T, AMB[i][1], AMB[i][2]); }
    for (const [t0, t1, cut] of legsIn(a, z)) for (let n = Math.max(1, Math.floor((a - t0) / (HOLDW * 2)) + 1); ; n++) { // 목각 발소리: 걸음 자세 0·2 마다, 가까울수록 크게
      const tc = t0 + HOLDW * 2 * n; if (tc > z || tc > t1 + 0.02) break; if (tc <= a || (cut && R && tc > R.tp)) continue;
      const mv = sm(t0 - 0.05, t0 + 0.2, tc) * (1 - sm(t1 - 0.25, t1 + 0.05, tc)), p = prAt(tc), dist = Math.hypot(p.x - EYE.x, p.z - EYE.z), near = clamp01(1 - (dist - 1.0) / 5.0);
      const pan = panAt(p.x, p.z, tc), vol = (0.035 + 0.085 * near) * mv, h = Math.sin(tc * 91.7) * 43758.5453, r = (0.95 + (h - Math.floor(h)) * 0.1) * (n % 2 ? 0.94 : 1);
      if (vol < 0.002) continue;
      toneAt(150 * r, 0.06, 'sine', vol * 0.9, dl(tc), pan); toneAt(560 * r, 0.04, 'triangle', vol * 0.8, dl(tc), pan); toneAt(560 * r * 2.76, 0.018, 'sine', vol * 0.3, dl(tc), pan); noiseAt(0.014, vol * 0.7, dl(tc), 3000, 1.4, pan);
    }
    if (!(CONFIG.sound && CONFIG.sound.music === false) && !open && z > TL.hit) { // 음악: 제목 '쿵'에 첫 박, 배경음으로 친다 (효과음만 꺼도 난다)
      const play = () => { for (let i = Math.max(0, Math.floor((a - TL.hit) / SPY.step)); ; i++) { const at = TL.hit + i * SPY.step; if (at > z) break; if (at <= a) continue;
        const d = dl(at); SPY.play(i, (f, dur, type, vol) => toneAt(f, dur, type, vol * SPY.gain, d), (dur, vol, f, q) => noiseAt(dur, vol * SPY.gain, d, f, q)); } };
      if (typeof window.__music === 'function') window.__music(play); else play();
    }
  }
  const clickSnd = () => { try { toneAt(660, 0.05, 'square', 0.07); toneAt(990, 0.06, 'square', 0.07, 0.05); toneAt(1320, 0.12, 'triangle', 0.06, 0.1); } catch (_) { } };
  const startSnd = () => { try { clickSnd(); noiseAt(0.28, 0.03, 0.12, 700, 0.7); } catch (_) { } }; // 이어서 하기 (예전 타이틀과 같은 소리)

  // ---------- 흐름 ----------
  function titleExamG() { // 타이틀 뒤 첫 시험장: 안경을 쓰기 전이라 스캔·AI 답은 없다 (예전 타이틀이 먼저 만들어 둔 시험장이어도)
    titleExam(); if (E.tgPlain) return;
    E.tgPlain = true; E.ai = false; E.scan = 0;
  }
  function enter() { // 들어올 때마다: 처음이면 0초부터, 게임 안에서 타이틀로 돌아오면 안경을 쓴 타이틀 화면부터 [임시]
    const again = TG.entered; TG.entered = true;
    Object.assign(TG, { t: again ? READY_T : 0, sched: again ? READY_T : 0, live: false, wait: 0, ret: null, handed: false, pr: null });
  }
  function ready() {
    const fonts = !document.fonts || (document.fonts.check('400 60px "Black Han Sans"', 'AI 안경으로 살아남기') && document.fonts.check('12px "Galmuri11"', '석차표 시험 시작'));
    return TG.ok3d && (fonts || TG.wait > 4) && !!rimKit();
  }
  const INTRO_KEY = 'ai-glasses-intro-seen'; let introOk = null; // 타이틀 연출을 한 번 끝까지 봤나 (새로 하기로 저장을 지워도 남는다)
  function introSeen(set) { if (set) { introOk = true; try { localStorage.setItem(INTRO_KEY, '1'); } catch (_) { } return true; } if (introOk == null) { try { introOk = localStorage.getItem(INTRO_KEY) === '1'; } catch (_) { introOk = false; } } return introOk; }
  function skipTo(t) { if (TG.t >= t) return; TG.t = t; TG.sched = t; }
  function press() { clickSnd(); TG.ret = planReturn(TG.t); }
  function handoff() { // 튜토리얼로: 같은 시험장·같은 자리. 감독관은 지금 선 자리·자세 그대로(칠판 쪽 서 있기), 나는 시험지를 보는 채로
    const T0 = STATE.titleE; STATE.titleE = null; leaveTitle(T0); STATE.titleOut = 0;
    E.view = 'paper'; E.prevView = 'paper'; E.viewT = 1; E.start = 0; // 시험 시계는 시작을 누를 때 이미 시험 값으로 바뀌어 있다
    const s0 = E.staff && E.staff[0]; if (s0) Object.assign(s0, { side: 'L', u: 0.94, dir: -1, phase: 'stand', t: 0, dur: 7.5, away: false, from: null, help: null, check: null, peek: null, blink: 0, out: false });
    if (GL) GL.g.visible = false; if (CS) CS.lid.rotation.x = 0; // 필통은 닫힌 채 그 자리에
    if (R3.cam && R3.near0 != null && R3.cam.near !== R3.near0) { R3.cam.near = R3.near0; R3.cam.updateProjectionMatrix(); }
    if (window.__ME && __ME.L) __ME.L.g.visible = __ME.R.g.visible = true;
    TG.handed = true;
  }
  scenes.title.update = function (dt) {
    if (TG.off) return OLD.update.call(this, dt);
    if (now - TG.seen > 0.5 || !TG.entered) enter(); TG.seen = now;
    takeReleases(); titleExamG();
    if (!TG.live) { TG.wait += dt; takeTaps(); if (ready()) TG.live = true; else if (TG.wait > 10) TG.off = true; return; } // 10초 안에 목각 모델을 못 받으면 예전 타이틀
    TG.t += dt; const t = TG.t, hasSave = G.stats.exams > 0;
    const RK = STATE.rank || (STATE.rank = { open: false, k: 0, page: 0 }), taps = takeTaps();
    RK.k = clamp(RK.k + (RK.open ? 1 : -1) * dt / 0.6, 0, 1);
    STATE.newArm = Math.max(0, (STATE.newArm || 0) - dt);
    if (TG.ret) { sound(t); if (t >= TG.ret.P + HAND) handoff(); return; } // 눌렀다: 감독관이 제자리에 서고 고개를 다 숙이면 튜토리얼
    if (t >= ARM_T && !introSeen()) introSeen(true); // [12-08 승민] 처음 온 사람은 한 번은 끝까지 본다 → 그다음부터는 눌러서 건너뛴다
    if (t < ARM_T) { if ((hasSave || introSeen()) && (taps.length || pressed('Enter') || pressed('Space'))) skipTo(READY_T); sound(TG.t); return; } // 저장이 있거나 연출을 한 번 끝까지 봤으면 눌러서 건너뛰기
    let key = null; for (const [x, y] of taps) { const h = (BTNS || []).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (h) key = h.key; }
    if (RK.open) {
      if (key === 'rank:close' || pressed('Escape') || pressed('Backspace')) { RK.open = false; RK.old = false; sfx.flip(); }
      else if ((key === 'rank:season' || pressed('Tab')) && netOn()) { RK.old = !RK.old; RK.page = 0; sfx.turn(); if (RK.old) netLoadOld(); }
      else if (key === 'rank:up' || pressed('ArrowUp')) { RK.page = Math.max(0, RK.page - 1); sfx.turn(); }
      else if (key === 'rank:down' || pressed('ArrowDown')) { RK.page = Math.min(Math.max(0, Math.ceil(rankRows().length / 10) - 1), RK.page + 1); sfx.turn(); }
      sound(t); return;
    }
    if (RK.k > 0) { sound(t); return; }
    if (hasSave && (key === 'new' || pressed('KeyN'))) { // 새로 하기: 두 번 눌러야 저장을 지우고(지우기 전 한 벌은 남김) 튜토리얼로. 석차표 기록은 남는다
      if (STATE.newArm > 0) { STATE.newArm = 0; backupSave(); wipe(); titleExamG(); sfx.buy(); TG.seen = now; press(); }
      else { STATE.newArm = 3; sfx.no(); }
      sound(t); return;
    }
    if (STATE.newArm > 0 && pressed('Escape')) { STATE.newArm = 0; sound(t); return; }
    if (key === 'rank:open' || pressed('KeyR')) { RK.open = true; RK.page = 0; sfx.news(); if (netOn()) netLoad(100); sound(t); return; }
    if (key === 'start' || pressed('Enter') || pressed('Space')) {
      if (hasSave) { startSnd(); STATE.titleE = null; E = null; goHub(null); return; } // 이어서 하기 = 고시원 (예전 타이틀과 같음)
      press();
    }
    sound(t);
  };
  scenes.title.draw = function (B) {
    if (TG.off) return OLD.draw.call(this, B);
    titleExamG(); WORLD.renderExam(E, now);
    if (!TG.live) { const b = B.k.b; b.save(); b.globalAlpha = 1; b.fillStyle = '#000000'; b.fillRect(0, 0, LW, LH); b.restore(); BTNS = []; return; } // 시험장·글꼴을 받는 동안은 까만 화면
    BTNS = overlay(B.k);
  };
  window.TITLE_GLASS = { get t() { return TG.t; }, get live() { return TG.live; }, get off() { return TG.off; }, get ret() { return TG.ret; }, seek(t) { TG.t = t; TG.sched = t; }, PRESS_READY: ARM_T, READY_T, WEAR, PAT0 }; // 점검용
})();
