// PROTOTYPE - NOT FOR PRODUCTION
// ?hubcarve=1 (t94 부터 기본) 고시원 방(국내 거점)의 물건을 목각으로 (12-06 · 12-16)
//  지금 방의 배치·구조는 그대로 두고 생김새만 바꿔 끼운다 (12-06 "지금 현재 배치랑 구조는 맞춰야지")
//   - 모델 파일로 얹는 것 (assets/carve/room): 노트북·일정표·TV·택배·우편·스탠드·창틀·에너지 음료
//   - 여기서 바로 깎는 것 (12-16 고른 방 "이대로 옮기기"): 책상·문·휴대폰·감독관 노트·벽 선반과 받침·선반 왼쪽 책 다섯 권·창밖 밤거리
//     아래 '손으로 깎은 물건' 묶음. 씨앗이 정해져 있어 언제 지어도 칼자국이 같다. 모델 파일이 아니라서 기다릴 것 없이 방과 함께 나온다
//   - 게임이 그리던 화면(노트북·폰·TV·일정표 종이·문 종이)은 그 물건의 화면 자리에
//   - 누르는 자리는 물건 생김새와 따로 둔다 (press): 모양을 다시 깎아도 손가락이 닿는 넓이는 그대로
//   - 빼고 다시 안 놓는 것 (12-16 "물건이 너무 많아서 복잡하네"): 책상 위 수험서 더미·안경과 받침대·스탠드 옆 검은 상자(AI 모델 기기)
//   - 자리를 옮긴 것 (12-16): 에너지 음료는 창문 앞, 감독관 노트와 폰은 노트북 오른쪽에 나란히, 우편은 스탠드와 노트북 사이. 자리 숫자는 아래 S 한 곳에 있고 그늘·이름표·다가가는 카메라가 따라간다
//   - 벽·바닥·천장·걸레받이는 지금 것 그대로. 산 장비·봇·초콜릿은 지금 자리 그대로 (딥캠만 목각 노트북 화면 위로)
//   - 택배 상자는 통째로 된 모델이라 뚜껑이 안 열린다: 누르면 살짝 들썩이다 장비가 설치되며 사라진다
//   - 우주선 선실(외계 거점)도 (12-18 고른 '선실 가', 창밖은 밤의 지구 사진): 벽·창틀·문은 아래 buildCabin, 가구는 고시원과 같은 코드. 기숙사는 그대로
//  world3d.js 의 buildHub 끝과 updateHub 끝에서 window.HUB_CARVE 를 부른다 (두 줄)
'use strict';
(() => {
  const QS = new URLSearchParams(location.search), MODE = QS.get('hubcarve');
  if (!MODE || MODE === '0' || typeof THREE === 'undefined') return;
  const T3 = THREE, DIR = 'assets/carve/room/', V = '?v=h2', RAW = QS.get('raw') === '1';
  const NAMES = ['laptop', 'cork', 'tv', 'parcel', 'mail', 'lamp', 'window', 'cans'];
  const D = {}, WAIT = [];
  const b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  function load(name) { // 목각 모델 json(int16 위치 + float32 uv + uint16 색인) + jpg. 바닥 가운데 원점, 앞 +z
    fetch(DIR + name + '.json' + V).then(r => r.json()).then(m => {
      const buf = b64(m.data); let o = 0; const take = k => { const a = buf.slice(o, o + k); o += k; return a; };
      const q = new Int16Array(take(m.n * 6)), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = q[i] / m.q;
      const uv = new Float32Array(take(m.n * 8)), ix = new Uint16Array(take(m.tris * 6));
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('uv', new T3.BufferAttribute(uv, 2)); g.setIndex(new T3.BufferAttribute(ix, 1));
      g.computeVertexNormals(); g.computeBoundingSphere();
      const t = new T3.Texture(), img = new Image(); t.flipY = false; t.anisotropy = 4; // 색 공간은 그대로 (게임은 색 관리를 끄고 그린다: sRGB로 풀면 어둡고 붉게 뜬다)
      img.onload = () => { t.image = img; t.needsUpdate = true; D[name] = { geo: g, tex: t, ext: m.ext }; run(); };
      img.src = DIR + name + '.jpg' + V;
    }).catch(e => console.warn('hub-carve', name, e));
  }
  function run() { for (let i = WAIT.length - 1; i >= 0; i--) if (WAIT[i]()) WAIT.splice(i, 1); }
  function whenReady(name, fn) { const go = () => { if (!D[name]) return false; fn(D[name]); return true; }; if (!go()) WAIT.push(go); }
  NAMES.forEach(load);
  function matFor(name) { // 물건마다 따로: 마우스를 올리면 그 물건만 밝아지게 (게임이 emissive 를 켠다)
    const d = D[name];
    return RAW ? new T3.MeshStandardMaterial({ map: d.tex, roughness: 0.82, metalness: 0, envMapIntensity: 0.5, flatShading: true }) /* ?raw=1 생으로: stu-carve 와 같은 재질 */
      : new T3.MeshLambertMaterial({ map: d.tex, color: 0xf0f0f0, flatShading: true });
  }
  // 모델 하나를 parent 안에: 바닥 가운데가 (x, y, z), 모델을 s 배, yaw 만큼 돌려서. hot: 누르는 물건 이름
  function put(HUB, parent, name, o) {
    const g = new T3.Group(); g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = o.yaw || 0; g.scale.setScalar(o.s); g.name = 'carve-' + name; parent.add(g);
    whenReady(name, d => { const m = new T3.Mesh(d.geo, matFor(name)); if (o.hot && HUB.hot[o.hot]) HUB.hot[o.hot].push(m.material); g.add(m); });
    return g;
  }
  const drop = o => { if (o && o.parent) o.parent.remove(o); };
  function stripBoxes(sc, centers, tol) { // 한 덩어리로 묶은 상자들 중 가운데가 centers 와 맞는 것만 뺀다 (상자 하나 = 정점 36개). 뺀 개수
    let gone = 0;
    for (const o of sc.children) {
      const g = o.isMesh && o.geometry, C = g && g.attributes.color; if (!C || g.index) continue;
      const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3; if (n % 36) continue;
      const keep = [];
      for (let b = 0; b < n / 36; b++) {
        let cx = 0, cy = 0, cz = 0; for (let i = b * 36; i < b * 36 + 36; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; }
        cx /= 36; cy /= 36; cz /= 36;
        if (centers.some(c => Math.abs(c[0] - cx) < tol && Math.abs(c[1] - cy) < tol && Math.abs(c[2] - cz) < tol)) gone++; else keep.push(b);
      }
      if (keep.length === n / 36) continue;
      const np = new Float32Array(keep.length * 108), nn = new Float32Array(keep.length * 108), nc = new Float32Array(keep.length * 108);
      keep.forEach((b, k) => { np.set(P.subarray(b * 108, b * 108 + 108), k * 108); nn.set(N.subarray(b * 108, b * 108 + 108), k * 108); nc.set(C.array.subarray(b * 108, b * 108 + 108), k * 108); });
      const ng = new T3.BufferGeometry(); ng.setAttribute('position', new T3.BufferAttribute(np, 3)); ng.setAttribute('normal', new T3.BufferAttribute(nn, 3)); ng.setAttribute('color', new T3.BufferAttribute(nc, 3)); ng.computeBoundingSphere();
      g.dispose(); o.geometry = ng;
    }
    return gone;
  }
  function planeUV(w, h, u0, u1, v0, v1) { // 그림의 일부만 붙이는 판 (일정표 종이·창밖)
    const g = new T3.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    return g;
  }
  function setPlane(m, g) { m.geometry.dispose(); m.geometry = g; }
  const _v = new T3.Vector3();

  // ---------- 손으로 깎은 물건 (12-16 고른 방) ----------
  // 길이는 m, 방향은 방과 같다(앞 +z). 면마다 밝기가 조금씩 다른 삼각형을 정점 색으로 굽고, 물건마다 한 덩어리로 묶어 그리는 횟수를 아낀다.
  // 물건마다 씨앗(seed)을 따로 줘서, 하나를 고쳐도 다른 물건의 칼자국은 그대로다.
  const V3 = T3.Vector3, PI = Math.PI;
  let seed = 1, ROOM = 'gosi'; const rnd = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296); // ROOM: 지금 짓는 방 ('gosi' 고시원 · 'dorm' 유학생 기숙사 · 'cabin' 우주선 선실)
  const grp = (p, x, y, z) => { const g = new T3.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const lam = (color, extra) => new T3.MeshLambertMaterial(Object.assign({ color, flatShading: true }, extra || {}));
  const bas = (color, extra) => new T3.MeshBasicMaterial(Object.assign({ color }, extra || {}));
  const NOPICK = () => { }; // 깎은 물건은 누르기 판정에 안 들어간다 (press 가 맡는다)
  function add(p, geo, m, x, y, z) { const o = new T3.Mesh(geo, typeof m === 'number' ? lam(m) : m); o.raycast = NOPICK; o.position.set(x, y, z); p.add(o); return o; } // m: 재질 또는 색
  const box = (p, x, y, z, w, h, d, m) => add(p, new T3.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (p, x, y, z, r0, r1, h, m, n = 12) => add(p, new T3.CylinderGeometry(r0, r1, h, n), m, x, y, z);
  function rod(p, a, b, r, m, n = 8) { // a 에서 b 까지 막대
    const u = new V3(...a), v = new V3(...b), c = u.clone().lerp(v, 0.5), o = cyl(p, c.x, c.y, c.z, r, r, u.distanceTo(v), m, n);
    o.quaternion.setFromUnitVectors(new V3(0, 1, 0), v.sub(u).normalize()); return o;
  }
  const PRESSM = new T3.MeshBasicMaterial({ visible: false });
  function press(p, x, y, z, w, h, d) { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), PRESSM); o.position.set(x, y, z); p.add(o); return o; } // 누르는 자리: 안 보이는 상자 (문고리 가방과 같은 방식)

  // root 아래 조각들을 한 덩어리로: 자리와 색을 정점에 굽는다. hot: 마우스를 올리면 밝아지는 재질 목록. map: 물건 전체에 한 장으로 덮는 그늘 그림(문)
  function merge(root, hot, map) {
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert(), pos = [], col = [], uv = [], parts = [], v = new V3();
    root.traverse(o => {
      if (!o.isMesh || !o.material.isMeshLambertMaterial || o.material.map || o.material.transparent) return;
      const m = inv.clone().multiply(o.matrixWorld), g = o.geometry, ix = g.index, P = g.attributes.position, K = g.attributes.color, c = o.material.color;
      for (let i = 0; i < (ix ? ix.count : P.count); i++) {
        const k = ix ? ix.getX(i) : i; v.fromBufferAttribute(P, k).applyMatrix4(m); pos.push(v.x, v.y, v.z);
        if (map) { if (o.userData.wood || v.z <= 0.074) uv.push(v.x / 0.8, v.y / 2.05); else uv.push(0.013, 0.994); } // 나무만 그늘을 받고 쇠붙이는 그림 구석의 흰 칸을 쓴다
        col.push(K ? K.getX(k) : c.r, K ? K.getY(k) : c.g, K ? K.getZ(k) : c.b);
      }
      parts.push(o);
    });
    for (const o of parts) { o.removeFromParent(); o.geometry.dispose(); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3));
    if (map) g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = lam(0xffffff, { vertexColors: true, map: map || null }); add(root, g, m, 0, 0, 0); if (hot) hot.push(m);
  }

  // ---- 깎는 법 네 가지 ----
  // 널: 앞면을 넓은 삼각면으로, 모서리는 앞·허리·뒤 세 띠로 깎는다. 앞면 점과 옆면 점을 엇갈리게 두어 칼이 깊게 든 곳만 밝은 쐐기로 보인다.
  // cut 모서리를 깎는 폭 · span 면 하나의 크기 · relief 앞면의 울퉁불퉁함 · map 앞면 그늘 그림 · recess 문짝 안쪽 판처럼 가장자리가 어두운 판
  function hewn(parent, x, y, z, w, h, d, color, cut, span, relief, map = null, recess = false) {
    const P = [], C = [], U = [], base = new T3.Color(color), nx = Math.max(2, Math.round(w / span)), ny = Math.max(2, Math.round(h / span));
    function facet(a, b, c, gain = 1, varnish = 0) {
      const light = gain * (0.94 + 0.12 * rnd()); if (a === b || b === c || a === c) return;
      for (const v of [a, b, c]) { const k = light * (v[3] || 1), wear = varnish + (v[4] || 0); P.push(v[0], v[1], v[2]); U.push(0.5 + v[0] / w, 0.5 + v[1] / h); C.push(base.r * k + wear, base.g * k + wear * 0.86, base.b * k + wear * 0.67); } // v[3] 밝기 · v[4] 닳아 드러난 속살
    }
    function patch(a, b, c, e, g, wear) { if (rnd() < 0.5) { facet(a, b, c, g, wear); facet(c, e, a, g, wear * 0.44); } else { facet(a, b, e, g, wear * 0.6); facet(e, b, c, g, wear); } }
    const grid = [], edge = [];
    for (let j = 0; j <= ny; j++) {
      const row = []; grid.push(row);
      for (let i = 0; i <= nx; i++) {
        const ix = i === 0 ? -1 : i === nx ? 1 : 0, iy = j === 0 ? -1 : j === ny ? 1 : 0, corner = ix && iy, chip = rnd() < 0.13 ? 1.4 : 1;
        const ax = w * ((i + (ix ? 0 : (rnd() - 0.5) * 0.58)) / nx - 0.5), ay = h * ((j + (iy ? 0 : (rnd() - 0.5) * 0.58)) / ny - 0.5);
        const sx = ix * cut, sy = iy * cut, lead = corner ? 1.42 : Math.min(1.48, chip * (0.69 + rnd() * 0.6));
        const vx = ix ? ax - sx * lead : ax * (1 - 1.72 * cut / w), vy = iy ? ay - sy * lead : ay * (1 - 1.72 * cut / h);
        const cap = [vx, vy, d / 2 - relief * rnd(), recess && (ix || iy) ? 0.69 : 1], outer = corner ? 0.62 : 0.035;
        const lip = [ax - sx * (outer + rnd() * 0.18), ay - sy * (outer + rnd() * 0.18), d / 2 - cut * (0.62 + 0.31 * rnd()) * chip, chip > 1 ? 1.15 : 1, chip > 1 ? 0.09 : 0.018];
        const waist = [ax - sx * (outer * 0.91 + rnd() * 0.26), ay - sy * (outer * 0.91 + rnd() * 0.26), -d / 2 + cut * (0.35 + rnd() * 0.48), 0.87, 0.003];
        const end = [ax - sx * (outer + 0.31 + rnd() * 0.41), ay - sy * (outer + 0.31 + rnd() * 0.41), -d / 2];
        const ring = [cap, lip, waist, end]; ring.corner = corner; row.push(ring);
      }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) patch(grid[j][i][0], grid[j][i + 1][0], grid[j + 1][i + 1][0], grid[j + 1][i][0], 1, 0);
    const rim = q => { // 둘레를 한 바퀴. 귀퉁이는 두 점으로 나눠 모를 죽인다
      if (!q.corner) { edge.push(q); return; }
      const tx = -Math.sign(q[0][1]) * cut * 0.5, ty = Math.sign(q[0][0]) * cut * 0.5;
      for (const s of [-1, 1]) edge.push(q.map(([u, v, t], k) => k === 0 ? q[0] : [u + s * tx, v + s * ty, t]));
    };
    for (let i = 0; i < nx; i++) rim(grid[0][i]); for (let j = 0; j < ny; j++) rim(grid[j][nx]);
    for (let i = nx; i > 0; i--) rim(grid[ny][i]); for (let j = ny; j > 0; j--) rim(grid[j][0]);
    for (let i = 0; i < edge.length; i++) {
      const a = edge[i], b = edge[(i + 1) % edge.length], len = Math.hypot(b[1][0] - a[1][0], b[1][1] - a[1][1]), n = Math.max(1, Math.ceil(len / (cut * (map ? 2.12 : 2.66))));
      const dx = (b[1][0] - a[1][0]) / len, dy = (b[1][1] - a[1][1]) / len; let prev = a;
      for (let j = 1; j <= n; j++) {
        const t = (j + rnd() * 0.43 - 0.21) / n, chip = rnd() < 0.14;
        const next = j === n ? b : a.map((v, k) => {
          const f = k === 0 || k === 3 ? t : t + (rnd() - 0.5) * 0.47 / n, u = v.slice(0, 3).map((val, m) => val + (b[k][m] - val) * f);
          if (k === 0 && recess) u[3] = 0.69;
          if (k === 1 || k === 2) { const off = cut * (chip ? 0.25 : 0.02 + rnd() * 0.12) * (k === 2 ? 0.57 : 1); u[0] -= off * dy; u[1] += off * dx; u[3] = k === 2 ? 0.89 : chip ? 1.18 : 0.982; u[4] = k === 1 && chip ? 0.127 : 0; u[2] = k === 1 ? d / 2 - cut * (chip ? 1.11 : 0.56 + rnd() * 0.43) : -d / 2 + cut * (0.21 + rnd() * 0.59); }
          return u;
        });
        for (let k = 0; k < 3; k++) patch(prev[k], prev[k + 1], next[k + 1], next[k], [1.09, 0.98, 0.82][k], k === 0 ? (chip ? 0.13 : 0.041 + rnd() * 0.064) : k === 1 ? 0.019 : 0);
        prev = next;
      }
      facet([0, 0, -d / 2], b[3], a[3], 0.74);
    }
    const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); if (map) geo.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); geo.computeVertexNormals();
    const o = add(parent, geo, lam(0xffffff, { vertexColors: true, map }), x, y, z); o.userData.wood = true; return o;
  }
  // 작은 조각(쇠붙이·받침): 앞면과 모서리 두 띠만. b 모서리를 깎는 폭 · rough 면마다 밝기 차이
  function carve(p, x, y, z, w, h, d, color, b, rough = 0.04) {
    const pos = [], col = [], c = new T3.Color(color), nx = Math.max(2, Math.ceil(w / Math.min(0.165, h * 0.9 + 0.046))), ny = Math.max(2, Math.ceil(h / Math.min(0.176, w * 0.9 + 0.046)));
    const tri = (a, e, f, g = 1) => { const k = g * (1 + rough * (rnd() - 0.5) * 2); for (const v of [a, e, f]) { pos.push(...v); col.push(c.r * k, c.g * k, c.b * k); } };
    const rim = [], outer = [], rear = [], rows = [];
    for (let j = 0; j <= ny; j++) {
      const row = [];
      for (let i = 0; i <= nx; i++) {
        const edge = !i || !j || i === nx || j === ny, u = (i / nx - 0.5) * w + (i && i < nx ? (rnd() - 0.5) * w / nx * 0.59 : 0), v = (j / ny - 0.5) * h + (j && j < ny ? (rnd() - 0.5) * h / ny * 0.59 : 0);
        row.push({ a: [u * (1 - 2 * b * (0.46 + rnd() * 0.84) / w), v * (1 - 2 * b * (0.58 + rnd() * 0.74) / h), d / 2 - (edge ? 0.3 : 0.22) * rnd() * b], u, v });
      }
      rows.push(row);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = rows[j][i].a, e = rows[j][i + 1].a, f = rows[j + 1][i + 1].a, g = rows[j + 1][i].a;
      if (rnd() > 0.5) { tri(a, e, f); tri(f, g, a); } else { tri(a, e, g); tri(g, e, f); }
    }
    const put = ({ a, u, v }) => { rim.push(a); outer.push([u * (1 - 0.42 * rnd() * b / w), v * (1 - 0.42 * rnd() * b / h), d / 2 - b * (0.59 + 0.6 * rnd())]); rear.push([u, v, -d / 2]); };
    for (let i = 0; i < nx; i++) put(rows[0][i]); for (let j = 0; j < ny; j++) put(rows[j][nx]);
    for (let i = nx; i > 0; i--) put(rows[ny][i]); for (let j = ny; j > 0; j--) put(rows[j][0]);
    for (let i = 0; i < rim.length; i++) {
      const j = (i + 1) % rim.length;
      for (const [q, o, g] of [[rim, outer, 1.075], [outer, rear, 0.81]]) { tri(q[i], o[i], o[j], g); tri(o[j], q[j], q[i], g); }
      tri([0, 0, -d / 2], rear[j], rear[i], 0.72);
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return add(p, g, lam(0xffffff, { vertexColors: true }), x, y, z);
  }
  const slab = (p, x, y, z, w, h, d, color, b, rough) => { const o = carve(p, x, y, z, w, d, h, color, b, rough); o.rotation.x = -PI / 2; return o; }; // 눕힌 조각 (윗면이 앞면)
  // 얇은 표지와 종이 묶음: 네 귀를 서로 다르게 잘라 앞면과 옆면의 단면을 잇는다. r 귀를 자르는 폭 · bevel 모서리 폭 · wear 닳은 정도
  function leaf(parent, x, y, z, w, h, depth, color, r, bevel, wear = 0) {
    const P = [], K = [], c = new T3.Color(color), edge = [], a = w / 2, b = h / 2, corners = [[a - r, -b], [a, -b + r], [a, b - r], [a - r, b], [-a + r, b], [-a, b - r], [-a, -b + r], [-a + r, -b]];
    function tri(p, q, u, k, scuff = 0) { const gain = k * (p[3] + q[3] + u[3] === 0 ? 0.99 + 0.02 * rnd() : 0.958 + 0.084 * rnd()); for (const v of [p, q, u]) { const light = scuff * v[3]; P.push(v[0], v[1], v[2]); K.push(c.r * gain + light, c.g * gain + light * 0.8, c.b * gain + light * 0.54); } }
    for (let i = 0; i < 8; i++) {
      const [x0, y0] = corners[i], [x1, y1] = corners[(i + 1) % 8], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.034);
      for (let j = 0; j < n; j++) {
        const t = j ? (j + 0.62 * (rnd() - 0.5)) / n : 0, u = x0 + t * (x1 - x0), v = y0 + t * (y1 - y0);
        const nick = (j === 0 || rnd() < 0.14), cut = Math.min(w * 0.15, h * 0.15, bevel * (nick ? 2.2 : 0.62 + rnd())), rub = nick ? 0.62 + 0.38 * rnd() : 0.26 * rnd();
        const point = (k, d) => [u * (1 - k / a), v * (1 - k / b), d, rub];
        edge.push([point(cut, depth * 0.5), point(bevel * 0.28 * rnd(), depth * 0.5 - bevel * (0.45 + 0.52 * rnd())), point(0, -depth * 0.5 + bevel * 0.52), point(cut * 0.81, -depth * 0.5)]);
      }
    }
    const inner = edge.map(([p]) => { const k = 0.69 + 0.1 * rnd() + 0.03 * rnd(); return [p[0] * k, p[1] * k, depth * 0.5, 0]; }); // 한가운데로 면이 몰리지 않게 안쪽에 폭이 다른 접힌 면을 둔다
    for (let i = 0; i < edge.length; i++) {
      const s = edge[i], t = edge[(i + 1) % edge.length], u = inner[i], v = inner[(i + 1) % edge.length];
      tri(u, s[0], t[0], 0.997, wear * 0.48); tri(u, t[0], v, 0.982, wear * 0.29); tri([0, 0, depth * 0.5, 0], u, v, 1, 0); tri([0, 0, -depth * 0.5, 0], t[3], s[3], 0.84);
      for (let k = 0; k < 3; k++) { tri(s[k], s[k + 1], t[k + 1], [1.1, 0.97, 0.8][k], wear); tri(s[k], t[k + 1], t[k], [1.04, 0.9, 0.74][k], wear * 0.72); }
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(K, 3));
    return add(parent, g, lam(0xffffff, { vertexColors: true }), x, y, z);
  }
  const sheet = (...a) => { const o = leaf(...a); o.rotation.x = -PI / 2; return o; }; // 눕힌 표지·종이

  // ---- 미리 칠해 두는 그림 세 장: 책상 위 그늘 · 문 그늘 · 창밖 ----
  function paint(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    let s = 712; fn(c.getContext('2d'), () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296));
    const t = new T3.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  function pool(g, x, y, w, h, c) { // 둥글게 번지는 그늘이나 빛
    g.save(); g.translate(x, y); g.scale(w, h); const l = g.createRadialGradient(0, 0, 0, 0, 0, 1); l.addColorStop(0, c); l.addColorStop(0.6, c.slice(0, 7) + '44'); l.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = l; g.fillRect(-1, -1, 2, 2); g.restore();
  }
  function paperShade(g) { // 문에 붙인 종이의 그림자: 말린 귀 쪽이 넓고 압정 쪽은 좁다
    g.shadowOffsetX = 640; // 화면 밖에 그린 종이의 그림자만 쓴다 (사파리 그림판에는 흐리기 필터가 없다)
    for (const [d, blur, a] of [[0, 2, 0.49], [3, 6, 0.44], [7, 11, 0.43]]) { g.save(); g.shadowBlur = blur * 2; g.shadowColor = `rgba(36,19,6,${a})`; g.translate(d * 0.63 - 640, d); g.beginPath(); g.moveTo(32, 32); g.lineTo(288, 32); g.lineTo(288, 184); g.quadraticCurveTo(287, 223, 260, 224); g.lineTo(32, 224); g.fill(); g.restore(); }
  }
  function deskShade(g) { // 책상 윗면: 흰 바탕에 물건 밑 그늘만 (1 px = 1 mm)
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1620, 620);
    const l = g.createLinearGradient(0, 0, 0, 170); l.addColorStop(0, '#301421bb'); l.addColorStop(1, '#30142100'); g.fillStyle = l; g.fillRect(0, 0, 1620, 175);
    const at = (o, w, h) => [(o.x - S.desk.x) * 1000 + 810, (o.z - S.desk.z) * 1000 + 290, w, h]; // 방 자리 → 그림 자리 (그늘 가운데는 물건보다 2cm 안쪽)
    for (const [x, z, w, h] of [...ROOM === 'gosi' ? [[100, 280, 124, 108]] : ROOM === 'dorm' ? [[152, 260, 142, 138]] : [], [840, 385, 299, 224], at(S.phone, 86, 122), at(S.note, 140, 156), ...ROOM === 'gosi' ? [at(S.cans, 134, 95)] : []]) { pool(g, x + 21, z + 3, w * 1.25, h * 1.19, '#381420cb'); pool(g, x, z, w, h, '#230e15d8'); } // 스탠드 · 노트북 · 폰 · 노트 · 음료 (기숙사는 녹색 독서등 자리, 선실에는 스탠드가 없고, 음료는 고시원에만)
    g.shadowColor = '#250e08bf'; g.shadowBlur = 18; g.fillStyle = '#31181b65'; g.fillRect(650, 249.5, 350, 255); // 노트북 바로 밑
  }
  function doorShade(g) { // 문: 내민 테두리 아래의 얕은 그늘, 종이·손잡이·열쇠구멍·가방 고리 밑 그늘
    g.fillStyle = '#fffaf5'; g.fillRect(0, 0, 512, 1280);
    for (const [y, h] of [[126, 496], [749, 392]]) {
      g.save(); g.beginPath(); g.rect(130, y, 252, h); g.clip(); const band = g.createLinearGradient(130, 0, 382, 0);
      for (const [p, c] of [[0, '#511c0e6a'], [0.075, '#2b0f0900'], [0.93, '#2b0f0900'], [1, '#39150977']]) band.addColorStop(p, c);
      g.fillStyle = band; g.fillRect(130, y, 252, h); g.restore();
    }
    for (const [x, y, w, h] of [[152, 327, 208, 153], [59, 567, 34, 101], [77, 597, 76, 14], [160, 660, 20, 15]]) { g.save(); g.shadowBlur = 6; g.shadowColor = '#492b16ce'; g.shadowOffsetX = 4; g.shadowOffsetY = 5; g.translate(x + w / 2, y + h / 2); if (x === 152) g.rotate(0.019); g.fillStyle = '#7e4d3581'; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
    pool(g, 217, 845, 178, 198, '#392115a8'); // 가방 뒤
    const l = g.createLinearGradient(0, 0, 512, 0); for (const [i, c] of [[0, '#4a240d24'], [0.18, '#55241100'], [0.8, '#65331700'], [1, '#40201447']]) l.addColorStop(i, c);
    g.fillStyle = l; g.fillRect(0, 0, 512, 1280); g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 16); // 흰 칸: 쇠붙이가 쓰는 구석
  }

  // ---- 물건들. 첫 인자는 물건을 놓을 묶음 (원점 = 주석에 적은 곳) ----
  function makeDoor(d, paper, hot) { // 원점: 문틀 왼쪽 아래 구석 (벽 바로 앞). 폭 0.8 · 높이 2.06, 오른쪽 경첩. paper: 다음 시험 이름이 그려지는 종이 (makePaper)
    seed = 4829; const trim = 0xbc895e, brass = 0xf7ca7b, patina = 0x57402f;
    box(d, 0.4, 1.021, 0.023, 0.778, 1.99, 0.005, 0x291913); // 문틈의 어둠
    for (const x of [0.02, 0.78]) hewn(d, x, 1.01, 0.053, 0.04, 2.016, 0.063, trim, 0.009, 0.06, 0.0038); // 문틀
    hewn(d, 0.4, 2.033, 0.044, 0.803, 0.051, 0.08, trim, 0.011, 0.085, 0.0038);
    carve(d, 0.4, 0.012, 0.063, 0.722, 0.022, 0.082, 0x875e44, 0.005); slab(d, 0.4, 0.023, 0.06, 0.716, 0.004, 0.048, 0xc49062, 0.001); // 문턱
    box(d, 0.4, 1.014, 0.036, 0.709, 1.968, 0.018, 0x885435); // 문짝
    for (const x of [0.106, 0.694]) hewn(d, x, 1.012, 0.054, 0.119, 1.96, 0.031, 0xae714e, 0.012, 0.079, 0.004);
    for (const [y, h] of [[1.945, 0.101], [0.955, 0.098], [0.109, 0.147]]) hewn(d, 0.4, y, 0.054, 0.477, h, 0.031, 0xb0754d, 0.012, 0.076, 0.004);
    for (const [y, h] of [[1.45, 0.89], [0.541, 0.724]]) { // 안쪽 판 둘과 둘레에 댄 두꺼운 나무
      hewn(d, 0.4, y, 0.054, 0.47, h, 0.032, 0xc18b64, 0.012, 0.099, 0.005, null, true);
      for (const k of [-1, 1]) { hewn(d, 0.4 + k * 0.218, y, 0.071, 0.047, h, 0.036, 0xc68a58, 0.01, 0.05, 0.0032); hewn(d, 0.4, y + k * (h / 2 - 0.022), 0.071, 0.397, 0.048, 0.036, 0xc58a5d, 0.01, 0.05, 0.0032); }
    }
    seed = 3127519612; // 쇠붙이
    for (const y of [0.227, 1.02, 1.805]) { carve(d, 0.753, y, 0.078, 0.032, 0.092, 0.007, patina, 0.002); for (let i = -1; i <= 1; i++) cyl(d, 0.755, y + 0.032 * i, 0.087, 0.009, 0.009, 0.03, i ? brass : patina, 8); } // 경첩 셋
    const pin = (x, y, z, r, h, m) => rod(d, [x, y, z], [x, y, z + h], r, m, 10);
    carve(d, 0.117, 1.065, 0.074, 0.057, 0.165, 0.012, patina, 0.005); carve(d, 0.117, 1.065, 0.079, 0.048, 0.156, 0.006, brass, 0.002); // 손잡이 판, 나사, 열쇠구멍
    for (const y of [0.995, 1.134]) pin(0.117, y, 0.082, 0.003, 0.0016, patina);
    pin(0.117, 1.026, 0.082, 0.014, 0.004, patina); pin(0.117, 1.026, 0.086, 0.01, 0.003, brass); box(d, 0.117, 1.026, 0.09, 0.014, 0.002, 0.002, 0x241d1b);
    pin(0.117, 1.099, 0.082, 0.023, 0.007, patina); pin(0.117, 1.099, 0.089, 0.018, 0.033, brass); // 레버
    carve(d, 0.173, 1.099, 0.125, 0.135, 0.026, 0.026, brass, 0.004); carve(d, 0.182, 1.099, 0.126, 0.094, 0.028, 0.028, 0x845239, 0.004);
    pin(0.262, 1.003, 0.069, 0.019, 0.012, patina); pin(0.262, 1.003, 0.081, 0.008, 0.071, brass); rod(d, [0.262, 1.003, 0.151], [0.262, 0.982, 0.165], 0.008, brass); cyl(d, 0.262, 0.997, 0.17, 0.01, 0.007, 0.033, brass, 8); // 가방 고리
    merge(d, hot, paint(512, 1280, doorShade));
    d.add(paper); paper.position.set(0.4, 1.405, 0.072); paper.rotation.set(0, 0, -0.019); makePaper(paper);
  }
  function makePaper(p) { // 원점: 종이 한가운데, 0.33 × 0.2475. p: 게임이 시험 이름을 그려 주는 판. 자리는 그 그림과 같은 128×96 눈금(u 오른쪽, v 아래)
    const FOLD = 56, us = [0, 14, 36, 54, 56, 59, 76, 101, 110, 117, 122, 128], vs = [0, 23, 63, 68, 70, 78, 84, 89, 93, 96], P = [], U = [], K = [], E = [];
    const at = (u, v) => { // 가운데 접힌 자국, 아래로 갈수록 문에서 뜨는 종이, 말려 올라간 오른쪽 아래 귀
      const curl = Math.max(0, (u + v - 189) / 35) ** 2, ridge = 1 - Math.min(1, Math.abs(u - FOLD) / 20);
      return [(u - 64) * 0.33 / 128 - 0.012 * curl, (48 - v) * 0.2475 / 96 + 0.014 * curl, 0.0005 + 0.003 * ridge + 0.004 * (v / 96) ** 2 + 0.028 * curl + 0.002 * Math.max(0, (v - u - 62) / 34) ** 2];
    };
    const left = ([u, v]) => 209 - u - v, cut = (a, b) => { const t = left(a) / (left(a) - left(b)); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; }; // 접힌 귀 바깥은 잘라내 문이 비친다
    function tri(a, b, c, k) {
      const q = []; for (const [m, n] of [[a, b], [b, c], [c, a]]) { if (left(m) >= 0) q.push(m); if (left(m) * left(n) < 0) q.push(cut(m, n)); }
      for (let i = 2; i < q.length; i++) for (const [u, v] of [q[0], q[i - 1], q[i]]) { P.push(...at(u, v)); U.push(u / 128, 1 - v / 96); K.push(k, k, k); }
    }
    for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) {
      const l = us[i - 1], t = vs[j - 1], r = us[i], b = vs[j], k = (i === 4 ? 0.984 : i === 5 ? 1.04 : 1) * (j === 4 ? 0.94 : 1); // 접힌 자국 양옆만 밝기가 다르다
      tri([l, t], [l, b], [r, t], k); tri([r, t], [l, b], [r, b], k * 0.998);
    }
    const geo = new T3.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['color', K, 3], ['uv', U, 2]]) geo.setAttribute(n, new T3.Float32BufferAttribute(a, k));
    geo.computeVertexNormals(); setPlane(p, geo); Object.assign(p.material, { vertexColors: true, flatShading: true, emissiveMap: p.material.map, needsUpdate: true }); p.material.color.multiplyScalar(1.3);
    // 접힌 귀의 그늘과 밝은 뒷면, 종이 두께
    const flat = (a, m) => { const f = new T3.BufferGeometry(); f.setAttribute('position', new T3.Float32BufferAttribute(a, 3)); add(p, f, m, 0, 0, 0); };
    const ear = (...a) => a.flatMap(([u, v, d]) => { const q = at(u, v); q[2] += d; return q; });
    flat(ear([128, 81, 0], [113, 96, 0], [113, 81, 0.004]), bas(0x402411, { side: T3.DoubleSide, transparent: true, opacity: 0.38 })); flat(ear([128, 81, 0], [113, 96, 0], [114.5, 82, 0.008]), bas(0xe4d2b1, { side: T3.DoubleSide }));
    const rim = (a, b) => { if (left(a) <= 0 && left(b) <= 0) return; if (left(b) < 0) b = cut(a, b); const m = at(...a), n = at(...b), back = ([x, y, z]) => [x, y, z - 0.00155]; E.push(...m, ...n, ...back(m), ...back(m), ...n, ...back(n)); };
    for (const v of [0, 96]) for (let i = 1; i < us.length; i++) rim([us[i - 1], v], [us[i], v]);
    for (const u of [0, 128]) for (let j = 1; j < vs.length; j++) rim([u, vs[j - 1]], [u, vs[j]]);
    flat(E, bas(0xb09876, { side: T3.DoubleSide }));
    add(p, new T3.PlaneGeometry(0.4125, 0.33), bas(0xffffff, { map: paint(320, 256, paperShade), transparent: true, depthWrite: false }), 0, 0, -0.001); // 문에 드리운 그림자
    const tack = grp(p, ...at(117, 10)); for (const [r, h, z, c] of [[0.01, 0.002, 0.001, 0x562f1b], [0.0086, 0.007, 0.005, 0xbd4b36], [0.0055, 0.002, 0.009, 0xbd4b36]]) cyl(tack, 0, 0, z, r * 0.86, r, h, c, 9).rotation.x = PI / 2; // 빨간 압정
    merge(tack);
  }
  function makeDesk(d) { // 원점: 윗면 한가운데. 폭 1.62 · 깊이 0.62 · 높이 0.76
    seed = 179307981;
    for (const x of [-0.78, 0.78]) hewn(d, x, -0.399, 0, 0.592, 0.718, 0.049, 0x935f40, 0.012, 0.084, 0.004).rotation.y = PI / 2; // 옆판
    hewn(d, 0, -0.247, -0.276, 1.52, 0.395, 0.025, 0x724833, 0.007, 0.126, 0.003); hewn(d, 0, -0.085, 0.255, 1.52, 0.083, 0.029, 0x825438, 0.01, 0.09, 0.004); // 뒤판 · 앞 가로대
    hewn(d, 0, -0.0235, 0, 1.62, 0.62, 0.047, 0xba8055, 0.014, 0.08, 0.0029, paint(1620, 620, deskShade)).rotation.x = -PI / 2; // 윗면
    merge(d);
  }
  function makePhone(p, hot) { // 원점: 바닥 한가운데. 길이 0.15
    seed = 2896554387;
    hewn(p, 0, 0.011, 0, 0.087, 0.15, 0.022, 0x46424c, 0.0056, 0.02, 0.00075).rotation.x = -PI / 2;
    slab(p, 0.001, 0.0221, 0.061, 0.018, 0.002, 0.004, 0x958878, 0.0007); box(p, 0.001, 0.0224, -0.071, 0.014, 0.0015, 0.002, 0x766553); // 아래 단추 · 위 수화기 구멍
    for (const z of [-0.036, -0.012]) carve(p, -0.043, 0.012, z, 0.004, 0.004, 0.015, 0xa78b62, 0.0008); // 옆 단추
    merge(p, hot);
  }
  function makeNotebook(n, hot) { // 원점: 게임의 노트 축. 두꺼운 초록 표지 사이에 조금씩 벌어진 속지 다섯 묶음, 왼쪽에 고리 여덟
    seed = 89131;
    sheet(n, 0, 0.00145, 0, 0.15, 0.2, 0.0029, 0x244336, 0.005, 0.0012, 0.12); // 뒤표지
    const paper = [0xd9bd91, 0xf2e2c2, 0xdfc69c, 0xefddb5, 0xffedcc];
    for (let i = 0; i < 5; i++) { const g = grp(n, -0.064, 0.00367 + 0.00169 * i, 0); g.rotation.z = 0.005 * i; g.rotation.y = (i - 2) * 0.008; sheet(g, 0.064 + (0.0015 * rnd()), 0, (rnd() - 0.5) * 0.002, 0.143 + rnd() * 0.003, 0.1935 + rnd() * 0.002, 0.00165, paper[i], 0.002, 0.00044); }
    const lid = grp(n, -0.064, 0.01288, 0); lid.rotation.z = 0.025; // 앞표지, 제본 쪽의 접힌 홈
    sheet(lid, 0.064, 0, 0, 0.15, 0.2, 0.0037, 0x37634a, 0.0075, 0.0018, 0.29); sheet(lid, 0.0024, 0.00168, 0, 0.018, 0.196, 0.00135, 0x244838, 0.003, 0.00055, 0.13);
    box(lid, 0.013, 0.00188, 0, 0.0014, 0.00036, 0.192, 0x193c2f); box(lid, 0.0143, 0.0019, 0, 0.0012, 0.00028, 0.189, 0x547c55);
    const slip = grp(lid, 0.073, 0.0024, -0.025); slip.rotation.y = -0.038; // 종이 이름표
    sheet(slip, 0, -0.00018, 0, 0.081, 0.045, 0.00072, 0xd9be8b, 0.003, 0.00025); sheet(slip, -0.00055, 0.00037, -0.0007, 0.079, 0.043, 0.00073, 0xffefcd, 0.0026, 0.00029, 0.025);
    box(slip, -0.003, 0.00086, -0.006, 0.051, 0.00024, 0.0031, 0x39423a); box(slip, -0.01, 0.00086, 0.005, 0.037, 0.00024, 0.0024, 0x535247);
    for (let i = 0; i < 8; i++) { const z = -0.084 + i * 0.024; cyl(lid, 0.001, 0.0024, z, 0.0036, 0.0038, 0.0009, 0xb39d64, 8); cyl(lid, 0.001, 0.00295, z, 0.0025, 0.0025, 0.0005, 0x17201d, 8); const ring = add(n, new T3.TorusGeometry(0.0104, 0.00162, 6, 12), 0xb9b4ac, -0.0724, 0.009, z); ring.scale.y = 1.015; ring.rotation.y = 0.105 + 0.026 * (rnd() - 0.5); }
    merge(n, hot);
  }
  function makeShelf(r) { // 원점: 선반 윗면 한가운데 (TV·책·장비가 놓이는 높이 그대로). 폭 1.62, 오른쪽 옆판과 벽 받침 둘
    seed = 2955051853;
    hewn(r, 0, -0.017, 0, 1.62, 0.26, 0.034, 0xc58d60, 0.011, 0.065, 0.0032).rotation.x = PI / 2;
    hewn(r, 0.79, -0.124, 0, 0.256, 0.183, 0.035, 0xb5794a, 0.011, 0.065, 0.004).rotation.y = -PI / 2; hewn(r, 0.79, -0.124, 0.123, 0.036, 0.187, 0.018, 0xb97f50, 0.006, 0.038, 0.002); // 옆판과 마구리
    hewn(r, 0.791, -0.201, 0.002, 0.247, 0.021, 0.035, 0x9b5e38, 0.006, 0.049, 0.002).rotation.y = -PI / 2; for (const y of [-0.063, -0.19]) rod(r, [0.79, y, 0.132], [0.79, y, 0.134], 0.0045, 0x73432a, 7); // 나무못
    for (const x of [-0.749, 0.139]) { // 벽 받침과 빗장: 책 왼쪽에 하나, 일정표와 창틀 사이에 하나
      hewn(r, x, -0.1, -0.11, 0.046, 0.136, 0.037, 0x9e673f, 0.006, 0.038, 0.0027); hewn(r, x, -0.049, -0.014, 0.046, 0.218, 0.031, 0xab7349, 0.006, 0.045, 0.0026).rotation.x = PI / 2;
      hewn(r, x, -0.103, -0.036, 0.03, 0.145, 0.028, 0x9c633e, 0.006, 0.039, 0.002).rotation.x = 0.92; rod(r, [x, -0.153, -0.092], [x, -0.153, -0.089], 0.004, 0x523c2b, 8);
    }
    merge(r);
  }
  function makeShelfBooks(st) { // 원점: 선반 윗면 높이의 방 가운데. 다섯 권: [x, 책등 폭, 앞뒤 깊이, 높이, 기울기, 색]
    seed = 2933409615;
    [[-1.2, 0.036, 0.179, 0.221, 0.041, 0xb74a3a], [-1.158, 0.033, 0.163, 0.245, 0.036, 0x476b96], [-1.116, 0.038, 0.186, 0.258, 0.016, 0xc59638], [-1.074, 0.032, 0.167, 0.217, -0.004, 0x497653], [-1.032, 0.035, 0.176, 0.237, -0.045, 0xca7263]].forEach(([x, w, d, h, tilt, color], i) => {
      const b = grp(st, x, Math.abs(Math.sin(tilt)) * w / 2, -0.577 + [-0.017, 0.007, -0.003, 0.011, -0.005][i]); b.rotation.z = tilt;
      for (const side of [-1, 1]) leaf(b, side * (w - 0.0036) / 2, h / 2, 0, d, h, 0.0036, color, 0.005, 0.0015, 0.18).rotation.y = side * PI / 2; // 앞뒤 표지
      if (i === 4) leaf(b, w / 2 + 0.0001, h / 2, d * 0.5 - 0.017, 0.003, h - 0.009, 0.00065, 0x934946, 0.001, 0.00025).rotation.y = PI / 2; // 맨 오른쪽 책: 옆으로 보이는 표지의 접힌 홈
      leaf(b, 0, h / 2, -0.0006, w - 0.0067, h - 0.009, d - 0.009, [0xdfc194, 0xf1d7a0, 0xdbb986, 0xedcf9d, 0xe3bc8d][i], 0.003, 0.002, 0.03); // 속지
      for (const f of [-0.27, -0.1, 0.18, 0.27]) { box(b, w * f, h / 2, -d / 2 + 0.0037, 0.0012, h - 0.012, 0.0006, 0xb48e68); box(b, w * f, h - 0.0044, 0, 0.001, 0.0005, d - 0.013, 0xba996a); }
      hewn(b, 0, h / 2, d / 2 - 0.005, w + 0.0008, h, 0.014, color, 0.005, 0.026, 0.0012); // 책등, 띠, 아래 종이 표딱지
      for (const y of (i % 2 ? [0.018, h - 0.021, h - 0.033] : [0.012, 0.028, h - 0.016])) leaf(b, 0, y, d / 2 + 0.002, w * 0.8, i % 2 ? 0.005 : 0.0035, 0.0025, i % 2 ? 0xd9c59c : 0xd4ab68, 0.001, 0.0008, 0.035);
      const tab = grp(b, 0, [0.065, 0.058, 0.093, 0.053, 0.072][i], d / 2 + 0.0022); tab.rotation.z = (i - 2) * 0.023;
      leaf(tab, 0, 0, 0, w * 0.79, i === 2 ? 0.051 : 0.036, 0.002, i === 2 ? 0x834834 : 0xf0dbaf, 0.002, 0.0008);
      for (const y of [-0.005, 0.004]) box(tab, 0, y, 0.0012, w * (y < 0 ? 0.36 : 0.51), 0.0026, 0.0005, i === 2 ? 0xe9c590 : 0x774f3c);
    });
    merge(st);
  }

  // ---------- 유학생 기숙사 · 우주선 선실 (12-18 고른 2차 견본 기숙사와 '선실 가'. 창밖은 사진: 기숙사 = 창 앞 큰 나무와 가로등, 선실 = 밤의 지구) ----------
  // 벽·천장·걸레받이·TV 받침·창틀·문을 여기서 깎는다(견본 away/room.js 숫자 그대로). 기숙사는 펠트 삼각기와 녹색 독서등, 선실은 벽 기둥과 등·손잡이. 책상·노트북·일정표·TV·폰·노트·택배·우편은 고시원과 같은 코드
  // 예전 상자 방(판자 벽·창 그림, 선실의 늑골·배관·사물함·비상 수칙 판·바닥 조명 띠)은 통째로 감춘다. 예전 문은 감춘 채 누르는 자리로만 남는다
  const EARTH = DIR + 'earth.jpg?v=e2', EARTH_K = 0xffffff; // 창밖 사진 (기준 그림에서 창 안쪽만 원근을 풀어 자른 것, 320×236 = 게임이 그리는 유리판 폭의 1.25배) · 밝기
  const ALLEY = DIR + 'alley.jpg?v=a1'; // 고시원 창밖 사진 (12-18 '이대로 넣기': 골목 건너 빌라 벽돌 벽·전봇대·가로등. 창살 밑은 옆 풍경을 접어 이었다, 650×620 = 방 화면 판 폭의 4배)
  const TREE = DIR + 'tree.jpg?v=t1'; // 기숙사 창밖 사진 (12-18 '다': 창 바로 앞 큰 나무와 창 높이의 가로등, 잎 사이로 맞은편 기숙사 창과 자전거)
  function windowPhoto(m, url, wait, k = 0xffffff, mip = false) { // 창 유리에 사진을 붙인다. 오기 전엔 wait 색. mip: 큰 그림을 밉맵으로 (가까이서도 보이는 창). 재질을 잡아 두므로 그사이 이사해도 새 방 창에 붙지 않는다
    m.map = null; m.color.setHex(wait); m.needsUpdate = true;
    new T3.TextureLoader().load(url, t => { if (!mip) { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; } m.map = t; m.color.setHex(k); m.needsUpdate = true; }); // 밉맵을 쓰면 작은 단계가 섞여 흐려진다: 화면 크기에 맞춘 그림을 그대로
  }
  function farView(m) { // 창밖 먼 풍경 유리: 밉맵 단계를 반 칸 당겨 방 화면에서도 또렷하게 · 알파 0.25 표시 → world3d.js 뒤처리가 이 유리에는 구석 그늘(창살 둘레 어둠과 그 잔무늬)을 얹지 않는다
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n\tdiffuseColor *= texture2D( map, vMapUv, -0.5 );\n#endif').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.a = 0.25;'); };
  }
  function bevelRing(p, w, h, b, cut, z, depth, color) { // 모서리를 깎은 팔각 테: 폭 w · 높이 h · 테 두께 b · 귀 cut, 앞뒤 z ~ z+depth
    const outline = (inset, d) => { const a = w / 2 - inset, t = h / 2 - inset, c = cut - inset * 0.57; return [[-a + c, -t, d], [a - c, -t, d], [a, -t + c, d], [a, t - c, d], [a - c, t, d], [-a + c, t, d], [-a, t - c, d], [-a, -t + c, d]]; };
    const pts = [], colors = [], tone = new T3.Color(color);
    const loops = [outline(0, z), outline(0.009, z + depth - 0.008), outline(0.019, z + depth), outline(b - 0.009, z + depth), outline(b, z + depth - 0.012), outline(b, z)];
    const tri = (a, u, v, k) => { for (const q of [a, u, v]) { pts.push(...q); colors.push(tone.r * k, tone.g * k, tone.b * k); } };
    for (let k = 0; k < loops.length - 1; k++) for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, a = loops[k], b2 = loops[k + 1], l = [0.7, 1.12, 1, 0.86, 0.48][k];
      const n = Math.ceil(new V3(...a[i]).distanceTo(new V3(...a[j])) / 0.064), at = (arr, t) => arr[i].map((v, m) => v * (1 - t) + arr[j][m] * t);
      let left = a[i], right = b2[i];
      for (let s = 1; s <= n; s++) {
        const x = at(a, s / n), y = at(b2, s / n);
        if (s < n) { x[2] += 0.002 * (rnd() - 0.5); y[2] += 0.002 * (rnd() - 0.5); }
        tri(left, x, right, l * (0.92 + 0.16 * rnd())); tri(x, y, right, l * (0.92 + 0.16 * rnd())); left = x; right = y;
      }
    }
    const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(pts, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(colors, 3));
    add(p, geo, lam(0xffffff, { vertexColors: true }), 0, 0, 0);
  }
  const awayWall = space => (g, r) => { // 뒷벽: 위가 밝은 판(기숙사 = 베이지 벽지 줄무늬와 초록 징두리, 선실 = 푸른 철판과 세로 이음매 넷), 창 둘레 빛, 가구 뒤 그늘, 잔 얼룩
    const rect = (c, ...v) => { g.fillStyle = c; g.fillRect(...v); };
    const l = g.createLinearGradient(0, 310, 0, 825); l.addColorStop(0, space ? '#9daebb' : '#d7bb92'); l.addColorStop(0.8, space ? '#72899a' : '#dfcaa6'); l.addColorStop(1, space ? '#506174' : '#987255'); rect(l, 0, 0, 1250, 1200);
    if (space) for (let i = 0; i < 4; i++) { rect('#344553', 70 + i * 220, 0, 3, 1200); rect('#e9f3f993', 73 + i * 220, 0, 2, 1200); }
    else { for (let i = 0; i < 1250; i += 15) rect('#8b522510', i, 0, 2, 1200); rect('#49605c', 0, 700, 1250, 500); }
    pool(g, 655, 616, 262, 219, space ? '#9be6ffcb' : '#ffc88a95');
    for (const [x, y, w, h] of [[255, 645, 368, 254], [641, 625, 309, 266], [1048, 730, 414, 1060], [712, 478, 300, 24]]) { g.shadowColor = '#17111ae0'; g.shadowBlur = 25; g.shadowOffsetY = 9; rect('#211a2450', x - w / 2, y - h / 2, w, h); }
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    for (let i = 0; i < 9000; i++) rect('#ffe5cd0d', r() * 1250, r() * 1200, 1 + r() * 6, 1 + r() * 5);
  };
  function buildAway(H, sc, A, space) {
    const mix = (d, c) => space ? c : d, timber = mix(0xb3784e, 0x647d8b), dark = mix(0x724731, 0x27394b), ivory = mix(0xe2c991, 0xc6d0cd), metal = mix(0xd3a562, 0xe69149);
    const wood = grp(sc, 0, 0, 0), pin = (p, x, y, z, r, c) => rod(p, [x, y, z], [x, y, z + 0.005], r, c, 8), hide = o => o.children.forEach(c => { c.visible = false; });
    seed = 52861;
    // ---- 예전 상자 묶음은 감추고 불빛을 맞춘다. 천장·걸레받이·뒷벽 그림은 새로 ----
    for (const o of sc.children) {
      if (o.isMesh && o.geometry.attributes.color && !o.geometry.index) o.visible = false;
      if (o.isPointLight && o.distance === 3) o.intensity = 0;
      if (o.isPointLight && o.distance === 5) { o.intensity = 1.45; o.color.setHex(mix(0xfff2de, 0xfff3dd)); }
      if (o.isAmbientLight) { o.color.setHex(mix(0xffebd7, 0xe4edff)); o.intensity = mix(0.96, 1.39); }
    }
    box(wood, 0, 2.4, 0.75, 2.5, 0.04, 2.9, ivory); box(wood, 0, 0.041, -0.683, 2.5, 0.082, 0.033, dark);
    sc.children.find(o => o.material === H.wallM && o.position.z < -0.695).material = lam(0xffffff, { map: paint(1250, 1200, awayWall(space)) });
    H.wallM.color.setHex(mix(0xe5caa7, 0xb8c2cb));
    A.lamp.intensity = mix(0.225, 0.176); A.lamp.position.set(-0.98, 1.036, -0.303); if (space) A.lamp.color.setHex(0x88dcff);
    // ---- 긴 선반 대신 TV 바로 밑 받침 ----
    hewn(wood, 0.123, 1.455, -0.563, 0.54, 0.263, 0.04, timber, 0.01, 0.057, 0.003).rotation.x = PI / 2;
    for (const x of [-0.08, 0.326]) { carve(wood, x, 1.418, -0.537, 0.046, 0.038, 0.133, dark, 0.005); carve(wood, x, 1.42, -0.467, 0.047, 0.019, 0.012, metal, 0.003); }
    const door = H.pickables.find(p => p.userData.action === 'go');
    H.bots.forEach(hide);
    const aperture = grp(wood, 0.033, 1.157, -0.699), glass = sc.children.find(o => o.material === H.winMat);
    if (space) {
      // ---- 팔각 창: 바깥 상아색 테와 안쪽 남색 테, 나사, 주황 띠. 유리 자리에 밤의 지구 ----
      const oct = new T3.Shape(), gw = 0.574, gh = 0.424, ga = 0.099;
      oct.moveTo(-gw / 2 + ga, -gh / 2); for (const [x, y] of [[gw / 2 - ga, -gh / 2], [gw / 2, -gh / 2 + ga], [gw / 2, gh / 2 - ga], [gw / 2 - ga, gh / 2], [-gw / 2 + ga, gh / 2], [-gw / 2, gh / 2 - ga], [-gw / 2, -gh / 2 + ga]]) oct.lineTo(x, y);
      const og = new T3.ShapeGeometry(oct), uv = og.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) / gw, 0.5 + uv.getY(i) / gh);
      setPlane(glass, og); aperture.add(glass); glass.position.set(0, 0, 0.004); glass.rotation.set(0, 0, 0);
      windowPhoto(H.winMat, EARTH, 0x05070c, EARTH_K); // 사진이 오기 전엔 검은 우주
      bevelRing(aperture, 0.693, 0.544, 0.062, 0.142, 0.002, 0.066, ivory);
      bevelRing(aperture, 0.592, 0.445, 0.036, 0.111, 0.003, 0.046, dark);
      for (const x of [-1, 1]) for (const y of [-1, 1]) { pin(aperture, x * 0.235, y * 0.241, 0.069, 0.009, dark); pin(aperture, x * 0.314, y * 0.094, 0.069, 0.009, dark); }
      for (const y of [-0.242, 0.242]) carve(aperture, 0, y, 0.071, 0.115, 0.02, 0.009, metal, 0.003);
    } else {
      // ---- 나무 창: 두꺼운 테와 안쪽 홈, 세로 창살 둘, 깊은 창턱. 유리 자리에 창 앞 큰 나무와 가로등 사진 (테 뒤까지 덮는 판) ----
      setPlane(glass, new T3.PlaneGeometry(0.552, 0.416)); aperture.add(glass); glass.position.set(0, 0, 0.005); glass.rotation.set(0, 0, 0);
      windowPhoto(H.winMat, TREE, 0x1c2418, 0xffffff, true); farView(H.winMat); // 사진이 오기 전엔 어두운 잎 색
      for (const side of [-1, 1]) {
        hewn(aperture, 0.288 * side, 0, 0.034, 0.054, 0.489, 0.062, timber, 0.011, 0.057, 0.004);
        hewn(aperture, 0, 0.22 * side, 0.033, 0.552, 0.049, 0.06, timber, 0.009, 0.054, 0.003);
        carve(aperture, 0.26 * side, 0, 0.029, 0.018, 0.397, 0.046, dark, 0.004);
        carve(aperture, 0, 0.192 * side, 0.029, 0.518, 0.016, 0.046, dark, 0.003);
        carve(aperture, 0.166 * side, 0, 0.022, 0.011, 0.376, 0.023, dark, 0.003);
      }
      hewn(aperture, 0, -0.243, 0.066, 0.657, 0.041, 0.132, timber, 0.009, 0.06, 0.003);
    }
    // ---- 문: 기숙사는 녹색 판문(위아래 판 둘·경첩), 선실은 팔각 테를 두른 철문(경첩 띠·주황 손잡이). 가방 고리. 게임이 그리는 '다음 시험' 종이를 붙인다. 예전 문은 감춘 채 누르는 자리로 ----
    const oldPaper = door.children.find(o => o.material && o.material.map === H.sign.t);
    hide(door); window.HUB_CARVE.paper = true;
    const paper = add(door, new T3.PlaneGeometry(0.36, 0.27), oldPaper.material, 0, 0, 0), entry = grp(door, 0, -1.03, -0.029);
    hewn(entry, 0, 1, 0.029, 0.775, 1.999, 0.041, dark, 0.008, 0.159, 0.002);
    for (const x of [-0.38, 0.38]) hewn(entry, x, 1.01, 0.044, 0.054, 2.016, 0.079, timber, 0.011, 0.09, 0.003);
    hewn(entry, 0, 2.027, 0.048, 0.811, 0.052, 0.08, timber, 0.011, 0.095, 0.004);
    hewn(entry, 0, 1.01, 0.055, 0.68, 1.961, 0.019, mix(0x56706a, 0x8295a1), 0.007, 0.118, 0.002);
    if (space) {
      bevelRing(grp(entry, 0, 1.03, 0), 0.74, 1.993, 0.061, 0.165, 0.016, 0.067, 0x354456);
      bevelRing(grp(entry, 0, 1.03, 0), 0.644, 1.898, 0.04, 0.134, 0.046, 0.03, ivory);
      for (const x of [-0.248, 0.248]) { hewn(entry, x, 1.38, 0.07, 0.031, 0.728, 0.018, timber, 0.005, 0.08, 0.002); for (const y of [1.1, 1.691]) pin(entry, x, y, 0.078, 0.007, dark); }
      for (const y of [0.93, 1.755]) carve(entry, 0, y, 0.071, 0.475, 0.034, 0.016, metal, 0.005);
      for (const x of [-0.33, 0.33]) for (const y of [0.52, 1.06, 1.6]) { carve(entry, x, y, 0.083, 0.098, 0.086, 0.052, ivory, 0.01); pin(entry, x, y, 0.11, 0.009, dark); }
    } else {
      for (const y of [1.464, 0.51]) {
        hewn(entry, 0, y, 0.067, 0.49, 0.725, 0.012, 0x455f5a, 0.005, 0.11, 0.001, null, true);
        for (const q of [-1, 1]) { hewn(entry, q * 0.252, y, 0.075, 0.035, 0.776, 0.038, 0x809184, 0.007, 0.065, 0.002); hewn(entry, 0, y + q * 0.369, 0.075, 0.48, 0.037, 0.038, 0x809184, 0.007, 0.077, 0.002); }
      }
      for (const y of [1.6, 0.54]) carve(entry, 0.35, y, 0.078, 0.024, 0.119, 0.023, metal, 0.003);
    }
    const hook = mix(0xe2ad62, 0xd98036);
    carve(entry, -0.294, 1.05, 0.079, 0.065, 0.18, 0.018, dark, 0.006);
    rod(entry, [-0.3, 1, 0.089], [-0.3, 1, 0.127], 0.013, hook, 10); rod(entry, [-0.3, 1, 0.126], [-0.3, 0.983, 0.136], 0.013, hook, 10); rod(entry, [-0.294, 1.09, 0.083], [-0.294, 1.09, 0.143], 0.021, hook, 10);
    carve(entry, -0.235, 1.089, 0.146, 0.156, 0.033, 0.028, hook, 0.006); if (space) carve(entry, -0.218, 1.09, 0.161, 0.105, 0.022, 0.006, dark, 0.002);
    merge(entry, H.hot.go);
    entry.add(paper); paper.position.set(0.05, 1.38, mix(0.0745, 0.067)); paper.rotation.z = -0.019; makePaper(paper);
    if (space) {
      // ---- 벽 기둥 셋, 일정표 위아래 매립등, 왼쪽 벽 손잡이 ----
      for (const x of [-1.175, -0.323, 0.389]) { hewn(wood, x, 1.2, -0.667, 0.056, 2.4, 0.06, timber, 0.009, 0.085, 0.002); carve(wood, x, 1.16, -0.634, 0.027, 0.734, 0.016, dark, 0.004); }
      for (const y of [1.49, 0.817]) { hewn(wood, -0.741, y, -0.662, 0.77, 0.081, 0.06, dark, 0.011, 0.092, 0.004); add(wood, new T3.BoxGeometry(0.625, 0.025, 0.014), bas(0xc0f3ff), -0.741, y, -0.628); }
      // 선반 장비(시험이 열릴수록 저절로 생기는 작은 장비 열 개, 모델은 그대로)는 긴 선반이 없으니 위 매립등 등받이 위에 같은 간격 한 줄로. 고시원 선반 자리(1.475)에 두면 등 앞 허공·기둥 위에 뜬다
      ['glasscase', 'gazefix', 'eyedrop', 'calccover', 'screenfilm', 'taste', 'candle', 'clone', 'humanmod', 'offbeat'].forEach((id, i) => { const o = H.gear[id]; if (!o) return; o.position.set(-0.894 + i * 0.034, 1.531, i % 2 ? -0.652 : -0.668); if (id === 'calccover') o.rotation.y = Math.PI / 2; }); // 덮개는 옆으로 눕혀 6 cm 등받이에 올린다
      for (const y of [0.938, 1.302]) { carve(wood, -1.17, y, -0.626, 0.076, 0.086, 0.024, dark, 0.006); rod(wood, [-1.17, y, -0.63], [-1.17, y, -0.536], 0.022, metal); rod(wood, [-1.17, y, -0.536], [-1.17, y + (y < 1 ? 0.028 : -0.028), -0.504], 0.021, metal); }
      rod(wood, [-1.17, 0.957, -0.504], [-1.17, 1.282, -0.504], 0.02, metal, 9);
      for (const y of [0.981, 1.252]) cyl(wood, -1.17, y, -0.504, 0.023, 0.023, 0.02, dark, 9);
    } else {
      // ---- 벽에 핀으로 고정한 두 겹 펠트 삼각기 (글자·학교 표식 없음) ----
      const flag = grp(wood, -1.07, 1.593, -0.686); flag.rotation.z = -0.06;
      const felt = (coords, c) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(coords.flat(), 3)); add(flag, g, lam(c), 0, 0, 0); };
      for (const [x, h, z, c] of [[0, 0.122, 0, 0xe3bb70], [0.006, 0.109, 0.005, 0x324867]]) { const end = x ? 0.475 : 0.52, m = [0.133, -0.005, z + 0.012], a = [x, h, z], b = [x, -h, z], e = [end, 0, z]; felt([a, b, m, a, m, e, b, e, m], c); }
      for (const x of [0.083, 0.112]) { const y = (0.475 - x) * 0.23, a = [x, -y, 0.014], b = [x + 0.043, 0, 0.019], c = [x, y, 0.014], e = [x - 0.019, -y, 0.014], f = [x + 0.024, 0, 0.019], h = [x - 0.019, y, 0.014]; felt([e, a, b, e, b, f, f, b, c, f, c, h], 0xd6aa60); }
      for (const y of [-0.093, 0.093]) { const a = [-0.093, y * 0.7, 0], b = [-0.023, y + 0.008, 0.006], c = [0, y + 0.009, 0.008], e = [0, y - 0.009, 0.008], f = [-0.083, y * 0.46, 0.006]; felt([f, e, c, f, c, b, f, b, a], 0x304165); }
      carve(flag, 0.017, 0, 0.009, 0.033, 0.242, 0.012, 0xead5a5, 0.003);
      for (const y of [-0.096, 0.096]) pin(flag, 0.017, y, 0.015, 0.007, 0xbf8441);
      // 선반 장비(시험이 열릴수록 저절로 생기는 작은 장비 열 개, 모델은 그대로)는 긴 선반이 없으니 창턱 오른쪽(노트북에 안 가리는 쪽)에 같은 간격 한 줄로. 고시원 선반 자리(1.475)에 두면 삼각기 옆 허공에 뜬다
      ['glasscase', 'gazefix', 'eyedrop', 'calccover', 'screenfilm', 'taste', 'candle', 'clone', 'humanmod', 'offbeat'].forEach((id, i) => { const o = H.gear[id]; if (!o) return; o.position.set(0.02 + i * 0.034, 0.935, i % 2 ? -0.592 : -0.608); if (id === 'calccover') o.rotation.y = Math.PI / 2; });
      // ---- 녹색 독서등: 갓과 안쪽 반사판, 무거운 황동 받침 ----
      const lamp = grp(wood, -1.088, 0.76, -0.43); lamp.rotation.y = 0.35;
      cyl(lamp, 0, 0.014, 0, 0.071, 0.086, 0.028, 0x735138, 12); cyl(lamp, 0, 0.034, 0, 0.04, 0.067, 0.016, metal, 12); cyl(lamp, 0, 0.162, 0, 0.012, 0.016, 0.25, 0x835a37, 9);
      for (const y of [0.077, 0.247]) cyl(lamp, 0, y, 0, 0.021, 0.021, 0.018, metal, 10);
      const head = grp(lamp, 0, 0.304, 0.016); head.rotation.x = -0.26; head.rotation.z = 0.12;
      cyl(head, 0, 0.012, 0, 0.061, 0.106, 0.101, 0x316150, 12); cyl(head, 0, -0.038, 0, 0.106, 0.107, 0.009, metal, 12); cyl(head, 0, -0.044, 0, 0.103, 0.104, 0.005, bas(0xffe4a5), 12); cyl(head, 0, 0.068, 0, 0.033, 0.043, 0.025, metal, 10);
    }
    merge(wood);
  }

  // ---- 크기·자리 (m). 지금 방 물건과 같은 자리, 비슷한 크기 ----
  const DESK_TOP = 0.76, SHELF_TOP = 1.475; // 책상·벽 선반의 윗면
  const S = {
    desk: { x: -0.43, z: -0.38 }, // 지금 책상 가운데 (폭 1.62 · 깊이 0.62)
    board: { s: 0.72 }, // 일정표: 지금 판 폭 0.72, 가운데도 지금 자리(게임 축)
    window: { s: 0.52, x: 0.05, y: 1.16 }, // 유리 가운데를 지금 창 가운데에. 위끝 1.43 은 벽 선반 밑(1.441) 아래
    laptop: { s: 0.3458 }, // 폭 0.34 (지금 0.36), 받침 가운데를 지금 자리(게임 축)에
    note: { x: -0.125, z: -0.283 }, phone: { x: 0.07, z: -0.258 }, // 노트북 오른쪽에 나란히: 셋이 같은 방향이고 앞줄(z -0.183)이 맞는다
    door: { x: 0.425 }, // 문틀 왼끝. 선반 오른끝(0.38)과 오른벽(1.25) 사이에 문틀까지 다 들어온다. 손잡이는 지금처럼 왼쪽
    mail: { s: 0.2, x: -0.77, z: -0.2 }, // 지금 봉투 0.2 × 0.13. 스탠드와 노트북 사이 (예전 자리는 봉투가 책상 앞으로 반쯤 삐져나왔다)
    cans: { x: 0, z: -0.6, s: 0.126, yaw: -0.6 }, // 창문 앞 벽 쪽. 높이 0.11 이라 창턱(0.906) 밑에 다 들어온다
    parcel: { s: 0.256, x: 0.225, z: -0.52 }, // 지금 상자 폭 0.256. 책상 오른쪽 안쪽 구석: 음료·노트·폰과 안 겹치고 창과 노트북을 안 가린다
    lamp: { x: -1.14, z: -0.41, s: 0.4 }, // 받침을 지금 스탠드 자리(책상 왼쪽 끝)에, 높이 0.4. 뒤쪽 산 장비(모델 상자 z -0.52~)와 앞쪽 CCTV 교란기(z -0.30~) 사이
    tv: { s: 0.4 }, // 폭 0.4 (지금 0.4)
  };
  const F = { // 목각 모델 안의 자리 (모델 좌표, hub/tools 로 잼)
    laptopScreen: { c: [0, 0.5046, -0.333], tilt: 0.19, w: 0.75, h: 0.4545 }, laptopBaseZ: 0.075, // 화면 판·받침 앞뒤 가운데
    phoneScreen: { c: [0.001275, 0.02445, -0.0072], w: 0.0615, h: 0.1155 }, // 깎은 폰 윗면 바로 위 (m)
    tvScreen: { c: [0.0012, 0.5644, 0.0725], w: 0.82, h: 0.461 }, tvBumps: { x: [-0.087, 0.001, 0.088], y: 0.291, z: 0.104, tilt: 0.443 },
    corkMid: 0.415, corkBack: 0.093, corkPaper: { c: [-0.0008, 0.4865, 0.022], w: 0.7292, h: 0.4764 }, // 코르크판 가운데 높이·뒤끝, 위 압정 둘이 윗귀퉁이를 잡는 종이 (판 위쪽에: 다가가 볼 때 노트북 뚜껑에 종이 아래가 가리지 않게. 아래 압정 둘은 종이 밑 코르크에 꽂힌 채)
    windowGlass: { c: [-0.0017, 0.4893, -0.013], w: 0.6, h: 0.575, pw: 0.7, ph: 0.66 }, // pw·ph: 창밖 사진 판. 모델 구멍(약 0.64 × 0.61)보다 조금 크게 해 모델의 파란 유리가 가장자리로 안 비치게 (남는 곳은 돌 창틀 뒤)
    lampBaseX: -0.065,
  };

  window.HUB_CARVE = {
    D, S, F,
    build(HUB, sc, A) {
      HUB.carve = null; window.HUB_CARVE.pins = window.HUB_CARVE.paper = false;
      ROOM = !HUB.themed ? 'gosi' : HUB.room === 'cabin' || HUB.room === 'dorm' ? HUB.room : null;
      if (!ROOM) return; // 주소로만 여는 방들(캡슐·모텔·정거장·외계)은 그대로
      const Z0 = A.Z0, gosi = ROOM === 'gosi', bagAt = HUB.anchors.find(o => o[0] === 'bag')[1].clone();
      if (!gosi) { buildAway(HUB, sc, A, ROOM === 'cabin'); makeDesk(grp(sc, S.desk.x, DESK_TOP, S.desk.z)); } else {
      // ---- 지금 방에서 목각으로 바꾸는 상자만 뺀다: 책상 윗판·옆판, 수험서 더미, 에너지 음료, 스탠드, 창틀, 벽 선반·옆판, 꽂힌 책 다섯 (천장·걸레받이는 그대로). 수험서 더미는 빼기만 하고 다시 안 놓는다 ----
      const gone = stripBoxes(sc, [[-0.43, 0.74, -0.38], [-1.21, 0.36, -0.38], [0.35, 0.36, -0.38],
        [0.22, 0.78, -0.52], [0.22, 0.82, -0.52], [0.22, 0.86, -0.52], [0.22, 0.9, -0.52],
        [0.3, 0.815, -0.16], [0.24, 0.815, -0.24],
        [-1.13, 0.93, -0.5], [-1.09, 1.1, -0.42], [-1.13, 0.77, -0.5],
        [0.05, 1.36, Z0 + 0.02], [0.05, 0.96, Z0 + 0.02], [-0.22, 1.16, Z0 + 0.02], [0.32, 1.16, Z0 + 0.02], [0.05, 1.16, Z0 + 0.025],
        [-0.43, 1.46, -0.56], [0.36, 1.36, -0.56], ...[0, 1, 2, 3, 4].map(i => [-1.2 + i * 0.042, 1.585 + (i % 3) * 0.01, -0.58])], 0.006);
      if (gone !== 24) console.warn('hub-carve: 지금 방 상자를 ' + gone + '개 뺐다 (24개여야 맞다)');
      // ---- 책상, 벽 선반과 꽂힌 책. 스탠드 불빛은 세기만 줄인다: 왼쪽 나뭇결과 일정표가 하얗게 날아가서 (12-16) ----
      makeDesk(grp(sc, S.desk.x, DESK_TOP, S.desk.z)); makeShelf(grp(sc, S.desk.x, SHELF_TOP, -0.56)); makeShelfBooks(grp(sc, 0.009, SHELF_TOP, 0)); A.lamp.intensity = 0.217;
      // ---- 창문: 유리 가운데를 지금 창 가운데에, 골목 사진을 유리판 전체에 (창살·창틀은 모델이 그 위를 가린다) ----
      const W = F.windowGlass, ws = S.window.s;
      const win = put(HUB, sc, 'window', { x: S.window.x - W.c[0] * ws, y: S.window.y - W.c[1] * ws, z: Z0 + 0.004 - W.c[2] * ws, s: ws });
      const winFace = sc.children.find(o => o.isMesh && o.material === HUB.winMat);
      if (winFace) { setPlane(winFace, planeUV(W.pw, W.ph, 0, 1, 0, 1)); win.add(winFace); winFace.position.set(W.c[0], W.c[1], W.c[2] + 0.008); winFace.rotation.set(0, 0, 0); }
      windowPhoto(HUB.winMat, ALLEY, 0x2a1c16, 0xffffff, true); // 사진이 오기 전엔 어두운 벽돌색
      farView(HUB.winMat);
      }
      // ---- 일정표: 게임 축(판 가운데) 그대로, 판 뒤를 벽에 붙이고 압정 안쪽에 종이 ----
      const board = HUB.corkFace.parent, cs = S.board.s, zg = F.corkBack * cs + 0.002 - (board.position.z - Z0);
      for (const o of board.children.slice()) if (o !== HUB.corkFace && o !== HUB.boardFace) drop(o);
      put(HUB, board, 'cork', { y: -F.corkMid * cs, z: zg, s: cs, hot: 'exams' });
      const pc = F.corkPaper, pw = pc.w * cs, ph = (pc.h || pc.w / 1.5) * cs, px = pc.c[0] * cs, py = (pc.c[1] - F.corkMid) * cs, pz = zg + pc.c[2] * cs;
      setPlane(HUB.corkFace, planeUV(pw, ph, 12 / 256, 244 / 256, 8 / 176, 168 / 176)); HUB.corkFace.position.set(px, py, pz + 0.003);
      setPlane(HUB.boardFace, planeUV(pw, ph, 8 / 400, 392 / 400, 8 / 267, 259 / 267)); HUB.boardFace.position.set(px, py, pz + 0.0038); // 다가간 그림도 코르크 테두리는 빼고 종이만 (진짜 코르크판이 둘레에 있으니)
      window.HUB_CARVE.pins = true; // 다가간 그림에 그리던 빨간 압정 둘은 빼고 목각 압정이 종이를 잡는다 (hub-ui.js paperFx)
      const moveTo = (view, o, to) => { const dx = to.x - o.position.x, dz = to.z - o.position.z, P = HUB.poses[view]; o.position.x = to.x; o.position.z = to.z; for (const v of [P.pos, P.look]) { v.x += dx; v.z += dz; } }; // 물건과 다가가는 카메라 자리를 같이 옮긴다
      // ---- 노트북: 받침 가운데를 게임 축에, 화면 판에 AI마켓 그림 ----
      const scr = HUB.shopFace.parent, laptop = scr.parent, Ls = F.laptopScreen, ls = S.laptop.s;
      for (const o of laptop.children.slice()) if (o !== scr) drop(o);
      laptop.position.y = DESK_TOP; laptop.rotation.set(0, 0, 0);
      const lg = put(HUB, laptop, 'laptop', { z: -F.laptopBaseZ * ls, s: ls, hot: 'gear' });
      const camLed = scr.children.find(o => o.material === HUB.camLed), camLens = scr.children.find(o => o.isMesh && o !== camLed && o !== HUB.shopFace && o.scale.x < 0.05);
      lg.add(HUB.shopFace); setPlane(HUB.shopFace, new T3.PlaneGeometry(Ls.w, Ls.h)); HUB.shopFace.rotation.set(-Ls.tilt, 0, 0);
      const nY = Math.sin(Ls.tilt), nZ = Math.cos(Ls.tilt); HUB.shopFace.position.set(Ls.c[0], Ls.c[1] + nY * 0.013, Ls.c[2] + nZ * 0.013); /* 목각 화면 면(가장 튀어나온 곳 0.0097)보다 앞에 */
      const ledAt = (o, dx) => { if (!o) return; lg.add(o); const u = Ls.h / 2 + 0.035; o.position.set(Ls.c[0] + dx, Ls.c[1] + nZ * u + nY * 0.012, Ls.c[2] - nY * u + nZ * 0.012); o.rotation.set(-Ls.tilt, 0, 0); o.scale.multiplyScalar(1 / ls); };
      ledAt(camLed, 0); ledAt(camLens, 0.046); drop(scr);
      // ---- 폰: 노트 오른쪽에 눕혀 두고 화면 판에 통장 그림 ----
      const phone = HUB.phone, Ps = F.phoneScreen, phoneFace = phone.children.find(o => o.isMesh && o.material && o.material.map === HUB.phoneT.t);
      for (const o of phone.children.slice()) if (o !== phoneFace) drop(o);
      moveTo('phone', phone, S.phone); phone.position.y = DESK_TOP; phone.rotation.set(0, 0, 0);
      makePhone(phone, HUB.hot.log); press(phone, 0, 0.012, 0, 0.087, 0.022, 0.143);
      if (phoneFace) { setPlane(phoneFace, new T3.PlaneGeometry(Ps.w, Ps.h)); phoneFace.position.set(Ps.c[0], Ps.c[1], Ps.c[2]); phoneFace.rotation.set(-Math.PI / 2, 0, 0); }
      // ---- TV: 벽 선반 위 게임 자리 그대로. 뉴스 화면은 목각 화면 자리, 전수조사 빨간 등 3개는 목각 빨간 단추 자리에 ----
      const tv = HUB.tv, Ts = F.tvScreen, Tb = F.tvBumps;
      for (const o of tv.children.slice()) if (o !== HUB.tvFace && !HUB.tvLamps.includes(o.material)) drop(o);
      const tg = put(HUB, tv, 'tv', { s: S.tv.s, hot: 'tv' });
      tg.add(HUB.tvFace); setPlane(HUB.tvFace, new T3.PlaneGeometry(Ts.w, Ts.h)); HUB.tvFace.position.set(Ts.c[0], Ts.c[1], Ts.c[2] + 0.008);
      const dome = new T3.SphereGeometry(0.5, 14, 8); // 네모 등 대신 목각 단추 모양(둥근 혹): 꺼지면 검붉게, 켜지면 빨갛게
      tv.children.filter(o => o.isMesh && HUB.tvLamps.includes(o.material)).forEach((o, i) => { tg.add(o); o.geometry = dome; o.position.set(Tb.x[i], Tb.y, Tb.z); o.scale.set(0.062, 0.062, 0.05); o.rotation.set(-Tb.tilt, 0, 0); });
      // ---- 택배: 책상 위에 바로 ----
      const pG = new T3.Group(); pG.position.y = DESK_TOP + 0.001 - 0.94; sc.add(pG); // 게임이 매 장면 택배 높이를 0.94(예전 수험서 더미 윗면)로 두므로 그만큼 내린 묶음 안에
      const parcel = HUB.parcel; pG.add(parcel); parcel.position.x = S.parcel.x; parcel.position.z = S.parcel.z; // 돌림·0.8배는 지금 그대로
      for (const o of parcel.children.slice()) drop(o); // 상자·테이프·뚜껑·라벨 (뚜껑 묶음 HUB.lidA/B 도 같이 빠진다)
      const parcelM = put(HUB, parcel, 'parcel', { s: S.parcel.s / parcel.scale.x, hot: 'parcel' });
      // ---- 우편 봉투 (돌림은 그대로) ----
      const mail = HUB.mail; for (const o of mail.children.slice()) drop(o); moveTo('mail', mail, S.mail);
      put(HUB, mail, 'mail', { y: DESK_TOP + 0.001 - mail.position.y, s: S.mail.s, hot: 'mail' });
      // ---- 안경과 받침대(달린 장비 표시 셋 포함), 스탠드 옆 검은 상자(AI 모델 기기)는 뺀다. 게임이 매 장면 HUB.lensM 색과 HUB.gear 의 보임을 바꾸므로 물건은 두고 방에서만 떼어 낸다 ----
      const glasses = HUB.pickables.find(o => o !== laptop && o.userData.action === 'gear'); HUB.pickables.splice(HUB.pickables.indexOf(glasses), 1); // 누르는 자리도 (AI마켓은 노트북으로)
      drop(glasses); drop(HUB.gear.model); drop(HUB.gear.earbud); // 이어폰은 예전 노트 자리 밑에 깔려 안 보이던 것: 노트를 옮겨도 안 보이게
      if (gosi) {
      // ---- 스탠드(불빛은 지금 자리 그대로) · 에너지 음료 ----
      put(HUB, sc, 'lamp', { x: S.lamp.x - F.lampBaseX * S.lamp.s, y: DESK_TOP, z: S.lamp.z, s: S.lamp.s });
      put(HUB, sc, 'cans', { x: S.cans.x, y: DESK_TOP, z: S.cans.z, s: S.cans.s, yaw: S.cans.yaw });
      // ---- 문: 벽 안에 다 들어오는 새 문. '다음 시험' 종이에는 게임이 시험 이름을 그린다 (world3d.js drawSign). 가방은 손잡이 아래 고리에 건다 ----
      const signFace = (() => { let f = null; sc.traverse(o => { if (!f && o.isMesh && o.material && o.material.map === HUB.sign.t) f = o; }); return f; })();
      const door = signFace.parent; for (const o of door.children.slice()) if (o !== signFace) drop(o);
      makeDoor(grp(door, S.door.x - door.position.x, -door.position.y, Z0 + 0.002 - door.position.z), signFace, HUB.hot.go);
      press(door, 0.1945, -0.465, -0.07, 1.129, 1.13, 0.26); press(door, 0.1945, 0.565, -0.09, 1.129, 0.93, 0.3); press(door, -0.154, -0.006, 0.1175, 0.125, 0.125, 0.155); // 문 아래쪽 · 위쪽 · 손잡이 언저리 (예전 문이 차지하던 넓이: 오른벽 쪽도 눌린다)
      if (HUB.bagKnob) HUB.bagKnob(0.687, 1.0, Z0 + 0.16);
      }
      // ---- 감독관 노트: 노트북과 폰 사이 (펼쳐 든 노트는 게임이 그리던 것 그대로). 이름표(노트 앞)를 눌러도 전처럼 열린다 ----
      const note = HUB.book; for (const o of note.children.slice()) drop(o); moveTo('notebook', note, S.note); note.rotation.y = 0;
      makeNotebook(grp(note, 0, -0.0017, 0), HUB.hot.notebook); press(note, 0, 0.006, 0, 0.15, 0.012, 0.2); press(note, -0.073, 0.008, 0, 0.01, 0.016, 0.175); press(note, 0, 0, 0.135, 0.15, 0.002, 0.07);
      // ---- 딥캠(산 장비)만 목각 노트북 화면 위로. 나머지 장비·봇·초콜릿은 지금 자리 ----
      sc.updateMatrixWorld(true);
      const lidTop = u => lg.localToWorld(new T3.Vector3(0, Ls.c[1] + Math.cos(Ls.tilt) * u, Ls.c[2] - Math.sin(Ls.tilt) * u));
      if (HUB.gear.deepcam) { HUB.gear.deepcam.position.copy(lidTop(Ls.h / 2 + 0.06)); HUB.gear.deepcam.rotation.y = 0; }
      // ---- 이름표: 노트북은 목각 화면 위로, 문은 종이 위 빈 판에, TV 는 문틀과 안 겹치게 왼쪽으로, 가방은 앞주머니 쪽으로, 택배는 내려온 상자 위로, 노트는 노트 앞, 폰은 폰 뒤로(둘을 같은 줄에 두면 알림이 떴을 때 겹친다), 우편은 봉투 뒤로 (나머지는 지금 자리) ----
      const label = (id, x, y, z) => { const a = HUB.anchors.find(o => o[0] === id); if (a) a[1].set(x, y, z); }, lt = lidTop(Ls.h / 2 + 0.08);
      label('gear', lt.x, lt.y + 0.04, lt.z); label('go', 0.825, 1.675, -0.625); label('tv', 0.083, 1.453, -0.5); label('bag', 0.675, 0.756, -0.27); label('parcel', S.parcel.x - 0.04, 0.98, S.parcel.z); label('notebook', S.note.x, DESK_TOP, S.note.z + 0.145); label('log', S.phone.x + 0.04, DESK_TOP, S.phone.z - 0.2); label('mail', S.mail.x - 0.1, DESK_TOP, S.mail.z - 0.19);
      if (!gosi) { label('bag', bagAt.x, bagAt.y - 0.082, bagAt.z); label('gear', lt.x + 0.109, lt.y + 0.04, lt.z); } // 기숙사·선실: 가방은 문고리 가방 앞주머니 쪽, 노트북은 일정표 마지막 줄의 별이 보이게 조금 오른쪽
      window.HUB_CARVE.paper = true; // 문 종이에 시험 이름이 보이니 문 이름표는 '시험 보러 가기'만 (game.js hubLabel)
      // ---- 다가가는 카메라 자리는 화면 크기에 맞춰 ----
      const wp = o => o.getWorldPosition(new T3.Vector3()), cork = wp(HUB.corkFace);
      const k = Math.max(pw / 0.66, ph / 0.44), lw = Ls.w * ls / 0.33, tw = Ts.w * S.tv.s / 0.36;
      HUB.poses.board = { pos: new T3.Vector3(cork.x + 0.07 * k, cork.y + 0.015 * k, cork.z + 0.52 * k), look: cork };
      HUB.poses.laptop = A.poseAt(HUB.shopFace, 0.24 * lw, 0);
      HUB.poses.tv = (() => { const p = A.poseAt(HUB.tvFace, 0.36 * tw, 0); p.pos.y -= 0.075 * tw; p.look.y -= 0.022 * tw; return p; })();
      HUB.carve = { parcelM };
    },
    update(HUB, G, now, hover, hv) { // 택배: 누르면 살짝 들썩 (뚜껑이 없어서)
      const c = HUB.carve, pc = hv && hv.parcel, m = c.parcelM;
      if (pc && pc.phase === 'open') { const k = Math.min(1, pc.t / 0.9); m.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.08 * (1 - k * 0.5); m.rotation.z = Math.sin(k * Math.PI * 6) * 0.05 * (1 - k); }
      else { m.position.y = 0; m.rotation.z = 0; }
    },
  };
})();
