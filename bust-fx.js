// PROTOTYPE - NOT FOR PRODUCTION
// 적발 연출 B '스르륵' (12-03 승민이 네 안 중에 고름. 시안 a·c·d 는 design/bust-fx/ 에 보관)
//  적발되는 순간 바로 빨간 화면을 띄우지 않고 감독관 연출을 먼저 보여 준 뒤 지금 적발 화면으로 잇는다.
//  0초    소리가 가라앉고 심장 소리. 잡은 감독관이 목을 삐걱 천천히 돌려 나를 본다 (나도 그쪽으로 고개를 돌린다)
//  1초    캐릭터가 한순간에 바뀐다 (화면이 그 얼굴로 확 당겨진다)
//         - 감독관: 까만 구슬 눈이 그대로 빨간 구슬이 된다 (빛 점을 덧붙이지 않고 눈 모양 그대로)
//         - 요원(기본, 12-05 승민 "선글라스 떨어지는 건 어색하고 기괴하니 선글라스를 쓴 채로"): 선글라스를 그대로 쓰고 노려본 뒤 걸어온다 (눈·얼굴은 안 바뀜)
//         - 요원 ?bustagent=drop(지난 안): 선글라스가 툭 떨어져 바닥에 구르고, 밑에서 빨간 눈이 드러난다
//         - 요원 ?bustagent=hud(지난 안): 선글라스 렌즈에 빨간 '부정행위 감지' 화면이 켜진다 (목각 안경도 AI 안경)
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
  const SMOOTH = Q.get('bustwalk') === 'smooth', AGENT = ['drop', 'hud'].includes(Q.get('bustagent')) ? Q.get('bustagent') : 'keep'; // keep = 선글라스 그대로 (기본)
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
  // 빨간 눈 (12-04 승민 "빨간 눈이 너무 이질적, 모델이랑 자연스럽게" → 같은 날 칠한 빨강으로 가자고 함): ?busteye=paint(기본) 빛 없이 붉은 칠 — 원래 재질·텍스처 그대로 눈 구슬 자리만 칠을 바꾼다(명암·반짝이 점 그대로)
  //  · deep 검붉은 칠 (까만 구슬에 붉은 기만, 더 조용하게) · glow 예전(b2·b3) 빛나는 빨강
  const EYE = ['glow', 'deep'].includes(Q.get('busteye')) ? Q.get('busteye') : 'paint';
  function eyeTex(D) { // 눈 구슬 삼각형이 덮는 텍스처 자리에서 어두운 칠만 붉은 칠로 (밝은 반짝이 점은 그대로)
    if (D._eyeTex !== undefined) return D._eyeTex; const PT = D._parts, T = texPx(D); if (!PT || !T) return (D._eyeTex = null);
    const c = document.createElement('canvas'), W = c.width = T.w, H = c.height = T.h, g = c.getContext('2d'), id = g.createImageData(W, H), d = id.data, UV = D.geo.attributes.uv.array, done = new Uint8Array(W * H); d.set(T.d);
    for (let k = 0; k < PT.tri.length; k += 3) { const p = [0, 1, 2].map(j => [UV[PT.tri[k + j] * 2] * W, UV[PT.tri[k + j] * 2 + 1] * H]);
      const x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0]) - 2)), x1 = Math.min(W - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0]) + 2)), y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1]) - 2)), y1 = Math.min(H - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1]) + 2));
      const ar = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]); if (Math.abs(ar) < 1e-6) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = y + 0.5, i = y * W + x; if (done[i]) continue;
        let inside = true; for (let e = 0; e < 3 && inside; e++) { const A = p[e], B = p[(e + 1) % 3], ex = B[0] - A[0], ey = B[1] - A[1], L = Math.hypot(ex, ey) || 1; if (((ex * (py - A[1]) - ey * (px - A[0])) / L) * Math.sign(ar) < -1.6) inside = false; } // 1.6화소 넓혀 잡는다 (틈 없이)
        if (!inside) continue; const o = i * 4, lum = 0.3 * T.d[o] + 0.59 * T.d[o + 1] + 0.11 * T.d[o + 2]; if (lum > 120) continue; done[i] = 1; // 반짝이 점·주변 살갗은 그대로
        const t = Math.min(1, lum / 90); if (EYE === 'deep') { d[o] = 46 + 66 * t; d[o + 1] = 6 + 14 * t; d[o + 2] = 6 + 12 * t; } else { d[o] = 128 + 96 * t; d[o + 1] = 16 + 26 * t; d[o + 2] = 12 + 18 * t; } } }
    g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = D.tex.colorSpace; t.wrapS = D.tex.wrapS; t.wrapT = D.tex.wrapT; t.anisotropy = D.tex.anisotropy; t.needsUpdate = true;
    return (D._eyeTex = t); }
  function eyeMat(u) { const D = u.D; if (D._eyeM) return D._eyeM; const base = (S && S.mat0) || u.mesh.material, tex = EYE !== 'glow' && D.name !== 'agent' ? eyeTex(D) : null;
    if (tex && !Array.isArray(base)) { const m = inherit(base.clone(), base, '-painteye'); m.map = tex; if (m.emissive) m.emissive.setRGB(0, 0, 0); return (D._eyeM = m); } // 원래 재질 그대로 (빛·그림자·격자 맞추기가 얼굴과 같다)
    return (D._eyeM = inherit(new THREE.MeshLambertMaterial({ color: EYE === 'glow' ? 0xff3a22 : EYE === 'deep' ? 0x5c1410 : 0x9c1c14, emissive: EYE === 'glow' ? 0xa01208 : 0x000000, flatShading: true }), base, '-redeye' + EYE)); } // 요원(선글라스 밑 눈)은 텍스처 자리가 없어 색만
  const eyeGlow = t => { const m = S && S.u && S.u.D._eyeM; if (!m || !m.emissive) return; const b = beatK(t);
    if (EYE === 'glow') m.emissive.setRGB(0.63 + 0.25 * b, 0.07, 0.03); else m.emissive.setRGB(0, 0, 0); };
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
  window.BUSTFX = { V: 'b4c', walk: SMOOTH ? 'smooth' : 'step', agent: AGENT, eye: EYE, get caseMode() { return CASE_MODE; }, get btnMode() { return BTN_MODE; }, get bare() { return BARE_ON; }, bareOf: e => bareOf(e || E), get S() { return S; }, _parts: partsFor, _eyeMat: u => eyeMat(u), _drop: u => dropKit(u), _hud: u => hudKit(u), _drawHud: (K, k, t, now) => drawHud(K, k, t, now) }; // _ 는 점검용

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
    S.bare = S.E.layout === 'room' ? bareOf(S.E) : null; if (S.bare === 'goggle') S.bare = null;
    if (S.bare && reachOf(S.bare)) { S.reach = S.bare; S.bare = null; } // 손 뻗기: 지금(안경) 연출 그대로, 대사·적발 화면만 그 장비 모양
    S.press = (S.bare === 'case' || S.bare === 'eraser') && CASE_MODE === 'press';
    if (S.reach) { const e = cam.position, fw = _v.set(S.front.x - e.x, 0, S.front.z - e.z).normalize(); S.reachT = e.clone().addScaledVector(fw, 0.1).add(_w.set(0, -0.2, 0)); }
    if (S.bare) S.dur = S.arrive + (S.press ? PRESS_TAIL : BARE_TAIL[S.bare]); // 맨눈: 도착한 뒤 증거 쪽으로
    S.fovA = lerp(S.fov0, 44, 1) + 16 * sm(seg(S.arrive, S.arrive - 0.25, S.dur));
    S.E.endT = -S.dur + S.t; sound(S.dur, S.eyeT); if (S.bare) { S.bk = bareKit(X, cam); bareSound(S.bk, S.arrive - S.t); }
    S.others = X.staff.filter((mm, j) => j !== S.i && vis(mm));
    if (S.kind === 'eyes') partsFor(u.D); else if (S.kind === 'drop') S.kit = dropKit(u); else if (S.kind === 'hud') S.kit = hudKit(u); // keep: 아무것도 안 바꿈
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

  // ---------- 맨눈일 때 (12-03 승민 A '증거를 집어 든다'): 안경이 없으면 감독관이 장비마다 다른 것을 집어 든다 ----------
  //  필통 폰: 필통을 탁 열어 폰을 들어 보인다 · 지우개 액정: 지우개를 집어 화면을 보인다 · 단추 카메라: 셔츠 단추를 잡아 뜯는다
  //  콘택트렌즈: 펜라이트로 내 눈을 비춘다(렌즈 테두리·회로가 비친다) · 뉴럴링코·제3의 눈: 탐지봉을 내 머리에 댄다(삑삑삑 삐—)
  //  안경·고글 단계는 지금처럼 안경으로 손. 대사와 적발 화면도 그 장비에 맞춘다 (고글은 대사만 '고글'). ?bustbare=0 이면 끈다
  const BARE_ON = Q.get('bustbare') !== '0';
  // 12-04 승민: 필통 폰·지우개·단추 카메라는 '집어 들기'가 어색하다 → 손 뻗기(지금 안경 적발처럼 카메라 쪽으로 손)로. 콘택트·뉴럴링코는 그대로
  //  ?bustcase=press(기본, 12-04 승민 "옆 책상 탁이 더 좋아 보인다") 필통·지우개 바로 옆 책상을 주먹으로 탁 짚으면 그 물건이 떨며 빨개진다 · reach 손 뻗기 · pick b3 집어 들기
  //  ?bustbtn=reach(기본) 손 뻗기(내 가슴 단추 카메라 쪽으로) · pluck b3 단추 뜯기
  const CASE_MODE = ['reach', 'pick'].includes(Q.get('bustcase')) ? Q.get('bustcase') : 'press', BTN_MODE = Q.get('bustbtn') === 'pluck' ? 'pluck' : 'reach';
  const reachOf = k => (k === 'case' || k === 'eraser') ? CASE_MODE === 'reach' : k === 'button' ? BTN_MODE === 'reach' : false;
  const PRESS_TAIL = 1.5, FIST = 0.035;
  function bareOf(E0) { if (!BARE_ON || !E0 || !E0.gear || typeof hudStage !== 'function') return null; const lv = E0.gear.lens || 0, st = hudStage(E0);
    return st === 'case' ? 'case' : st === 'eraser' ? (lv >= 2 ? 'button' : 'eraser') : st === 'contact' ? 'contact' : st === 'brain' ? (lv >= 9 ? 'goggle' : 'brain') : st === 'mil' ? 'goggle' : null; }
  const BARE_LINE = { // 안경을 말하던 여섯 감독관만 바꾼다 (나머지 대사는 어느 장비든 맞다)
    case: { homeroom: '"필통 열어 봐. …이거 뭐야?"', dean: '"수험생, 필통 안에 휴대폰 있죠?"', ta: '"교수님, 여기요! 이 학생 필통에 폰이..."', teacher: '"Is that a phone in your pencil case?"', cnproctor: '"필통 이리 주세요. 검사합니다."', don: '"흥미롭군요. 그 대답은 필통이 한 거죠?"' },
    eraser: { homeroom: '"그 지우개 좀 보자."', dean: '"수험생, 그 지우개 뒤집어 보세요."', ta: '"교수님, 여기요! 지우개에 화면이..."', teacher: '"Excuse me. The eraser, please."', cnproctor: '"지우개 이리 주세요. 검사합니다."', don: '"흥미롭군요. 그 대답은 지우개가 한 거죠?"' },
    button: { homeroom: '"단추에 그거 뭐야?"', dean: '"수험생, 단추에 카메라 달았죠?"', ta: '"교수님, 여기요! 단추에 카메라가..."', teacher: '"What is that on your button?"', cnproctor: '"단추 검사합니다. 움직이지 마세요."', don: '"흥미롭군요. 그 대답은 단추가 한 거죠?"' },
    contact: { homeroom: '"눈 좀 보자. 너 렌즈 꼈지?"', dean: '"수험생, 눈 좀 봅시다. 렌즈 빼 보세요."', ta: '"교수님, 여기요! 이 학생 눈에서 빛이..."', teacher: '"Excuse me. Contacts out, please."', cnproctor: '"렌즈 빼세요. 검사합니다."', don: '"흥미롭군요. 그 대답은 렌즈가 한 거죠?"' },
    brain: { homeroom: '"머리에서 왜 삑 소리가 나니?"', dean: '"수험생, 머리에서 반응이 있네요?"', ta: '"교수님, 여기요! 이 학생 머리에서 삑 소리가..."', teacher: '"Your head is beeping."', cnproctor: '"머리 검사합니다. 움직이지 마세요."', don: '"흥미롭군요. 그 대답은 머릿속 칩이 한 거죠?"' },
  };
  function bareLine(E0) { // 지금 적발 화면에 나갈 대사 [열쇠, 바꿀 대사] (안 바꾸면 null)
    const kind = bareOf(E0); if (!kind || typeof CAUGHT_LINE === 'undefined') return null;
    const who = E0.caughtBy || (E0.T && E0.T.staff[0]), key = who && CAUGHT_LINE[who.type] ? who.type : 'dean', cur = CAUGHT_LINE[key];
    if (kind === 'goggle') return /안경|Glasses/.test(cur) ? [key, cur.replace(/안경/g, '고글').replace(/Glasses/g, 'Goggles')] : null;
    const ln = BARE_LINE[kind] && BARE_LINE[kind][key]; return ln ? [key, ln] : null;
  }
  const BARE_TAIL = { case: 2.15, eraser: 2.15, button: 2.35, contact: 2.05, brain: 2.2 }; // 도착한 뒤 증거를 집어 드는 시간 (지금 안경으로 손 뻗기는 0.65초)
  const _a = new V3(), _b = new V3(), _c = new V3(), _e = new V3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion();
  const boneW = (u, nm, out) => out.setFromMatrixPosition(u.B[u.D.J[nm]].matrixWorld);
  function aimArm(u, tgt, k, side) { // 한 조각 팔을 어깨에서 돌려 손이 tgt 쪽을 가리키게 (k: 0 그대로 ~ 1 다 돌림, side: Left | Right)
    if (k <= 0) return; side = side || 'Left'; const sh = u.B[u.D.J[side + 'Arm']]; S.g.updateMatrixWorld(true);
    const s = boneW(u, side + 'Arm', _a), h = boneW(u, side + 'Hand', _b), v1 = _c.subVectors(h, s).normalize(), v2 = _e.subVectors(tgt, s).normalize();
    _qa.setFromUnitVectors(v1, v2); _qb.slerpQuaternions(Q0, _qa, cl(k, 0, 1)); sh.parent.getWorldQuaternion(_qc);
    sh.quaternion.premultiply(_qa.copy(_qc).invert().multiply(_qb).multiply(_qc)); S.g.updateMatrixWorld(true); }
  function screenTo(obj, eye) { // 물건의 화면(+Y)이 내 눈을 보고, 글자 위쪽(-Z)이 하늘로
    const pos = obj.getWorldPosition(_a), y = _b.subVectors(eye, pos).normalize(), z = _c.set(0, 1, 0).addScaledVector(y, -y.y).normalize().negate(), x = _e.crossVectors(y, z);
    _m4.makeBasis(x, y, z); return _qa.setFromRotationMatrix(_m4); }
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const glowM = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  function bareKit(X, cam) { // 연출에 쓸 물건: 게임에 있는 책상 소품·옷·탐지봉을 빌려 쓰고, 끝나면 그대로 돌려놓는다
    const kind = S.bare, G2 = X.gadget, eye = cam.position.clone(), K = { kind, back: [] };
    const fwd = _a.set(S.front.x - eye.x, 0, S.front.z - eye.z).normalize().clone(), right = new V3(-fwd.z, 0, fwd.x); K.fwd = fwd; K.right = right; K.eye = eye;
    const keep = o => { K.back.push({ o, parent: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible }); };
    const q = S.E.qs[Math.min(S.E.qi, S.E.qs.length - 1)] || {}; K.q = Object.assign({}, q, { aiPick: q.aiPick != null ? q.aiPick : (q.answer != null ? q.answer : 1), conf: q.conf || 92, elim: q.elim || [] });
    K.fake = { qs: [K.q], qi: 0, ai: true, fb: false, scan: 0, pulse: null, dead: null, T: { pulse: null } }; // 들켰을 때 화면: AI가 고른 답 그대로
    if ((kind === 'case' || kind === 'eraser') && G2) {
      const P = kind === 'case' ? G2.pcase : G2.eraser; keep(P); if (kind === 'case') keep(G2.lid);
      K.prop = P; K.desk = P.getWorldPosition(new V3()).add(_b.set(0, 0.02, 0)); K.q0 = P.getWorldQuaternion(new THREE.Quaternion()); X.scene.attach(P); K.p0 = P.position.clone(); K.press = S.press;
      if (K.press) { const bb = new THREE.Box3().setFromObject(P); K.mid = bb.getCenter(new V3()); K.top = K.mid.clone().addScaledVector(fwd, kind === 'case' ? 0.11 : 0.125).addScaledVector(right, kind === 'case' ? 0 : -0.02); K.top.y = bb.min.y + 0.004; // 주먹은 물건 바로 너머 책상을 탁 짚는다 (물건이 주먹에 가리지 않게)
        if (kind === 'case') { const sm0 = new THREE.MeshBasicMaterial({ color: 0xff2a22, transparent: true, opacity: 0, fog: false, depthWrite: false }), seam = new THREE.Mesh(BOX, sm0); seam.scale.set(0.158, 0.006, 0.078); seam.position.set(0, 0.0245, 0); P.add(seam); K.seam = seam; } } // 뚜껑 틈으로 새는 폰 빛
      K.tex = kind === 'case' ? G2.caseT : G2.lcdT; K.face = kind === 'case' ? G2.caseFace : null; K.lid = kind === 'case' ? G2.lid : null; K.cw = kind === 'case' ? 260 : 128; K.ch = kind === 'case' ? 104 : 64;
      K.hold = eye.clone().addScaledVector(fwd, 0.62).addScaledVector(right, -0.06).add(_b.set(0, -0.12, 0)); // 내 눈앞에 들이민다
      const hb = S.u.B[S.u.D.J.RightHand]; K.clip = hb.children.find(o => o.isGroup || o.isMesh) || null; if (K.clip) keep(K.clip); // 소품은 내 왼쪽(감독관의 오른손 쪽): 서류판은 그동안 치운다
    } else if (kind === 'button' && G2 && G2.shirt) {
      const sh = G2.shirt; keep(sh); keep(G2.sArm); G2.stickers.forEach(keep);
      K.btn = sh.children.filter(m => m.isMesh && Math.abs(m.position.y - 0.15) < 1e-3 && Math.abs(m.position.x) < 1e-3 && m.position.z < 0.026); K.btn.forEach(keep); // 맨 위 단추 (가운데 검은 점이 카메라)
      K.sleeve = G2.sArm.children[0]; K.sleeveM = K.sleeve.material; K.sleeve.material = new THREE.MeshLambertMaterial({ color: S.u.D.name === 'agent' ? 0x1b1b20 : 0x4e3a2c }); // 소매 색: 그 감독관 옷
      K.wire = new THREE.Mesh(BOX, glowM(0x15151a)); K.wire.visible = false; sh.add(K.wire);
      K.led = new THREE.Mesh(BOX, glowM(0xff2a2a)); K.led.scale.set(0.006, 0.006, 0.004); K.led.position.set(0.012, 0.15 + 0.008, 0.027); K.led.visible = false; sh.add(K.led);
      K.chest = eye.clone().addScaledVector(fwd, 0.12).add(_b.set(0, -0.42, 0));
      const d = new THREE.Group(); d.visible = false; X.scene.add(d); K.dang = d; // 뜯어 든 단추: 앞은 흰 단추 + 가운데 렌즈, 뒤는 작은 기판, 위아래로 전선
      const pb = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0xe8ecf2 })); pb.scale.set(0.024, 0.024, 0.006); d.add(pb);
      const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.003, 14), glowM(0x07070b)); ln.rotation.x = Math.PI / 2; ln.position.z = 0.0042; d.add(ln);
      const gl = new THREE.Mesh(BOX, glowM(0xcfe6ff)); gl.scale.set(0.0016, 0.0016, 0.001); gl.position.set(-0.0017, 0.0017, 0.006); d.add(gl);
      K.dLedM = glowM(0x3a1010); const dl = new THREE.Mesh(BOX, K.dLedM); dl.scale.set(0.003, 0.003, 0.002); dl.position.set(0.0078, 0.0078, 0.0036); d.add(dl);
      const pcb = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x1f4a2a })); pcb.scale.set(0.02, 0.028, 0.004); pcb.position.z = -0.005; d.add(pcb);
      K.w1 = new THREE.Mesh(BOX, glowM(0x15151a)); K.w2 = new THREE.Mesh(BOX, glowM(0x15151a)); K.w1.visible = K.w2.visible = false; X.scene.add(K.w1); X.scene.add(K.w2);
      K.hold = eye.clone().addScaledVector(fwd, 0.62).addScaledVector(right, 0.08).add(_b.set(0, -0.1, 0)); // 그 단추를 들어 내 눈앞에 보인다 (감독관 왼손 = 내 오른쪽)
    } else if (kind === 'contact') {
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.12, 10), new THREE.MeshLambertMaterial({ color: 0xc8ccd4 })); body.rotation.x = Math.PI / 2; g.add(body);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 10), new THREE.MeshLambertMaterial({ color: 0x2a2c33 })); ring.rotation.x = Math.PI / 2; ring.position.z = 0.054; g.add(ring);
      const clip = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x2a2c33 })); clip.scale.set(0.003, 0.006, 0.05); clip.position.set(0, 0.0105, -0.02); g.add(clip);
      K.bulbM = glowM(0x55585f); const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 10), K.bulbM); bulb.rotation.x = Math.PI / 2; bulb.position.z = 0.061; g.add(bulb);
      g.scale.setScalar(1.45); g.visible = false; X.scene.add(g); K.pen = g; K.tipW = new V3(); // 감독관 주먹이 커서 펜라이트도 키운다
    } else if (kind === 'brain' && G2 && G2.wand) {
      const w = G2.wand.clone(true); w.visible = false; w.scale.setScalar(0.65); K.ledM = glowM(0x3a1010);
      w.traverse(o => { if (o.isMesh && o.material === G2.wandLed) o.material = K.ledM; }); X.scene.add(w); K.wand = w; K.padW = new V3();
      K.temple = eye.clone().addScaledVector(fwd, 0.2).add(_b.set(0, 0.07, 0)); K.side = eye.clone().addScaledVector(right, 0.35).addScaledVector(fwd, 0.25).add(_b.set(0, -0.12, 0)); // 내 오른쪽 아래에서 이마 앞으로 훑어 올라온다
      K.beeps = [0.62, 0.86, 1.06, 1.22, 1.34, 1.44, 1.52, 1.58];
    }
    return K;
  }
  function bareRestore(K) { if (!K) return;
    for (const r of K.back) { const o = r.o; if (r.parent && o.parent !== r.parent) r.parent.add(o); o.position.copy(r.p); o.quaternion.copy(r.q); o.scale.copy(r.s); o.visible = r.v; }
    if (K.sleeve) K.sleeve.material = K.sleeveM; for (const o of [K.wire, K.led, K.pen, K.wand, K.dang, K.w1, K.w2, K.seam]) if (o && o.parent) o.parent.remove(o); }
  function bareSound(K, a0) { // a0: 도착 시각 (지금 기준). 장비마다 소리
    const d = x => a0 + x;
    if (K.press) { noiseAt(0.12, 0.05, d(0.42), 1300, 0.8); // 휙
      toneAt(90, 0.22, 'sine', 0.42, d(0.58)); wood(d(0.58), 1.6); noiseAt(0.06, 0.1, d(0.58), 2200, 1.2); toneAt(620, 0.05, 'triangle', 0.1, d(0.6)); // 쾅 (책상 위 나무)
      toneAt(1760, 0.07, 'square', 0.04, d(0.85)); toneAt(1320, 0.2, 'square', 0.04, d(0.98)); // 삐빅
      for (let i = 0; i < 3; i++) { toneAt(150, 0.32, 'sawtooth', 0.05, d(0.8 + i * 0.42)); toneAt(75, 0.32, 'sine', 0.09, d(0.8 + i * 0.42)); } return; } // 징— 징— 진동
    if (K.kind === 'case') { toneAt(1900, 0.02, 'square', 0.05, d(0.44)); toneAt(720, 0.05, 'triangle', 0.13, d(0.44)); noiseAt(0.04, 0.07, d(0.44), 3000, 2); } // 필통 뚜껑이 탁
    if (K.kind === 'case' || K.kind === 'eraser') { noiseAt(0.14, 0.06, d(0.5), 1500, 0.9); noiseAt(0.18, 0.05, d(0.72), 900, 0.8); // 낚아채고 들어 올리는 옷깃
      toneAt(1760, 0.07, 'square', 0.04, d(1.72)); toneAt(1320, 0.2, 'square', 0.04, d(1.82)); } // 화면이 빨개질 때 삐빅
    if (K.kind === 'button') { noiseAt(0.06, 0.05, d(0.95), 2400, 1.5); toneAt(300, 0.05, 'triangle', 0.12, d(1.02)); noiseAt(0.2, 0.09, d(1.02), 2800, 0.7); // 툭, 실밥 뜯기는 소리
      toneAt(1760, 0.07, 'square', 0.04, d(1.78)); toneAt(1320, 0.2, 'square', 0.04, d(1.88)); }
    if (K.kind === 'contact') { toneAt(3300, 0.012, 'square', 0.05, d(0.6)); noiseAt(0.015, 0.05, d(0.6), 5200, 3); toneAt(7200, 1.2, 'sine', 0.008, d(0.63)); // 딸깍, 아주 가는 윙
      toneAt(1760, 0.07, 'square', 0.035, d(1.35)); toneAt(1320, 0.2, 'square', 0.035, d(1.45)); }
    if (K.kind === 'brain') { K.beeps.forEach((x, i) => toneAt(2900, 0.05, 'square', 0.04 + i * 0.003, d(x), 0.35)); toneAt(2900, 0.55, 'square', 0.05, d(1.64), 0.35); } // 삑 삑 삑삑삑 삐—
  }
  function drawDev(K, red, now) { // 책상 소품 화면: 들킨 답 → 빨간 '적발'
    const g = K.tex.g, w = K.cw, h = K.ch;
    if (!red) drawGadgetScreen(g, K.fake, now, K.kind === 'case' ? 'case' : 'eraser');
    else { g.fillStyle = Math.floor(now * 14) % 3 ? '#c8242a' : '#9a141c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const big = Math.round(h * 0.62); g.font = `400 ${big}px ${typeof TITLE_FONT !== 'undefined' ? TITLE_FONT : 'sans-serif'}`; g.fillText('적발', w / 2, h / 2 + big * 0.36);
      g.globalAlpha = 0.15; g.fillStyle = '#000000'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); g.globalAlpha = 1; }
    K.tex.t.needsUpdate = true; }
  function barePose(a, K) { // 도착한 뒤 몸: [기울기, 갸웃]. K.pitch 숙이기(+)·들기(-)
    const kind = S.bare;
    if (S.press) { const dn = sm(seg(a, 0, 0.4)), sl = seg(a, 0.42, 0.58); K.pitch = 0.42 * dn; K.roll = -0.05 * dn; return [lerp(0.26 * dn, pressLean(), sl * sl), 0]; } // 내려다보다가 → 탁 (내려칠 때 빨라진다)
    if (kind === 'case' || kind === 'eraser') { const dn = sm(seg(a, 0, 0.42)), up = sm(seg(a, 0.7, 1.2)); K.pitch = 0.32 * dn - 0.6 * up; K.roll = -0.05 * dn; return [0.5 * dn - 0.38 * up, 0]; }
    if (kind === 'button') { const dn = sm(seg(a, 0, 0.4)), up = sm(seg(a, 1.02, 1.4)); K.pitch = 0.3 * dn - 0.6 * up; return [0.42 * dn - 0.36 * up, 0]; }
    const k = sm(seg(a, 0, 0.4)); K.pitch = -0.4 * k; K.roll = (kind === 'contact' ? 0.1 : 0.06) * k; return [(kind === 'contact' ? 0.22 : 0.24) * k, 0];
  }
  function pressLean() { // 주먹이 물건 윗면에 닿는 몸 기울기 (처음 한 번 잰다)
    if (S.pLean != null) return S.pLean; const u = S.u, g = S.g, F = S.front, yaw = yawTo(S.X, F.x, F.z), top = S.bk.top, K2 = Object.assign(STANDK(), { pitch: 0.42, roll: -0.05 }), h = new V3(), sh = new V3();
    const gap = L => { placeG(g, F, yaw, L, 0); poseP(u, K2); g.updateMatrixWorld(true); aimArm(u, top, 1, 'Right'); boneW(u, 'RightHand', h); boneW(u, 'RightArm', sh); return top.distanceTo(sh) - h.distanceTo(sh) - FIST; };
    let lo = 0.1, hi = 0.95; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (gap(m) > 0) lo = m; else hi = m; }
    return (S.pLean = (lo + hi) / 2); }
  function wireAt(m, p, q, th) { const l = p.distanceTo(q); m.position.copy(p).add(q).multiplyScalar(0.5); m.scale.set(th, th, Math.max(0.001, l)); m.quaternion.setFromUnitVectors(_e.set(0, 0, 1), _w.subVectors(q, p).normalize()); m.visible = true; }
  function bareAct(a, X, cam, now) { // 도착한 뒤: 팔·물건·카메라. 카메라는 여기서 정한다
    const u = S.u, K = S.bk, kind = S.bare, eye = cam.position, f = faceW(new V3()), fovA = S.fovA;
    let tgt = f.clone(), fov = fovA; const post = [];
    if ((kind === 'case' || kind === 'eraser') && K.prop && K.press) { // 다른 방법: 필통·지우개 바로 옆 책상을 주먹으로 탁 짚는다 → 그 물건이 떨며 빨갛게 (폰이 들킨다)
      if (K.clip) K.clip.visible = false;
      const hov = sm(seg(a, 0.04, 0.4)), sl = seg(a, 0.42, 0.58), slam = sl * sl, hitT = a - 0.58, hit = hitT >= 0;
      aimArm(u, _w.copy(K.top).add(_c.set(0, 0.22 * (1 - slam), 0)), Math.max(hov, slam), 'Right'); // 물건 위로 손을 들었다가 → 내리친다
      const P = K.prop, jig = hit ? Math.exp(-hitT * 16) * Math.abs(Math.sin(hitT * 55)) * 0.006 : 0, buzz = a >= 0.8 ? 1 : 0; P.position.copy(K.p0); P.position.y += jig; // 주먹 밑에서 한 번 튄다
      P.quaternion.copy(K.q0); if (buzz) P.rotateZ(Math.sin(now * 80) * 0.03); // 그리고 징징 떤다 (재난문자 때 필통이 떨던 것처럼)
      if (!K.face) drawDev(K, hit, now); // 지우개 액정은 위를 보니 빨개지는 게 보인다
      if (K.seam) K.seam.material.opacity = hit ? (a >= 0.85 && a < 0.92 || a >= 0.98 && a < 1.1 ? 0.95 : 0.55 + 0.2 * Math.sin(now * 23)) : 0; // 필통: 뚜껑 틈으로 빨간 빛
      const look = sm(seg(a, -0.05, 0.38)), push = sm(seg(a, 0.62, 1.3)); tgt.lerp(_c.copy(K.mid).lerp(f, 0.3 * (1 - look)), look); // 그 사람 눈길을 따라 책상으로
      fov = lerp(lerp(fovA, 46, look), 40, push);
      if (hit) post.push(() => { cam.rotation.x += Math.exp(-hitT * 13) * Math.sin(hitT * 62) * 0.012; }); // 쾅: 화면이 한 번 흔들린다
    } else if ((kind === 'case' || kind === 'eraser') && K.prop) {
      const reach = sm(seg(a, 0.06, 0.48)), lift = sm(seg(a, 0.68, 1.2)), grab = sm(seg(a, 0.5, 0.64)); if (K.clip) K.clip.visible = false;
      aimArm(u, _w.copy(K.desk).lerp(K.hold, lift), Math.max(reach, lift), 'Right');
      const hand = boneW(u, 'RightHand', new V3()), sh = boneW(u, 'RightArm', new V3()), dir = _d.subVectors(hand, sh).normalize(), inHand = hand.clone().addScaledVector(dir, 0.1).add(_b.set(0, 0.11 * lift, 0)); // 주먹 위로 들어 보인다 (주먹에 가리지 않게)
      const P = K.prop, wob = a > 1.2 ? Math.sin(now * 7) * 0.004 : 0; P.position.copy(K.desk).lerp(inHand, grab); P.position.y += wob;
      P.updateMatrixWorld(true); const qF = screenTo(P, eye).clone(); P.quaternion.copy(K.q0).slerp(qF, sm(seg(a, 0.55, 1.15)));
      if (K.lid) { const op = sm(seg(a, 0.4, 0.5)); K.lid.rotation.x = -1.95 * op; K.face.visible = op > 0.04; }
      if (!K.face || K.face.visible) drawDev(K, a >= 1.72, now);
      const look = sm(seg(a, -0.05, 0.4)), both = sm(seg(a, 0.55, 1.0)), push = sm(seg(a, 1.3, 1.62)); tgt.lerp(K.desk, look); // 책상 → 들어 올린 물건과 얼굴 → 물건 화면으로 다가간다
      if (a > 0.5) { _c.copy(P.position).lerp(f, 0.4 * (1 - push)); tgt.copy(K.desk).lerp(_c, both); }
      const dist = P.position.distanceTo(eye), tight = cl(2 * Math.atan(0.1 / dist) * 180 / Math.PI, 12, 40);
      fov = lerp(lerp(lerp(fovA, 40, look), 32, both), tight, push);
    } else if (kind === 'button' && K.btn) {
      const dn = sm(seg(a, 0.22, 0.6)), upc = sm(seg(a, 1.08, 1.42)), raise = sm(seg(a, 1.02, 1.38)), push = sm(seg(a, 1.42, 1.72));
      aimArm(u, _v.copy(K.chest).lerp(K.hold, raise), sm(seg(a, 0.05, 0.45))); // 내 가슴 → 뜯은 단추를 들어 보인다
      const hand = boneW(u, 'LeftHand', new V3()), shd = boneW(u, 'LeftArm', new V3()), dir = new V3().subVectors(hand, shd).normalize();
      const D = K.dang, wob = a > 1.4 ? Math.sin(now * 7) * 0.003 : 0; K.w1.visible = false;
      D.visible = a >= 1.1; D.position.copy(hand).addScaledVector(dir, 0.1).add(_b.set(0, 0.1 + wob, 0)); D.lookAt(eye); // 주먹 위로 들어 보인다, 렌즈는 나를 본다
      if (D.visible) wireAt(K.w2, new V3().copy(D.position).add(_b.set(0, -0.012, 0)), new V3().copy(eye).addScaledVector(K.fwd, 0.22).add(_b.set(0, -0.6, 0)), 0.0018); // 전선은 내 옷 속 기계로
      else K.w2.visible = false;
      K.red = a >= 1.78; K.dLedM.color.setHex(K.red ? 0xff1e1e : Math.floor(now * 5) % 2 ? 0xff3030 : 0x3a1010);
      tgt.lerp(_b.copy(eye).addScaledVector(K.fwd, 0.25).add(_c.set(0, -1, 0)), dn);
      if (upc > 0) tgt.lerp(D.position.clone().lerp(f, 0.45 * (1 - push)), upc);
      const dist = D.position.distanceTo(eye), tight = cl(2 * Math.atan(0.055 / dist) * 180 / Math.PI, 8, 40);
      fov = lerp(lerp(lerp(fovA, 50, dn), 36, upc), tight, push);
      post.push(() => { // 고개를 숙이면 옷이 화면 아래에서 올라온다 (단추 스티커 장면과 같은 자리)
        const G2 = X.gadget, sh = G2.shirt, inn = sm(seg(a, 0.3, 0.62)) * (1 - sm(seg(a, 1.12, 1.36))); sh.visible = inn > 0.002; G2.stickers.forEach(m => (m.visible = false));
        sh.scale.setScalar(0.33); sh.quaternion.copy(cam.quaternion).multiply(_qb.setFromEuler(EU.set(-0.3, 0.05, 0.03, 'XYZ'))); EU.order = 'YXZ';
        _b.set(0, -0.012 - (1 - inn) * 0.3, -0.2).applyQuaternion(cam.quaternion); sh.position.copy(cam.position).add(_b); sh.updateMatrixWorld(true);
        const A = G2.sArm, come = sm(seg(a, 0.55, 0.95)), pull = sm(seg(a, 1.02, 1.3));
        A.position.set(lerp(0.85, 0.075, come) + 0.05 * pull, 0.15 + 0.45 * pull, 0.05 + 0.12 * pull); A.rotation.set(0, -0.2 * pull, 0.2 * pull); // 뜯어서 위로 가져간다
        if (a >= 1.02 && !K.plucked) { K.plucked = true; K.btn.forEach(m => A.attach(m)); K.wire.visible = true; }
        if (K.plucked) { const p = _c.copy(K.btn[0].getWorldPosition(_c)); sh.worldToLocal(p); const s0 = _d.set(0, 0.15, 0.019), len = p.distanceTo(s0);
          K.wire.position.copy(s0).add(p).multiplyScalar(0.5); K.wire.scale.set(0.0035, 0.0035, Math.max(0.001, len)); K.wire.quaternion.setFromUnitVectors(_e.set(0, 0, 1), p.sub(s0).normalize()); K.wire.visible = len > 0.004;
          if (!K.led.parent || K.led.parent !== A) A.attach(K.led); K.led.visible = Math.floor(now * 6) % 2 === 0; }
      });
    } else if (kind === 'contact' && K.pen) {
      const up = sm(seg(a, 0.05, 0.4)), tilt = sm(seg(a, 0.75, 1.05)); // 펜라이트를 얼굴 옆에 세워 들고 딸깍 → 내 눈으로 돌린다
      aimArm(u, f.clone().addScaledVector(K.right, 0.15).addScaledVector(K.fwd, -0.24).add(_b.set(0, -0.06, 0)), up);
      const hand = boneW(u, 'LeftHand', new V3()), adir = new V3().subVectors(hand, boneW(u, 'LeftArm', new V3())).normalize(), P = hand.clone().addScaledVector(adir, 0.1).add(_b.set(0, 0.09, 0)), toE = new V3();
      P.lerp(hand.clone().addScaledVector(adir, 0.13).add(_b.set(0, 0.03, 0)), tilt); toE.subVectors(eye, P).normalize();
      const ax0 = new V3(0, 1, 0).addScaledVector(toE, 0.45).normalize(), ax1 = new V3().copy(eye).add(_b.set(0, -0.025, 0)).sub(P).normalize();
      _qa.setFromUnitVectors(_e.set(0, 0, 1), ax0); _qb.setFromUnitVectors(_e.set(0, 0, 1), ax1); K.pen.quaternion.slerpQuaternions(_qa, _qb, tilt);
      K.pen.visible = a > 0.08; K.pen.position.copy(P); const ax = _e.set(0, 0, 1).applyQuaternion(K.pen.quaternion);
      K.tipW.copy(P).addScaledVector(ax, 0.064 * 1.45); K.align = Math.max(0, ax.dot(_c.subVectors(eye, K.tipW).normalize()));
      const on = a >= 0.6; K.bulbM.color.setHex(on ? 0xffffff : 0x55585f); K.on = on;
      tgt.lerp(_c.copy(f).lerp(K.tipW, 0.5), 0.4 * sm(seg(a, 0.1, 0.5))); fov = lerp(fovA, 40, sm(seg(a, 0.05, 0.5)));
    } else if (kind === 'brain' && K.wand) {
      const up = sm(seg(a, 0.05, 0.3)), sweep = sm(seg(a, 0.25, 0.62)), T = _c.copy(K.side).lerp(K.temple, sweep).clone(); aimArm(u, T, up);
      const hand = boneW(u, 'LeftHand', new V3()), dir = _d.subVectors(T, hand), dl = dir.length(); dir.normalize();
      const sc = K.wand.scale.x, near = Math.min(0.55 * sc, Math.max(0.05, dl - 0.03)); // 탐지봉 머리가 이마 바로 앞에 오게
      K.wand.visible = a > 0.06; K.wand.position.copy(hand).addScaledVector(dir, 0.45 * sc - (0.55 * sc - near));
      K.padW.copy(K.wand.position).addScaledVector(dir, 0.1 * sc);
      const yv = new V3().subVectors(eye, K.padW); yv.addScaledVector(dir, -yv.dot(dir)).normalize(); const xv = new V3().crossVectors(yv, dir);
      _m4.makeBasis(xv, yv, dir); K.wand.quaternion.setFromRotationMatrix(_m4); // 탐지봉 판이 나를 본다 (불빛이 보이게)
      let bp = 0; for (const x of K.beeps) if (a >= x && a < x + 0.05) bp = 1; if (a >= 1.64) bp = Math.floor(now * 30) % 2; K.ledM.color.setHex(bp ? 0xff2a2a : 0x3a1010);
      tgt.lerp(K.padW, 0.55 * sm(seg(a, 0.2, 0.7))); fov = lerp(fovA, 52, sm(seg(a, 0.1, 0.6)));
    }
    camAt(cam, tgt, 1, fov, a > 1.2 ? 0.0015 : 0, now); for (const p of post) p();
  }
  function bareHud(t, b, W, H, now) { // 연출 동안 화면 위: 펜라이트 빛·렌즈 테두리, 탐지봉 삑 소리에 맞춘 붉은 번쩍임·지직
    const K = S.bk; if (!K || t < S.arrive) return; const a = t - S.arrive, cam = S.cam;
    if (K.kind === 'contact' && K.on && cam) { const p = _a.copy(K.tipW).project(cam), x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, al = Math.pow(K.align || 0, 6), g = sm(seg(a, 0.6, 0.66)) * (0.3 + 0.5 * al) * (0.88 + 0.12 * Math.sin(now * 37));
      let gr = b.createRadialGradient(x, y, 0, x, y, W * (0.06 + 0.84 * al)); gr.addColorStop(0, `rgba(255,255,252,${g})`); gr.addColorStop(0.12, `rgba(255,253,240,${0.85 * g})`); gr.addColorStop(0.45, `rgba(255,250,230,${0.35 * g})`); gr.addColorStop(1, 'rgba(255,250,230,0)'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
      gr = b.createLinearGradient(0, y - 3, 0, y + 3); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.6 * g})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); if (al > 0.3) { b.fillStyle = gr; b.fillRect(0, y - 3, W, 6); } // 가로 빛줄기
      const r = sm(seg(a, 0.85, 1.05)), red = a >= 1.35; if (r > 0) { // 빛에 비친 렌즈 테두리와 회로 (빨개지면 들킨 것)
        const col = red ? '255,70,60' : '120,235,255', cx = W / 2, cy = H / 2, rx = W * 0.47, ry = H * 0.62; b.save(); b.globalAlpha = r * (0.75 + 0.25 * Math.sin(now * 20)); b.strokeStyle = `rgba(${col},0.95)`; b.lineWidth = 2;
        b.beginPath(); b.ellipse(cx, cy, rx, ry, 0, 0, 7); b.stroke(); b.lineWidth = 1; b.beginPath(); b.ellipse(cx, cy, rx - 9, ry - 9, 0, 0, 7); b.stroke();
        for (let i = 0; i < 72; i++) { const th = i / 72 * Math.PI * 2, l = i % 6 === 0 ? 24 : i % 2 ? 6 : 12, c = Math.cos(th), s = Math.sin(th), x1 = cx + c * (rx - 9), y1 = cy + s * (ry - 9), x2 = cx + c * (rx - 9 - l), y2 = cy + s * (ry - 9 - l * ry / rx);
          b.beginPath(); b.moveTo(x1, y1); b.lineTo(x2, y2); b.stroke(); if (i % 6 === 0) { b.beginPath(); b.arc(x2, y2, 2.2, 0, 7); b.stroke(); } }
        b.restore(); } }
    if (K.press && cam && a >= 0.58) { const p = _a.copy(K.top).project(cam), x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, on = a >= 0.85 && a < 0.92 || a >= 0.98 && a < 1.1 ? 1 : 0.55 + 0.15 * Math.sin(now * 23); // 주먹 밑에서 새는 빨간 빛 (삐빅에 맞춰 번쩍)
      const gr = b.createRadialGradient(x, y, 0, x, y, W * 0.16); gr.addColorStop(0, `rgba(255,40,36,${0.35 * on})`); gr.addColorStop(1, 'rgba(255,40,36,0)'); b.fillStyle = gr; b.fillRect(0, 0, W, H); }
    if (K.kind === 'button' && cam && K.dang && K.dang.visible && K.red) { const p = _a.copy(K.dang.position).project(cam), x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, g = 0.7 + 0.3 * (Math.floor(now * 14) % 2);
      const gr = b.createRadialGradient(x, y, 0, x, y, W * 0.55); gr.addColorStop(0, `rgba(255,40,40,${0.55 * g})`); gr.addColorStop(1, 'rgba(255,40,40,0)'); b.fillStyle = gr; b.fillRect(0, 0, W, H); } // 렌즈 옆 불이 빨갛게
    if (K.kind === 'brain') { let fl = 0; for (const x of K.beeps) if (a >= x) fl = Math.max(fl, 1 - (a - x) / 0.12); if (a >= 1.64) fl = 0.55 + 0.45 * (Math.floor(now * 30) % 2);
      if (fl > 0) { b.globalAlpha = 0.16 * fl; b.fillStyle = '#ff2030'; b.fillRect(0, 0, W, H); b.globalAlpha = 1; }
      const tear = sm(seg(a, 0.7, 1.7)); if (tear > 0) { glitch(b, W, H, tear, now); if (a >= 1.64 && Math.floor(now * 17) % 3 === 0) { b.globalAlpha = 0.55; b.fillStyle = '#000000'; const y = (Math.sin(now * 91) * 0.5 + 0.5) * H; b.fillRect(0, y, W, 10 + 30 * tear); b.globalAlpha = 1; } } }
  }
  const brainOff = (t, now) => S && S.bk && S.bk.kind === 'brain' && t - S.arrive >= 1.64 && Math.floor(now * 13) % 3 !== 0; // 머릿속 화면이 지직 꺼졌다 켜졌다
  function rr(b, x, y, w, h, r) { b.moveTo(x + r, y); b.arcTo(x + w, y, x + w, y + h, r); b.arcTo(x + w, y + h, x, y + h, r); b.arcTo(x, y + h, x, y, r); b.arcTo(x, y, x + w, y, r); b.closePath(); }
  function bareScreen(k, L, now, o, kind) { // 맨눈 단계의 적발 화면: 안경 화면 대신 그 장비 화면이 빨갛게 (필통 폰 화면 · 지우개 액정 · 둥근 렌즈 시야 · 머릿속)
    const b = k.b, W = L.W, HH = L.H, R = k.R, lv = (E.gear && E.gear.lens) || 0, nm = (E.caughtBy && E.caughtBy.name) || (E.T && E.T.staff[0] && E.T.staff[0].name) || '감독관';
    const cm = CASE_MODE, how = (pick, press) => cm === 'pick' ? pick : cm === 'press' ? press : '정면 주시', got = cm === 'reach' ? '노출됨' : '압수'; // 화면 줄도 그 연출대로 (손 뻗기는 지금 안경 화면처럼 '정면 주시')
    const lines = { case: ['답안봇 2.1', `${nm} ....... ${how('필통 열어 봄', '책상 짚음')}`, `필통 폰 ...... ${got}`, '연결 ......... 끊김'], eraser: ['ERASER-LCD', `${nm} ....... ${how('지우개 뒤집음', '책상 짚음')}`, `지우개 액정 ... ${got}`, '연결 ......... 끊김'],
      button: ['BTN-CAM 1.0', `${nm} ....... ${BTN_MODE === 'pluck' ? '단추 뜯음' : '정면 주시'}`, `단추 카메라 ... ${BTN_MODE === 'pluck' ? '압수' : '노출됨'}`, '연결 ......... 끊김'], contact: ['C-LENS OS', `${nm} ....... 펜라이트`, '렌즈 ......... 노출됨', '연결 ......... 끊김'],
      brain: ['NEURAL-OS', `${nm} ....... 탐지봉 반응`, `${lv >= 8 ? '제3의 눈' : '뉴럴링코'} ...... 노출됨`, '연결 ......... 차단'] }[kind];
    const text = (str, x, y, font, col, align, glow) => { b.font = font; b.textAlign = align; b.textBaseline = 'alphabetic'; b.shadowColor = glow || 'transparent'; b.shadowBlur = glow ? 4 * (k.S || HUD_SCALE) : 0; b.fillStyle = col; b.fillText(str, x, y); b.shadowBlur = 0; b.shadowColor = 'transparent'; };
    b.globalAlpha = 0.55; R(0, 0, W, HH, o.tint); b.globalAlpha = 0.13; for (let y = 0; y < HH; y += 1.5) R(0, y, W, 0.5, '#000000'); b.globalAlpha = 1;
    if (kind === 'eraser' || kind === 'button') { b.globalAlpha = 0.14; for (let x = 0; x < W; x += 3) R(x, 0, 0.7, HH, '#000000'); b.globalAlpha = 1; } // 액정 화소 결
    lines.forEach((ln, i) => text(ln, 65, 60 + i * 15.6, `400 ${12.5 * BOOT_K}px ${BOOT_FONT}`, o.col, 'left', o.glow));
    const jit = (now * 0.29) % 1 < 0.05 ? Math.round(Math.sin(now * 90) * 3) : 0, f = `400 ${75 * TITLE_K}px ${TITLE_FONT}`, y = o.y || 178;
    text(o.big, W / 2 + 2.5 + jit, y, f, 'rgba(255,60,60,0.45)', 'center'); text(o.big, W / 2 - 2 + jit, y, f, 'rgba(60,160,255,0.4)', 'center'); text(o.big, W / 2 + jit, y, f, o.col, 'center', o.glow);
    b.globalAlpha = 0.35; R(0, 165, W, 5, o.col); b.globalAlpha = 0.3; R(0, 260, W, 2, o.col); b.globalAlpha = 1;
    if (o.sub) text(o.sub, W / 2, y + 62, `400 ${13 * BOOT_K}px ${BOOT_FONT}`, o.col, 'center', o.glow);
    b.save(); b.textAlign = 'left';
    if (kind === 'case') { b.fillStyle = '#0a0a0e'; b.beginPath(); b.rect(0, 0, W, HH); rr(b, 9, 7, W - 18, HH - 14, 22); b.fill('evenodd'); // 폰 테두리
      b.beginPath(); rr(b, W / 2 - 36, 7, 72, 12, 6); b.fill(); if (Math.floor(now * 2) % 2) { b.fillStyle = '#ff4a4a'; b.beginPath(); b.arc(30, 30, 3.2, 0, 7); b.fill(); } text('REC', 37, 34, `400 ${10 * BOOT_K}px ${BOOT_FONT}`, '#ff6a6a', 'left');
      b.strokeStyle = o.col; b.lineWidth = 1.2; b.strokeRect(W - 50, 24, 20, 9); b.fillStyle = o.col; b.fillRect(W - 30, 26.5, 2, 4); b.fillRect(W - 48, 26, 5, 5); }
    else if (kind === 'eraser' || kind === 'button') { b.fillStyle = '#111115'; b.beginPath(); b.rect(0, 0, W, HH); rr(b, 14, 12, W - 28, HH - 24, 6); b.fill('evenodd'); b.strokeStyle = 'rgba(255,255,255,0.07)'; b.lineWidth = 1.5; b.beginPath(); rr(b, 14, 12, W - 28, HH - 24, 6); b.stroke(); } // 액정 테
    else if (kind === 'contact') { const cx = W / 2, cy = HH / 2, rx = W * 0.5, ry = HH * 0.7; b.fillStyle = 'rgba(16,0,4,0.86)'; b.beginPath(); b.rect(0, 0, W, HH); b.moveTo(cx + rx, cy); b.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); b.fill('evenodd'); // 둥근 렌즈 시야
      b.strokeStyle = o.col; b.globalAlpha = 0.8; b.lineWidth = 2; b.beginPath(); b.ellipse(cx, cy, rx, ry, 0, 0, 7); b.stroke(); b.lineWidth = 1; b.globalAlpha = 0.45; b.beginPath(); b.ellipse(cx, cy, rx - 9, ry - 9, 0, 0, 7); b.stroke(); b.globalAlpha = 1; }
    else { const gr = b.createRadialGradient(W / 2, HH / 2, HH * 0.35, W / 2, HH / 2, W * 0.66); gr.addColorStop(0, 'rgba(40,0,6,0)'); gr.addColorStop(1, 'rgba(40,0,6,0.88)'); b.fillStyle = gr; b.fillRect(0, 0, W, HH); // 머릿속: 테 없이 가장자리부터 붉게
      b.strokeStyle = 'rgba(255,90,90,0.45)'; b.lineWidth = 1.5; b.beginPath(); rr(b, 7, 7, W - 14, HH - 14, 30); b.stroke(); }
    b.restore();
  }

  function change(t, now, X, cam) { // 캐릭터가 바뀌는 순간과 그 뒤
    const u = S.u, on = t >= S.eyeT, k = S.kit;
    if (on && !S.changed) { S.changed = true; sting(S.kind);
      const f = faceW(_v); _d.subVectors(f, cam.position); S.punch = Math.abs(Math.atan2(-_d.x, -_d.z)) < YMAX + 0.05 ? 1 : 0; // 내가 그쪽을 똑바로 볼 수 있을 때만 얼굴로 당긴다
      if (S.kind === 'drop' && k) { k.free = true; X.scene.attach(k.glass); k.fill.visible = true; k.eyes.forEach(e => (e.visible = true)); const fw = _w.set(0, 0, 1).applyQuaternion(S.g.quaternion); k.v.copy(fw).multiplyScalar(0.55).add(_d.set(0, 0.75, 0)); k.w.set(3.2, 0.9, 1.6); k.last = now; }
    }
    if (S.kind === 'eyes') { const fl = on && (t - S.eyeT > 0.09 || (t - S.eyeT) % 0.06 < 0.035); u.mesh.material = fl && u.D._parts ? [S.mat0, eyeMat(u)] : S.mat0; // 켜질 때 한 번 깜박
      eyeGlow(t); }
    else if (S.kind === 'drop' && k) { u.mesh.material = on && u.D._parts ? [S.mat0, HIDE] : S.mat0; eyeGlow(t);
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
    else if (S.bare) { pos = F; yaw = yawTo(X, F.x, F.z); [lean, roll] = barePose(t - arrive, K); } // 맨눈: 증거 쪽으로
    else { pos = F; yaw = yawTo(X, F.x, F.z); const k = sm(seg(t, arrive, arrive + 0.4)), r = sm(seg(t, arrive + 0.15, D - 0.04)); lean = 0.34 * k + 0.1 * r; K.pitch = -0.42 * k - 0.08 * r; K.roll = 0.12 * k; K.lArm = 2.0 * r; K.lIn = -0.8 * r; if (S.reachT) K.lArm = K.lIn = 0; } // 숙이고 안경으로 손 (맨눈 손 뻗기는 아래 aimArm 으로 카메라 쪽, 조금 낮게)
    S.lastYaw = yaw; placeG(g, pos, yaw, lean, roll); poseP(u, K); freezeOthers();
    if (S.reachT && t >= arrive) aimArm(u, S.reachT, sm(seg(t, arrive + 0.15, D - 0.04)), 'Left'); // 맨눈 손 뻗기(필통 폰·지우개·단추 카메라): 카메라 쪽으로, 안경보다 조금 낮게(가슴께) 손이 다가와 화면에 크게 보인다
    g.updateMatrixWorld(true); change(t, now, X, cam); if (S.bare && t >= arrive) { bareAct(t - arrive, X, cam, now); return; } const f = faceW(_v);
    const hand = _w.setFromMatrixPosition(u.B[u.D.J.LeftHand].matrixWorld), hk = sm(seg(t, arrive + 0.3, D)); f.lerp(hand, 0.45 * hk);
    // 화면: 그쪽으로 고개를 돌리고(조금 당겨 보고), 바뀌는 순간 얼굴로 확 당겼다가 걸어오면 다시 풀고, 손이 다가오면 넓게
    const base = lerp(S.fov0, 44, sm(seg(t, 0, 0.8))) + 16 * sm(seg(t, arrive - 0.25, D)), dist = f.distanceTo(cam.position), tight = cl(2 * Math.atan(0.62 / dist) * 180 / Math.PI, 15, base);
    const punch = (S.punch || 0) * sm(seg(t, S.eyeT, S.eyeT + 0.09)) * (1 - sm(seg(t, S.walk0 + 0.05, S.walk0 + 0.6)));
    camAt(cam, f, sm(seg(t, 0, S.turnT)), lerp(base, tight, punch), t > arrive ? 0.0025 : 0, now);
  }
  const yaw0Now = () => S.lastYaw != null ? S.lastYaw : S.yaw0;

  function cleanup() { if (!S) return;
    if (S.u) { S.u.mesh.material = S.mat0; const k = S.kit; if (k) { for (const o of [k.glass, k.fill, k.mesh, ...(k.eyes || [])]) if (o && o.parent) o.parent.remove(o); } }
    if (S.bk) bareRestore(S.bk); if (S.E) S.E.quiet = S.quiet0; S = null; }
  (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E0, now, X, cam) => {
    EXc = X; if (!S) return; S.cam = cam;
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
    bareHud(t, b, W, H, now); vignette(b, W, H, '60,0,8', 0.12 + 0.2 * sm(seg(t, D - 1.7, D - 0.2)) + 0.14 * p, 0.32); glitch(b, W, H, sm(seg(t, D - 0.8, D - 0.05)), now); }
  function wrapOv() {
    const ov0 = window.drawExamOverlays; if (typeof ov0 !== 'function') return;
    window.drawExamOverlays = function (k, L, E0, now) {
      if (!S || S.E !== E0 || !E0.caught || S.t >= S.dur || !S.init) { const sw = E0 && E0.caught ? bareLine(E0) : null; if (!sw) return ov0.apply(this, arguments); // 맨눈: 안경을 말하던 대사를 그 장비로
        const old = CAUGHT_LINE[sw[0]]; CAUGHT_LINE[sw[0]] = sw[1]; try { return ov0.apply(this, arguments); } finally { CAUGHT_LINE[sw[0]] = old; } }
      const c0 = E0.caught; E0.caught = false; try { if (!brainOff(S.t, now)) ov0.apply(this, arguments); } finally { E0.caught = c0; } // 연출 동안은 빨간 적발 화면을 아직 그리지 않는다
      const b = k.b; b.save(); hud(S.t, b, L.W, L.H, now); b.restore();
    };
  }
  wrapOv();
  if (typeof window.drawLensScreen === 'function') { const ls0 = window.drawLensScreen; window.drawLensScreen = function (k, L, now, o) { // 맨눈 단계의 적발 화면
    const kind = o && o.big === '적발' && typeof E !== 'undefined' && E && E.caught ? bareOf(E) : null; if (!kind || kind === 'goggle') return ls0.apply(this, arguments); return bareScreen(k, L, now, o, kind); }; }
})();
