// [새 틀 5단계 ②] 보스 입실 때 가방 걷기 + 보스 뒤 양날 아이템 6개
// - 12-05 승민: 해외(월가 면접)·외계(인류의 마지막 시험) 보스는 입실 때 가방을 걷어 간다 (가방 장비는 원래 보스전에 안 먹는다: items.js) → 그 장면
// - 12-04 승민 승인 '보스 뒤 양날 아이템 6개': 변호사시험·월가 면접을 붙으면 셋 중 하나를 고른다. 안 골라도 되고, 가방 칸은 안 먹고, 고르면 끝까지 간다
//   변호사시험 뒤: 과열 칩(스캔 2배 · 스캔하다 들키면 의심 1.5배) · 암막 렌즈(들켜도 의심 절반 · 남은 시간 안 보임) · 큰 가방(가방 +2칸 · 의심 한도 100→60)
//   월가 면접 뒤: 뉴럴링코 베타(답 저절로 마킹 · 감독관 경고 전부 꺼짐) · 벼락치기 모드(교시마다 +30초 · 합격선 60→70) · 뒷거래 계약(합격마다 크레딧 +1 · 빨간 등 칸 3→2)
// 새 틀(GLASS.ON)에서만 켜진다. ?boon=0 이면 끈다. 점검: ?boon=chip,neural (그걸 가진 것으로) · 고르는 장면은 exam=bar&scene=results
const BOON = (() => {
  const Q = new URLSearchParams(location.search), ON = typeof GLASS !== 'undefined' && GLASS.ON && Q.get('boon') !== '0';
  const DEF = {
    chip: { n: '과열 칩', up: '스캔이 2배 빨라요', dn: '스캔하다 들키면 의심이 1.5배로 올라요', ic: 'chip' },
    shade: { n: '암막 렌즈', up: '들켜도 의심이 절반만 올라요', dn: '남은 시간이 안 보여요', ic: 'shade' },
    bigbag: { n: '큰 가방', up: '가방이 2칸 커져요', dn: '의심 한도가 100에서 60으로 줄어요', ic: 'bag' },
    neural: { n: '뉴럴링코 베타', up: '답이 저절로 마킹돼요', dn: '감독관 경고가 전부 꺼져요', ic: 'brain' },
    cram: { n: '벼락치기 모드', up: '교시마다 시험 시간 +30초', dn: '합격선이 60점에서 70점으로 올라요', ic: 'bolt' },
    deal: { n: '뒷거래 계약', up: '합격할 때마다 크레딧 +1', dn: '빨간 등이 2개만 켜져도 조사실', ic: 'deal' },
  };
  const SETS = { bar: ['chip', 'shade', 'bigbag'], ibank: ['neural', 'cram', 'deal'] }, SETN = { bar: '변호사시험', ibank: '월가 면접' };
  const st = () => { if (!G.boon) G.boon = { have: [], seen: {} }; return G.boon; };
  const has = id => ON && typeof G !== 'undefined' && !!G && !!G.boon && G.boon.have.includes(id);
  function checkSet(v) { if (!ON) return; const S = st(); S.have = String(v).split(',').filter(id => DEF[id]); S.have.forEach(id => { for (const k in SETS) if (SETS[k].includes(id)) S.seen[k] = true; }); }

  // ---- 효과 (game.js·items.js·exam-art.js·art.js·hub-ui.js·world3d.js 곳곳에서 부른다) ----
  const scanK = () => has('chip') ? 0.5 : 1; // 스캔 시간
  const riskK = hold => (hold && has('chip') ? 1.5 : 1) * (has('shade') ? 0.5 : 1); // 보는 중에 위험한 짓을 할 때 오르는 의심
  const clockOff = () => has('shade') && typeof E !== 'undefined' && !!E && !E.finalQ; // 남은 시간이 안 보인다 (마지막 문제는 원래 --:--)
  const susMax = () => has('bigbag') ? 0.6 : 1; // 의심 한도
  const susTxt = () => has('bigbag') ? ' / 60' : ''; // 의심 숫자 옆에 한도를 같이 쓴다
  const bagAdd = () => has('bigbag') ? 2 : 0;
  const autoAll = () => has('neural');
  const warnOff = () => has('neural') && typeof E !== 'undefined' && !!E;
  const timeAdd = () => has('cram') ? 30 : 0;
  const passAdd = () => has('cram') ? 0.1 : 0;
  const passCr = () => has('deal') ? 1 : 0;
  const lampMax = () => has('deal') ? 2 : 3;

  // 뉴럴링코 베타: 렌즈에 그리는 동안만 감독관이 '보는 중·돌아보는 중·예감'이 아닌 것처럼, 의심이 '오르는 중'이 아닌 것처럼 꾸민다 (의심 숫자·붉은 테 굵기는 그대로) (3D 세상의 감독관은 그대로 돌아본다)
  const MASK = { watch: 1, tell: 1, peek: 1, check: 1 };
  function masked(E0, fn) {
    if (!warnOff() || !E0 || !E0.staff) return fn();
    const keep = E0.staff.map(s => [s.phase, s.pre]), dg = E0.danger, rs = E0.rising, pr = E0.gear && E0.gear.predict, mo = E0.mole && E0.mole.phase;
    E0.staff.forEach(s => { if (MASK[s.phase]) s.phase = 'stand'; s.pre = false; }); E0.danger = false; E0.rising = false; if (E0.gear) E0.gear.predict = 0; if (E0.mole) E0.mole.phase = 'idle';
    try { return fn(); } finally { E0.staff.forEach((s, i) => { s.phase = keep[i][0]; s.pre = keep[i][1]; }); E0.danger = dg; E0.rising = rs; if (E0.gear) E0.gear.predict = pr; if (E0.mole) E0.mole.phase = mo; }
  }

  // ---- 보스 입실: 가방 걷기 ----
  const bagScene = T => ON && !!T && !!window.BOSS && !!BOSS[T.id] && Q.get('boss') !== 'old';
  function bagIntro(E0, T) { // game.js startExam (물 검사·스티커 다음)
    if (!bagScene(T)) return false;
    const S = typeof ITEMS !== 'undefined' ? ITEMS.st() : null, n = S ? S.pack.filter(id => S.own.includes(id)).length : 0;
    E0.intro = { kind: 'bag', t: 0, dur: 4.2, n, alien: T.id === 'hle' }; return true;
  }
  function introStep(I, at) { // game.js 입실 장면 update: 소리
    if (I.alien) { if (at(0.8)) sfx.pulse(); if (at(1.3)) sfx.warp(); if (at(2.5)) sfx.zoom(); }
    else { if (at(1.3)) sfx.hand(); if (at(2.3)) sfx.door(); }
  }
  function drawBagIntro(k, L, E0, now) { // 아래에서 감싼 drawIntro 가 kind 'bag' 이면 부른다
    const I = E0.intro, t = I.t, W = L.W, HH = L.H, who = E0.T.staff[0].name, say = s => k.SUB(`${who}: "${s}"`, W / 2, HH - 48, 12, '#ffffff', 'center'), me = s => k.SUB(s, W / 2, HH - 48, 12, '#ffffff', 'center');
    if (I.alien) {
      if (t < 2.6) say('모든 소지품을 회수한다. 시야 장치만 허용한다.'); else me(I.n ? '(가방이 빛에 빨려 갔다. 안경만 남았다.)' : '(빈 가방이라 상관없다. 안경만 있으면 된다.)');
      if (t > 0.8 && t < 2.6) { k.b.globalAlpha = (Math.floor(now * 12) % 2 ? 0.12 : 0.05) * Math.min(1, (t - 0.8) * 3); k.R(0, 0, W, HH, '#ff2030'); k.b.globalAlpha = 1; }
    } else { if (t < 2.5) say('소지품은 가방째 비서에게 맡기시죠. 안경만 쓰고 앉으세요.'); else me(I.n ? '(가방을 뺏겼다. 안경만 남았다.)' : '(빈 가방이라 상관없다. 안경만 있으면 된다.)'); }
  }

  // 3D: 내 가방(고시원 문고리의 목각 가방 모델)을 화면 왼쪽 아래에 두고, 월가는 비서의 손이 집어 가고 외계는 감독관 Ω 의 빛이 빨아들인다 (world3d.js 가 매 프레임 부른다)
  let RIG = null, GEO = null, loading = false;
  const b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  function load(A) {
    if (GEO || loading) return; loading = true; const THREE = A.THREE;
    fetch('assets/gear/g_bag.json?v=g1').then(r => r.json()).then(m => {
      const buf = b64(m.data); let o = 0; const take = n => { const a = buf.slice(o, o + n); o += n; return a; };
      const q = new Int16Array(take(m.n * 6)), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = q[i] / m.q;
      const uv = new Float32Array(take(m.n * 8)), ix = new Uint16Array(take(m.tris * 6)), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); g.center();
      const tx = new THREE.Texture(), img = new Image(); tx.flipY = false; img.onload = () => { tx.image = img; tx.needsUpdate = true; GEO = { g, tx }; }; img.src = 'assets/gear/g_bag.jpg?v=g1';
    }).catch(e => { loading = false; console.warn('boon bag', e); });
  }
  function bagGeo(A) { load(A); return GEO; } // [5단계 ③] 캘리포니아 탐지견 장면도 같은 가방 모델을 쓴다 (exam-venue.js)
  function rig(A) {
    if (RIG) return RIG; if (!GEO || !A.EX || !A.EX.scene) return null; const THREE = A.THREE;
    const top = (m, ro) => { m.renderOrder = ro; m.material.transparent = true; m.material.fog = false; return m; };
    const root = new THREE.Group(), bagM = new THREE.MeshLambertMaterial({ map: GEO.tx, emissive: 0x2a2018 }), bag = top(new THREE.Mesh(GEO.g, bagM), 9990);
    bag.rotation.y = -Math.PI / 2; bag.onBeforeRender = r => r.clearDepth(); // 책상·탁자에 묻히지 않게 맨 위에 그린다
    const bagP = new THREE.Group(); bagP.add(bag); root.add(bagP);
    const arm = new THREE.Group(), box = (w, h, d, c, x) => { const m = top(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.55) })), 9991); m.position.x = x; arm.add(m); return m; };
    box(1.2, 0.15, 0.14, 0x2c3140, 0.66); box(0.06, 0.155, 0.145, 0xf2f2f2, 0.06); box(0.13, 0.1, 0.09, 0xd9a57c, -0.03); box(0.05, 0.035, 0.08, 0xc8946c, -0.1); root.add(arm); // 정장 소매 · 흰 셔츠 끝 · 손 · 엄지
    const beam = top(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.012, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), 9989);
    root.add(beam); A.EX.scene.add(root); root.visible = false;
    return (RIG = { root, bagP, bagM, arm, beam, THREE });
  }
  const V = {};
  function world(E0, now, A) { // world3d.js: HAZ3D 다음
    const I = E0 && E0.intro && E0.intro.kind === 'bag' ? E0.intro : null;
    if (!I) { if (RIG) RIG.root.visible = false; if (E0 && E0.T && bagScene(E0.T)) load(A); return; }
    load(A); const R = rig(A); if (!R) return;
    const THREE = R.THREE, cam = A.EX.cam, t = I.t, ease = A.ease, clamp = A.clamp, lerp = A.lerp;
    if (!V.a) { V.a = new THREE.Vector3(); V.b = new THREE.Vector3(); V.c = new THREE.Vector3(); V.up = new THREE.Vector3(0, 1, 0); }
    R.root.visible = true; R.root.position.copy(cam.position); R.root.quaternion.copy(cam.quaternion); // 카메라에 붙인다 (방이 달라도 화면 같은 자리)
    const inn = ease(clamp(t / 0.35, 0, 1)), S = I.alien ? 0.2 : 0.16, bx = I.alien ? -0.15 : 0.12, by = (I.alien ? -0.105 : -0.1) - (1 - inn) * 0.25, bz = I.alien ? -0.42 : -0.45;
    R.beam.visible = false; R.arm.visible = !I.alien;
    if (I.alien) { // 감독관 Ω 의 붉은 빛이 가방을 들어 올려 눈 쪽으로 빨아들인다
      const lift = ease(clamp((t - 1.2) / 1.4, 0, 1)), gone = t > 2.6;
      R.bagP.visible = !gone; R.bagP.position.set(lerp(bx, 0, lift), lerp(by, 0.04, lift), lerp(bz, -5.5, lift * lift)); R.bagP.scale.setScalar(S * (1 - 0.6 * lift)); R.bagP.rotation.set(0.25 + lift * 2.4, 0.5 + lift * 3.1, lift * 1.2);
      R.bagM.emissive.setHex(t > 0.8 && Math.floor(now * 12) % 2 ? 0x6a1010 : 0x2a2018);
      if (t > 0.8 && !gone) { const p0 = V.a.set(0, 0.05, -7), p1 = V.b.copy(R.bagP.position), len = p0.distanceTo(p1), w = 1 + 0.3 * Math.sin(now * 30);
        R.beam.visible = true; R.beam.position.copy(p0).add(p1).multiplyScalar(0.5); R.beam.scale.set(w, len, w); R.beam.quaternion.setFromUnitVectors(V.up, V.c.copy(p1).sub(p0).normalize()); R.beam.material.opacity = 0.35 + 0.2 * Math.sin(now * 40); }
    } else { // 월가: 내 오른쪽에 둔 가방을, 옆에 선 비서의 손이 오른쪽 아래에서 들어와 손잡이를 잡고 들고 나간다
      const reach = ease(clamp((t - 0.7) / 0.6, 0, 1)), away = ease(clamp((t - 1.45) / 0.85, 0, 1)), top0 = by + S * 0.46;
      const hx = lerp(0.5, bx + 0.01, reach) + away * 0.75, hy = lerp(-0.3, top0, reach) + away * 0.02;
      R.arm.position.set(hx, hy, bz + 0.01); R.arm.rotation.set(0, -0.35, -0.75 + away * 0.25); R.arm.scale.setScalar(0.2);
      R.bagP.visible = true; R.bagP.position.set(bx + away * 0.75, by + away * 0.02 + Math.sin(away * Math.PI) * 0.03, bz); R.bagP.rotation.set(0.15, -0.45 + away * 0.3, away * 0.25); R.bagP.scale.setScalar(S); R.bagM.emissive.setHex(0x3a3024);
    }
  }

  // ---- 보스 뒤 고르기 (결과 화면) ----
  function offer(T, passed, tut) { // game.js finishExam 끝 (RZ 를 만든 뒤)
    if (!ON || !passed || tut || !SETS[T.id] || st().seen[T.id] || typeof RZ === 'undefined' || !RZ) return;
    RZ.boon = { set: T.id, arm: null, done: false, rects: [] };
  }
  function pick(R0, id) {
    const S = st(); S.seen[R0.set] = true; R0.done = true; R0.got = id || null; R0.msgT = now;
    if (id) { S.have.push(id); sfx.buy(); addNews('reg', `보스 선물: ${DEF[id].n} (${DEF[id].up} · 대신 ${DEF[id].dn})`); }
    else sfx.flip();
    save();
  }
  const DELAY = 1.1; // 결과 카드가 먼저 보이고 나서 뜬다
  function resultsInput() { // game.js results.update 맨 앞: 고르는 동안은 결과 화면 단추가 안 눌린다
    const R0 = typeof RZ !== 'undefined' && RZ && RZ.boon; if (!R0 || R0.done) return false;
    const taps = takeTaps(); if (RZ.shownAt == null || now - RZ.shownAt < DELAY) return true;
    const choose = key => { if (R0.arm === key) pick(R0, key === 'skip' ? null : key); else { R0.arm = key; sfx.flip(); } };
    for (const [x, y] of taps) { const r = R0.rects.find(o => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h); if (r) { choose(r.key); return true; } }
    const ids = SETS[R0.set];
    for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1)) || pressed('Numpad' + (i + 1))) { choose(ids[i]); return true; }
    if (pressed('Digit0') || pressed('Numpad0') || pressed('KeyX')) { choose('skip'); return true; }
    if ((pressed('Enter') || pressed('Space')) && R0.arm) { pick(R0, R0.arm === 'skip' ? null : R0.arm); return true; }
    return true;
  }
  const josa = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '을' : '를'; };
  function wrap(k, s, w, fs, wt) { const out = []; let line = ''; for (const word of s.split(' ')) { const t = line ? line + ' ' + word : word; if (k.TW(t, fs, wt) > w && line) { out.push(line); line = word; } else line = t; } if (line) out.push(line); return out; }
  function rr(b, x, y, w, h, r) { b.beginPath(); if (b.roundRect) b.roundRect(x, y, w, h, r); else b.rect(x, y, w, h); }
  function icon(b, ic, x, y, s) { // 도형 그림 (12-06 승민 icons B: 상점 장비와 같은 결)
    const u = s / 40; b.save(); b.translate(x, y); b.scale(u, u); rr(b, 0, 0, 40, 40, 7); b.fillStyle = '#eef1f6'; b.fill();
    const R = (px, py, w, h, c) => { b.fillStyle = c; b.fillRect(px, py, w, h); }, D = (px, py, r, c) => { b.fillStyle = c; b.beginPath(); b.arc(px, py, r, 0, 7); b.fill(); }, P = (pts, c) => { b.fillStyle = c; b.beginPath(); pts.forEach(([px, py], i) => i ? b.lineTo(px, py) : b.moveTo(px, py)); b.closePath(); b.fill(); };
    const L2 = (x0, y0, x1, y1, c, w) => { b.strokeStyle = c; b.lineWidth = w; b.beginPath(); b.moveTo(x0, y0); b.lineTo(x1, y1); b.stroke(); }, ink = '#1d2433';
    if (ic === 'chip') { R(11, 13, 18, 18, ink); R(14, 16, 12, 12, '#e8453e'); for (let i = 0; i < 3; i++) { R(14 + i * 5, 8, 2, 5, ink); R(14 + i * 5, 31, 2, 5, ink); R(6, 16 + i * 5, 5, 2, ink); R(29, 16 + i * 5, 5, 2, ink); } for (let i = 0; i < 3; i++) { b.strokeStyle = '#ff8a3a'; b.lineWidth = 1.6; b.beginPath(); b.moveTo(13 + i * 7, 7); b.quadraticCurveTo(15 + i * 7, 4, 13 + i * 7, 1); b.stroke(); } }
    else if (ic === 'shade') { R(5, 17, 30, 3, ink); D(13, 22, 8, '#11131a'); D(27, 22, 8, '#11131a'); D(10, 19, 2, '#5a6478'); D(24, 19, 2, '#5a6478'); }
    else if (ic === 'bag') { b.strokeStyle = ink; b.lineWidth = 3; b.beginPath(); b.arc(20, 14, 7, Math.PI, 0); b.stroke(); rr(b, 5, 13, 30, 23, 4); b.fillStyle = '#c9a26a'; b.fill(); R(5, 20, 30, 3, '#8a5a32'); R(17, 18, 6, 7, ink); P([[31, 5], [35, 5], [35, 1], [37, 1], [37, 5], [40, 5], [40, 7], [37, 7], [37, 11], [35, 11], [35, 7], [31, 7]], '#2a9a5a'); }
    else if (ic === 'brain') { D(20, 20, 13, '#c9a0ff'); D(20, 20, 9, '#eef1f6'); for (const [a, c] of [[0, '#7b5cc4'], [2.1, '#7b5cc4'], [4.2, '#7b5cc4']]) { L2(20, 20, 20 + Math.cos(a) * 13, 20 + Math.sin(a) * 13, c, 2); D(20 + Math.cos(a) * 13, 20 + Math.sin(a) * 13, 3, c); } D(20, 20, 3.5, '#7b5cc4'); }
    else if (ic === 'bolt') { P([[23, 3], [10, 23], [19, 23], [15, 37], [30, 15], [21, 15], [26, 3]], '#f5cc4a'); b.strokeStyle = ink; b.lineWidth = 1.5; b.stroke(); }
    else if (ic === 'deal') { R(9, 5, 22, 30, '#b9c0cc'); R(10, 6, 20, 28, '#ffffff'); R(13, 11, 14, 1.6, '#9aa4b4'); R(13, 15, 14, 1.6, '#9aa4b4'); R(13, 19, 9, 1.6, '#9aa4b4'); D(25, 28, 6, '#e8453e'); D(25, 28, 4, '#ff8a80'); L2(12, 29, 19, 27, ink, 1.5); }
    b.restore();
  }
  function drawPick(k, L) { // game.js results.draw 맨 끝
    const R0 = typeof RZ !== 'undefined' && RZ && RZ.boon; if (!R0) return;
    const b = k.b, W = L.W, HH = L.H, T = k.T;
    if (R0.done) { const a = 1 - Math.max(0, (now - R0.msgT - 1.2) / 0.4); if (a <= 0) return; b.save(); b.globalAlpha = Math.min(1, a);
      const s = R0.got ? `${DEF[R0.got].n}${josa(DEF[R0.got].n)} 챙겼다 · 끝까지 간다` : '아무것도 안 골랐다', tw = k.TW(s, 12, 800); rr(b, W / 2 - tw / 2 - 14, 168, tw + 28, 26, 8); b.fillStyle = 'rgba(24,26,34,0.94)'; b.fill(); T(s, W / 2, 181, 12, R0.got ? '#ffd678' : '#c9d0dc', 'center', 800); b.restore(); return; }
    if (RZ.shownAt == null || now - RZ.shownAt < DELAY) return;
    const a = Math.min(1, (now - RZ.shownAt - DELAY) / 0.3), ids = SETS[R0.set], px = 66, pw = W - 132, py = 52, ph = 252, cw = 150, gap = 10, cx0 = W / 2 - (cw * 3 + gap * 2) / 2, cy = py + 52, ch = 150;
    b.save(); b.globalAlpha = a; b.fillStyle = 'rgba(0,0,0,0.55)'; b.fillRect(0, 0, W, HH);
    rr(b, px + 1, py + 4, pw, ph, 12); b.fillStyle = 'rgba(0,0,0,0.35)'; b.fill(); rr(b, px, py, pw, ph, 12); b.fillStyle = 'rgba(24,26,34,0.97)'; b.fill(); b.strokeStyle = 'rgba(255,214,120,0.85)'; b.lineWidth = 1.2; b.stroke();
    T(`AI마켓 VIP · ${SETN[R0.set]} 합격 선물`, px + 16, py + 18, 13, '#ffd678', 'left', 800); T('하나만 · 안 골라도 돼요', px + pw - 16, py + 18, 9.5, '#9aa3b4', 'right', 700);
    T('셋 다 세지만 단점이 붙어 있어요. 가방 칸은 안 먹고, 고르면 끝까지 가요.', px + 16, py + 36, 9, '#c9d0dc', 'left', 700);
    R0.rects = [];
    ids.forEach((id, i) => { const d = DEF[id], x = cx0 + i * (cw + gap), arm = R0.arm === id;
      rr(b, x, cy, cw, ch, 9); b.fillStyle = arm ? '#24324a' : '#1c2230'; b.fill(); b.strokeStyle = arm ? '#ffffff' : 'rgba(255,214,120,0.35)'; b.lineWidth = arm ? 2 : 1; b.stroke();
      icon(b, d.ic, x + 10, cy + 10, 34); T(d.n, x + 52, cy + 22, 12.5, '#ffffff', 'left', 800); T(String(i + 1), x + cw - 10, cy + 14, 9, '#6f7a8c', 'right', 800);
      let y = cy + 58; T('좋은 점', x + 10, y - 2, 8, '#8dffa8', 'left', 800); y += 11; for (const ln of wrap(k, d.up, cw - 20, 9.5, 700).slice(0, 2)) { T(ln, x + 10, y, 9.5, '#e8fff0', 'left', 700); y += 12; }
      y = cy + 100; T('대신', x + 10, y - 2, 8, '#ff8a8a', 'left', 800); y += 11; for (const ln of wrap(k, d.dn, cw - 20, 9.5, 700).slice(0, 2)) { T(ln, x + 10, y, 9.5, '#ffe2e2', 'left', 700); y += 12; }
      T(arm ? '한 번 더 누르면 결정' : '고르기', x + cw / 2, cy + ch - 10, 9.5, arm ? '#ffffff' : '#ffd678', 'center', 800);
      R0.rects.push({ x, y: cy, w: cw, h: ch, key: id }); });
    const sw = 150, sx = W / 2 - sw / 2, sy = cy + ch + 12, sk = R0.arm === 'skip';
    rr(b, sx, sy, sw, 24, 7); b.fillStyle = sk ? '#3a3f4c' : '#262a34'; b.fill(); b.strokeStyle = sk ? '#ffffff' : 'rgba(200,205,215,0.4)'; b.lineWidth = sk ? 2 : 1; b.stroke();
    T(sk ? '한 번 더 누르면 안 고름' : '안 고르기 · 0', W / 2, sy + 12, 10, '#c9d0dc', 'center', 800); R0.rects.push({ x: sx, y: sy, w: sw, h: 24, key: 'skip' });
    b.restore();
  }
  function list() { return ON && typeof G !== 'undefined' && G && G.boon ? G.boon.have.map(id => DEF[id]) : []; } // AI마켓 '내 장비' 탭에 가진 장비 뒤로 카드가 붙는다 (items.js drawCards)
  function card(k, d, cx, cy, cw, ch) { // '내 장비' 카드 (상점 카드와 같은 크기·글씨, 팔기 단추 자리에 '팔 수 없어요')
    const b = k.b, T = k.T; k.R(cx, cy, cw, ch, '#ffffff'); k.frame(cx, cy, cw, ch, '#d9a520', 2);
    icon(b, d.ic, cx + 8, cy + 8, 46);
    const nl = wrap(k, d.n, cw - 70, 15, 800).slice(0, 2); nl.forEach((ln, j) => T(ln, cx + 62, cy + (nl.length > 1 ? 20 : 26) + j * 17, 15, '#12161f', 'left', 800));
    T('보스 선물 · 칸 안 차지', cx + 62, cy + 50, 9, '#a07a10', 'left', 700); k.R(cx + 8, cy + 60, cw - 16, 1, '#dfe3ea');
    let y = cy + 72; for (const ln of wrap(k, d.up, cw - 26, 10.5, 800).slice(0, 2)) { T(ln, cx + 18, y, 10.5, '#1d6b34', 'left', 800); y += 12.5; } T('+', cx + 8, cy + 72, 11, '#1d6b34', 'left', 800);
    const y1 = y + 2; for (const ln of wrap(k, d.dn, cw - 26, 10.5, 800).slice(0, 2)) { T(ln, cx + 18, y + 2, 10.5, '#b3261e', 'left', 800); y += 12.5; } T('−', cx + 8, y1, 11, '#b3261e', 'left', 800);
    const bx = cx + 6, by = cy + ch - 30, bw = cw - 12; k.R(bx, by, bw, 24, '#f3ead0'); T('끝까지 가요 · 팔 수 없어요', bx + bw / 2, by + 12, 11, '#8a6a1a', 'center', 800);
  }

  if (ON) { // 렌즈 그리기를 감싼다 (exam-gimmick.js 처럼 전역 함수 덮기): 뉴럴링코 베타면 경고를 빼고 그리고, 입실 장면 'bag' 은 여기서 그린다
    const h0 = drawExamHud; drawExamHud = function (k, L, E0, now, H) { return masked(E0, () => h0(k, L, E0, now, H)); };
    const i0 = drawIntro; drawIntro = function (k, L, E0, now) { if (E0 && E0.intro && E0.intro.kind === 'bag') return drawBagIntro(k, L, E0, now); return i0(k, L, E0, now); };
  }

  return { ON, DEF, SETS, st, has, checkSet, bagGeo, scanK, riskK, clockOff, susMax, susTxt, bagAdd, autoAll, warnOff, timeAdd, passAdd, passCr, lampMax, masked, bagScene, bagIntro, introStep, world, offer, resultsInput, drawPick, list, card, icon };
})();
