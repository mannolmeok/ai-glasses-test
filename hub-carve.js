// PROTOTYPE - NOT FOR PRODUCTION
// 시안 ?hubcarve=1 고시원 방(국내 거점)의 물건 13개를 승민이 고른 목각 모델로 (12-06)
//  2차 (12-06 02:54 승민 "지금 현재 배치랑 구조는 맞춰야지"): 지금 방의 배치·구조는 그대로 두고, 물건 생김새만 목각으로 바꿔 끼운다
//   - 책상: 목각 책상(위 선반 달린 고시원 붙박이 책상)의 위 선반을 윗면 바로 위에서 잘라 내고 뚜껑을 덮은 뒤
//     지금 책상 크기(폭 1.62·깊이 0.62·윗면 0.76 m)로 늘인 desk_room (옆판 굵기는 그대로, 가운데만 가로로 늘림. hub/tools/deskcut.py)
//   - 벽 선반·선반 받침·선반에 꽂힌 책·천장·걸레받이·벽·바닥·불빛은 지금 것 그대로
//   - 일정표·노트북·폰·문·안경·택배·우편·TV 는 게임이 둔 자리 그대로, 크기도 지금 물건쯤으로. 게임이 그리던 화면(노트북·폰·TV·일정표 종이·문 쪽지·창밖)은 목각 화면 자리에
//   - 수험서 더미·에너지 음료·스탠드·창문도 지금 자리에. 산 장비·봇·초콜릿은 지금 자리 그대로 (딥캠만 목각 노트북 화면 위로)
//   - 택배 상자는 통째로 된 모델이라 뚜껑이 안 열린다: 누르면 살짝 들썩이다 장비가 설치되며 사라진다
//   - 해외·외계 거점(기숙사·우주선 선실)은 그대로
//  1차(책상을 왼쪽 구석에 둔 배치)는 hub/hub-carve.v1.js
//  world3d.js 의 buildHub 끝과 updateHub 끝에서 window.HUB_CARVE 를 부른다 (두 줄)
'use strict';
(() => {
  const QS = new URLSearchParams(location.search), MODE = QS.get('hubcarve');
  if (!MODE || MODE === '0' || typeof THREE === 'undefined') return;
  const T3 = THREE, DIR = 'assets/carve/room/', V = '?v=h2', RAW = QS.get('raw') === '1';
  const NAMES = ['desk_room', 'laptop', 'phone', 'cork', 'tv', 'door', 'parcel', 'mail', 'lamp', 'window', 'books', 'cans', 'glstand'];
  const D = {}, WAIT = [];
  const b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  function load(name) { // 목각 모델 json(int16 위치 + float32 uv + uint16 색인) + jpg. 바닥 가운데 원점, 앞 +z (desk_room 만 m 단위 그대로)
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
  // 모델 하나를 parent 안에: 바닥 가운데가 (x, y, z), 모델을 s 배, yaw 만큼 돌려서. mirror: 좌우 뒤집기(문 손잡이를 왼쪽으로). hot: 누르는 물건 이름
  function put(HUB, parent, name, o) {
    const g = new T3.Group(); g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = o.yaw || 0; g.scale.set(o.mirror ? -o.s : o.s, o.s, o.s); g.name = 'carve-' + name; parent.add(g);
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

  // ---- 크기·자리 (m). 지금 방 물건과 같은 자리, 비슷한 크기 ----
  const DESK_TOP = 0.76; // 지금 책상 윗면 = desk_room 윗면
  const S = {
    desk: { x: -0.43, z: -0.38 }, // 지금 책상 가운데 (폭 1.62 · 깊이 0.62)
    board: { s: 0.72 }, // 일정표: 지금 판 폭 0.72, 가운데도 지금 자리(게임 축)
    window: { s: 0.52, x: 0.05, y: 1.16 }, // 유리 가운데를 지금 창 가운데에. 위끝 1.43 은 벽 선반 밑(1.445) 아래
    laptop: { s: 0.3458 }, // 폭 0.34 (지금 0.36), 받침 가운데를 지금 자리(게임 축)에
    phone: { s: 0.15, yaw: -0.25 }, // 길이 0.15, 지금처럼 위쪽이 오른쪽 뒤로
    door: { s: 2.06, left: 0.43 }, // 높이 2.06, 문틀 왼끝을 지금 문 왼끝에. 손잡이는 지금처럼 왼쪽(뒤집기), 오른쪽 일부는 오른벽 속
    glstand: { s: 0.151 },
    mail: { s: 0.2 }, // 지금 봉투 0.2 × 0.13
    parcel: { s: 0.256 }, // 지금 상자 폭 0.256
    books: { x: 0.22, z: -0.52, s: 0.22, yaw: 0.2 }, // 지금 수험서 더미 자리 (위에 택배가 온다)
    cans: { x: 0.27, z: -0.2, s: 0.126, yaw: -0.6 }, // 지금 음료 두 캔 사이, 높이 0.11
    lamp: { x: -1.14, z: -0.41, s: 0.4 }, // 받침을 지금 스탠드 자리(책상 왼쪽 끝)에, 높이 0.4. 뒤쪽 산 장비(모델 상자 z -0.52~)와 앞쪽 CCTV 교란기(z -0.30~) 사이
    tv: { s: 0.4 }, // 폭 0.4 (지금 0.4)
  };
  const F = { // 목각 모델 안의 자리 (모델 좌표, hub/tools 로 잼)
    laptopScreen: { c: [0, 0.5046, -0.333], tilt: 0.19, w: 0.75, h: 0.4545 }, laptopBaseZ: 0.075, // 화면 판·받침 앞뒤 가운데
    phoneScreen: { c: [0.0085, 0.141, -0.048], w: 0.41, h: 0.77 },
    tvScreen: { c: [0.0012, 0.5644, 0.0725], w: 0.82, h: 0.461 }, tvBumps: { x: [-0.087, 0.001, 0.088], y: 0.291, z: 0.104, tilt: 0.443 },
    corkMid: 0.415, corkBack: 0.093, corkPaper: { c: [-0.0008, 0.4865, 0.022], w: 0.7292, h: 0.4764 }, // 코르크판 가운데 높이·뒤끝, 위 압정 둘이 윗귀퉁이를 잡는 종이 (판 위쪽에: 다가가 볼 때 노트북 뚜껑에 종이 아래가 가리지 않게. 아래 압정 둘은 종이 밑 코르크에 꽂힌 채)
    windowGlass: { c: [-0.0017, 0.4893, -0.013], w: 0.6, h: 0.575 },
    doorHalf: 0.2845, doorNote: [-0.008, 0.684], doorNoteFront: 0.042, // 문틀 반폭, 문에 붙은 빈 쪽지
    noseTop: { y: 0.7, z: 0.18 }, // 안경 거치대 콧등
    lampBaseX: -0.065, booksTop: 0.996,
  };

  window.HUB_CARVE = {
    D, S, F,
    build(HUB, sc, A) {
      HUB.carve = null; window.HUB_CARVE.pins = false;
      if (HUB.themed) return; // 기숙사·우주선은 그대로
      const Z0 = A.Z0;
      // ---- 지금 방에서 목각으로 바꾸는 상자만 뺀다: 책상 윗판·옆판, 수험서 더미, 에너지 음료, 스탠드, 창틀 (선반·꽂힌 책·천장·걸레받이는 그대로) ----
      const gone = stripBoxes(sc, [[-0.43, 0.74, -0.38], [-1.21, 0.36, -0.38], [0.35, 0.36, -0.38],
        [0.22, 0.78, -0.52], [0.22, 0.82, -0.52], [0.22, 0.86, -0.52], [0.22, 0.9, -0.52],
        [0.3, 0.815, -0.16], [0.24, 0.815, -0.24],
        [-1.13, 0.93, -0.5], [-1.09, 1.1, -0.42], [-1.13, 0.77, -0.5],
        [0.05, 1.36, Z0 + 0.02], [0.05, 0.96, Z0 + 0.02], [-0.22, 1.16, Z0 + 0.02], [0.32, 1.16, Z0 + 0.02], [0.05, 1.16, Z0 + 0.025]], 0.006);
      if (gone !== 17) console.warn('hub-carve: 지금 방 상자를 ' + gone + '개 뺐다 (17개여야 맞다)');
      // ---- 책상 ----
      put(HUB, sc, 'desk_room', { x: S.desk.x, y: 0, z: S.desk.z, s: 1 });
      // ---- 창문: 유리 가운데를 지금 창 가운데에, 게임 창밖 그림을 유리 자리에 ----
      const W = F.windowGlass, ws = S.window.s;
      const win = put(HUB, sc, 'window', { x: S.window.x - W.c[0] * ws, y: S.window.y - W.c[1] * ws, z: Z0 + 0.004 - W.c[2] * ws, s: ws });
      const winFace = sc.children.find(o => o.isMesh && o.material === HUB.winMat);
      if (winFace) { const a = W.w / W.h / (64 / 48); setPlane(winFace, planeUV(W.w, W.h, 0.5 - a / 2, 0.5 + a / 2, 0, 1)); win.add(winFace); winFace.position.set(W.c[0], W.c[1], W.c[2] + 0.008); winFace.rotation.set(0, 0, 0); }
      // ---- 일정표: 게임 축(판 가운데) 그대로, 판 뒤를 벽에 붙이고 압정 안쪽에 종이 ----
      const board = HUB.corkFace.parent, cs = S.board.s, zg = F.corkBack * cs + 0.002 - (board.position.z - Z0);
      for (const o of board.children.slice()) if (o !== HUB.corkFace && o !== HUB.boardFace) drop(o);
      put(HUB, board, 'cork', { y: -F.corkMid * cs, z: zg, s: cs, hot: 'exams' });
      const pc = F.corkPaper, pw = pc.w * cs, ph = (pc.h || pc.w / 1.5) * cs, px = pc.c[0] * cs, py = (pc.c[1] - F.corkMid) * cs, pz = zg + pc.c[2] * cs;
      setPlane(HUB.corkFace, planeUV(pw, ph, 12 / 256, 244 / 256, 8 / 176, 168 / 176)); HUB.corkFace.position.set(px, py, pz + 0.003);
      setPlane(HUB.boardFace, planeUV(pw, ph, 8 / 400, 392 / 400, 8 / 267, 259 / 267)); HUB.boardFace.position.set(px, py, pz + 0.0038); // 다가간 그림도 코르크 테두리는 빼고 종이만 (진짜 코르크판이 둘레에 있으니)
      window.HUB_CARVE.pins = true; // 다가간 그림에 그리던 빨간 압정 둘은 빼고 목각 압정이 종이를 잡는다 (hub-ui.js paperFx)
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
      // ---- 폰: 게임 자리에 눕혀 두고(위쪽이 오른쪽 뒤로) 화면 판에 통장 그림 ----
      const phone = HUB.phone, Ps = F.phoneScreen, phoneFace = phone.children.find(o => o.isMesh && o.material && o.material.map === HUB.phoneT.t);
      for (const o of phone.children.slice()) if (o !== phoneFace) drop(o);
      phone.position.y = DESK_TOP; phone.rotation.set(0, S.phone.yaw, 0);
      const pg = put(HUB, phone, 'phone', { s: S.phone.s, hot: 'log' });
      if (phoneFace) { pg.add(phoneFace); setPlane(phoneFace, new T3.PlaneGeometry(Ps.w, Ps.h)); phoneFace.position.set(Ps.c[0], Ps.c[1] + 0.022, Ps.c[2]); /* 목각 화면 면보다 위에 */ phoneFace.rotation.set(-Math.PI / 2, 0, 0); }
      // ---- TV: 벽 선반 위 게임 자리 그대로. 뉴스 화면은 목각 화면 자리, 전수조사 빨간 등 3개는 목각 빨간 단추 자리에 ----
      const tv = HUB.tv, Ts = F.tvScreen, Tb = F.tvBumps;
      for (const o of tv.children.slice()) if (o !== HUB.tvFace && !HUB.tvLamps.includes(o.material)) drop(o);
      const tg = put(HUB, tv, 'tv', { s: S.tv.s, hot: 'tv' });
      tg.add(HUB.tvFace); setPlane(HUB.tvFace, new T3.PlaneGeometry(Ts.w, Ts.h)); HUB.tvFace.position.set(Ts.c[0], Ts.c[1], Ts.c[2] + 0.008);
      const dome = new T3.SphereGeometry(0.5, 14, 8); // 네모 등 대신 목각 단추 모양(둥근 혹): 꺼지면 검붉게, 켜지면 빨갛게
      tv.children.filter(o => o.isMesh && HUB.tvLamps.includes(o.material)).forEach((o, i) => { tg.add(o); o.geometry = dome; o.position.set(Tb.x[i], Tb.y, Tb.z); o.scale.set(0.062, 0.062, 0.05); o.rotation.set(-Tb.tilt, 0, 0); });
      // ---- 수험서 더미(지금 자리)와 그 위에 오는 택배 ----
      const Bk = S.books; put(HUB, sc, 'books', { x: Bk.x, y: DESK_TOP, z: Bk.z, s: Bk.s, yaw: Bk.yaw });
      const pile = DESK_TOP + F.booksTop * Bk.s, pG = new T3.Group(); pG.position.y = pile + 0.001 - 0.94; sc.add(pG); // 게임이 매 장면 택배 높이를 0.94(지금 더미 윗면)로 두므로 그만큼 올린 묶음 안에
      const parcel = HUB.parcel; pG.add(parcel); // x·z·돌림·0.8배는 지금 그대로
      for (const o of parcel.children.slice()) drop(o); // 상자·테이프·뚜껑·라벨 (뚜껑 묶음 HUB.lidA/B 도 같이 빠진다)
      const parcelM = put(HUB, parcel, 'parcel', { s: S.parcel.s / parcel.scale.x, hot: 'parcel' });
      // ---- 우편 봉투 (게임 자리·돌림 그대로) ----
      const mail = HUB.mail; for (const o of mail.children.slice()) drop(o);
      put(HUB, mail, 'mail', { y: DESK_TOP + 0.001 - mail.position.y, s: S.mail.s, hot: 'mail' });
      // ---- 안경 거치대 + 게임 안경(렌즈 색이 장비 단계를 따라 바뀐다), 게임 자리 그대로 ----
      let gl = null; sc.traverse(o => { if (!gl && o.isMesh && o.material === HUB.lensM) gl = o.parent; });
      const glasses = gl.parent, gs = S.glstand.s, gy = DESK_TOP - glasses.position.y;
      for (const o of glasses.children.slice()) if (o !== gl) drop(o);
      put(HUB, glasses, 'glstand', { y: gy, s: gs, hot: 'gear' });
      gl.position.set(0, gy + F.noseTop.y * gs - 0.008, F.noseTop.z * gs + 0.012);
      // ---- 스탠드·에너지 음료 (불빛은 지금 자리 그대로) ----
      put(HUB, sc, 'lamp', { x: S.lamp.x - F.lampBaseX * S.lamp.s, y: DESK_TOP, z: S.lamp.z, s: S.lamp.s });
      put(HUB, sc, 'cans', { x: S.cans.x, y: DESK_TOP, z: S.cans.z, s: S.cans.s, yaw: S.cans.yaw });
      // ---- 문: 게임 축 그대로, 문틀 왼끝을 지금 문 왼끝에. 손잡이가 왼쪽에 오게 뒤집고 '다음 시험' 쪽지는 목각 쪽지 자리에 ----
      const signFace = (() => { let f = null; sc.traverse(o => { if (!f && o.isMesh && o.material && o.material.map === HUB.sign.t) f = o; }); return f; })();
      const door = signFace.parent, ds = S.door.s, fx = S.door.left + F.doorHalf * ds - door.position.x, fz = (Z0 - 0.010) - door.position.z; // 문짝 앞면의 가장 깊은 곳도 벽보다 앞에
      for (const o of door.children.slice()) if (o !== signFace) drop(o);
      put(HUB, door, 'door', { x: fx, y: -door.position.y, z: fz, s: ds, mirror: true, hot: 'go' });
      setPlane(signFace, new T3.PlaneGeometry(0.33, 0.2475)); signFace.position.set(fx - F.doorNote[0] * ds, -door.position.y + F.doorNote[1] * ds, fz + F.doorNoteFront * ds + 0.004); signFace.rotation.set(0, 0, 0);
      // ---- 딥캠(산 장비)만 목각 노트북 화면 위로. 나머지 장비·봇·초콜릿은 지금 자리 ----
      sc.updateMatrixWorld(true);
      const lidTop = u => lg.localToWorld(new T3.Vector3(0, Ls.c[1] + Math.cos(Ls.tilt) * u, Ls.c[2] - Math.sin(Ls.tilt) * u));
      if (HUB.gear.deepcam) { HUB.gear.deepcam.position.copy(lidTop(Ls.h / 2 + 0.06)); HUB.gear.deepcam.rotation.y = 0; }
      // ---- 이름표: 노트북만 목각 화면 위로 (나머지는 지금 자리) · 다가가는 카메라 자리는 화면 크기에 맞춰 ----
      const an = HUB.anchors.find(a => a[0] === 'gear'); if (an) { const t = lidTop(Ls.h / 2 + 0.08); an[1].set(t.x, t.y + 0.04, t.z); }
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
