// PROTOTYPE - NOT FOR PRODUCTION
// 적발 연출 B '스르륵' (12-03 승민이 네 안 중에 고름. 시안 a·c·d 는 design/bust-fx/ 에 보관)
//  적발되는 순간 바로 빨간 화면을 띄우지 않고 감독관 연출을 먼저 보여 준 뒤 지금 적발 화면으로 잇는다.
//  0초    소리가 가라앉고 심장 소리. 잡은 감독관이 목을 삐걱 천천히 돌려 나를 본다 (나도 그쪽으로 고개를 돌린다)
//  1초    캐릭터가 한순간에 바뀐다 (화면이 그 얼굴로 확 당겨진다)
//         - 감독관: 까만 구슬 눈이 그대로 빨간 구슬이 된다 (빛 점을 덧붙이지 않고 눈 모양 그대로)
//         - 요원 ?bustagent=drop(기본): 선글라스가 툭 떨어져 바닥에 구르고, 밑에서 빨간 눈이 드러난다
//         - 요원 ?bustagent=hud: 선글라스 렌즈에 빨간 '부정행위 감지' 화면이 켜진다 (목각 안경도 AI 안경)
//  1.45초 내 책상 앞까지 걸어온다. ?bustwalk=step(기본) 한 걸음씩 끊어서(목각 인형처럼) · ?bustwalk=smooth 끊김 없이 이어 걷기
//         뒤에 있었으면 발소리가 뒤에서 다가와 옆으로 지나 앞에 선다
//  도착   몸을 숙이고 내 안경 쪽으로 손을 뻗는다. 화면이 지직 → 지금 적발 화면(빨간 안경 화면·'적발'·삐삐)
// 켜지는 곳: 교실형 시험에서 목각 감독관·목각 요원이 있을 때 (?proctor=carve). 잡은 사람이 목각이 아니면(CCTV·로봇·앞자리 비밀 감독관 등) 가장 가까운 목각 감독관이 온다.
// 지금 그대로 두는 곳: 면접·보스전·집(웹캠) 시험, 새 앞자리 연출(E.scare), 책상 밑 올려다보기에 걸림, 상자 모델 감독관이 이미 내 옆에 있을 때(답안지 걷기 등), 목각 감독관이 없는 시험장(외계인·저승사자·로봇만)
// 게임 규칙은 그대로: 적발·점수·기록은 같은 순간에 정해지고, 적발 화면과 그 소리만 연출 길이만큼 늦게 뜬다.
// ?bustfx=0 이면 끈다 (지금처럼 바로 적발 화면).
'use strict';
(() => {
  const Q = new URLSearchParams(location.search);
  if (Q.get('bustfx') === '0' || typeof THREE === 'undefined' || typeof getCaught !== 'function') return;
  const SMOOTH = Q.get('bustwalk') === 'smooth', AGENT = Q.get('bustagent') === 'hud' ? 'hud' : 'drop';
  const DMAX = 5.2, TURN0 = 0.3, WALK = 1.1, YMAX = 2.1; // 연출 최대 길이, 고개 돌리기 시작, (끊어 걷기) 걷는 시간, 고개를 돌리는 한도(라디안, 어깨 너머 뒤까지)
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, seg = (t, a, b) => cl((t - a) / (b - a), 0, 1);
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, k) => a + (b - a) * k;
  const V3 = THREE.Vector3, QT = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new V3(), _w = new V3(), _d = new V3();

  // ---------- 소리 (게임의 소리 장치 그대로: 녹화도 같은 시간축) ----------
  const ac = () => (typeof audio !== 'undefined' && audio && !muted) ? audio : null;
  function sweep(f0, f1, dur, type, vol, delay, pan) { const A = ac(); if (!A) return; try {
    const t = A.ac.currentTime + (delay || 0), o = A.ac.createOscillator(), g = A.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); let tail = g;
    if (pan && A.ac.createStereoPanner) { const p = A.ac.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; } tail.connect(A.out); o.start(t); o.stop(t + dur + 0.05); } catch (_) { } }
  const wood = (d, vol, pan) => { toneAt(1250, 0.03, 'square', 0.05 * vol, d, pan); toneAt(620, 0.06, 'triangle', 0.16 * vol, d, pan); noiseAt(0.035, 0.08 * vol, d, 2600, 2.2, pan); }; // 나무 마디가 딱 (목각 발소리)
  const heart = (d, vol) => { toneAt(55, 0.13, 'sine', 0.32 * vol, d); toneAt(48, 0.16, 'sine', 0.24 * vol, d + 0.17); };
  function sound(dur, eyeT) { // 연출 길이에 맞춰 늘린다
    const k = dur / 3.2; toneAt(62, dur - 0.1, 'sine', 0.05, 0); toneAt(93, dur - 0.1, 'sine', 0.025, 0.05); // 낮게 깔리는 울림
    S.beats = [0.15, 0.85, 1.5, 2.1, 2.6, 2.95].map(d => d * k); S.beats.forEach((d, i) => heart(d, 0.6 + i * 0.1)); // 점점 빨라지고 커지는 심장 소리
    sweep(240, 150, 0.45, 'sawtooth', 0.04, 0.3); sweep(180, 120, 0.4, 'sawtooth', 0.035, 0.62); // 목이 삐걱
    noiseAt(0.25, 0.04, dur - 0.45, 700, 0.8); // 손 뻗는 옷깃
  }
  function sting(kind) { // 캐릭터가 바뀌는 순간
    toneAt(46, 0.5, 'sine', 0.42, 0); sweep(320, 70, 0.35, 'triangle', 0.12, 0); noiseAt(0.12, 0.09, 0, 1600, 1.4); // 쿵
    if (kind === 'eyes') { toneAt(1480, 0.5, 'sine', 0.045, 0.01); toneAt(1975, 0.4, 'sine', 0.03, 0.02); } // 눈이 켜지는 쨍
    if (kind === 'hud') { toneAt(1760, 0.07, 'square', 0.05, 0.02); toneAt(1760, 0.07, 'square', 0.05, 0.14); toneAt(2350, 0.16, 'square', 0.045, 0.26); } // 삐빅 삐-
    if (kind === 'drop') { toneAt(1480, 0.45, 'sine', 0.04, 0.05); noiseAt(0.05, 0.05, 0, 3800, 2); } // 안경이 미끄러지는 소리
  }
  const clack = pan => { toneAt(2100, 0.025, 'square', 0.05, 0, pan); toneAt(900, 0.05, 'triangle', 0.12, 0, pan); noiseAt(0.04, 0.08, 0, 4200, 2.5, pan); toneAt(1600, 0.02, 'square', 0.035, 0.11, pan); noiseAt(0.03, 0.04, 0.11, 4200, 2.5, pan); }; // 바닥에 딱, 따닥

  // ---------- 모델 부위 나누기 (모델마다 한 번): 감독관 눈 구슬, 요원 선글라스 ----------
  // 모델 좌표(높이 1.45 기준). 얼굴 정면 캡처에서 삼각형을 골라 확인 (tools/b/tri.js)
  const EYE_POS = [[0.079, 1.128, 0.194], [-0.072, 1.133, 0.2]];
  function texPx(D) { if (D._px) return D._px; const img = D.tex && D.tex.image; if (!img || !img.width) return null; const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return (D._px = { w: img.width, h: img.height, d: g.getImageData(0, 0, img.width, img.height).data }); }
  const fitQuad = pts => { // z = a + bx + cy + dx² + ey² + fxy (최소제곱)
    const M = Array.from({ length: 6 }, () => new Float64Array(7)); for (const b of pts) { const r = [1, b[0], b[1], b[0] * b[0], b[1] * b[1], b[0] * b[1]]; for (let a = 0; a < 6; a++) { for (let c = 0; c < 6; c++) M[a][c] += r[a] * r[c]; M[a][6] += r[a] * b[2]; } }
    for (let a = 0; a < 6; a++) M[a][a] += 1e-9; for (let a = 0; a < 6; a++) { let m = a; for (let r = a + 1; r < 6; r++) if (Math.abs(M[r][a]) > Math.abs(M[m][a])) m = r; [M[a], M[m]] = [M[m], M[a]]; for (let r = 0; r < 6; r++) if (r !== a) { const f = M[r][a] / M[a][a]; for (let c = a; c < 7; c++) M[r][c] -= f * M[a][c]; } }
    const cf = M.map((r, a) => r[6] / r[a]); return (x, y) => cf[0] + cf[1] * x + cf[2] * y + cf[3] * x * x + cf[4] * y * y + cf[5] * x * y; };
  const inGlassBox = c => Math.abs(c.x) < 0.215 && c.y > 1.085 && c.y < 1.205;
  function partsFor(D) {
    if (D._parts !== undefined) return D._parts; const T = texPx(D); if (!T) return null;
    const g = D.geo, P = g.attributes.position.array, UV = g.attributes.uv.array, ix = g.index.array, A = new V3(), B = new V3(), C = new V3();
    const smp = (u, v) => { const x = cl(Math.round(u * T.w), 0, T.w - 1), y = cl(Math.round(v * T.h), 0, T.h - 1), k = (y * T.w + x) * 4; return 0.3 * T.d[k] + 0.59 * T.d[k + 1] + 0.11 * T.d[k + 2]; };
    const TR = [];
    for (let t = 0; t < ix.length; t += 3) {
      A.fromArray(P, ix[t] * 3); B.fromArray(P, ix[t + 1] * 3); C.fromArray(P, ix[t + 2] * 3); const c = A.clone().add(B).add(C).multiplyScalar(1 / 3), n = B.clone().sub(A).cross(_v.copy(C).sub(A)).normalize();
      const u0 = UV[ix[t] * 2], v0 = UV[ix[t] * 2 + 1], u1 = UV[ix[t + 1] * 2], v1 = UV[ix[t + 1] * 2 + 1], u2 = UV[ix[t + 2] * 2], v2 = UV[ix[t + 2] * 2 + 1];
      TR.push({ t, c, n, yMax: Math.max(A.y, B.y, C.y), yMin: Math.min(A.y, B.y, C.y), uv: [(u0 + u1 + u2) / 3, (v0 + v1 + v2) / 3], lum: ((smp(u0, v0) + smp(u1, v1) + smp(u2, v2)) / 3 + smp((u0 + u1 + u2) / 3, (v0 + v1 + v2) / 3)) / 2 });
    }
    let face = null, skinUV = null;
    if (D.name === 'agent') { // 선글라스 둘레 맨살(이마·볼)로 얼굴 곡면을 어림 → 그보다 튀어나온 어두운 면이 선글라스(테 옆면까지)
      const sk = TR.filter(f => f.lum > 95 && f.c.z > 0.08 && f.c.y > 1.02 && f.c.y < 1.25 && Math.abs(f.c.x) < 0.2 && !(Math.abs(f.c.x) < 0.045 && f.c.y < 1.17) && !inGlassBox(f.c));
      face = fitQuad(sk.map(f => [f.c.x, f.c.y, f.c.z])); sk.sort((a, b) => a.lum - b.lum); skinUV = sk.length ? sk[Math.floor(sk.length * 0.45)].uv : null; }
    const part = [], rest = [], info = [];
    for (const f of TR) { const c = f.c, n = f.n, lum = f.lum; let on;
      if (D.name === 'agent') on = (f.yMax < 1.2 && f.yMin > 1.085 && (c.z > 0.06 || (c.z > -0.07 && c.y > 1.14 && Math.abs(c.x) > 0.15)) && Math.abs(c.x) < 0.23 && lum < 75) // 선글라스 (렌즈·테·다리)
        || (inGlassBox(c) && f.yMax < 1.21 && c.z > face(c.x, c.y) + 0.006 && lum < 130 && !(Math.abs(c.x) < 0.04 && lum > 85)) // 얼굴보다 튀어나온 테 옆면
        || (Math.abs(c.x) < 0.215 && c.y > 1.19 && c.y < 1.212 && n.y > 0.3 && c.z > face(c.x, c.y) + 0.006 && lum < 150); // 테 윗면 (눈썹 아랫면은 아래를 봐서 빠진다)
      else on = EYE_POS.some(e => Math.hypot(c.x - e[0], c.y - e[1], c.z - e[2]) < 0.035) && lum < 70 && (n.y > -0.35 || c.y < 1.138) && c.y < 1.155; // 눈 구슬 (눈썹 아래쪽은 빼고)
      const tri = [ix[f.t], ix[f.t + 1], ix[f.t + 2]]; if (on) { part.push(...tri); info.push({ c, n }); } else rest.push(...tri); }
    if (!part.length) return (D._parts = null);
    const all = rest.concat(part); g.setIndex(new THREE.BufferAttribute(all.length > 65535 ? new Uint32Array(all) : new Uint16Array(all), 1)); // 같은 모양, 순서만: [나머지 | 그 부위]
    g.clearGroups(); g.addGroup(0, rest.length, 0); g.addGroup(rest.length, part.length, 1);
    return (D._parts = { tri: part, info, skinUV, face });
  }
  // 재질은 원래 감독관 재질의 '화면 격자에 맞추기'를 그대로 물려받아야 얼굴과 어긋나지 않는다
  const inherit = (m, m0, key) => { if (m0.onBeforeCompile) { m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = () => (m0.customProgramCacheKey ? m0.customProgramCacheKey() : '') + key; } return m; };
  function eyeMat(u) { if (u.D._eyeM) return u.D._eyeM; return (u.D._eyeM = inherit(new THREE.MeshLambertMaterial({ color: 0xff3a22, emissive: 0xa01208, flatShading: true }), u.mesh.material, '-redeye')); }
  const HIDE = new THREE.MeshBasicMaterial({ visible: false });
  // 머리 뼈 기준 좌표 (모델 좌표 → 머리 뼈에 붙일 자리)
  const headLocal = (u, p) => p.clone().applyMatrix4(u.mesh.skeleton.boneInverses[u.D.J.Head]);

  // ---------- 요원 ①: 선글라스 떨어뜨리기 — 떨어지는 안경 조각 + 그 자리를 메우는 얼굴 + 빨간 눈 ----------
  function dropKit(u) {
    const D = u.D, PT = partsFor(D); if (!PT) return null;
    const g = D.geo, P = g.attributes.position.array, UV = g.attributes.uv.array, ix = g.index.array, key = i => Math.round(P[i * 3] * 4e3) + ',' + Math.round(P[i * 3 + 1] * 4e3) + ',' + Math.round(P[i * 3 + 2] * 4e3);
    const restKeys = new Set(), partSet = new Set(PT.tri); const nRest = ix.length - PT.tri.length; for (let t = 0; t < nRest; t++) restKeys.add(key(ix[t]));
    const zAt = PT.face; // 선글라스가 얹혀 있던 얼굴 높이
    const gp = [], gu = [], fp = [], fu = [], sk = PT.skinUV || [0.5, 0.5];
    for (const i of PT.tri) { const p = new V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      gp.push(...headLocal(u, p).toArray()); gu.push(UV[i * 2], UV[i * 2 + 1]);
      const q = p.clone(); if (!restKeys.has(key(i))) { if (Math.abs(p.x) > 0.17 && p.z < 0.1) q.z = cl(zAt(p.x, p.y) - 0.003, p.z - 0.03, p.z - 0.004); else { const ax = Math.abs(p.x); if (ax > 0.15) q.x = Math.sign(p.x) * (0.15 + (ax - 0.15) * 0.35); q.z = Math.min(p.z - 0.001, zAt(q.x, p.y) - 0.002 - Math.max(0, ax - 0.15) * 1.2); } } // 다리는 조금만, 앞은 얼굴 곡면까지(얼굴보다 넓게 튀어나온 양끝은 안으로 접는다)
      fp.push(...headLocal(u, q).toArray()); fu.push(sk[0], sk[1]); }
    const geo = (pos, uv) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.computeVertexNormals(); return G; };
    const base = u.mesh.material, glass = new THREE.Mesh(geo(gp, gu), base), fill = new THREE.Mesh(geo(fp, fu), base);
    glass.frustumCulled = fill.frustumCulled = false; fill.visible = false;
    glass.geometry.computeBoundingBox(); const gc = glass.geometry.boundingBox.getCenter(new V3()); glass.geometry.translate(-gc.x, -gc.y, -gc.z); glass.position.copy(gc); // 떨어질 때 안경 한가운데를 중심으로 돈다
    const em = eyeMat(u), eyes = [];
    for (const sx of [1, -1]) { const x = 0.083 * sx, y = 1.147, e = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0165, 0), em); e.scale.set(1, 1.05, 0.62); e.position.copy(headLocal(u, new V3(x, y, zAt(x, y) - 0.001))); e.visible = false; eyes.push(e); }
    const hb = u.B[D.J.Head]; hb.add(glass); hb.add(fill); eyes.forEach(e => hb.add(e));
    return { glass, fill, eyes, hb, v: new V3(), w: new V3(), hits: 0, free: false };
  }

  // ---------- 요원 ②: 선글라스 렌즈에 '부정행위 감지' 화면 ----------
  const HX0 = -0.215, HX1 = 0.215, HY0 = 1.09, HY1 = 1.2; // 렌즈 화면 그림이 놓이는 모델 좌표 범위 (정면에서 본 평면)
  function hudKit(u) {
    const D = u.D, PT = partsFor(D); if (!PT) return null;
    const g = D.geo, P = g.attributes.position.array, pos = [], uv = [];
    for (let k = 0; k < PT.tri.length; k += 3) { const f = PT.info[k / 3]; if (f.n.z < 0.3 || f.c.z < 0.1) continue; // 앞을 보는 렌즈 면만
      for (let j = 0; j < 3; j++) { const i = PT.tri[k + j], p = new V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).addScaledVector(f.n, 0.0025);
        pos.push(...headLocal(u, p).toArray()); uv.push((p.x - HX0) / (HX1 - HX0), (p.y - HY0) / (HY1 - HY0)); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 132; const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const m = inherit(new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), u.mesh.material, '-lenshud');
    const mesh = new THREE.Mesh(G, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6; const hb = u.B[D.J.Head]; hb.add(mesh);
    return { mesh, cv, tex, hb };
  }
  function drawHud(K, k, t, now) { // k: 켜진 정도, t: 켜진 뒤 흐른 시간
    const c = K.cv, g = c.getContext('2d'), W = c.width, H = c.height, X = x => (x - HX0) / (HX1 - HX0) * W, Y = y => (1 - (y - HY0) / (HY1 - HY0)) * H;
    g.clearRect(0, 0, W, H); if (k <= 0) { K.tex.needsUpdate = true; return; }
    const on = t < 0.16 ? (Math.floor(t * 40) % 2 ? 0.25 : 1) : 1, a = k * on; // 켜질 때 깜박
    const lens = [[-0.205, -0.03], [0.03, 0.205]], y0 = Y(1.186), y1 = Y(1.102), words = ['부정행위', '감지'];
    lens.forEach(([x0, x1], i) => { const L = X(x0), R = X(x1), w = R - L, h = y1 - y0;
      g.fillStyle = `rgba(150,8,4,${0.55 * a})`; g.fillRect(L, y0, w, h); // 렌즈 전체가 붉게
      const sy = y0 + ((t * 0.9 + i * 0.3) % 1) * h; const gr = g.createLinearGradient(0, sy - 14, 0, sy + 2); gr.addColorStop(0, 'rgba(255,40,20,0)'); gr.addColorStop(1, `rgba(255,90,60,${0.8 * a})`); g.fillStyle = gr; g.fillRect(L, sy - 14, w, 16); // 훑는 줄
      g.strokeStyle = `rgba(255,70,50,${0.9 * a})`; g.lineWidth = 3; const m = 8, s = 14; // 모서리 꺾쇠
      for (const [cx, cy, dx, dy] of [[L + m, y0 + m, 1, 1], [R - m, y0 + m, -1, 1], [L + m, y1 - m, 1, -1], [R - m, y1 - m, -1, -1]]) { g.beginPath(); g.moveTo(cx, cy + dy * s); g.lineTo(cx, cy); g.lineTo(cx + dx * s, cy); g.stroke(); }
      const blink = t > 0.5 && Math.floor(now * 4) % 2 ? 0.55 : 1; g.fillStyle = `rgba(255,220,200,${a * blink})`; g.shadowColor = 'rgba(255,40,20,1)'; g.shadowBlur = 10;
      g.font = `700 ${i ? 40 : 34}px Galmuri11, "Apple SD Gothic Neo", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[i], (L + R) / 2, (y0 + y1) / 2 + 2); g.shadowBlur = 0;
    });
    K.tex.needsUpdate = true;
  }

  // ---------- 감독관 자세: 목각 걷기 자세 + 몸 통째로 기울이기·고개·팔 ----------
  const AX = { x: new V3(1, 0, 0), y: new V3(0, 1, 0), z: new V3(0, 0, 1) }, _p = new THREE.Quaternion(), _r = new THREE.Quaternion(), _q = new THREE.Quaternion();
  function turnB(mesh, bone, axis, ang) { if (!bone || !ang) return; _p.identity(); for (let b = bone.parent; b && b !== mesh; b = b.parent) _p.premultiply(b.quaternion); _r.setFromAxisAngle(AX[axis], ang); bone.quaternion.premultiply(_q.copy(_p).invert().multiply(_r).multiply(_p)); }
  // K: 걷기 자세 키(lt rt lk rk la ra) + head(좌우) pitch(숙이기+) roll(갸웃) lArm(왼팔 앞으로 드는 양) lIn(안쪽으로)
  function poseP(u, K) { const PG = window.PROCTOR_GEN, J = u.D.J, B = u.B; PG._setPose(u.D, u.mesh, B, Object.assign({}, PG.STAND, K));
    if (K.roll) { turnB(u.mesh, B[J.neck], 'z', K.roll * 0.4); turnB(u.mesh, B[J.Head], 'z', K.roll * 0.6); }
    if (K.lArm) turnB(u.mesh, B[J.LeftArm], 'x', -K.lArm); if (K.lIn) turnB(u.mesh, B[J.LeftArm], 'y', K.lIn); }
  const STANDK = () => ({ lt: 0, rt: 0, lk: 0, rk: 0, la: 0, ra: 0 });
  const lerpK = (A, B, t) => { const o = {}; for (const k of ['lt', 'rt', 'lk', 'rk', 'la', 'ra', 'lean']) o[k] = (A[k] || 0) + ((B[k] || 0) - (A[k] || 0)) * t; return o; };

  // ---------- 누가 오나 ----------
  let S = null, EXc = null;
  const vis = m => m && m.carve && m.carve.visible && m.carve.userData && m.carve.userData.D;
  const yawTo = (X, x, z) => Math.atan2(X.eye.x - x, X.eye.z - z);
  function pickCatcher(X, by) { // 잡은 감독관이 목각이면 그 사람. 상자 모델로 이미 내 곁에 있으면(답안지 걷기 등) 연출 없이. 그 밖엔 가장 가까운 목각 감독관
    const i0 = E.staff.indexOf(by);
    if (i0 >= 0 && vis(X.staff[i0])) return i0;
    const m0 = i0 >= 0 ? X.staff[i0] : null; if (m0 && m0.root && m0.root.visible && Math.hypot(m0.root.position.x - X.eye.x, m0.root.position.z - X.eye.z) < 1.8) return -1;
    let best = -1, bd = 1e9; X.staff.forEach((m, i) => { if (!vis(m)) return; const d = m.carve.position.distanceTo(X.eye); if (d < bd) { bd = d; best = i; } }); return best;
  }
  const gc0 = getCaught;
  getCaught = function () { // 적발 순간: 규칙은 그대로 정하고(점수·기록), 적발 화면과 그 소리만 연출 뒤로 미룬다
    const X = EXc;
    const can = E && !E.caught && !E.result && !S && X && X.scene && X.layout === 'room' && !X.home && !E.boss && !E.scare && X.eye && X.my && X.AL != null && X.staff.some(vis);
    if (!can) return gc0.apply(this, arguments);
    const c0 = sfx.caught; sfx.caught = () => { }; try { gc0.apply(this, arguments); } finally { sfx.caught = c0; }
    if (!E.caught) return;
    const i = E.scare || E.caughtHow === 'peek' || E.caughtHow === 'ghost' ? -1 : pickCatcher(X, E.caughtBy);
    if (i < 0) { if (!E.scare) sfx.caught(); return; } // 연출 없이 지금처럼
    E.endT = -DMAX; S = { E, i, t: 0, dur: DMAX, init: false, rung: false, quiet0: E.quiet }; E.quiet = true; // 연출 동안 시험장 소리(초침·기침)도 멈춘다. 길이는 다음 화면에서 걸어올 길을 보고 정한다
  };
  window.BUSTFX = { V: 'b2', walk: SMOOTH ? 'smooth' : 'step', agent: AGENT, get S() { return S; }, _parts: partsFor, _drop: u => dropKit(u), _hud: u => hudKit(u), _drawHud: (K, k, t, now) => drawHud(K, k, t, now) }; // _ 는 점검용

  // ---------- 걸어올 길: 통로를 따라 내 줄까지 → 옆으로 내 책상 앞까지 ----------
  function corners(X, P0, F) {
    const pts = [P0.clone()], near = a => Math.abs(P0.x - a) < 0.35;
    if (Math.hypot(P0.x - F.x, P0.z - F.z) > 1.0) {
      let A = near(X.AL) ? X.AL : near(X.AR) ? X.AR : null;
      if (A == null && (P0.z < X.zFront + 0.6 || P0.z > X.zBack - 0.6)) { A = Math.abs(P0.x - X.AL) < Math.abs(P0.x - X.AR) ? X.AL : X.AR; pts.push(new V3(A, 0, P0.z)); } // 칠판 앞·뒤 벽 쪽이면 먼저 통로로
      if (A != null && Math.abs(P0.z - F.z) > 0.05) pts.push(new V3(A, 0, F.z));
    }
    pts.push(F.clone()); return pts;
  }
  const polyLen = pts => { const len = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); len.push(d); L += d; } return { len, L }; };
  function at(pts, len, s) { let i = 0; while (i < len.length - 1 && s > len[i]) { s -= len[i]; i++; } return pts[i].clone().lerp(pts[i + 1], len[i] > 1e-6 ? cl(s / len[i], 0, 1) : 1); }
  function stepPath(pts) { // 끊어 걷기: 같은 거리씩 끊어 한 컷에 한 걸음
    const { len, L } = polyLen(pts), n = cl(Math.round(L / 0.65), 1, 8), out = []; for (let k = 1; k <= n; k++) out.push(at(pts, len, L * k / n)); return out;
  }
  function roundPath(pts) { // 이어 걷기: 꺾이는 곳을 둥글게
    const out = [pts[0].clone()];
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], r = Math.min(0.32, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
      const p0 = b.clone().add(_d.copy(a).sub(b).setLength(r)), p2 = b.clone().add(_d.copy(c).sub(b).setLength(r));
      for (let k = 0; k <= 6; k++) { const t = k / 6; out.push(new V3().addScaledVector(p0, (1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(p2, t * t)); } }
    out.push(pts[pts.length - 1].clone()); const pl = polyLen(out); return { pts: out, len: pl.len, L: pl.L };
  }
  function initSeq(X, cam) {
    const m = X.staff[S.i], g = m.carve, u = g.userData; S.m = m; S.g = g; S.u = u; S.X = X;
    S.p0 = g.position.clone().setY(0); S.yaw0 = g.rotation.y; S.q0 = cam.quaternion.clone(); S.fov0 = cam.fov; S.mat0 = u.mesh.material;
    S.front = new V3(X.eye.x, 0, X.my.z - 0.74); // 내 책상 너머 (얼굴이 내 눈앞 0.45m 쯤에 오게 몸을 기울인다)
    const by = Math.abs(Math.atan2(-(S.p0.x - X.eye.x), -(S.p0.z - X.eye.z))); S.turnT = 0.8 + 0.5 * cl((by - 0.9) / 1.2, 0, 1); // 뒤에 있으면 고개를 조금 더 천천히 돌린다
    S.eyeT = Math.max(1.0, S.turnT); S.walk0 = S.eyeT + 0.45; // 다 돌아본 뒤 한순간에 바뀌고, 잠깐 노려본 뒤 걸어온다
    S.kind = u.D.name === 'agent' ? AGENT : 'eyes'; S.faceL = headLocal(u, new V3(0, 1.14, 0.2));
    const pts = corners(X, S.p0, S.front);
    if (SMOOTH) { S.rp = roundPath(pts); const L = S.rp.L; S.walkT = cl(L / 1.9 + 0.3, 0.7, 2.6); S.arrive = S.walk0 + S.walkT; S.dur = S.arrive + 0.8;
      S.stride = Math.max(0.12, (u.D.step || 0.2) * 2 * g.scale.x); // 한 걸음 길이: 발이 미끄러지지 않게
      const nSteps = Math.max(1, Math.round(L / S.stride)); for (let k = 0; k < nSteps; k++) { const s = (k + 0.5) / nSteps, p = at(S.rp.pts, S.rp.len, S.rp.L * s); wood(S.walk0 + S.walkT * walkInv(s) - S.t, 0.8, cl((p.x - X.eye.x) / 1.5, -0.8, 0.8)); }
    } else { S.path = stepPath(pts); S.stepT = Math.min(0.24, WALK / S.path.length); S.arrive = S.walk0 + S.path.length * S.stepT; S.dur = S.arrive + 0.65;
      S.path.forEach((p, k) => wood(S.walk0 + k * S.stepT - S.t, 1.1, cl((p.x - X.eye.x) / 1.5, -0.8, 0.8))); } // 발소리: 걸음마다 그쪽에서
    S.E.endT = -S.dur + S.t; sound(S.dur, S.eyeT);
    S.others = X.staff.filter((mm, j) => j !== S.i && vis(mm));
    if (S.kind === 'eyes') partsFor(u.D); else if (S.kind === 'drop') S.kit = dropKit(u); else S.kit = hudKit(u);
    S.init = true;
  }
  // 이어 걷기 속도: 처음과 끝만 살짝 느리게 (나머지는 같은 빠르기)
  const walkF = x => { x = cl(x, 0, 1); return 0.55 * x + 0.45 * x * x * (3 - 2 * x); };
  function walkInv(s) { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (walkF(m) < s) a = m; else b = m; } return (a + b) / 2; }
  function placeG(g, p, yaw, lean, roll) { g.position.set(p.x, p.y || 0.004, p.z); g.rotation.set(lean || 0, yaw, roll || 0); }
  function faceW(out) { const u = S.u; return out.copy(S.faceL).applyMatrix4(u.B[u.D.J.Head].matrixWorld); } // 두 눈 사이
  function camAt(cam, tgt, k, fov, sway, now) { // k: 0 = 적발 순간 보던 쪽, 1 = 목표를 본다. 고개는 어깨 너머(YMAX)까지만
    _d.subVectors(tgt, cam.position); const yaw = cl(Math.atan2(-_d.x, -_d.z), -YMAX, YMAX), pitch = Math.atan2(_d.y, Math.hypot(_d.x, _d.z));
    EU.set(pitch, yaw, 0, 'YXZ'); QT.setFromEuler(EU); cam.quaternion.copy(S.q0).slerp(QT, cl(k, 0, 1));
    if (sway) { cam.rotation.x += Math.sin(now * 3) * sway; }
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); } }
  function freezeOthers() { for (const mm of S.others) poseP(mm.carve.userData, STANDK()); } // 다른 감독관은 그 자리에 멈춰 선다

  function change(t, now, X, cam) { // 캐릭터가 바뀌는 순간과 그 뒤
    const u = S.u, on = t >= S.eyeT, k = S.kit;
    if (on && !S.changed) { S.changed = true; sting(S.kind);
      const f = faceW(_v); _d.subVectors(f, cam.position); S.punch = Math.abs(Math.atan2(-_d.x, -_d.z)) < YMAX + 0.05 ? 1 : 0; // 내가 그쪽을 똑바로 볼 수 있을 때만 얼굴로 당긴다
      if (S.kind === 'drop' && k) { k.free = true; X.scene.attach(k.glass); k.fill.visible = true; k.eyes.forEach(e => (e.visible = true)); const fw = _w.set(0, 0, 1).applyQuaternion(S.g.quaternion); k.v.copy(fw).multiplyScalar(0.55).add(_d.set(0, 0.75, 0)); k.w.set(3.2, 0.9, 1.6); k.last = now; }
    }
    if (S.kind === 'eyes') { const fl = on && (t - S.eyeT > 0.09 || (t - S.eyeT) % 0.06 < 0.035); u.mesh.material = fl && u.D._parts ? [S.mat0, eyeMat(u)] : S.mat0; // 켜질 때 한 번 깜박
      if (u.D._eyeM) u.D._eyeM.emissive.setRGB(0.63 + 0.25 * beatK(t), 0.07, 0.03); }
    else if (S.kind === 'drop' && k) { u.mesh.material = on && u.D._parts ? [S.mat0, HIDE] : S.mat0; if (u.D._eyeM) u.D._eyeM.emissive.setRGB(0.63 + 0.25 * beatK(t), 0.07, 0.03);
      if (k.free) fall(k, now, X); }
    else if (S.kind === 'hud' && k) { k.mesh.visible = on; drawHud(k, on ? 1 : 0, t - S.eyeT, now); }
  }
  const beatK = t => { let p = 0; for (const d of S.beats || []) if (t >= d) p = Math.max(p, 1 - (t - d) / 0.35); return p; };
  function fall(k, now, X) { // 떨어진 선글라스: 앞으로 살짝 튀어 바닥에 딱, 한 번 더 튀고 멈춘다
    const dt = cl(now - k.last, 0, 0.05); k.last = now; if (k.rest) return; const G = k.glass;
    k.v.y -= 9.8 * dt; G.position.addScaledVector(k.v, dt); G.rotation.x += k.w.x * dt; G.rotation.y += k.w.y * dt; G.rotation.z += k.w.z * dt;
    if (G.position.y < 0.035 && k.v.y < 0) { G.position.y = 0.035; k.hits++; clack(cl((G.position.x - X.eye.x) / 1.5, -0.8, 0.8));
      if (k.hits >= 2) { k.rest = true; G.rotation.x = Math.round(G.rotation.x / Math.PI) * Math.PI; G.rotation.z = Math.round(G.rotation.z / Math.PI) * Math.PI; } else { k.v.y = 0.9; k.v.x *= 0.4; k.v.z *= 0.4; k.w.multiplyScalar(0.35); } }
  }

  function frame(t, X, cam, now) {
    const g = S.g, u = S.u, P0 = S.p0, F = S.front, me0 = yawTo(X, P0.x, P0.z), KEYS = window.PROCTOR_GEN.KEYS, arrive = S.arrive, D = S.dur;
    const turnK = sm(seg(t, TURN0, TURN0 + 0.75));
    let pos = P0, yaw = S.yaw0, lean = 0, roll = 0; const K = STANDK();
    if (t < S.walk0) { const hy = wrapA(me0 - S.yaw0); yaw = S.yaw0 + hy * sm(seg(t, 0.55, 1.2)); K.head = cl(hy - (yaw - S.yaw0), -1.1, 1.1) * turnK; K.pitch = -0.05; } // 목 먼저, 몸이 따라 돈다
    else if (t < arrive && SMOOTH) { // 이어 걷기: 길을 따라 계속 움직이고, 걸음 자세 4장 사이를 이어서 돈다. 눈은 계속 나를 본다
      const rp = S.rp, x = seg(t, S.walk0, arrive), s = rp.L * walkF(x); pos = at(rp.pts, rp.len, s);
      const ahead = at(rp.pts, rp.len, Math.min(rp.L, s + 0.35)), dir = Math.atan2(ahead.x - pos.x, ahead.z - pos.z), face = yawTo(X, F.x, F.z), endK = sm(seg(s, rp.L - 0.45, rp.L));
      if (S.yawW == null) { S.yawW = yaw0Now(); S.tw = t; } const want = rp.L - s < 0.05 ? face : wrapA(dir + wrapA(face - dir) * endK), dtw = t - S.tw; S.tw = t; S.yawW += wrapA(want - S.yawW) * (1 - Math.exp(-dtw * 9)); yaw = S.yawW; // 몸은 가는 쪽으로 부드럽게 돈다
      const ph = s / S.stride * 2, i0 = Math.floor(ph) % 4, i1 = (i0 + 1) % 4, f = ph - Math.floor(ph), e = f * f * (3 - 2 * f), mv = Math.min(sm(seg(t, S.walk0, S.walk0 + 0.25)), 1 - sm(seg(t, arrive - 0.25, arrive)));
      Object.assign(K, lerpK(STANDK(), lerpK(KEYS[i0], KEYS[i1], e), mv)); roll = -0.06 * (K.lean || 0); delete K.lean;
      const dr = u.D.drop; pos = pos.clone(); pos.y = 0.004 + (dr[0] + ((dr[1 + i0] + (dr[1 + i1] - dr[1 + i0]) * e) - dr[0]) * mv);
      K.head = cl(wrapA(yawTo(X, pos.x, pos.z) - yaw), -1.1, 1.1); K.pitch = -0.05; }
    else if (t < arrive) { const path = S.path, n = path.length, st = Math.min(n, Math.floor((t - S.walk0) / S.stepT) + 1), prev = st > 1 ? path[st - 2] : P0; pos = path[st - 1]; // 끊어 걷기
      yaw = st < n ? Math.atan2(pos.x - prev.x, pos.z - prev.z) : yawTo(X, F.x, F.z); if (st < n) Object.assign(K, KEYS[(st - 1) % 4]); delete K.lean; K.head = st < n ? cl(wrapA(yawTo(X, pos.x, pos.z) - yaw), -1.1, 1.1) : 0; K.pitch = -0.05; }
    else { pos = F; yaw = yawTo(X, F.x, F.z); const k = sm(seg(t, arrive, arrive + 0.4)), r = sm(seg(t, arrive + 0.15, D - 0.04)); lean = 0.34 * k + 0.1 * r; K.pitch = -0.42 * k - 0.08 * r; K.roll = 0.12 * k; K.lArm = 2.0 * r; K.lIn = -0.8 * r; } // 숙이고 안경으로 손
    S.lastYaw = yaw; placeG(g, pos, yaw, lean, roll); poseP(u, K); freezeOthers();
    g.updateMatrixWorld(true); change(t, now, X, cam); const f = faceW(_v);
    const hand = _w.setFromMatrixPosition(u.B[u.D.J.LeftHand].matrixWorld), hk = sm(seg(t, arrive + 0.3, D)); f.lerp(hand, 0.45 * hk);
    // 화면: 그쪽으로 고개를 돌리고(조금 당겨 보고), 바뀌는 순간 얼굴로 확 당겼다가 걸어오면 다시 풀고, 손이 다가오면 넓게
    const base = lerp(S.fov0, 44, sm(seg(t, 0, 0.8))) + 16 * sm(seg(t, arrive - 0.25, D)), dist = f.distanceTo(cam.position), tight = cl(2 * Math.atan(0.62 / dist) * 180 / Math.PI, 15, base);
    const punch = (S.punch || 0) * sm(seg(t, S.eyeT, S.eyeT + 0.09)) * (1 - sm(seg(t, S.walk0 + 0.05, S.walk0 + 0.6)));
    camAt(cam, f, sm(seg(t, 0, S.turnT)), lerp(base, tight, punch), t > arrive ? 0.0025 : 0, now);
  }
  const yaw0Now = () => S.lastYaw != null ? S.lastYaw : S.yaw0;

  function cleanup() { if (!S) return;
    if (S.u) { S.u.mesh.material = S.mat0; const k = S.kit; if (k) { for (const o of [k.glass, k.fill, k.mesh, ...(k.eyes || [])]) if (o && o.parent) o.parent.remove(o); } }
    if (S.E) S.E.quiet = S.quiet0; S = null; }
  (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E0, now, X, cam) => {
    EXc = X; if (!S) return;
    if (S.E !== E0 || E0.result || !E0.caught || (S.X && S.X.scene !== X.scene)) { cleanup(); return; }
    if (!S.init) { const m = X.staff[S.i]; if (!vis(m)) { cleanup(); E0.endT = Math.max(E0.endT, 0); sfx.caught(); return; } S.t = Math.max(0, E0.endT + DMAX); initSeq(X, cam); }
    const t = Math.max(0, E0.endT + S.dur); S.t = t;
    frame(Math.min(t, S.dur), X, cam, now);
    if (t >= S.dur && !S.rung) { S.rung = true; E0.quiet = S.quiet0; sfx.caught(); }
  });

  // ---------- 화면 위 (2D): 심장 박동에 맞춰 번지는 붉은 가장자리, 손이 닿을 때 지직. 연출 동안은 적발 화면을 미룬다 ----------
  function vignette(b, W, H, col, a, r0) { const gr = b.createRadialGradient(W / 2, H / 2, H * (r0 || 0.3), W / 2, H / 2, W * 0.62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(${col},${a})`); b.fillStyle = gr; b.fillRect(0, 0, W, H); }
  function glitch(b, W, H, k, now) { if (k <= 0) return; const n = Math.floor(3 + 10 * k); for (let i = 0; i < n; i++) { const h = Math.abs(Math.sin(i * 12.9898 + Math.floor(now * 20) * 78.233) * 43758.5453) % 1, y = h * H, hh = 1 + ((h * 97) % 1) * 4 * k;
      b.globalAlpha = 0.25 * k; b.fillStyle = i % 3 ? '#ff4a5a' : '#7fe0ff'; b.fillRect(((h * 31) % 1) * 30 - 15, y, W, hh); } b.globalAlpha = 1; }
  function hud(t, b, W, H, now) { const D = S.dur, p = beatK(t);
    vignette(b, W, H, '60,0,8', 0.12 + 0.2 * sm(seg(t, D - 1.7, D - 0.2)) + 0.14 * p, 0.32); glitch(b, W, H, sm(seg(t, D - 0.8, D - 0.05)), now); }
  function wrapOv() {
    const ov0 = window.drawExamOverlays; if (typeof ov0 !== 'function') return;
    window.drawExamOverlays = function (k, L, E0, now) {
      if (!S || S.E !== E0 || !E0.caught || S.t >= S.dur || !S.init) return ov0.apply(this, arguments);
      const c0 = E0.caught; E0.caught = false; try { ov0.apply(this, arguments); } finally { E0.caught = c0; } // 연출 동안은 빨간 적발 화면을 아직 그리지 않는다
      const b = k.b; b.save(); hud(S.t, b, L.W, L.H, now); b.restore();
    };
  }
  wrapOv();
})();
