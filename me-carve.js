// 시안 ?me3d=carve: 내 몸을 목각 주인공(‘목각 주인공 필기 테스트’ 페이지와 같은 모델)으로.
// FPS 게임의 '팔 모델'처럼 손 + 소매만 화면 아래에서 들어온다. 뼈로 휘지 않는 단단한 나무 조각(오른손: 연필 쥔 손, 왼손: 시계 찬 손).
//  - 손은 모델의 손 조각만 떼어 쓴다(손목 마디 가중치가 손인 삼각형만). 아래팔을 칼로 자른 들쭉날쭉한 면·셔츠 소맷부리 조각은 쓰지 않는다 (12-02 3차: 손목이 깨져 보이던 원인)
//  - 소매는 깎은 기둥으로 새로 만들고, 손의 잘린 끝이 소매 안(흰 셔츠 소맷부리 안)에 들어가게 겹친다. 소매 끝(잘린 면)은 늘 화면 밖
//  - ?carvesoft=1 매끈한 버전: 각진 면 대신 부드러운 면(정점 법선을 이웃 면과 평균), 소매도 둥글게
//  - 답을 고르면 연필 끝을 그 번호 동그라미로 → 톡 → 체크 두 획 → 들기. 움직임은 감독관과 같은 설정(툭툭 / 부드럽게 / 절도)
// 교실형 시험장만 (면접·고시원 화면·허공·보스전은 그대로 상자 손).
(() => {
  'use strict';
  const QS = new URLSearchParams(location.search);
  if (QS.get('me3d') !== 'carve' || typeof THREE === 'undefined' || typeof WORLD === 'undefined') return;
  const STEP = QS.get('carvestep'), SOFT = QS.get('carvesoft') === '1', V = '?v=b1', S = 0.92, SLEEVE = 0.5, OVER = 0.022; // S: 주먹 너비 약 10cm · SLEEVE: 깎아 붙이는 소매 길이(모델 단위) · OVER: 소매가 손 끝을 덮는 길이
  const V3 = THREE.Vector3, Q = THREE.Quaternion, UPW = new V3(0, 1, 0), BASE = new Q().setFromAxisAngle(UPW, Math.PI); // 모델은 +z를 보고 앉아 있다 → 나처럼 -z를 보게
  const D = { ok: false };
  // 매끈한 버전: 같은 자리 정점(텍스처 이음매로 갈라진 것 포함)을 하나로 보고 이웃 면 법선을 넓이만큼 평균
  function softNormals(g) {
    const p = g.attributes.position.array, ix = g.index.array, n = p.length / 3, id = new Int32Array(n), key = new Map();
    for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] * 2e3) + ',' + Math.round(p[i * 3 + 1] * 2e3) + ',' + Math.round(p[i * 3 + 2] * 2e3); let j = key.get(k); if (j == null) { j = key.size; key.set(k, j); } id[i] = j; }
    const acc = new Float32Array(key.size * 3), a = new V3(), b = new V3(), c = new V3();
    for (let t = 0; t < ix.length; t += 3) { const i0 = ix[t], i1 = ix[t + 1], i2 = ix[t + 2]; a.fromArray(p, i0 * 3); b.fromArray(p, i1 * 3).sub(a); c.fromArray(p, i2 * 3).sub(a); b.cross(c); for (const i of [i0, i1, i2]) { acc[id[i] * 3] += b.x; acc[id[i] * 3 + 1] += b.y; acc[id[i] * 3 + 2] += b.z; } }
    const nm = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.fromArray(acc, id[i] * 3).normalize(); nm[i * 3] = a.x; nm[i * 3 + 1] = a.y; nm[i * 3 + 2] = a.z; }
    g.setAttribute('normal', new THREE.BufferAttribute(nm, 3));
  }
  const b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  fetch('assets/carve/boy.json' + V).then(r => r.json()).then(meta => {
    const buf = b64(meta.data), n = meta.n, nj = meta.joints.length; let o = 0; const take = k => { const a = buf.slice(o, o + k); o += k; return a; };
    const q16 = new Int16Array(take(n * 6)), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q16[i] / meta.q;
    const uv = new Float32Array(take(n * 8)), idx = new Uint16Array(take(meta.tris * 6)), si = new Uint16Array(new Uint8Array(take(n * 4))), w8 = new Uint8Array(take(n * 4));
    const rest = new Float32Array(take(nj * 28));
    // 뼈의 처음 자리(모델 좌표)
    const B = []; for (let j = 0; j < nj; j++) { const b = new THREE.Object3D(), k = j * 7; b.quaternion.set(rest[k], rest[k + 1], rest[k + 2], rest[k + 3]); b.position.set(rest[k + 4], rest[k + 5], rest[k + 6]); B.push(b); }
    const root = new THREE.Object3D(); meta.parents.forEach((pj, j) => { if (pj < 0) root.add(B[j]); else B[pj].add(B[j]); }); root.updateMatrixWorld(true);
    const jp = nm => new V3().setFromMatrixPosition(B[meta.joints.indexOf(nm)].matrixWorld);
    const dom = v => { let b = 0; for (let k = 1; k < 4; k++) if (w8[v * 4 + k] > w8[v * 4 + b]) b = k; return meta.joints[si[v * 4 + b]]; };
    // 손 조각 하나: 손목 마디 가중치가 가장 큰 마디가 '손'인 삼각형만, 손목을 원점으로. 소매 자리(손의 잘린 끝 둘레)도 잰다
    function piece(side) {
      const elbow = jp(side + 'ForeArm'), wrist = jp(side + 'Hand'), ax = wrist.clone().sub(elbow).normalize(), P = new Float32Array(n * 3), keep = [], T = new Float32Array(n);
      for (let v = 0; v < n; v++) { const x = pos[v * 3] - wrist.x, y = pos[v * 3 + 1] - wrist.y, z = pos[v * 3 + 2] - wrist.z; T[v] = x * ax.x + y * ax.y + z * ax.z; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; }
      const H = side + 'Hand', used = new Set();
      for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (dom(a) === H && dom(b) === H && dom(c) === H) { keep.push(a, b, c); used.add(a); used.add(b); used.add(c); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(keep), 1));
      if (SOFT) softNormals(g); else g.computeVertexNormals();
      // 손의 잘린 끝: 손 정점 중 팔꿈치 쪽 끝(아래 3%)에서 2.5cm 안쪽까지의 둘레 → 가운데 c, 반지름 r
      const ts = [...used].map(v => T[v]).sort((x, y) => x - y), tmin = ts[Math.floor(ts.length * 0.03)] || 0;
      const ring = [...used].filter(v => T[v] < tmin + 0.025), c = new V3(); for (const v of ring) c.add(new V3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]).addScaledVector(ax, -T[v])); c.multiplyScalar(1 / Math.max(1, ring.length));
      const ds = ring.map(v => new V3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]).addScaledVector(ax, -T[v]).sub(c).length()).sort((x, y) => x - y), r = ds.length ? ds[Math.floor(ds.length * 0.95)] : 0.045;
      // 소매 색: 손목 뒤 아래팔(옷) 자리의 텍스처 색
      const uvs = []; for (let v = 0; v < n; v++) if (dom(v) === side + 'ForeArm' && T[v] < -0.05 && T[v] > -0.12) uvs.push(uv[v * 2], uv[v * 2 + 1]);
      const flexAx = new V3().crossVectors(ax, new V3(0, 1, 0)).normalize();
      return { geoH: g, flexAx, wrist, axis: ax, c, r, tf: tmin + OVER, uvs };
    }
    D.R = piece('Right'); D.L = piece('Left');
    D.R.tip = new V3(...meta.feat.penTip).sub(D.R.wrist);          // 연필 끝 (손목 기준)
    D.L.tip = new V3(0.12, 0.397, 0.06).sub(D.L.wrist);              // 왼 주먹이 책상에 닿는 자리
    const t = new THREE.Texture(), img = new Image(); t.flipY = false; t.anisotropy = 4; // 색 공간은 그대로 (게임은 색 관리를 끄고 그린다)
    img.onload = () => { t.image = img; t.needsUpdate = true; D.sleeveCol = sample(img, D.R.uvs.concat(D.L.uvs)); D.ok = true; }; img.src = 'assets/carve/boy.jpg' + V; D.tex = t;
  }).catch(e => { D.fail = true; console.warn('me-carve', e); });

  function sample(img, uvs) { // 소매 색: 텍스처에서 그 자리 색을 평균
    try { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let r = 0, gg = 0, b = 0, k = 0;
      for (let i = 0; i < uvs.length; i += 2) { const x = Math.min(c.width - 1, Math.max(0, Math.round(uvs[i] * c.width))), y = Math.min(c.height - 1, Math.max(0, Math.round(uvs[i + 1] * c.height))), j = (y * c.width + x) * 4; r += d[j]; gg += d[j + 1]; b += d[j + 2]; k++; }
      return k ? [r / k / 255, gg / k / 255, b / k / 255] : [0.25, 0.25, 0.28]; } catch (_) { return [0.25, 0.25, 0.28]; }
  }
  function sleeve(P) { // 손 끝을 덮는 깎은 소매(7각 기둥, 팔꿈치 쪽이 조금 굵다) + 소매 안에서 살짝 나온 흰 셔츠 소맷부리. 잘린 끝은 늘 화면 밖
    const k = WORLD.RAW ? 1 : WORLD.REAL ? 0xa8 / 255 : 0xf0 / 255, [r, g, b] = D.sleeveCol || [0.25, 0.25, 0.28], seg = SOFT ? 16 : 7, grp = new THREE.Group();
    const mat = c => WORLD.RAW ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, envMapIntensity: 0.5, flatShading: !SOFT, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ color: c, flatShading: !SOFT, side: THREE.DoubleSide });
    const rf = P.r * 1.0, sl = new THREE.Mesh(new THREE.CylinderGeometry(rf, rf * 1.08, SLEEVE, seg, 1, true), mat(new THREE.Color(r * k, g * k, b * k)));
    sl.position.y = -SLEEVE / 2; grp.add(sl);
    const cf = new THREE.Mesh(new THREE.CylinderGeometry(rf * 0.94, rf * 0.94, 0.034, seg, 1, true), mat(new THREE.Color(0.9 * k, 0.88 * k, 0.84 * k))); cf.position.y = -0.008; grp.add(cf); // 셔츠 소맷부리: 소매 끝에서 0.9cm 나옴
    grp.quaternion.setFromUnitVectors(new V3(0, 1, 0), P.axis); grp.position.copy(P.c).addScaledVector(P.axis, P.tf); return grp;
  }
  function material() {
    if (D.mat) return D.mat;
    const m = WORLD.RAW ? new THREE.MeshStandardMaterial({ map: D.tex, roughness: 0.82, metalness: 0, envMapIntensity: 0.5, flatShading: !SOFT, side: THREE.DoubleSide }) /* ?raw=1 생으로: 테스트 페이지 재질 */
      : new THREE.MeshLambertMaterial({ map: D.tex, color: WORLD.REAL ? 0xa8a8a8 : 0xf0f0f0, flatShading: !SOFT, side: THREE.DoubleSide }); // 리얼: 위에서 내리비추는 빛에 손등이 하얗게 날아가지 않게 · 잘린 면 안쪽이 비어 보이지 않게 양면
    if (!WORLD.REAL) { const snap = new THREE.Vector2(WORLD.DW / 2, WORLD.DH / 2); // 다른 물건처럼 정점을 화면 격자에 (PSX)
      m.onBeforeCompile = sh => { sh.uniforms.snapRes = { value: snap }; sh.vertexShader = 'uniform vec2 snapRes;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.xy = floor(gl_Position.xy / gl_Position.w * snapRes + 0.5) / snapRes * gl_Position.w;'); };
      m.customProgramCacheKey = () => 'psx-boy'; }
    return (D.mat = m);
  }
  // ---- 놓기: 끝점(연필 끝·주먹 바닥)을 목표에. 아래팔은 늘 같은 방향(손목에서 몸 쪽 옆으로)이라 쓸 때 팔이 통째로 미끄러진다. 손등은 되도록 위로 ----
  const _a = new Q(), _t = new Q(), _v = new V3(), _w = new V3(), _u = new V3();
  function place(arm, target, back) {
    const P = arm.P, f0 = P.axis.clone().applyQuaternion(BASE), tipW = P.tip.clone().applyQuaternion(arm.h.quaternion).add(arm.h.position).multiplyScalar(S); // 끝점은 꺾은 손 기준
    let W = target.clone().sub(tipW.clone().applyQuaternion(BASE)), q = BASE.clone();
    for (let it = 0; it < 4; it++) {
      const d = _v.copy(back).negate();
      _a.setFromUnitVectors(f0, d);
      const up = _u.copy(UPW).applyQuaternion(_a), upP = up.addScaledVector(d, -up.dot(d)).normalize(), wP = _w.copy(UPW).addScaledVector(d, -UPW.dot(d)).normalize(); // 팔 축을 중심으로 돌려 처음 자세의 '위'가 세상의 위에 가깝게
      const th = Math.atan2(new V3().crossVectors(upP, wP).dot(d), upP.dot(wP));
      _t.setFromAxisAngle(d, th * 0.85 + arm.roll); q = _t.clone().multiply(_a).multiply(BASE);
      W = target.clone().sub(tipW.clone().applyQuaternion(q));
    }
    arm.g.position.copy(W); arm.g.quaternion.copy(q);
  }
  function make(sc, EX) {
    const mk = (P, roll, flex) => { // 손은 소매 안쪽 한 점(손 끝 둘레 가운데)을 중심으로 꺾는다 → 꺾어도 손 끝이 소맷부리 밖으로 비어져 나오지 않는다
      const g = new THREE.Group(), m = new THREE.Group(), h = new THREE.Mesh(P.geoH, material()); m.scale.setScalar(S); m.add(sleeve(P)); m.add(h);
      const piv = P.c.clone().addScaledVector(P.axis, P.tf - OVER * 0.5); h.quaternion.setFromAxisAngle(P.flexAx, flex); h.position.copy(piv).sub(piv.clone().applyQuaternion(h.quaternion));
      g.add(m); sc.add(g); return { g, m, h, P, roll }; };
    const FX = QS.get('meflex') != null ? +QS.get('meflex') : 0.5, RL = QS.get('meroll') != null ? +QS.get('meroll') : 0.1;
    const R = mk(D.R, RL, FX), L = mk(D.L, -0.15, 0), eye = EX.eye.clone();
    const u = { R, L, sc, eye, queue: [], prev: null, cur: null, t: 0, fb: false };
    const P = EX.paper.position, pg = EX.paper.geometry.parameters;
    u.backR = new V3(0.5, -0.03, 0.86).normalize(); u.backL = new V3(-0.55, -0.03, 0.83).normalize(); // 손목에서 팔꿈치 쪽: 몸 쪽 + 바깥 옆, 책상과 거의 나란히
    u.paper = { x: P.x, y: P.y, z: P.z }; u.pw = pg.width; u.ph = pg.height;
    u.REST = { tip: new V3(P.x + 0.185, P.y + 0.012, P.z + 0.1), hold: 1.2 }; // 쉴 때: 연필 끝은 시험지 오른쪽 옆 (답을 가리지 않게)
    u.LEFT = new V3(P.x - 0.21, P.y + 0.004, P.z + 0.19);                     // 왼 주먹은 시험지 왼쪽 아래 모서리 옆
    u.cur = u.prev = u.REST;
    if (EX.watch) { // 스마트워치: 왼 손목 위(손등 쪽)에 화면이 위로. 원래 상자 손 시계보다 조금 작게
      u.watchHome = { parent: EX.watch.parent, p: EX.watch.position.clone(), r: EX.watch.rotation.clone(), s: EX.watch.scale.clone() };
      const P = D.L, up = new V3(0, 1, 0).addScaledVector(P.axis, -P.axis.y).normalize(), spot = P.c.clone().addScaledVector(P.axis, P.tf + 0.016).addScaledVector(up, P.r * 0.92); // 손목: 소맷부리 바로 앞
      L.m.add(EX.watch); EX.watch.position.copy(spot); EX.watch.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(P.axis.x, 0, P.axis.z).normalize()); EX.watch.scale.setScalar(0.8 / S); }
    return u;
  }
  // ---- 체크: 연필을 들어 고른 자리로 → 톡 → 두 획 → 들기 ----
  function planCheck(u, pick) { // 고른 번호의 동그라미 자리 (시험지 그림 720x1000 위 x=92, y=줄-18)
    const P = u.paper, row = typeof PAPER_ROW === 'function' ? PAPER_ROW(pick || 0) - 18 : 500, x = P.x - u.pw / 2 + 92 / 720 * u.pw, z = P.z - u.ph / 2 + row / 1000 * u.ph, y = P.y + 0.003;
    const k = (dx, dz, lift, hold) => ({ tip: new V3(x + dx, y + lift, z + dz), hold });
    return [k(0.004, 0.006, 0.03, 0.16), k(-0.012, -0.002, 0, 0.1), k(-0.004, 0.012, 0, 0.08), k(0.016, -0.018, 0, 0.1), k(0.016, -0.018, 0.03, 0.22)];
  }
  const ease = STEP === 'smooth' ? 0.14 : STEP === 'crisp' ? 0.07 : 0; // 한 자리에서 다음 자리로 옮겨 가는 시간 (툭툭은 바로)
  let U = null, last = 0;
  (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E, now, EX, cam) => {
    const want = D.ok && EX.layout === 'room' && !EX.home && !E.boss && EX.paper && EX.views && EX.views.front && EX.eye; // 교실형만
    if (U && U.sc !== EX.scene) U = null; // 다른 시험장으로 바뀌면 새로 앉힌다
    if (!want) { if (U) { U.R.g.visible = U.L.g.visible = false; } return; }
    if (!U) { U = make(EX.scene, EX); last = now; window.__ME = U; } // __ME: 점검용
    U.R.g.visible = U.L.g.visible = true;
    const hands = EX.watch && U.watchHome ? U.watchHome.parent.parent : null; if (hands) hands.visible = false; // 상자 손은 숨긴다
    if (EX.pen) EX.pen.visible = false;
    const dt = Math.min(0.1, Math.max(0, now - last)); last = now;
    if (E.fb && !U.fb) { U.queue.length = 0; U.queue.push(...planCheck(U, E.fb.pick)); U.prev = U.cur; U.cur = U.queue.shift(); U.t = 0; } // 답을 고르면 바로 연필을 든다
    U.fb = !!E.fb;
    U.t += dt;
    while (U.t >= U.cur.hold) { U.t -= U.cur.hold; U.prev = U.cur; U.cur = U.queue.length ? U.queue.shift() : U.REST; if (U.cur === U.REST && U.prev === U.REST) { U.t = 0; break; } }
    const s = ease ? (x => x * x * (3 - 2 * x))(Math.min(1, U.t / Math.min(U.cur.hold, ease))) : 1;
    { const fh = window.flickHand && window.flickHand(U); place(U.R, fh ? fh.t : s >= 1 ? U.cur.tip : U.prev.tip.clone().lerp(U.cur.tip, s), fh ? fh.b : U.backR); } // [t111 시안 ?flick=aim] 지우개를 튕기는 동안 오른손 (flick-aim.js)
    { const gl = window.gmkLeft && window.gmkLeft(U); place(U.L, gl ? gl.t : U.LEFT, gl ? gl.b : U.backL); } // [5단계 ①] 스티커를 들추는 동안 왼손이 가슴 쪽으로 (exam-gimmick.js)
  });
})();
