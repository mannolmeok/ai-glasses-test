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
  const TYPES = new Set(['dean', 'prof', 'suneung', 'ta', 'agent', 'cnproctor', 'homeroom', 'teacher', 'judge', 'alien', 'banker', 'don', 'don2', 'reaper', 'yeomra', 'ghost', 'police', 'medusa']);
  const OWN = new Set(['alien', 'banker', 'don', 'don2', 'reaper', 'yeomra', 'ghost', 'police', 'medusa']); // 자기 모델이 있어야만 바꾸는 종류 (없으면 상자 그대로)
  // 12-06 새로 깎은 다섯 (테스트판 t94): 감독관 종류 → 모델. 옥스퍼드 남교수 don1 (용궁·신들의 수능 'don' 도), 수능 감독관 suneung4 (수능·LEET·도쿄대·화성), 조교 ta2 (편입·바칼로레아)
  //   월가 면접관은 이름으로: 전무 = banker 그대로, 상무 = sangmu1, 인사 담당 = hr3 (world3d 가 m.role 에 이름을 적어 둔다). 새 모델을 못 받으면 원래 모델로
  const ALIAS = { don: 'don1', suneung: 'suneung4', ta: 'ta2', medusa: 'medusa1' }, ROLE = { banker: { '상무': 'sangmu1', '인사 담당': 'hr3' }, don: { '아테네': 'athene1' } };
  // 12-08 신들의 수능: 총감독 아테네 athene1 (투구 장식만큼 키를 키운다) · 돌아다니는 메두사 medusa1 (exam-venue.js). 모델 키(투구·뱀 머리 포함)를 감독관 기본 1.74 대신
  const HT = { athene1: 1.98, medusa1: 1.8 };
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
    const hem = hemMorph(D, G, g.boundingBox); if (hem) { g.morphAttributes.position = [new THREE.BufferAttribute(hem, 3)]; g.morphTargetsRelative = true; } // 앉을 때 섞는 모양 (옷자락 굽힘)
    const t = new THREE.Texture(), img = new Image(); t.flipY = false; // 색 공간은 그대로 (게임은 색 관리를 끄고 그린다: sRGB로 풀면 어둡고 붉게 뜬다) t.anisotropy = 4;
    img.onload = () => { t.image = img; t.needsUpdate = true; D.ok = true; }; img.src = 'assets/carve/' + name + '.jpg' + V; D.tex = t;
  }).catch(e => { D.fail = true; console.warn('proctor-carve', name, e); });
  }
  load('proctor'); if (QS.get('carveagent') !== '0') load('agent');
  // ?carvecast=0 이면 끔: 12-04 새로 깎은 사람들 (외계인·월가 면접관·중국 감독관·옥스퍼드 교수(여)·망자·경찰·저승사자·염라대왕). 감독관 종류 이름 = 모델 이름
  const CAST = QS.get('carvecast') === '0' ? [] : ['alien', 'banker', 'cnproctor', 'don2', 'ghost', 'police', 'reaper', 'yeomra', 'don1', 'sangmu1', 'hr3', 'suneung4', 'ta2', 'athene1', 'medusa1']; CAST.forEach(load);
  // 감독관 종류 → 모델. 요원 모델을 아직 받는 중이면 null(그동안 상자 모델), 못 받았으면 지금 목각 감독관으로
  const modelFor = (type, role) => { const A = MODELS.agent; if (type === 'agent' && A && !A.fail) return A.ok ? A : null;
    const nm = (ROLE[type] && ROLE[type][role]) || ALIAS[type], N = nm && MODELS[nm]; if (N && !N.fail) return N.ok ? N : null; // 새 모델 (받는 중이면 상자 모델로 잠깐)
    const O = MODELS[type]; if (O && type !== 'proctor' && !O.fail) return O.ok ? O : null; if (OWN.has(type)) return null; return MODELS.proctor.ok ? MODELS.proctor : null; };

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
  // 앉은 자세 (12-05 다시): 목각 다리 조각은 서 있을 때 곧게 서 있다(뼈 마디 자리와는 달리). 넓적다리를 수평보다 조금 아래(SIT_TH)까지 앞으로, 정강이는 다시 세워 조금 앞으로.
  //   팔은 앞으로 조금, 아래팔은 책상·무릎 위로. 의자를 뚫던 것 두 가지도 같이 고친다: 무릎 축(kneeFix)·옷자락 굽힘(hemMorph)
  const SEAT = 0.55; // 게임에서 앉은 엉덩이 높이 (상자 감독관은 0.44지만 목각은 몸이 짧아 높게. 다리는 탁자·책상에 가려짐)
  const SIT_TH = Math.PI / 2 - 0.06, SIT = { lt: -SIT_TH, rt: -SIT_TH, lk: SIT_TH - 0.08, rk: SIT_TH - 0.08, la: -0.4, ra: -0.4, lfa: -0.8, rfa: -0.8, lean: 0 };
  // 몸째 기울이기(12-05): 머리카락이 긴 망자는 목·허리를 꺾으면 목에서 자른 머리카락이 벌어진다 → 고개 숙임·허리 숙임을 목을 축으로 몸 전체를 기울이는 것으로 바꾼다
  const RIGID = new Set(['ghost']);
  const lerpK = (A, Bk, t) => { const o = {}; for (const k of ['lt', 'rt', 'lk', 'rk', 'la', 'ra', 'lfa', 'rfa', 'bend', 'lean', 'head', 'pitch']) o[k] = (A[k] || 0) + ((Bk[k] || 0) - (A[k] || 0)) * t; return o; };
  function setPose(D, mesh, B, K) {
    const J = D.J; reset(D, B);
    turn(mesh, B[J.LeftUpLeg], 'x', K.lt); turn(mesh, B[J.RightUpLeg], 'x', K.rt); turn(mesh, B[J.LeftLeg], 'x', K.lk); turn(mesh, B[J.RightLeg], 'x', K.rk);
    turn(mesh, B[J.LeftArm], 'x', K.la);
    turn(mesh, B[J.RightArm], 'x', D.clip ? K.ra * 0.6 : K.ra); // 목각 팔은 팔꿈치 없이 한 조각: 서류판을 든 오른팔은 덜 흔든다
    if (K.lfa) turn(mesh, B[J.LeftForeArm], 'x', K.lfa); if (K.rfa) turn(mesh, B[J.RightForeArm], 'x', K.rfa); // 아래팔 (앉아서 책상에 손 올리기)
    if (K.bend) { turn(mesh, B[J.Spine], 'x', K.bend * 0.5); turn(mesh, B[J.Spine01], 'x', K.bend * 0.5); } // 허리 숙이기(+)
    if (K.head) { turn(mesh, B[J.neck], 'y', K.head * 0.4); turn(mesh, B[J.Head], 'y', K.head * 0.6); }
    if (K.pitch) { turn(mesh, B[J.neck], 'x', K.pitch * 0.4); turn(mesh, B[J.Head], 'x', K.pitch * 0.6); } // 고개 들기(-)·숙이기(+): 책상 밑에서 올려다보기, 내 책상 내려다보기
    if (K.tilt) { const hb = B[J.Hips], c = D.neckRest || (D.neckRest = restJoints(D)[J.neck]); turn(mesh, hb, 'x', K.tilt); _v.copy(hb.position).sub(c).applyAxisAngle(AX.x, K.tilt); hb.position.copy(c).add(_v); } // 몸째 기울이기(+ 앞으로): 목을 축으로 뼈대 전체를 돌린다
  }
  // ---- 앉기 손질 (12-05) ----
  function restJoints(D) { // 모델 단위 휴지(=묶은) 자세의 뼈 위치
    const R = D.rest, par = D.meta.parents, W = [], out = [];
    for (let j = 0; j < D.nj; j++) { const k = j * 7, m = new THREE.Matrix4().compose(new THREE.Vector3(R[k + 4], R[k + 5], R[k + 6]), new THREE.Quaternion(R[k], R[k + 1], R[k + 2], R[k + 3]), new THREE.Vector3(1, 1, 1)); W.push(par[j] < 0 ? m : W[par[j]].clone().multiply(m)); out.push(new THREE.Vector3().setFromMatrixPosition(W[j])); }
    return out;
  }
  const domOf = (si, sw, i) => { let bj = -1, bw = -1; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > bw) { bw = sw[i * 4 + k]; bj = si[i * 4 + k]; } return bj; };
  // 옷자락 굽힘: 몸통(엉덩이 뼈)에 붙은 재킷 밑단·도포 자락 중 고관절보다 아래는, 앉을 때 넓적다리와 같이 앞으로 굽어야 의자 판을 뚫지 않고 엉덩이 밑이 판에 닿는다.
  //   고관절 높이에서 6cm 내려가며 서서히 SIT_TH 까지 돈 모양을 모프로 넣어 두고, 앉은 만큼 섞는다
  function hemMorph(D, G, bb) {
    const J = D.J = D.J || {}; D.meta.joints.forEach((nm, i) => { J[nm] = i; }); const P = restJoints(D), iH = J.Hips, n = G.pos.length / 3, out = new Float32Array(n * 3);
    const s = H / (bb.max.y - bb.min.y), yJ = (P[J.LeftUpLeg].y + P[J.RightUpLeg].y) / 2, zJ = (P[J.LeftUpLeg].z + P[J.RightUpLeg].z) / 2, band = 0.06 / s;
    let moved = 0;
    for (let i = 0; i < n; i++) {
      if (domOf(G.si, G.sw, i) !== iH) continue;
      const y = G.pos[i * 3 + 1], d = yJ - y; if (d <= 0) continue;
      const t = Math.min(1, d / band), a = SIT_TH * t * t * (3 - 2 * t), c = Math.cos(a), sn = Math.sin(a), ry = y - yJ, rz = G.pos[i * 3 + 2] - zJ;
      out[i * 3 + 1] = c * ry + sn * rz - ry; out[i * 3 + 2] = -sn * ry + c * rz - rz; moved++;
    }
    return moved ? out : null;
  }
  // 무릎 축: 뼈대의 무릎 마디는 다리 조각보다 앞에 있어, 넓적다리를 눕히고 정강이를 세우면 정강이가 넓적다리 위로 들린다.
  //   휴지 자세에서 넓적다리 조각 아래끝과 정강이 조각 위끝이 만나는 곳을 축으로 삼아, 다 앉았을 때 그 점이 두 조각에서 같은 자리에 오도록 정강이 뼈를 옮긴다 (넓적다리 뼈 기준 값)
  function kneeFix(D, mesh, B) {
    const g = D.geo, pa = g.attributes.position, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, n = pa.count, J = D.J, out = {};
    setPose(D, mesh, B, SIT); mesh.parent.updateMatrixWorld(true);
    for (const [u, l] of [['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg']]) {
      const iu = J[u], il = J[l], TU = [], TL = []; let ty0 = 9, ty1 = -9, ly0 = 9, ly1 = -9;
      for (let i = 0; i < n; i++) { const d = domOf(si, sw, i), y = pa.getY(i); if (d === iu) { TU.push(i); ty0 = Math.min(ty0, y); ty1 = Math.max(ty1, y); } else if (d === il) { TL.push(i); ly0 = Math.min(ly0, y); ly1 = Math.max(ly1, y); } }
      if (!TU.length || !TL.length) continue;
      const cen = (L, lo, hi) => { const c = new THREE.Vector3(); let k = 0; for (const i of L) { const y = pa.getY(i); if (y >= lo && y <= hi) { c.x += pa.getX(i); c.y += y; c.z += pa.getZ(i); k++; } } return c.multiplyScalar(1 / Math.max(1, k)); };
      const c0 = cen(TU, ty0, ty0 + (ty1 - ty0) * 0.25).add(cen(TL, ly1 - (ly1 - ly0) * 0.15, ly1)).multiplyScalar(0.5), sk = mesh.skeleton;
      const Tu = new THREE.Matrix4().multiplyMatrices(B[iu].matrixWorld, sk.boneInverses[iu]), Tl = new THREE.Matrix4().multiplyMatrices(B[il].matrixWorld, sk.boneInverses[il]);
      const w = new THREE.Vector3().setFromMatrixPosition(B[il].matrixWorld).add(c0.clone().applyMatrix4(Tu).sub(c0.clone().applyMatrix4(Tl)));
      out[l] = B[iu].worldToLocal(w).sub(B[il].position);
    }
    return out;
  }
  // ---- 탁자 밑으로 손 내리기 (12-07 승민: '면접관들 손이 책상에 파묻혀 있다' → t104 탁자 위로 올렸더니 '어색, 탁자 밑으로 가려지게 내려') ----
  //  목각 팔은 어깨부터 주먹까지 한 조각이라 아래팔만 굽힐 수 없다. 앉은 자세에서 팔 조각째 아래로 내려, 주먹 윗면이 탁자 판 아랫면(p.tableY − 판 두께)보다 낮게 한다
  //  (주먹이 이미 그보다 낮으면 그대로). 면접처럼 탁자 앞에 앉은 면접관만 (world3d.js 가 p.tableY 를 넘긴다). 내 눈높이에서 보면 탁자 판에 가린다
  const _fa = new THREE.Vector3(), _fs = new THREE.Vector3(), _fx = new THREE.Vector3(), _fr = new THREE.Vector3(), _fp = new THREE.Vector3(), _fw = new THREE.Vector3(), _fT = new THREE.Matrix4();
  function fistOf(D, side) { // 묶은 자세(모델 좌표)에서 팔 조각 주먹 가운데: 어깨에서 가장 먼 점에서 팔 축을 따라 주먹 반지름만큼 안쪽
    const k = 'fist' + side; if (D[k] !== undefined) return D[k];
    const j = D.J[side + 'Arm'], G = D.geo, P = G.attributes.position, si = G.attributes.skinIndex.array, sw = G.attributes.skinWeight.array; if (j == null) return (D[k] = null);
    const sh = restJoints(D)[j], v = new THREE.Vector3(); let far = null, fd = 0;
    for (let i = 0; i < P.count; i++) if (domOf(si, sw, i) === j) { v.fromBufferAttribute(P, i); const d = v.distanceTo(sh); if (d > fd) { fd = d; far = v.clone(); } }
    if (!far) return (D[k] = null);
    const r = 0.045; return (D[k] = { c: far.clone().addScaledVector(far.clone().sub(sh).normalize(), -r), r }); // r: 주먹 반지름 (모델 단위, 대략 4.5cm)
  }
  const TABLE_UNDER = 0.06 + 0.025; // 탁자 판 두께 + 틈 (주먹 윗면이 판 아랫면보다 이만큼 아래)
  function armsUnderTable(u, g, tableY) {
    const D = u.D, sk = u.mesh.skeleton; g.updateMatrixWorld(true);
    _fx.set(1, 0, 0).applyQuaternion(g.quaternion); // 몸의 옆 축 (turn 의 'x' · 앞으로 = −, 아래·뒤로 = +)
    for (const side of ['Left', 'Right']) {
      const F = fistOf(D, side), j = D.J[side + 'Arm']; if (!F) continue;
      const bone = u.B[j]; _fT.multiplyMatrices(bone.matrixWorld, sk.boneInverses[j]);
      _fa.copy(F.c).applyMatrix4(_fT); _fs.setFromMatrixPosition(bone.matrixWorld); // 주먹 가운데 · 어깨 (월드)
      const want = tableY - TABLE_UNDER - F.r * u.mesh.scale.x * g.scale.x; if (_fa.y <= want) continue; // 주먹 가운데가 와야 할 높이
      _fr.copy(_fa).sub(_fs); const par = _fx.dot(_fr); _fp.copy(_fr).addScaledVector(_fx, -par); _fw.crossVectors(_fx, _fp); // 어깨를 축으로 돌 때 주먹 높이 = 어깨 + p.y·cos φ + w.y·sin φ
      const A = _fp.y, Bc = _fw.y, C = want - _fs.y, R = Math.hypot(A, Bc); if (R < 1e-6) continue;
      const ph0 = Math.atan2(Bc, A); let best = null;
      if (Math.abs(C) <= R) { const dd = Math.acos(C / R); for (const ph of [ph0 + dd, ph0 - dd]) for (const q of [-2 * Math.PI, 0, 2 * Math.PI]) { const a = ph + q; if (a > 0 && a < Math.PI && (best == null || a < best)) best = a; } } // 아래로 가장 조금 내려서 닿는 각
      else { for (const q of [-2 * Math.PI, 0, 2 * Math.PI]) { const a = ph0 + Math.PI + q; if (a > 0 && a < Math.PI) best = a; } } // 그만큼 못 내려가면 가장 낮은 자리까지
      if (best != null) turn(u.mesh, bone, 'x', best);
    }
  }
  // ---- [t112] 탐지봉 쥐기: 목각 팔은 주먹까지 한 조각 → 어깨→주먹 방향으로 봉을 잇고, 넓적한 판이 나(눈)를 향하게 돌린다. 봉은 장면에 두고 매 프레임 주먹 자리로 옮긴다 ----
  const FRISK_RA = -1.25, WAND_SC = 1.25, _wz = new THREE.Vector3(), _wy = new THREE.Vector3(), _wx = new THREE.Vector3(), _wm = new THREE.Matrix4();
  const _aq = new THREE.Quaternion(), _ap = new THREE.Quaternion(), _a1 = new THREE.Quaternion();
  function aimArm(u, g, T, w) { // 오른팔(한 조각)을 어깨에서 돌려 주먹이 T 쪽을 가리키게 (w: 0 내린 팔 ~ 1 다 가리킴)
    const D = u.D, F = fistOf(D, 'Right'), j = D.J.RightArm; if (!F || j == null || w <= 0) return;
    g.updateMatrixWorld(true); const bone = u.B[j], sk = u.mesh.skeleton;
    _fT.multiplyMatrices(bone.matrixWorld, sk.boneInverses[j]); _fa.copy(F.c).applyMatrix4(_fT); _fs.setFromMatrixPosition(bone.matrixWorld);
    _wz.copy(_fa).sub(_fs).normalize(); _wy.copy(T).sub(_fs).normalize();
    _aq.setFromUnitVectors(_wz, _wy); if (w < 1) _aq.copy(_a1.identity().slerp(_aq, w)); // 월드에서 돌릴 만큼
    bone.parent.getWorldQuaternion(_ap); _a1.copy(_ap).invert().multiply(_aq).multiply(_ap); bone.quaternion.premultiply(_a1); // 부모 기준으로 옮겨 뼈에
  }
  function holdWand(u, g, W, eye) { // 탐지봉: 손잡이는 주먹 속, 봉은 내(눈) 앞을 가로질러 오른쪽으로(옆에서 보이게, 살짝 아래로), 넓적한 판은 나를 향한다
    const D = u.D, F = fistOf(D, 'Right'), j = D.J.RightArm; if (!F || j == null || !g.parent) { W.visible = false; return; }
    g.updateMatrixWorld(true); const bone = u.B[j], sk = u.mesh.skeleton;
    _fT.multiplyMatrices(bone.matrixWorld, sk.boneInverses[j]); _fa.copy(F.c).applyMatrix4(_fT); // 주먹 가운데 (월드)
    if (eye) _wy.copy(eye).sub(_fa).normalize(); else _wy.set(0, 0, 1); // 주먹 → 나
    _wz.set(_wy.z, 0, -_wy.x); if (_wz.lengthSq() < 1e-8) _wz.set(1, 0, 0); _wz.normalize(); _wz.y -= 0.3; _wz.normalize(); // 위 × (주먹→나) = 내가 볼 때 오른쪽, 조금 아래로
    _wy.addScaledVector(_wz, -_wy.dot(_wz)).normalize(); _wx.crossVectors(_wy, _wz); _wm.makeBasis(_wx, _wy, _wz);
    if (W.parent !== g.parent) { g.parent.add(W); W.name = 'frisk-wand'; }
    const sc = WAND_SC * (g.scale.x || 1); W.quaternion.setFromRotationMatrix(_wm); W.scale.setScalar(sc); W.position.copy(_fa).addScaledVector(_wz, 0.2 * sc); // 손잡이 끝을 주먹에 쥔다 (봉은 주먹 앞으로만)
    W.visible = true; W.children.forEach((c, i) => { c.visible = i !== 3; }); // 소매 막대(4번째)는 네모 감독관 팔에 붙일 때만. 나머지는 켠다(네모 팔에 붙어 있던 첫 프레임에 목각이 숨겼을 수 있다)
  }
  function sitPose(D, mesh, B, K, w) { setPose(D, mesh, B, K); if (D.knee && w > 0) for (const l in D.knee) B[D.J[l]].position.addScaledVector(D.knee[l], w); if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = w; }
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
    const bb = D.geo.boundingBox, s = (HT[D.name] || H) / (bb.max.y - bb.min.y); mesh.scale.setScalar(s); mesh.position.y = -bb.min.y * s;
    // 자세마다 발바닥이 바닥에 닿게 내려앉는 높이
    const lowest = () => { g.updateMatrixWorld(true); let m = 9; for (const nm of FEET) m = Math.min(m, _v.setFromMatrixPosition(B[D.J[nm]].matrixWorld).y); return m; };
    reset(D, B); const y0 = lowest(); D.drop = D.drop || [STAND, ...KEYS].map(K => { setPose(D, mesh, B, K); return y0 - lowest(); });
    if (!D.knee) D.knee = kneeFix(D, mesh, B);
    if (D.dropSit == null) { sitPose(D, mesh, B, SIT, 1); const hip = _v.setFromMatrixPosition(B[D.J.Hips].matrixWorld).y; D.hipY = hip; D.footSit = y0 - lowest(); D.dropSit = Math.max(D.footSit, SEAT - hip); if (CHAIR_ON) D.sit = sitShape(D, mesh, g); } // D.sit: 의자를 몸에 맞춰 깎을 앉은 몸 (아래 '자리마다 다른 의자') // 엉덩이를 의자 높이에. 목각은 머리가 크고 다리가 짧아 발이 바닥까지 닿게 앉히면 책상에 얼굴이 가린다: 발은 조금 떠도 된다(책상·탁자에 가려짐)
    setPose(D, mesh, B, KEYS[0]); g.updateMatrixWorld(true);
    const zL = _v.setFromMatrixPosition(B[D.J.LeftFoot].matrixWorld).z, zR = _v.setFromMatrixPosition(B[D.J.RightFoot].matrixWorld).z; D.step = D.step || Math.abs(zL - zR) / 2;
    if (D.clip) { // 서류판: 오른손 주먹에 윗변을 쥐고 다리 옆으로 늘어뜨린다. 손뼈에 붙여 팔이 흔들리는 대로 같이 흔들린다
      reset(D, B); g.updateMatrixWorld(true); const hb = B[D.J.RightHand], hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld), sg = Math.sign(hp.x) || -1;
      const c = clipboard(); c.position.set(hp.x + sg * 0.035, hp.y - 0.115, hp.z + 0.01); c.rotation.set(0, -sg * Math.PI / 2, 0); c.updateMatrix();
      c.matrix.premultiply(hb.matrixWorld.clone().invert()); c.matrix.decompose(c.position, c.quaternion, c.scale); hb.add(c); }
    sitPose(D, mesh, B, STAND, 0);
    g.userData = Object.assign(g.userData, { D, mesh, B, k: 0, tk: 0, prev: null, cur: null, dist: 0, last: 0 });
    return g;
  }
  // ---- 자리마다 다른 의자 (12-05 승민 고름, 테스트판 t94): 앉은 몸을 재서 사람마다 깎는다 (돌려 보는 페이지와 같은 함수) ----
  //   월가 면접관(전무·상무·인사 담당) = 검은 가죽 사무용 의자, 옥스퍼드 교수(남·여) = 짙은 참나무 팔걸이 의자, 염라대왕(신들의 수능 제우스) = 붉은 옥좌, 나머지 = 두툼한 나무 의자
  //   게임이 앉힐 자리에 p.chair 를 주면(면접관 자리·염라 책상 뒤) 그 사람 몸에 맞춘 의자를 발밑에 둔다. ?carvechair=0 이면 끔(예전 등판)
  const CHAIR_ON = QS.get('carvechair') !== '0';
  function sitShape(D, mesh, grp) { // 앉은 자세의 정점 자리(그룹 기준: 앞이 +z)와 정점마다 가장 센 뼈. 사람(모델)마다 한 번
    const g = mesh.geometry, n = g.attributes.position.count, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, v = new THREE.Vector3(), P = new Float32Array(n * 3), dm = new Int16Array(n);
    grp.updateMatrixWorld(true); for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; dm[i] = domOf(si, sw, i); }
    const jp = nm => new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.bones[D.J[nm]].matrixWorld);
    return { P, dm, n, hip: jp('Hips'), knee: Math.min(jp('LeftLeg').z, jp('RightLeg').z), piv: [jp('neck'), jp('Head')] };
  }
  function bodyProf(D, S, dy) { // 의자를 깎을 몸 치수 (바닥 기준: dy = 게임에서 앉힌 높이만큼 올린 값)
    const J = D.J, P = S.P, dm = S.dm, n = S.n;
    const shinB = new Set([J.LeftLeg, J.RightLeg, J.LeftFoot, J.RightFoot, J.LeftToeBase, J.RightToeBase]), seatB = new Set([J.Hips, J.LeftUpLeg, J.RightUpLeg]);
    let low = 9; for (let i = 0; i < n; i++) if (seatB.has(dm[i]) && P[i * 3 + 2] < S.knee) low = Math.min(low, P[i * 3 + 1]);
    let calf = 9; for (let i = 0; i < n; i++) if (shinB.has(dm[i]) && P[i * 3 + 1] > low - 0.1) calf = Math.min(calf, P[i * 3 + 2]);
    const front = Math.min(S.knee, calf - 0.012); let seat = 9, back = 9;
    for (let i = 0; i < n; i++) if (seatB.has(dm[i]) && P[i * 3 + 2] < front) seat = Math.min(seat, P[i * 3 + 1]);
    for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (dm[i] === J.Hips && y > seat && y < seat + 0.35) back = Math.min(back, P[i * 3 + 2]); }
    const arms = new Set([J.LeftArm, J.RightArm, J.LeftForeArm, J.RightForeArm, J.LeftHand, J.RightHand]), iH = J.Head;
    let lowW = 0, armW = 0, neck = 9, top = -9;
    for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], d = dm[i];
      if (seatB.has(d) && y < seat + 0.22 && P[i * 3 + 2] < front) lowW = Math.max(lowW, x);
      if (arms.has(d)) armW = Math.max(armW, x);
      if (d === iH) { neck = Math.min(neck, y); top = Math.max(top, y); } }
    let rH = 0; for (let i = 0; i < n; i++) if (dm[i] === iH) for (const c of S.piv) rH = Math.max(rH, Math.hypot(P[i * 3] - c.x, P[i * 3 + 2] - c.z));
    const minZ = (y0, y1, xh) => { let m = 9; y0 -= dy; y1 -= dy; for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (y >= y0 && y < y1 && dm[i] !== iH && Math.abs(P[i * 3]) < xh) m = Math.min(m, P[i * 3 + 2]); } return m; };
    return { seat: seat + dy, front, back, lowW, armW, neck: neck + dy, top: top + dy, hx: S.piv[0].x, hz: Math.min(S.piv[0].z, S.piv[1].z), rH, minZ };
  }
  let WOOD = null, MAT = null;
  function chairMats() { // 게임은 색 관리를 끄고 그린다: 나뭇결 그림도 색 공간을 따로 주지 않는다 (sRGB로 풀면 어둡고 붉게 뜬다)
    if (MAT) return MAT;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 24; i++) { const y = rn() * 128, a = 0.05 + rn() * 0.09, ph = rn() * 6.28; g.strokeStyle = `rgba(70,40,18,${a.toFixed(3)})`; g.lineWidth = 1 + rn() * 2.5; g.beginPath(); for (let x = 0; x <= 128; x += 8) { const yy = y + Math.sin(x / 128 * 6.283 + ph) * 3; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
    WOOD = new THREE.CanvasTexture(c); WOOD.wrapS = WOOD.wrapT = THREE.RepeatWrapping; WOOD.repeat.set(2.5, 2.5); WOOD.anisotropy = 4;
    const cm = (color, o) => new THREE.MeshLambertMaterial(Object.assign({ color, flatShading: true }, o || {}));
    return (MAT = { honey: cm(0xc08b57, { map: WOOD }), honeyDk: cm(0x9c6b3f, { map: WOOD }), oak: cm(0x6b4529, { map: WOOD }), oakDk: cm(0x553520, { map: WOOD }),
      leather: cm(0x2e2d32), metal: cm(0x5a5d64), wheel: cm(0x1e1e21), red: cm(0x9b2419, { map: WOOD }), redDk: cm(0x611611), gold: cm(0xc9a24a) });
  }
  function carveJit(g, j) { // 손으로 깎은 듯 정점을 조금씩 흔든다 (같은 자리 점은 같이 움직여 틈이 안 생긴다)
    const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = (Math.round(x * 500) * 73856093) ^ (Math.round(y * 500) * 19349663) ^ (Math.round(z * 500) * 83492791), h = q => (Math.sin(k * 0.001 + q) * 43758.5453) % 1;
      a.setXYZ(i, x + h(1.1) * j, y + h(2.3) * j, z + h(3.7) * j); } g.computeVertexNormals(); }
  function blk(sx, sy, sz, ax, r, b, mat) { // 모서리를 둥글게 깎은 나무 토막 (ax: 길게 뽑는 방향, r: 그 둘레 모서리, b: 끝 모서리 깎기)
    const [w, h, L] = ax === 'y' ? [sx, sz, sy] : ax === 'x' ? [sz, sy, sx] : [sx, sy, sz]; b = Math.min(b, w / 4, h / 4, L / 4);
    const W = w - 2 * b, Hh = h - 2 * b, rr = Math.max(0, Math.min(r - b, W / 2 - 1e-4, Hh / 2 - 1e-4)), s = new THREE.Shape(), x0 = -W / 2, y0 = -Hh / 2;
    if (rr > 1e-3) { s.moveTo(x0 + rr, y0); s.lineTo(x0 + W - rr, y0); s.quadraticCurveTo(x0 + W, y0, x0 + W, y0 + rr); s.lineTo(x0 + W, y0 + Hh - rr); s.quadraticCurveTo(x0 + W, y0 + Hh, x0 + W - rr, y0 + Hh); s.lineTo(x0 + rr, y0 + Hh); s.quadraticCurveTo(x0, y0 + Hh, x0, y0 + Hh - rr); s.lineTo(x0, y0 + rr); s.quadraticCurveTo(x0, y0, x0 + rr, y0); }
    else { s.moveTo(x0, y0); s.lineTo(x0 + W, y0); s.lineTo(x0 + W, y0 + Hh); s.lineTo(x0, y0 + Hh); s.lineTo(x0, y0); }
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-3, L - 2 * b), bevelEnabled: b > 1e-4, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 2 });
    g.translate(0, 0, -(L - 2 * b) / 2); if (ax === 'y') g.rotateX(-Math.PI / 2); else if (ax === 'x') g.rotateY(Math.PI / 2);
    carveJit(g, Math.min(0.004, w * 0.04, h * 0.04)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
  function cyl(r, h, mat, seg, ax) { const g = new THREE.CylinderGeometry(r, r, h, seg || 8, 1); if (ax === 'x') g.rotateZ(Math.PI / 2); else if (ax === 'z') g.rotateX(Math.PI / 2); carveJit(g, Math.min(0.003, r * 0.05)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
  const at = (G, m, x, y, z, rx, ry) => { m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); G.add(m); return m; };
  function tiltFor(Pf, s, top, zb, xh) { // 등받이 앞면(아래 끝이 등 뒤)이 몸을 뚫지 않게 뒤로 눕히는 각도
    let t = 0.04; for (let y = s + 0.06; y < top; y += 0.02) { const m = Pf.minZ(y, y + 0.02, xh) - 0.012; if (m < 8 && m < zb - (y - s) * Math.tan(t)) t = Math.max(t, Math.atan((zb - m) / (y - s))); }
    return Math.min(t, 0.42); }
  function chairWood(Pf) { // 두툼한 나무 의자: 넓고 깊은 판, 굵은 다리, 등판 하나
    const M = chairMats(), mat = M.honey, matDk = M.honeyDk;
    const G = new THREE.Group(), s = Pf.seat - 0.003, hw = Math.max(0.3, Pf.lowW + 0.06), zb = Pf.back - 0.012, zf = Pf.front - 0.005, L = 0.1, st = Math.min(0.085, s * 0.45);
    const top = Math.min(Pf.neck - 0.045, s + 0.56), th = tiltFor(Pf, s, top, zb, hw), tn = Math.tan(th), zl = y => zb - (y - s) * tn, pz = zb - L * 0.45 - 0.004, zr = pz - L / 2, lh = s - st;
    at(G, blk(hw * 2, st, zf - zr, 'y', 0.05, 0.014, mat), 0, s - st / 2, (zf + zr) / 2); // 앉는 판
    for (const sx of [-1, 1]) { const x = sx * (hw - L / 2 - 0.02);
      at(G, blk(L, lh, L, 'y', 0.022, 0.01, matDk), x, lh / 2, zf - L / 2 - 0.03); at(G, blk(L, lh, L, 'y', 0.022, 0.01, matDk), x, lh / 2, pz); // 앞·뒷다리
      const yc = (s + top + 0.035) / 2; at(G, blk(L * 0.92, (top + 0.035 - s) / Math.cos(th), L * 0.92, 'y', 0.022, 0.01, matDk), x, yc, zl(yc) - L * 0.46 - 0.004, -th); // 등 기둥
      if (lh > 0.13) at(G, blk(0.045, 0.045, zf - zr - L, 'z', 0.012, 0.006, matDk), x, lh * 0.42, (zf + zr) / 2); } // 옆 가로대
    const bh = Math.min(0.32, (top - s) * 0.55), yb = top - bh / 2; at(G, blk(hw * 2 - 0.02, bh / Math.cos(th), 0.06, 'z', 0.07, 0.015, mat), 0, yb, zl(yb) - 0.03, -th); // 등판
    const ym = s + 0.12; if (yb - bh / 2 - ym > 0.1) at(G, blk(hw * 2 - 0.08, 0.055, 0.045, 'z', 0.02, 0.01, mat), 0, ym, zl(ym) - 0.0225, -th); // 아래 가로대
    return G;
  }
  function chairOffice(Pf) { // 월가 면접관: 검은 가죽 임원 의자 — 가로로 부푼 가죽 세 줄 등받이, 두꺼운 방석, 늘어진 팔 바깥 팔걸이, 다섯 갈래 바퀴 다리
    const M = chairMats(), G = new THREE.Group(), s = Pf.seat - 0.003, hw = Math.max(0.3, Pf.lowW + 0.05), zb = Pf.back - 0.012, zf = Pf.front + 0.01, neck = Pf.neck;
    const ct = Math.min(0.1, Math.max(0.055, s - 0.1)), top = neck - 0.02, th = tiltFor(Pf, s, top, zb, hw), tn = Math.tan(th), zl = y => zb - (y - s) * tn, zr = zb - 0.12, T = 0.12;
    const ax = Math.max(hw, Pf.armW + 0.035) + 0.045, hs = Math.max(hw, ax - 0.02);
    at(G, blk(hs * 2, ct, zf - zr, 'y', 0.09, 0.035, M.leather), 0, s - ct / 2, (zf + zr) / 2); // 방석
    const n = 3, y0 = s - 0.01, hh = (top - y0) / n; // 등: 가로로 부푼 가죽 세 줄 (위로 갈수록 조금 좁게)
    for (let k = 0; k < n; k++) { const yc = y0 + hh * (k + 0.5); at(G, blk(hw * 2 - 0.02 - k * 0.05, hh / Math.cos(th) + 0.014, T, 'z', Math.min(0.075, hh / 2), 0.035, M.leather), 0, yc, zl(yc) - T / 2, -th); }
    const aY = s + 0.17, ad = (zf - zr) * 0.72, azc = zr + 0.05 + ad / 2; // 팔걸이
    for (const sx of [-1, 1]) { at(G, blk(0.095, 0.06, ad, 'z', 0.03, 0.016, M.leather), sx * ax, aY, azc);
      at(G, blk(0.05, aY - s + 0.02, 0.06, 'y', 0.015, 0.006, M.metal), sx * ax, (aY + s - 0.02) / 2 - 0.03, azc); }
    const yb = s - ct, cz = (zf + zr) / 2 - 0.02, R = Math.min(0.46, hs * 0.92), yS = 0.062;
    at(G, blk(0.3, 0.03, 0.3, 'y', 0.04, 0.008, M.metal), 0, yb - 0.015, cz); // 방석 밑 받침
    if (yb - 0.03 > yS + 0.02) at(G, cyl(0.04, yb - 0.03 - yS, M.metal, 10), 0, (yb - 0.03 + yS) / 2, cz); // 기둥
    at(G, cyl(0.075, 0.05, M.metal, 10), 0, yS, cz);
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + Math.PI / 5, dx = Math.sin(a), dzz = Math.cos(a);
      at(G, blk(0.06, 0.04, R, 'z', 0.015, 0.008, M.metal), dx * R / 2, yS, cz + dzz * R / 2, 0, a); // 다섯 갈래 다리
      at(G, cyl(0.032, 0.045, M.wheel, 10, 'x'), dx * (R - 0.02), 0.032, cz + dzz * (R - 0.02), 0, a); } // 바퀴
    return G;
  }
  function chairHall(Pf) { // 옥스퍼드 교수: 짙은 참나무 팔걸이 의자 — 어깨 높이 등, 두꺼운 윗가로대 + 세로살 넷, 팔각 앞다리가 그대로 팔걸이 기둥
    const M = chairMats(), G = new THREE.Group(), s = Pf.seat - 0.003, zb = Pf.back - 0.012, zf = Pf.front - 0.005, L = 0.08, st = Math.min(0.07, s * 0.4), neck = Pf.neck;
    const hw = Math.max(0.28, Pf.lowW + 0.045), top = neck - 0.03, th = tiltFor(Pf, s, top, zb, hw), tn = Math.tan(th), zl = y => zb - (y - s) * tn, pz = zb - L * 0.5 - 0.004, zr = pz - L / 2, lh = s - st;
    const bx = hw - L / 2 - 0.01, ax = Math.max(bx, Pf.armW + 0.045), hs = Math.max(hw, ax + 0.045), aY = s + 0.17;
    at(G, blk(hs * 2, st, zf - zr, 'y', 0.04, 0.012, M.oak), 0, s - st / 2, (zf + zr) / 2); // 판
    for (const sx of [-1, 1]) {
      at(G, blk(L, lh, L, 'y', 0.02, 0.01, M.oakDk), sx * bx, lh / 2, pz); // 뒷다리
      const yc = (s + top + 0.02) / 2; at(G, blk(L, (top + 0.02 - s) / Math.cos(th), L, 'y', 0.02, 0.01, M.oakDk), sx * bx, yc, zl(yc) - L / 2 - 0.004, -th); // 등 기둥
      at(G, cyl(0.042, aY, M.oakDk, 8), sx * ax, aY / 2, zf - 0.08); // 팔각 앞다리 = 팔걸이 기둥
      at(G, blk(0.08, 0.045, zf - 0.03 - zr, 'z', 0.02, 0.01, M.oak), sx * ax, aY + 0.02, (zf - 0.03 + zr) / 2); // 팔걸이
      if (ax - bx > 0.03) at(G, blk(ax - bx + 0.05, 0.04, 0.045, 'x', 0.012, 0.006, M.oakDk), sx * (ax + bx) / 2, aY + 0.005, zr + 0.06); // 팔걸이 뒤끝을 등 기둥에
      if (lh > 0.12) at(G, blk(0.04, 0.04, zf - zr - 0.12, 'z', 0.01, 0.006, M.oakDk), sx * ax, lh * 0.4, (zf + zr) / 2 - 0.02); }
    const rail = (y, h, t, w, r) => at(G, blk(w, h / Math.cos(th), t, 'z', r, 0.012, M.oak), 0, y, zl(y) - t / 2, -th);
    rail(s + 0.1, 0.06, 0.045, bx * 2, 0.02); rail(top - 0.055, 0.11, 0.065, bx * 2 + 0.07, 0.05); // 아래·윗가로대
    const n = 4, y = (s + 0.1 + top - 0.055) / 2; for (let k = 0; k < n; k++) at(G, blk(0.05, (top - 0.055 - s - 0.1) / Math.cos(th), 0.03, 'z', 0.012, 0.006, M.oakDk), (k - (n - 1) / 2) * bx * 2 / (n + 0.4), y, zl(y) - 0.02, -th); // 세로살
    return G;
  }
  function chairThrone(Pf) { // 염라대왕: 붉은 옻칠 옥좌 — 머리 뒤로 솟은 둥근 등판(앞면 금테), 금 장식, 양옆 팔걸이 판, 통짜 받침
    const M = chairMats(), G = new THREE.Group(), s = Pf.seat - 0.003, zb = Pf.back - 0.012, zf = Pf.front - 0.005, neck = Pf.neck;
    const sideX = Math.max(Pf.lowW + 0.06, Pf.armW + 0.05), th = tiltFor(Pf, s, neck - 0.03, zb, sideX), tn = Math.tan(th), zl = y => zb - (y - s) * tn;
    const zp = Math.min(Pf.hz - Pf.rH - 0.04, zl(neck) - 0.01), pw = sideX * 2 + 0.12, ph = Pf.top + 0.08, pt = 0.08;
    at(G, blk(pw, ph, pt, 'z', 0.24, 0.02, M.red), 0, ph / 2, zp - pt / 2); // 등판 (뒤도 붉게)
    at(G, blk(pw - 0.06, ph - 0.06, 0.02, 'z', 0.21, 0.006, M.gold), 0, ph / 2, zp + 0.008); // 앞면 금테
    at(G, blk(pw - 0.17, ph - 0.17, 0.02, 'z', 0.16, 0.006, M.red), 0, ph / 2, zp + 0.022);
    at(G, blk(pw - 0.06, ph - 0.06, 0.02, 'z', 0.21, 0.006, M.gold), 0, ph / 2, zp - pt - 0.008); at(G, blk(pw - 0.17, ph - 0.17, 0.02, 'z', 0.16, 0.006, M.red), 0, ph / 2, zp - pt - 0.022); // 뒷면도 금테
    at(G, blk(pw * 0.34, 0.15, 0.07, 'z', 0.07, 0.015, M.gold), 0, ph + 0.035, zp - 0.04); // 꼭대기 장식
    const Tb = Math.max(0.03, zb - zp - 0.03), y0 = s - 0.02, y1 = neck - 0.03, yc = (y0 + y1) / 2;
    at(G, blk(sideX * 2 - 0.04, (y1 - y0) / Math.cos(th), Tb, 'z', 0.08, 0.025, M.redDk), 0, yc, zl(yc) - Tb / 2, -th); // 등방석 (몸 뒤 ~ 등판 사이)
    const bh = s - 0.075; at(G, blk(sideX * 2, bh, zf - zp - 0.02, 'y', 0.03, 0.012, M.red), 0, bh / 2, (zf + zp) / 2 - 0.01); // 통짜 받침
    at(G, blk(sideX * 2 + 0.01, 0.03, 0.03, 'x', 0.01, 0.005, M.gold), 0, bh - 0.02, zf - 0.03); // 받침 앞 금줄
    at(G, blk(sideX * 2, 0.08, zf - zp, 'y', 0.06, 0.025, M.redDk), 0, s - 0.04, (zf + zp) / 2); // 방석
    const aT = s + 0.26, dep = zf - zp - 0.02;
    for (const sx of [-1, 1]) { at(G, blk(0.08, aT, dep, 'x', 0.06, 0.014, M.red), sx * (sideX + 0.04), aT / 2, (zf + zp) / 2 - 0.01); // 팔걸이 판
      at(G, blk(0.12, 0.035, dep + 0.03, 'z', 0.015, 0.008, M.gold), sx * (sideX + 0.04), aT + 0.012, (zf + zp) / 2 - 0.01); } // 금 덮개
    return G;
  }
  const ROLE_CHAIR = { banker: chairOffice, sangmu1: chairOffice, hr3: chairOffice, don1: chairHall, don2: chairHall, yeomra: chairThrone };
  const CHAIRS = {}; // 모델 이름 + 앉은 높이 → 깎아 둔 의자 (같은 사람은 복사해서 쓴다: 모양·재질은 함께 쓴다)
  function chairFor(D, dy) {
    if (!D.sit) return null;
    const key = D.name + '@' + dy.toFixed(3);
    if (!CHAIRS[key]) { try { CHAIRS[key] = (ROLE_CHAIR[D.name] || chairWood)(bodyProf(D, D.sit, dy)); } catch (e) { console.warn('carve-chair', D.name, e); CHAIRS[key] = new THREE.Group(); } }
    const c = CHAIRS[key].clone(); c.name = 'carve-chair-' + D.name; return c;
  }
  function seatChair(m, D, scene, p, dy, sc, sit) { // 앉은 사람 발밑에 몸에 맞춘 의자. 일어나는 동안은 앉았던 자리에 그대로 둔다
    const key = D.name + '@' + dy.toFixed(3);
    if (!m.carveChair || m.carveChair.userData.key !== key) { if (m.carveChair && m.carveChair.parent) m.carveChair.parent.remove(m.carveChair); m.carveChair = chairFor(D, dy); if (!m.carveChair) return; m.carveChair.userData.key = key; m.carveChair.userData.placed = false; }
    const c = m.carveChair; if (c.parent !== scene) scene.add(c); c.visible = true;
    if (sit > 0.99 || !c.userData.placed) { c.position.set(p.x, p.y || 0, p.z); c.rotation.set(0, m.yaw || 0, 0); c.scale.setScalar(sc); c.userData.placed = true; }
  }
  function restore(m) { if (m._carveHid) { for (const o of m._carveHid) o.visible = true; m._carveHid = null; } if (m.carve) m.carve.visible = false; if (m.carveChair) m.carveChair.visible = false; }
  window.PROCTOR_GEN = {
    get carve() { return MODELS.proctor; }, models: MODELS, _make: make, _load: load, modelFor, _setPose: setPose, KEYS, STAND, SIT,
    fitChairs: CHAIR_ON, canCarve: type => TYPES.has(type), // world3d: 면접관이 모두 목각이면 예전 등판 대신 몸에 맞춘 의자 (p.chair)
    // 게임이 감독관마다 매 프레임 부른다. true면 상자 몸은 숨기고 목각 모델을 세운다 (시야 부채꼴은 그대로)
    pose(m, o) {
      const p = o.p;
      const D = TYPES.has(m.type) ? modelFor(m.type, m.role) : null;
      const sit = p.sit != null ? p.sit : p.seated ? 1 : 0; // 1 앉음 · 0 섬 (사이 값이면 일어나는 중)
      if (!D || (o.s && o.s.phase === 'peek') || m.robot || m.omega || m.holo || (o.frisk && !o.wand) || o.hold || (p.raise && sit < 0.01)) { restore(m); return false; } // 탐지봉(o.wand)을 받으면 입실 금속 탐지도 목각이 한다 (t112)
      if (!m.carve) { m.carve = make(D, o.snap); o.scene.add(m.carve); }
      const g = m.carve, u = g.userData, shown = m.root.visible;
      if (g.parent !== o.scene) o.scene.add(g);
      if (!m._carveHid) { m._carveHid = []; m.root.traverse(x => { if (x.isMesh && x !== m.cone && x.visible) { let c = false; for (let y = x; y; y = y.parent) if (y === m.cone) c = true; if (!c) { x.visible = false; m._carveHid.push(x); } } }); }
      if (m.props) for (const pp of m.props) pp.visible = false;
      g.visible = shown; if (!shown) { if (m.carveChair) m.carveChair.visible = false; return true; }
      const dt = Math.min(0.1, Math.max(0, o.now - u.last)); u.last = o.now;
      const rigid = RIGID.has(u.D.name), SP = K => { if (rigid) { K.tilt = (K.pitch || 0) + ((X && X.bend) || 0); K.pitch = 0; } sitPose(u.D, u.mesh, u.B, K, 0); }; // 망자: 고개·허리 대신 몸째
      const X = o.extra, more = () => { if (X) { const J = u.D.J; for (const [k, b] of [['la', 'LeftArm'], ['ra', 'RightArm'], ['lfa', 'LeftForeArm'], ['rfa', 'RightForeArm']]) if (X[k]) turn(u.mesh, u.B[J[b]], 'x', X[k]); if (X.bend && !rigid) { turn(u.mesh, u.B[J.Spine], 'x', X.bend * 0.5); turn(u.mesh, u.B[J.Spine01], 'x', X.bend * 0.5); } } }; // 장면이 덧붙이는 자세 (망자 허리 숙이기·경찰 손전등 팔)
      if (o.frisk) { // [t112] 수능 입실 금속 탐지 (12-08 승민: 그 장면만 예전 네모 감독관이었다): 오른팔째 앞으로 뻗어 주먹에 쥔 탐지봉을 내 쪽으로. 몸은 world3d 가 좌우로 돌린다
        const cl = (v, a, b) => Math.max(a, Math.min(b, v)), K = Object.assign({}, STAND);
        K.head = cl(m.headYaw || 0, -1.1, 1.1); K.pitch = cl(m.headPitch || 0, -0.8, 0.6); K.ra = o.aim ? 0 : FRISK_RA + Math.sin((o.friskT || 0) * 4.2) * 0.05;
        SP(K); more(); u.cut = null; u.cur = null; u.ph = null;
        g.position.set(p.x, (p.y || 0) + u.D.drop[0] + 0.004, p.z); g.rotation.set(0, m.yaw || 0, 0); g.scale.setScalar(p.scale || 1);
        if (o.aim) aimArm(u, g, o.aim, o.aimW == null ? 1 : o.aimW); // 팔째 그 점(내 몸 앞)을 가리킨다
        holdWand(u, g, o.wand, o.eye); return true;
      }
      if (sit > 0.01) { // 앉은 자세: 걷지 않으니 매 프레임 그 자리에. 고개만 따라간다
        const cl = (v, a, b) => Math.max(a, Math.min(b, v)), K = lerpK(STAND, SIT, sit); K.head = cl(m.headYaw || 0, -1.1, 1.1); K.pitch = cl(m.headPitch || 0, -0.8, 0.6);
        if (p.raise) { K.ra = -2.7; K.rfa = 0; } // 앉아서 손 들기
        sitPose(u.D, u.mesh, u.B, K, sit); more(); u.cut = null; u.cur = null; u.ph = null;
        const sc = p.scale || 1, ds = Math.max(sc * u.D.footSit, (p.seatY || SEAT) - sc * u.D.hipY); // 크기를 줄여도 엉덩이는 의자 높이에 (p.seatY: 방마다 의자 높이)
        g.position.set(p.x, (p.y || 0) + sc * u.D.drop[0] + (ds - sc * u.D.drop[0]) * sit + 0.004, p.z); g.rotation.set(0, m.yaw || 0, 0); g.scale.setScalar(sc);
        if (p.tableY != null && !p.raise && sit > 0.99) armsUnderTable(u, g, p.tableY); // [t105] 면접관: 주먹을 탁자 밑으로 (탁자 판에 가린다)
        if (CHAIR_ON && p.chair) seatChair(m, u.D, o.scene, p, (ds + 0.004) / sc, sc, sit);
        return true;
      }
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
          SP(K); more();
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
        SP(K); more();
        g.position.set(p.x, (p.y || 0) + drop + 0.004, p.z); g.rotation.set(0, u.yaw, CRISP ? 0 : -LEAN * K.lean); g.scale.setScalar(p.scale || 1);
        return true;
      }
      const snapNow = () => ({ x: p.x, z: p.z, y: p.y || 0, yaw: (m.yaw || 0) + (TURN === 'body' ? Math.max(-1.1, Math.min(1.1, m.headYaw || 0)) : 0), K: Object.assign({}, p.moving ? KEYS[u.k] : STAND, { head: TURN === 'body' ? 0 : Math.max(-1.1, Math.min(1.1, m.headYaw || 0)), pitch: Math.max(-0.8, Math.min(0.6, m.headPitch || 0)) }), di: p.moving ? 1 + u.k : 0 });
      if (!u.cur) { u.cur = u.prev = snapNow(); }
      u.tk += dt;
      while (u.tk >= HOLD) { u.tk -= HOLD; if (p.moving) u.k = (u.k + 1) % 4; u.prev = u.cur; u.cur = snapNow(); }
      const a = u.prev, b = u.cur, s = 1;
      const K = lerpK(a.K, b.K, s), drop = u.D.drop[a.di] + (u.D.drop[b.di] - u.D.drop[a.di]) * s;
      SP(K); more();
      g.position.set(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s + drop + 0.004, a.z + (b.z - a.z) * s);
      g.rotation.set(0, a.yaw + wrap(b.yaw - a.yaw) * s, -LEAN * K.lean); g.scale.setScalar(p.scale || 1);
      return true;
    },
  };
})();
