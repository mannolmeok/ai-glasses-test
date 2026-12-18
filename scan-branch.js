// scan-branch.js — [스캔(눈) 갈래 1~5단계] 12-14 승민 '우선 확정' → 12-15 게임에 넣음
//   단계 = 안경 갈래에서 고른 '눈 · 스캔' 수 (glass.js). 모두 늘 켜진 능력(패시브)이고 조작은 그대로다(시험지 보기 · 가운데 꾹 = 스캔 · 보기 톡 = 마킹).
//     1 스캔 +15% · 스캔하는 동안 레이저 줄이 시험지를 훑는다
//     2 연속 가속: 의심이 오르지 않은 스캔을 이어 갈수록 +10%씩 빨라진다 (최대 3번). 의심이 오르면 끊긴다
//     3 피버 타임: 의심이 오르지 않은 스캔 3번 연속 → 5초 동안 감독관 움직임·시험 시계 0.3배 (3D 색이 빠지고 안경 화면이 금빛)
//     4 사이드미러: 시험지를 보는 동안 오른쪽 위 작은 둥근 창에 내 뒤(실제 3D, 작게 따로 그림). 뒤 감독관 낌새 = 노랑 예고(금빛 화면에선 주황, 끊긴 굵은 선)
//        → 주시 = 빨강 경고(이어진 굵은 선 + 넓은 붉은 빛). 가까이 오는 것만으로는 경고 없음. 창 밖(바로 뒤 옆 사각)이면 그쪽 가장자리만
//     5 동시 스캔: 스캔 두 번이면 출력이 가득 → 다음 문제 4개를 한꺼번에 읽는다 (글씨는 '동시 스캔 n/4' 하나)
//   화면: 0~2단계는 지금 AI 안경(중고 초록) 화면 그대로 + 작은 표시(레이저 · '연속 n'). 눈 갈래가 주 갈래(glass.js sync)이고 3단계부터는
//     안경 화면이 통째로 '광속 크로노'(hudStage 'chrono': 끊긴 옅은 고리 위 계기, 평소 하늘빛 · 피버·5단계 금빛). 보스전은 예전처럼 군용 화면(exam-art.js hudStage).
//   보스전에선 1~5단계를 모두 끈다(1·2단계 속도는 아래 V.bossSpeed 로 다시 켤 수 있다). 사이드미러·시험지 위 표시는 책상 줄이 있는 교실(WORLD.flk)에서만.
//   숫자는 모두 임시값 — 아래 V 한 곳에 모았다 (승민이 먼저 만져 볼 값). 점검: SCAN.state() · SCAN.err
const SCAN = (() => {
  // ---------- 임시값 (승민 확정 전 — 여기만 바꾸면 된다) ----------
  const V = {
    lv1: 0.15,        // 1단계: 스캔 속도 +15% (예전 눈 1단계 광각 렌즈와 같은 값)
    combo: 0.10,      // 2단계 연속 가속: 의심이 안 오른 스캔 한 번마다 스캔 속도 +10%
    comboN: 3,        //   몇 번까지 쌓이나 (3번 = +30%)
    feverN: 3,        // 3단계 피버: 의심이 안 오른 스캔을 몇 번 연속하면 켜지나
    feverDur: 5,      //   피버 길이 (초, 실제 시간)
    slow: 0.3,        //   피버 동안 감독관 움직임·시험 시계 빠르기 (내 스캔·마킹은 그대로)
    warnUp: 0.1,      // 4단계 사이드미러: 예고·경고 색이 켜지는 데 걸리는 시간 (초)
    warnDown: 0.3,    //   꺼지는 데 걸리는 시간 (초)
    mirFps: 8,        //   창 그림이 바뀌는 횟수 (초당) — 일부러 뚝뚝 끊기게
    mirFov: 90,       //   뒤 시점 세로 시야각 (도, 가로 약 121°)
    mirPitch: -0.16,  //   뒤 시점 고개 숙임 (라디안)
    mirDy: 0.12,      //   뒤 시점 높이: 눈보다 위 (m)
    mirW: 256, mirH: 144, // 창 그림을 담는 크기 (픽셀)
    preDash: [19.7, 6], //   금빛 화면 주황 예고: 끊긴 선 토막·빈칸 길이 (화면 px, 사각 호 ±55° 에 세 토막)
    giScans: 2,       // 5단계 동시 스캔: 스캔 몇 번이면 출력이 가득 차나
    burst: 4,         //   한꺼번에 읽는 다음 문제 수 (홀로그램 자리 4장까지)
    bloom: 1,         // 크로노 화면 빛 번짐 (0 이면 끔)
    bossSpeed: 0,     // 보스전(월가 면접 · 인류의 마지막 시험)에서 1·2단계 속도: 0 끔 · 1 켬 (보스전에선 안경 업그레이드 능력을 안 쓴다. 한국 변호사시험은 보스전이 아니라 늘 켜진다)
    rayA: 0.35, rayW: 2, // 피버 빛줄기 밑에 까는 넓고 옅은 줄 (세기 · 더 넓은 폭 px)
  };
  // 색 [r,g,b] — 평소 하늘빛 / 피버·5단계 금빛 (시안 그림에서 뽑음)
  const PAL = {
    line: [[214, 248, 255], [255, 228, 150]],   // 가는 선
    main: [[128, 232, 255], [255, 198, 72]],    // 굵은 표시 · 채움
    txt: [[150, 236, 255], [255, 214, 112]],    // 색 글씨
    glow: [[64, 208, 255], [255, 168, 36]],     // 번짐
    soft: [[190, 238, 250], [255, 226, 160]],   // 옅은 판·눈금
  };
  // 사이드미러 예고·경고 색: 하늘빛 화면 = 노랑 예고 · 주황빨강 경고 (v6 그대로) / 금빛 화면 = 주황 예고 · 진빨강 경고
  const YW = { line: [255, 236, 60], main: [255, 222, 30], txt: [255, 240, 120], glow: [255, 200, 0], soft: [255, 236, 150] };   // 노랑 예고
  const WR = { line: [255, 122, 84], main: [255, 96, 58], txt: [255, 178, 150], glow: [255, 66, 30], soft: [255, 168, 136] };    // 주황빨강 경고
  const OR = { line: [255, 140, 26], main: [255, 140, 26], txt: [255, 184, 96], glow: [255, 112, 0], soft: [255, 184, 120] };   // 주황 예고 (#ff8c1a · 빛 #ff7000 · 글씨 #ffb860)
  const RD = { line: [255, 42, 68], main: [255, 42, 68], txt: [255, 154, 168], glow: [255, 24, 48], soft: [255, 140, 150] };    // 진빨강 경고 (#ff2a44 · 빛 #ff1830 · 글씨 #ff9aa8)
  const CORE = 'rgba(255,214,220,1)', UNDER = [0, 6, 12]; // 금빛 경고 선 한가운데 흰빛 심지 (#ffd6dc) · 선 밑 어두운 받침 (#00060c)
  // [12-15 검증 뒤] 바닥·책상이 흰 시험장(인간 인증 · 거울 나라)에선 밝은 글씨가 안 읽힌다 → 시험지를 보는 동안만 짙은 남색(평소)·갈색(금빛). 고개를 들면(어두운 교실) 원래 밝은 색으로 부드럽게 돌아온다. 글씨 그림자·테두리·화면 어둡게 하기는 없다
  const BRIGHT = { human: 1, mirror: 1 };
  const PALI = {
    line: [[12, 66, 92], [104, 56, 0]], main: [[0, 92, 130], [142, 74, 0]], txt: [[6, 62, 90], [104, 54, 0]], glow: [[0, 92, 130], [142, 74, 0]], soft: [[38, 104, 132], [150, 98, 34]],
  };
  const PREI = { line: [176, 72, 0], main: [176, 72, 0], txt: [150, 58, 0], glow: [176, 72, 0], soft: [176, 100, 40] }, WARNI = { line: [196, 0, 28], main: [196, 0, 28], txt: [176, 0, 24], glow: [196, 0, 28], soft: [196, 60, 70] }; // 예고 · 경고
  let IK = 0; // 지금 그리는 것의 짙기 (0 = 원래 밝은 색, 1 = 짙은 글씨)

  const W = 640, H = 360, TAU = Math.PI * 2, DOT = '"Galmuri11"';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const easeBack = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const rnd = s => { let x = Math.abs(Math.sin(s * 127.1 + 3.7) * 43758.5453); return () => { x = Math.abs(Math.sin(x * 12.9898 + 78.233) * 43758.5453); return x - Math.floor(x); }; };
  const rad = d => d * Math.PI / 180, P2 = (cx, cy, r, an) => [cx + Math.cos(an) * r, cy + Math.sin(an) * r];
  const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a == null ? 1 : a})`;
  const dk = (c, d) => IK > 0 ? mixc(c, d, IK) : c, pal = (n, g) => { g = clamp(g, 0, 1); const c = mixc(PAL[n][0], PAL[n][1], g); return IK > 0 ? mixc(c, mixc(PALI[n][0], PALI[n][1], g), IK) : c; };
  const C = (n, g, a) => rgba(pal(n, g), a);
  const preOf = (n, g) => dk(mixc(YW[n], OR[n], clamp(g, 0, 1)), PREI[n]), warnOf = (n, g) => dk(mixc(WR[n], RD[n], clamp(g, 0, 1)), WARNI[n]);
  const CS = (n, g, w, a, y) => { let c = pal(n, g); if (y > 0) c = mixc(c, preOf(n, g), clamp(y, 0, 1)); c = mixc(c, warnOf(n, g), clamp(w, 0, 1)); return rgba(c, a); }; // 바탕(하늘빛·금빛) → 예고 → 경고
  const PC = {}, pcol = s => PC[s] || (PC[s] = s[0] === '#' ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)).concat(1) : s.match(/[\d.]+/g).map(Number));
  const ic = (a, d) => { if (IK <= 0) return a; if (IK >= 1) return d; const A = pcol(a), D = pcol(d); return `rgba(${mixc(A, D, IK).slice(0, 3)},${lerp(A[3], D[3], IK).toFixed(3)})`; }; // 정해 둔 색: 밝은 것 → 짙은 것
  const bright = fn => { const k = IK; IK = 0; try { return fn(); } finally { IK = k; } }; // 어두운 것 위에 놓이는 글씨(위 가운데 · 홀로그램 속 · 사이드미러 속)는 늘 밝은 색
  const inkOf = E0 => BRIGHT[E0.T && E0.T.id] ? paperK() : 0;
  const WH = () => ic('#f4f7f6', '#102a36'), KHAKI = () => ic('rgba(206,184,122,0.96)', 'rgba(122,88,14,0.96)'), INK = () => ic('#74ff8e', '#0b6b2a'), AMB = () => ic('#ffcf5a', '#9a4c00'), RED = () => ic('#ff5a5a', '#c0001c');
  const err = []; const oops = (w, e) => { const m = w + ': ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' '); if (err.length < 20 && !err.includes(m)) err.push(m); };

  // ---------- 자리 (시안 그림 2720×1530 → 화면 640×360) ----------
  const RG = { x: 319.8, y: 178.8, r: 168.5 }, IR = 154.5; // 큰 크로노 고리 · 안쪽 꺾쇠 호
  const SUS = { x: 191, y: 77, r: 21 };                  // 의심 게이지
  const CLK = { x: 452, y: 77, r: 25 };                  // 남은 시간 시계
  const CH = { y: 180.6, node: 489, dots: [508.5, 523.5, 538.5], lock: 563.5 }; // 연속 칸 줄 · 피버 자물쇠
  const SAT = { x: 554, y: 117, r: 37 };                 // 4단계 사이드미러 둥근 창
  const LK = { end: -5, span: 182 };                     // 피버 중 위를 볼 때 남은 피버만큼 금빛 호
  const GAP5 = [rad(-115), rad(-65)];                    // 5단계: 위 가운데를 비운다 (문제 n/6 · 동시 스캔 점 넷 자리)
  const CARDS = [{ x: 91, y: 110, rot: rad(20) }, { x: 554, y: 113, rot: rad(-20) }, { x: 546, y: 293, rot: rad(-18) }, { x: 96, y: 295, rot: rad(16) }]; // 동시 스캔 홀로그램 (읽는 차례: 왼쪽 위 · 오른쪽 위 · 오른쪽 아래 · 왼쪽 아래)
  const CW = 58, CHh = 68;                               // 홀로그램 한 장 크기
  const BT = { flash: 0.3, fly0: 0.1, fly: 0.38, step: 0.05, read0: 0.66, gap: 0.22, fill: 0.26, out0: 2.6, out: 0.6, end: 3.2, scanF: 0.2, rtHold: 0.3, rtOut: 0.25 }; // 동시 스캔 연출 시간 (초) · rt*: 사이드미러 자리 장(오른쪽 위)은 읽히고 0.3초 뒤 먼저 걷힌다
  const SWK = { fig: 0.62, min: 120, max: 320 };         // 창에 넣는 범위: 감독관 키가 창 높이의 62%가 되게 (화면 좌표로 120~320)
  const BLOOM = { a1: 0.55, r1: 1.4, a2: 0.38, r2: 5 };  // 빛 번짐 두 겹 (세기 · 반지름 화면 px)

  // ---------- 상태 (시험마다 새로, 저장 안 함) ----------
  const S = { E: null, lv: 0, hl: 0, streak: 0, rose: false, scanning: false, pop: null, brk: null, fever: null, enter: null, exit: null, gold: 0, desat: 0, slowK: 1, wallOff: 0, gi: 0, giN: 0, seen: null, part: 0, susP: 0, burst: null };
  const SW = { c: null, g: null, cam: null, has: false, slot: -1, rects: [], fx: 320, fy: 150, fs: 220, aimed: false, warn: 0, pre: 0, ew: { L: 0, R: 0 }, ey: { L: 0, R: 0 }, look: null, map: null };
  const HIST = {};
  function fresh() {
    Object.assign(S, { E, lv: typeof GLASS !== 'undefined' && GLASS.ON && GLASS.eyeLv ? GLASS.eyeLv() : 0, hl: typeof GLASS !== 'undefined' && GLASS.ON ? GLASS.lv('eye') : 0, streak: 0, rose: false, scanning: false, pop: null, brk: null, fever: null, enter: null, exit: null, gold: 0, desat: 0, slowK: 1, wallOff: 0, gi: 0, giN: 0, seen: new WeakSet(), part: E.part, susP: E.sus || 0, burst: null });
    Object.assign(SW, { has: false, slot: -1, rects: [], aimed: false, warn: 0, pre: 0, ew: { L: 0, R: 0 }, ey: { L: 0, R: 0 }, look: null, map: null });
    for (const k in HIST) delete HIST[k];
  }
  const cur = () => { if (typeof E === 'undefined' || !E) return false; if (S.E !== E) fresh(); else if (S.part !== E.part) newPart(); return true; };
  function newPart() { // 교시·모듈·회차가 바뀌면 켜져 있던 피버·동시 스캔은 거기서 끝난다 (game.js beginPart 가 문제 묶음을 새로 바꾼다 — 남겨 두면 안 읽은 새 문제에 답이 뜨고 쉬는 시간에 화면이 멈춘 듯 흑백으로 남는다). 쌓던 연속·출력은 이어진다
    if (S.burst) S.giN = 0; if (S.fever) S.streak = 0;
    Object.assign(S, { part: E.part, susP: E.sus, fever: null, enter: null, exit: null, burst: null, pop: null, brk: null, rose: false, scanning: false, desat: 0, slowK: 1, gold: S.lv >= 5 ? 1 : 0, gi: Math.min(1, S.giN / V.giScans) });
    for (const k in HIST) delete HIST[k];
  }
  const ab = n => S.lv >= n && (!E.boss || (n <= 2 && !!V.bossSpeed)); // 그 단계 능력이 이 시험에서 켜졌나 (보스전은 모두 끔 · V.bossSpeed 면 속도만)
  const theme = () => typeof hudStage === 'function' && hudStage(E) === 'chrono';
  const frontK = () => E.view === 'front' ? smooth(E.viewT) : E.prevView === 'front' ? 1 - smooth(E.viewT) : 0;
  const paperK = () => E.view === 'paper' ? smooth(E.viewT) : E.prevView === 'paper' ? 1 - smooth(E.viewT) : 0;
  const room = () => typeof WORLD !== 'undefined' && WORLD.flk ? WORLD.flk() : null; // 책상 줄이 있는 교실형 시험장 (아니면 null)

  // ---------- 게임이 부르는 것 ----------
  function scanK() { if (!cur() || !ab(1)) return 1; let k = 1 / (1 + V.lv1); if (S.lv >= 2) k /= 1 + V.combo * Math.min(V.comboN, S.streak); return k; } // glass.js GLASS.scanK
  const slowK = () => cur() ? S.slowK : 1;      // game.js: 시험 시계 · 감독관 걸음
  const desat = () => cur() && !E.result && !E.over && !E.caught ? S.desat : 0; // world3d.js: 3D 뒤처리에서 색 빼기 (시험이 끝나면 바로 원래 색)
  const wallT = t => cur() ? t - S.wallOff : t; // world3d.js: 교실 벽시계 (1초가 바뀔 때만 다시 그린다)
  function rising() { const up = E.rising || E.sus > S.susP + 0.02; S.susP = E.sus; if (up) { S.rose = true; if (S.lv >= 2 && S.streak > 0 && !S.fever) { S.brk = { t: 0, n: S.streak }; S.streak = 0; } } } // 의심이 오르면 연속이 끊긴다 (서서히 오르는 것도, 소음·전수 스캔처럼 한 번에 뛰는 것도)
  function done() { // game.js: 꾹 눌러 스캔을 끝낸 순간 (미리 읽혀 있던 문제는 오지 않는다)
    try { if (!cur() || !ab(1)) return; rising();
      const q = E.qs[E.qi], first = !S.seen.has(q); S.seen.add(q); // 같은 문제를 다시 읽은 것(가오카오 젖은 안경 등)은 연속·출력에 안 센다
      if (first && ab(5) && !S.burst) { S.giN = Math.min(V.giScans, S.giN + 1); S.gi = S.giN / V.giScans; }
      if (first && !S.rose && S.lv >= 2 && !S.fever) { S.streak = Math.min(ab(3) ? V.feverN : V.comboN, S.streak + 1); S.pop = { t: 0, i: S.streak - 1 }; if (ab(3) && S.streak >= V.feverN) startFever(); }
      if (first && ab(5) && S.giN >= V.giScans && !S.burst) startBurst();
      S.rose = false;
    } catch (e) { oops('done', e); }
  }
  function post(dt) { // game.js: 시험 중 매 프레임 (스캔·의심을 다 정한 뒤)
    try { if (!cur() || !ab(1)) return;
      const scanning = E.scan > 0 && !E.ai && !E.fb;
      if (scanning && !S.scanning) S.rose = false;
      S.scanning = scanning; rising();
      const q0 = E.qs[E.qi]; if (E.ai && q0) S.seen.add(q0); // 이미 답이 떠 있는 문제 (미리 읽힌 것도)
      if (ab(5) && !S.burst) S.gi = Math.min(1, (S.giN + (scanning && !S.seen.has(q0) ? E.scan : 0)) / V.giScans); // 출력 = 끝까지 읽은 문제 수 + 지금 읽는 만큼 (끊어 읽어도 더 차지 않는다)
      mirTick(dt);
      if (S.fever) { S.fever.t += dt; if (S.fever.t >= V.feverDur) endFever(); }
      if (S.enter) { S.enter.t += dt; if (S.enter.t > 2) S.enter = null; }
      if (S.exit) { S.exit.t += dt; if (S.exit.t > 1.4) S.exit = null; }
      if (S.pop) { S.pop.t += dt; if (S.pop.t > 1) S.pop = null; }
      if (S.brk) { S.brk.t += dt; if (S.brk.t > 1.2) S.brk = null; }
      if (S.burst) burstStep(dt);
      const fv = !!S.fever; // 금빛 · 색 빠짐 · 느려짐은 부드럽게 넘어간다
      S.gold = S.lv >= 5 ? 1 : fv ? Math.min(1, S.gold + dt / 0.45) : Math.max(0, S.gold - dt / 0.6);
      S.desat = fv ? Math.min(1, S.desat + dt / 0.35) : Math.max(0, S.desat - dt / 0.55);
      S.slowK = fv ? Math.max(V.slow, S.slowK - dt / 0.25) : Math.min(1, S.slowK + dt / 0.35);
      S.wallOff += dt * (1 - S.slowK);
      if (S.fever && theme()) { const rs = WORLD.staffRects ? WORLD.staffRects() : [], tn = now; for (const r of rs) { const h = HIST[r.i] || (HIST[r.i] = []); h.push({ t: tn, x: r.x + r.w / 2, y: r.y + Math.min(r.h, H - r.y) / 2 }); while (h.length > 2 && tn - h[0].t > 1.2) h.shift(); } }
    } catch (e) { oops('post', e); }
  }
  function startFever() { S.fever = { t: 0 }; S.enter = { t: 0 }; S.exit = null; }
  function endFever() { S.fever = null; S.exit = { t: 0, n: S.streak }; S.streak = 0; }

  // ---------- 5단계 동시 스캔 ----------
  const okQ = q => q && !q.final && q.choices && q.choices.length && !['listen', 'speak', 'essay'].includes(q.kind) && !q.pre;
  function startBurst() {
    const qs = []; for (let j = 1; j <= V.burst; j++) if (okQ(E.qs[E.qi + j])) qs.push(E.qi + j);
    if (!qs.length) return; // 읽을 다음 문제가 없으면 출력은 가득 찬 채로 기다린다
    S.burst = { t: 0, from: E.qi, qs, read: qs.map(() => false), rtOut: 0, alarm: false, hide: 0 }; S.gi = 1; S.giN = 0;
  }
  function burstStep(dt) {
    const B = S.burst; B.t += dt;
    B.qs.forEach((qi, j) => { if (!B.read[j] && B.t >= BT.read0 + j * BT.gap + BT.fill) { B.read[j] = true; const q = E.qs[qi]; if (!q) return; q.pre = true;
      if (qi === E.qi && !E.ai && !E.fb) { if (ITEMS.scanEnd(q)) E.scan = 2 / 3 + 1e-6; else { E.scan = 1; E.ai = true; } } } }); // 벌써 그 문제로 넘어갔으면 지금 바로 읽힌다 (game.js 가 다음 문제로 넘어갈 때 q.pre 를 읽는 것과 같이)
    // 사이드미러 자리(오른쪽 위) 장: 읽히고 rtHold 뒤 먼저 걷힌다 → 다 걷히면 창이 돌아온다 (시안의 2.6초 공백 · 0.5초 겹침 고침). 뒤에서 예고·경고가 뜨면 그 장을 바로 걷고 창을 바로 보인다
    const alarm = !!(SW.look && (SW.look.watch || SW.look.tell || SW.look.edge.L || SW.look.edge.R));
    if (alarm) B.alarm = true; // 한 번 뜨면 이번 동시 스캔이 끝날 때까지 창을 그대로 둔다 (장이 다시 덮였다 걷혔다 하지 않게)
    if (B.qs.length > 1 && !B.alarm) { const rt0 = BT.read0 + BT.gap + BT.fill + BT.rtHold, gone = rt0 + BT.rtOut; B.rtOut = clamp((B.t - rt0) / BT.rtOut, 0, 1); B.hide = clamp(B.t / 0.25, 0, 1) * (1 - clamp((B.t - gone) / 0.2, 0, 1)); }
    else { B.rtOut = B.alarm ? 1 : 0; B.hide = 0; }
    if (B.t > BT.end) { S.burst = null; S.gi = 0; }
  }
  const bFade = () => S.burst ? 1 - clamp((S.burst.t - BT.out0) / BT.out, 0, 1) : 0;
  const bRead = () => S.burst ? S.burst.read.filter(Boolean).length : 0;
  function bCard(j) { const bt = S.burst.t, f0 = BT.fly0 + j * BT.step, lock = f0 + BT.fly, r0 = BT.read0 + j * BT.gap;
    return { fly: clamp((bt - f0) / BT.fly, 0, 1), lock, lockK: clamp((bt - lock) / 0.2, 0, 1), card: clamp((bt - lock + 0.08) / 0.16, 0, 1), ring: clamp((bt - r0) / BT.fill, 0, 1), rk: clamp((bt - r0 - BT.fill) / 0.2, 0, 1), reading: bt >= r0 && bt < r0 + BT.fill }; }
  const cardA = j => j === 1 && S.burst ? (S.burst.alarm ? 0 : 1 - (S.burst.rtOut || 0)) : 1; // 오른쪽 위(사이드미러 자리) 장은 따로 먼저 걷히고, 뒤에서 예고·경고가 뜨면 바로 걷힌다

  // ---------- 4단계 사이드미러 ----------
  //   창 속 그림: 게임 3D 를 내 자리(눈 +mirDy m)에서 뒤로 본 작은 카메라로 256×144 에만 한 번 더 그려 담는다 (초당 mirFps 장, world3d.js WORLD.snapView — 뒤처리·그림자 다시 그리기 없음).
  //   경고는 게임 규칙 그대로(의심은 거리를 안 보고 낌새 0.4배 · 주시 1배): 내 뒤(눈보다 뒤) 감독관이 낌새 → 예고 · 주시 → 경고. 걷기·서 있기는 아무리 가까워도 평소.
  //   판정은 매 프레임(감독관 단계 그대로) — 창 그림 박자(초당 8장)와 따로. 창 안에 비치는지(사각인지)만 마지막으로 담은 그림의 자리로 본다.
  const sideA = () => { if (!ab(4)) return 0; const ba = S.burst ? 1 - S.burst.hide : 1; return ba * (1 - frontK()); };
  const sideBlink = (w, t, f) => w > 0.01 ? lerp(1, 0.8 + 0.2 * Math.cos(t * TAU * (f || 2.6)), w) : 1;
  const mirWant = () => ab(4) && theme() && !E.boss && sideA() > 0.01 && !E.intro && !E.result && !(E.start > 0) && !(E.breakT > 0) && !E.caught && !E.over && !E.stkCut && !E.dead && !E.finalQ && !!room();
  const _mv = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
  function hook(E0, t, EX) { // world3d.js renderExam 이 원래 화면을 그리기 바로 전 (EXAM_HOOKS 맨 끝)
    try { if (!cur() || E0 !== E) return; if (!mirWant() || EX !== room()) { SW.has = false; return; }
      const slot = Math.floor(t * V.mirFps + 1e-6); if (SW.has && slot === SW.slot) return; SW.slot = slot;
      if (!SW.c) { SW.c = document.createElement('canvas'); SW.c.width = V.mirW; SW.c.height = V.mirH; SW.g = SW.c.getContext('2d'); }
      const cam = SW.cam || (SW.cam = new THREE.PerspectiveCamera(V.mirFov, V.mirW / V.mirH, 0.05, 30));
      cam.near = EX.cam.near; cam.far = EX.cam.far; cam.fov = V.mirFov; cam.aspect = V.mirW / V.mirH; cam.updateProjectionMatrix();
      cam.position.copy(EX.eye); cam.position.y += V.mirDy; cam.rotation.order = 'YXZ'; cam.rotation.set(V.mirPitch, Math.PI, 0); cam.updateMatrixWorld();
      if (!WORLD.snapView(cam, SW.g, V.mirW, V.mirH)) return;
      SW.rects = WORLD.staffRects(cam); SW.has = true; mirAim();
    } catch (e) { oops('mirror', e); SW.has = false; }
  }
  function mirBack(i, EX) { const m = EX.staff && EX.staff[i]; if (m && m.root && _mv) return _mv.setFromMatrixPosition(m.root.matrixWorld).z > EX.eye.z; const s = E.staff[i]; return !!s && typeof s.u === 'number' && EX.zBack + (EX.zFront - EX.zBack) * s.u > EX.eye.z; }
  function mirSide(i, EX) { const m = EX.staff && EX.staff[i]; const left = m && m.root && _mv ? _mv.setFromMatrixPosition(m.root.matrixWorld).x < EX.eye.x : E.staff[i].side === 'L'; return left ? 'L' : 'R'; } // 거울(좌우 반전)이라 내 왼쪽 = 창 왼쪽
  function mirSeen(i) { const r = SW.rects.find(o => o.i === i); return !!r && r.x + r.w / 2 >= 0 && r.x + r.w / 2 <= W; } // 거울 안에 비치나 (안 비치면 사각 = 그쪽 가장자리만)
  function mirLook() {
    const r = { watch: false, tell: false, edge: { L: null, R: null } }, EX = room(); if (!EX || (typeof BOON !== 'undefined' && BOON.warnOff())) return r; // 뉴럴링코 베타: 경고 표시를 다 감춘다 (다른 경고와 같이)
    E.staff.forEach((s, i) => { if (s.out || s.blink > 0 || s.type === 'webcam' || (s.phase !== 'watch' && s.phase !== 'tell') || (typeof VEN !== 'undefined' && VEN.hidden(s)) || !mirBack(i, EX)) return;
      if (mirSeen(i)) { r[s.phase] = true; return; }
      const k = mirSide(i, EX); if (r.edge[k] !== 'watch') r.edge[k] = s.phase; });
    return r;
  }
  function mirTick(dt) {
    const on = ab(4) && theme() && !!room(), ml = on ? mirLook() : null; SW.look = ml;
    const ramp = (v, up) => up ? Math.min(1, v + dt / V.warnUp) : Math.max(0, v - dt / V.warnDown);
    SW.warn = ramp(SW.warn, !!(ml && ml.watch)); SW.pre = ramp(SW.pre, !!(ml && ml.tell && !ml.watch));
    for (const k of ['L', 'R']) { const e = ml ? ml.edge[k] : null; SW.ew[k] = ramp(SW.ew[k], e === 'watch'); SW.ey[k] = ramp(SW.ey[k], e === 'tell'); }
  }
  function aimTo(tx, ty, ts) { if (!SW.aimed) { SW.fx = tx; SW.fy = ty; SW.fs = ts; SW.aimed = true; } else { SW.fx += (tx - SW.fx) * 0.5; SW.fy += (ty - SW.fy) * 0.5; SW.fs += (ts - SW.fs) * 0.5; } }
  function mirAim() { // 창에 담을 곳(뒤집힌 좌표): 보는 감독관 → 낌새 → 가장 크게(가까이) 보이는 감독관 → 없으면 가운데를 넓게
    const rs = SW.rects.filter(r => E.staff[r.i] && !E.staff[r.i].out), ph = r => E.staff[r.i].phase;
    const pick = rs.find(r => ph(r) === 'watch') || rs.find(r => ph(r) === 'tell') || rs.slice().sort((p, q) => q.h - p.h)[0], cx = pick ? pick.x + pick.w / 2 : W / 2;
    aimTo(W - cx, pick ? pick.y + pick.h * 0.45 : H * 0.42, pick ? clamp(pick.h / SWK.fig, SWK.min, SWK.max) : SWK.max);
  }
  function sideFeed(b, x0, y0, w, h) { // 창 속 칸에 담아 둔 그림의 감독관 둘레를 좌우 뒤집어 넣는다 → 꺾쇠용 좌표 바꾸개를 돌려줌
    const z = Math.min(w, h) / SW.fs, rw = w / z, rh = h / z, sx = clamp(SW.fx - rw / 2, 0, W - rw), sy = clamp(SW.fy - rh / 2, 0, H - rh), k = V.mirW / W, ox = W - sx - rw, ga = b.globalAlpha;
    b.save(); b.fillStyle = 'rgba(6,14,20,0.8)'; b.fillRect(x0, y0, w, h);
    b.imageSmoothingEnabled = true; b.save(); b.translate(2 * x0 + w, 0); b.scale(-1, 1); b.drawImage(SW.c, ox * k, sy * k, rw * k, rh * k, x0, y0, w, h); b.restore();
    if (S.desat > 0.01) { b.globalCompositeOperation = 'saturation'; b.globalAlpha = ga * S.desat; b.fillStyle = '#808080'; b.fillRect(x0, y0, w, h); b.globalCompositeOperation = 'source-over'; b.globalAlpha = ga; } // 피버: 창 속도 색이 빠진다 (ctx.filter 없이)
    b.fillStyle = 'rgba(30,70,92,0.08)'; b.fillRect(x0, y0, w, h); // 창 유리 빛
    b.fillStyle = 'rgba(0,6,12,0.2)'; for (let yy = y0 + 0.4; yy < y0 + h; yy += 1.5) b.fillRect(x0, yy, w, 0.5); // 옅은 가로 주사선
    const cx = x0 + w / 2, cy = y0 + h / 2, vg = b.createRadialGradient(cx, cy, Math.min(w, h) * 0.3, cx, cy, Math.hypot(w, h) * 0.55); vg.addColorStop(0, 'rgba(0,8,14,0)'); vg.addColorStop(1, 'rgba(0,8,14,0.4)'); b.fillStyle = vg; b.fillRect(x0, y0, w, h);
    b.restore();
    return (px, py) => [x0 + w - (px - ox) * z, y0 + (py - sy) * z];
  }
  function sideUnder(b) { const a = sideA(); SW.map = null; if (a <= 0.01 || !SW.has) return; const { x, y, r } = SAT, ri = r - 2.6;
    b.save(); b.globalAlpha *= a; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fillStyle = 'rgba(6,14,20,0.4)'; b.fill();
    b.save(); b.beginPath(); b.arc(x, y, ri, 0, TAU); b.clip(); SW.map = sideFeed(b, x - ri, y - ri, ri * 2, ri * 2); b.restore(); b.restore(); }
  function sideMarks(b, map, w, p, g) { // 보는(빨강)·돌아본(노랑/주황) 감독관 머리·어깨에 조준 꺾쇠 (담아 둔 그림과 같은 박자)
    if ((w <= 0.01 && !(p > 0.01)) || !map) return;
    for (const r of SW.rects) { const s = E.staff[r.i]; if (!s || s.out) continue; const yel = s.phase === 'tell', al = yel ? p : s.phase === 'watch' ? w : 0; if (!(al > 0.01)) continue;
      const hh = r.h, cx = r.x + r.w / 2, pa = map(cx - hh * 0.2, r.y - hh * 0.04), pb = map(cx + hh * 0.2, r.y + hh * 0.42), x0 = Math.min(pa[0], pb[0]), x1 = Math.max(pa[0], pb[0]), y0 = pa[1], y1 = pb[1], L = Math.max(3, (x1 - x0) * 0.28);
      for (const [px, py, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) ln(b, [[px + dx * L, py], [px, py], [px, py + dy * L]], rgba(yel ? preOf('line', g) : warnOf('line', g)), 0.9, al, rgba(yel ? preOf('glow', g) : warnOf('glow', g)), 5, 'butt'); }
  }
  function sideBr(b, x, y, r, sides, col, glow, a) { // 창 둘레 꺾쇠 (대각선 네 귀) — 예고·경고를 색만이 아니라 모양으로도
    const k = (r + 8) / Math.SQRT2, L = 7;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { if (!sides.includes(sx < 0 ? 'L' : 'R')) continue; const cx = x + sx * k, cy = y + sy * k, pts = [[cx - sx * L, cy], [cx, cy], [cx, cy - sy * L]];
      ln(b, pts, 'rgba(0,6,12,0.5)', 2.6, a, null, null, 'butt'); ln(b, pts, col, 1.1, a, glow, 5, 'butt'); }
  }
  function dashArc(b, x, y, r, a0, a1, col, lw, a, glow, gb) { b.save(); b.setLineDash(V.preDash); b.lineDashOffset = 0; arc(b, x, y, r, a0, a1, col, lw, glow, a, gb); b.restore(); }
  function sideRing(b, E0, g, t) { // 오른쪽 위 둥근 창 + 큰 고리 오른쪽 조각에서 이어지는 줄
    const a = sideA(); if (a <= 0.01 || !SW.has) return; const { x, y, r } = SAT, w = SW.warn, gs = g > 0.5;
    // 금빛 화면(5단계 · 4단계 피버)은: 예고 = 주황 · 굵게 끊긴 선 · 바깥 빛 거의 없음 · 천천히 숨(1.6/초) / 경고 = 진빨강 · 이어진 굵은 선 · 넓은 붉은 빛 · 가운데 흰빛 심지 · 빠르게 깜빡(2.6/초)
    const bl = sideBlink(w, t), p = SW.pre * (1 - w), eW = Math.max(SW.ew.L, SW.ew.R), eY = Math.max(SW.ey.L, SW.ey.R), wA = Math.max(w, eW), yA = Math.max(p, eY) * (1 - wA);
    const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(t * TAU * 1.6)), PC = rgba(preOf('line', g)), PG = rgba(preOf('glow', g)), WC = rgba(warnOf('line', g)), WG = rgba(warnOf('glow', g)), UL = rgba(UNDER, (gs ? 0.58 : 0.45) * (1 - 0.7 * IK));
    b.save(); b.globalAlpha *= a;
    const n0 = P2(RG.x, RG.y, RG.r, rad(-17.5)), e0 = [x - r - 1.2, y + 0.5];
    dot(b, n0[0], n0[1], 1.6, CS('line', g, w, 1, p), CS('glow', g, w, 1, p), 1, 5); ln(b, [n0, e0], CS('line', g, w, 0.8, p), 0.7); dot(b, e0[0], e0[1], 1.8, CS('line', g, w, 1, p), CS('glow', g, w, 1, p), 1, 5);
    if (Math.max(w, p) > 0.01) arc(b, x, y, r, 0, TAU, UL, gs ? 3.6 : 2.8, null, Math.max(w, p)); // 예고·경고 테 밑 어두운 받침 (주황 책상 위에서도 테 색이 읽히게, 끊긴 선이어도 받침은 이어진 채)
    if (gs && p > 0.01 && p >= w) { arc(b, x, y, r, 0, TAU, C('line', g, 0.92), 1, C('glow', g), 1 - p, 5); dashArc(b, x, y, r, 0, TAU, rgba(preOf('line', g), 0.95), 2.2, p * (0.75 + 0.25 * pulse), PG, 2); } // 금빛 주황 예고: 굵게 끊긴 선
    else arc(b, x, y, r, 0, TAU, CS('line', g, w, 0.92 * bl, p), (gs ? 1 + 1.1 * w : 1 + 0.3 * w) + 0.25 * p, CS('glow', g, w, 1, p), 1, gs ? 5 + 9 * w : 5 + 5 * w + 3 * p);
    if (gs && w > 0.01) arc(b, x, y, r, 0, TAU, CORE, 0.9, null, w * bl); // 금빛 진빨강 경고: 흰빛 심지
    arc(b, x, y, r - 2.6, 0, TAU, CS('soft', g, w, 0.45, p), 0.5);
    if (w > 0.01) arc(b, x, y, r + 1.4, 0, TAU, WG, gs ? 3.4 : 2.6, WG, (gs ? 0.4 : 0.22) * w * bl, gs ? 16 : 10); // 바깥 붉은 빛 (금빛 화면에선 넓게)
    if (p > 0.01) arc(b, x, y, r + 1.4, 0, TAU, PG, 2.2, PG, (gs ? 0.03 : 0.14) * p, 8); // 예고 바깥 빛 (금빛 화면에선 거의 끔)
    const inBr = () => { if (Math.max(w, p) > 0.01) sideBr(b, x, y, r, ['L', 'R'], w >= p ? WC : PC, w >= p ? WG : PG, w >= p ? w : p * pulse); }; // 창 안 감독관: 꺾쇠 넷
    if (w < p) inBr(); // 꺾쇠는 빨강이 늘 위 (v6)
    for (const sd of ['L', 'R']) { const ew = SW.ew[sd], ey = SW.ey[sd] * (1 - ew) * (1 - w), k = Math.max(ew, ey); if (k <= 0.01) continue; // 사각: 그쪽 가장자리 호 (±55°) — 창 안이 '보는 중'(빨강 전체 테)이면 사각 예고는 안 그린다
      const c = sd === 'L' ? Math.PI : 0, h = rad(55), red = ew >= ey, ebl = red ? sideBlink(ew, t) : 1;
      arc(b, x, y, r, c - h, c + h, UL, gs ? 3.8 : 3, null, k);
      if (gs && !red) dashArc(b, x, y, r, c - h, c + h, rgba(preOf('line', g)), 2.4, k * (0.75 + 0.25 * pulse), PG, 2); // 금빛: 주황 예고 = 굵은 세 토막
      else arc(b, x, y, r, c - h, c + h, CS('line', g, ew, 1, ey), gs ? 2.2 : 1.6, CS('glow', g, ew, 1, ey), k * ebl, gs && red ? 12 : 8);
      if (gs && red) arc(b, x, y, r, c - h, c + h, CORE, 0.9, null, k * ebl);
      arc(b, x, y, r + 1.6, c - h, c + h, red ? WG : PG, gs && red ? 3.4 : 2.6, red ? WG : PG, (red ? (gs ? 0.42 : 0.3) : (gs ? 0.03 : 0.2)) * k * ebl, gs && red ? 16 : 10);
      sideBr(b, x, y, r, [sd], red ? WC : PC, red ? WG : PG, k * (red ? 1 : pulse)); }
    if (w >= p) inBr();
    if (SW.map) { b.save(); b.beginPath(); b.arc(x, y, r - 2.6, 0, TAU); b.clip(); bright(() => sideMarks(b, SW.map, w, p, g)); b.restore(); }
    // 글씨: 지금 단계(낌새·주시) 그대로 고른다 — 시안은 색이 바뀌는 중간 값으로 골라 노랑 → 빨강 사이 한 프레임 '뒤쪽' 으로 깜빡였다
    const L0 = SW.look, st = !L0 ? null : (L0.watch || L0.edge.L === 'watch' || L0.edge.R === 'watch') ? 'watch' : (L0.tell || L0.edge.L || L0.edge.R) ? 'tell' : null;
    T(b, st === 'watch' ? '뒤쪽 · 보는 중' : st === 'tell' ? '뒤쪽 · 돌아봄' : '뒤쪽', x + 6, y - r - 7, 7, CS('txt', g, wA, 1, yA), 'center', { hb: 2.5 });
    b.restore();
  }

  // ---------- 그리기 도구 (시안 그대로: 얇은 선 · 갈무리11 · 은은한 번짐) ----------
  let TQ = null; // 글씨는 번짐 층에 넣지 않고 모아 두었다가 맨 위에 또렷하게
  function T(b, s, x, y, sz, col, al, o) { if (TQ && b === TQ.g) { TQ.q.push([b.getTransform(), b.globalAlpha, s, x, y, sz, col, al, Object.assign({ ik: IK }, o)]); return; } o = o || {}; b.save(); if (o.a != null) b.globalAlpha *= clamp(o.a, 0, 1); b.font = `400 ${sz}px ${DOT}`; b.textAlign = al || 'center'; b.textBaseline = 'middle';
    if (o.rot) { b.translate(x, y); b.rotate(o.rot); x = 0; y = 0; }
    const sm = sz < 14.5, ik = o.ik == null ? IK : o.ik; if (ik < 1) { b.shadowColor = o.halo || (sm ? 'rgba(0,10,18,0.5)' : 'rgba(0,10,18,0.6)'); b.shadowBlur = (o.hb == null ? 3 : o.hb) * (sm ? 0.55 : 1) * (1 - ik); } b.fillStyle = col; b.fillText(s, x, y); // v6 글씨 (v5 검은 테두리·짙은 그림자 없음)
    b.restore(); }
  const TW = (b, s, sz) => { b.save(); b.font = `400 ${sz}px ${DOT}`; const w = b.measureText(s).width; b.restore(); return w; };
  function arc(b, x, y, r, a0, a1, col, lw, glow, a, gb) { if (a1 <= a0 || r <= 0) return; b.save(); if (a != null) b.globalAlpha *= clamp(a, 0, 1); b.lineCap = 'butt'; b.strokeStyle = col; b.lineWidth = lw; if (glow && IK < 1) { b.shadowColor = glow; b.shadowBlur = (gb || 6) * (1 - IK); } b.beginPath(); b.arc(x, y, r, a0, a1); b.stroke(); b.restore(); }
  function brk(b, x, y, r, rot, col, lw, glow, a, gb, n = 6, gap = 16) { const st = TAU / n, gp = rad(gap); for (let i = 0; i < n; i++) { const a0 = rot + i * st + gp / 2; arc(b, x, y, r, a0, a0 + st - gp, col, lw, glow, a, gb); } } // 전환 고리: 끊긴 옅은 호 (화면 가운데 진한 완전한 원 금지)
  function ln(b, pts, col, lw, a, glow, gb, cap) { b.save(); if (a != null) b.globalAlpha *= clamp(a, 0, 1); b.lineCap = cap || 'round'; b.lineJoin = 'round'; b.strokeStyle = col; b.lineWidth = lw; if (glow && IK < 1) { b.shadowColor = glow; b.shadowBlur = (gb || 6) * (1 - IK); } b.beginPath(); pts.forEach((p, i) => i ? b.lineTo(p[0], p[1]) : b.moveTo(p[0], p[1])); b.stroke(); b.restore(); }
  function dot(b, x, y, r, col, glow, a, gb) { b.save(); if (a != null) b.globalAlpha *= clamp(a, 0, 1); b.fillStyle = col; if (glow && IK < 1) { b.shadowColor = glow; b.shadowBlur = (gb || 6) * (1 - IK); } b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); b.restore(); }
  function sq(b, x, y, s, col, glow, a) { b.save(); if (a != null) b.globalAlpha *= clamp(a, 0, 1); b.fillStyle = col; if (glow && IK < 1) { b.shadowColor = glow; b.shadowBlur = 5 * (1 - IK); } b.fillRect(x - s / 2, y - s / 2, s, s); b.restore(); }
  function poly(b, pts, fill, stroke, lw, a) { b.save(); if (a != null) b.globalAlpha *= clamp(a, 0, 1); b.beginPath(); pts.forEach((p, i) => i ? b.lineTo(p[0], p[1]) : b.moveTo(p[0], p[1])); b.closePath(); if (fill) { b.fillStyle = fill; b.fill(); } if (stroke) { b.strokeStyle = stroke; b.lineWidth = lw || 1; b.stroke(); } b.restore(); }
  function bolt(b, x0, y0, x1, y1, seed, col, lw, a, glow, amp0) { const r = rnd(seed); let pts = [[x0, y0], [x1, y1]], amp = amp0 != null ? amp0 : Math.hypot(x1 - x0, y1 - y0) * 0.14;
    for (let k = 0; k < 5; k++) { const np = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, off = (r() - 0.5) * 2 * amp; np.push([(ax + bx) / 2 - dy / L * off, (ay + by) / 2 + dx / L * off], pts[i]); } pts = np; amp *= 0.52; }
    ln(b, pts, col, lw, a, glow, 7); }
  // 빛 번짐 (12-13 승민 '글자만 도트, 나머지는 그림처럼'): 한 장에 또렷하게 그린 뒤 줄였다 키운 두 장(가까운 번짐 · 넓은 번짐)을 빛으로 더하고 또렷한 장을 얹는다
  //   시안은 ctx.filter blur 로 흐렸다 → 아이폰 17.2 미만에서 안 먹으니 줄였다 키우기만으로 흐린다
  let LY = null, BA = null, BB = null;
  const cvs = (c, w, h) => { if (!c) c = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
  function layered(b, fn) {
    if (!V.bloom) { fn(b); return; }
    const cv = b.canvas, w = cv.width, h = cv.height; LY = cvs(LY, w, h);
    const g = LY.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(b.getTransform()); g.globalAlpha = b.globalAlpha;
    let tq = []; TQ = { g, q: [] }; try { fn(g); } finally { tq = TQ.q; TQ = null; }
    const bk = 1 - 0.45 * S.gold; // 금빛일 땐 번짐을 줄인다 (하얗게 날아가지 않게)
    BA = cvs(BA, Math.round(W / BLOOM.r1), Math.round(H / BLOOM.r1)); BB = cvs(BB, Math.round(W / BLOOM.r2), Math.round(H / BLOOM.r2));
    const ga = BA.getContext('2d'), gb = BB.getContext('2d'); ga.imageSmoothingEnabled = gb.imageSmoothingEnabled = true; ga.imageSmoothingQuality = gb.imageSmoothingQuality = 'medium';
    ga.clearRect(0, 0, BA.width, BA.height); ga.drawImage(LY, 0, 0, BA.width, BA.height); gb.clearRect(0, 0, BB.width, BB.height); gb.drawImage(BA, 0, 0, BB.width, BB.height);
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'lighter'; b.imageSmoothingEnabled = true;
    if (IK < 1) { b.globalAlpha = BLOOM.a1 * bk * (1 - IK); b.drawImage(BA, 0, 0, w, h); b.globalAlpha = BLOOM.a2 * bk * (1 - IK); b.drawImage(BB, 0, 0, w, h); } // 짙은 글씨는 번지면 얼룩이 된다
    b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; b.drawImage(LY, 0, 0); b.restore();
    for (const [m, a, ...args] of tq) { b.save(); b.setTransform(m); b.globalAlpha = a; T(b, ...args); b.restore(); }
  }

  // ---------- 시험지 그림 좌표(720x1000) → 화면(640x360): 게임 3D 카메라로 ----------
  const flipX = () => !!(E.T && E.T.mech && E.T.mech.includes('mirror')); // [거울 나라] 시험지 그림을 통째로 좌우 반전해 놓는다 (exam-art.js drawPaperTexture) → 표시도 반전한 자리에
  function paperProj() {
    try { const EX = room(); if (!EX || !EX.paper || !EX.cam) return null; const g = EX.paper.geometry.parameters, v = new THREE.Vector3();
      EX.paper.updateMatrixWorld(); EX.cam.updateMatrixWorld();
      const fl = flipX(); return (px, py) => { if (fl) px = PAPER_W - px; v.set((px / PAPER_W - 0.5) * g.width, (0.5 - py / PAPER_H) * g.height, 0); EX.paper.localToWorld(v); v.project(EX.cam); return [(v.x + 1) * 320, (1 - v.y) * 180]; };
    } catch (e) { oops('proj', e); return null; }
  }
  let MC = null;
  function csOf(q0) { MC = MC || document.createElement('canvas').getContext('2d'); let cs = 54; MC.font = `700 ${cs}px ${FONT_BODY}`; const wd = Math.max(...q0.choices.map(c => MC.measureText(String(c)).width)); if (wd > PAPER_W - 230) cs = Math.max(28, Math.floor(cs * (PAPER_W - 230) / wd)); return cs; }
  function textEnd(q0, i, cs) { if (q0.kind === 'alien') return 384; /* 외계 글자 다섯 (exam-art.js glyphRow: 144 + 50 x 4 + 40) */ MC.font = `700 ${cs}px ${FONT_BODY}`; return 140 + MC.measureText(String(q0.choices[i])).width; }
  const fourChoice = q0 => q0 && q0.choices && q0.choices.length === 4 && !['speak', 'essay'].includes(q0.kind); // 말하기·서술형은 시험지에 보기가 없다

  // ================= 1·2단계: 지금 AI 안경 화면 위에 레이저 훑기 · 연속 표시 =================
  function drawUsed(k, E0, t) {
    try { if (!cur() || E0 !== E || S.lv < 1 || E0.boss || E0.intro || E0.result || E0.start > 0 || E0.caught || E0.over || E0.dead) return;
      const las = E0.scan > 0 && !E0.ai && !E0.fb, tag = S.lv >= 2 && (S.streak > 0 || S.brk); if (!las && !tag) return; // 그릴 게 없으면 번짐 층도 안 만든다
      layered(k.b, b => { if (las) laser(b, E0); if (tag) { IK = inkOf(E0); try { comboTag(b); } finally { IK = 0; } } });
    } catch (e) { oops('used', e); }
  }
  function laser(b, E0) { // 1단계: 밝은 초록 레이저 줄이 시험지를 위에서 아래로 훑는다 (스캔 진행 = 줄 자리)
    const scanning = E0.scan > 0 && !E0.ai && !E0.fb; if (!scanning || paperK() < 0.95 || !fourChoice(E0.qs[E0.qi])) return;
    const pj = paperProj(); if (!pj) return;
    const y0 = 190, y1 = PAPER_ROW(3) + 44, y = lerp(y0, y1, E0.scan), top = Math.max(y0 - 40, y - 330);
    const A = pj(0, top), B = pj(PAPER_W, top), Cc = pj(PAPER_W, y), D = pj(0, y);
    b.save(); b.beginPath(); b.moveTo(...A); b.lineTo(...B); b.lineTo(...Cc); b.lineTo(...D); b.closePath(); b.clip();
    const gr = b.createLinearGradient(0, D[1], 0, A[1]); gr.addColorStop(0, 'rgba(70,240,120,0.62)'); gr.addColorStop(0.35, 'rgba(90,240,140,0.28)'); gr.addColorStop(1, 'rgba(90,240,140,0)');
    b.fillStyle = gr; b.fillRect(0, A[1] - 2, W, D[1] - A[1] + 4); b.restore();
    const L = pj(-22, y), R = pj(PAPER_W + 22, y);
    ln(b, [L, R], 'rgba(60,255,120,0.55)', 2.6, 1, '#3dff7a', 8); ln(b, [L, R], '#7dff9e', 1.1, 1, '#3dff7a', 4);
    dot(b, L[0], L[1], 2.3, '#62ff8c', '#3dff7a', 1, 8); dot(b, R[0], R[1], 2.3, '#62ff8c', '#3dff7a', 1, 8);
  }
  function comboTag(b) { // 2단계: 원 고리 판(548,132) 바로 밑 '연속 2' / '스캔 속도 +20%'
    const n = S.streak, br = S.brk; if (n <= 0 && !br) return;
    const show = n > 0 ? n : br.n, x = 517, y = 167; let a = 1, dx = 0, col = INK();
    if (br && n <= 0) { const t = br.t; col = t < 0.5 ? (Math.floor(t * 16) % 2 ? RED() : AMB()) : AMB(); dx = t < 0.35 ? Math.sin(t * 70) * 2 * (1 - t / 0.35) : 0; a = 1 - clamp((t - 0.45) / 0.5, 0, 1); }
    b.save(); b.globalAlpha *= a;
    for (let i = 0; i < 3; i++) { const cx = x + dx + i * 4.6, on = i < show, pop = S.pop && S.pop.i === i ? 1 - clamp(S.pop.t / 0.35, 0, 1) : 0, fall = br && n <= 0 ? ease((br.t - 0.15 - i * 0.06) / 0.5) * 7 : 0;
      const pts = [[cx - 1.6, y - 3.4 + fall], [cx + 1.8, y + fall], [cx - 1.6, y + 3.4 + fall], [cx - 0.2, y + 3.4 + fall], [cx + 3.2, y + fall], [cx - 0.2, y - 3.4 + fall]];
      poly(b, pts, on ? (pop > 0 ? '#ffffff' : col) : null, on ? null : col, 0.7, on ? 1 : 0.7);
      if (pop > 0) dot(b, cx + 0.8, y, 4 + 3 * (1 - pop), 'rgba(255,255,255,0)', '#ffffff', pop); }
    const pop = S.pop ? 1 - clamp(S.pop.t / 0.4, 0, 1) : 0;
    T(b, `연속 ${show}`, x + 16 + dx, y, 9.5, pop > 0.5 ? '#ffffff' : col, 'left', { hb: 2.5 });
    T(b, `스캔 속도 +${Math.round(V.combo * Math.min(V.comboN, show) * 100)}%`, x + 16 + dx, y + 10.5, 9.5, col, 'left', { hb: 2.5 });
    b.restore();
  }

  // ================= 3단계부터: '광속 크로노' 안경 화면 (exam-art.js drawExamHud 가 hudStage 'chrono' 일 때 부른다) =================
  function anchors(E0) { E0.hudAt = { st: 'chrono', sx: 128, sy: 77.5, mid: [SUS.x, SUS.y + SUS.r + 9, 'free', 0], cx: 520, cy: 66, cw: 36, ccx: 626, ccy: 214 }; } // 장비(items.js) 표시가 붙을 자리 (임시: 의심 % 왼쪽 · 의심 게이지 밑 · 남은 시간 · 오른쪽 가운데)
  function under(k, E0, t) { // 안경 화면 맨 밑: 감독관 잔상(피버 중 위를 볼 때) · 사이드미러 창 속 그림 (번짐 층에 넣지 않는다)
    try { if (!cur() || E0 !== E) return; const b = k.b, live = !(E0.start > 0) && !E0.caught && !E0.over && !E0.intro && !E0.result;
      if (!live) return;
      if (S.fever && frontK() > 0.5) ghosts(b, E0, frontK());
      if (ab(4)) sideUnder(b);
    } catch (e) { oops('under', e); }
  }
  function ghosts(b, E0, fk) { // 걷는 감독관의 지금 모습을 지나온 쪽으로 두 장 옅게 끌어 둔다 (3D 는 이미 색이 빠져 있다)
    const wc = document.getElementById('world'), rs = WORLD.staffRects ? WORLD.staffRects() : []; if (!wc) return;
    for (const r of rs) { const s = E0.staff[r.i], h = HIST[r.i]; if (!s || s.out || (s.phase !== 'walk' && s.phase !== 'cross') || !h || h.length < 3) continue;
      const cx = r.x + r.w / 2, rh = Math.min(r.h, H - r.y), cy = r.y + rh / 2; let vx = cx - h[0].x, vy = cy - h[0].y; const L = Math.hypot(vx, vy); if (L < 0.15) continue;
      const d = Math.max(L * 1.4, r.w * 0.42); vx = vx / L * d; vy = vy / L * d;
      GT = cvs(GT, 640, 360); const g = GT.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 640, 360); g.drawImage(wc, 0, 0, 640, 360); g.globalCompositeOperation = 'destination-in';
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.setTransform(r.w * 0.62, 0, 0, rh * 0.56, cx, cy); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
      for (const [k, al] of [[2, 0.2], [1, 0.36]]) { b.save(); b.globalAlpha *= al * clamp((fk - 0.5) * 2, 0, 1) * S.desat; b.drawImage(GT, -vx * k, -vy * k, 640, 360); b.restore(); } }
  }
  let GT = null;
  function drawHud(k, E0, t) {
    try { if (!cur() || E0 !== E) return; anchors(E0); IK = inkOf(E0);
      if (E0.start > 0 || E0.caught || E0.over || E0.intro || E0.result) return;
      layered(k.b, b => drawTheme(b, E0, t));
    } catch (e) { oops('hud', e); } finally { IK = 0; }
  }
  function other(b, E0, t) { // [평행우주 EMP] 다른 우주의 크로노 화면 한 장: 값만 바꾼 시험(E0)으로 그리고 내 상태는 되돌린다 (emp-glitch.js)
    if (!cur()) return; const k = Object.assign({}, S), y = LAB.y; try { Object.assign(S, { lv: 3, hl: 3, streak: 2, pop: null, brk: null, fever: null, enter: null, exit: null, gold: 0, burst: null }); IK = 0; drawTheme(b, E0, t); } finally { Object.assign(S, k); LAB.y = y; } }
  const LAB = { y: 35, w: 60 }; let LANES = false;
  function drawTheme(b, E0, now0) {
    const g = S.gold, fk = frontK(), pk = paperK(), q0 = E0.qs[Math.min(E0.qi, E0.qs.length - 1)];
    const fe = S.enter ? S.enter.t : 99, fx = S.exit ? S.exit.t : 99;
    const sweep = S.lv >= 5 ? 1 : S.fever ? ease(fe / 0.42) : S.exit ? 1 - ease(fx / 0.5) : 0; // 금빛이 고리를 따라 번져 가는 정도
    if (S.lv < 5 && (S.fever || S.exit)) rays(b, S.fever ? ease(fe / 0.3) : 1 - ease(fx / 0.45), now0, g, RG.x, RG.y, RG.r + 6);
    LAB.y = lerp(35, 22, fk); if (S.burst) LAB.y = lerp(35, 20.5, ease(S.burst.t / 0.3) * bFade());
    ring(b, g, sweep, fk, now0);
    if (pk > 0.01 && fourChoice(q0)) { beam(b, E0, q0, g, pk); tags(b, E0, q0, g, pk); }
    susW(b, E0, g * (1 - fk), now0);
    clockW(b, E0, g * (1 - fk), now0);
    bright(() => topLabels(b, E0, g, fk, now0)); // 위 가운데 글씨는 어두운 의자 위라 밝은 시험장에서도 밝은 색 그대로
    LANES = !!(q0 && q0.kind === 'speak' && E0.sq && E0.sq.q === q0 && (typeof IVABC === 'undefined' || IVABC)); // 말하기 면접(A·S·D 블록 세 줄이 오른쪽에 내려옴): 그 자리의 연속 칸 줄·피버 초는 비킨다 (말하기 문제는 스캔을 안 해 연속이 안 바뀐다)
    const NOSC = q0 && (q0.kind === 'essay' || q0.kind === 'speak'); // 스캔이 없는 문제(서술형·말하기)에선 연속 칸 줄을 접는다 (피버가 도는 동안은 둔다)
    if (!LANES && !(NOSC && !S.fever && !S.exit)) chain(b, g, now0, EMPG.back(E0));
    if (ab(4)) sideRing(b, E0, g, now0);
    if (S.fever || S.exit || S.enter) feverFx(b, E0, g, fk, now0);
    if (S.fever) specks(b, now0, S.desat);
    if (S.burst) burstFx(b, E0, now0);
    if (S.fever && fk > 0.3) lookFx(b, E0, fk, now0);
  }
  const feverLeft = () => S.fever ? Math.max(0, V.feverDur - S.fever.t) : 0;
  function specks(b, t, a) { const rr = rnd(3); b.save(); b.globalAlpha *= a * 0.8; b.fillStyle = '#fff2cf'; for (let i = 0; i < 30; i++) { const x0 = rr() * W, y0 = rr() * H, sp = 2 + rr() * 5, yy = (y0 - t * sp) % H, z = rr() < 0.25 ? 1.4 : 0.9; b.fillRect(x0 + Math.sin(t + i) * 3, yy < 0 ? yy + H : yy, z, z); } b.restore(); } // 떠다니는 빛 알갱이 (피버)
  const RAYS = (() => { const r = rnd(9), out = []; for (let i = 0; i < 40; i++) out.push({ an: (i / 40) * TAU + (r() - 0.5) * 0.14, w: 0.5 + r() * r() * 2.2, a: 0.35 + r() * 0.65, ph: r() * 6, l: 0.5 + r() * 0.5, o: r() * 40 }); return out; })();
  function rays(b, a, t, g, cx, cy, r0) { if (a <= 0) return; b.save(); b.globalAlpha *= a; const ga = b.globalAlpha; // 빛줄기 (피버): 고리 바깥에서 화면 가장자리로
    for (const r of RAYS) { const fl = 0.65 + 0.35 * Math.sin(t * 6 + r.ph), q0 = r0 + r.o, q1 = q0 + 420 * r.l, [x0, y0] = P2(cx, cy, q0, r.an), [x1, y1] = P2(cx, cy, q1, r.an);
      const gr = b.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, C('line', g, 0)); gr.addColorStop(0.3, C('line', g, r.a * fl * 0.9)); gr.addColorStop(0.75, C('main', g, r.a * fl * 0.35)); gr.addColorStop(1, C('main', g, 0));
      const g2 = b.createLinearGradient(x0, y0, x1, y1); g2.addColorStop(0, C('glow', g, 0)); g2.addColorStop(0.3, C('glow', g, r.a * fl * 0.9)); g2.addColorStop(0.75, C('glow', g, r.a * fl * 0.5)); g2.addColorStop(1, C('glow', g, 0));
      b.lineCap = 'round'; b.beginPath(); b.moveTo(x0, y0); b.lineTo(x1, y1);
      if (V.rayA > 0) { b.globalAlpha = ga * V.rayA; b.strokeStyle = g2; b.lineWidth = r.w + V.rayW; b.stroke(); b.globalAlpha = ga; } b.strokeStyle = gr; b.lineWidth = r.w; b.stroke(); } // 줄마다 흐리게 하면 폰에서 무겁다 → 넓고 옅은 줄을 먼저 한 겹 깔아 번진 느낌만 낸다
    b.restore(); }
  // 큰 고리 — 완전한 원을 그리지 않는다(12-13 승민). 남기는 조각: 위(의심 게이지 ~ 시계) · 왼쪽 · 오른쪽, 아래로 갈수록 옅어져 끊긴다. 시험지 위 · 화면 아래 절반엔 고리가 없다
  function cross(cx, cy, cr) { const dx = cx - RG.x, dy = cy - RG.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), k = Math.acos(clamp((RG.r * RG.r + d * d - cr * cr) / (2 * RG.r * d), -1, 1)); return [a - k, a + k]; }
  function segs() { const sA = cross(SUS.x, SUS.y, SUS.r + 1), cA = cross(CLK.x, CLK.y, CLK.r + 1);
    const top = S.lv >= 5 ? [[sA[1], GAP5[0]], [GAP5[1], cA[0]]] : [[sA[1], cA[0]]];
    return { sA, cA, top, left: [rad(-187), sA[0]], right: [cA[1], rad(-5)] }; }
  function fadeArc(b, x, y, r, a0, a1, col, lw, a, fadeLo, glow) { const N = 14, d = (a1 - a0) / N; for (let i = 0; i < N; i++) { const f = (i + 0.5) / N, k = fadeLo ? f : 1 - f; arc(b, x, y, r, a0 + i * d, a0 + (i + 1) * d + 0.002, col, lw, glow, a * Math.pow(k, 1.3), 5); } }
  function inter(lo, hi, A, B) { const l = Math.max(lo, A), h = Math.min(hi, B); return h > l ? [l, h] : null; }
  function ring(b, g, sweep, fk, t) {
    const { x, y, r } = RG, k5 = S.lv >= 5 ? 1 : 0, gb = sweep >= 0.999 ? g : 0, cy = C('line', Math.max(k5, gb)), gl = C('glow', Math.max(k5, gb), 0.9), sg = segs(), { sA, cA } = sg;
    b.save(); b.beginPath(); b.rect(0, 0, W, H); b.moveTo(SUS.x + SUS.r + 1.5, SUS.y); b.arc(SUS.x, SUS.y, SUS.r + 1.5, 0, TAU); b.moveTo(CLK.x + CLK.r + 1.5, CLK.y); b.arc(CLK.x, CLK.y, CLK.r + 1.5, 0, TAU);
    if (LAB.y < 30) b.rect(320 - LAB.w / 2 - 9, LAB.y - 8, LAB.w + 18, 16); b.clip('evenodd'); // 고리는 의심 게이지·시계 뒤로 지나간다
    const band = S.lv >= 5 ? 1 : 1 - fk, gLo = rad(-2) - rad(190) * sweep, gHi = rad(2);
    for (const [lo, hi] of sg.top) { arc(b, x, y, r, lo, hi, cy, 0.7, null, 0.5);
      b.save(); b.strokeStyle = C('soft', Math.max(k5, gb), 0.42); b.lineWidth = 0.4; b.beginPath();
      for (let d = Math.ceil(lo / rad(1)); d * rad(1) <= hi; d++) { const an = d * rad(1), L = d % 5 === 0 ? 4.2 : 2.2; const [ax, ay] = P2(x, y, r - 2.4, an), [bx, by] = P2(x, y, r - 2.4 - L, an); b.moveTo(ax, ay); b.lineTo(bx, by); }
      b.stroke(); b.restore(); }
    arc(b, x, y, r, sA[1], sA[1] + rad(13), cy, 1.3, gl, 0.95, 5); arc(b, x, y, r, cA[0] - rad(13), cA[0], cy, 1.3, gl, 0.95, 5);
    if (S.lv < 5) { arc(b, x, y, r, rad(-108), rad(-72), cy, 1.1, gl, 0.85, 5);
      b.save(); b.strokeStyle = cy; b.shadowColor = gl; b.shadowBlur = 4 * (1 - IK); b.lineWidth = 0.8; b.beginPath();
      for (const d of [-95, -90, -85, -80]) { const [ax, ay] = P2(x, y, r, rad(d)), [bx, by] = P2(x, y, r + 7, rad(d)); b.moveTo(ax, ay); b.lineTo(bx, by); }
      for (const d of [-105, -75]) { const [ax, ay] = P2(x, y, r - 5, rad(d)), [bx, by] = P2(x, y, r + 9, rad(d)); b.moveTo(ax, ay); b.lineTo(bx, by); }
      b.stroke(); b.lineWidth = 2; b.beginPath(); { const [ax, ay] = P2(x, y, r + 1, rad(-100)), [bx, by] = P2(x, y, r + 12, rad(-100)); b.moveTo(ax, ay); b.lineTo(bx, by); } b.stroke(); b.restore();
      sq(b, ...P2(x, y, r, rad(-108)), 3, ic('#e6fbff', '#0c425c'), gl); }
    fadeArc(b, x, y, r, sg.left[0], sg.left[1], cy, 0.7, 0.55, true); fadeArc(b, x, y, r, sg.right[0], sg.right[1], cy, 0.7, 0.55, false);
    if (S.lv >= 5) cells(b, g, t, sg);
    else if (sweep > 0 && band > 0) { const pcs = [...sg.top, sg.left, sg.right].map(([lo, hi]) => inter(lo, hi, gLo, gHi)).filter(Boolean);
      for (const [lo, hi] of pcs) { arc(b, x, y, r, lo, hi, C('main', 1, 0.22), 2.6, null, band); arc(b, x, y, r - 2, lo, hi, C('line', 1), 0.6, C('glow', 1), band * 0.9, 5); arc(b, x, y, r + 2, lo, hi, C('line', 1), 0.6, C('glow', 1), band * 0.9, 5);
        b.save(); b.globalAlpha *= band * 0.7; b.strokeStyle = C('line', 1); b.lineWidth = 0.45; b.beginPath(); for (let an = lo; an <= hi; an += rad(1.4)) { const [ax, ay] = P2(x, y, r - 2, an), [bx, by] = P2(x, y, r + 2, an); b.moveTo(ax, ay); b.lineTo(bx, by); } b.stroke(); b.restore(); } }
    if (S.lv < 5 && S.fever && fk > 0) { const e = rad(LK.end), s0 = e - rad(LK.span) * feverLeft() / V.feverDur * Math.min(1, sweep / 0.5);
      for (const [lo, hi] of [...sg.top, sg.left, sg.right]) { const iv = inter(lo, hi, s0, e); if (iv) { arc(b, x, y, r, iv[0], iv[1], C('line', 1), 1.3, C('glow', 1), fk, 6); arc(b, x, y, r, iv[0], iv[1], C('main', 1, 0.22), 3, null, fk); } }
      const sp = P2(x, y, r, Math.max(s0, sg.left[0])); dot(b, sp[0], sp[1], 1.8, '#fff3cf', C('glow', 1), fk, 8); }
    const br = (c, d0, d1, ri) => { arc(b, x, y, ri, rad(d0), rad(d1), c, 0.6, null, 0.5); const e0 = P2(x, y, ri, rad(d0)), e1 = P2(x, y, ri, rad(d1)), s = Math.cos(rad(d0)) < 0 ? 1 : -1; ln(b, [e0, [e0[0] + s * 3, e0[1]]], c, 0.6, 0.5); ln(b, [e1, [e1[0] + s * 3, e1[1]]], c, 0.6, 0.5); };
    br(C('line', Math.max(k5, g * 0.8)), 162, 200, IR); br(C('line', Math.max(k5, g * 0.8)), -20, 16, IR);
    b.restore();
    for (const an of [...sA, ...cA]) { const [px, py] = P2(x, y, r, an); dot(b, px, py, 1.5, C('line', Math.max(k5, gb)), C('glow', Math.max(k5, gb)), 1, 5); }
    T(b, `펌웨어 ${Math.max(S.lv, S.hl)}.0`, ...P2(x, y, r + 6, rad(-52.5)), 5.3, C('soft', Math.max(k5, gb), 0.9), 'center', { rot: rad(37.5), hb: 2 });
  }
  function cells(b, g, t, sg) { // 5단계 출력 칸: 위 두 조각에 8칸씩, 게이지 쪽에서 가운데로 찬다 (스캔한 만큼) · 가득 차면 번쩍
    const { x, y, r } = RG, N = 8, fill = S.burst ? 1 : S.gi, flash = S.burst ? 1 - clamp(S.burst.t / 0.45, 0, 1) : 0;
    sg.top.forEach(([lo, hi], side) => { const st = (hi - lo) / N;
      arc(b, x, y, r - 3.4, lo, hi, C('line', 1, 0.6), 0.5); arc(b, x, y, r + 3.4, lo, hi, C('line', 1, 0.6), 0.5);
      const e = side ? lo : hi; ln(b, [P2(x, y, r - 5.5, e), P2(x, y, r + 5.5, e)], C('line', 1, 0.85), 0.7);
      for (let i = 0; i < N; i++) { const k = side ? N - 1 - i : i, a0 = lo + k * st + 0.01, a1 = a0 + st - 0.02, on = (i + 1) / N <= fill + 1e-6, part = !on && i / N < fill;
        b.save(); b.beginPath(); b.arc(x, y, r + 1.7, a0, a1); b.arc(x, y, r - 1.7, a1, a0, true); b.closePath();
        if (on || part) { b.fillStyle = flash > 0 ? `rgba(255,250,225,${0.6 + 0.4 * flash})` : C('main', 1, on ? 0.7 : 0.3); b.shadowColor = C('glow', 1); b.shadowBlur = (on ? 3 : 1) * (1 - IK); b.fill(); }
        b.shadowBlur = 0; b.strokeStyle = C('line', 1, on ? 0.6 : 0.3); b.lineWidth = 0.4; b.stroke(); b.restore(); } });
  }
  function beam(b, E0, q0, g, pk) { // 스캔 빛줄: 고리 폭으로 시험지를 위에서 아래로 훑는다 + '스캔 0.87초'
    const scanning = E0.scan > 0 && !E0.ai && !E0.fb, parked = !scanning && E0.scan > 0 && E0.scan < 1 && !E0.ai && !E0.fb; if (!scanning && !parked) return;
    const pj = paperProj(); if (!pj) return;
    const y = pj(360, lerp(190, PAPER_ROW(3) + 44, E0.scan))[1], dy = y - RG.y, half = Math.sqrt(Math.max(0, IR * IR - dy * dy)), xa = RG.x - half, xb = RG.x + half;
    const a = pk * (parked ? 0.55 : 1), hz = pal('line', g);
    b.save(); b.globalAlpha *= a; b.beginPath(); b.arc(RG.x, RG.y, RG.r - 2, 0, TAU); b.clip();
    const gr = b.createLinearGradient(0, y, 0, y - 26); gr.addColorStop(0, `rgba(${hz},0.30)`); gr.addColorStop(0.35, `rgba(${hz},0.12)`); gr.addColorStop(1, `rgba(${hz},0)`); b.fillStyle = gr; b.fillRect(xa, y - 26, xb - xa, 26);
    const g2 = b.createLinearGradient(0, y, 0, y + 4); g2.addColorStop(0, C('glow', g, 0.16)); g2.addColorStop(1, C('glow', g, 0)); b.fillStyle = g2; b.fillRect(xa, y, xb - xa, 4); b.restore();
    const lg = b.createLinearGradient(xa, 0, xb, 0); lg.addColorStop(0, C('line', g, 0.3)); lg.addColorStop(0.06, C('line', g, 1)); lg.addColorStop(0.94, C('line', g, 1)); lg.addColorStop(1, C('line', g, 0.3));
    b.save(); b.globalAlpha *= a; b.strokeStyle = C('glow', g, 0.35); b.lineWidth = 2.6; b.beginPath(); b.moveTo(xa, y); b.lineTo(xb, y); b.stroke(); b.strokeStyle = lg; b.lineWidth = 1; b.shadowColor = C('glow', g); b.shadowBlur = 6 * (1 - IK); b.beginPath(); b.moveTo(xa, y); b.lineTo(xb, y); b.stroke(); b.restore();
    const pl = pj(flipX() ? PAPER_W : 0, lerp(190, PAPER_ROW(3) + 44, E0.scan) + 12)[0] - 2, sec = E0.scanSecs || scanSecondsAt(3) * scanK();
    T(b, `스캔 ${sec.toFixed(2)}초`, pl, y + 4.5, 4.85, WH(), 'right', { a, hb: 2.5 }); // 지금 스캔 한 번에 실제로 걸리는 시간 (game.js 가 정한 값)
  }
  function tags(b, E0, q0, g, pk) { // 꼬리표: 지운 보기 = 황금빛 줄긋기 + 꺾쇠 + X + '아님' / 고른 보기 = 조준경 + 밝은 띠 + [ ] + '정답 82%'
    if (E0.fb || E0.answers[E0.qi] != null) return;
    const pj = paperProj(); if (!pj) return; const cs = csOf(q0);
    const m = flipX() ? -1 : 1, al = m < 0 ? 'right' : 'left'; // 거울 나라: 보기 글의 '끝'이 왼쪽이다 (꺾쇠·글씨 방향도 뒤집는다)
    const tiltOf = ym => { const p = pj(140, ym), q = pj(620, ym), r = Math.atan2((q[1] - p[1]) * m, (q[0] - p[0]) * m); return Math.abs(r) < 0.012 ? 0 : r; }; // 떠올라 기운 시험지(나사)에선 글씨도 그 줄을 따라 기운다
    const fits = (te, ym, wd) => Math.abs(pj(PAPER_W - 6, ym)[0] - pj(te, ym)[0]) >= wd; // 보기 글 뒤에 이름표 자리가 남나 (안 남으면 손·펜 위로 나가니 줄 위로 올린다)
    const strikes = Math.min(2, q0.pre ? 2 : Math.floor(E0.scan * 3 + 1e-6)), picked = E0.ai && !E0.fb, elim = (q0.elim || []).slice(0, picked ? 2 : strikes);
    // 긴 보기의 이름표 자리: 그 줄의 바로 위 틈 → 아래 틈에서, 옆줄 글·'아님'과 안 겹치는 곳 (시험지 그림 좌표, 글 끝이나 시험지 오른쪽 끝에 맞춤)
    const ends = q0.choices.map((_, i) => textEnd(q0, i, cs)), gaps = {}, sx = ym => { const p = pj(0, ym), q = pj(PAPER_W, ym); return Math.hypot(q[0] - p[0], q[1] - p[1]) / PAPER_W; };
    const ext = (i, below) => i < 0 ? (q0.passage ? PAPER_W : 0) : i > 3 ? 0 : ends[i] + (elim.includes(i) ? (below ? 30 : 80) : picked && i === q0.aiPick ? 24 : 8);
    const spot = (i, w) => { const ym = PAPER_ROW(i) - 18, wp = w / sx(ym), R = PAPER_W - 10; let z = null;
      for (const [gap, nb, py, dy] of [[i, i - 1, ym - 46, -5.5], [i + 1, i + 1, ym + 44, 5.5]]) for (const x1 of [Math.min(ends[i] + 20, R), R]) { const x0 = x1 - wp, ov = [[0, ext(nb, nb > i)]].concat(gaps[gap] || []).reduce((a, [l, r]) => a + Math.max(0, Math.min(x1, r) - Math.max(x0, l)), 0); if (!z || ov < z.ov - 1) z = { ov, gap, x0, x1, py, dy }; }
      (gaps[z.gap] = gaps[z.gap] || []).push([z.x0 - 6, z.x1 + 6]); const P = pj(z.x1, z.py); return [P[0], P[1] + z.dy, z]; };
    // 고른 보기 이름표 자리를 먼저 잡는다: 그 자리가 윗줄 X 밑 '아님' 자리면 윗줄 '아님'을 X 위로 올린다
    const aStr = `정답 ${q0.conf}%`, aFS = 7.9, aI = q0.aiPick, aUp = picked && aI != null && !fits(ends[aI] + 32, PAPER_ROW(aI) - 18, TW(b, aStr, aFS) + 2), aP = aUp ? spot(aI, TW(b, aStr, aFS)) : null;
    const flip = i => aP && aP[2].gap === i + 1 && aP[2].x0 < ends[i] + 80 && aP[2].x1 > ends[i] + 44;
    b.save(); b.globalAlpha *= pk;
    elim.forEach(i => { const ym = PAPER_ROW(i) - 18, te = ends[i], L = pj(52, ym), R = pj(te + 10, ym), K = pj(te + 24, ym - 30), K2 = pj(te + 24, ym + 30), no = ic('rgba(222,200,140,0.98)', '#6e4c08'), s = 4.2, rot = tiltOf(ym);
      ln(b, [L, R], KHAKI(), 1.05, 0.95, null, null, 'butt');
      ln(b, [[K[0] - 3 * m, K[1]], K, [K[0], K[1] + 4.5]], C('soft', g, 0.7), 0.6, 1, null, null, 'butt'); ln(b, [[K2[0], K2[1] - 3], K2], C('soft', g, 0.6), 0.6, 1, null, null, 'butt');
      const up = !fits(te + 62, ym, 8), U = up ? spot(i, 21) : null, X = up ? [U[0] - 4.2 * m, U[1]] : pj(te + 62, ym - 4);
      ln(b, [[X[0] - s, X[1] - s], [X[0] + s, X[1] + s]], KHAKI(), 0.8); ln(b, [[X[0] + s, X[1] - s], [X[0] - s, X[1] + s]], KHAKI(), 0.8);
      if (up) T(b, '아님', X[0] - 7 * m, X[1] + 0.5, 4.3, no, m < 0 ? 'left' : 'right', { hb: 2.5, rot }); else T(b, '아님', X[0], X[1] + (flip(i) ? -8 : 8.5), 4.3, no, 'center', { hb: 2.5, rot }); });
    if (picked && q0.aiPick != null) { const i = q0.aiPick, ym = PAPER_ROW(i) - 18, te = ends[i], N = pj(92, ym), nr = Math.hypot(...[0, 1].map(k => pj(117, ym)[k] - N[k])) * 1.55;
      const tl = pj(116, ym - 34), tr = pj(te + 8, ym - 34), brr = pj(te + 8, ym + 32), bl = pj(116, ym + 32);
      if (IK < 1) { b.save(); b.globalCompositeOperation = 'lighter'; poly(b, [tl, tr, brr, bl], C('glow', g, 0.18 * (1 - IK))); b.restore(); }
      poly(b, [tl, tr, brr, bl], C('soft', g, 0.22));
      arc(b, N[0], N[1], nr, 0, TAU, C('main', g), 1, C('glow', g), 1, 7); arc(b, N[0], N[1], nr + 2.4, 0, TAU, C('line', g, 0.45), 0.5);
      for (const an of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) ln(b, [P2(N[0], N[1], nr - 2.2, an), P2(N[0], N[1], nr + 4.2, an)], C('main', g), 0.9, 1, C('glow', g), 4, 'butt');
      dot(b, N[0], N[1], nr * 0.9, 'rgba(255,255,255,0)', C('glow', g), 0.5, 10);
      const A0 = pj(56, ym - 46), A1 = pj(te + 20, ym - 46), A2 = pj(te + 20, ym + 44), A3 = pj(56, ym + 44), Lc = 4.5, Lx = Lc * m, cc = C('main', g, 0.95);
      ln(b, [[A0[0], A0[1] + Lc], A0, [A0[0] + Lx, A0[1]]], cc, 0.85, 1, null, null, 'butt'); ln(b, [[A1[0] - Lx, A1[1]], A1, [A1[0], A1[1] + Lc]], cc, 0.85, 1, null, null, 'butt');
      ln(b, [[A2[0], A2[1] - Lc], A2, [A2[0] - Lx, A2[1]]], cc, 0.85, 1, null, null, 'butt'); ln(b, [[A3[0] + Lx, A3[1]], A3, [A3[0], A3[1] - Lc]], cc, 0.85, 1, null, null, 'butt');
      const dy = N[1] - RG.y, ex = RG.x - m * Math.sqrt(Math.max(0, IR * IR - dy * dy)); ln(b, [[ex, N[1]], [N[0] - m * (nr + 4), N[1]]], C('line', g, 0.8), 0.6); dot(b, ex, N[1], 1.6, C('line', g), C('glow', g), 1, 5);
      const rot = tiltOf(ym), o = { hb: 2, halo: 'rgba(255,255,255,0.6)', rot }, col = ic(g > 0.5 ? C('main', 1) : 'rgba(86,170,196,1)', g > 0.5 ? rgba(PALI.main[1], 1) : '#075a78');
      if (aP) T(b, aStr, aP[0], aP[1], aFS, col, m < 0 ? 'left' : 'right', o); // 긴 보기: 조준 꺾쇠 바로 위나 아래 빈 틈
      else { const P = pj(te + 32, ym); T(b, aStr, P[0] + m, rot ? P[1] - 0.5 : N[1] - 0.5, aFS, col, al, o); } }
    b.restore();
  }
  function susW(b, E0, g) { // 의심 게이지 (왼쪽 위): '의심 0%' + 고리 + '정상'
    const { x, y, r } = SUS, sv = clamp(E0.sus, 0, 1), hot = sv >= 0.7 ? RED() : sv >= 0.3 ? AMB() : null;
    arc(b, x, y, r, 0, TAU, C('line', g, 0.55), 0.6); dot(b, x + r, y, 1.3, C('line', g), C('glow', g), 0.9); dot(b, ...P2(x, y, r, rad(48)), 1.3, C('line', g), null, 0.9);
    const A0 = rad(118), span = rad(300); arc(b, x, y, r - 4.2, A0, A0 + span, C('soft', g, 0.5), 2.8);
    if (sv > 0.004) arc(b, x, y, r - 4.2, A0, A0 + span * sv, hot || C('main', g), 2.6, hot || C('glow', g), 1, 5);
    const pa = A0 + span * sv; ln(b, [P2(x, y, r - 8, pa), P2(x, y, r - 0.5, pa)], ic('#ffffff', '#102a36'), 1, 0.95, null, null, 'butt');
    T(b, sv >= 0.7 ? '위험' : sv >= 0.3 ? '주의' : '정상', x, y, 7.2, hot || C('txt', g), 'center', { hb: 2.5 });
    T(b, '의심', 156, 66, 7, WH(), 'center', { hb: 2.5 }); T(b, `${Math.round(sv * 100)}%`, 155, 77.5, 10.8, hot || WH(), 'center', { hb: 3 });
  }
  function clockW(b, E0, g) { // 남은 시간 시계 (오른쪽 위)
    const { x, y, r } = CLK, CO = typeof BOON !== 'undefined' && BOON.clockOff(), tot = Math.max(1, E0.timeTotal || E0.timeLeft || 1), el = CO ? 0 : clamp(1 - E0.timeLeft / tot, 0, 1), ha = -Math.PI / 2 + TAU * el;
    b.save(); b.beginPath(); b.moveTo(x, y); b.arc(x, y, r - 1, -Math.PI / 2, ha); b.closePath(); b.fillStyle = C('soft', g, 0.16); b.fill(); b.restore();
    arc(b, x, y, r, 0, TAU, C('line', g, 0.9), 0.8, C('glow', g), 1, 4);
    b.save(); b.strokeStyle = C('line', g, 0.55); b.lineWidth = 0.4; b.beginPath(); for (let i = 0; i < 60; i++) { if (i % 5 === 0) continue; const an = i * TAU / 60; const [ax, ay] = P2(x, y, r - 1.5, an), [bx, by] = P2(x, y, r - 3.2, an); b.moveTo(ax, ay); b.lineTo(bx, by); } b.stroke();
    b.strokeStyle = C('line', g, 0.95); b.lineWidth = 0.9; b.beginPath(); for (let i = 0; i < 12; i++) { const an = i * TAU / 12; const [ax, ay] = P2(x, y, r - 1.5, an), [bx, by] = P2(x, y, r - (i % 3 === 0 ? 6 : 4.6), an); b.moveTo(ax, ay); b.lineTo(bx, by); } b.stroke(); b.restore();
    if (S.fever && g > 0.05) for (let j = 3; j >= 1; j--) ln(b, [[x, y], P2(x, y, r - 7, ha - j * rad(9))], C('main', 1, (0.5 - j * 0.12) * g), 1, 1, null, null, 'butt'); // 느려진 바늘 잔상
    ln(b, [[x, y], P2(x, y, r - 6, ha)], C('line', g), 1.1, 1, C('glow', g), 4); arc(b, x, y, 1.8, 0, TAU, C('line', g), 0.8);
    arc(b, x, y, r + 3.6, -Math.PI / 2, rad(-41), C('line', g, 0.85), 0.8); dot(b, ...P2(x, y, r + 3.6, rad(-41)), 1.5, ic('#ffffff', '#102a36'), C('glow', g), 1, 6);
    const lag = typeof ITEMS !== 'undefined' && ITEMS.clockLag ? ITEMS.clockLag(E0) : 0, sec = Math.max(0, Math.ceil(E0.timeLeft) - lag), low = E0.timeLeft < 10 && Math.floor(now * 4) % 2;
    const s = E0.finalQ || CO ? '--:--' : `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    T(b, '남은 시간', 485, 66, 7, WH(), 'left', { hb: 2.5 }); T(b, s, 485, 77.5, 11.8, low && !CO ? RED() : WH(), 'left', { hb: 3 });
    if (S.fever && g > 0.05) T(b, s, 485, 87.5, 11.8, ic('rgba(200,205,212,0.32)', 'rgba(16,42,54,0.28)'), 'left', { a: g, hb: 0 }); // 느려진 시계 잔상
  }
  function topLabels(b, E0, g, fk) { // 위 가운데: 문제 1/6 (동시 스캔 중엔 문제 2-6/6)
    const n = E0.qs.length, i = Math.min(E0.qi, n - 1); let s = `문제 ${i + 1}/${n}`;
    if (S.burst && S.burst.t > 0.15) { const last = S.burst.qs.length ? S.burst.qs[S.burst.qs.length - 1] + 1 : i + 1; s = `문제 ${S.burst.from + 1}-${last}/${n}`; }
    const y = LAB.y; LAB.w = TW(b, s, 11);
    T(b, s, 320, y, 11, S.lv >= 5 ? C('txt', 1) : C('txt', fk > 0.5 ? 0 : g), 'center', { hb: 2.5 });
    if (S.burst) burstGauge(b, y);
  }
  function chain(b, g, t, RB) { // 연속 칸 줄 + 피버 자물쇠 (오른쪽). RB: 평행우주 EMP 에 맞아 다시 켜지는 정도 0~1 → 같은 줄이 그만큼 왼쪽부터 차고, 글은 '다시 켜는 중' (emp-glitch.js)
    const y = CH.y, n = S.fever ? V.feverN : S.streak, ex = S.exit, en = S.enter ? S.enter.t : 99, lockG = S.lv >= 5 ? 0 : g, cg = S.lv >= 5 ? 0 : g, dots = CH.dots.slice(0, Math.max(1, Math.min(3, V.feverN)));
    T(b, RB != null ? '다시 켜는 중' : `연속 ${S.fever ? V.feverN : ex && ex.t < 0.6 ? Math.max(0, ex.n - Math.floor(ex.t / 0.16)) : n}/${V.feverN}`, 522.5, 168, 7.5, WH(), 'center', { hb: 2.5 });
    ln(b, [[CH.node + 7, y], [CH.lock - 12.5, y]], C('line', cg, 0.55), 0.6); ln(b, [[RG.x + Math.sqrt(IR * IR - (y - RG.y) ** 2), y], [CH.node - 7, y]], C('line', cg, 0.8), 0.6);
    arc(b, CH.node, y, 7, 0, TAU, C('line', cg, 0.9), 0.8, C('glow', cg), 1, 4); dot(b, CH.node, y, 2.8, C('line', cg), C('glow', cg), 1, 6);
    const rx = RB != null ? lerp(CH.node + 7, CH.lock - 12.5, RB) : 0; if (RB != null && rx > CH.node + 7.5) ln(b, [[CH.node + 7, y], [rx, y]], C('main', cg, 0.95), 1.6, 1, C('glow', cg), 5, 'butt');
    dots.forEach((dx, i) => { const nn = V.feverN > 3 ? Math.floor(n * 3 / V.feverN) : n; let on = RB != null ? rx >= dx + 4.8 : i < nn; if (RB == null && ex && ex.t < 0.6) on = i < ex.n - Math.floor(ex.t / 0.16);
      arc(b, dx, y, 4.8, 0, TAU, C('line', cg, on ? 0.95 : 0.45), 0.7);
      if (on) { const pop = S.pop && S.pop.i === i ? 1 - clamp(S.pop.t / 0.45, 0, 1) : 0; dot(b, dx, y, 3.5, pop > 0.3 ? ic('#ffffff', '#102a36') : C('main', cg, 0.95), C('glow', cg), 1, 7); if (pop > 0) arc(b, dx, y, 4.8 + 7 * (1 - pop), 0, TAU, ic('#ffffff', '#102a36'), 0.8, C('glow', cg), pop); }
      if (ex && ex.t < 0.7 && i < ex.n && !on) { const k = clamp((ex.t - (ex.n - 1 - i) * 0.16) / 0.3, 0, 1); if (k > 0 && k < 1) arc(b, dx, y, 4.8 + 5 * k, 0, TAU, C('line', 1, 0.9), 0.7, null, 1 - k); } });
    const lx = CH.lock, open = S.fever ? ease((en - 0.1) / 0.25) : S.exit ? 1 - ease(S.exit.t / 0.35) : 0;
    arc(b, lx, y, 10.5, 0, TAU, C('line', lockG, 0.6), 0.6); arc(b, lx, y, 12.6, rad(-100), rad(170), C('soft', lockG, 0.55), 1.6);
    if (S.fever) arc(b, lx, y, 12.6, rad(-100), rad(-100) + rad(270) * clamp(1 - S.fever.t / V.feverDur, 0, 1), C('main', 1), 1.6, C('glow', 1), 1, 6);
    b.save(); b.strokeStyle = C('line', lockG, 0.5); b.lineWidth = 0.4; b.beginPath(); for (let i = 0; i < 12; i++) { const an = i * TAU / 12; const [ax, ay] = P2(lx, y, 8.2, an), [bx2, by2] = P2(lx, y, 9.4, an); b.moveTo(ax, ay); b.lineTo(bx2, by2); } b.stroke(); b.restore();
    lockIcon(b, lx, y, open, C('line', lockG));
    if (S.fever) { const k = ease(en / 0.35); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * TAU / 10 + 0.3, fl = 0.5 + 0.5 * Math.sin(t * 13 + i * 2.1), r0 = 14 + 2 * fl, r1 = r0 + 3 + 3 * fl; ln(b, [P2(lx, y, r0, an), P2(lx, y, r1 * (0.4 + 0.6 * k), an)], C('line', 1), 0.7, k * (0.5 + 0.5 * fl), C('glow', 1), 5); } }
    T(b, '피버', 580.5, 177, 7, WH(), 'left', { hb: 2.5 }); T(b, S.fever ? '진행 중' : '잠김', 580.5, 184.5, 4.7, S.fever ? C('txt', 1) : ic('rgba(225,235,240,0.75)', 'rgba(16,42,54,0.85)'), 'left', { hb: 2.5 });
  }
  function lockIcon(b, x, y, open, col) { b.save(); b.fillStyle = col; b.shadowColor = 'rgba(0,10,18,0.5)'; b.shadowBlur = 2 * (1 - IK); b.fillRect(x - 3.6, y - 0.6, 7.2, 5.6); b.fillStyle = ic('rgba(20,30,40,0.9)', 'rgba(244,247,246,0.95)'); b.fillRect(x - 0.5, y + 1.2, 1, 2);
    b.strokeStyle = col; b.lineWidth = 1.1; b.translate(x + 2.3, y - 0.6); b.rotate(-0.55 * open); b.translate(0, -2.2 * open); b.beginPath(); b.moveTo(0, 0); b.lineTo(0, -1.8); b.arc(-2.3, -1.8, 2.3, 0, Math.PI, true); b.lineTo(-4.6, 0); b.stroke(); b.restore(); }
  function feverFx(b, E0, g, fk) { // 피버 진입(번쩍 · 끊긴 금빛 호) · 복귀 · 남은 초 '피버 3.2초' (간판·큰 글씨 없이)
    const en = S.enter ? S.enter.t : 99, ex = S.exit ? S.exit.t : 99;
    if (en < 0.5) { b.save(); b.globalAlpha = 0.42 * (1 - ease(en / 0.32)); b.fillStyle = '#fff2c8'; b.fillRect(0, 0, W, H); b.restore();
      for (const [d, s, o] of [[0, 1, 0], [0.08, 0.6, 0.5]]) { const k = ease((en - d) / 0.45); if (k > 0 && k < 1) brk(b, RG.x, RG.y, RG.r + 150 * k, rad(-90) + (o + 0.25 * k) * TAU / 6, C('line', 1), 1.8 * (1 - k) + 0.4, C('glow', 1), (1 - k) * s * 0.7, 10); }
      const k = ease(en / 0.3); brk(b, CH.lock, CH.y, 12 + 40 * k, rad(-45), '#fff3cf', 1.1, C('glow', 1), (1 - k) * 0.8, 8, 4, 28); }
    if (ex < 0.8) { const k = ease(ex / 0.6); brk(b, RG.x, RG.y, RG.r + 120 * (1 - k), rad(-90) + TAU / 12 - 0.2 * k * TAU / 6, C('line', 0), 1.3, C('glow', 0), Math.sin(k * Math.PI) * 0.55, 9);
      if (ex < 0.18) { b.save(); b.globalAlpha = 0.25 * (1 - ex / 0.18); b.fillStyle = '#e8fbff'; b.fillRect(0, 0, W, H); b.restore(); } }
    if (S.fever) { const left = feverLeft(), s = `피버 ${left.toFixed(1)}초`, a = clamp((en - 0.3) / 0.3, 0, 1), FS = 7.5;
      if (fk < 0.99 && !LANES) T(b, s, 498, 151, FS, C('txt', 1), 'left', { a: a * (1 - fk), hb: 2.5 });
      if (fk > 0.01) { const e0 = rad(LK.end) - rad(LK.span) * left / V.feverDur, top = clamp(1 - Math.abs(e0 + rad(81)) / rad(34), 0, 1), s0 = e0 + rad(9 + 26 * top), [px, py] = P2(RG.x, RG.y, RG.r - 30, s0);
        b.save(); b.globalAlpha *= a * fk; b.translate(px, py); b.rotate(s0 + Math.PI / 2); const w = TW(b, s, FS) + 7;
        ln(b, [[-w / 2, -4.2], [-w / 2 - 2, -4.2], [-w / 2 - 2, 4.2], [-w / 2, 4.2]], C('line', 1), 0.7); ln(b, [[w / 2, -4.2], [w / 2 + 2, -4.2], [w / 2 + 2, 4.2], [w / 2, 4.2]], C('line', 1), 0.7);
        T(b, s, 0, 0.5, FS, C('txt', 1), 'center', { hb: 2.5 }); b.restore(); } }
  }
  let CLOCKMESH = null;
  function wallPos() { try { const EX = room(); if (!EX || !EX.clock) return null; if (!CLOCKMESH || CLOCKMESH.material.map !== EX.clock.t) { CLOCKMESH = null; EX.scene.traverse(o => { if (!CLOCKMESH && o.isMesh && o.material && o.material.map === EX.clock.t) CLOCKMESH = o; }); } if (!CLOCKMESH) return null;
    const v = new THREE.Vector3(); CLOCKMESH.getWorldPosition(v); const c = WORLD.projEx(v.x, v.y, v.z), e = WORLD.projEx(v.x + 0.21, v.y, v.z); if (!c || !e) return null; return { x: c[0], y: c[1], r: Math.abs(e[0] - c[0]) }; } catch (e) { oops('wallPos', e); return null; } }
  function lookFx(b, E0, fk) { // 피버 중 위를 볼 때: '시계 느려짐' · '감독관 느려짐 x0.3' (실제 벽시계·감독관 자리에 붙는다)
    const a = clamp((fk - 0.3) / 0.5, 0, 1), gc = C('main', 1), gl = C('glow', 1), wc = document.getElementById('world');
    const wp = wallPos(); if (wp && wp.y > 0 && wp.y < H && wc) { const R0 = wp.r * 1.25 + 4, sx = wc.width / W, sy = wc.height / H;
      b.save(); for (const [dx, al] of [[wp.r * 1.1, 0.45], [wp.r * 2.0, 0.22]]) { b.globalAlpha = a * al; b.drawImage(wc, (wp.x - wp.r * 1.05) * sx, (wp.y - wp.r * 1.05) * sy, wp.r * 2.1 * sx, wp.r * 2.1 * sy, wp.x - wp.r * 1.05 + dx, wp.y - wp.r * 1.05, wp.r * 2.1, wp.r * 2.1); } b.restore(); // 시계 잔상 두 장 (3D 는 이미 색이 빠져 있다)
      arc(b, wp.x, wp.y, R0, 0, TAU, gc, 1.1, gl, a, 7); arc(b, wp.x, wp.y, R0 + 2.4, 0, TAU, C('line', 1, 0.5), 0.5, null, a); const n0 = P2(wp.x, wp.y, R0, rad(50));
      arc(b, n0[0], n0[1], 1.8, 0, TAU, gc, 0.8, gl, a);
      ln(b, [[n0[0] + 1.2, n0[1] + 1.4], [n0[0] + 7, n0[1] + 8], [n0[0] + 13, n0[1] + 8]], gc, 0.8, a); T(b, '시계 느려짐', n0[0] + 15, n0[1] + 8.5, 7.4, C('txt', 1), 'left', { a, hb: 3 }); }
    const rs = WORLD.staffRects ? WORLD.staffRects() : []; const r = rs.filter(o => E0.staff[o.i] && !E0.staff[o.i].out && !(typeof VEN !== 'undefined' && VEN.hidden(E0.staff[o.i]))).sort((p, q2) => (E0.staff[q2.i].phase === 'walk') - (E0.staff[p.i].phase === 'walk') || q2.h - p.h)[0];
    if (r) { const cx = r.x + r.w / 2, cy = clamp(r.y + Math.min(r.h, H - r.y) * 0.52, 40, H - 40), R1 = clamp(r.h * 0.33, 26, 52);
      arc(b, cx, cy, R1, 0, TAU, gc, 1.2, gl, a, 8); arc(b, cx, cy, R1 + 2.6, 0, TAU, C('line', 1, 0.45), 0.5, null, a); arc(b, cx, cy, R1 - 3.5, rad(-150), rad(-30), C('line', 1, 0.4), 0.5, null, a);
      for (const an of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) ln(b, [P2(cx, cy, R1 - 2.5, an), P2(cx, cy, R1 + 2.5, an)], gc, 0.9, a, null, null, 'butt');
      const n0 = P2(cx, cy, R1, rad(-38)); arc(b, n0[0], n0[1], 2, 0, TAU, gc, 0.8, gl, a);
      ln(b, [[n0[0] + 1.5, n0[1] - 1.5], [n0[0] + 9, n0[1] - 9], [n0[0] + 15, n0[1] - 9]], gc, 0.8, a); T(b, `감독관 느려짐 x${V.slow}`, n0[0] + 17, n0[1] - 8.5, 7.3, C('txt', 1), 'left', { a, hb: 3 }); }
  }

  // ----- 5단계 동시 스캔 그림: 간판·큰 글씨 없이 움직임으로 — 출력 칸이 가득 → 짧은 번쩍 → 조준 꺾쇠 4개가 홀로그램 4장에 물림 → 한 장씩 읽힘 -----
  function burstLine() { const pj = paperProj(); if (!pj) return null; const py = lerp(190, PAPER_ROW(3) + 44, BT.scanF), A = pj(-4, py), B = pj(PAPER_W + 4, py); return { pj, py, A, B, y: (A[1] + B[1]) / 2 }; }
  function cardPt(cd, lx, ly) { const c = Math.cos(cd.rot), s0 = Math.sin(cd.rot); return [cd.x + lx * c - ly * s0, cd.y + lx * s0 + ly * c]; }
  function burstFx(b, E0, t) {
    const B = S.burst; if (!B) return; const bt = B.t, fade = bFade(), L = burstLine();
    if (bt < BT.flash) { b.save(); b.globalAlpha = 0.26 * (1 - ease(bt / BT.flash)); b.fillStyle = '#fff4cf'; b.fillRect(0, 0, W, H); b.restore(); }
    { const k = ease(bt / 0.5); if (k < 1) brk(b, RG.x, RG.y, RG.r + 130 * k, rad(-90) + 0.2 * k * TAU / 6, '#ffe9a6', 1.4 * (1 - k) + 0.3, C('glow', 1), (1 - k) * 0.5, 8); }
    let ends = null;
    if (L) { const la = fade * clamp((bt - 0.05) / 0.2, 0, 1), dy = L.y - RG.y, half = Math.sqrt(Math.max(0, IR * IR - dy * dy)), xa = RG.x - half, xb = RG.x + half; ends = [[xa, L.y], [xb, L.y]];
      if (la > 0.01) { b.save(); b.globalAlpha *= la; const gr = b.createLinearGradient(0, L.y, 0, L.y - 14); gr.addColorStop(0, C('glow', 1, 0.18)); gr.addColorStop(1, C('glow', 1, 0)); b.fillStyle = gr; b.fillRect(xa, L.y - 14, xb - xa, 14); b.restore();
        const lg = b.createLinearGradient(xa, 0, xb, 0); lg.addColorStop(0, C('line', 1, 0.25)); lg.addColorStop(0.08, C('line', 1, 0.95)); lg.addColorStop(0.92, C('line', 1, 0.95)); lg.addColorStop(1, C('line', 1, 0.25)); ln(b, [[xa, L.y], [xb, L.y]], lg, 0.8, la, C('glow', 1), 5);
        for (const e of ends) dot(b, e[0], e[1], 1.5, C('line', 1), C('glow', 1), la, 5); } }
    const o0 = L ? [320, L.y] : [RG.x, RG.y];
    B.qs.forEach((qi, j) => { const cd = CARDS[j]; if (!cd) return; const k = bCard(j), ca = cardA(j);
      if (ends && k.card > 0 && ca > 0.01) { const e = cd.x < 320 ? ends[0] : ends[1], tg = cardPt(cd, (cd.x < 320 ? 1 : -1) * (CW / 2 + 1), 0), la = k.card * fade * ca;
        const gr = b.createLinearGradient(e[0], e[1], tg[0], tg[1]); gr.addColorStop(0, C('line', 1, 0.85)); gr.addColorStop(1, C('line', 1, 0.45)); ln(b, [e, tg], gr, 0.6, la, C('glow', 1), 4);
        bolt(b, e[0], e[1], tg[0], tg[1], Math.floor(t * 12) * 3 + j * 29, ic('rgba(255,236,180,0.7)', 'rgba(142,74,0,0.6)'), 0.4, la * 0.55, C('glow', 1), Math.hypot(tg[0] - e[0], tg[1] - e[1]) * 0.045);
        dot(b, tg[0], tg[1], 1.4, C('line', 1), C('glow', 1), la, 5);
        if (k.reading) { const f = ease(k.ring), px = lerp(e[0], tg[0], f), py = lerp(e[1], tg[1], f); dot(b, px, py, 1.8, ic('#fff6da', '#7a3c00'), C('glow', 1), la, 8); } }
      if (k.card > 0 && ca > 0.01) { const gl = ic('rgba(120,225,255,0.14)', 'rgba(8,44,62,0.74)'); bright(() => card(b, cd, qi, k, fade * k.card * ca, j, gl)); } // 밝은 시험장에선 홀로그램 유리만 짙게, 속 글씨는 그대로
      if (k.fly > 0 && ca > 0.01) { const f = ease(k.fly), x = lerp(o0[0], cd.x, f), y = lerp(o0[1], cd.y, f), sc = k.fly < 1 ? lerp(0.25, 1.2, f) : lerp(1.2, 1, easeBack(k.lockK)), rot = lerp(0, cd.rot, f), hw = (CW / 2 + 4) * sc, hh = (CHh / 2 + 4) * sc, Lb = 7 * sc, pulse = k.fly >= 1 ? 1 - k.lockK : 0;
        b.save(); b.globalAlpha *= fade * (k.card > 0 ? ca : 1); b.translate(x, y); b.rotate(rot);
        for (const [px, py, sx, sy] of [[-hw, -hh, 1, 1], [hw, -hh, -1, 1], [hw, hh, -1, -1], [-hw, hh, 1, -1]]) ln(b, [[px, py + sy * Lb], [px, py], [px + sx * Lb, py]], pulse > 0.3 ? ic('#ffffff', '#102a36') : ic('#e6fbff', '#0c425c'), 0.9 + pulse * 0.6, 1, '#4fd8ff', 5 + pulse * 6, 'butt');
        if (k.fly < 1) for (let m = 1; m <= 2; m++) { const f2 = ease(Math.max(0, k.fly - m * 0.12)); ln(b, [[lerp(o0[0], cd.x, f2) - x, lerp(o0[1], cd.y, f2) - y], [0, 0]].map(p => [p[0] * Math.cos(-rot) - p[1] * Math.sin(-rot), p[0] * Math.sin(-rot) + p[1] * Math.cos(-rot)]), C('line', 1, 0.5), 0.5, 0.5 / m); }
        b.restore(); } });
    const pj = paperProj(), q0 = E0.qs[E0.qi]; if (pj && E0.qi === B.from && E0.ai && !E0.fb && q0 && q0.aiPick != null && fourChoice(q0)) { const N = pj(92, PAPER_ROW(q0.aiPick) - 18), k = ease((bt - 0.2) / 0.25); // 지금 문제: 큰 금빛 체크
      if (k > 0) { b.save(); b.globalAlpha *= fade; bright(() => check(b, N[0] + 2, N[1] - 1, 13 * lerp(1.5, 1, easeBack(k)), C('main', 1), k)); b.restore(); } }
  }
  function burstGauge(b, y0) { // 위 가운데 작은 계기: 점 n개(읽힌 만큼 켜짐) + '동시 스캔 n/4'
    const B = S.burst; if (!B) return; const a = ease(B.t / 0.25) * bFade(), n = B.qs.length, rd = bRead(); if (a <= 0.01) return;
    b.save(); b.globalAlpha *= a;
    const pts = [[285.7, 37.8], [308, 34.8], [331.2, 34.8], [354, 37.8]].slice(0, n);
    b.save(); b.strokeStyle = C('line', 1, 0.85); b.lineWidth = 0.7; b.shadowColor = C('glow', 1); b.shadowBlur = 4; b.beginPath(); b.moveTo(pts[0][0] - 5, pts[0][1] + 1.6); b.quadraticCurveTo(320, 29.5, pts[pts.length - 1][0] + 5, pts[pts.length - 1][1] + 1.6); b.stroke(); b.restore();
    pts.forEach(([x, yy], i) => { const on = B.read[i]; arc(b, x, yy, 2.7, 0, TAU, C('line', 1), 0.7, C('glow', 1), 1, on ? 6 : 2); if (on) dot(b, x, yy, 1.8, '#fff3cf', C('glow', 1), 1, 7); else dot(b, x, yy, 1.6, 'rgba(40,26,4,0.8)'); });
    T(b, `동시 스캔 ${rd}/${n}`, 320, 46.5, 7.2, C('txt', 1), 'center', { hb: 2.5 });
    b.restore();
  }
  function check(b, x, y, s, col, a) { b.save(); b.globalAlpha *= a; b.lineCap = 'round'; b.lineJoin = 'round'; b.shadowColor = C('glow', 1); b.shadowBlur = 8; b.strokeStyle = 'rgba(80,40,0,0.7)'; b.lineWidth = s * 0.34; b.beginPath(); b.moveTo(x - s * 0.5, y); b.lineTo(x - s * 0.12, y + s * 0.4); b.lineTo(x + s * 0.62, y - s * 0.5); b.stroke(); b.strokeStyle = col; b.lineWidth = s * 0.22; b.stroke(); b.strokeStyle = '#fff6d2'; b.lineWidth = s * 0.07; b.stroke(); b.restore(); }
  function card(b, cd, qi, k, a, j, glass) { // 홀로그램 시험지 한 장 (줄 + 보기 동그라미 + 작은 읽기 고리, 읽히면 정답 줄에 체크 + '정답' 딱지)
    const q0 = E.qs[qi], w = CW, h = CHh, read = S.burst.read[j];
    b.save(); b.globalAlpha *= a; b.translate(cd.x, cd.y); b.rotate(cd.rot); const sc = lerp(1.06, 1, k.card); b.scale(sc, sc);
    b.fillStyle = glass; b.fillRect(-w / 2, -h / 2, w, h); b.strokeStyle = 'rgba(170,240,255,0.75)'; b.lineWidth = 0.6; b.shadowColor = '#4fd8ff'; b.shadowBlur = 6; b.strokeRect(-w / 2, -h / 2, w, h); b.shadowBlur = 0;
    for (let yy = -h / 2 + 2; yy < h / 2; yy += 2.4) { b.fillStyle = 'rgba(170,240,255,0.045)'; b.fillRect(-w / 2, yy, w, 1); }
    T(b, `문제 ${qi + 1}`, -w / 2 + 6, -h / 2 + 7.5, 7.3, '#e8fbff', 'left', { hb: 2 });
    b.fillStyle = 'rgba(190,245,255,0.5)'; b.fillRect(-w / 2 + 6, -h / 2 + 14, w - 14, 1.3); b.fillRect(-w / 2 + 6, -h / 2 + 18, w - 24, 1.3);
    for (let i = 0; i < 4; i++) { const yy = -h / 2 + 26 + i * 9.5, pick = read && q0 && i === q0.aiPick; arc(b, -w / 2 + 10, yy, 2.4, 0, TAU, 'rgba(200,245,255,0.8)', 0.6); b.fillStyle = pick ? 'rgba(255,226,140,0.85)' : 'rgba(190,245,255,0.38)'; b.fillRect(-w / 2 + 16, yy - 0.7, w - 34 - (i % 2) * 8, 1.4);
      if (pick) check(b, -w / 2 + 11, yy - 1, 8.5 * lerp(1.6, 1, easeBack(k.rk)), C('main', 1), k.rk); }
    { const rx = w / 2 - 10.5, ry = h / 2 - 15, rr = 5.2; arc(b, rx, ry, rr, 0, TAU, 'rgba(200,245,255,0.35)', 1.6); if (k.ring > 0) arc(b, rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + TAU * k.ring, C('main', 1), 1.6, C('glow', 1), 1, 5); arc(b, rx, ry, rr + 2.6, rad(-60), rad(30), C('line', 1, 0.45), 0.5); }
    if (k.reading) { const yy = -h / 2 + 22 + ease(k.ring) * (h - 30); b.strokeStyle = C('line', 1); b.lineWidth = 0.6; b.shadowColor = C('glow', 1); b.shadowBlur = 5; b.beginPath(); b.moveTo(-w / 2, yy); b.lineTo(w / 2, yy); b.stroke(); b.shadowBlur = 0; }
    if (k.rk > 0) { const ins = cd.x < 320 ? 1 : -1, out = cd.x > 320 && cd.y < 180, sx = out ? 1 : ins; b.save(); b.globalAlpha *= k.rk; b.translate(sx * (w / 2 - 6), h / 2 + 1); b.rotate(rad(-14) * sx); b.scale(lerp(1.4, 1, easeBack(k.rk)), lerp(1.4, 1, easeBack(k.rk))); poly(b, [[-9.5, -4.5], [9.5, -4.5], [9.5, 4.5], [-9.5, 4.5]], 'rgba(40,26,4,0.78)', C('main', 1), 0.7); T(b, '정답', 0, 0.3, 6.8, C('txt', 1), 'center', { hb: 0 }); b.restore(); }
    b.restore();
  }

  // 사이드미러 그림은 다른 3D 연출(EXAM_HOOKS)이 다 놓인 뒤 맨 끝에서 담는다
  const reg = () => { (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E0, t, EX) => hook(E0, t, EX)); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reg); else reg();

  const state = () => cur() ? { lv: S.lv, streak: S.streak, fever: S.fever && +S.fever.t.toFixed(2), slowK: +S.slowK.toFixed(3), desat: +S.desat.toFixed(2), gold: +S.gold.toFixed(2), gi: +S.gi.toFixed(2), burst: S.burst && { t: +S.burst.t.toFixed(2), qs: S.burst.qs.slice(), read: S.burst.read.slice(), rtOut: +S.burst.rtOut.toFixed(2), alarm: S.burst.alarm, hide: +S.burst.hide.toFixed(2) },
    mir: { has: SW.has, warn: +SW.warn.toFixed(2), pre: +SW.pre.toFixed(2), ew: { ...SW.ew }, ey: { ...SW.ey }, look: SW.look, rects: SW.rects.map(r => ({ i: r.i, cx: +(r.x + r.w / 2).toFixed(1), h: +r.h.toFixed(1) })) }, theme: theme() } : null; // 점검용
  return { V, scanK, slowK, desat, wallT, done, post, under, drawHud, drawUsed, other, state, err, feverLeft: () => cur() ? feverLeft() : 0, fever: () => { if (cur() && !S.fever) startFever(); return !!(S.fever); } };
})();
