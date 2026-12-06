// [새 틀 5단계 ③] 시험장 장치 10곳 — 12-06 17:17 승민 최종안 '고친 C' 의 공통 10곳 (기획/아이디어보드100/data/venues.json · plans.json C2)
//   편입 복도 감독관(문 유리창) · 7급 화장실 한 번 · 감정평가사 투명 칸막이 · LEET 교시마다 감독관 교대 · SAT 매수된 시험장 · GRE 늦게 오는 신고
//   USMLE 쉬는 시간마다 재검사 · 캘리포니아 탐지견 · 저승 심장 저울 · 신들의 수능 메두사
// 새 틀(GLASS.ON)에서만 켜진다. ?venue=old 이면 예전 시험장. 점검: ?vt=now (복도·화장실 첫 사건을 3초 뒤로) · ?vt=raid (SAT 수사관 바로) · ?vt=note (LEET 주의 쪽지를 받은 채로 2교시)
// game.js 가 시험 시작·교시 시작·매 프레임·의심 계산·시험 끝의 정해진 자리에서 VEN.* 를 부른다. 이 파일은 game.js 보다 먼저 읽힌다
const VEN = (() => {
  const Q = new URLSearchParams(location.search), ON = typeof GLASS !== 'undefined' && GLASS.ON && Q.get('venue') !== 'old', VT = Q.get('vt') || '';
  const KIND = { transfer: 'hall', civil7: 'toilet', appraiser: 'acryl', leet: 'handover', sat: 'bribed', gre: 'observer', usmle: 'recheck', calbar: 'dog', afterlife: 'scale', gods: 'medusa' };
  const NOTE = {
    hall: '복도 감독관이 가끔 문 유리창으로 들여다본다',
    toilet: '화장실 가는 수험생이 있으면 감독관 하나가 따라 나간다 · 돌아올 땐 문 앞 금속 탐지기',
    acryl: '투명 칸막이 · 스캔하면 렌즈 빛이 비쳐 의심 2배 · 손은 가려 준다',
    handover: '2교시에 감독관 교대 · 1교시 끝 의심이 50%를 넘으면 주의 쪽지가 넘어간다',
    bribed: '시험 관리관은 한패 · 가끔 수사관이 들이닥친다',
    observer: 'CCTV는 멀리서 관찰자가 본다 · 찍히면 20초 뒤 신고가 오고 직원이 내 자리로 온다',
    recheck: '블록 사이 쉬는 시간마다 다시 검사',
    dog: '입실 탐지견 · 가방 속 전자 장비 하나당 의심 +8%',
    scale: '심장 저울 · 끝에 평균 의심이 깃털(30%)보다 무거우면 불합격',
    medusa: '메두사 감독관 · 볼 때 고개를 들면 3초 굳는다',
  };
  // 탐지견이 맡는 전자 장비 (가방에 넣어 간 것만). 종이·음식·천·유리·플라스틱·필름은 괜찮다
  const EL = new Set(['ring', 'earplug', 'timer', 'rec', 'elim', 'face', 'dark', 'mark', 'laser', 'bone', 'second', 'tiepin', 'parry', 'lowpow', 'eyelock', 'battery', 'molar', 'persona', 'thought', 'brink', 'freeze', 'teleport', 'cam']);
  const DOG_T0 = 1.2, DOG_GAP = 0.75, NOTE_AT = 0.5, DOG_ADD = 0.08, RAID_P = 0.1, RAID_DUR = 12, OBS_DELAY = 20, FEATHER = 0.3, STONE = 3; // 임시값 (README 표)
  const kind = () => ON && typeof E !== 'undefined' && E && E.ven ? E.ven.kind : null;
  const has = id => typeof ITEMS !== 'undefined' && ITEMS.has(id);
  const isEl = id => EL.has(id);
  const HALL = { side: 'R', type: 'hall', name: '복도 감독관', u: 1, phase: 'watch', t: 0, hall: true }; // 문 유리창으로 보는 사람 (E.staff 에는 없다: 적발 연출은 가장 가까운 감독관이 맡는다)

  // ---- 시험 시작 (game.js: BOON.bagIntro 다음) ----
  function start(E0, T, N) {
    E0.ven = null; if (!ON || STATE.titleBuild || !KIND[T.id]) return;
    const k = KIND[T.id], V = E0.ven = { kind: k, pt: 0 };
    N.push({ text: NOTE[k], col: PAL.warn });
    if (k === 'hall') V.hall = { ph: 'idle', t: VT === 'now' ? 3 : between(10, 16), st: 0, n: 0 };
    else if (k === 'toilet') V.toi = { t: VT === 'now' ? 3 : between(14, 22), n: 0, cur: null };
    else if (k === 'handover') V.ho = { note: false, done: false, end: 0 };
    else if (k === 'bribed') { const s = E0.staff.find(x => x.type === 'dean') || E0.staff[E0.staff.length - 1]; if (s) { s.bribed = true; s.inside = true; V.inside = s; } V.raid = null; roll(V); }
    else if (k === 'observer') V.obs = { q: [], ring: 0, n: 0 };
    else if (k === 'recheck') V.rc = { pend: false, n: 0 };
    else if (k === 'scale') V.sc = { sum: 0, T: 0, avg: 0 };
    else if (k === 'medusa') { const s = E0.staff.find(x => x.name === '아테나') || E0.staff.find(x => !x.fixed); if (s) { s.name = '메두사'; s.medusa = true; V.med = s; } V.stone = 0; V.meet = 0; V.n = 0; }
    else if (k === 'dog') { const R = E0.it, list = R && R.on ? R.list.filter(isEl) : [], n = list.length, gap = n > 6 ? 4.5 / n : DOG_GAP; V.dog = { list, n }; if (typeof BOON !== 'undefined' && BOON.bagGeo) BOON.bagGeo({ THREE }); // 가방 모델을 미리 읽어 둔다
      if (!E0.intro) E0.intro = { kind: 'dog', t: 0, dur: DOG_T0 + n * gap + (n ? 1.5 : 1.6), n, gap, add: Math.min(0.9, DOG_ADD * n), names: list.map(id => ITEMS.DEF[id] ? ITEMS.DEF[id].n : id) };
      if (list.length) N.push({ text: `탐지견이 전자 장비 ${list.length}개를 찾았다 · 의심 ${Math.round(Math.min(0.9, DOG_ADD * list.length) * 100)}%에서 시작`, col: PAL.bad }); else N.push({ text: '탐지견이 가방을 그냥 지나갔다', col: PAL.good }); }
  }
  function roll(V) { V.raidAt = VT === 'raid' && E.part === 0 ? 4 : rng() < RAID_P ? between(0.25, 0.6) * E.timeTotal : null; }

  // ---- 교시 시작 (game.js beginPart 의 p > 0 맨 앞: 의심을 넘기기 전) ----
  function part(p) {
    const V = ON && E && E.ven; if (!V || p <= 0) return; V.pt = 0;
    if (V.kind === 'handover' && !V.ho.done) { const H = V.ho; H.done = true; H.end = E.sus; H.note = VT === 'note' || E.sus >= NOTE_AT - 1e-9; E.sus = 0; // 새 감독관은 앞 의심을 모른다
      E.staff = ['dean', 'homeroom'].map((type, i) => newStaff({ type, name: '2교시 감독관' }, i, E.T));
      say(H.note ? '감독관 교대 · 나가던 감독관이 새 감독관에게 쪽지를 건넨다: "저 학생, 주의해서 보세요"' : '감독관 교대 · 새 감독관은 나를 모른다 (의심 0부터)', H.note ? PAL.bad : PAL.good); sfx.door(); }
    if (V.kind === 'bribed') { endRaid(V); roll(V); }
    if (V.kind === 'recheck') V.rc.pend = true;
  }

  // ---- 매 프레임 (game.js: 감독관 움직인 뒤, 의심 계산 전) ----
  function step(dt) {
    const V = ON && E && E.ven; if (!V) return; V.pt += dt;
    if (V.dog && !V.dog.done) { V.dog.done = true; E.sus = Math.max(E.sus, Math.min(0.9, DOG_ADD * V.dog.n)); } // 입실 장면을 건너뛰어도(점검 주소) 탐지견 몫은 안고 시작
    const T = E.T;
    if (V.kind === 'hall') hallStep(V.hall, dt);
    else if (V.kind === 'toilet') toiStep(V.toi, dt, T);
    else if (V.kind === 'bribed') raidStep(V, dt, T);
    else if (V.kind === 'observer') obsStep(V.obs, dt);
    else if (V.kind === 'recheck' && V.rc.pend) { V.rc.pend = false; recheck(V.rc); }
    else if (V.kind === 'scale' && !E.finalQ) { V.sc.sum += E.sus * dt; V.sc.T += dt; V.sc.avg = V.sc.sum / Math.max(0.001, V.sc.T); }
    else if (V.kind === 'medusa') medStep(V, dt);
  }
  function hallStep(H, dt) { // 복도 발소리(1.9초) → 문 유리창으로 들여다봄(2.6~3.6초) → 멀어지는 발소리
    H.t -= dt; if (H.ph === 'look') HALL.t += dt;
    if (H.ph === 'idle') { if (H.t <= 0) { H.ph = 'come'; H.t = 1.9; H.st = 0; } return; }
    if (H.ph !== 'look') { H.st -= dt; if (H.st <= 0) { H.st = 0.42; const near = H.ph === 'come' ? 1 - H.t / 1.9 : Math.max(0, H.t / 1.2); sfx.foot(0.9, 0.02 + 0.07 * near); if (H.ph === 'come') ITEMS.onStep({ phase: 'walk', side: 'R', u: 1 }, near); } }
    if (H.t > 0) return;
    if (H.ph === 'come') { H.ph = 'look'; H.t = between(2.6, 3.6); H.n++; HALL.t = 0; }
    else if (H.ph === 'look') { H.ph = 'go'; H.t = 1.2; H.st = 0.25; }
    else { H.ph = 'idle'; H.t = between(13, 22); }
  }
  function toiStep(O, dt, T) { // 수험생 하나가 화장실에 간다 → 감독관 하나가 따라 나갔다가(9~12초) 문 앞 금속 탐지기 검사를 하고 돌아온다
    if (!O.cur) { O.t -= dt; if (O.t > 0 || O.n >= 2) return;
      const c = E.staff.filter(s => !s.fixed && !s.out && !(s.blink > 0) && !s.bossCtl && (s.phase === 'stand' || s.phase === 'walk'));
      if (c.length < 1 || E.staff.filter(s => !s.fixed && !s.out).length < 2) { O.t = 2; return; } // 감독관이 둘 이상 있을 때만 (하나뿐이면 못 나간다)
      const s = c[Math.floor(rng() * c.length)], to = 0.94; O.n++; sfx.hand();
      E.labSay = { text: '(수험생 하나가 손을 든다: "화장실 다녀오겠습니다.")', t: 0 };
      s.help = { u0: s.u, u: to, k: 0, go: Math.max(0.6, Math.abs(to - s.u) / Math.max(0.05, T.speed * tune.proctor_speed * 1.6)), stay: 0.6 }; s.phase = 'help'; s.t = 0; s.peek = s.check = null;
      O.cur = { s, st: 'go', t: 0 }; return; }
    const c = O.cur, s = c.s; c.t += dt;
    if (c.st === 'go') { if (s.phase !== 'help' || !s.help) { s.help = null; s.u = 0.94; s.out = true; s.toiOut = true; setPhase(s, 'stand', 99); sfx.door(); E.labSay = { text: '(감독관이 수험생을 데리고 나갔다. 교실엔 감독관 하나.)', t: 0 }; c.st = 'out'; c.t = 0; c.dur = between(9, 12); } return; }
    if (c.t > c.dur - 1.3 && !c.b1) { c.b1 = true; sfx.beep(); } if (c.t > c.dur - 1.0 && !c.b2) { c.b2 = true; sfx.beep(); } // 문밖 금속 탐지기
    if (c.t >= c.dur) { s.out = false; s.toiOut = false; s.u = 0.94; s.dir = -1; setPhase(s, 'walk', procDur(T.walk)); sfx.door(); E.labSay = { text: '(금속 탐지기 검사를 마치고 둘이 돌아왔다.)', t: 0 }; O.cur = null; O.t = between(20, 30); }
  }
  function raidStep(V, dt, T) { // 교시마다 10% 확률: 수사관 둘이 들이닥쳐 12초 동안 지켜본다. 그동안 한패 감독관도 평소처럼 본다
    if (!V.raid && V.raidAt != null && V.pt >= V.raidAt) { V.raidAt = null; V.raid = { t: 0 };
      for (const side of ['L', 'R']) { const c = newStaff({ type: 'agent', name: '수사관' }, E.staff.length, T); c.raid = true; c.side = side; c.u = 0.94; c.dir = -1; setPhase(c, 'watch', 2.2 + rng()); c.away = false; E.staff.push(c); }
      if (V.inside) V.inside.bribed = false; sfx.knock(); sfx.door(); say(`수사관이 들이닥쳤다: "그대로 앉아 계세요. 시험장 점검입니다." · ${RAID_DUR}초 동안 한패 관리관도 평소처럼 본다`, PAL.bad); return; }
    if (!V.raid) return; V.raid.t += dt;
    if (!V.raid.leave) { for (const c of E.staff) if (c.raid && (c.phase === 'stand' || c.phase === 'walk') && rng() < dt * 0.5) setPhase(c, 'tell', T.tell || 0.6); // 수사관은 자주 돌아본다
      if (V.raid.t >= RAID_DUR) { V.raid.leave = true; for (const c of E.staff) if (c.raid) { c.check = c.peek = null; c.help = { u0: c.u, u: 0.94, k: 0, go: Math.max(0.4, Math.abs(0.94 - c.u) / Math.max(0.05, T.speed * tune.proctor_speed * 1.6)), stay: 0.05 }; c.phase = 'help'; c.t = 0; } E.labSay = { text: '(수사관들이 문 쪽으로 걸어 나간다.)', t: 0 }; } } // 문까지 걸어가서 나간다 (걷는 동안은 안 본다)
    else if (!E.staff.some(c => c.raid && c.phase === 'help' && c.help && c.help.k < 1)) { endRaid(V); sfx.door(); E.labSay = { text: '(수사관이 나갔다. 관리관이 다시 눈을 찡긋한다.)', t: 0 }; }
  }
  function endRaid(V) { if (!V.raid) return; V.raid = null; E.staff = E.staff.filter(s => !s.raid); if (V.inside) V.inside.bribed = true; }
  function obsStep(O, dt) { // 관찰자 신고: 녹화된 의심이 20초 뒤에 한꺼번에 오르고, 직원이 내 자리로 온다 (그때 의심이 낮으면 버틴다)
    if (O.ring > 0) O.ring -= dt;
    for (const p of O.q) p.t -= dt;
    const due = O.q.filter(p => p.t <= 0); if (!due.length) return;
    O.q = O.q.filter(p => p.t > 0); const v = due.reduce((a, p) => a + p.v, 0);
    E.sus = Math.min(1, E.sus + v); E.source = { how: 'cctv', by: null }; msHit({ cctv: 1 }); O.n++;
    if (O.ring <= 0) { O.ring = 3; for (let i = 0; i < 3; i++) toneAt(1320, 0.06, 'square', 0.06, i * 0.12); toneAt(990, 0.08, 'square', 0.05, 0.4);
      const s = E.staff.some(x => x.phase === 'check') ? null : E.staff.find(x => !x.fixed && !x.out && !x.bossCtl && (x.phase === 'stand' || x.phase === 'walk')); if (s) { s.help = s.peek = null; s.check = { stage: 'go', k: 0, t: 0, u0: s.u }; s.phase = 'check'; s.t = 0; } // 신고를 받은 직원이 내 자리로 온다 (책상 검사와 같은 규칙)
      E.labSay = { text: `(원격 관찰자 전화: "이 자리 영상, 확인 바랍니다." · 의심 +${Math.round(v * 100)}%)`, t: 0 }; }
  }
  function defer(v) { const V = E && E.ven; if (!V || V.kind !== 'observer' || v <= 0) return; const q = V.obs.q, last = q[q.length - 1]; if (last && last.t > OBS_DELAY - 1) last.v += v; else q.push({ t: OBS_DELAY, v }); }
  function recheck(C) { // 블록이 시작되면 감독관이 내 자리로 와서 손바닥·주머니를 본다 (책상 검사와 같은 규칙: 그동안 스캔하거나 렌즈에 답이 떠 있으면 의심)
    const c = E.staff.filter(s => !s.fixed && !s.out && !s.bossCtl && (s.phase === 'stand' || s.phase === 'walk' || s.phase === 'watch' || s.phase === 'tell')); if (!c.length || E.staff.some(s => s.phase === 'check')) return;
    const s = c[Math.floor(rng() * c.length)]; s.help = s.peek = null; s.check = { stage: 'go', k: 0, t: 0, u0: s.u }; s.phase = 'check'; s.t = 0; C.n++;
    say('쉬는 시간이 끝나자 재검사 · 감독관이 내 손바닥·주머니를 보러 온다', PAL.warn); sfx.hand();
  }
  function medStep(V, dt) { // 메두사가 나를 보는 동안 고개를 들면(시험지가 아닌 곳을 보면) 0.2초 만에 3초 굳는다
    if (V.stone > 0) { V.stone -= dt; E.holding = false; if (V.stone <= 0) { V.stone = 0; toneAt(420, 0.08, 'triangle', 0.06); E.labSay = { text: '(굳은 몸이 풀렸다.)', t: 0 }; } return; }
    const M = V.med, look = !!M && !M.out && !(M.blink > 0) && M.phase === 'watch', up = E.view !== 'paper';
    if (look && up) { V.meet += dt; if (V.meet >= 0.2) { V.stone = STONE; V.meet = 0; V.n++; E.holding = false; toneAt(90, 0.45, 'sawtooth', 0.12); toneAt(60, 0.6, 'square', 0.08, 0.12); E.labSay = { text: '(메두사와 눈이 마주쳤다. 몸이 돌처럼 굳는다…)', t: 0 }; } }
    else V.meet = 0;
  }

  // ---- 의심 계산 (game.js threat · 의심 올리는 줄) ----
  function threat(add, base) { const V = kind() && E.ven; if (!V) return; if (V.kind === 'hall' && V.hall.ph === 'look') add(base * 0.8, 'watch', HALL); }
  function deferOn() { return kind() === 'observer'; }
  function riskK(hold) { // 위험한 짓(스캔·스티커 들추기)을 들켰을 때 오르는 의심의 배수
    const k = kind(); let m = 1;
    if (k === 'acryl') m *= hold ? 1 + (has('matte') ? 0 : ITEMS.glowK(null)) : 0.5; // 칸막이: 렌즈 빛이 비쳐 2배(무광 코팅이면 반사 없음, 다크 모드면 1.4배) · 손은 가려서 절반
    if (k === 'handover' && E.part > 0 && E.ven.ho.note) m *= 2;
    return m;
  }
  function idleK() { return kind() === 'handover' && E.part > 0 && E.ven.ho.note ? 2 : 1; }
  function noCatch() { return kind() === 'scale'; } // 저승: 100%에서 바로 걸리지 않고 끝에 저울로 잰다
  function frozen() { return kind() === 'medusa' && E.ven.stone > 0; }
  function beforeFinish() { // game.js finishExam 맨 앞
    const V = kind() && E.ven; if (!V || V.kind !== 'scale' || E.caught) return;
    V.sc.heavy = V.sc.avg > FEATHER + 1e-9; if (V.sc.heavy) E.forceFail = true;
  }
  function results() { // game.js finishExam: RZ 를 만든 뒤
    const V = kind() && E.ven; if (!V || typeof RZ === 'undefined' || !RZ) return;
    if (V.kind === 'scale' && !E.caught) RZ.scale = { avg: V.sc.avg, heavy: !!V.sc.heavy };
  }

  // ---- 렌즈 위 표시 (drawExamHud 를 감싼다) ----
  function rr(b, x, y, w, h, r) { b.beginPath(); if (b.roundRect) b.roundRect(x, y, w, h, r); else b.rect(x, y, w, h); }
  function chip(k, text, x, y, col, size = 10) { const w = k.TW(text, size, 800) + 12; k.b.globalAlpha = 0.86; k.R(x - w / 2, y - 8, w, 16, col || '#0a0a0e'); k.b.globalAlpha = 1; k.T(text, x, y, size, '#ffffff', 'center', 800); }
  function eye(b, x, y, s, iris, open) { b.save(); b.translate(x, y); b.fillStyle = '#f4f1e6'; b.beginPath(); b.ellipse(0, 0, s, s * 0.55 * open, 0, 0, 7); b.fill(); b.fillStyle = iris; b.beginPath(); b.arc(0, 0, s * 0.42 * Math.max(0.3, open), 0, 7); b.fill(); b.fillStyle = '#0a0a0e'; b.beginPath(); b.ellipse(0, 0, s * 0.12, s * 0.36 * open, 0, 0, 7); b.fill(); b.restore(); }
  function drawHud(k, L, E0, now) {
    const V = ON && E0 && E0.ven; if (!V || E0.caught || E0.over || E0.intro) return;
    const b = k.b, W = L.W, HH = L.H, warn = !(typeof BOON !== 'undefined' && BOON.warnOff());
    if (V.kind === 'hall' && warn && (V.hall.ph === 'look' || V.hall.ph === 'come')) { // 오른쪽(장비 버튼 줄 왼쪽): 문 + 유리창의 눈
      const look = V.hall.ph === 'look', x = W - 112, y = 150, a = look ? 1 : 0.55 + 0.25 * Math.sin(now * 10);
      b.save(); b.globalAlpha = 0.9 * a; rr(b, x, y, 34, 58, 3); b.fillStyle = '#5a3a22'; b.fill(); b.fillStyle = look ? '#cfe2ec' : '#8fa3ae'; b.fillRect(x + 7, y + 7, 20, 20);
      if (look) eye(b, x + 17, y + 17, 7, '#3a2a1a', 1); else { b.fillStyle = 'rgba(20,24,30,0.55)'; b.fillRect(x + 7, y + 17, 20, 10); }
      b.fillStyle = '#e8c25a'; b.fillRect(x + 26, y + 32, 4, 4); b.restore(); chip(k, look ? '복도에서 들여다봄' : '복도 발소리', x + 17, y + 70, look ? '#8a1f1f' : '#4a3a20', 8.5);
    }
    if (V.kind === 'acryl' && E0.holding) { const g = has('matte') ? 0 : ITEMS.glowK(null); if (g > 0) glare(k, W, g, now); }
    if (V.kind === 'handover' && E0.part > 0 && V.ho.note) { const x = 16, y = 86; b.save(); b.translate(x + 14, y + 11); b.rotate(-0.1); b.fillStyle = '#fff6c8'; b.fillRect(-14, -10, 28, 20); b.fillStyle = '#c0392b'; b.font = `800 8px ${FONT}`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('주의', 0, 0); b.restore(); chip(k, '주의 쪽지 · 의심 ×2', x + 82, y + 11, '#7a1f1f', 9); }
    if (V.kind === 'bribed') { const it = E0.it || {}, own = it.has && (it.has.face || it.has.eyelock || it.has.bribe); // 두툼한 봉투·표정 칩·눈맞춤 렌즈가 있으면 items.js 가 '매수' 표시를 그린다
      if (!own) { const rs = WORLD.staffRects ? WORLD.staffRects() : [], seen = {}; for (const r of rs) { const s = E0.staff[r.i]; seen[r.i] = 1; if (s && s.inside && s.bribed) chip(k, '한패', Math.max(40, Math.min(W - 60, r.x + r.w / 2)), Math.max(14, r.y - 10), '#8a6a10', 9); }
        E0.staff.forEach((s, i) => { if (!seen[i] && s.inside && s.bribed && !s.out) chip(k, `${s.side === 'L' ? '왼쪽' : '오른쪽'} · 한패 ${s.name}`, s.side === 'L' ? 76 : W - 128, 128, '#8a6a10', 9); }); }
      if (V.raid) chip(k, V.raid.leave ? '수사관이 나가는 중' : `수사관 점검 중 · ${Math.ceil(RAID_DUR - V.raid.t)}초 · 한패도 본다`, W / 2, 58, '#8a1f1f'); }
    if (V.kind === 'observer' && V.obs.q.length) { const v = V.obs.q.reduce((a, p) => a + p.v, 0), t = Math.min(...V.obs.q.map(p => p.t)), x = 10, y = 118, w = 150;
      b.save(); b.globalAlpha = 0.8; rr(b, x, y, w, 30, 6); b.fillStyle = '#0a0a0e'; b.fill(); b.restore();
      b.fillStyle = Math.floor(now * 3) % 2 ? '#ff5a4a' : '#7a2a24'; b.beginPath(); b.arc(x + 12, y + 10, 3.5, 0, 7); b.fill(); k.T('관찰자 신고 대기', x + 20, y + 10, 9, '#ffb0a8', 'left', 800);
      k.T(`+${Math.max(1, Math.round(v * 100))}% · ${Math.ceil(t)}초 뒤`, x + 20, y + 22, 10, '#ffffff', 'left', 800);
      k.R(x + 100, y + 20, 42, 4, '#3a4252'); k.R(x + 100, y + 20, 42 * Math.max(0, Math.min(1, 1 - t / OBS_DELAY)), 4, '#e8453e'); }
    if (V.kind === 'scale') drawScale(k, 80, 104, 0.9, V.sc.avg, now);
    if (V.kind === 'medusa') { const M = V.med, look = M && !M.out && M.phase === 'watch', tell = M && M.phase === 'tell';
      if (warn && (look || tell)) { const x = W / 2, y = 54; b.save(); b.globalAlpha = look ? 1 : 0.6 + 0.3 * Math.sin(now * 12); eye(b, x, y, 11, '#3ee87a', look ? 1 : 0.35); b.restore(); chip(k, look ? '메두사가 본다 · 고개 들지 마' : '메두사가 돌아본다', x, y + 17, look ? '#1d6a3a' : '#2a4a34', 9); }
      if (V.stone > 0) { b.save(); b.globalAlpha = 0.5; b.fillStyle = '#8c8c86'; b.fillRect(0, 0, W, HH); b.globalAlpha = 0.6; b.strokeStyle = '#3a3a36'; b.lineWidth = 2.5; b.beginPath();
        [[0.2, 0], [0.32, 0.3], [0.26, 0.55], [0.4, 1]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); [[0.82, 0], [0.7, 0.35], [0.78, 0.7], [0.66, 1]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); [[0.32, 0.3], [0.45, 0.38]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); [[0.7, 0.35], [0.58, 0.47]].forEach(([u, v], i) => i ? b.lineTo(u * W, v * HH) : b.moveTo(u * W, v * HH)); b.stroke(); b.restore();
        chip(k, `돌처럼 굳음 · ${V.stone.toFixed(1)}초 · 스캔·마킹 못 함`, W / 2, HH / 2, '#3a3a36', 11); } }
  }
  function glare(k, W, g, now) { // 감정평가사 칸막이: 스캔하는 동안 렌즈 빛이 내 앞 칸막이에 비친다 (화면 위쪽 = 칸막이 자리에 푸른 빛이 번짐)
    const b = k.b, a = Math.min(1, g) * (0.75 + 0.25 * Math.sin(now * 9)), cx = W / 2 + Math.sin(now * 1.7) * 30;
    b.save(); b.globalCompositeOperation = 'lighter';
    const gr = b.createRadialGradient(cx, 0, 4, cx, 0, 150); gr.addColorStop(0, `rgba(170,240,255,${0.5 * a})`); gr.addColorStop(0.4, `rgba(60,180,255,${0.22 * a})`); gr.addColorStop(1, 'rgba(30,120,255,0)');
    b.fillStyle = gr; b.fillRect(cx - 160, 0, 320, 130);
    b.strokeStyle = `rgba(210,250,255,${0.55 * a})`; b.lineWidth = 1.5; b.beginPath(); b.moveTo(cx - 74, 12); b.lineTo(cx - 22, 5); b.moveTo(cx + 16, 18); b.lineTo(cx + 66, 10); b.stroke(); b.restore(); // 칸막이 면에 비친 반사 줄
    chip(k, g >= 1 ? '칸막이에 렌즈 빛이 비친다 · 들키면 의심 2배' : '다크 모드 · 칸막이에 비친 빛이 약하다 (1.4배)', W / 2, 60, '#1d5a78', 9);
  }
  function drawScale(k, cx, cy, s, avg, now) { // 심장(평균 의심) ↔ 깃털(30%) 저울
    const b = k.b, heavy = avg > FEATHER, tilt = Math.max(-0.35, Math.min(0.35, (avg - FEATHER) * 1.6)), arm = 34 * s;
    b.save(); b.translate(cx, cy); b.globalAlpha = 0.9; rr(b, -64 * s, -16 * s, 128 * s, 44 * s, 6); b.fillStyle = 'rgba(10,10,14,0.72)'; b.fill(); b.globalAlpha = 1;
    b.strokeStyle = '#d8b25a'; b.lineWidth = 2 * s; b.beginPath(); b.moveTo(0, -8 * s); b.lineTo(0, 14 * s); b.stroke();
    b.save(); b.translate(0, -6 * s); b.rotate(tilt); b.beginPath(); b.moveTo(-arm, 0); b.lineTo(arm, 0); b.stroke();
    const pan = (x, draw) => { b.save(); b.translate(x, 0); b.rotate(-tilt); b.strokeStyle = '#d8b25a'; b.lineWidth = 1 * s; b.beginPath(); b.moveTo(0, 0); b.lineTo(-7 * s, 10 * s); b.moveTo(0, 0); b.lineTo(7 * s, 10 * s); b.stroke(); b.beginPath(); b.moveTo(-9 * s, 10 * s); b.lineTo(9 * s, 10 * s); b.lineWidth = 2 * s; b.stroke(); draw(); b.restore(); };
    pan(-arm, () => { b.fillStyle = heavy ? '#ff4a4a' : '#d84a5a'; b.beginPath(); b.arc(-2.6 * s, 4 * s, 3.2 * s, 0, 7); b.arc(2.6 * s, 4 * s, 3.2 * s, 0, 7); b.fill(); b.beginPath(); b.moveTo(-5.6 * s, 5 * s); b.lineTo(0, 10.5 * s); b.lineTo(5.6 * s, 5 * s); b.fill(); });
    pan(arm, () => { b.strokeStyle = '#f4f1e6'; b.lineWidth = 1.4 * s; b.beginPath(); b.moveTo(-5 * s, 9 * s); b.quadraticCurveTo(0, -1 * s, 6 * s, 1 * s); b.stroke(); for (let i = 0; i < 4; i++) { b.beginPath(); b.moveTo(-3 * s + i * 2.4 * s, 6.5 * s - i * 1.4 * s); b.lineTo(-1 * s + i * 2.4 * s, 3 * s - i * 1.4 * s); b.stroke(); } });
    b.restore(); b.restore();
    k.T(`심장 ${Math.round(avg * 100)}%`, cx - 40 * s, cy + 22 * s, 8.5 * s, heavy ? '#ff8a80' : '#ffd0d0', 'center', 800); k.T('깃털 30%', cx + 40 * s, cy + 22 * s, 8.5 * s, '#f4f1e6', 'center', 800);
  }
  function drawResults(k, L) { // game.js results 그리기: 저승 심장 저울 판정
    const S = typeof RZ !== 'undefined' && RZ && RZ.scale; if (!S || RZ.shownAt == null || now - RZ.shownAt < 0.3) return;
    const W = L.W, y = 206; k.b.save(); k.b.globalAlpha = Math.min(1, (now - RZ.shownAt - 0.3) / 0.4); rr(k.b, W / 2 - 176, y - 30, 352, 92, 8); k.b.fillStyle = 'rgba(14,6,6,0.78)'; k.b.fill(); drawScale(k, W / 2, y, 1.25, S.avg, now);
    k.SUB(S.heavy ? `염라대왕: "심장이 깃털보다 무겁구나." (평균 의심 ${Math.round(S.avg * 100)}%)` : `염라대왕: "가볍구나. 지나가라." (평균 의심 ${Math.round(S.avg * 100)}%)`, W / 2, y + 48, 11, S.heavy ? '#ffb0a8' : '#d8ffe0', 'center'); k.b.restore();
  }

  // ---- 입실 장면: 탐지견 (E.intro.kind === 'dog') ----
  function introStep(I, at) { // game.js 입실 장면 고리 (킁킁 · 전자 장비마다 컹! 의심 +8%)
    for (const s of [0.45, 0.62, 0.8, 0.97]) if (at(s)) toneAt(1700 + rng() * 500, 0.025, 'triangle', 0.02);
    for (let i = 0; i < I.n; i++) if (at(DOG_T0 + i * I.gap)) { toneAt(300, 0.07, 'square', 0.12); toneAt(210, 0.1, 'sawtooth', 0.1, 0.05); E.sus = Math.min(0.9, E.sus + I.add / I.n); }
    if (!I.n && at(1.6)) toneAt(520, 0.06, 'triangle', 0.05);
  }
  function drawDogIntro(k, L, E0, now) { // 자막 (보스 가방 걷기와 같은 자리)
    const I = E0.intro, t = I.t, W = L.W, HH = L.H, i = Math.floor((t - DOG_T0) / I.gap);
    let line = '(입실 검사: 탐지견이 가방 냄새를 맡는다…)';
    if (I.n && t >= DOG_T0) line = i < I.n ? `"컹!" · ${I.names[i]} (전자 장비 · 의심 +8%)` : `(전자 장비 ${I.n}개 · 의심 ${Math.round(I.add * 100)}%에서 시작)`;
    else if (!I.n && t >= 1.6) line = '(탐지견이 그냥 지나간다. 전자 장비가 없다.)';
    k.SUB(line, W / 2, HH - 48, 12, I.n && t >= DOG_T0 ? '#ffd0c8' : '#ffffff', 'center');
  }

  // ---- 3D (world3d.js 가 BOON.world 다음에 부른다) ----
  let B = null;
  function world(E0, now, A) {
    const V = ON && E0 && E0.ven, EX = A.EX; if (!EX || !EX.scene) return;
    if (B && B.sc !== EX.scene) { B = null; DOG = null; }
    if (!V) { if (DOG) DOG.root.visible = false; return; }
    if (!B) B = build(V, A); if (!B) return;
    if (V.kind === 'hall' && B.win) { const H = V.hall, look = H.ph === 'look', near = H.ph === 'come' ? 1 - H.t / 1.9 : H.ph === 'go' ? Math.max(0, H.t / 1.2) : look ? 1 : 0; if (B.win.k !== (look ? 2 : near > 0.05 ? 1 : 0)) { B.win.k = look ? 2 : near > 0.05 ? 1 : 0; paintWin(B.win, B.win.k); } }
    if (V.kind === 'medusa') medusa3d(V, now, A);
    if (V.kind === 'dog') dog3d(E0, now, A);
  }
  function build(V, A) {
    const { THREE, EX } = A, sc = EX.scene, o = { sc };
    if (V.kind === 'hall' && EX.door && EX.X1 != null) { // 문 유리창 (안쪽 면): 평소엔 복도 불빛, 발소리 땐 그림자, 들여다볼 땐 얼굴
      const tx = A.canvasTex(96, 128, false), m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.5), new THREE.MeshBasicMaterial({ map: tx.t, fog: false }));
      m.position.set(EX.X1 - 0.113, 1.55, EX.door.z - 0.15); m.rotation.y = -Math.PI / 2; sc.add(m); o.win = { tx, m, k: -1 }; paintWin(o.win, 0);
    }
    if (V.kind === 'acryl' && EX.desks) { // 책상마다 앞쪽에 투명 칸막이 (코로나 수능 칸막이처럼 아크릴 판 + 흰 테)
      const mat = new THREE.MeshBasicMaterial({ color: 0xd8f2ff, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), edge = new THREE.MeshLambertMaterial({ color: 0xe6eef2, emissive: 0x2a3034 }), geo = new THREE.PlaneGeometry(0.6, 0.42), bar = new THREE.BoxGeometry(0.62, 0.018, 0.018), post = new THREE.BoxGeometry(0.018, 0.42, 0.018);
      const put = (x, z, mine) => { const g = new THREE.Group(); g.position.set(x, 0.745, z - (mine ? 0.27 : 0.24)); const p = new THREE.Mesh(geo, mat); p.position.y = 0.21; g.add(p); const t = new THREE.Mesh(bar, edge); t.position.y = 0.42; g.add(t); for (const sx of [-0.3, 0.3]) { const f = new THREE.Mesh(post, edge); f.position.set(sx, 0.21, 0); g.add(f); } sc.add(g); return g; };
      const isMe = d => EX.my && Math.abs(d.x - EX.my.x) < 0.01 && Math.abs(d.z - EX.my.z) < 0.05;
      EX.desks.forEach(d => put(d.x, d.z, isMe(d))); if (EX.my && !EX.desks.some(isMe)) put(EX.my.x, EX.my.z, true);
    }
    return o;
  }
  function paintWin(w, k) { const g = w.tx.g, W = 96, H = 128; g.clearRect(0, 0, W, H);
    g.fillStyle = '#3a2716'; g.fillRect(0, 0, W, H); g.fillStyle = k === 1 ? '#7f909a' : '#b9cbd4'; g.fillRect(8, 8, W - 16, H - 16); // 나무 틀 · 복도 불빛
    if (k === 1) { g.fillStyle = 'rgba(30,36,44,0.5)'; g.beginPath(); g.ellipse(W / 2 + 14, H / 2 + 10, 22, 34, 0, 0, 7); g.fill(); } // 지나가는 그림자
    if (k === 2) { g.fillStyle = '#2a2420'; g.beginPath(); g.ellipse(W / 2, 70, 30, 34, 0, Math.PI, 0); g.fill(); g.fillStyle = '#d9a57c'; g.beginPath(); g.ellipse(W / 2, 76, 25, 30, 0, 0, 7); g.fill(); // 머리 · 얼굴
      g.fillStyle = '#2a2420'; g.fillRect(W / 2 - 26, 46, 52, 14); g.strokeStyle = '#1a1a1a'; g.lineWidth = 2.5; g.strokeRect(W / 2 - 19, 70, 15, 10); g.strokeRect(W / 2 + 4, 70, 15, 10); g.beginPath(); g.moveTo(W / 2 - 4, 74); g.lineTo(W / 2 + 4, 74); g.stroke();
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(W / 2 - 9, 75, 2.6, 0, 7); g.arc(W / 2 + 13, 75, 2.6, 0, 7); g.fill(); g.fillStyle = '#5a3a2a'; g.fillRect(W / 2 - 8, 94, 16, 3); g.fillStyle = '#2c3140'; g.fillRect(8, 108, W - 16, H - 116); } // 안경 · 눈 · 입 · 어깨
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(14, 12); g.lineTo(40, 12); g.lineTo(14, 52); g.fill(); w.tx.t.needsUpdate = true; } // 유리 반사
  let MED = null;
  function medusa3d(V, now, A) { // 메두사: 목각 머리 뼈에 뱀 머리카락을 붙이고, 나를 볼 때 눈이 초록으로 빛난다
    const i = V.med ? E.staff.indexOf(V.med) : -1, m = i >= 0 ? A.EX.staff[i] : null, host = m && m.carve && m.carve.userData && m.carve.userData.B ? m.carve : null;
    if (!host) return;
    if (!MED || MED.host !== host) { MED = snakeHair(host, A); if (!MED) return; }
    const look = V.med.phase === 'watch' && !V.med.out && !(V.med.blink > 0);
    MED.em.opacity += ((look ? 1 : 0.12) - MED.em.opacity) * 0.3;
    MED.snakes.forEach((s, k) => s.quaternion.copy(s.userData.q0).multiply(MED.tq.setFromAxisAngle(MED.ax, Math.sin(now * (look ? 6 : 2.6) + k * 0.9) * (look ? 0.35 : 0.18))));
  }
  function snakeHair(host, A) { // 머리 뼈 좌표에서 머리 꼭짓점들의 크기를 재서, 머리 크기에 맞춘 뱀 11마리와 두 눈을 붙인다
    const { THREE } = A, q = host.userData, j = q.D && q.D.J ? q.D.J.Head : null, bone = j != null ? q.B[j] : null, mesh = q.mesh, sk = mesh && mesh.skeleton; if (!bone || !sk || !sk.boneInverses[j]) return null;
    const Mi = sk.boneInverses[j], pa = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex.array, sw = mesh.geometry.attributes.skinWeight.array;
    const up = new THREE.Vector3(0, 1, 0).transformDirection(Mi), f0 = new THREE.Vector3(0, 0, 1).transformDirection(Mi), x = new THREE.Vector3().crossVectors(up, f0).normalize(), fw = new THREE.Vector3().crossVectors(x, up).normalize();
    const v = new THREE.Vector3(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < pa.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (si[i * 4 + c] === j) w += sw[i * 4 + c]; if (w < 0.5) continue; v.fromBufferAttribute(pa, i).applyMatrix4(Mi); const p = [v.dot(x), v.dot(up), v.dot(fw)]; for (let c = 0; c < 3; c++) { if (p[c] < lo[c]) lo[c] = p[c]; if (p[c] > hi[c]) hi[c] = p[c]; } }
    if (!(hi[1] > lo[1])) return null;
    const rx = (hi[0] - lo[0]) / 2, h = hi[1] - lo[1], rz = (hi[2] - lo[2]) / 2, R = (rx + rz) / 2, g = new THREE.Group();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, fw)); g.position.copy(x).multiplyScalar((lo[0] + hi[0]) / 2).addScaledVector(up, hi[1] - 0.2 * h).addScaledVector(fw, (lo[2] + hi[2]) / 2); // g: x 오른쪽 · y 위 · z 얼굴 앞, 정수리 조금 아래
    const sm = new THREE.MeshLambertMaterial({ color: 0x4f9a3e, emissive: 0x16380f, flatShading: true }), hm = new THREE.MeshLambertMaterial({ color: 0x2f6e28, emissive: 0x0e260a, flatShading: true }), tm = new THREE.MeshBasicMaterial({ color: 0xc0392b });
    const len = 0.55 * h, th = 0.1 * R, body = new THREE.CylinderGeometry(th * 0.55, th, len, 5); body.translate(0, len / 2, 0); const hg = new THREE.BoxGeometry(th * 2, th * 1.3, th * 2.6), tg = new THREE.BoxGeometry(th * 0.3, th * 0.2, th * 1.2);
    const snakes = [], N = 11;
    for (let k = 0; k < N; k++) { const a = 0.6 + (Math.PI * 2 - 1.2) * k / (N - 1), s = new THREE.Group(); s.position.set(Math.sin(a) * R * 0.82, (k % 2) * 0.06 * h, Math.cos(a) * R * 0.82); // 얼굴 앞(±0.6 rad)은 비운다
      s.userData.q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a) * 0.85, 0.55, Math.cos(a) * 0.85).normalize()); s.quaternion.copy(s.userData.q0);
      s.add(new THREE.Mesh(body, sm)); const hd = new THREE.Mesh(hg, hm); hd.position.set(0, len + th * 0.3, th * 0.5); hd.rotation.x = -0.5; s.add(hd); const tn = new THREE.Mesh(tg, tm); tn.position.set(0, len + th * 0.2, th * 1.9); s.add(tn); g.add(s); snakes.push(s); }
    const em = new THREE.MeshBasicMaterial({ color: 0x6aff8a, transparent: true, opacity: 0.12, fog: false }), eg = new THREE.SphereGeometry(0.11 * R, 8, 6);
    for (const sx of [-0.32, 0.32]) { const e = new THREE.Mesh(eg, em); e.position.set(sx * rx, -0.36 * h, rz * 1.02); g.add(e); } // 두 눈 (평소엔 희미, 나를 볼 때 초록으로)
    bone.add(g); return { host, g, snakes, em, ax: new THREE.Vector3(1, 0, 0), tq: new THREE.Quaternion() };
  }
  let DOG = null;
  function dog3d(E0, now, A) { // 입실 탐지견: 화면 오른쪽 아래 내 가방에 코를 대고 킁킁, 전자 장비마다 컹
    const I = E0.intro && E0.intro.kind === 'dog' ? E0.intro : null;
    if (!I) { if (DOG) DOG.root.visible = false; return; }
    const GEO = typeof BOON !== 'undefined' && BOON.bagGeo ? BOON.bagGeo(A) : null, { THREE } = A;
    if (!DOG) { const root = new THREE.Group(), top = (m, ro) => { m.renderOrder = ro; m.material.transparent = true; m.material.fog = false; m.onBeforeRender = r => r.clearDepth(); return m; };
      const bagP = new THREE.Group(); root.add(bagP); const dog = new THREE.Group(); root.add(dog);
      const box = (w, h, d, c, x, y, z, p = dog) => { const m = top(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.3), flatShading: true })), 9992); m.position.set(x, y, z); p.add(m); return m; }; // 셰퍼드: 갈색 몸 · 검은 등·주둥이·귀
      box(0.5, 0.26, 0.26, 0x7a4a22, 0.42, -0.02, 0); box(0.42, 0.06, 0.27, 0x2a1c12, 0.46, 0.1, 0); const head = new THREE.Group(); dog.add(head); // 목·몸 (화면 밖으로) · 머리
      box(0.26, 0.22, 0.22, 0x8a5428, 0, 0, 0, head); box(0.16, 0.1, 0.14, 0x3a2818, -0.19, -0.04, 0, head); box(0.05, 0.05, 0.06, 0x141414, -0.28, -0.02, 0, head); // 머리 · 주둥이 · 코
      box(0.04, 0.17, 0.09, 0x22160e, 0.02, 0.17, 0.08, head).rotation.x = 0.25; box(0.04, 0.17, 0.09, 0x22160e, 0.02, 0.17, -0.08, head).rotation.x = -0.25; // 쫑긋 선 귀 // 귀
      box(0.03, 0.03, 0.03, 0x101010, -0.08, 0.06, 0.07, head); box(0.03, 0.03, 0.03, 0x101010, -0.08, 0.06, -0.07, head); // 눈
      box(0.06, 0.05, 0.27, 0xc0392b, 0.15, -0.06, 0); // 목줄
      A.EX.scene.add(root); DOG = { root, bagP, dog, head, bag: null }; }
    if (GEO && !DOG.bag) { const bm = new THREE.Mesh(GEO.g, new THREE.MeshLambertMaterial({ map: GEO.tx, emissive: 0x3a3024 })); bm.renderOrder = 9990; bm.material.transparent = true; bm.material.fog = false; bm.onBeforeRender = r => r.clearDepth(); bm.rotation.y = -Math.PI / 2; DOG.bagP.add(bm); DOG.bag = bm; }
    const cam = A.EX.cam, t = I.t, ease = A.ease, clamp = A.clamp, lerp = A.lerp; DOG.root.visible = true; DOG.root.position.copy(cam.position); DOG.root.quaternion.copy(cam.quaternion);
    const S = 0.16, bx = 0.1, by = -0.1 - (1 - ease(clamp(t / 0.35, 0, 1))) * 0.25, bz = -0.45; DOG.bagP.position.set(bx, by, bz); DOG.bagP.rotation.set(0.15, -0.45, 0); DOG.bagP.scale.setScalar(S);
    const inn = ease(clamp((t - 0.2) / 0.6, 0, 1)), out = ease(clamp((t - (I.dur - 0.7)) / 0.6, 0, 1)), k = Math.floor((t - DOG_T0) / I.gap), bark = I.n && k >= 0 && k < I.n ? clamp(1 - ((t - DOG_T0) - k * I.gap) / 0.3, 0, 1) : 0;
    DOG.dog.position.set(lerp(0.55, bx + 0.07, inn) + out * 0.5, by + 0.02 + Math.sin(now * 18) * 0.004 * (1 - bark), bz + 0.02); DOG.dog.scale.setScalar(0.22); DOG.dog.rotation.set(0, 0.25, 0.15);
    DOG.head.rotation.z = bark * 0.5 + Math.sin(now * 22) * 0.04; DOG.head.position.y = bark * 0.08;
  }

  if (ON) { // 렌즈 그리기 · 입실 장면을 감싼다 (boss-boon.js 처럼 전역 함수 덮기)
    const h0 = drawExamHud; drawExamHud = function (k, L, E0, now, H) { const r = h0(k, L, E0, now, H); drawHud(k, L, E0, now); return r; };
    const i0 = drawIntro; drawIntro = function (k, L, E0, now) { if (E0 && E0.intro && E0.intro.kind === 'dog') return drawDogIntro(k, L, E0, now); return i0(k, L, E0, now); };
  }

  return { ON, KIND, EL, isEl, start, part, step, threat, deferOn, defer, riskK, idleK, noCatch, frozen, beforeFinish, results, introStep, world, drawResults };
})();
