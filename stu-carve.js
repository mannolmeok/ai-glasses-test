// PROTOTYPE - NOT FOR PRODUCTION
// 시안 ?stu3d=1 (12-02 4차): 넓은 시험장(?room=wide)의 다른 수험생·책상·의자를 목각 3D로.
//  - 수험생은 승민이 고른 여고생 4·남학생 3·여자 수험생 2 (Tripo 3D, 앉아서 연필 쥔 자세 그대로 굳은 모델). 자리마다 셋 중 하나, 아주 조금씩 돌려 앉힌다
//  - 책상·의자도 목각 시안 그대로. 의자 앉는 판은 그 수험생 엉덩이 높이에, 책상 윗면은 연필 쥔 손 바로 아래에 맞춘다
//  - ?stuh=1.3 : 앉은 키(m). 기본 1.3 (앞사람 머리가 칠판·감독관을 덜 가리게. 예전 상자 수험생 머리 높이와 비슷). 1.5·1.7 은 더 큼
//  - 내 책상도 같은 목각 책상 (윗면은 시험지 바로 아래 그대로 0.74)
//  - 같은 모델은 한 번에 그린다(InstancedMesh). 모델이 늦게 와도 실리는 대로 방에 붙는다
// 시안 ?stureal=1 (12-02 5차): 실사 수험생(후드 남학생 1명, Tripo 3D)을 모든 자리에. 책상·의자는 넓은 방의 리얼 책상·의자 그대로 두고 사람만 앉힌다
//  - 의자 판(0.464)에 엉덩이를, 엉덩이 가운데를 의자 가운데(행 z+0.45)에 맞춘 크기. 앞자리 비밀 감독관도 같은 사람
'use strict';
(() => {
  const QS = new URLSearchParams(location.search);
  const REAL = QS.get('stureal') === '1';
  if ((QS.get('stu3d') !== '1' && !REAL) || typeof THREE === 'undefined') return;
  const SOFT = QS.get('carvesoft') === '1' || REAL, V = '?v=s3', H = Math.max(1.1, Math.min(1.9, +QS.get('stuh') || 1.3));
  // 모델 자리 정보 (높이 1 기준, 정면 -z): seat 엉덩이 밑, hipZ 엉덩이 가운데, faceZ 얼굴 앞, handY·handZ 연필 쥔 손 (tools: stufeat.py, 여고생 seat 은 치마 끝이 아니라 엉덩이로 손봄)
  const FEAT = {
    stu_girl4: { seat: 0.255, hipZ: 0.083, back: 0.167, faceZ: -0.205, handY: 0.341, handZ: -0.218, eyeY: 0.66 },
    stu_man3: { seat: 0.28, hipZ: 0.076, back: 0.249, faceZ: -0.147, handY: 0.392, handZ: -0.187, eyeY: 0.7 },
    stu_woman2: { seat: 0.274, hipZ: 0.08, back: 0.192, faceZ: -0.156, handY: 0.389, handZ: -0.188, eyeY: 0.7 },
    desk: { top: 0.995, depth: 0.742, width: 0.961 }, chair: { seat: 0.555, seatZ: 0.054, backZ: 0.128 }, // back: 등받이 높이에서 수험생 등이 가장 뒤로 나온 곳. chair.backZ: 등받이 앞면 (의자 모델은 등받이가 -z 라 돌려 놓는다)
    stu_real: { seat: 0.345, hipZ: 0.16, faceZ: -0.2, handY: 0.576, handZ: -0.277, eyeY: 0.86 }, // 실사 후드 남학생 (높이 1 기준, 직접 잼)
    // 12-06 승민이 고른 외계 수험생 둘(은하수능·블랙홀)·저승 망자 셋(저승 입학시험). 값은 모델 파일의 feat 그대로 (next/stage2/tools/stufeat.py)
    stu_al3: { seat: 0.2633, hipZ: 0.0683, back: 0.1615, faceZ: -0.1694, handY: 0.384, handZ: -0.1849, eyeY: 0.7 },
    stu_al4: { seat: 0.2494, hipZ: 0.0829, back: 0.1961, faceZ: -0.1404, handY: 0.3462, handZ: -0.1668, eyeY: 0.7 },
    stu_de3: { seat: 0.2745, hipZ: 0.0933, back: 0.2334, faceZ: -0.1499, handY: 0.3908, handZ: -0.2226, eyeY: 0.7 },
    stu_de4: { seat: 0.2567, hipZ: 0.0995, back: 0.2286, faceZ: -0.1215, handY: 0.3698, handZ: -0.1964, eyeY: 0.7 },
    stu_de7: { seat: 0.2666, hipZ: 0.1213, back: 0.2474, faceZ: -0.148, handY: 0.3638, handZ: -0.2244, eyeY: 0.7 }
  };
  // 방마다 앉는 수험생 (12-06 테스트판 t94): 우주 방(은하수능·블랙홀)은 외계 수험생, 저승은 망자. 그 방을 지을 때 처음 받는다. ?stunew=0 이면 예전처럼 그 방들은 상자 수험생
  const SETS = QS.get('stunew') === '0' ? null : { alien: ['stu_al3', 'stu_al4'], dead: ['stu_de3', 'stu_de4', 'stu_de7'] };
  const STU = REAL ? ['stu_real'] : ['stu_girl4', 'stu_man3', 'stu_woman2'], D = {}, WAIT = [], DIR = n => n === 'stu_real' ? 'assets/real/' : 'assets/carve/';
  const RSEAT = 0.464, RS = RSEAT / FEAT.stu_real.seat; // 실사: 넓은 방 의자 판 높이에 엉덩이를 맞춘 크기
  function softNormals(g) { // 매끈한 버전: 같은 자리 정점을 하나로 보고 이웃 면 법선을 넓이만큼 평균 (me-carve 와 같은 방식)
    const p = g.attributes.position.array, ix = g.index.array, n = p.length / 3, id = new Int32Array(n), key = new Map(), V3 = THREE.Vector3;
    for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] * 2e3) + ',' + Math.round(p[i * 3 + 1] * 2e3) + ',' + Math.round(p[i * 3 + 2] * 2e3); let j = key.get(k); if (j == null) { j = key.size; key.set(k, j); } id[i] = j; }
    const acc = new Float32Array(key.size * 3), a = new V3(), b = new V3(), c = new V3();
    for (let t = 0; t < ix.length; t += 3) { const i0 = ix[t], i1 = ix[t + 1], i2 = ix[t + 2]; a.fromArray(p, i0 * 3); b.fromArray(p, i1 * 3).sub(a); c.fromArray(p, i2 * 3).sub(a); b.cross(c); for (const i of [i0, i1, i2]) { acc[id[i] * 3] += b.x; acc[id[i] * 3 + 1] += b.y; acc[id[i] * 3 + 2] += b.z; } }
    const nm = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.fromArray(acc, id[i] * 3).normalize(); nm[i * 3] = a.x; nm[i * 3 + 1] = a.y; nm[i * 3 + 2] = a.z; }
    g.setAttribute('normal', new THREE.BufferAttribute(nm, 3));
  }
  const b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  function load(name) {
    fetch(DIR(name) + name + '.json' + V).then(r => r.json()).then(m => {
      const buf = b64(m.data); let o = 0; const take = k => { const a = buf.slice(o, o + k); o += k; return a; };
      const q = new Int16Array(take(m.n * 6)), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = q[i] / m.q;
      const uv = new Float32Array(take(m.n * 8)), ix = new Uint16Array(take(m.tris * 6));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
      if (SOFT) softNormals(g); else g.computeVertexNormals(); g.computeBoundingSphere();
      const t = new THREE.Texture(), img = new Image(); t.flipY = false; t.anisotropy = 4; // 색 공간은 그대로 (게임은 색 관리를 끄고 그린다: sRGB로 풀면 어둡고 붉게 뜬다)
      img.onload = () => { t.image = img; t.needsUpdate = true; D[name] = { geo: g, mat: /[?&]raw=1(&|$)/.test(location.search) ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0, envMapIntensity: 0.5, flatShading: !SOFT }) /* ?raw=1 생으로: 테스트 페이지 재질, 색 덧칠 없음 */ : new THREE.MeshLambertMaterial({ map: t, color: name === 'desk' || name === 'chair' ? 0xc4b6a4 : name === 'stu_real' ? 0xf4f4f4 : 0xf0f0f0, flatShading: !SOFT }) }; if (name === 'stu_real') t.anisotropy = 8; /* 책상·의자: 창빛에 노랗게 뜨지 않게 조금 누르게 */ run(); };
      img.src = DIR(name) + name + '.jpg' + V;
    }).catch(e => console.warn('stu-carve', name, e));
  }
  function run() { for (let i = WAIT.length - 1; i >= 0; i--) if (WAIT[i]()) WAIT.splice(i, 1); }
  const ASKED = new Set(); const need = n => { if (!ASKED.has(n)) { ASKED.add(n); load(n); } };
  (REAL ? STU : ['desk', 'chair', ...STU]).forEach(need);
  const hash = (x, z, k) => { const h = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return h - Math.floor(h); };
  const UP = new THREE.Vector3(0, 1, 0), M = (x, y, z, ry, s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(s, s, s));
  function whenReady(name, fn) { const go = () => { if (!D[name]) return false; fn(D[name]); return true; }; if (!go()) WAIT.push(go); }
  // 한 자리 계산: 의자 가운데 (x, cz)에 앉는 수험생 kind, 크기 s → 의자·수험생·책상 자리
  function layout(kind, x, cz, fy, s) {
    const F = FEAT[kind], seatY = F.seat * s, cs = seatY / FEAT.chair.seat;
    const sz = cz - F.hipZ * s, handZ = sz + F.handZ * s, top = F.handY * s + 0.02 * s, ds = top / FEAT.desk.top, dd = FEAT.desk.depth * ds;
    const dz = handZ + 0.07 - dd / 2; // 연필 쥔 손이 책상 뒤 가장자리에서 7cm 안쪽에 오게
    // 의자: 모델의 등받이가 앞(-z)에 있어 반 바퀴 돌려 등 뒤에 둔다. 등받이 앞면이 수험생 등보다 1.2cm 뒤에 오게 밀어 옷이 등받이를 뚫고 나오지 않게
    const cz0 = cz + FEAT.chair.seatZ * cs, push = Math.max(0, sz + (F.back || 0) * s + 0.012 - (cz0 + FEAT.chair.backZ * cs));
    return { stu: { x, y: fy, z: sz, s }, chair: { x, y: fy, z: cz0 + push, s: cs }, desk: { x, y: fy, z: dz, s: ds }, top: top + fy, deskZ: dz, deskW: FEAT.desk.width * ds, deskD: dd };
  }
  window.STU_CARVE = {
    H, FEAT, D, REAL, sets: SETS,
    // 방 하나 짓는 동안 자리를 모았다가 flush(sc)에서 모델별로 한 번에 붙인다. set: 'alien' | 'dead' 이면 그 방 수험생으로
    begin(set) {
      const KS = set && SETS && SETS[set] && !REAL ? SETS[set] : STU; KS.forEach(need);
      const L = { desk: [], chair: [] }; KS.forEach(k => { L[k] = []; });
      return {
        seat(x, z, fy, op) { // 남의 자리: 책상(행 z) + 의자(z+0.45) + 수험생. 돌려준 값으로 시험지·가림막 높이를 맞춘다
          op = op || {};
          if (REAL) { // 실사: 사람만. 책상·의자는 world3d 의 리얼 책상·의자 그대로 (box: true)
            const F = FEAT.stu_real, ry = (hash(x, z, 3) - 0.5) * 0.12, sz = z + 0.45 - F.hipZ * RS;
            if (!op.noStu) L.stu_real.push(M(x + (hash(x, z, 4) - 0.5) * 0.04, (fy || 0) + 0.002, sz, ry, RS));
            return { kind: 'stu_real', top: 0.735 + (fy || 0), deskZ: z - 0.02, box: true };
          } // op.kind·op.s: 정해 둔 모델·크기, op.noStu: 수험생은 따로(앞자리 비밀 감독관·끌려 나가는 수험생), op.noChair: 의자도 따로
          const k = op.kind || KS[Math.floor(hash(x, z, 1) * KS.length)], s = op.s || H * (0.97 + hash(x, z, 2) * 0.06), ry = op.kind ? 0 : (hash(x, z, 3) - 0.5) * 0.14;
          if (!L[k]) { L[k] = []; need(k); }
          const o = layout(k, x, z + 0.45, fy || 0, s);
          if (!op.noStu) L[k].push(M(o.stu.x + (hash(x, z, 4) - 0.5) * 0.04, o.stu.y, o.stu.z, ry, s)); if (!op.noChair) L.chair.push(M(o.chair.x, o.chair.y, o.chair.z, ry * 0.5 + Math.PI, o.chair.s)); L.desk.push(M(o.desk.x, o.desk.y, o.desk.z, 0, o.desk.s));
          return { kind: k, top: o.top, deskZ: o.deskZ, deskW: o.deskW, deskD: o.deskD };
        },
        mine(x, z) { // 내 책상: 윗면 0.736 (시험지 0.744 바로 아래), 가운데는 원래 책상 자리
          if (REAL) return null; // 실사: 내 책상도 리얼 책상 그대로
          const ds = 0.736 / FEAT.desk.top; L.desk.push(M(x, 0, z, 0, ds)); return { top: 0.736 };
        },
        flush(sc) {
          for (const k in L) { const list = L[k]; if (!list.length) continue;
            whenReady(k, d => { const im = new THREE.InstancedMesh(d.geo, d.mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.name = 'stu3d-' + k; sc.add(im); }); }
        }
      };
    },
    // 앞자리 비밀 감독관: 따로 움직이는 몸(g 안)·의자(seat 안)에 목각 남학생·의자를 넣는다. g 원점 = (x, 0, 행 z + 0.4), seat 원점 = (x, 0, 행 z)
    mole(g, seat, fy) {
      if (REAL) { const F = FEAT.stu_real, sz = 0.45 - F.hipZ * RS - 0.4; whenReady('stu_real', d => { const m = new THREE.Mesh(d.geo, d.mat); m.position.set(0, (fy || 0) + 0.002, sz); m.scale.setScalar(RS); g.add(m); }); return { eyeY: F.eyeY * RS, eyeZ: sz + F.faceZ * RS - 0.01 }; }
      const k = 'stu_man3', o = layout(k, 0, 0.45, fy || 0, H), F = FEAT[k];
      whenReady(k, d => { const m = new THREE.Mesh(d.geo, d.mat); m.position.set(0, o.stu.y, o.stu.z - 0.4); m.scale.setScalar(H); g.add(m); });
      if (seat) whenReady('chair', d => { const m = new THREE.Mesh(d.geo, d.mat); m.position.set(0, o.chair.y, o.chair.z); m.rotation.y = Math.PI; m.scale.setScalar(o.chair.s); seat.add(m); });
      return { eyeY: F.eyeY * H, eyeZ: o.stu.z - 0.4 + F.faceZ * H - 0.01 };
    }
  };
})();
