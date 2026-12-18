// [새 틀 3단계] 상점 · 가방 · 장비 (12-06, 승민 최종안 '고친 C'의 공통 장비 50개)
// · AI마켓 '상품': 8개 진열(절반은 지금 구간, 12-08 4 → 8), 시험 3판마다 새 진열, 새로고침 값 1 → +1 (새 진열 때 다시 1), 해외·외계에 처음 들어가면 무료 초기화권 1장
// · AI마켓 '내 장비': 팔기 = 산 값 -1 (최소 1). 칸 장비는 가방 칸 + 2개까지 가질 수 있다
// · 문고리에 건 가방: 칸 국내 3 · 해외 4 · 외계 5 (+1 안감 주머니). 가방에 담아 간 장비만 시험에서 듣는다 (0칸 장비는 가지고만 있으면 된다)
// · 시험 중: 액티브 장비(누르는 장비)는 화면 왼쪽 끝 한 줄 버튼 (t108). [t110] 12-08 승민: 가방에 3개까지 · PC 키 Q E R (W 는 정면 보기 키라서). 월가·인류의 마지막 시험은 가방을 걷어 가고, 인간 인증 시험은 장비를 못 쓴다
// 저장: G.items = { own: [id], pack: [id], shop: [{ id, sold }], np, rr, free, zmax, tog, fresh }
// game.js 가 시험·고시원의 정해진 자리에서 ITEMS.* 를 부른다. 이 파일은 game.js 보다 먼저 읽히므로, 읽히는 순간에는 G·E·STATE 를 건드리지 않는다
const ITEMS = (() => {
  const ZN = ['국내', '해외', '외계'], GC = ['#7d8798', '#2a8f9a', '#7b5cc4'];
  const USE_NAME = { always: '늘 켜짐', press: '액티브 장비', hold: '액티브 · 꾹 누르기', toggle: '액티브 · 켜고 끄기', pre: '시험 전 장비', cond: '때가 오면 저절로', probe: '조사실 장비', bag: '가방 장비' };
  // [id, 이름, 값, 칸, 구간(0 국내 · 1 해외 · 2 외계), 열리는 때(이 시험에 합격한 뒤 · null 은 그 구간 처음부터), 쓰는 법, 효과, 덧붙임(횟수·대가), 그림, 3D 모델]
  const RAW = [
    ['ring', '진동 반지', 2, 1, 0, null, 'always', '돌아보기 직전 진동', '안드로이드 폰은 실제로 떨림 · 낌새 0.15초 길어짐', 'ring'], // [t108] 12-07 승민 '실제 진동'
    ['earplug', 'AI 귀마개', 2, 1, 0, null, 'always', '발소리 방향을 화살표로', '걷는 감독관만 · 뒤쪽도 표시', 'earplug'], // [t108] 12-07 승민: 이름 'AI 귀마개' · 화살표는 도트로
    ['candy', '피톤치드 목캔디', 2, 1, 0, null, 'always', '의심 식는 속도 1.5배', '스캔하지 않을 때 · 의심 칸에 잎', 'candy'], // [t108] 12-07 승민: 이름 · 식을 때 의심 칸에 피톤치드 잎
    ['loupe', '돋보기 필름', 2, 1, 0, null, 'always', '스캔 시간 10% 단축', '', 'loupe'],
    ['timer', '타이머 손목시계', 2, 1, 0, null, 'always', '시험 시간 +5초', '교시마다', 'watch', 'g_watch'],
    ['flick', '튕기는 지우개', 2, 1, 0, null, 'press', '사용 시 감독관 3초 유인', '시험마다 1번 · 나를 볼 때 쓰면 적발', 'eraser', 'g_eraser'],
    ['lawyer', '변호사 명함', 2, 0, 0, null, 'probe', '압수 시 가장 싼 장비로', '조사실에서 · 가방 칸 안 차지', 'card'],
    ['matte', '무광 렌즈 코팅', 3, 1, 0, null, 'always', '주시 중 스캔 의심 20%↓', '일할 때 렌즈 둘레가 젖빛으로', 'lens'], // [t108] 12-07 승민 'HUD에 티가 나게'
    ['elim', '오답 지우개', 3, 1, 0, null, 'press', '시험지의 오답 둘을 지움', '교시마다 3번 · 지운 만큼 스캔이 짧아짐', 'eraserx'], // [t108] 12-07 승민: 칩 → 지우개가 보기를 지우는 연출
    ['route', '동선 예측 칩', 3, 1, 0, 'toeic', 'always', '감독관의 다음 움직임 표시', '감독관 옆에 갈 방향 · 돌아볼 때는 눈 표시', 'chiproute'], // [t108] 12-07 승민: 표정 분석 → 동선 예측
    ['energy', '에너지 드링크', 3, 1, 0, 'toeic', 'press', '4초 동안 스캔 2배', '교시마다 1번 · 뒤 3초 스캔 불가', 'can'],
    ['strap', '전파 차단 안경줄', 3, 1, 0, 'toeic', 'always', '전파 탐지 의심 40%↓', '전파가 오면 렌즈 둘레에서 막는 게 보임', 'strap'],
    ['blindmap', 'CCTV 사각 지도', 3, 1, 0, 'civil7', 'always', 'CCTV가 볼 때 오른쪽 위에 표시', 'CCTV 의심 25%↓ · 오기 직전에도 표시', 'map'], // [t108] 12-07 승민: 오른쪽 위 'CCTV 주시 중'
    ['badge', '반장 배지', 3, 1, 0, 'civil7', 'always', '모범생 대우', '의심 50% 미만 ×0.6 · 넘으면 ×1.4', 'badge'],
    ['lavender', '라벤더 향수', 3, 1, 0, 'civil7', 'always', '옆을 지나간 감독관이 졸 수도', '향이 묻고 몇 초 뒤 40%로 5초 졺 · 교시마다 감독관마다 한 번', 'perfume'], // [t108] 12-07 승민: 디퓨저 → 지나가는 감독관에게 묻는 향수 (확률로 졺)
    ['mark', '캐시 메모리 칩', 4, 1, 0, 'cpa', 'always', '손을 떼도 스캔이 3초에 걸쳐 줄어듦', '그 안에 다시 누르면 남은 데서 이어서', 'chipcache'], // [t110] 12-08 승민: 책갈피 칩 → 임시 저장(캐시), 저장된 구간이 3초 동안 점점 사라진다
    ['lining', '안감 주머니', 4, 0, 0, 'cpa', 'bag', '가방 안쪽 그물 주머니 +1칸', '한 칸짜리 장비만 · 가방 칸 안 차지', 'pocket'], // [t108] 12-07 승민: 가방 안쪽 그물 주머니 (한 칸짜리만)
    ['safe', '이중 금고', 5, 0, 1, null, 'probe', '압수 30% 확률로 방어', '조사실에서 · 가방 칸 안 차지', 'safe'], // [t108] 12-07 승민 '50%는 너무 큰 것 같다' → 30% (임시)
    ['bone', '골전도 이어폰', 6, 1, 1, null, 'always', '새 효과를 고르는 중', '렌즈 빛 의심 규칙을 빼서 지금은 효과 없음', 'ear'], // [t110] 12-08 승민 '새 효과로 살리기' → 다음 보드에서 고른다
    ['parry', '받아치기 스톱워치', 6, 1, 1, null, 'press', '낌새에 맞춰 누르면 무효', '낌새 0.3초 안 · 속임수엔 낭비 · 15초 대기', 'stopwatch'],
    ['lowpow', '저전력 모드', 5, 1, 1, null, 'toggle', '탐지에 안 잡힘, AI 반만', '켜면 전파·드론·검사 의심 0 · 오답 둘만 지움', 'lowbat'],
    ['gum', '껌 나눠 주기', 5, 1, 1, null, 'pre', '비밀 감독관 찾기', '앞자리 비밀 감독관 표시 · 시작 의심 +5%', 'gum'],
    ['hat', '챙 넓은 모자', 6, 1, 1, null, 'always', '위에서 보는 눈 차단', 'CCTV·드론·단상 ×0.4 · 스캔 ×1.1 · 입실 검사엔 소용없음', 'hat'],
    ['eyelock', '눈맞춤 분석 렌즈', 5, 1, 1, null, 'cond', '눈 마주치면 속을 읽음', '1초 마주 보면 다음 행동 3개 · 의심 +5%', 'eye'],
    ['beads', '명상 염주', 5, 1, 1, null, 'hold', '쥐고 있으면 3배 빨리 식음', '최대 5초 · 쥔 동안 스캔 불가 · 20초 대기', 'beads'],
    ['battery', '고성능 보조 배터리', 7, 2, 1, 'oxford', 'always', 'AI 정답률 10%p 상승', '가방 두 칸', 'battery'],
    ['fine', '벌금 봉투', 7, 1, 1, 'oxford', 'cond', '적발 등 대신 벌금', '적발 때 크레딧 2 · 시험은 그대로 실패', 'env'],
    ['bribe', '두툼한 봉투', 8, 1, 1, 'oxford', 'pre', '감독관 하나 매수', '시험마다 크레딧 1 · 못 내면 빨간 등 +2', 'fatenv'],
    ['molar', '어금니 스피커', 11, 1, 2, null, 'always', '어디를 봐도 답 수신', '', 'tooth'],
    ['persona', 'AI 성격 스위치', 11, 1, 2, null, 'toggle', '신중한 AI / 대담한 AI', '신중: 확실할 때만 답 · 대담: 늘 답 하나(정답률 80%)', 'switch'],
    ['thought', '감독관 속마음 자막', 12, 1, 2, null, 'always', '감독관 생각이 자막으로', '텔레파시 학교에선 의심 ×1.3', 'thought'],
    ['brink', '벼랑 끝 칩', 12, 1, 2, null, 'always', '의심이 높을수록 빠름', '의심 50%부터 스캔 ×0.8 · 80%부터 ×0.6', 'cliff'],
    ['ghost', '존재감 지우개', 14, 1, 2, 'afterlife', 'cond', '시험당 1회 감독관 회피', '나를 본 감독관이 그냥 지나침', 'ghost'],
    ['inject', '숨은 문장 펜', 13, 1, 2, 'afterlife', 'always', 'AI 감독에게 숨은 부탁', 'AI 감독 의심 ×0.5 · 책상 검사 때 50%로 들킴(+30%)', 'pensparkle'],
    ['freeze', '정지 손목시계', 14, 1, 2, 'afterlife', 'press', '3초 동안 모두 멈춤', '시험마다 1번 · 스캔은 안 됨, 마킹은 됨', 'freeze'],
    ['teleport', '순간이동 비상 버튼', 13, 1, 2, 'afterlife', 'press', '옆 교실로 순간이동', '시험마다 1번 · 의심 30%에서 다시', 'button'],
    // [새 틀 4단계] 브로커에게서만 (텔레그램, 토익 앞): 상점 진열에는 안 나온다
    ['cam', '초소형 단추 카메라', 3, 1, 0, null, 'press', '사진 1장 · 8초 뒤 브로커 풀이', '시험마다 1번 · 브로커에게서만', 'camera', null, 'broker'],
  ];
  const GONE = { bottle: 2, stand: 3, rx: 3, misprint: 3, coffee: 4, calm: 3, dark: 3, sick: 3, rec: 3, laser: 4, second: 6, steno: 5, tea: 2, tiepin: 6 }; // [t108] 12-07 · [t110] 12-08 승민이 뺀 장비 (산 값)
  const DEFS = RAW.map(r => ({ id: r[0], n: r[1], c: r[2], s: r[3], z: r[4], u: r[5], k: r[6], d: r[7], x: r[8], ic: r[9], m: r[10] || null, b: r[11] === 'broker' })), DEF = {};
  DEFS.forEach(d => { DEF[d.id] = d; });
  const PART_MAX = { elim: 3, energy: 1 }, EXAM_MAX = { flick: 1, freeze: 1, teleport: 1, cam: 1 };
  const KEYS = ['Q', 'E', 'R'], ACT_MAX = 3, AI_TYPES = { robot: 1, omega: 1, holo: 1, webcam: 1 };
  const STAFF_HOW = { watch: 1, check: 1, webcam: 1, peek: 1, mole: 1, gaze: 1, eyeline: 1, looks: 1, ear: 1, mind: 1, family: 1 }; // 감독관이 나를 봐서 걸린 것 (존재감 지우개가 막는 것)
  const isBtn = d => !!d && (d.k === 'press' || d.k === 'hold' || d.k === 'toggle');
  const actN = S => S.pack.filter(id => isBtn(DEF[id])).length, canAct = (S, d) => !isBtn(d) || actN(S) < ACT_MAX; // [t110] 액티브 장비는 가방에 3개까지 (12-08 승민)
  const actTrim = S => { let n = 0; S.pack = S.pack.filter(id => !isBtn(DEF[id]) || ++n <= ACT_MAX); };
  const P = { pop: null, shake: -9, spin: -9, ppage: 0, why: '' }; // 상점·가방 화면의 잠깐 상태 (저장 안 함)
  const inR = (h, x, y, w, hh) => !!h && h[0] >= x && h[0] <= x + w && h[1] >= y && h[1] <= y + hh;

  // ---- 저장 · 진열 ----------------------------------------------------------------------
  let SG = null;
  function zoneNow() { const t = TIERS[nextTierIndex()]; return t ? Math.max(0, Math.min(2, t.act - 1)) : 0; }
  function unlocked(d) { if (!d.u) return true; const i = TIERS.findIndex(t => t.id === d.u); return i < 0 || !!G.cleared[i]; }
  function capB(S) { return [3, 4, 5][zoneNow()] + (typeof BOON !== 'undefined' ? BOON.bagAdd() : 0); } // 가방 바닥 칸 · [5단계 ②] 큰 가방 +2
  function lin(S) { return S.own.includes('lining') ? 1 : 0; } // [t108] 안감 그물 주머니: 한 칸짜리 장비 하나만 (12-07 승민)
  function cap(S, add) { const n1 = S.pack.filter(id => DEF[id] && DEF[id].s === 1).length + (add && add.s === 1 ? 1 : 0); return capB(S) + (lin(S) && n1 > 0 ? 1 : 0); } // 두 칸짜리는 그물 주머니에 못 들어간다
  function linId(S) { if (!lin(S) || used(S) <= capB(S)) return null; const ones = S.pack.filter(id => DEF[id] && DEF[id].s === 1); return ones.length ? ones[ones.length - 1] : null; } // 바닥이 다 차면 마지막에 넣은 한 칸짜리가 그물 주머니로
  function used(S) { return S.pack.reduce((a, id) => a + (DEF[id] ? DEF[id].s : 0), 0); }
  function slotOwned(S) { return S.own.filter(id => DEF[id] && DEF[id].s > 0).length; }
  function sellV(d) { return Math.max(1, d.c - tune.sell_cut); }
  function st() {
    if (SG === G && G.items) return G.items;
    SG = G; const S = G.items && typeof G.items === 'object' ? G.items : (G.items = {}), ok = id => !!DEF[id];
    { const raw = (Array.isArray(S.own) ? S.own : []).map(id => id === 'face' ? 'route' : id), back = raw.filter(id => GONE[id]).reduce((a, id) => a + GONE[id], 0); // [t108] 표정 분석 칩 → 동선 예측 칩 · 뺀 장비는 산 값을 돌려준다
      if (back > 0) { G.cr += back; setTimeout(() => { try { addNews('shop', `AI마켓: 판매를 멈춘 장비 환불 · 크레딧 ${back}`); save(); } catch (_) { } }, 0); }
      S.own = raw; if (Array.isArray(S.pack)) S.pack = S.pack.map(id => id === 'face' ? 'route' : id); }
    S.own = S.own.filter((id, i, a) => ok(id) && a.indexOf(id) === i);
    S.pack = (Array.isArray(S.pack) ? S.pack : []).filter((id, i, a) => ok(id) && DEF[id].s > 0 && S.own.includes(id) && a.indexOf(id) === i);
    { const sh0 = Array.isArray(S.shop) ? S.shop : []; S.shop = sh0.filter(o => o && ok(o.id)).map(o => ({ id: o.id, sold: !!o.sold })); if (S.shop.length && S.shop.length < sh0.length) S.shop = []; } // [t108] 진열에 뺀 장비가 있었으면 새로 진열
    S.np = Number(S.np) || 0; S.rr = Number(S.rr) || 0; S.free = Math.max(0, Number(S.free) || 0); S.fresh = !!S.fresh;
    S.tog = S.tog && typeof S.tog === 'object' ? S.tog : {};
    if (S.zmax == null) S.zmax = zoneNow();
    while (used(S) > cap(S)) S.pack.pop();
    actTrim(S);
    if (!S.shop.length) stock(S); else if (S.shopN !== SHOP_N) topUp(S);
    return S;
  }
  const SHOP_N = 8; // 12-08 승민 a_gearcount C '다 넣기 — 진열을 늘려요': 한 번에 4개 → 8개 (넷은 지금 구간, 넷은 열린 것 전부). 한 장에 둘씩 넘겨 본다
  function stock(S) { // SHOP_N개: 절반은 지금 구간 장비에서, 나머지는 지금까지 열린 것 전부에서 (가진 것은 빼고). 진열은 게임 난수를 쓰지 않는다
    const z = zoneNow(), pool = DEFS.filter(d => !d.b && d.z <= z && unlocked(d) && !S.own.includes(d.id)), out = [];
    const take = f => { const c = pool.filter(d => f(d) && !out.includes(d)); if (c.length) out.push(c[Math.floor(Math.random() * c.length)]); };
    for (let i = 0; i < SHOP_N / 2; i++) take(d => d.z === z); while (out.length < SHOP_N && out.length < pool.length) take(() => true);
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    S.shop = out.map(d => ({ id: d.id, sold: false })); S.shopN = SHOP_N;
  }
  function topUp(S) { // 예전 저장(4개 진열)은 산 것·안 산 것 그대로 두고 빈자리만 채운다
    const z = zoneNow(), pool = DEFS.filter(d => !d.b && d.z <= z && unlocked(d) && !S.own.includes(d.id) && !S.shop.some(o => o.id === d.id));
    while (S.shop.length < SHOP_N && pool.length) { const i = Math.floor(Math.random() * pool.length); S.shop.push({ id: pool[i].id, sold: false }); pool.splice(i, 1); }
    S.shopN = SHOP_N;
  }
  function renew(S) { S.np = 0; S.rr = 0; stock(S); S.fresh = true; P.spin = now; }
  function zoneCheck(S) { const z = zoneNow(); if (z > S.zmax) { S.free += z - S.zmax; S.zmax = z; renew(S); addNews('shop', `AI마켓: ${ZN[z]} 장비 입고 · 무료 초기화권 1장`); } } // 해외·외계에 처음 들어가면 무료 초기화권 1장씩
  function consume(id) { const S = st(); S.own = S.own.filter(x => x !== id); S.pack = S.pack.filter(x => x !== id); while (used(S) > cap(S)) S.pack.pop(); }

  // ---- 그림: 단순한 도형 아이콘 (12-06 승민 icons B). 3D 모델이 있는 셋은 모델을 찍은 그림 ----
  const THUMB = {};
  for (const m of ['g_watch', 'g_eraser']) { const im = new Image(); im.onload = () => { THUMB[m] = im; }; im.src = 'assets/gear/t_' + m.slice(2) + '.png?v=g1'; }
  function icon(b, d, x, y, s) {
    if (d.m && THUMB[d.m]) { b.fillStyle = '#e9ecf2'; b.fillRect(x, y, s, s); b.drawImage(THUMB[d.m], x, y, s, s); b.fillStyle = GC[d.z]; b.fillRect(x, y, s, 3 * s / 40); return; }
    const u = s / 40, c = GC[d.z], ink = '#1d2433', lt = '#dfe5ee', bg = '#eef1f6';
    const R = (px, py, w, h, col) => { b.fillStyle = col; b.fillRect(x + px * u, y + py * u, w * u, h * u); };
    const D = (px, py, r, col) => { b.fillStyle = col; b.beginPath(); b.arc(x + px * u, y + py * u, r * u, 0, 7); b.fill(); };
    const O = (px, py, r, col, w = 2.5) => { b.strokeStyle = col; b.lineWidth = w * u; b.beginPath(); b.arc(x + px * u, y + py * u, r * u, 0, 7); b.stroke(); };
    const Pg = (pts, col) => { b.fillStyle = col; b.beginPath(); pts.forEach(([px, py], i) => i ? b.lineTo(x + px * u, y + py * u) : b.moveTo(x + px * u, y + py * u)); b.closePath(); b.fill(); };
    const Ln = (x0, y0, x1, y1, col, w = 2) => { b.strokeStyle = col; b.lineWidth = w * u; b.beginPath(); b.moveTo(x + x0 * u, y + y0 * u); b.lineTo(x + x1 * u, y + y1 * u); b.stroke(); };
    const rot = (cx, cy, a, f) => { b.save(); b.translate(x + cx * u, y + cy * u); b.rotate(a); f(); b.restore(); };
    const r0 = (px, py, w, h, col) => { b.fillStyle = col; b.fillRect(px * u, py * u, w * u, h * u); };
    const tri0 = (pts, col) => { b.fillStyle = col; b.beginPath(); pts.forEach(([px, py], i) => i ? b.lineTo(px * u, py * u) : b.moveTo(px * u, py * u)); b.closePath(); b.fill(); };
    const star = (cx, cy, r, col) => Pg([[cx, cy - r], [cx + r * 0.3, cy - r * 0.3], [cx + r, cy], [cx + r * 0.3, cy + r * 0.3], [cx, cy + r], [cx - r * 0.3, cy + r * 0.3], [cx - r, cy], [cx - r * 0.3, cy - r * 0.3]], col);
    const chip = () => { R(11, 11, 18, 18, ink); R(14, 14, 12, 12, c); for (let i = 0; i < 3; i++) { R(14 + i * 5, 6, 2, 5, ink); R(14 + i * 5, 29, 2, 5, ink); R(6, 14 + i * 5, 5, 2, ink); R(29, 14 + i * 5, 5, 2, ink); } };
    const sheet = () => { R(9, 4, 23, 32, '#b9c0cc'); R(10, 5, 21, 30, '#ffffff'); };
    b.save(); b.beginPath(); b.rect(x, y, s, s); b.clip();
    R(0, 0, 40, 40, bg);
    switch (d.ic) {
      case 'ring': O(20, 25, 10, c, 4); D(20, 13, 5, '#7fd3ff'); R(18, 10, 3, 2, '#ffffff'); R(2, 20, 5, 1.6, ink); R(2, 26, 5, 1.6, ink); R(33, 20, 5, 1.6, ink); R(33, 26, 5, 1.6, ink); break;
      case 'earplug': R(11, 7, 18, 3, ink); R(11, 7, 4, 11, ink); R(25, 7, 4, 11, ink); D(13, 24, 7, c); D(27, 24, 7, c); D(13, 24, 3, lt); D(27, 24, 3, lt); break;
      case 'candy': Pg([[13, 20], [4, 12], [4, 28]], c); Pg([[27, 20], [36, 12], [36, 28]], c); D(20, 20, 9, '#ff8fb1'); D(17, 17, 3, '#ffffff'); break;
      case 'loupe': Ln(25, 25, 36, 36, ink, 6); D(17, 17, 9, '#bfe6ff'); O(17, 17, 10, ink, 3); D(13, 13, 2.5, '#ffffff'); break;
      case 'watch': R(15, 3, 10, 34, ink); D(20, 20, 11, c); D(20, 20, 8, lt); R(19, 14, 2, 7, ink); R(19, 19, 6, 2, ink); break;
      case 'eraser': rot(19, 23, -0.5, () => { r0(-12, -6, 24, 12, '#f4f4f8'); r0(-12, -6, 11, 12, c); }); Ln(30, 9, 36, 4, ink, 1.6); Ln(32, 14, 39, 13, ink, 1.6); Ln(26, 6, 28, 1, ink, 1.6); break;
      case 'bottle': R(15, 13, 12, 25, '#8fcdf5'); R(17, 7, 8, 6, '#cfe9fb'); R(17, 4, 8, 4, '#2b6fd6'); R(15, 21, 12, 7, c); R(17, 15, 2, 20, '#ffffff'); break;
      case 'card': R(5, 10, 30, 20, '#9aa4b4'); R(6, 11, 28, 18, '#ffffff'); R(6, 11, 5, 18, c); R(14, 14, 16, 2.5, ink); R(14, 20, 12, 2, '#8a94a4'); R(14, 24, 9, 2, '#8a94a4'); break;
      case 'lens': D(20, 20, 10, c); O(20, 20, 12, ink, 3); Ln(13, 24, 24, 13, lt, 2.5); break;
      case 'chipx': chip(); Ln(16, 16, 24, 24, '#ffffff', 2); Ln(24, 16, 16, 24, '#ffffff', 2); break;
      case 'chipface': chip(); D(17.5, 18.5, 1.4, '#ffffff'); D(22.5, 18.5, 1.4, '#ffffff'); Ln(16.5, 23, 23.5, 23, '#ffffff', 1.6); break;
      case 'pill': rot(20, 20, -0.6, () => { b.fillStyle = c; b.beginPath(); b.arc(-11 * u, 0, 6 * u, 0, 7); b.fill(); b.fillStyle = '#f4f4f8'; b.beginPath(); b.arc(11 * u, 0, 6 * u, 0, 7); b.fill(); r0(-11, -6, 11, 12, c); r0(0, -6, 11, 12, '#f4f4f8'); }); break;
      case 'can': R(13, 7, 14, 29, c); R(13, 7, 14, 3, '#9aa4b4'); R(13, 33, 14, 3, '#9aa4b4'); Pg([[22, 12], [16, 22], [20, 22], [18, 31], [25, 19], [21, 19]], '#ffe14a'); break;
      case 'stand': Pg([[9, 29], [13, 8], [31, 8], [31, 29]], '#c9a26a'); R(6, 29, 28, 4, ink); R(15, 12, 14, 2, '#8a5a32'); R(15, 17, 14, 2, '#8a5a32'); R(15, 22, 10, 2, '#8a5a32'); R(30, 10, 2, 19, c); break;
      case 'rx': sheet(); R(10, 5, 21, 6, c); O(15.5, 23, 4, ink, 2); O(25.5, 23, 4, ink, 2); R(19.5, 22, 2, 1.5, ink); R(13, 31, 15, 1.5, '#9aa4b4'); break;
      case 'strap': b.setLineDash([2 * u, 2 * u]); b.strokeStyle = c; b.lineWidth = 2 * u; b.beginPath(); b.moveTo(x + 6 * u, y + 15 * u); b.quadraticCurveTo(x + 20 * u, y + 46 * u, x + 34 * u, y + 15 * u); b.stroke(); b.setLineDash([]); O(12, 14, 6, ink, 3); O(28, 14, 6, ink, 3); R(17, 13, 6, 2, ink); break;
      case 'map': R(5, 9, 30, 23, lt); R(15, 9, 1, 23, '#b9c0cc'); R(25, 9, 1, 23, '#b9c0cc'); Pg([[11, 14], [21, 29], [5, 29]], 'rgba(232,69,62,0.4)'); R(8, 11, 7, 4, ink); D(29, 26, 3, '#2a9a5a'); break;
      case 'paper': R(9, 4, 23, 32, '#b9c0cc'); Pg([[10, 5], [25, 5], [31, 11], [31, 35], [10, 35]], '#ffffff'); Pg([[25, 5], [25, 11], [31, 11]], '#c9ced8'); R(13, 14, 14, 1.6, '#9aa4b4'); R(13, 19, 14, 1.6, '#9aa4b4'); R(13, 24, 10, 1.6, '#9aa4b4'); Ln(16, 30, 19, 33, '#e8453e', 2); Ln(19, 33, 26, 25, '#e8453e', 2); break;
      case 'badge': R(13, 22, 5, 14, c); R(22, 22, 5, 14, c); D(20, 16, 10, '#f5cc4a'); D(20, 16, 6.5, '#d9a520'); star(20, 16, 5, '#fff1b8'); break;
      case 'flower': R(10, 33, 20, 5, c); R(19, 15, 2, 19, '#3f7a4a'); R(12, 21, 2, 13, '#3f7a4a'); R(26, 21, 2, 13, '#3f7a4a'); for (const [fx, fy] of [[20, 7], [13, 14], [27, 14]]) { D(fx, fy, 2.8, '#8a6cd6'); D(fx, fy + 3.5, 2.6, '#a78bea'); D(fx, fy + 7, 2.3, '#8a6cd6'); } break;
      case 'bookmark': Pg([[13, 4], [27, 4], [27, 36], [20, 29], [13, 36]], c); R(16, 9, 8, 2, lt); R(16, 13, 8, 2, lt); break;
      case 'pocket': R(8, 10, 24, 24, c); R(8, 10, 24, 6, ink); b.setLineDash([2 * u, 2 * u]); b.strokeStyle = lt; b.lineWidth = 1.2 * u; b.strokeRect(x + 11 * u, y + 19 * u, 18 * u, 12 * u); b.setLineDash([]); break;
      case 'cup': R(13, 4, 2, 7, '#9aa4b4'); R(19, 2, 2, 8, '#9aa4b4'); O(29, 24, 4.5, ink, 2.5); R(10, 14, 17, 20, '#ffffff'); R(10, 14, 17, 1.5, '#9aa4b4'); R(10, 21, 17, 7, c); R(8, 34, 21, 2, ink); break;
      case 'safe': R(6, 6, 28, 28, ink); R(9, 9, 22, 22, c); O(20, 20, 6, lt, 2.5); R(19, 14, 2, 6, lt); R(31, 12, 2, 5, lt); R(31, 23, 2, 5, lt); break;
      case 'ear': O(20, 15, 9, ink, 3.5); R(0, 15, 40, 12, bg); R(8, 14, 6, 14, c); R(26, 14, 6, 14, c); R(9, 26, 4, 5, ink); R(27, 26, 4, 5, ink); break;
      case 'battery': R(4, 12, 29, 16, ink); R(33, 16, 4, 8, ink); R(7, 15, 23, 10, c); Pg([[20, 16], [14, 21], [18, 21], [16, 25], [24, 19], [20, 19]], '#ffe14a'); break;
      case 'stopwatch': R(17, 4, 6, 4, ink); R(29, 8, 4, 3, ink); D(20, 22, 12, ink); D(20, 22, 9.5, lt); Ln(20, 22, 20, 14.5, '#e8453e', 2); Ln(20, 22, 25, 25, ink, 1.6); D(20, 22, 1.6, ink); break;
      case 'lowbat': R(6, 13, 25, 14, ink); R(31, 17, 4, 6, ink); R(8, 15, 21, 10, bg); R(9, 16, 5, 8, '#e8453e'); R(17, 30, 6, 2, c); R(15, 33, 10, 2, c); break;
      case 'gum': R(10, 7, 5, 8, '#f4f4f8'); R(16, 6, 5, 9, '#f4f4f8'); R(22, 7, 5, 8, '#f4f4f8'); R(7, 13, 26, 16, c); R(7, 13, 26, 4, ink); R(11, 22, 18, 2, '#ffffff'); break;
      case 'env': R(5, 11, 30, 20, '#f4efe0'); Pg([[5, 11], [35, 11], [20, 23]], '#e0d6bf'); Ln(5, 11, 20, 23, '#9a8a6a', 1.2); Ln(35, 11, 20, 23, '#9a8a6a', 1.2); R(26, 24, 6, 5, '#e8453e'); break;
      case 'fatenv': R(7, 32, 26, 2, 'rgba(0,0,0,0.25)'); R(4, 9, 32, 24, '#c9a26a'); Pg([[4, 9], [36, 9], [20, 21]], '#b8905a'); R(4, 19, 32, 4, '#e8453e'); D(20, 21, 3, '#f5cc4a'); break;
      case 'hat': D(20, 16, 9, c); R(11, 16, 18, 12, c); R(11, 23, 18, 3, ink); Pg([[3, 27], [37, 27], [33, 32], [7, 32]], ink); break;
      case 'eye': b.fillStyle = lt; b.strokeStyle = ink; b.lineWidth = 2.5 * u; b.beginPath(); b.ellipse(x + 20 * u, y + 20 * u, 15 * u, 9 * u, 0, 0, 7); b.fill(); b.stroke(); D(20, 20, 6, c); D(20, 20, 2.5, ink); break;
      case 'beads': for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; D(20 + 11 * Math.cos(a), 17 + 11 * Math.sin(a), 3, i % 2 ? c : '#8a5a32'); } R(19, 28, 2, 8, ink); D(20, 37, 2.5, c); break;
      case 'ghost': rot(20, 20, -0.5, () => { r0(-13, -7, 16, 14, c); r0(3, -7, 10, 14, lt); }); b.setLineDash([2 * u, 3 * u]); O(27, 28, 6, ink, 1.5); b.setLineDash([]); break;
      case 'tooth': b.fillStyle = lt; b.strokeStyle = ink; b.lineWidth = 2 * u; b.beginPath(); b.moveTo(x + 9 * u, y + 9 * u); b.quadraticCurveTo(x + 20 * u, y + 3 * u, x + 31 * u, y + 9 * u); b.lineTo(x + 28 * u, y + 34 * u); b.lineTo(x + 22 * u, y + 24 * u); b.lineTo(x + 18 * u, y + 24 * u); b.lineTo(x + 12 * u, y + 34 * u); b.closePath(); b.fill(); b.stroke(); D(20, 14, 3.5, c); break;
      case 'switch': R(5, 13, 30, 14, ink); R(7, 15, 13, 10, '#2a8f9a'); R(20, 15, 13, 10, '#e8453e'); D(13.5, 20, 6, '#ffffff'); break;
      case 'thought': D(23, 15, 11, '#ffffff'); O(23, 15, 11, ink, 1.5); D(11, 29, 3.5, '#ffffff'); O(11, 29, 3.5, ink, 1.2); D(6, 35, 2, '#ffffff'); D(18, 15, 1.9, c); D(23, 15, 1.9, c); D(28, 15, 1.9, c); break;
      case 'cliff': R(0, 0, 40, 40, '#cfe3f5'); Pg([[0, 40], [0, 21], [23, 21], [27, 40]], c); R(0, 21, 23, 2, ink); D(20, 13, 3, ink); R(19, 15, 2, 6, ink); Pg([[29, 9], [36, 14], [29, 19]], '#e8453e'); break;
      case 'pensparkle': rot(16, 24, -0.7, () => { r0(-2.5, -13, 5, 20, ink); r0(-2.5, -13, 5, 4, c); tri0([[-2.5, 7], [2.5, 7], [0, 12]], '#9aa4b4'); }); star(29, 10, 6, '#f5cc4a'); star(34, 21, 3.5, c); break;
      case 'freeze': R(15, 3, 10, 34, ink); D(20, 20, 11, '#7fc3ff'); D(20, 20, 8, lt); R(16, 15, 3, 10, ink); R(21, 15, 3, 10, ink); break;
      case 'camera': R(6, 14, 28, 16, ink); R(8, 16, 24, 12, '#3a4458'); D(20, 22, 6, ink); D(20, 22, 4, '#2a6fd6'); D(18.5, 20.5, 1.4, '#cfe4ff'); D(29, 17.5, 1.2, '#e8453e'); R(12, 11, 6, 3, ink); break;
      case 'eraserx': rot(18, 24, -0.35, () => { r0(-13, -7, 26, 14, '#f4f4f8'); r0(-13, -7, 12, 14, c); }); R(26, 5, 11, 2, ink); R(26, 9, 9, 2, ink); Ln(27, 3, 37, 13, '#e8453e', 2); D(9, 35, 1.6, '#b8b2a0'); D(14, 37, 1.3, '#b8b2a0'); break; // [t108] 오답 지우개: 보기 줄에 빨간 빗금
      case 'chipcache': chip(); R(16, 15.5, 8, 2.2, '#ffffff'); R(16, 19, 8, 2.2, '#ffffff'); R(16, 22.5, 4, 2.2, 'rgba(255,255,255,0.4)'); break; // [t110] 캐시 메모리 칩: 칩 안의 저장 줄 (마지막 줄은 사라지는 중)
      case 'chiproute': chip(); D(15.5, 24.5, 1.6, '#ffffff'); D(19, 21, 1.4, '#ffffff'); D(22.5, 17.5, 1.4, '#ffffff'); Pg([[22, 14], [27, 14], [27, 19]], '#ffffff'); break; // [t108] 동선 예측 칩: 칩 위에 점선 화살표
      case 'perfume': R(14, 15, 14, 19, '#cdb8f2'); R(14, 15, 14, 19, 'rgba(138,108,214,0.35)'); R(16, 25, 10, 7, c); R(17, 10, 8, 5, ink); R(19, 6, 4, 4, '#d9a520'); D(32, 8, 1.6, '#a78bea'); D(35, 13, 1.3, '#a78bea'); D(31, 15, 1.1, '#a78bea'); break; // [t108] 라벤더 향수병
      case 'button': R(7, 24, 26, 9, ink); D(20, 21, 9, '#e8453e'); D(20, 19, 9, '#ff6a62'); R(18.5, 13, 3, 8, lt); break;
      default: D(20, 20, 10, c);
    }
    b.restore();
    b.fillStyle = c; b.fillRect(x, y, s, 3 * u);
  }

  // ---- AI마켓: '상품' · '내 장비' 탭 (노트북 화면 400x240, 한 화면에 두 개) ----
  function wrap(k, str, maxW, size) { const out = []; let cur = ''; for (const w of String(str).split(' ')) { const t = cur ? cur + ' ' + w : w; if (k.TW(t, size, 700) <= maxW || !cur) cur = t; else { out.push(cur); cur = w; } } if (cur) out.push(cur); return out; }
  function costLabel(k, cx, cy, word, sign, n, col, bad) { // "구매 ●×3": 낱말 + 크레딧 동전 + 숫자
    const num = sign + n, w1 = word ? k.TW(word, 13, 800) + 8 : 0, w = w1 + 16 + k.TW(num, 14, 800); let x = cx - w / 2;
    if (word) { k.T(word, x, cy, 13, col, 'left', 800); x += w1; } drawCoin(k.b, x + 6, cy, 6, bad); k.T(num, x + 16, cy, 14, col, 'left', 800);
  }
  function shake(t) { const e = t - P.shake; return { x: e < 0.35 ? Math.sin(e * 60) * 3 * (1 - e / 0.35) : 0, bad: e < 0.5 && Math.floor(e * 10) % 2 === 0 }; }
  function drawCards(k, hv, t, btns, hover, LW, LH) { // 돌려주는 값: 장 수
    const S = st(), { R, T } = k, b = k.b, shop = hv.tab === 'items', sk = shake(t);
    if (shop && S.fresh) S.fresh = false; // 새 진열을 봤다
    const reg = (x, y, w, h, kk) => { if (!P.pop) btns.push({ x, y, w, h, key: kk }); }, hot = (x, y, w, h) => !P.pop && inR(hover, x, y, w, h);
    const list = shop ? S.shop.map((o, i) => [DEF[o.id], i, o]) : S.own.map((id, i) => [DEF[id], i, null]).concat(typeof BOON !== 'undefined' ? BOON.list().map(d => [d, -1, null, true]) : []); // [5단계 ②] 보스 선물(양날 아이템)도 뒤에
    const per = 2, pages = Math.max(1, Math.ceil(list.length / per)); hv.page = Math.max(0, Math.min(pages - 1, hv.page));
    const top = 58, cw = 190, ch = 150;
    if (!list.length) { T(shop ? '진열된 상품이 없어요' : '가진 장비가 없어요', LW / 2, 118, 15, '#5a6474', 'center', 800); T(shop ? '열린 장비를 다 샀어요' : '상품 탭에서 산 장비가 여기 쌓여요', LW / 2, 142, 11, '#8a94a4', 'center', 700); }
    list.slice(hv.page * per, hv.page * per + per).forEach(([d, idx, o, bn], i) => {
      if (bn) { BOON.card(k, d, 6 + i * (cw + 8), top, cw, ch); return; }
      const cx = 6 + i * (cw + 8), cy = top, sold = shop && o.sold, poor = shop && !sold && G.cr < d.c, bx = cx + 6, by = cy + ch - 30, bw = cw - 12, h1 = hot(bx, by, bw, 24);
      R(cx, cy, cw, ch, '#ffffff'); k.frame(cx, cy, cw, ch, sold ? '#d0d5de' : GC[d.z], 2);
      icon(b, d, cx + 8, cy + 8, 46);
      const nl = wrap(k, d.n, cw - 70, 15).slice(0, 2); nl.forEach((ln, j) => T(ln, cx + 62, cy + (nl.length > 1 ? 20 : 26) + j * 17, 15, '#12161f', 'left', 800));
      const tag = `${ZN[d.z]} · ${USE_NAME[d.k]}${d.s === 2 ? ' · 두 칸' : d.s === 0 ? ' · 칸 안 차지' : ''}`; T(tag, cx + 62, cy + 50, 9, '#7a8494', 'left', 700); // [5단계 ③] 전자 = 캘리포니아 탐지견이 맡는 장비
      if (!shop && S.pack.includes(d.id)) { const w = k.TW('가방에 넣음', 9, 800) + 8; R(cx + cw - w - 4, cy + 4, w, 13, '#2a6ad9'); T('가방에 넣음', cx + cw - w / 2 - 4, cy + 10.5, 9, '#ffffff', 'center', 800); }
      R(cx + 8, cy + 60, cw - 16, 1, '#dfe3ea');
      const dl = wrap(k, d.d, cw - 16, 12).slice(0, 2); dl.forEach((ln, j) => T(ln, cx + 8, cy + 72 + j * 14, 12, '#12161f', 'left', 800));
      if (d.x) { let fs = 10, xl = wrap(k, d.x, cw - 16, fs); if (xl.length > 2 || (xl.length === 2 && xl[1].length <= 2)) { fs = 9; xl = wrap(k, d.x, cw - 16, fs); } xl.slice(0, 2).forEach((ln, j) => T(ln, cx + 8, cy + 72 + dl.length * 14 + j * 12, fs, '#5a6474', 'left', 700)); }
      if (sold) { R(bx, by, bw, 24, '#e3e6ec'); T('구매 완료', bx + bw / 2, by + 12, 13, '#8a94a4', 'center', 800); }
      else if (shop) { const ox = poor ? sk.x : 0; R(bx + ox, by, bw, 24, poor ? '#b9bfca' : h1 ? '#ff6a62' : '#e8453e'); costLabel(k, bx + bw / 2 + ox, by + 12, '구매', '×', d.c, '#ffffff', poor && sk.bad); reg(bx, by, bw, 24, 'ibuy:' + idx); }
      else { R(bx, by, bw, 24, h1 ? '#3a4660' : '#1d2433'); costLabel(k, bx + bw / 2, by + 12, '팔기', '+', sellV(d), '#ffffff'); reg(bx, by, bw, 24, 'isell:' + idx); }
    });
    return pages;
  }
  function drawShopOver(k, hv, t, btns, hover, LW, LH) { // 새로고침 버튼(상품 탭) · 사고팔기 확인 창
    const S = st(), { R, T } = k, b = k.b, sk = shake(t), hot = (x, y, w, h) => !P.pop && inR(hover, x, y, w, h);
    if (hv.tab === 'items') {
      const rc = 1 + S.rr, poor = G.cr < rc && !S.free, x = LW - 86, y = LH - 24, w = 80, ox = poor ? sk.x : 0;
      R(x + ox, y, w, 20, poor ? '#b9bfca' : hot(x, y, w, 20) ? '#35a9b5' : '#2a8f9a');
      const ang = t - P.spin < 0.5 ? (t - P.spin) / 0.5 * 6.283 : 0, ax = x + 16 + ox, ay = y + 10; b.save(); b.translate(ax, ay); b.rotate(ang); b.strokeStyle = '#ffffff'; b.lineWidth = 2; b.beginPath(); b.arc(0, 0, 5.5, 0.6, 5.6); b.stroke(); b.fillStyle = '#ffffff'; b.beginPath(); b.moveTo(2.2, -7.6); b.lineTo(8.4, -4.4); b.lineTo(3, -0.6); b.fill(); b.restore();
      if (S.free > 0) { const tx = x + 30, ty = y + 5; b.fillStyle = '#f5cc4a'; b.fillRect(tx, ty, 18, 10); b.fillStyle = '#2a8f9a'; b.beginPath(); b.arc(tx, ty + 5, 2.2, 0, 7); b.arc(tx + 18, ty + 5, 2.2, 0, 7); b.fill(); b.fillStyle = '#b8860b'; b.fillRect(tx + 6, ty + 2, 1, 6); T('×' + S.free, x + 64, y + 10, 12, '#ffffff', 'center', 800); } // 무료 초기화권
      else costLabel(k, x + 50 + ox, y + 10, '', '×', rc, '#ffffff', poor && sk.bad);
      if (!P.pop) btns.push({ x, y, w, h: 20, key: 'ireroll' });
      for (let i = 0; i < 3; i++) { b.fillStyle = i < S.np ? '#2a8f9a' : '#c2c8d2'; b.beginPath(); b.arc(x - 34 + i * 11, y + 10, 3.6, 0, 7); b.fill(); } // 새 진열까지: 시험 3판
    }
    if (hv.target === 'room') P.pop = null; // 노트북에서 물러나면 창도 닫는다
    if (!P.pop) return;
    const p = P.pop, d = p.kind === 'sell' ? DEF[S.own[p.idx]] : DEF[(S.shop[p.idx] || {}).id]; btns.length = 0; // 창이 떠 있으면 창의 버튼만 눌린다
    if (!d) { P.pop = null; return; }
    if (p.kind === 'full') { const w = 236, h = 104, x = (LW - w) / 2, y = (LH - h) / 2 - 6; b.globalAlpha = 0.5; R(0, 0, LW, LH, '#000000'); b.globalAlpha = 1; R(x, y, w, h, '#ffffff'); k.frame(x, y, w, h, '#8a93a3', 1); R(x, y, w, 24, '#0f1722'); T('AI마켓 안내', x + 10, y + 12, 12, '#ffffff', 'left', 800);
      T('보관 공간이 가득 찼습니다', LW / 2, y + 44, 14, '#1d2433', 'center', 800); T(`칸 장비는 ${capB(S) + lin(S) + 2}개까지 · 내 장비에서 판매 후 구매`, LW / 2, y + 61, 10, '#5a6474', 'center', 700);
      const bx2 = LW / 2 - 40, by2 = y + h - 32; R(bx2, by2, 80, 24, inR(hover, bx2, by2, 80, 24) ? '#3a4660' : '#1d2433'); T('확인', LW / 2, by2 + 12, 13, '#ffffff', 'center', 800); btns.push({ x: bx2, y: by2, w: 80, h: 24, key: 'ipno' }); return; }
    const a = Math.min(1, (t - p.t) / 0.12), w = 254, h = 150, x = (LW - w) / 2, y = (LH - h) / 2 + (1 - a) * 8, dc = p.kind === 'buy' ? -d.c : sellV(d);
    b.globalAlpha = 0.5 * a; R(0, 0, LW, LH, '#000000'); b.globalAlpha = a; R(x + 3, y + 4, w, h, 'rgba(0,0,0,0.35)'); R(x, y, w, h, '#ffffff'); k.frame(x, y, w, h, GC[d.z], 2); R(x, y, w, 24, '#0f1722'); T(p.kind === 'buy' ? '주문 확인' : '중고로 내놓기', x + 10, y + 12, 12, '#ffffff', 'left', 800);
    icon(b, d, x + 12, y + 34, 52); wrap(k, d.n, w - 86, 15).slice(0, 2).forEach((ln, j) => T(ln, x + 74, y + 44 + j * 17, 15, '#12161f', 'left', 800)); wrap(k, d.d, w - 86, 10).slice(0, 2).forEach((ln, j) => T(ln, x + 74, y + 76 + j * 12, 10, '#5a6474', 'left', 700));
    R(x + 12, y + 96, w - 24, 1, '#dfe3ea'); { const s1 = String(G.cr), s2 = String(G.cr + dc), cy2 = y + 108, tx = x + w / 2; drawCoin(b, tx - 44, cy2, 6); T(s1, tx - 34, cy2, 13, '#5a6474', 'left', 800); T('>', tx, cy2, 12, '#8a94a4', 'center', 800); drawCoin(b, tx + 18, cy2, 6); T(s2, tx + 28, cy2, 14, dc < 0 ? '#c0392b' : '#1e8a4c', 'left', 800); }
    const bb = (bx, label, kk, col, hc, cost) => { const by = y + h - 30, bw = 110, ht = inR(hover, bx, by, bw, 24); R(bx, by, bw, 24, ht ? hc : col); if (cost) costLabel(k, bx + bw / 2, by + 12, label, dc < 0 ? '×' : '+', Math.abs(dc), '#ffffff'); else T(label, bx + bw / 2, by + 12, 13, '#ffffff', 'center', 800); btns.push({ x: bx, y: by, w: bw, h: 24, key: kk }); };
    bb(x + 12, '취소', 'ipno', '#8a94a4', '#9aa4b4'); bb(x + w - 122, p.kind === 'buy' ? '구매' : '팔기', 'ipok', p.kind === 'buy' ? '#e8453e' : '#1d2433', p.kind === 'buy' ? '#ff6a62' : '#3a4660', true); b.globalAlpha = 1;
  }
  function key(a, b) { // 고시원 화면에서 누른 칸 (다룬 것이면 true)
    const hv = STATE.hv; if (P.pop && hv.view !== 'laptop') P.pop = null;
    if (P.pop) { // 확인 창: 창의 버튼 · 뒤로 · Enter 만
      if (a === 'back' || a === 'ipno') { P.pop = null; sfx.flip(); return true; }
      if (a !== 'ipok') return true;
      const S = st(), p = P.pop; P.pop = null;
      if (p.kind === 'buy') { const o = S.shop[p.idx], d = o && DEF[o.id];
        if (d && !o.sold && G.cr >= d.c) { G.cr -= d.c; o.sold = true; S.own.push(d.id); if (d.s > 0 && used(S) + d.s <= cap(S, d) && canAct(S, d)) S.pack.push(d.id); // 빈칸이 있으면 가방에 바로 넣는다 (액티브는 3개까지)
          hv.order.push({ id: d.id, name: d.n, item: true }); sfx.buy(); events.push({ type: 'item', act: 'buy', id: d.id }); save(); } }
      else if (p.kind === 'sell') { const id = S.own[p.idx], d = DEF[id];
        if (d) { S.own.splice(p.idx, 1); S.pack = S.pack.filter(x => x !== id); while (used(S) > cap(S)) S.pack.pop(); G.cr += sellV(d); sfx.buy(); events.push({ type: 'item', act: 'sell', id }); save(); } }
      return true;
    }
    if (a === 'ibuy') { const S = st(), o = S.shop[+b], d = o && DEF[o.id]; if (!d || o.sold) return true;
      if (G.cr < d.c) { sfx.no(); P.shake = now; } else if (d.s > 0 && slotOwned(S) >= capB(S) + lin(S) + 2) { sfx.no(); P.pop = { kind: 'full', idx: +b, t: now }; } else { P.pop = { kind: 'buy', idx: +b, t: now }; sfx.flip(); } return true; }
    if (a === 'isell') { const S = st(); if (S.own[+b]) { P.pop = { kind: 'sell', idx: +b, t: now }; sfx.flip(); } return true; }
    if (a === 'ireroll') { const S = st(), c = 1 + S.rr; hv.page = 0;
      if (S.free > 0) { S.free--; stock(S); P.spin = now; sfx.flip(); save(); } // 무료 초기화권: 값도 안 오른다
      else if (G.cr < c) { sfx.no(); P.shake = now; } else { G.cr -= c; S.rr++; stock(S); P.spin = now; sfx.flip(); save(); } return true; }
    if (a === 'pkin') { const S = st(), d = DEF[b]; if (!d || !S.own.includes(b) || S.pack.includes(b)) return true; if (!canAct(S, d)) { sfx.no(); P.shake = now; P.why = 'act'; } else if (used(S) + d.s > cap(S, d)) { sfx.no(); P.shake = now; P.why = ''; } else { S.pack.push(b); sfx.flip(); save(); } return true; }
    if (a === 'pkout') { const S = st(); S.pack = S.pack.filter(x => x !== b); sfx.flip(); save(); return true; }
    if (a === 'pkpage' || (hv.view === 'bag' && (a === 'npage' || a === 'lpage'))) { P.ppage += Number(b) || 0; return true; }
    return false;
  }
  function popOpen() { return !!P.pop; }

  // ---- 가방 싸기: 문고리에 건 가방으로 다가가 열린 가방 안에 담는다 (화면 640x360, 2D 는 이름표뿐) ----
  function openBag() { const S = st(); S.pack = S.pack.filter(id => S.own.includes(id)); while (used(S) > cap(S)) S.pack.pop(); P.ppage = 0; enterView('bag'); }
  function bagLabel() { const S = st(), n = S.pack.length; return { text: n ? `가방 · ${used(S)} / ${capB(S) + lin(S)}칸` : '가방 싸기', hot: slotOwned(S) > 0 && !n }; }
  function fresh() { return !!(G && st().fresh); }
  function packDraw(k, L, hv) {
    const S = st(), b = k.b, hover = STATE.hover, btns = [], full = now - P.shake < 0.4;
    const packed = S.pack.map(id => DEF[id]).filter(Boolean);
    const li = linId(S), rects = WORLD.bagSync ? WORLD.bagSync({ items: packed.map(d => ({ n: d.id, s: d.s, m: d.m, lin: d.id === li, draw: g => icon(g, d, 0, 0, 96) })), cap: capB(S), lining: lin(S), z: hv.zoom, full }) : []; // [t108] 안감 주머니 장비는 가방 안쪽 그물 주머니에
    const a = Math.max(0, Math.min(1, (hv.zoom - 0.8) / 0.2)); if (a <= 0 || hv.target === 'room') return { btns, rect: null };
    const tag = (text, x, y, hot, col) => { const w = k.TW(text, 10, 800) + 14; x = Math.max(w / 2 + 4, Math.min(L.W - w / 2 - 4, x)); b.globalAlpha = (hot ? 0.85 : 0.6) * a; k.R(x - w / 2, y - 9, w, 18, col || '#0a0a0e'); b.globalAlpha = a; k.T(text, x, y, 10, '#ffffff', 'center', 700); return { x: x - w / 2, y: y - 9, w, h: 18 }; };
    b.globalAlpha = a;
    for (const r of rects) { const d = DEF[r.n]; if (!d) continue; const hot = inR(hover, r.x, r.y, r.w, r.h); if (hot) { b.strokeStyle = '#ffffff'; b.lineWidth = 1.5; b.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); tag(`${d.n} · 빼기`, r.x + r.w / 2, r.y - 12, true); } btns.push({ x: r.x - 3, y: r.y - 3, w: r.w + 6, h: r.h + 6, key: 'pkout:' + r.n }); }
    // 화면 아래: 아직 안 넣은 내 장비
    const rest = S.own.map(id => DEF[id]).filter(d => d && d.s > 0 && !S.pack.includes(d.id)), per = 7, pages = Math.max(1, Math.ceil(rest.length / per)); P.ppage = Math.max(0, Math.min(pages - 1, P.ppage));
    const show = rest.slice(P.ppage * per, P.ppage * per + per), iw = 50, step = 66, x0 = L.W / 2 - (show.length * step - (step - iw)) / 2, y0 = L.H - 108;
    show.forEach((d, i) => { const x = x0 + i * step, hot = inR(hover, x - 4, y0 - 4, iw + 8, iw + 26), y = y0 - (hot ? 4 : 0), ac = isBtn(d); b.globalAlpha = 0.45 * a; k.R(x + 3, y + iw - 2, iw - 6, 5, '#000000'); b.globalAlpha = a * (ac && actN(S) >= ACT_MAX ? 0.45 : 1); icon(b, d, x, y, iw); b.globalAlpha = a;
      if (ac) { k.R(x - 4, y - 5, 32, 13, '#2a6ad9'); k.T('액티브', x + 12, y + 2, 8, '#ffffff', 'center', 800); } // [t110] 액티브 장비 표시 (가방에 3개까지)
      if (hot) { b.strokeStyle = '#ffffff'; b.lineWidth = 1.5; b.strokeRect(x - 1, y - 1, iw + 2, iw + 2); tag(d.d, x + iw / 2, y - 14, true); }
      if (d.s === 2) { k.R(x + iw - 22, y - 5, 26, 13, '#1d2433'); k.T('2칸', x + iw - 9, y + 2, 9, '#ffffff', 'center', 800); }
      let fs = 9; while (k.TW(d.n, fs, 700) > step - 4 && fs > 7) fs--; k.TO(d.n, x + iw / 2, y0 + iw + 10, fs, '#ffffff'); btns.push({ x: x - 4, y: y0 - 4, w: iw + 8, h: iw + 22, key: 'pkin:' + d.id }); });
    if (pages > 1) { if (P.ppage > 0) btns.push({ ...tag('<', x0 - 20, y0 + 25, false), key: 'pkpage:-1' }); if (P.ppage < pages - 1) btns.push({ ...tag('>', x0 + show.length * step + 6, y0 + 25, false), key: 'pkpage:1' }); }
    tag(`가방 ${used(S) - (li ? 1 : 0)} / ${capB(S)}칸${lin(S) ? ` · 그물 주머니 ${li ? 1 : 0} / 1` : ''} · 액티브 ${actN(S)} / ${ACT_MAX}${full ? (P.why === 'act' ? ' · 액티브는 3개까지' : ' · 칸이 모자라요') : ''}`, L.W / 2, 16, full, full ? '#8a1f1f' : null);
    if (!S.own.some(id => DEF[id].s > 0)) tag('가진 장비가 없어요 · 노트북 AI마켓에서 사요', L.W / 2, L.H - 70, false);
    else if (!rest.length && packed.length) tag('가진 장비를 다 넣었어요', L.W / 2, L.H - 70, false);
    if (S.pack.includes('bribe')) tag('두툼한 봉투: 시험마다 크레딧 1 · 못 내면 빨간 등 +2', L.W / 2, 38, false, '#5a1a1a');
    { const r1 = tag('< 방으로', 60, L.H - 23, inR(hover, 20, L.H - 32, 80, 18)); btns.push({ ...r1, key: 'back' }); }
    b.globalAlpha = 1; return { btns, rect: { x: 0, y: 0, w: L.W, h: L.H } };
  }

  // ---- 시험: 담아 간 장비 (E.it) ----------------------------------------------------------
  function run() { const R = E && E.it; return R && R.on ? R : null; }
  function has(id) { const R = run(); return !!(R && R.has[id]); }
  function myU() { return typeof WORLD !== 'undefined' && WORLD.uwMyU ? WORLD.uwMyU() : 0.45; }
  function cur() { return E && E.qs ? E.qs[E.qi] : null; }
  function scanQ(q, listenOk) { return !!q && Array.isArray(q.choices) && q.choices.length === 4 && !q.final && q.kind !== 'essay' && q.kind !== 'speak' && (listenOk || q.kind !== 'listen'); }
  function watcher() { return E.staff.find(s => s.phase === 'watch' && !s.out && !(s.blink > 0) && !s.bribed); }
  function think(R, s, text) { if (R.has.thought) R.th = { text: `${s.name}: ${text}`, t: 0 }; }
  function examStart(ti, T, title) {
    const R = { on: false, timeAdd: 0, list: [], has: {}, key: {}, uses: {}, pu: {}, part: 0, cd: {}, act: {}, aft: {}, tog: {}, togT: {}, rects: [], fs: [], q: [], fl: {}, tq: [], dn: {}, pp: {}, ppS: {} };
    if (title) return R; // 타이틀 뒤에 깔리는 시험장
    const S = st(), packed = S.pack.filter(id => S.own.includes(id));
    if (T.mech.includes('human')) { R.lock = packed.filter(id => DEF[id] && DEF[id].s > 0); return R; } // 12-06 승민: 인간 인증 시험엔 장치·장비 없음 · [t110] 글씨 대신 왼쪽 장비 칸이 잠긴 채 잠깐 보인다 (drawLock)
    if (window.BOSS && BOSS[T.id] && params.get('boss') !== 'old') { if (packed.length && !(typeof BOON !== 'undefined' && BOON.bagScene(T))) R.q.push(['입구에서 가방을 걷어 갔다 · 안경만 쓰고 들어간다', PAL.warn]); return R; } // [5단계 ②] 새 틀은 가방 걷는 장면으로 (boss-boon.js) // 월가·인류의 마지막 시험: 안경만 (가방 걷는 장면은 5단계)
    R.on = true; R.list = packed; packed.forEach(id => { R.has[id] = true; });
    let n = 0; for (const id of packed) if (isBtn(DEF[id]) && n < KEYS.length) R.key[id] = KEYS[n++];
    R.tog = { lowpow: !!(R.has.lowpow && S.tog.lowpow), persona: R.has.persona ? (S.tog.persona === 'b' ? 'b' : 'c') : null };
    if (R.has.timer) R.timeAdd = 5;
    const g = G.gear; // 시험 동안만 바꾼다 (고시원에 돌아가면 syncGear 가 되돌린다)
    if (R.has.molar) g.earbud = Math.max(g.earbud || 0, 4);
    if (R.has.hat && ['metal', 'glasscheck', 'sticker'].some(m => T.mech.includes(m))) R.hatOff = true; // [t110] 글씨 대신 왼쪽 모자 그림에 빨간 줄
    R.needFk = !!(R.has.parry || R.has.thought || R.has.eyelock); // 낌새가 진짜인지 속임수인지 낌새가 뜰 때 미리 정해 둔다
    if (R.timeAdd) R.tfx = { part: -1 }; // [t108] 타이머 손목시계: 교시 시작 직전 오른쪽 위 시계가 +5초 올라가는 연출 (12-07 승민)
    return R;
  }
  function afterStart(E) { // 시험장이 다 만들어진 뒤: 감독관이 정해진 다음에 하는 것
    const R = E && E.it; if (!R || !R.on) return;
    if (R.has.gum) E.sus = Math.min(0.9, E.sus + 0.05);
    if (R.has.bribe) { const el = E.staff.filter(s => !AI_TYPES[s.type] && !s.bossCtl && !s.bribed); // [5단계 ③] SAT 한패 관리관은 이미 내 편
      if (el.length) { if (G.cr >= 1) { G.cr -= 1; const s = el[Math.floor(rng() * el.length)]; s.bribed = true; } // [t110] 글씨 대신 매수한 감독관 머리 위 '매수' 표시만
        else { addLamp('tip'); addLamp('tip'); addNews('reg', '두툼한 봉투: 봉투 값을 못 받은 감독관이 제보했다'); R.bribeFail = true; } } } // [t110] 글씨 대신 왼쪽 봉투 그림에 빨간 줄 (폰 뉴스에 한 줄)
  }
  function deny(d, why) { sfx.no(); const R = run(); if (R) R.dn[d.id] = now; return false; } // [t110] 12-08 승민 '글씨 대신 안경 화면·연출': 못 쓰면 그 장비 버튼이 흔들린다 (why 는 읽는 사람용)
  const EFFECT = {
    cam(R, d) { if (typeof gmkCamBlocked === 'function' && gmkCamBlocked()) return false; /* [5단계 ①] 감정평가사 스티커: 꾹 눌러 들춰야 찍힌다 (exam-gimmick.js) */ const q = cur(); if (!scanQ(q) || E.ai || E.fb || R.camQ) return deny(d, '지금은 찍을 문제가 없다'); R.camQ = { qi: E.qi, t: 8 }; R.shot = 0.3; sfx.flip(); return true; }, // [t110] 찰칵: 렌즈 둘레가 하얗게 번쩍 · 기다리는 8초는 버튼에 차오름 // [새 틀 4단계] 초소형 단추 카메라: 기다리는 동안 고개를 들어도 된다
    flick(R, d) { if (typeof FLK !== 'undefined' && FLK.on()) { if (FLK.wait()) return FLK.fire(); if (!FLK.busy()) FLK.start(); return false; } // [t111 시안 → t116 기본, ?flick=old 면 아래 예전 바로 유인] 첫 누름은 조준(flick-aim.js), 두 번째 누름에 튕긴다 — 그때 한 번 쓴 것으로 센다
      const w = watcher(); if (w) { E.sus = 1; E.source = { how: 'watch', by: w }; getCaught(); return true; } // 12-05 승민: 나를 볼 때 튕기면 적발
      const my = myU(), c = E.staff.filter(s => !s.fixed && !s.out && !s.bossCtl && !(s.blink > 0) && s.type !== 'webcam' && (s.phase === 'stand' || s.phase === 'walk' || s.phase === 'tell'));
      if (!c.length) return deny(d, '지우개를 맞힐 데가 없다');
      const s = c.sort((a, b) => Math.abs(a.u - my) - Math.abs(b.u - my))[0]; setPhase(s, 'stand', 3); s.away = true; sfx.pencil(); return true; }, // [t110] 글씨 없이: 톡 소리 + 감독관이 그쪽으로 고개를 돌린다
    elim(R, d) { const q = cur(); if (!scanQ(q) || E.ai || E.fb || E.scan >= 2 / 3 - 1e-6 || q.erased) return deny(d, '지금은 지울 오답이 없다'); // [t108] 지우개가 시험지의 오답 둘을 문질러 지운다 → 스캔은 그만큼(2/3) 찬 데서
      q.erased = q.elim.slice(0, 2); R.er = { q, t: 0 }; E.scan = 2 / 3 + 1e-6; q.itFloor = 2 / 3 + 1e-6; sfx.pencil(); return true; },
    energy(R, d) { if (R.aft.energy > 0) return deny(d, '아직 손이 떨린다'); R.act.energy = 4; sfx.ai(); return true; }, // [t110] 글씨 없이: 버튼에 번개 · 남은 4초가 버튼에서 줄어든다
    freeze(R) { R.act.freeze = 3; sfx.warp(); return true; }, // [t110] 글씨 없이: 화면이 푸르게 · 시계 옆에 멈춤 표시
    teleport(R) { E.sus = 0.3; E.scare = null; if (E.mole) E.mole = { phase: 'idle', t: between(7, 12), k: 0 };
      for (const s of E.staff) { if (s.fixed || s.bossCtl || s.out) continue; s.help = s.check = s.peek = null; s.blink = 0.5; s.side = rng() < 0.5 ? 'L' : 'R'; s.u = 0.1 + rng() * 0.8; setPhase(s, 'stand', procDur(E.T.stand) * 0.7); s.away = rng() < 0.5; }
      sfx.warp(); R.warpT = 0.8; return true; }, // [t110] 글씨 없이: 하얗게 번쩍했다가 걷힌다
    parry(R) { R.cd.parry = 15; const s = E.staff.find(o => o.phase === 'tell' && o.t <= 0.3 + 1e-6 && !o.out);
      if (!s) { sfx.no(); R.dn.parry = now; return true; } // [t110] 헛손질: 버튼만 흔들린다
      if (s.fk) { sfx.no(); R.dn.parry = now; R.pfx = { s, t: 0, ok: false }; return true; } // 속임수: 감독관 둘레 고리가 잿빛으로 흩어진다
      setPhase(s, 'stand', (s.type === 'webcam' ? between(tune.webcam_off_min, tune.webcam_off_max) : procDur(E.T.stand)) * 1.5); s.away = true; sfx.ai(); R.pfx = { s, t: 0, ok: true }; return true; }, // 받아쳤다: 감독관 둘레에 고리가 퍼진다
    lowpow(R) { return togStart(R, 'lowpow', 1); }, persona(R) { return togStart(R, 'persona', 0.3); },
  };
  function togStart(R, id, t) { if (R.togT[id] > 0) return false; R.togT[id] = t; sfx.flip(); return true; }
  function togEnd(R, id) { if (id === 'persona') R.tog.persona = R.tog.persona === 'b' ? 'c' : 'b'; else R.tog[id] = !R.tog[id]; const S = st(); S.tog[id] = R.tog[id]; R.capQ = null; sfx.beep(); } // [t110] 글씨 없이: 버튼 아래 ON · 신중/대담 표시만
  function use(id) {
    const R = run(), d = DEF[id]; if (!R || !R.has[id] || !d) return false;
    if (E.start > 0 || E.breakT > 0 || E.caught || E.over || E.intro || E.stairs || E.finalQ) { sfx.no(); return false; }
    if (EXAM_MAX[id] && (R.uses[id] || 0) >= EXAM_MAX[id]) return deny(d, `시험마다 ${EXAM_MAX[id]}번`);
    if (PART_MAX[id] && (R.pu[id] || 0) >= PART_MAX[id]) return deny(d, `교시마다 ${PART_MAX[id]}번`);
    if (R.cd[id] > 0) return deny(d, `${Math.ceil(R.cd[id])}초 뒤에 다시`);
    const f = EFFECT[id]; if (!f) return false;
    const ok = f(R, d);
    if (ok) { R.uses[id] = (R.uses[id] || 0) + 1; R.pu[id] = (R.pu[id] || 0) + 1; R.fl[id] = 0.3; events.push({ type: 'item', act: 'use', id }); }
    return ok;
  }
  // ---- [t108] 라벤더 향수 (12-07 승민): 내 자리 옆을 지나간 감독관에게 향이 묻고, 몇 초 뒤 확률로 꾸벅 존다 (숫자는 임시값) ----
  const PERF = { near: 0.09, delay: [3.5, 5.5], p: 0.4, doze: 5 };
  function perfume(R, dt) {
    if (!R.pf || R.pf.part !== E.part) R.pf = { part: E.part, got: {} }; // 교시마다 감독관마다 한 번
    const my = myU();
    E.staff.forEach((s, i) => {
      if (s.fixed || s.out || s.bossCtl || s.type === 'webcam' || AI_TYPES[s.type] || s.blink > 0) return;
      if (!R.pf.got[i] && (s.phase === 'stand' || s.phase === 'walk' || (s.phase === 'check' && s.check && s.check.stage === 'at')) && Math.abs(s.u - my) < PERF.near) { R.pf.got[i] = 1; s.scent = { t: between(PERF.delay[0], PERF.delay[1]), fx: 0 }; }
      const sc = s.scent; if (!sc) return; sc.fx += dt;
      if (sc.t > 0) { sc.t -= dt; if (sc.t <= 0) { sc.t = 0; if (rng() < PERF.p) sc.want = true; else sc.miss = true; } }
      if (sc.want && !(s.dozeT > 0) && (s.phase === 'stand' || s.phase === 'walk') && !E.finalQ) { sc.want = false; sc.doze = true; s.plan = null; s.fc = null; setPhase(s, 'stand', PERF.doze + 0.5); s.dozeT = PERF.doze; s.asleep = true; snore(); }
      if (sc.miss && sc.fx > 9) s.scent = null;
    });
  }
  function snore() { try { toneAt(150, 0.45, 'triangle', 0.05); toneAt(110, 0.6, 'triangle', 0.045, 0.35); } catch (_) { } } // 졸기 시작: 낮게 두 번 '음…'
  function holding(id) { const R = run(); if (!R || !R.has[id]) return false; if (R.key[id] && down.has('Key' + R.key[id])) return true; for (const p of ptrs.values()) if (p.zone === 'I' && p.item === id) return true; return false; }
  function endBeads(R) { R.beadsOn = false; R.beadsT = 0; R.cd.beads = 20; }
  function update(dt) { // 시험 중 매 프레임 (시작 전·쉬는 시간에는 불리지 않는다)
    const R = E && E.it; if (!R) return;
    if (R.q.length && !E.say) { const [t, c] = R.q.shift(); say(t, c); }
    if (!R.on) return;
    const live = !(E.start > 0) && !(E.breakT > 0) && !E.finalQ; // 교시 시작 전 카운트다운·쉬는 시간이 아닐 때
    if (R.part !== E.part) { R.part = E.part; R.pu = {}; }
    if (R.tq.length) for (const id of R.tq.splice(0)) use(id); // 화면 오른쪽 끝 버튼으로 누른 장비
    for (const id in R.cd) if (R.cd[id] > 0) R.cd[id] = Math.max(0, R.cd[id] - dt);
    for (const id in R.fl) if (R.fl[id] > 0) R.fl[id] -= dt;
    for (const id in R.togT) if (R.togT[id] > 0) { R.togT[id] -= dt; if (R.togT[id] <= 0) { R.togT[id] = 0; togEnd(R, id); } }
    for (const id in R.aft) if (R.aft[id] > 0) R.aft[id] = Math.max(0, R.aft[id] - dt);
    for (const id in R.act) if (R.act[id] > 0) { R.act[id] -= dt; if (R.act[id] <= 0) { R.act[id] = 0;
      if (id === 'energy') R.aft.energy = 3; } } // [t110] 손 떨림 3초: 버튼 그림이 떨린다
    if (R.fs.length) R.fs = R.fs.filter(f => (f.a -= dt * 1.4) > 0);
    if (R.camQ && live) { R.camQ.t -= dt; if (R.camQ.t <= 0) { const c = R.camQ, q = E.qs[c.qi]; R.camQ = null; // 브로커 풀이가 왔다: 그 문제를 아직 보고 있으면 확실한 답
      if (q && E.qi === c.qi && !E.ai && !E.fb && !q.final) { q.aiPick = q.answer; q.elim = [0, 1, 2, 3].filter(i => i !== q.answer).slice(0, 2); q.conf = 99; q.broker = true; completeScan(); }
      else R.camMiss = 1; } } // [t110] 이미 지나간 문제: 카메라 버튼이 빨갛게 깜빡인다
    if (R.buzz > 0) R.buzz -= dt;
    if (R.pp) for (const id in R.pp) if (R.pp[id] > 0) R.pp[id] -= dt; // [t114] 늘 켜진 장비가 잠깐 보이는 남은 시간
    for (const z of ['matteT', 'strapT', 'candyT']) if (R[z] > 0) R[z] -= dt; // [t108] 무광 코팅·안경줄·목캔디가 일하는 중 표시
    if (R.th && (R.th.t += dt) > 2.4) R.th = null;
    for (const z of ['shot', 'camMiss', 'warpT', 'injT', 'ghostT']) if (R[z] > 0) R[z] -= dt; // [t110] 글씨 대신 보여 주는 연출의 남은 시간
    if (R.pfx && (R.pfx.t += dt) > 0.9) R.pfx = null;
    for (const id in R.key) if (DEF[id].k !== 'hold' && pressed('Key' + R.key[id])) use(id);
    if (typeof FLK !== 'undefined') FLK.step(dt); // [t111 시안 → t116 기본] 튕기는 지우개 조준·비행·감독관 반응
    if (R.has.beads) { const h = live && holding('beads') && !(R.cd.beads > 0) && !(R.act.freeze > 0); if (h) { if (!R.beadsOn) events.push({ type: 'item', act: 'use', id: 'beads' }); R.beadsOn = true; R.beadsT = (R.beadsT || 0) + dt; if (R.beadsT >= 5) endBeads(R); } else if (R.beadsOn) endBeads(R); }
    if (R.er && (R.er.t += dt) > 1.6) R.er = null; // 오답 지우개: 문지르는 1.6초
    if (R.has.route) for (const s of E.staff) if (!s.planOk && (s.phase === 'stand' || s.phase === 'walk' || s.phase === 'watch')) { s.planOk = true; planNext(s, s.phase); } // [t108] 동선 예측 칩: 시험 처음 자리의 감독관도
    if (R.has.lavender && live) perfume(R, dt); // [t108] 라벤더 향수
    if (R.has.badge) { const hi = E.sus >= 0.5; if (hi !== !!R.bdHi) { R.bdHi = hi; R.bdT = hi ? now : -9; } } // [t110] 반장 배지: 50%를 넘는 순간 금이 간다 (drawBadge)
    for (const s of E.staff) { const c = s.check; if (c && c.stage === 'at' && !c.itSeen) { c.itSeen = true; // 책상 앞 검사가 막 시작됐다
      if (R.has.inject && c.kind !== 'sheet' && c.kind !== 'eraser' && rng() < 0.5) { E.sus = Math.min(1, E.sus + 0.3); E.source = { how: 'check', by: s }; R.injT = 1.6; sfx.no(); } // [t110] 글씨 없이: 왼쪽 펜 그림이 빨갛게 깜빡 · 의심 칸이 뛴다
      think(R, s, c.kind === 'eraser' ? '(이 지우개 누구 거지)' : '(책상 좀 볼까)'); } }
    if (R.has.eyelock) for (const s of E.staff) { // 보는 감독관과 1초 눈을 맞추면 다음 행동 셋이 보인다
      if (s.phase !== 'watch' || s.out) { s.eyeT = 0; s.eyeDone = false; continue; }
      if (s.eyeDone) continue;
      if (eyeOn(s)) { s.eyeT = (s.eyeT || 0) + dt; if (s.eyeT >= 1) { s.eyeDone = true; s.fc = [0, 1, 2].map(() => rng() < 0.45 ? 'look' : 'calm'); E.sus = Math.min(0.99, E.sus + 0.05); sfx.ai(); } } // [t110] 글씨 띠 없이: 감독관 머리 위에 다음 행동 셋
      else s.eyeT = 0; }
  }
  function eyeOn(s) { if (E.layout !== 'room') return !!s.fixed && !E.holding; if (E.viewT < 1) return false; if (s.fixed) return E.view === 'front';
    return (E.view === 'left' && s.side === 'L') || (E.view === 'right' && s.side === 'R') || (E.view === 'front' && s.u > myU() + 0.05); }
  function onPhase(s, ph) { // setPhase 마다
    if (ph !== 'stand') s.lookP = null; // [t111 시안] 튕긴 지우개 쪽을 보던 감독관이 다시 움직인다
    const R = run(); if (!R) return;
    if (ph === 'tell') {
      if (R.needFk) { s.fk = s.fkSet != null ? s.fkSet : rng() < E.T.feint; s.fkSet = null; }
      if (R.has.ring) { R.buzz = 0.45; buzz(s); } // [t108] 12-07 승민 '실제 진동': 안드로이드 폰은 진짜로 떤다 (왼쪽 한 번 · 오른쪽 두 번 · 앞 길게)
      think(R, s, s.fk ? '(헛기침이나 한번 해 볼까)' : '(어디, 다들 잘 하고 있나)');
    } else {
      s.fk = null;
      if (ph === 'watch') think(R, s, E.sus > 0.35 ? '(저 학생 좀 수상한데)' : '(다들 조용하네)');
    }
    s.plan = null; s.planOk = !!R.has.route; if (R.has.route) planNext(s, ph);
  }
  function buzz(s) { // 진동 반지: 돌아보려는 쪽마다 다른 떨림 (진동이 되는 폰만 · 아이폰 사파리·PC 는 진동 장치를 못 쓴다)
    try { if (CHECKED || !navigator.vibrate) return; navigator.vibrate(s.fixed ? [180] : s.side === 'L' ? [90] : [70, 60, 70]); } catch (_) { } }
  // ---- [t108] 동선 예측 칩: 감독관이 다음에 할 일을 미리 정해 두고(난수는 이 장비가 있을 때만 앞당겨 쓴다) 그대로 한다 ----
  const ROUTE_SEE = 1.2; // 서 있다가 움직이기 몇 초 전부터 갈 방향이 뜬다 (임시값)
  function planNext(s, ph) {
    if (s.fixed || s.bossCtl || s.type === 'webcam' || (s.fc && s.fc.length) || !E || E.layout !== 'room') return;
    if (typeof PATROL !== 'undefined' && PATROL.noPlan(s)) return; // [t113 시안 ?patrol=1] 버릇이 있는 감독관은 미리 정하지 않는다
    const T = E.T, warp = T.mech.includes('teleport') && s.type === 'reaper';
    if (ph === 'stand') { const look = rng() < 0.38; s.pre = look;
      s.plan = look ? { act: 'look' } : warp ? { act: 'warp' } : rng() < T.cross ? { act: 'cross' } : { act: 'walk', dir: s.dir * (rng() < 0.5 ? -1 : 1) }; }
    else if (ph === 'walk') { const look = rng() < 0.5; s.pre = look; s.plan = { act: look ? 'look' : 'stand' }; }
    else if (ph === 'watch') s.plan = rng() < 0.5 || warp ? { act: 'stand' } : { act: 'walk', dir: rng() < 0.5 ? -1 : 1 };
  }
  function runPlan(s, T) { // follow 이 부른다: 정해 둔 다음 행동
    const p = s.plan; s.plan = null; if (!p) return false;
    if (s.phase === 'stand') {
      if (p.act === 'look') { setPhase(s, 'tell', tellTime(s, T)); return true; }
      if (p.act === 'warp') { teleport(s, T); return true; }
      if (p.act === 'cross' && !(WIDE_PATHS && aisleBusy(s, s.side === 'L' ? 'R' : 'L'))) { s.from = s.side; s.crossEnd = s.u > 0.42 ? 'front' : 'back';
        const along = Math.abs((s.crossEnd === 'front' ? 0.94 : 0.06) - s.u), across = 0.22; s.crossSplit = along / (along + across); setPhase(s, 'cross', (along + across) / Math.max(0.05, T.speed * tune.proctor_speed)); return true; }
      setPhase(s, 'walk', procDur(T.walk)); s.dir = p.dir || s.dir || 1; if (WIDE_PATHS && aisleMates(s).some(o => o.side === s.side && Math.sign(o.u - s.u) === s.dir && Math.abs(o.u - s.u) < 0.22)) s.dir = -s.dir; return true; }
    if (s.phase === 'walk') { if (p.act === 'look') setPhase(s, 'tell', tellTime(s, T)); else { setPhase(s, 'stand', procDur(T.stand)); s.away = rng() < 0.5; } return true; }
    if (s.phase === 'watch') { if (p.act === 'walk') { setPhase(s, 'walk', procDur(T.walk)); s.dir = p.dir; } else { setPhase(s, 'stand', procDur(T.stand)); s.away = rng() < 0.5; } return true; }
    return false;
  }
  function follow(s, T) { // 눈맞춤 분석 렌즈가 읽은 다음 행동을 그대로 한다 (서 있기·걷기에서 다음을 정할 때) · [t108] 동선 예측 칩이 정해 둔 다음 행동
    if (s.plan && !(s.fc && s.fc.length)) return runPlan(s, T);
    if (!s.fc || !s.fc.length || (s.phase !== 'stand' && s.phase !== 'walk')) return false;
    const f = s.fc.shift();
    if (f === 'look') { s.fkSet = false; setPhase(s, 'tell', s.type === 'webcam' ? tune.webcam_tell + G.gear.predict * tune.predict_bonus + tellAdd() : tellTime(s, T)); }
    else if (s.type === 'webcam') setPhase(s, 'stand', between(tune.webcam_off_min, tune.webcam_off_max));
    else if (s.fixed) { setPhase(s, 'stand', procDur(T.stand)); s.away = !s.away; }
    else if (s.phase === 'stand') { setPhase(s, 'walk', procDur(T.walk)); if (rng() < 0.5) s.dir *= -1; }
    else { setPhase(s, 'stand', procDur(T.stand)); s.away = rng() < 0.5; }
    return true;
  }
  function stepStaff(s, T, dt) { // true 면 이번 프레임 이 감독관은 움직이지 않는다
    const R = run(); if (!R) return false;
    if (R.act.freeze > 0) return true;
    if (s.dozeT > 0) { s.dozeT -= dt; if (s.dozeT <= 0) { s.dozeT = 0; s.scent = null; if (!E.finalQ) s.asleep = false; setPhase(s, 'stand', 0.5 + rng() * 0.6); s.away = rng() < 0.5; sfx.hand(); } return true; } // [t108] 라벤더 향수로 조는 중: 고개가 꾸벅이고 아무것도 안 본다
    return false;
  }
  function susK(how, by) { // 감시 하나가 올리는 의심의 배수
    if (by && by.bribed) return 0; // 매수한 감독관 (두툼한 봉투 · [5단계 ③] SAT 한패 관리관)
    const R = run(); if (!R) return 1; let m = 1;
    if (R.has.matte && how === 'watch') { m *= 0.8; R.matteT = 0.35; } // [t108] 무광 코팅이 일하는 중: 렌즈 둘레가 젖빛으로 (drawHud)
    if (R.tog.lowpow && (how === 'drone' || how === 'check')) m = 0;
    if (R.has.blindmap && how === 'cctv') m *= 0.75;
    if (R.has.hat && !R.hatOff && (how === 'cctv' || how === 'drone' || (how === 'watch' && by && by.fixed && E.layout === 'room'))) m *= 0.4;
    if (R.has.inject && by && AI_TYPES[by.type]) m *= 0.5;
    return m;
  }
  function pulseK() { const R = run(); if (!R) return 1; if (R.has.strap && !R.tog.lowpow) R.strapT = 0.35; return R.tog.lowpow ? 0 : R.has.strap ? 0.6 : 1; } // [t108] 안경줄이 막는 중이면 렌즈 둘레에 방패 (drawHud)
  function adj(r, idle) { const R = run(); if (!R) return [r, idle]; if (R.act.freeze > 0) return [0, 0];
    let m = 1; if (R.has.badge) m *= E.sus < 0.5 ? 0.6 : 1.4; if (R.has.thought && E.T.mech.includes('telepathy')) m *= 1.3; return [r * m, idle * m]; }
  function decayK() { const R = run(); if (!R) return 1; if (R.act.freeze > 0) return 0; /* '의심 멈춤': 오르지도 식지도 않는다 */ if (R.has.candy && E.sus > 0.004) R.candyT = 0.3; /* [t108] 피톤치드 잎 (drawHud) */ return (R.has.candy ? 1.5 : 1) * (R.beadsOn ? 3 : 1); }
  function noScan() { const R = run(); return !!R && ((typeof FLK !== 'undefined' && FLK.busy()) || R.act.freeze > 0 || R.aft.energy > 0 || !!R.beadsOn || (!!R.capQ && R.capQ === cur() && !E.ai)); } // capQ: 오답 둘만 지운 문제는 더 스캔해도 소용없다
  function scanK() { const R = run(); if (!R) return 1; let m = 1;
    if (R.has.loupe) m *= 0.9; if (R.act.energy > 0) m *= 0.5; if (R.has.hat && !R.hatOff) m *= 1.1;
    if (R.has.brink) m *= E.sus >= 0.8 ? 0.6 : E.sus >= 0.5 ? 0.8 : 1; return m; }
  function scanEnd(q) { // 스캔이 다 찼다: true 면 2/3 에서 멈춘다 (오답 둘만)
    const R = run(); if (!R || !q) return false;
    if (R.tog.lowpow) { q.itFloor = 2 / 3 + 1e-6; R.capQ = q; R.capWhy = 'low'; return true; }
    if (R.tog.persona === 'c' && (q.aiPick !== q.answer || q.conf < 75)) { q.itFloor = 2 / 3 + 1e-6; R.capQ = q; R.capWhy = 'careful'; return true; }
    if (R.tog.persona === 'b' && !q.bold) { q.bold = true; const rest = [0, 1, 2, 3].filter(i => i !== q.answer && !(q.elim || []).includes(i)); q.aiPick = rng() < 0.8 || !rest.length ? q.answer : rest[0]; q.conf = 80; }
    return false;
  }
  // [t110] 캐시 메모리 칩 (12-08 승민 '임시 저장 장치 · 3초 동안 저장된 구간이 점점 사라지게'): 손을 떼는 순간의 스캔을 저장해 두고 3초에 걸쳐 고르게 줄인다.
  // 그 안에 다시 누르면 남은 데서 이어서 읽는다. 장비 없이 남는 만큼(면접 4분의 1 칸 · 오답 지우개 2/3)보다 아래로는 안 내려간다
  const KEEP_T = 3;
  function keep(dt, base) { const R = run(), q = cur(); if (!R || !R.has.mark || !q) return false;
    if (!R.kp || R.kp.q !== q) R.kp = { q, v: E.scan, lo: Math.min(E.scan, Math.max(q.itFloor || 0, base || 0)) };
    const k = R.kp, sp = (k.v - k.lo) / KEEP_T; E.scan = Math.max(k.lo, E.scan - (tune.scan_drop >= 10 ? sp : Math.min(sp, tune.scan_drop)) * dt); return true; }
  function onHold(hold) { const R = run(); if (R && hold) R.kp = null; }
  function kpOn(E0) { const R = E0 && E0.it; return !!(R && R.on && R.kp && R.kp.q === cur() && !E0.holding && !E0.ai && !E0.fb && E0.scan > R.kp.lo + 1e-3); }
  function aiAdd() { return has('battery') ? 0.1 : 0; }
  function tellAdd() { return has('ring') ? 0.15 : 0; }
  function clockK() { const R = run(); return R && R.act.freeze > 0 ? 0 : 1; }
  function staffK() { return 1; } // [t108] 라벤더 디퓨저(교시 후반 0.8배속)는 향수로 바뀜
  function onStep(s, near) { const R = run(); if (!R || !R.has.earplug) return;
    const side = s.phase === 'cross' && s.from ? (s.t / Math.max(0.01, s.dur) < 0.5 ? s.from : s.from === 'L' ? 'R' : 'L') : s.side;
    R.fs.push({ side, back: s.u < myU() - 0.05, a: 0.45 + 0.55 * near }); if (R.fs.length > 6) R.fs.shift(); }
  function rescue() { // 존재감 지우개: 걸리는 순간을 넘긴다
    const T = E.T; E.sus = 0.6; E.source = null; E.rising = false; E.scare = null;
    if (E.eye != null) E.eye = Math.max(E.eye, 0.5); E.gaze = 0; E.gazeWarned = false; E.aiSus = Math.min(E.aiSus || 0, 0.6);
    if (T.mech.includes('lookcount') && E.looks > (T.lookLimit || 10) - 2) E.looks = Math.max(0, (T.lookLimit || 10) - 2);
    if (E.mole) E.mole = { phase: 'idle', t: between(7, 12), k: 0 };
    for (const s of E.staff) { if (s.out || s.bossCtl) continue; if (s.phase === 'peek') s.peek = null; if (s.phase === 'peek' || s.phase === 'watch' || s.phase === 'tell') { setPhase(s, 'stand', procDur(T.stand)); s.away = true; } }
  }
  function bustSave() { // getCaught 맨 앞: true 면 적발되지 않는다
    const R = run(); if (!R) return false;
    const src = E.source, staffy = !src || !!STAFF_HOW[src.how]; let id = null;
    if (R.has.ghost && !R.ghostUsed && staffy) { R.ghostUsed = true; id = 'ghost'; }
    if (!id) return false;
    rescue(); sfx.ai(); R.ghostT = 1.2; // [t110] 글씨 없이: 화면 가장자리가 하얗게 흐려졌다 걷힌다
    events.push({ type: 'item', act: 'save', id }); return true;
  }
  function fine() { const R = run(); if (!R || !R.has.fine || G.cr < 2) return false; G.cr -= 2; addNews('bank', '[출금] 벌금 봉투 · 크레딧 2'); return true; }
  function seize() { // 조사실 압수: 가게 장비부터 (변호사 명함이면 가장 싼 것, 이중 금고면 절반은 막는다). 가게 장비가 없으면 undefined → 예전처럼 안경 줄
    const S = st(); if (!S.own.length) return undefined;
    if (S.own.includes('safe') && rng() < 0.3) { addNews('reg', '이중 금고가 압수를 막았다'); return null; } // [t108] 50% → 30% (12-07 승민 '너무 큰 것 같다', 임시값)
    const pool = S.own.filter(id => id !== 'lawyer' && id !== 'safe'), from = pool.length ? pool : S.own.slice(); let pick;
    let law = null;
    if (S.own.includes('lawyer')) { const lo = Math.min(...from.map(id => DEF[id].c)), ch = from.filter(id => DEF[id].c === lo); pick = ch[Math.floor(rng() * ch.length)]; const top = from.slice().sort((a, b) => DEF[b].c - DEF[a].c)[0]; law = { top: DEF[top].n, saved: top !== pick }; } // [t108] 조사실에서 변호사가 전화로 끼어드는 장면 (exam-art.js drawProbeHud)
    else pick = from[Math.floor(rng() * from.length)];
    consume(pick); return { id: pick, name: DEF[pick].n, left: '', law };
  }
  function onExamEnd(passed) { // finishExam 끝: 진열 갱신 셈 · 구간 입장 · 켜고 끈 상태 기억
    const S = st(), R = E && E.it;
    if (R && R.on) for (const id of ['lowpow', 'persona']) if (R.has[id]) S.tog[id] = R.tog[id];
    S.np = (S.np || 0) + 1; if (S.np >= 3) renew(S); // 12-06 승민: 진열은 3판마다 (합격·불합격 다 센다)
    zoneCheck(S);
  }
  function ptrDown(x, y) { // 시험 중 누른 자리가 장비 버튼이면 그 장비 id (누르는 장비는 바로 쓴다)
    const R = run(); if (!R) return null;
    if (typeof FLK !== 'undefined' && FLK.wait() && R.has.flick) { R.tq.push('flick'); return 'flick'; } // [t111 시안] 조준 중엔 화면 어디를 톡 쳐도 튕긴다 (휴대폰)
    const r = R.rects.find(o => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h); if (!r) return null;
    if (DEF[r.id].k !== 'hold') R.tq.push(r.id); return r.id; // 누르는 장비는 다음 프레임에 쓴다 (게임 규칙은 늘 프레임 안에서)
  }

  // ---- 시험 화면: 왼쪽 끝 장비 버튼 · 장비 효과 표시 ([t108] 12-07 승민 '아이템은 좌측에 나열') ----
  function chip(k, text, x, y, col, size = 10) { const w = k.TW(text, size, 800) + 12; k.b.globalAlpha = 0.86; k.R(x - w / 2, y - 8, w, 16, col || '#0a0a0e'); k.b.globalAlpha = 1; k.T(text, x, y, size, '#ffffff', 'center', 800); }
  function staffTag(R, s) {
    if (R.has.eyelock && s.fc && s.fc.length) return [s.fc.map(f => f === 'look' ? '돌아봄' : '딴청').join(' › '), '#5a3fa0'];
    if (s.bribed) return ['매수', '#8a6a10'];
    return null;
  }
  function leftW(E0) { if (ITEMUI !== 'old') return 0; const R = E0 && E0.it; return R && R.on && R.list && R.list.length && !E0.intro && !E0.caught && !E0.over ? 46 : 0; } // 왼쪽 장비 칸이 차지하는 너비 (exam-art.js 가 왼쪽 HUD 를 그만큼 민다)
  // 도트 그림: 문자열 한 줄이 한 줄, '#' 이 한 칸. 1칸 = c 픽셀, 오른쪽 아래로 검은 그림자 한 칸
  function dots(k, pat, x, y, c, col, a = 1, flip = false, sh = 0.55) { const b = k.b, w = pat[0].length; b.save(); b.globalAlpha = a * sh; b.fillStyle = '#05060a';
    for (let pass = 0; pass < 2; pass++) { for (let r = 0; r < pat.length; r++) for (let q = 0; q < w; q++) if (pat[r][flip ? w - 1 - q : q] === '#') b.fillRect(Math.round(x + q * c + (pass ? 0 : 1)), Math.round(y + r * c + (pass ? 0 : 1)), c, c); if (!pass) { b.globalAlpha = a; b.fillStyle = col; } }
    b.restore(); }
  const PX = {
    arrow: ['...#...', '..##...', '.######', '#######', '.######', '..##...', '...#...'], // 왼쪽을 가리키는 화살표 (오른쪽은 뒤집어 그린다)
    chev: ['..#', '.##', '##.', '.##', '..#'],
    leaf: ['.....##', '...####', '..#####', '.#####.', '.###...', '.#.....', '#......'],
    cam: ['#####...', '######.#', '########', '######.#', '#####...', '.#......', '###.....'],
    eye: ['..#####..', '.#.....#.', '#..###..#', '.#.....#.', '..#####..'],
    turn: ['.####.', '#....#', '#.....', '#..#..', '.###..', '...#..'],
    matte: ['.####.', '#.#.##', '##.#.#', '#.#.##', '.####.'],
    shield: ['#######', '#.....#', '#.###.#', '#.###.#', '.#.#.#.', '..#.#..', '...#...'],
    z: ['#####', '...#.', '..#..', '.#...', '#####'],
    pause: ['##.##', '##.##', '##.##', '##.##', '##.##'], // [t110] 정지 손목시계: 시계 옆 멈춤 표시
    medal: ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'], // [t110] 반장 배지
    star: ['.......', '...#...', '..###..', '...#...', '.......'],
    crack: ['...#...', '...#...', '..#....', '...#...', '....#..', '...#...', '..#....'],
    cache: ['.#.#.#.', '#######', '#.....#', '#.###.#', '#.....#', '#######', '.#.#.#.'], // [t110] 캐시 메모리 칩
  };
  function hudCol(E0) { const st = (E0.hudAt && E0.hudAt.st) || 'used'; return { st, ink: (typeof HUD_INK !== 'undefined' && HUD_INK[st]) || '#74ff8e' }; }
  // 동선 예측 칩 (12-07 승민 '감독관이 다음으로 움직일 방향을 감독관 근처에 HUD 로'): 감독관 옆에 갈 방향 화살표, 돌아볼 거면 머리 위에 눈, 멈출 거면 두 줄.
  // 곧(ROUTE_SEE 초 안에) 할 일이면 진하게 깜빡이고, 아직이면 옅게. 걷는 중이면 발밑에 갈 길을 점으로
  function arrowAt(k, cx, cy, ang, len, col, a) { const c = Math.cos(ang), s2 = Math.sin(ang), P = (x, y) => [cx + x * c - y * s2, cy + x * s2 + y * c];
    const shape = (g, cl) => { const h = len / 2, hx = h - 8; k.poly([P(-h - g, -3 - g), P(hx, -3 - g), P(hx, 3 + g), P(-h - g, 3 + g)], cl); k.poly([P(hx - g, -7 - g), P(h + g * 1.7, 0), P(hx - g, 7 + g)], cl); };
    k.b.globalAlpha = a * 0.75; shape(1.5, '#05060a'); k.b.globalAlpha = a; shape(0, col); k.b.globalAlpha = 1; }
  function drawRoute(k, L, E0, t, ink) {
    if (!WORLD.staffRects || !WORLD.aisle || !WORLD.projEx || E0.layout !== 'room') return; const A = WORLD.aisle(); if (!A) return;
    const T = E0.T, sp = T.speed * tune.proctor_speed, W = L.W, HH = L.H, IL = leftW(E0), b = k.b, cl = v => Math.max(0.06, Math.min(0.94, v));
    const pt = (side, u) => WORLD.projEx(side === 'L' ? A.AL : A.AR, 0.03, A.zB + (A.zF - A.zB) * u);
    const angOf = (p0, p1, fb) => { if (!p0 || !p1) return fb; const dx = p1[0] - p0[0], dy = p1[1] - p0[1]; return Math.hypot(dx, dy) < 1.5 ? fb : Math.atan2(dy, dx); };
    const dotsPath = P => { let prev = null, acc = 0; for (const p of P) { if (!p) { prev = null; continue; } if (prev) { const d = Math.hypot(p[0] - prev[0], p[1] - prev[1]); acc += d; while (acc >= 12) { acc -= 12; const f = d > 0 ? 1 - acc / d : 1, x = prev[0] + (p[0] - prev[0]) * f, y = prev[1] + (p[1] - prev[1]) * f;
      if (x < IL || x > W || y < 0 || y > HH) continue; b.globalAlpha = 0.7; b.fillStyle = '#05060a'; b.fillRect(Math.round(x) - 2.5, Math.round(y) - 1.5, 5, 5); b.globalAlpha = 0.95; b.fillStyle = ink; b.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); } } prev = p; } b.globalAlpha = 1; };
    const walkPts = (side, u, dir, dist) => { const P = [pt(side, u)]; let left = dist; while (left > 1e-4 && P.length < 40) { const st0 = Math.min(0.04, left); u += dir * st0; if (u < 0.06) { u = 0.06; dir = 1; } else if (u > 0.94) { u = 0.94; dir = -1; } P.push(pt(side, u)); left -= st0; } return P; };
    for (const r of WORLD.staffRects()) { const s = E0.staff[r.i]; if (!s || s.fixed || s.out || s.bossCtl || s.type === 'webcam' || s.dozeT > 0 || r.h < 18 || s.blink > 0) continue;
      const left = Math.max(0, s.dur - s.t), soon = left < ROUTE_SEE, p = s.plan, blink = soon ? (Math.floor(t * 5) % 2 ? 1 : 0.55) : 0.5;
      const rh = Math.min(r.h, HH - r.y), cx0 = r.x + r.w / 2, SW = typeof STEALTH !== 'undefined' && STEALTH.winBox ? STEALTH.winBox() : null; const cy0 = Math.max(40, Math.min(HH - 40, r.y + rh * 0.38)); let cy = cy0, mv = 0; const offW = x => { if (SW && cy0 < SW.y + SW.h + 14 && x > SW.x - 18 && x < SW.x + SW.w + 16) { cy = SW.y + SW.h + 22; return SW.x - 18 - 34 * mv++; } return x; }; /* [12-15] 스텔스 감독관 창을 덮지 않게 창 왼쪽 아래로 */ const side = (ang, w) => { const x = Math.cos(ang) >= 0 ? r.x + r.w + w : r.x - w; return offW(Math.max(IL + 22, Math.min(W - 22, x))); };
      const eye = a => { if (r.y - 22 >= 58) dots(k, PX.eye, Math.max(IL + 4, Math.min(W - 31, cx0 - 13.5)), r.y - 22, 3, '#ffcf5a', a); else { const x = offW(Math.max(IL + 4, Math.min(W - 31, r.x + r.w + 8 > W - 40 ? r.x - 35 : r.x + r.w + 8))); dots(k, PX.eye, x, cy - 8, 3, '#ffcf5a', a); } }; // 머리가 화면 위로 넘치면(가까이 왔을 때) 몸 옆에
      const stop = a => { const x = offW(Math.max(IL + 8, Math.min(W - 20, r.x + r.w + 8))); b.globalAlpha = a * 0.75; k.R(x - 1, cy - 9, 14, 20, '#05060a'); b.globalAlpha = a; k.R(x, cy - 8, 4, 18, ink); k.R(x + 8, cy - 8, 4, 18, ink); b.globalAlpha = 1; };
      const walkArrow = (sd, u, dir, a) => { const ang = angOf(pt(sd, u), pt(sd, cl(u + dir * 0.07)), dir > 0 ? Math.PI / 2 : -Math.PI / 2); arrowAt(k, side(ang, 18), cy, ang, 26, ink, a); };
      if (s.phase === 'walk') { dotsPath(walkPts(s.side, s.u, s.dir, sp * left)); walkArrow(s.side, s.u, s.dir, 0.95); if (p && p.act === 'look') eye(blink); else if (p && soon) stop(blink); }
      else if ((s.phase === 'stand' || s.phase === 'watch') && p) {
        if (p.act === 'walk') walkArrow(s.side, s.u, p.dir || s.dir || 1, blink);
        else if (p.act === 'cross') { const o = s.side === 'L' ? 'R' : 'L', ang = angOf(pt(s.side, s.u), pt(o, s.u), s.side === 'L' ? 0 : Math.PI); arrowAt(k, side(ang, 18), cy, ang, 26, ink, blink); }
        else if (p.act === 'look') eye(blink);
        else if (p.act === 'stand') stop(blink); }
      else if (s.phase === 'cross' && s.from) { const end = s.crossEnd === 'back' ? 0.06 : 0.94, o = s.from === 'L' ? 'R' : 'L', ang = angOf(pt(s.from, end), pt(o, end), s.from === 'L' ? 0 : Math.PI); arrowAt(k, side(ang, 18), cy, ang, 26, ink, 0.95); } }
  }
  function drawPerfume(k, E0, t) { // 라벤더 향수: 향이 묻은 감독관 어깨 둘레에 보랏빛 알갱이가 맴돌다 흩어지고, 졸면 머리 위로 z 가 떠오른다
    if (!WORLD.staffRects) return; const b = k.b;
    for (const r of WORLD.staffRects()) { const s = E0.staff[r.i], sc = s && s.scent; if (!sc || r.h < 14) continue; const doze = s.dozeT > 0, rh = Math.min(r.h, 360 - r.y), cx = r.x + r.w / 2, top = Math.max(26, r.y);
      if (doze) { for (let i = 0; i < 3; i++) { const ph = (t * 0.45 + i / 3) % 1, x = cx + 6 + ph * 16 + Math.sin(t * 2 + i) * 3, y = top - 4 - ph * 26, c = ph < 0.5 ? 3 : 2;
          dots(k, PX.z, x, y, c, i % 2 ? '#d9c8ff' : '#b89cff', Math.min(1, (1 - ph) * 1.6)); } continue; }
      const a = Math.max(0, Math.min(1, (3.6 - sc.fx) / 1.0)); if (a <= 0) continue; // 묻은 뒤 3초쯤 보이다 흩어진다
      for (let i = 0; i < 12; i++) { const ang = t * 1.6 + i * 0.5236, ph = (t * 0.5 + i / 12) % 1, rx = r.w * 0.55 + 6, x = cx + Math.cos(ang) * rx, y = r.y + rh * 0.3 + Math.sin(ang) * 5 - ph * rh * 0.25, sz = i % 3 ? 3 : 4;
        b.globalAlpha = a * (1 - ph * 0.7) * 0.95; b.fillStyle = '#05060a'; b.fillRect(Math.round(x) + 1, Math.round(y) + 1, sz, sz); b.fillStyle = i % 2 ? '#b89cff' : '#e2d4ff'; b.fillRect(Math.round(x), Math.round(y), sz, sz); } b.globalAlpha = 1; }
  }
  const SHI = 26; // 전파 차단 막: 렌즈 가장자리에서 이만큼 안쪽 (exam-art.js 잡음이 여기서 멈춘다)
  function shieldIns(E0) { const R = E0 && E0.it; return R && R.on && R.has.strap && !R.tog.lowpow && E0.T.pulse !== 'alert' && !(typeof BOON !== 'undefined' && BOON.warnOff && BOON.warnOff()) ? SHI : 0; } // 뉴럴링코 베타(경고 다 감춤)면 막도 안 보인다
  function drawShield(k, L, E0, t, R) { // 전파 차단 안경줄 (12-07 승민 '막아낸다는 연출'): 전파가 오면 렌즈 둘레에 육각 막이 서고, 잡음은 막 바깥에서 부서진다
    const p = E0.pulse; if (!p || !(p.warn > 0 || p.active > 0) || !shieldIns(E0)) return;
    const b = k.b, W = L.W, H = L.H, act = p.active > 0, ins = SHI, col = '#8fe8ff';
    const ring = (o, a, gap, sz) => { b.globalAlpha = a; b.fillStyle = col; for (let x = ins - o, n = 0; x <= W - ins + o; x += gap, n++) { const dy = n % 2 ? 2 : 0; b.fillRect(Math.round(x), ins - o + dy, sz, sz); b.fillRect(Math.round(x), H - ins + o - sz - dy, sz, sz); } for (let y = ins - o, n = 0; y <= H - ins + o; y += gap, n++) { const dx = n % 2 ? 2 : 0; b.fillRect(ins - o + dx, Math.round(y), sz, sz); b.fillRect(W - ins + o - sz - dx, Math.round(y), sz, sz); } };
    if (!act) ring(0, 0.25 + 0.3 * (Math.floor(t * 5) % 2), 9, 2); // 예고: 막이 깜빡이며 선다
    else { const f = Math.min(1, Math.max(0, 1 - p.active / 0.6)), hum = 0.75 + 0.25 * Math.sin(t * 40); ring(0, 0.9 * hum, 6, 2); ring(3, 0.35 * hum, 6, 2); // 막이 버틴다 (두 겹)
      b.fillStyle = '#ffffff'; for (let i = 0; i < 18; i++) { const h = Math.abs(Math.sin(i * 91.7 + Math.floor(t * 24) * 13.1) * 437.5) % 1, sd = i % 2, y = ins + 6 + h * (H - ins * 2 - 12), x = sd ? W - ins - 1 : ins - 1; // 잡음이 막에 부딪힌 자리: 흰 불꽃
        b.globalAlpha = 0.9; b.fillRect(x - 1, Math.round(y) - 1, 3, 3); b.globalAlpha = 0.5; b.fillRect(sd ? x + 3 : x - 5, Math.round(y), 3, 1); }
      const A = E0.hudAt || {}; if (A.sx != null) { const x = A.sx + (R.has.candy && R.candyT > 0 ? 18 : 0) + (R.has.matte && R.matteA > 0.3 ? 16 : 0); dots(k, PX.shield, x, A.sy - 7, 2, col, hum); } } // 의심 칸 옆: 방패 (전파 몫이 줄어드는 중)
    b.globalAlpha = 1;
  }
  function drawMatte(k, L, R, t) { // 무광 코팅: 감독관이 보는 중에 스캔하면 렌즈 둘레가 젖빛으로 가라앉는다 (빛이 새지 않게)
    const a = Math.min(1, R.matteA || 0); if (a <= 0.01) return; const b = k.b, W = L.W, H = L.H, band = 30;
    b.save(); b.fillStyle = '#d8dce4'; for (let y = 0; y < H; y += 3) for (let x = (y / 3) % 2 ? 0 : 3; x < W; x += 6) { const e = Math.min(x, y, W - x, H - y); if (e > band) { if (y > band && y < H - band && x > band) { x = W - band - 6; } continue; } b.globalAlpha = a * 0.22 * (1 - e / band); b.fillRect(x, y, 2, 2); } b.restore();
  }
  function hudNote(k, text, x, y, col) { const w = k.TW(text, 9, 700) + 14; k.b.globalAlpha = 0.55; k.R(x - w / 2, y - 9, w, 18, '#05060a'); k.b.globalAlpha = 1; k.M(text, x, y, 9, col, 'center', 700); }
  // [t110] 반장 배지 (12-08 승민 A): 그 안경 단계 의심 칸의 50% 자리에 작은 배지. 50% 아래면 은은한 금색, 넘는 순간 번쩍하며 금이 가고 빨개진다
  function drawBadge(k, E0, t, R, A) { // A.mid = [x, y, 'top'(가로 칸 위) | 'side'(세로 칸 오른쪽) | 'on'(호 위) | 'free', 눈금 길이] (exam-art.js drawStageHud)
    if (E0.T.mech.includes('eyeline')) return; // AI 대면 면접: 그 칸은 시선 게이지라 배지를 안 단다
    const m = A.mid || (A.sx != null ? [A.sx + 52, A.sy, 'free', 0] : null); if (!m) return;
    const hi = !!R.bdHi;
    const [mx, my, mode, tl] = m, c = 2, w = 14, h = 18, b = k.b, gold = '#f5cc4a', red = '#ff4a4a';
    const x = Math.round(mode === 'side' ? mx + tl / 2 + 3 : mx - w / 2), y = Math.round(mode === 'top' ? my - h - 1 : mode === 'on' ? my - h / 2 + 3 : my - h / 2);
    const e = t - (R.bdT || -9), flash = hi && e < 0.3;
    b.globalAlpha = hi ? 0.95 : 0.7; if (mode === 'top') k.R(mx, my, 1, tl, hi ? red : gold); else if (mode === 'side') k.R(mx - tl / 2, my, tl, 1, hi ? red : gold); b.globalAlpha = 1; // 50% 눈금
    const dx = hi && e < 0.6 ? Math.round(Math.sin(e * 70) * 2 * (1 - e / 0.6)) : 0;
    dots(k, PX.medal, x + dx, y, c, flash ? '#ffffff' : hi ? red : gold, hi ? 0.95 : 0.55);
    if (!hi) dots(k, PX.star, x, y + 2, c, '#fff1b8', 0.6, false, 0);
    else { dots(k, PX.crack, x + dx, y, c, '#1a0505', 0.95, false, 0); if (e < 0.9) { const f = e / 0.9; for (let i = 0; i < 4; i++) { b.globalAlpha = 1 - f; k.R(x + 3 + i * 3 + (i % 2 ? 1 : -1) * f * 8, y + 10 + f * f * 26, 2, 2, i % 2 ? red : gold); } b.globalAlpha = 1; } } // 금이 가는 순간 조각이 떨어진다
  }
  // [t110] 캐시 메모리 칩: 손을 뗀 뒤 3초 동안 스캔 막대가 하늘색으로 바뀌어 줄어들고, 끝에서 작은 알갱이가 흩어진다. 막대 오른쪽에 칩 그림
  function drawCache(k, E0, t, R, INK) {
    const sb = E0.scanBar, b = k.b; if (!sb) return; const [bx, by, bw, bh] = sb, col = '#8fe8ff', w = Math.round(bw * E0.scan);
    b.globalAlpha = 0.95; k.R(bx, by, w, bh, col); b.globalAlpha = 1;
    for (let i = 0; i < 6; i++) { const ph = (t * 1.8 + i / 6) % 1, px = bx + w - 2 - ph * 6 + Math.sin(i * 7.1) * 3, py = by - 2 - ph * 10 - (i % 3); b.globalAlpha = (1 - ph) * 0.9; k.R(px, py, 2, 2, col); } b.globalAlpha = 1;
    dots(k, PX.cache, bx + bw + 6, by + bh / 2 - 7, 2, col, Math.floor(t * 4) % 2 ? 1 : 0.6);
  }
  function drawLock(k, L, E0, t, R) { // [t110] 인간 인증 시험: 가방 장비를 쓸 수 없다 (글씨 대신 잠긴 장비 칸이 시작 전후 잠깐 보인다)
    if (R.lock0 == null) R.lock0 = t; const e = t - R.lock0; if (!(E0.start > 0) && e > 6) return; const a = E0.start > 0 ? 1 : Math.max(0, Math.min(1, (6 - e) / 1.5)), b = k.b; let yb = L.H - 14;
    for (const id of R.lock) { const d = DEF[id]; if (!d) continue; const sz = 22, y = yb - sz, x = 10; b.globalAlpha = 0.6 * a; k.R(x - 2, y - 2, sz + 4, sz + 4, '#0a0a0e'); b.globalAlpha = 0.3 * a; icon(b, d, x, y, sz); b.globalAlpha = a; k.line(x, y + sz, x + sz, y, '#e8453e', 2); yb = y - 5; } b.globalAlpha = 1;
  }

  // ---- [t114] 12-11 승민: 왼쪽 가운데 아이템 칸 = 도구마다 따로 둥근 방울(어두운 반투명 받침) 위에 도구 그림(방울 한가운데) + 옆 막대(칸 수 = 쓸 수 있는 횟수, 남은 수 색)
  //      늘 켜진 장비는 칸에 두지 않고 일이 생길 때만 방울 밑에 잠깐. 키 글씨는 컴퓨터에서만. ?itemui=old 면 예전 왼쪽 아래 네모 버튼
  const ITEMUI = new URLSearchParams(location.search).get('itemui') === 'old' ? 'old' : 'bubble';
  const BUB = { x: 8, cy: 200, fs: 34, fg: 6, ic: 26, bw: 3.5, bh: 10, bg: 2 }, BGRN = '#74ff8e', BARE = {};
  const rrect = (b, x, y, w, h, r) => { b.beginPath(); b.moveTo(x + r, y); b.arcTo(x + w, y, x + w, y + h, r); b.arcTo(x + w, y + h, x, y + h, r); b.arcTo(x, y + h, x, y, r); b.arcTo(x, y, x + w, y, r); b.closePath(); };
  function iconBare(d, px) { // 밝은 바탕 칸·위 색 띠 없이 그린 장비 그림 + 그림이 실제로 차지한 자리의 가운데 (방울 한가운데에 맞추려고)
    const key = d.id + '@' + px + (d.m && THUMB[d.m] ? 'm' : ''); if (BARE[key]) return BARE[key];
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), BG = ['#eef1f6', '#e9ecf2'];
    const P = new Proxy(g, { get(t0, k0) { if (k0 === 'fillRect') return (x, y, w, h) => { const fs = String(t0.fillStyle).toLowerCase(); if (BG.includes(fs) && w >= px - 0.01 && h >= px - 0.01) return; if (y <= 0.01 && w >= px - 0.01 && Math.abs(h - px * 3 / 40) < 0.05) return; t0.fillRect(x, y, w, h); }; const v = t0[k0]; return typeof v === 'function' ? v.bind(t0) : v; }, set(t0, k0, v) { t0[k0] = v; return true; } });
    icon(P, d, 0, 0, px);
    let x0 = px, y0 = px, x1 = -1, y1 = -1;
    try { const a = g.getImageData(0, 0, px, px).data; for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) if (a[(y * px + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } catch (_) { }
    const ox = x1 >= x0 ? (x0 + x1 + 1) / 2 / px - 0.5 : 0, oy = y1 >= y0 ? (y0 + y1 + 1) / 2 / px - 0.5 : 0;
    return (BARE[key] = { c, ox, oy });
  }
  function bubBar(b, x, cy, max, left) { // 남은 칸만 색 (다 있으면 초록 · 2칸 노랑 · 마지막 1칸 빨강), 쓴 칸은 빈 테
    const w = max * (BUB.bw + BUB.bg) - BUB.bg, y = cy - BUB.bh / 2, col = left >= max ? BGRN : left === 1 ? '#ff6a5a' : '#ffd23f';
    b.save(); rrect(b, x - 2.5, y - 2.5, w + 5, BUB.bh + 5, 3); b.fillStyle = 'rgba(6,10,8,0.5)'; b.fill(); b.restore();
    for (let i = 0; i < max; i++) { const bx = x + i * (BUB.bw + BUB.bg); b.save();
      if (i < left) { b.fillStyle = col; b.shadowColor = col; b.shadowBlur = 3; b.fillRect(bx, y, BUB.bw, BUB.bh); }
      else { b.strokeStyle = 'rgba(244,247,246,0.42)'; b.lineWidth = 0.8; b.strokeRect(bx + 0.4, y + 0.4, BUB.bw - 0.8, BUB.bh - 0.8); }
      b.restore(); }
  }
  function bubPic(b, d, cx, cy, s, a, sh) { const sc = (b.getTransform && b.getTransform().a) || 2, B0 = iconBare(d, Math.max(8, Math.round(s * sc)));
    b.save(); b.globalAlpha = a; b.shadowColor = 'rgba(0,0,0,0.62)'; b.shadowBlur = sh; b.shadowOffsetY = sh * 0.66; b.drawImage(B0.c, cx - s / 2 - B0.ox * s, cy - s / 2 - B0.oy * s, s, s); b.restore(); }
  function drawBubbles(k, L, E0, t, R, act, pas, touch, INK) {
    const b = k.b, n = act.length, fs = BUB.fs, r = fs / 2, h = n * fs + Math.max(0, n - 1) * BUB.fg, y0 = Math.round(BUB.cy - h / 2), x = BUB.x;
    R.rects = []; let tip = null;
    act.forEach((d, i) => {
      const y = y0 + i * (fs + BUB.fg), dn = R.dn[d.id] != null ? t - R.dn[d.id] : 9, wob = dn >= 0 && dn < 0.35 ? Math.round(Math.sin(dn * 55) * 3 * (1 - dn / 0.35)) : 0; // 못 쓸 때 누르면 방울이 흔들림
      const trem = d.id === 'energy' && R.aft.energy > 0, shk = trem ? Math.round(Math.sin(t * 70)) : 0, bx = x + wob, cx = bx + r, cy = y + r;
      const exLeft = EXAM_MAX[d.id] ? EXAM_MAX[d.id] - (R.uses[d.id] || 0) : null, ptLeft = PART_MAX[d.id] ? PART_MAX[d.id] - (R.pu[d.id] || 0) : null, left = Math.max(0, exLeft != null ? exLeft : ptLeft != null ? ptLeft : 1), max = EXAM_MAX[d.id] || PART_MAX[d.id] || 0;
      const cd = R.cd[d.id] > 0 ? R.cd[d.id] : 0, used = max > 0 && left === 0, off = used || cd > 0 || trem;
      const on = (d.k === 'toggle' && (d.id === 'persona' ? true : R.tog[d.id])) || R.act[d.id] > 0 || (d.k === 'hold' && holding(d.id)) || (d.id === 'beads' && R.beadsOn) || (d.id === 'elim' && R.er) || (d.id === 'flick' && typeof FLK !== 'undefined' && FLK.wait());
      const warn = d.id === 'cam' && R.camMiss > 0 && Math.floor(t * 8) % 2 ? '#e8453e' : R.togT[d.id] > 0 && Math.floor(t * 8) % 2 ? '#f5cc4a' : null;
      b.save(); b.beginPath(); b.arc(cx, cy, r, 0, 7); b.fillStyle = 'rgba(8,12,10,0.42)'; b.fill(); // 받침 방울 (반사 줄·덮개 없음)
      const gr = b.createRadialGradient(cx, cy - r * 0.5, 1, cx, cy, r); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.65, 'rgba(255,255,255,0.02)'); gr.addColorStop(1, 'rgba(0,0,0,0.20)'); b.fillStyle = gr; b.fill();
      b.strokeStyle = warn || (on ? BGRN : 'rgba(255,255,255,0.42)'); b.lineWidth = warn || on ? 1.1 : 0.8; if (on && !warn) { b.shadowColor = 'rgba(116,255,142,0.9)'; b.shadowBlur = 4; } b.stroke(); b.restore();
      const inside = f => { b.save(); b.beginPath(); b.arc(cx, cy, r - 0.6, 0, 7); b.clip(); f(); b.restore(); };
      if (cd > 0) inside(() => { const f = Math.min(1, cd / (d.id === 'parry' ? 15 : 20)); b.fillStyle = 'rgba(0,0,0,0.55)'; b.beginPath(); b.moveTo(cx, cy); b.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); b.closePath(); b.fill(); }); // 기다리는 중: 방울 면(도구 밑)에 시계 바늘
      if (d.id === 'cam' && R.camQ) inside(() => { const f = Math.max(0, Math.min(1, 1 - R.camQ.t / 8)); b.globalAlpha = 0.45; b.fillStyle = INK; b.fillRect(bx, y + fs * (1 - f), fs, fs * f); }); // 카메라: 브로커 풀이가 올 때까지 방울이 차오른다
      if (trem) inside(() => { b.globalAlpha = 0.5; b.fillStyle = '#000000'; b.fillRect(bx, y, fs, fs * Math.min(1, R.aft.energy / 3)); }); // 에너지 드링크 뒤 손 떨림 3초
      bubPic(b, d, cx + shk, cy, BUB.ic, used && !(cd > 0) ? 0.36 : off ? 0.5 : 1, 3); // 도구는 방울 위 한가운데 (잘리지 않고 밑에 그림자)
      if (cd > 0) k.M(String(Math.ceil(cd)), cx, cy, 12, '#f4f7f6', 'center', 700);
      if (R.fl[d.id] > 0) { b.save(); b.globalAlpha = Math.min(1, R.fl[d.id] / 0.3) * 0.6; b.beginPath(); b.arc(cx, cy, r, 0, 7); b.fillStyle = '#ffffff'; b.fill(); b.restore(); } // 쓰는 순간 반짝
      if (d.id === 'energy' && R.act.energy > 0) { const f = Math.min(1, R.act.energy / 4); b.save(); b.strokeStyle = '#ffe14a'; b.lineWidth = 2; b.beginPath(); b.arc(cx, cy, r + 2.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); b.stroke(); b.restore(); } // 에너지 드링크: 남은 4초
      if (d.id === 'cam' && R.camQ && Math.floor(t * 2) % 2) k.disc(cx + r * 0.68, cy - r * 0.68, 2, '#e8453e');
      if (d.id === 'parry' && R.pfx && R.pfx.ok) { const f = R.pfx.t / 0.9; b.globalAlpha = 1 - f; k.ring(cx, cy, r + 3 + f * 16, INK); k.ring(cx, cy, r + 4 + f * 16, INK); b.globalAlpha = 1; } // 받아쳤다: 방울 둘레로 고리
      const tx = bx + fs + 5;
      if (max) bubBar(b, tx, cy, max, left);
      else if (d.id === 'persona' || (d.k === 'toggle' && R.tog[d.id])) { const lab = d.id === 'persona' ? (R.tog.persona === 'b' ? '대담' : '신중') : 'ON', w = k.TW(lab, 8, 700) + 5;
        b.save(); rrect(b, tx - 2.5, cy - 6.5, w, 13, 3); b.fillStyle = 'rgba(6,10,8,0.55)'; b.fill(); b.restore(); k.M(lab, tx, cy, 8, lab === 'ON' ? BGRN : '#f4f7f6', 'left', 700); }
      if (!touch && R.key[d.id]) { b.save(); rrect(b, bx - 3, y + fs - 11, 11, 11, 3); b.fillStyle = '#1d2433'; b.fill(); b.restore(); k.T(R.key[d.id], bx + 2.5, y + fs - 5.5, 8, '#ffffff', 'center', 800); } // 키 글씨는 컴퓨터에서만
      R.rects.push({ id: d.id, x: x - 4, y: y - 3, w: fs + 8, h: fs + 6 });
      if (inR(STATE.hover, x - 4, y - 3, fs + 8, fs + 6)) tip = [d, cy];
    });
    // 늘 켜진 장비: 칸에 두지 않고, 일이 생길 때만 방울 밑에 잠깐 (진동 반지가 떨 때 · 숨은 문장이 들켰을 때 · 못 쓰게 됐을 때)
    const gone = id => (id === 'ghost' && R.ghostUsed) || (id === 'hat' && R.hatOff) || (id === 'bribe' && R.bribeFail);
    for (const d of pas) if (gone(d.id) && !R.ppS[d.id]) { R.ppS[d.id] = 1; R.pp[d.id] = 2.6; }
    if (R.has.ring && R.buzz > 0) R.pp.ring = Math.max(R.pp.ring || 0, 0.7);
    if (R.has.inject && R.injT > 0) R.pp.inject = Math.max(R.pp.inject || 0, 0.3);
    let py = (n ? y0 + h + 10 : BUB.cy - 12) + (typeof HACK !== 'undefined' ? HACK.btnPush() : 0); // [12-16 해킹 5단계] 소란 동그라미가 줄 밑에 있으면 그 아래로
    for (const d of pas) { if (!(R.pp[d.id] > 0)) continue; const s = 24, pr = s / 2, a = Math.min(1, R.pp[d.id] / 0.35), pcx = x + r + (d.id === 'ring' && R.buzz > 0 ? Math.sin(t * 90) * 1.5 : 0), pcy = py + pr;
      const red = gone(d.id) || (d.id === 'inject' && R.injT > 0 && Math.floor(t * 8) % 2);
      b.save(); b.globalAlpha = a; b.beginPath(); b.arc(pcx, pcy, pr, 0, 7); b.fillStyle = d.id === 'inject' && red ? 'rgba(232,69,62,0.55)' : 'rgba(8,12,10,0.42)'; b.fill(); b.strokeStyle = red ? '#e8453e' : 'rgba(255,255,255,0.42)'; b.lineWidth = red ? 1.1 : 0.8; b.stroke(); b.restore();
      bubPic(b, d, pcx, pcy, 18, a * (gone(d.id) ? 0.45 : 1), 2);
      py += s + 6; }
    return tip;
  }
  function drawHud(k, L, E, t) {
    const R = E && E.it; if (R && !R.on && R.lock && R.lock.length && !E.intro && !E.stairs && !E.caught && !E.over) { drawLock(k, L, E, t, R); return; }
    if (!R || !R.on || E.intro || E.stairs || E.caught || E.over) return;
    const b = k.b, q = cur(), touch = !!STATE.touchUI, A = E.hudAt || {}, HC = hudCol(E), INK = HC.ink, W = L.W, live = !(E.start > 0) && !(E.breakT > 0) && !E.finalQ;
    // 1) 화면 전체 효과
    // [t110] 12-08 승민 '글씨 띠 대신 안경 화면으로, 안 되면 다른 연출로': 찰칵(카메라) · 번쩍(순간이동) · 흐려짐(존재감 지우개) · 푸른 화면과 시계 옆 멈춤(정지 손목시계)
    if (R.shot > 0) { const a = Math.min(1, R.shot / 0.3), e = 8; b.globalAlpha = a * 0.85; k.R(0, 0, W, e, '#ffffff'); k.R(0, L.H - e, W, e, '#ffffff'); k.R(0, 0, e, L.H, '#ffffff'); k.R(W - e, 0, e, L.H, '#ffffff'); b.globalAlpha = 1; }
    if (R.warpT > 0) { b.globalAlpha = Math.min(1, R.warpT / 0.5) * 0.92; k.R(0, 0, W, L.H, '#f2f6ff'); b.globalAlpha = 1; }
    if (R.ghostT > 0) { const a = Math.min(1, R.ghostT / 0.5); for (let i = 0; i < 6; i++) { const o = i * 9; b.globalAlpha = a * 0.16 * (1 - i / 6); k.R(o, o, W - o * 2, 9, '#ffffff'); k.R(o, L.H - o - 9, W - o * 2, 9, '#ffffff'); k.R(o, o + 9, 9, L.H - o * 2 - 18, '#ffffff'); k.R(W - o - 9, o + 9, 9, L.H - o * 2 - 18, '#ffffff'); } b.globalAlpha = 1; }
    if (R.act.freeze > 0) { b.globalAlpha = 0.16; k.R(0, 0, L.W, L.H, '#9fd0ff'); b.globalAlpha = 1; if (A.cx != null) dots(k, PX.pause, A.cx - (A.cw || 40) - 16, A.cy - 5, 2, '#9fe0ff', Math.floor(t * 3) % 2 ? 1 : 0.55); }
    if (R.has.matte) { R.matteA = Math.max(0, Math.min(1, (R.matteA || 0) + ((R.matteT > 0 && E.rising) ? 0.12 : -0.06))); drawMatte(k, L, R, t); }
    if (R.has.strap && live) drawShield(k, L, E, t, R);
    // 2) 감독관 곁에 뜨는 것: 동선 · 향 · 다음 행동 · 매수
    if (R.has.route && live) drawRoute(k, L, E, t, INK);
    if (R.has.lavender && live) drawPerfume(k, E, t);
    if (R.pfx && WORLD.staffRects) { const i = E.staff.indexOf(R.pfx.s), rr = WORLD.staffRects().find(o => o.i === i); if (rr) { const f = R.pfx.t / 0.9, cx = rr.x + rr.w / 2, cy = rr.y + Math.min(rr.h, L.H - rr.y) * 0.32, col = R.pfx.ok ? INK : '#8a93a3'; // [t110] 받아치기: 감독관 둘레에 고리가 퍼진다 (속임수면 잿빛)
      b.globalAlpha = (1 - f) * 0.95; k.ring(cx, cy, 12 + f * 30, col); k.ring(cx, cy, 13 + f * 30, col); if (R.pfx.ok) { b.globalAlpha = (1 - f) * 0.55; k.ring(cx, cy, 6 + f * 18, col); } b.globalAlpha = 1; } }
    if (R.has.eyelock || R.has.bribe) { const rs = WORLD.staffRects ? WORLD.staffRects() : [], seen = {};
      for (const r of rs) { const s = E.staff[r.i]; if (!s) continue; seen[r.i] = 1; const lab = staffTag(R, s); if (lab) chip(k, lab[0], r.x + r.w / 2, Math.max(12, r.y - 10), lab[1]); }
      E.staff.forEach((s, i) => { if (seen[i] || s.out || s.bribed) return; const lab = staffTag(R, s); if (lab) chip(k, `${s.fixed ? '앞' : s.side === 'L' ? '왼쪽' : '오른쪽'} · ${lab[0]}`, s.fixed ? L.W / 2 : s.side === 'L' ? 70 : L.W - 110, s.fixed ? 40 : 128, lab[1]); }); }
    // 3) 안경 화면에 붙는 작은 표시 (그 단계 화면의 자리·글씨에 맞춰)
    if (R.has.blindmap && E.cctv && live) { const c = E.cctv, rate = 2 * Math.PI / tune.cctv_period, a0 = Math.asin(0.28), m = ((c.ph % Math.PI) + Math.PI) % Math.PI, on = c.on || m < a0 || m > Math.PI - a0, soonT = on ? 0 : (Math.PI - a0 - m) / rate; // 12-07 승민: 오른쪽 위에 'CCTV 주시 중'
      const lz = false, show = on || soonT < 1.2; // [t110] 레이저 포인터는 뺐다
      if (show) { const x = A.ccx != null ? A.ccx : W - 40, y = A.ccy != null ? A.ccy : 70, txt = lz ? `CCTV 하얗게 ${Math.ceil(R.act.laser)}` : on ? 'CCTV 주시 중' : 'CCTV 곧', col = lz ? '#9fe0ff' : on ? '#ff5a5a' : '#ffcf5a', blink = on && !lz ? (Math.floor(t * 4) % 2 ? 1 : 0.45) : 1;
        const w = k.TW(txt, 9, 700); b.globalAlpha = 0.55 * blink; k.R(x - w - 27, y - 9, w + 31, 18, '#05060a'); // [t109] 밝은 바닥(흰 시험장)에서도 읽히게 어두운 판
        b.globalAlpha = blink; k.M(txt, x, y, 9, col, 'right', 700); dots(k, PX.cam, x - w - 22, y - 7, 2, col, blink); b.globalAlpha = 1; } }
    if (R.has.candy && R.candyT > 0 && A.sx != null && !(A.st === 'brain' && !live)) { const bob = Math.round(Math.sin(t * 3) * 1), sx = A.sx, sy = A.sy; // 피톤치드 잎: 의심이 식는 동안 의심 칸 옆에 잎이 돋고 작은 알갱이가 위로 날린다
      dots(k, PX.leaf, sx, sy - 8 + bob, 2, '#7dffb0', Math.min(1, R.candyT / 0.3));
      for (let i = 0; i < 3; i++) { const ph = (t * 0.9 + i / 3) % 1; b.globalAlpha = (1 - ph) * 0.85; b.fillStyle = '#c8ffe0'; b.fillRect(Math.round(sx + 4 + i * 4 + Math.sin(t * 3 + i) * 2), Math.round(sy - 10 - ph * 14), 2, 2); } b.globalAlpha = 1; }
    if (R.has.matte && R.matteA > 0.3 && A.sx != null) dots(k, PX.matte, A.sx + (R.has.candy && R.candyT > 0 ? 18 : 0), A.sy - 6, 2, '#e2e6ee', Math.min(1, R.matteA)); // 무광 코팅이 일하는 중
    if (R.tfx && A.cx != null) { const k0 = E.start > 0 ? (R.tfx.c0 = E.clockT || 0, E.start) : -((E.clockT || 0) - (R.tfx.c0 != null ? R.tfx.c0 : -9)); if (k0 < 1.3 && k0 > -0.7) { const a = k0 > 1.0 ? (1.3 - k0) / 0.3 : k0 > 0 ? 1 : Math.max(0, 1 + k0 / 0.7), lift = k0 > 0 ? 0 : -k0 * 10; // 타이머 손목시계: 교시 시작 직전 시계 옆에 +5 가 뜨며 숫자가 올라간다
        b.globalAlpha = a; k.M('+5', A.cx - (A.cw || 40) - 8, A.cy - lift, A.st === 'brain' ? 9 : 11, '#ffd678', 'right', 700); b.globalAlpha = 1; } }
    if (q && R.capQ === q && !E.ai && !E.fb) hudNote(k, R.capWhy === 'low' ? '저전력 · 남은 둘 중 직접' : 'AI 모름 · 남은 둘 중 직접', L.W / 2, 92, INK); // [t110] 검은 띠 대신 안경 화면 글씨 (AI가 렌즈에 띄우는 말)
    if (R.has.badge && live) drawBadge(k, E, t, R, A); // [t110] 반장 배지: 의심 칸 50% 자리
    if (R.has.mark && kpOn(E)) drawCache(k, E, t, R, INK); // [t110] 캐시 메모리 칩: 줄어드는 스캔 막대
    // AI 귀마개: 발소리가 난 쪽 가장자리에 도트 화살표 (가까울수록 진하고 꺾쇠가 더 붙는다). 뒤쪽이면 아래에 '뒤'
    for (const f of R.fs) { const L0 = f.side === 'L', a = Math.min(1, f.a), y = 96, x = L0 ? leftW(E) + 4 : W - 4 - 21, col = '#ffd23f';
      { const pw = 48, ph = f.back ? 40 : 27; b.globalAlpha = 0.55 * a; k.R(L0 ? x - 3 : x + 24 - pw, y - 3, pw, ph, '#05060a'); b.globalAlpha = 1; } // [t109] 노란 책상 위에서도 보이게 어두운 판
      dots(k, PX.arrow, x, y, 3, col, a, !L0); const nC = f.a > 0.8 ? 2 : f.a > 0.5 ? 1 : 0; for (let j = 0; j < nC; j++) dots(k, PX.chev, L0 ? x + 24 + j * 9 : x - 12 - j * 9, y + 3, 3, col, a * (0.7 - j * 0.25), !L0);
      if (f.back) k.M('뒤', x + 10.5, y + 30, 9, col, 'center', 700); }
    if (R.th) { const a = Math.min(1, R.th.t / 0.15, (2.4 - R.th.t) / 0.3); if (a > 0) { b.globalAlpha = a; k.TO(R.th.text, L.W / 2, L.H - 120, 11, '#e6dcff'); b.globalAlpha = 1; } }
    // 4) 왼쪽 끝 장비 버튼 (누르는 장비는 크게 아래에서부터, 늘 켜진 장비는 작게 그 위에). 휴대폰은 왼손 엄지 자리
    const list = R.list.map(id => DEF[id]).filter(Boolean), act = list.filter(isBtn), pas = list.filter(d => !isBtn(d)), x0 = 8;
    if (ITEMUI !== 'old') { const tip = drawBubbles(k, L, E, t, R, act, pas, touch, INK); if (typeof FLK !== 'undefined') FLK.draw(k, L, INK); // [t114] 방울 칸
      if (tip) { const [d, ty] = tip, w = Math.max(k.TW(d.n, 11, 800), k.TW(d.d, 9, 700)) + 16, x = BUB.x + BUB.fs + 26; b.globalAlpha = 0.85; k.R(x, ty - 16, w, 32, '#0a0a0e'); b.globalAlpha = 1; k.T(d.n, x + 8, ty - 7, 11, '#ffffff', 'left', 800); k.T(d.d, x + 8, ty + 8, 9, '#c9c4d8', 'left', 700); }
      return; }
    R.rects = []; let yb = L.H - 14, tip = null;
    for (const d of act) { const sz = 30, y = yb - sz, dn = R.dn[d.id] != null ? t - R.dn[d.id] : 9, x = x0 + (dn >= 0 && dn < 0.35 ? Math.round(Math.sin(dn * 55) * 3 * (1 - dn / 0.35)) : 0), shk = d.id === 'energy' && R.aft.energy > 0 ? Math.round(Math.sin(t * 70)) : 0; // [t110] 못 쓰면 흔들림 · 손 떨림
      const exLeft = EXAM_MAX[d.id] ? EXAM_MAX[d.id] - (R.uses[d.id] || 0) : null, ptLeft = PART_MAX[d.id] ? PART_MAX[d.id] - (R.pu[d.id] || 0) : null, left = exLeft != null ? exLeft : ptLeft;
      const off = left === 0 || R.cd[d.id] > 0 || (d.id === 'energy' && R.aft.energy > 0);
      const on = (d.k === 'toggle' && (d.id === 'persona' ? true : R.tog[d.id])) || R.act[d.id] > 0 || (d.k === 'hold' && holding(d.id)) || (d.id === 'beads' && R.beadsOn) || (d.id === 'elim' && R.er) || (d.id === 'flick' && typeof FLK !== 'undefined' && FLK.wait());
      b.globalAlpha = 0.66; k.R(x - 2, y - 2, sz + 4, sz + 4, '#0a0a0e'); b.globalAlpha = off ? 0.4 : 1; icon(b, d, x + shk, y, sz); b.globalAlpha = 1;
      if (d.id === 'energy' && R.act.energy > 0) { const f = R.act.energy / 4; b.globalAlpha = 0.9; k.R(x + sz - 4, y + sz * (1 - f), 4, sz * f, '#ffe14a'); b.globalAlpha = 1; } // [t110] 에너지 드링크: 남은 4초가 버튼 오른쪽에서 줄어든다
      if (d.id === 'energy' && R.aft.energy > 0) { b.globalAlpha = 0.5; k.R(x, y, sz, sz * R.aft.energy / 3, '#000000'); b.globalAlpha = 1; } // 손 떨림 3초: 버튼이 떨리고 어둡게
      if (d.id === 'cam' && R.camQ) { const f = 1 - R.camQ.t / 8; b.globalAlpha = 0.45; k.R(x, y + sz * (1 - f), sz, sz * f, INK); b.globalAlpha = 1; if (Math.floor(t * 2) % 2) k.disc(x + sz - 5, y + 5, 2, '#e8453e'); } // 카메라: 브로커 풀이가 올 때까지 버튼이 차오른다
      if (d.id === 'cam' && R.camMiss > 0 && Math.floor(t * 8) % 2) k.frame(x - 2, y - 2, sz + 4, sz + 4, '#e8453e', 2);
      if (d.id === 'parry' && R.pfx && R.pfx.ok) { const f = R.pfx.t / 0.9; b.globalAlpha = 1 - f; k.ring(x + sz / 2, y + sz / 2, sz / 2 + 3 + f * 16, INK); k.ring(x + sz / 2, y + sz / 2, sz / 2 + 4 + f * 16, INK); b.globalAlpha = 1; } // [t110] 받아쳤다: 버튼 둘레로도 고리가 퍼진다
      if (R.cd[d.id] > 0) { const f = R.cd[d.id] / (d.id === 'parry' ? 15 : 20); b.globalAlpha = 0.6; k.R(x, y, sz, sz * f, '#000000'); b.globalAlpha = 1; k.TO(String(Math.ceil(R.cd[d.id])), x + sz / 2, y + sz / 2, 11, '#ffffff'); }
      if (on) k.frame(x - 2, y - 2, sz + 4, sz + 4, d.k === 'toggle' && d.id !== 'persona' ? '#3ddc84' : '#ffffff', 2);
      if (R.togT[d.id] > 0 && Math.floor(t * 8) % 2) k.frame(x - 2, y - 2, sz + 4, sz + 4, '#f5cc4a', 2);
      if (R.fl[d.id] > 0) { b.globalAlpha = R.fl[d.id] / 0.3 * 0.7; k.R(x, y, sz, sz, '#ffffff'); b.globalAlpha = 1; }
      if (d.id === 'persona' || (d.k === 'toggle' && R.tog[d.id])) { const lab = d.id === 'persona' ? (R.tog.persona === 'b' ? '대담' : '신중') : 'ON'; k.R(x, y + sz - 9, sz, 9, '#0a0a0e'); k.T(lab, x + sz / 2, y + sz - 4.5, 8, d.id === 'persona' ? '#ffffff' : '#3ddc84', 'center', 800); }
      if (left != null) { k.R(x + sz - 8, y - 4, 11, 11, left > 0 ? '#e8453e' : '#5a6474'); k.T(String(left), x + sz - 2.5, y + 1.5, 8, '#ffffff', 'center', 800); }
      if (!touch && R.key[d.id]) { k.R(x - 3, y + sz - 11, 11, 11, '#1d2433'); k.T(R.key[d.id], x + 2.5, y + sz - 5.5, 8, '#ffffff', 'center', 800); }
      R.rects.push({ id: d.id, x: x - 4, y: y - 3, w: sz + 9, h: sz + 6 });
      if (inR(STATE.hover, x - 4, y - 3, sz + 9, sz + 6)) tip = [d, y + sz / 2];
      yb = y - 6; }
    for (const d of pas) { const sz = 20, y = yb - sz, x = x0 + 5, gone = (d.id === 'ghost' && R.ghostUsed) || (d.id === 'hat' && R.hatOff) || (d.id === 'bribe' && R.bribeFail);
      const bz = d.id === 'ring' && R.buzz > 0 ? Math.sin(t * 90) * 1.5 : 0;
      b.globalAlpha = 0.6; k.R(x - 2, y - 2, sz + 4, sz + 4, '#0a0a0e'); b.globalAlpha = gone ? 0.3 : 0.85; icon(b, d, x + bz, y, sz); b.globalAlpha = 1;
      if (gone) k.line(x, y + sz, x + sz, y, '#e8453e', 2);
      if (d.id === 'inject' && R.injT > 0 && Math.floor(t * 8) % 2) { b.globalAlpha = 0.6; k.R(x, y, sz, sz, '#e8453e'); b.globalAlpha = 1; } // [t110] 숨은 문장이 들켰다
      if (d.id === 'mark' && kpOn(E)) k.frame(x - 2, y - 2, sz + 4, sz + 4, '#8fe8ff', 1);
      if (inR(STATE.hover, x - 2, y - 2, sz + 4, sz + 4)) tip = [d, y + sz / 2];
      yb = y - 5; }
    if (typeof FLK !== 'undefined') FLK.draw(k, L, INK); // [t111 시안] 지우개 옆 세기 막대
    if (tip) { const [d, ty] = tip, w = Math.max(k.TW(d.n, 11, 800), k.TW(d.d, 9, 700)) + 16, x = x0 + 40; b.globalAlpha = 0.85; k.R(x, ty - 16, w, 32, '#0a0a0e'); b.globalAlpha = 1; k.T(d.n, x + 8, ty - 7, 11, '#ffffff', 'left', 800); k.T(d.d, x + 8, ty + 8, 9, '#c9c4d8', 'left', 700); }
  }
  function clockLag(E0) { const R = E0 && E0.it; if (!R || !R.on || !R.tfx || !(E0.start > 0)) return 0; const k0 = E0.start, lag = k0 > 0.95 ? R.timeAdd : Math.max(0, Math.min(R.timeAdd, Math.ceil((k0 - 0.1) / 0.17)));
    if (R.tfx.lag != null && lag < R.tfx.lag && !CHECKED) { try { toneAt(1250 + (R.timeAdd - lag) * 90, 0.035, 'square', 0.05); } catch (_) { } } R.tfx.lag = lag; return lag; } // 타이머 손목시계: 시작 직전 1초 동안 시계가 한 칸씩 +5초까지 올라간다
  // 오답 지우개: 시험지 위에서 지우개가 오답 둘을 차례로 문질러 지운다 (exam-art.js drawPaperTexture0 끝에서 부른다)
  function paperSig(E0) { const R = E0 && E0.it, q = cur(); return R && R.er ? 'er' + Math.floor(R.er.t * 24) : q && q.erased ? 'e' + q.erased.join('') : ''; }
  function paperFx(g, E0, q) {
    if (!q || !q.erased || q.kind === 'essay') return; const R = E0.it, er = R && R.er && R.er.q === q ? R.er.t : 9, bg = E0.T.device === 'tablet' ? '#fbfcfe' : '#f6f2e6', x0 = 128, w = PAPER_W - 170;
    q.erased.forEach((ci, n) => { const y = PAPER_ROW(ci), e = Math.max(0, Math.min(1, (er - n * 0.7) / 0.7)); if (e <= 0) return; const ex = x0 + w * e;
      g.save(); g.globalAlpha = 0.84; g.fillStyle = bg; g.fillRect(x0, y - 56, w * e, 72); // 문질러 흐려진 자리 (글자 자국은 옅게 남는다)
      g.globalAlpha = 0.22; g.strokeStyle = '#8a8676'; g.lineWidth = 3; g.beginPath(); for (let x = x0 + 6; x < ex - 6; x += 22) { g.moveTo(x, y - 40); g.lineTo(x + 14, y - 4); } g.stroke(); // 지운 결
      g.globalAlpha = 0.55; g.fillStyle = '#b8b2a0'; for (let i = 0; i < 9; i++) { const cx = x0 + ((i * 97) % 100) / 100 * w * e, cy = y + 6 + (i * 13) % 14; g.fillRect(cx, cy, 6 + (i % 3) * 3, 4); } // 지우개 똥
      if (e < 1) { g.globalAlpha = 1; g.translate(ex, y - 22); g.rotate(-0.18 + Math.sin(er * 40) * 0.06); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-34, -20, 74, 48); g.fillStyle = '#f4f4f8'; g.fillRect(-38, -26, 76, 48); g.fillStyle = '#4f7fd6'; g.fillRect(-38, -26, 34, 48); g.fillStyle = '#ffffff'; g.fillRect(-30, -18, 16, 4); } // 문지르는 지우개 (반은 파란 종이 띠)
      g.restore(); });
  }
  // ---- 점검용 주소 (?items=ring,tea · ?ishop=ring,tea,flick,loupe · ?ipop=buy:0) ----
  function checkSet(ids, shopIds, pop) { const S = st();
    if (ids) { for (const id of String(ids).split(',')) if (DEF[id] && !S.own.includes(id)) S.own.push(id); S.pack = S.own.filter(id => DEF[id].s > 0); actTrim(S); } // 점검: 칸 수와 상관없이 다 담는다 (액티브는 3개까지)
    if (shopIds) S.shop = String(shopIds).split(',').filter(id => DEF[id]).map(id => ({ id, sold: false }));
    if (pop) { const [kind, i] = String(pop).split(':'); P.pop = { kind, idx: Number(i) || 0, t: -9 }; }
  }

  function owns(id) { return !!G && st().own.includes(id); }
  function give(id) { const S = st(); if (!DEF[id] || S.own.includes(id)) return; S.own.push(id); if (DEF[id].s > 0 && used(S) + DEF[id].s <= cap(S, DEF[id]) && canAct(S, DEF[id])) S.pack.push(id); } // 브로커 택배 (값은 텔레그램에서 냈다)
  return { owns, give, DEFS, DEF, st, has, fresh, use, examStart, afterStart, update, onPhase, follow, stepStaff, k: susK, pulseK, adj, decayK, noScan, scanK, scanEnd, keep, onHold, kpOn, aiAdd, tellAdd, clockK, staffK, holding, onStep,
    save: bustSave, fine, seize, onExamEnd, ptrDown, drawHud, drawCards, drawShopOver, packDraw, bagLabel, openBag, key, popOpen, icon, checkSet, leftW, clockLag, paperFx, paperSig, shieldIns };
})();
