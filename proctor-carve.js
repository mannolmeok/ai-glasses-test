// 시안: 감독관을 목각 모델로 바꿔 보기. 주소에 ?proctor=carve 를 붙였을 때만 켜진다.
// 모델·뼈대는 '목각 감독관 걷기 테스트' 페이지와 같은 것(assets/carve/proctor.json·jpg). 걸음은 그 페이지에서 고른 '툭툭'(자세 4개를 사이 동작 없이 바꿈).
// 시험 관리관(agent)은 따로 깎은 목각 요원(assets/carve/agent.json·jpg)으로. ?carveagent=0 이면 요원도 지금 목각 감독관으로.
// 앉기·손 들기·입실 검사·답안지 확인처럼 팔을 쓰는 동작과 책상 밑에서 올려다보기는 아직 상자 모델로 돌아간다 (목각 머리가 커서 그 자리에선 화면을 뚫는다: 쪼그려 앉는 자세를 따로 깎아야 함).
(() => {
  'use strict';
  const QS = new URLSearchParams(location.search);
  const ON = QS.get('proctor') === 'carve' || (window.CARVE_DEFAULT && QS.get('proctor') !== 'box'); // CARVE_DEFAULT: 시안 페이지에 올린 사본은 주소 옵션 없이도 목각으로
  if (!ON || typeof THREE === 'undefined') return;
  const CLIP_ON = QS.get('carveclip') !== '0', SMOOTH = QS.get('carvestep') === 'smooth', CRISP = QS.get('carvestep') === 'crisp', H = 1.74, HOLD = 0.28, LEAN = 0.06, V = '?v=c2'; // ?carvestep=smooth: 부드럽게, ?carvestep=crisp: 절도 있게, ?carvestep=stop: 스톱모션 (기본은 툭툭)
  // ?carvestep=stop 스톱모션(12-02 4차): 목각 인형을 한 컷씩 옮겨 찍은 것처럼. 자리·방향·자세·고개를 한 컷마다 한꺼번에 바꾸고 다음 컷까지 그대로 둔다.
  //   몸이 통째로 돈다(보는 쪽으로 몸이 먼저 돌고 고개는 조금만). ?stopfps=12|8|5 (기본 8컷/초)
  const STOP = QS.get('carvestep') === 'stop', STOPFPS = Math.max(2, Math.min(24, +QS.get('stopfps') || 8));
  const MODELS = {}; // 이름 → 모델 (모양·뼈대·텍스처). proctor: 지금 목각 감독관, agent: 목각 요원
  // 바꾸는 감독관: 보통 사람 감독관만. 외계인·저승사자·염라·옥스퍼드 교수(가운)·은행가(보스)·로봇·홀로그램은 그대로 둔다
  const TYPES = new Set(['dean', 'prof', 'suneung', 'ta', 'agent', 'cnproctor', 'homeroom', 'teacher', 'judge']);
  // ?carvesoft=1 매끈한 버전: 같은 자리 정점(텍스처 이음매로 갈라진 것 포함)을 하나로 보고 이웃 면 법선을 넓이만큼 평균 → 각진 면 대신 부드러운 면
  const SOFT = QS.get('carvesoft') === '1';
  // ?carveturn=neck|body (12-03 8차): 고개를 돌리면 셔츠 깃·어깨 위까지 머리와 같이 돌던 것(모델의 머리 뼈 영역이 깃 아래까지 들쭉날쭉 내려와 있음).
  //   neck: 셔츠 깃 바로 위(높이 0.93)에서 딱 잘라 머리만 돈다. body: 목에서 자르고, 옆을 볼 땐 고개 대신 몸 전체가 한 덩어리로 돈다.
  const TURN = /^(neck|body)$/.test(QS.get('carveturn') || '') ? QS.get('carveturn') : null, NECK_Y = 0.93;
  function softNormals(g) {
    const p = g.attributes.position.array, ix = g.index.array, n = p.length / 3, id = new Int32Array(n), key = new Map();
    for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] * 2e3) + ',' + Math.round(p[i * 3 + 1] * 2e3) + ',' + Math.round(p[i * 3 + 2] * 2e3); let j = key.get(k); if (j == null) { j = key.size; key.set(k, j); } id[i] = j; }
    const acc = new Float32Array(key.size * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < ix.length; t += 3) { const i0 = ix[t], i1 = ix[t + 1], i2 = ix[t + 2]; a.fromArray(p, i0 * 3); b.fromArray(p, i1 * 3).sub(a); c.fromArray(p, i2 * 3).sub(a); b.cross(c); for (const i of [i0, i1, i2]) { acc[id[i] * 3] += b.x; acc[id[i] * 3 + 1] += b.y; acc[id[i] * 3 + 2] += b.z; } }
    const nm = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.fromArray(acc, id[i] * 3).normalize(); nm[i * 3] = a.x; nm[i * 3 + 1] = a.y; nm[i * 3 + 2] = a.z; }
    g.setAttribute('normal', new THREE.BufferAttribute(nm, 3));
  }
  // 목에서 딱 끊기: 높이 c(앞쪽은 t*z 만큼 더 높게) 평면 위는 머리 뼈, 아래는 몸통 뼈 하나에만 붙인다.
  // 평면에 걸친 삼각형은 평면에서 잘라 위·아래 두 조각으로 나눈다 (자른 자리의 점은 위·아래가 따로 가진다).
  function neckCut(pos, uv, idx, si, sw, iHead, iBody, c, t) {
    const n = pos.length / 3, P = Array.from(pos), U = Array.from(uv), S = Array.from(si), W = Array.from(sw);
    const dom = i => { let bj = -1, bw = -1; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > bw) { bw = sw[i * 4 + k]; bj = si[i * 4 + k]; } return bj; };
    const f = i => P[i * 3 + 1] - (c + t * P[i * 3 + 2]);
    const cls = new Int8Array(n); // 1 머리 쪽, 0 몸통 쪽, -1 손대지 않음(팔·다리)
    for (let i = 0; i < n; i++) { const d = dom(i); cls[i] = d === iHead || d === iBody ? (f(i) >= 0 ? 1 : 0) : -1; }
    const setJ = (i, j) => { S[i * 4] = j; S[i * 4 + 1] = S[i * 4 + 2] = S[i * 4 + 3] = 0; W[i * 4] = 1; W[i * 4 + 1] = W[i * 4 + 2] = W[i * 4 + 3] = 0; };
    for (let i = 0; i < n; i++) if (cls[i] >= 0) setJ(i, cls[i] ? iHead : iBody);
    const cut = new Map(), out = [];
    const mid = (a, b, side) => { const key = (a < b ? a + ',' + b : b + ',' + a) + ':' + side; let m = cut.get(key); if (m != null) return m;
      const fa = f(a), fb = f(b), s = fa / (fa - fb); m = P.length / 3;
      for (let k = 0; k < 3; k++) P.push(P[a * 3 + k] + (P[b * 3 + k] - P[a * 3 + k]) * s);
      for (let k = 0; k < 2; k++) U.push(U[a * 2 + k] + (U[b * 2 + k] - U[a * 2 + k]) * s);
      S.push(side ? iHead : iBody, 0, 0, 0); W.push(1, 0, 0, 0); cut.set(key, m); return m; };
    let split = 0;
    for (let q = 0; q < idx.length; q += 3) {
      const v = [idx[q], idx[q + 1], idx[q + 2]], cs = v.map(i => cls[i]);
      if (cs.includes(-1) || (cs[0] === cs[1] && cs[1] === cs[2])) { out.push(v[0], v[1], v[2]); continue; }
      const lone = cs[0] !== cs[1] && cs[0] !== cs[2] ? 0 : cs[1] !== cs[0] && cs[1] !== cs[2] ? 1 : 2;
      const v0 = v[lone], v1 = v[(lone + 1) % 3], v2 = v[(lone + 2) % 3], s0 = cls[v0], s1 = 1 - s0;
      const a1 = mid(v0, v1, s0), a2 = mid(v0, v2, s0), b1 = mid(v0, v1, s1), b2 = mid(v0, v2, s1);
      out.push(v0, a1, a2, b1, v1, v2, b1, v2, b2); split++;
    }
    return { pos: new Float32Array(P), uv: new Float32Array(U), idx: (P.length / 3 > 65535 ? new Uint32Array(out) : new Uint16Array(out)), si: new Uint16Array(S), sw: new Float32Array(W), split, n: P.length / 3 };
  }
  const b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  function load(name) {
  const D = MODELS[name] = { ok: false, name };
  fetch('assets/carve/' + name + '.json' + V).then(r => r.json()).then(meta => {
    const buf = b64(meta.data), n = meta.n, nj = meta.joints.length; let o = 0; const take = k => { const a = buf.slice(o, o + k); o += k; return a; };
    const q16 = new Int16Array(take(n * 6)), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q16[i] / meta.q;
    const uv = new Float32Array(take(n * 8)), idx = new Uint16Array(take(meta.tris * 6)), si = new Uint16Array(new Uint8Array(take(n * 4))), w8 = new Uint8Array(take(n * 4)), sw = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) sw[i] = w8[i] / 255;
    D.rest = new Float32Array(take(nj * 28));
    let G = { pos, uv, idx, si, sw };
    if (TURN) G = neckCut(pos, uv, idx, si, sw, meta.joints.indexOf('Head'), meta.joints.indexOf('Hips'), NECK_Y, 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(G.pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(G.uv, 2)); g.setIndex(new THREE.BufferAttribute(G.idx, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(G.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(G.sw, 4)); if (SOFT) softNormals(g); else g.computeVertexNormals(); g.computeBoundingBox();
    D.geo = g; D.nj = nj; D.meta = meta; D.J = {}; meta.joints.forEach((nm, i) => { D.J[nm] = i; });
    const t = new THREE.Texture(), img = new Image(); t.flipY = false; // 색 공간은 그대로 (게임은 색 관리를 끄고 그린다: sRGB로 풀면 어둡고 붉게 뜬다) t.anisotropy = 4;
    img.onload = () => { t.image = img; t.needsUpdate = true; D.ok = true; }; img.src = 'assets/carve/' + name + '.jpg' + V; D.tex = t;
  }).catch(e => { D.fail = true; console.warn('proctor-carve', name, e); });
  }
  load('proctor'); if (QS.get('carveagent') !== '0') load('agent');
  // 감독관 종류 → 모델. 요원 모델을 아직 받는 중이면 null(그동안 상자 모델), 못 받았으면 지금 목각 감독관으로
  const modelFor = type => { const A = MODELS.agent; if (type === 'agent' && A && !A.fail) return A.ok ? A : null; return MODELS.proctor.ok ? MODELS.proctor : null; };

  // ---- 재질: 무광 칠한 나무. 게임의 다른 물건처럼 정점을 화면 격자에 맞춘다(PSX) ----
  function material(D, snap) {
    if (D.mat) return D.mat;
    const m = /[?&]raw=1(&|$)/.test(location.search) ? new THREE.MeshStandardMaterial({ map: D.tex, roughness: 0.82, metalness: 0, envMapIntensity: 0.5, flatShading: !SOFT, side: THREE.DoubleSide }) // ?raw=1 생으로: 목각 테스트 페이지와 같은 무광 칠한 나무 재질, 색 덧칠 없음
      : new THREE.MeshLambertMaterial({ map: D.tex, color: 0xf0f0f0, flatShading: !SOFT });
    if (snap) { m.onBeforeCompile = sh => { sh.uniforms.snapRes = { value: snap };
      sh.vertexShader = 'uniform vec2 snapRes;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.xy = floor(gl_Position.xy / gl_Position.w * snapRes + 0.5) / snapRes * gl_Position.w;'); };
      m.customProgramCacheKey = () => 'psx-carve-' + D.name + (SOFT ? '-soft' : ''); }
    return (D.mat = m);
  }
  // ---- 서류판: 나무 판 + 쇠 집게 + 종이. 큰 면 몇 개로만 ----
  function clipboard() {
    const g = new THREE.Group(), L = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.31, 0.012), L(0x9a6a3c)); g.add(board);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.003), L(0xece6d8)); paper.position.set(0, -0.015, -0.0075); g.add(paper);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.02), L(0x8c9098)); clip.position.set(0, 0.14, -0.012); g.add(clip);
    return g;
  }
  // ---- 몸 기준 축으로 마디 돌리기 (걷기 페이지와 같은 함수: x-: 앞으로) ----
  const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }, _p = new THREE.Quaternion(), _r = new THREE.Quaternion(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  function turn(mesh, bone, axis, ang) { if (!bone || !ang) return; _p.identity(); for (let b = bone.parent; b && b !== mesh; b = b.parent) _p.premultiply(b.quaternion); _r.setFromAxisAngle(AX[axis], ang); bone.quaternion.premultiply(_q.copy(_p).invert().multiply(_r).multiply(_p)); }
  function reset(D, B) { const R = D.rest; for (let j = 0; j < D.nj; j++) { const k = j * 7; B[j].quaternion.set(R[k], R[k + 1], R[k + 2], R[k + 3]); B[j].position.set(R[k + 4], R[k + 5], R[k + 6]); } }
  // 걸음 자세 4개 (걷기 테스트 페이지와 같은 값). 서류판을 든 오른팔은 흔들지 않는다
  const STAND = { lt: 0, rt: 0, lk: 0, rk: 0, la: 0, ra: 0, lean: 0 };
  const KEYS = [
    { lt: -0.24, rt: 0.2, lk: 0, rk: 0.1, la: 0.26, ra: -0.26, lean: 0 },
    { lt: 0.03, rt: -0.1, lk: 0, rk: 0.46, la: 0.05, ra: -0.05, lean: 1 },
    { lt: 0.2, rt: -0.24, lk: 0.1, rk: 0, la: -0.26, ra: 0.26, lean: 0 },
    { lt: -0.1, rt: 0.03, lk: 0.46, rk: 0, la: -0.05, ra: 0.05, lean: -1 }];
  const lerpK = (A, Bk, t) => { const o = {}; for (const k of ['lt', 'rt', 'lk', 'rk', 'la', 'ra', 'lean', 'head', 'pitch']) o[k] = (A[k] || 0) + ((Bk[k] || 0) - (A[k] || 0)) * t; return o; };
  function setPose(D, mesh, B, K) {
    const J = D.J; reset(D, B);
    turn(mesh, B[J.LeftUpLeg], 'x', K.lt); turn(mesh, B[J.RightUpLeg], 'x', K.rt); turn(mesh, B[J.LeftLeg], 'x', K.lk); turn(mesh, B[J.RightLeg], 'x', K.rk);
    turn(mesh, B[J.LeftArm], 'x', K.la);
    turn(mesh, B[J.RightArm], 'x', D.clip ? K.ra * 0.6 : K.ra); // 목각 팔은 팔꿈치 없이 한 조각: 서류판을 든 오른팔은 덜 흔든다
    if (K.head) { turn(mesh, B[J.neck], 'y', K.head * 0.4); turn(mesh, B[J.Head], 'y', K.head * 0.6); }
    if (K.pitch) { turn(mesh, B[J.neck], 'x', K.pitch * 0.4); turn(mesh, B[J.Head], 'x', K.pitch * 0.6); } // 고개 들기(-)·숙이기(+): 책상 밑에서 올려다보기, 내 책상 내려다보기
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const FEET = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'];
  function make(D, snap) {
    D.clip = CLIP_ON && D.name === 'proctor'; // 서류판은 지금 감독관만 (요원은 빈손)
    const mesh = new THREE.SkinnedMesh(D.geo, material(D, snap)), B = [], R = D.rest; mesh.frustumCulled = false;
    for (let j = 0; j < D.nj; j++) { const b = new THREE.Bone(), k = j * 7; b.quaternion.set(R[k], R[k + 1], R[k + 2], R[k + 3]); b.position.set(R[k + 4], R[k + 5], R[k + 6]); B.push(b); }
    D.meta.parents.forEach((pj, j) => { if (pj < 0) mesh.add(B[j]); else B[pj].add(B[j]); });
    mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(B));
    const g = new THREE.Group(); g.add(mesh); g.rotation.order = 'YXZ';
    // 크기: 상자 감독관과 같은 키로
    const bb = D.geo.boundingBox, s = H / (bb.max.y - bb.min.y); mesh.scale.setScalar(s); mesh.position.y = -bb.min.y * s;
    // 자세마다 발바닥이 바닥에 닿게 내려앉는 높이
    const lowest = () => { g.updateMatrixWorld(true); let m = 9; for (const nm of FEET) m = Math.min(m, _v.setFromMatrixPosition(B[D.J[nm]].matrixWorld).y); return m; };
    reset(D, B); const y0 = lowest(); D.drop = D.drop || [STAND, ...KEYS].map(K => { setPose(D, mesh, B, K); return y0 - lowest(); });
    setPose(D, mesh, B, KEYS[0]); g.updateMatrixWorld(true);
    const zL = _v.setFromMatrixPosition(B[D.J.LeftFoot].matrixWorld).z, zR = _v.setFromMatrixPosition(B[D.J.RightFoot].matrixWorld).z; D.step = D.step || Math.abs(zL - zR) / 2;
    if (D.clip) { // 서류판: 오른손 주먹에 윗변을 쥐고 다리 옆으로 늘어뜨린다. 손뼈에 붙여 팔이 흔들리는 대로 같이 흔들린다
      reset(D, B); g.updateMatrixWorld(true); const hb = B[D.J.RightHand], hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld), sg = Math.sign(hp.x) || -1;
      const c = clipboard(); c.position.set(hp.x + sg * 0.035, hp.y - 0.115, hp.z + 0.01); c.rotation.set(0, -sg * Math.PI / 2, 0); c.updateMatrix();
      c.matrix.premultiply(hb.matrixWorld.clone().invert()); c.matrix.decompose(c.position, c.quaternion, c.scale); hb.add(c); }
    setPose(D, mesh, B, STAND);
    g.userData = Object.assign(g.userData, { D, mesh, B, k: 0, tk: 0, prev: null, cur: null, dist: 0, last: 0 });
    return g;
  }
  function restore(m) { if (m._carveHid) { for (const o of m._carveHid) o.visible = true; m._carveHid = null; } if (m.carve) m.carve.visible = false; }
  window.PROCTOR_GEN = {
    get carve() { return MODELS.proctor; }, models: MODELS, _make: make, _setPose: setPose, KEYS, STAND,
    // 게임이 감독관마다 매 프레임 부른다. true면 상자 몸은 숨기고 목각 모델을 세운다 (시야 부채꼴은 그대로)
    pose(m, o) {
      const p = o.p;
      const D = TYPES.has(m.type) ? modelFor(m.type) : null;
      if (!D || (o.s && o.s.phase === 'peek') || m.robot || m.omega || m.holo || o.frisk || o.hold || p.seated || p.sit > 0.01 || p.raise) { restore(m); return false; }
      if (!m.carve) { m.carve = make(D, o.snap); o.scene.add(m.carve); }
      const g = m.carve, u = g.userData, shown = m.root.visible;
      if (g.parent !== o.scene) o.scene.add(g);
      if (!m._carveHid) { m._carveHid = []; m.root.traverse(x => { if (x.isMesh && x !== m.cone && x.visible) { let c = false; for (let y = x; y; y = y.parent) if (y === m.cone) c = true; if (!c) { x.visible = false; m._carveHid.push(x); } } }); }
      if (m.props) for (const pp of m.props) pp.visible = false;
      g.visible = shown; if (!shown) return true;
      const dt = Math.min(0.1, Math.max(0, o.now - u.last)); u.last = o.now;
      // 툭툭: 0.28초마다 한 번, 그때의 위치·방향·고개로 자세를 바꾼다. 걷는 중이면 걸음 자세 다음 장, 서 있으면 선 자세
      if (STOP) {
        const mv = p.moving ? 1 : 0, cutT = 1 / STOPFPS, cl = (v, a, b) => Math.max(a, Math.min(b, v));
        if (u.sph == null) { u.sph = 0; u.smv = mv; u.tc = 0; u.cut = null; }
        u.sph += mv * dt / HOLD; u.smv += (mv - u.smv) * Math.min(1, dt * 10); u.tc += dt; // 걸음 자세는 계속 흘러가고, 컷마다 그 순간을 찍는다
        if (!u.cut || u.tc >= cutT) {
          u.tc = u.cut ? u.tc % cutT : 0;
          const hy = cl(m.headYaw || 0, -1.1, 1.1), base = m.yaw || 0;
          const want = TURN === 'body' ? base + hy : p.moving ? base : base + hy * 0.7; // 서 있을 땐 보는 쪽으로 몸이 돌고, 걸을 땐 가는 쪽 (body: 늘 보는 쪽으로 통째로)
          const y0 = u.cut ? u.cut.yaw : want, yaw = y0 + cl(wrap(want - y0), -3.4 * cutT, 3.4 * cutT); // 한 컷에 도는 각도에 한도: 반 바퀴는 몇 컷에 걸쳐
          const head = TURN === 'body' ? 0 : cl(wrap(base + hy - yaw), -0.5, 0.5);
          const i0 = Math.floor(u.sph) % 4, i1 = (i0 + 1) % 4, f = u.sph - Math.floor(u.sph), mvq = u.smv > 0.5 ? 1 : u.smv < 0.08 ? 0 : u.smv;
          const K = lerpK(STAND, lerpK(KEYS[i0], KEYS[i1], f), mvq); K.head = head; K.pitch = cl(m.headPitch || 0, -0.8, 0.6) * 0.8; K.lean = 0;
          const dr = u.D.drop, drop = dr[0] + ((dr[1 + i0] + (dr[1 + i1] - dr[1 + i0]) * f) - dr[0]) * mvq;
          setPose(u.D, u.mesh, u.B, K);
          u.cut = { x: p.x, y: (p.y || 0) + drop, z: p.z, yaw };
        }
        g.position.set(u.cut.x, u.cut.y + 0.004, u.cut.z); g.rotation.set(0, u.cut.yaw, 0); g.scale.setScalar(p.scale || 1);
        return true;
      }
      if (SMOOTH || CRISP) { // 부드럽게: 자리·방향은 매 프레임 따라가고, 걸음 자세 4장 사이를 이어서 돈다. 멈추면 선 자세로 스르르
        // 절도 있게(CRISP): 자리는 매 프레임 따라가되, 자세는 한 장에 멈춰 있다가 짧게(0.1초) 딱 넘어간다. 옆으로 흔들림 없음, 고개·방향 전환은 빠르게 끊어서
        const mv = p.moving ? 1 : 0, k8 = Math.min(1, dt * (CRISP ? 18 : 8));
        if (u.ph == null) { u.ph = 0; u.mv = mv; u.hy = 0; u.hp = 0; u.yaw = m.yaw || 0; }
        u.ph += mv * dt / HOLD; u.mv += (mv - u.mv) * Math.min(1, dt * (CRISP ? 16 : 6));
        u.hy += (Math.max(-1.1, Math.min(1.1, m.headYaw || 0)) - u.hy) * k8; u.hp += (Math.max(-0.8, Math.min(0.6, m.headPitch || 0)) - u.hp) * k8;
        u.yaw += wrap((m.yaw || 0) + (TURN === 'body' ? u.hy : 0) - u.yaw) * Math.min(1, dt * (CRISP ? 22 : 12)); // body: 고개 돌릴 만큼 몸이 통째로
        const i0 = Math.floor(u.ph) % 4, i1 = (i0 + 1) % 4, f = u.ph - Math.floor(u.ph), f2 = CRISP ? Math.max(0, (f - 0.64) / 0.36) : f, e = CRISP ? f2 * f2 * f2 * (f2 * (f2 * 6 - 15) + 10) : f * f * (3 - 2 * f);
        const K = lerpK(STAND, lerpK(KEYS[i0], KEYS[i1], e), u.mv); K.head = TURN === 'body' ? 0 : u.hy; K.pitch = u.hp;
        const dr = u.D.drop, drop = dr[0] + ((dr[1 + i0] + (dr[1 + i1] - dr[1 + i0]) * e) - dr[0]) * u.mv;
        setPose(u.D, u.mesh, u.B, K);
        g.position.set(p.x, (p.y || 0) + drop + 0.004, p.z); g.rotation.set(0, u.yaw, CRISP ? 0 : -LEAN * K.lean); g.scale.setScalar(p.scale || 1);
        return true;
      }
      const snapNow = () => ({ x: p.x, z: p.z, y: p.y || 0, yaw: (m.yaw || 0) + (TURN === 'body' ? Math.max(-1.1, Math.min(1.1, m.headYaw || 0)) : 0), K: Object.assign({}, p.moving ? KEYS[u.k] : STAND, { head: TURN === 'body' ? 0 : Math.max(-1.1, Math.min(1.1, m.headYaw || 0)), pitch: Math.max(-0.8, Math.min(0.6, m.headPitch || 0)) }), di: p.moving ? 1 + u.k : 0 });
      if (!u.cur) { u.cur = u.prev = snapNow(); }
      u.tk += dt;
      while (u.tk >= HOLD) { u.tk -= HOLD; if (p.moving) u.k = (u.k + 1) % 4; u.prev = u.cur; u.cur = snapNow(); }
      const a = u.prev, b = u.cur, s = 1;
      const K = lerpK(a.K, b.K, s), drop = u.D.drop[a.di] + (u.D.drop[b.di] - u.D.drop[a.di]) * s;
      setPose(u.D, u.mesh, u.B, K);
      g.position.set(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s + drop + 0.004, a.z + (b.z - a.z) * s);
      g.rotation.set(0, a.yaw + wrap(b.yaw - a.yaw) * s, -LEAN * K.lean); g.scale.setScalar(p.scale || 1);
      return true;
    },
  };
})();
