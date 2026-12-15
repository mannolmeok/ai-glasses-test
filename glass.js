// [새 틀 4단계] 처음부터 AI 안경 · 안경 3갈래 5단계 (12-04 승민 승인 표) · 텔레그램 브로커
// · 첫 시험부터 '중고 AI 안경'을 쓰고 시작한다 (예전의 필통 폰 · 지우개 액정 · 단추 카메라 단계는 없다)
// · 관문 8곳(토익 · CPA · MDEET · IELTS · USMLE · 월가 · 은하수능 · 평행우주)을 처음 붙을 때마다 브로커가 텔레그램으로 묻고, 갈래 하나를 한 단계 올린다 (공짜, 되돌릴 수 없음)
// · 4·5단계는 한 갈래만, 그 갈래의 1~3단계를 다 찍어야 열린다. 여덟 번이라 5 + 3 이 최대
// · 브로커는 토익 앞에서 처음 연락해 초소형 단추 카메라(가방 장비, items.js 'cam')를 판다
// · 안경 기본 성능(스캔 속도 · 시험 전용 기능)은 3단계 전까지 쓰던 사다리처럼 시험이 열릴 때마다 저절로 오른다 (내가 정한 임시: 봇으로 깎을 때 줄이거나 뺀다)
// 저장: G.glass = { picks: ['eye' | 'shadow' | 'hand', ...], met, arm }
// ?glass=old 이면 예전 안경 사다리(AI마켓 '안경' 탭에서 사기) 그대로
const GLASS = (() => {
  const ON = new URLSearchParams(location.search).get('glass') !== 'old';
  const GATES = ['toeic', 'cpa', 'mdeet', 'ielts', 'usmle', 'ibank', 'galaxy', 'multi'];
  const BR = ['eye', 'shadow', 'hand'];
  const BN = { eye: '눈 · 스캔', shadow: '스텔스 · 필터', hand: '손 · 교란' }, BC = { eye: '#4fd6ff', shadow: '#b48cff', hand: '#ffb23a' };
  const STEP = {
    eye: [['광각 렌즈', '스캔이 15% 빨라져 · 레이저가 시험지를 훑어'], ['연속 가속', '안 들키고 이어 스캔할수록 더 빨라져'], ['피버 타임', '안 들키고 3번 연속 스캔하면 잠깐 감독관·시계가 느려져'], ['사이드미러', '시험지를 보는 동안 작은 창에 내 뒤가 보여'], ['동시 스캔', '스캔 두 번이면 다음 문제 넷을 한꺼번에 읽어']], // [12-15 스캔 갈래 1~5단계 · 승민 12-14 확정] 능력은 scan-branch.js (이름은 임시)
    shadow: [['인식 필터', '감독관이 볼 때 스캔해도 의심이 천천히 올라'], ['0.5초 필터', '감독관이 나를 보기 시작한 첫 0.5초는 의심이 안 올라'], ['맞춤 필터', '무사히 3번 지나간 감독관은 다음 한 번 의심 0'], ['거리 필터', '멀리 있는 감독관은 의심 0 · 가까운 감독관이 돌아볼 걸 미리 알려 줘'], ['알리바이', '들키면 맞는 변명을 골라 넘어가 · 시험마다 1번']], // [12-15 스텔스 갈래 1~5단계] 능력은 stealth-branch.js
    hand: [['딴청 유도', '감독관이 나를 보는 시간이 15% 짧아져'], ['가짜 낌새', '감독관이 가끔 다른 수험생을 의심해서 그쪽에 머물러'], ['뉴럴링코 신호', '돌아보기 0.5초 전에 알려 주고, 돌아본 시선이 빨리 떠나'], ['유령 수험생', '시험마다 한 번, 감독관 하나가 10초 동안 빈자리를 확인하러 가'], ['제3의 눈', '20초마다 3초씩, 모든 감독관이 동시에 딴 데를 봐']],
  };
  const LINES = [ // 관문마다 브로커의 첫마디
    '중고 안경으론 이제 버거울 겁니다. 어느 쪽으로 손봐 드릴까요?', 'CPA 붙으셨네. 이번엔 어디를 만질까요?', '의대 갈 머리는 아니던데. 안경 덕이죠. 다음 작업 고르세요',
    '해외 물건 들어왔어요. 고르세요', 'USMLE까지. 손님 같은 분 처음 봐요. 어디 손볼까요?', '월가 다녀오셨네요. 이 정도면 안경이 아니라 무기죠',
    '은하수능이라니. 우리 물건도 우주까지 가네요', '마지막 작업이 될지도 모릅니다. 신중하게'];
  const STAFF_HOW = { watch: 1, check: 1, webcam: 1, peek: 1, mole: 1, ear: 1, mind: 1, family: 1, looks: 1 };
  const myU = () => (typeof WORLD !== 'undefined' && WORLD.uwMyU ? WORLD.uwMyU() : 0.5);
  const ti = id => TIERS.findIndex(t => t.id === id);

  // ---- 저장 ----
  let SG = null;
  function st() {
    if (SG === G && G.glass) return G.glass;
    SG = G; const S = G.glass && typeof G.glass === 'object' ? G.glass : (G.glass = {});
    const n = { eye: 0, shadow: 0, hand: 0 }, out = [];
    for (const b of Array.isArray(S.picks) ? S.picks : []) { if (!BR.includes(b)) continue; const L = n[b] + 1; if (L > 5 || (L >= 4 && BR.some(o => o !== b && n[o] >= 4))) continue; n[b] = L; out.push(b); }
    S.picks = out.slice(0, GATES.length); S.met = !!S.met; S.arm = null;
    return S;
  }
  function lv(b) { if (!ON || typeof G === 'undefined' || !G) return 0; return st().picks.filter(x => x === b).length; }
  function gatesDone() { return GATES.filter(id => { const i = ti(id); return i >= 0 && G.cleared[i]; }).length; }
  function pending() { return ON && !!G && gatesDone() > st().picks.length; }
  function meetDue() { const i = ti('toeic'); return ON && !!G && i >= 0 && G.unlocked - 1 >= i; } // 토익이 일정표에 열리면 브로커가 연락한다
  function canPick(b) { const L = lv(b) + 1; if (L > 5) return '다 올렸어요'; if (L >= 4 && BR.some(o => o !== b && lv(o) >= 4)) return '4·5단계는 한 갈래만'; return ''; }
  function badge() { if (!ON || !G) return false; const S = st(); return pending() || (meetDue() && !S.met); }
  function desk() { return ON && !!G && meetDue(); }

  // ---- 안경 단계 → 예전 장비 칸 (game.js syncGear 가 부른다) ----
  function sync(g) {
    const cap = id => { const d = gearDef(id); return d && d.at ? d.at.filter(t => G.unlocked - 1 >= t).length : 0; }; // 그 줄의 제품이 지금까지 몇 개 입고됐나 (= 예전에 다 샀을 때의 단계)
    const L = Math.max(3, cap('lens')), A = cap('aux'), C = cap('cover'), e = lv('eye'), s = lv('shadow'), h = lv('hand');
    Object.assign(g, { lens: L, aux: A, cover: C, thirdeye: L >= 8 ? 2 : 0, clone: L >= 9 ? 3 : 0, eyedrop: L >= 6 ? 2 : 0,
      watch: 0, predict: h >= 3 ? 4 : 0, earbud: A >= 7 ? 4 : A >= 5 ? 3 : A >= 3 ? 1 : 0, candle: A >= 10 ? 2 : A >= 9 ? 1 : 0, floaty: A >= 8 ? 1 : 0,
      stealth: 0, autooff: 0, cctvjam: 0, jammer: 0, deepcam: C >= 5 ? 2 : 0, gazefix: C >= 5 ? 2 : 0, glasscase: C >= 6 ? 2 : 0, screenfilm: C >= 6 ? 2 : 0, calccover: C >= 6 ? 2 : 0, humanmod: C >= 8 ? 2 : 0, offbeat: C >= 9 ? 2 : 0,
      bot: 0, coach: 0, wide: 0, autoscan: 0, taste: 0 }); // [12-15] 예전 눈 4단계 '한 번에 두 문제'(wide)는 새 5단계 동시 스캔으로 바뀜
    // 안경 화면 · 모양은 가장 많이 올린 갈래를 따른다 (같으면 나중에 고른 쪽)
    const S = st(); let top = null, tl = 0; S.picks.forEach(b => { const n = lv(b); if (n >= tl) { top = b; tl = n; } });
    let stage = 'used', shape = 'thick', word = 'AI 안경';
    if (top === 'eye' && tl >= 3) { stage = 'chrono'; shape = 'thick'; word = 'AI 안경'; } // [12-15 스캔 갈래] 3단계부터 안경 화면이 통째로 '광속 크로노' (scan-branch.js) · 1·2단계는 지금 AI 안경 화면 그대로 (예전: 2 시제품 · 3 정찰 렌즈 · 4~5 겹눈 고글)
    else if (top === 'shadow' && tl >= 3) { stage = 'stealth'; shape = 'contact'; word = 'AI 안경'; } // [12-15 스텔스 갈래] 3단계부터 틀 없는 알약 화면 (stealth-branch.js). shape 'contact' = 테를 안 그림. 안경은 쓰고 있다 → 안경을 보는 검사(가오카오 물 검사)는 더는 저절로 통과하지 않는다
    else if (top === 'hand' && tl >= 3) { stage = 'brain'; shape = null; word = tl >= 5 ? '제3의 눈' : '뉴럴링코'; }
    Object.assign(g, { lstage: stage, lshape: shape, lword: word });
  }
  function glassOn(g) { return !g.lstage || !['contact', 'brain'].includes(g.lstage); } // 얼굴에 안경이 있나 (콘택트렌즈 · 뉴럴링코면 없다)

  // ---- 시험 중 ----
  let X = null; // 이번 시험의 갈래 상태 (저장 안 함)
  function examStart(title) { // 타이틀 뒤에서 도는 시험에는 안 켠다
    if (!ON || title) { X = null; return; }
    X = { e: lv('eye'), s: lv('shadow'), h: lv('hand'), fakeT: 22, ghost: false, third: 0, thirdOn: 0, eye5: false, q: [] };
  }
  function afterStart(E0) {
    if (!X) return;
    // [12-15] 예전 눈 5단계 '사진 기억'(시작할 때 처음 세 문제를 미리 읽음)은 뺐다 → 새 5단계 동시 스캔 (scan-branch.js)
    const names = BR.filter(b => X[b[0]] > 0).map(b => `${BN[b].split(' · ')[1]} ${X[b[0]]}`);
    if (names.length) X.q.push([`안경 · ${names.join(' · ')}`, BC[BR.find(b => X[b[0]] > 0)]]);
  }
  const say = (t, c) => { if (X) X.q.push([t, c]); };
  const freeStaff = (ok) => E.staff.filter(s => !s.fixed && !s.out && !s.bossCtl && !(s.blink > 0) && s.type !== 'webcam' && !s.help && !s.check && !s.peek && ok.includes(s.phase));
  function sendAway(s, stay, far) { const T = E.T, my = myU(); let u = clamp(s.u + (rng() < 0.5 ? -1 : 1) * (0.25 + rng() * 0.3), 0.08, 0.92); if (far && Math.abs(u - my) < 0.2) u = clamp(my + (u < my ? -0.3 : 0.3), 0.08, 0.92);
    s.help = { u0: s.u, u, k: 0, go: Math.max(0.5, Math.abs(u - s.u) / Math.max(0.05, T.speed * tune.proctor_speed * 1.6)), stay }; s.phase = 'help'; s.t = 0; }
  function update(dt) {
    if (!X || !E) return;
    if (X.q.length && typeof flash === 'function') { const [t, c] = X.q.shift(); flash(t, c); }
    const live = !(E.start > 0) && !(E.breakT > 0) && !E.finalQ && !E.caught && !E.over;
    if (!live) return;
    if (E.boss) return;
    if (X.h >= 2) { X.fakeT -= dt; if (X.fakeT <= 0) { X.fakeT = 18 + rng() * 12; // 가짜 낌새: 감독관 하나가 다른 수험생 쪽으로 가서 머문다
      if (rng() < 0.6) { const c = freeStaff(['stand', 'walk']); if (c.length) { const s = c[Math.floor(rng() * c.length)]; sendAway(s, 3.5, true); say(`가짜 낌새 · ${s.name}이 다른 수험생을 의심한다`, BC.hand); } } } }
    if (X.h >= 4 && !X.ghost && E.sus >= 0.5) { const c = freeStaff(['stand', 'walk', 'watch', 'tell']); // 유령 수험생: 의심이 반을 넘는 첫 순간, 감독관 하나가 빈자리를 확인하러 간다 (시험마다 한 번)
      if (c.length) { const my = myU(), s = c.sort((a, b) => Math.abs(a.u - my) - Math.abs(b.u - my))[0]; sendAway(s, 10, true); s.away = true; X.ghost = true; say(`유령 수험생 · ${s.name}이 빈자리를 확인하러 갔다 (10초)`, BC.hand); } }
    if (X.h >= 5) { X.third += dt; if (X.thirdOn > 0) X.thirdOn -= dt; // 제3의 눈: 20초마다 3초씩 모두 딴 데를 본다
      const ok3 = s => !s.fixed && !s.out && !s.bossCtl && s.type !== 'webcam';
      if (X.third >= 20) { X.third = 0; X.thirdOn = 3; say('제3의 눈 · 3초 동안 모두 딴 데를 본다', BC.hand);
        for (const s of E.staff) if (ok3(s) && (s.phase === 'stand' || s.phase === 'walk') && s.dur - s.t < 3.3) { s.dur = s.t + 3.3; s.pre = null; } } // 서 있거나 걷던 감독관은 창이 끝날 때까지 그대로
      if (X.thirdOn > 0) for (const s of E.staff) if (ok3(s) && (s.phase === 'watch' || s.phase === 'tell')) { setPhase(s, 'stand', X.thirdOn + 0.3); s.away = true; } } // 보던 감독관은 딴 데로 (창 안에 다시 돌아보려 해도)
  }
  function onPhase(s, ph) { if (X && X.s >= 1 && typeof STEALTH !== 'undefined') STEALTH.onPhase(s, ph); if (!X || ph !== 'watch' || s.fixed || s.bossCtl) return; let k = 1; if (X.h >= 1) k *= 0.85; if (X.h >= 3) k *= 0.8; if (k < 1) s.dur *= k; } // 딴청 유도 · 뉴럴링코 신호: 나를 보는 시간이 짧아진다
  function k(how, by) { // 의심이 오르는 몫 (game.js threat 의 add)
    if (!X) return 1; let m = 1; const staff = !!by && STAFF_HOW[how];
    if (X.h >= 5 && X.thirdOn > 0 && staff) return 0;
    if (X.s >= 1 && typeof STEALTH !== 'undefined') m *= STEALTH.k(how, by); // [12-15 스텔스 갈래] 감독관 눈으로 오르는 의심만. 예전 그림자 능력(25%↓ · 처음 1초 · CCTV·드론·전파)은 뺐다
    return m;
  }
  function adj(r, idle) { return [r, idle]; } // [12-15] 예전 '뿔테형 시제품'(25% 덜 오름)은 뺐다
  function pulseK() { return 1; } // [12-15] 전파·CCTV·드론은 스텔스로 안 막는다
  function cctvOff() { return false; }
  // [12-15 스캔 갈래 1~5단계] 스캔 속도는 scan-branch.js 가 정한다 (1단계 +15% · 2단계부터 연속 가속). 예전 2단계 긴 지문 · 3단계 반쯤 숙여도 스캔 · 20%에서 시작은 뺐다
  function scanK() { return X && typeof SCAN !== 'undefined' ? SCAN.scanK() : 1; }
  function longK(v) { return v; }
  function paperMin() { return 1; }
  function scanFloor() { return 0; }
  function shadowLv() { return X ? X.s : 0; } // 이번 시험에서 켜진 스텔스 갈래 단계
  function eyeLv() { return X ? X.e : 0; } // 이번 시험에서 켜진 눈 갈래 단계 (타이틀 뒤 시험은 0)
  function drawHud(k2, L, E0, now) {
    if (!X || !E0 || E0.caught) return;
    if (X.h >= 5 && X.thirdOn > 0) { const t = `제3의 눈 · 모두 딴 데 보는 중 ${X.thirdOn.toFixed(1)}초`, w = k2.TW(t, 10, 800) + 12; k2.b.globalAlpha = 0.86; k2.R(L.W / 2 - w / 2, 66, w, 16, '#8a5a10'); k2.b.globalAlpha = 1; k2.T(t, L.W / 2, 74, 10, '#ffffff', 'center', 800); } // items.js 칩과 같은 모양
  }

  // ---- 텔레그램: 브로커 (hub-ui.js drawTg 가 부른다) ----
  function drawTg(k2, api) { // api: { bubble(text, mine), btn(x, y, w, h, label, key, o), LW, LH, now } → 그렸으면 true
    if (!ON || !G) return false; const S = st(), { bubble, LW, LH } = api, { R, T } = k2;
    if (!meetDue()) return false;
    if (!S.met) { S.met = true; save(); }
    const camOwn = ITEMS.owns('cam'), camSold = !!G.flags.camBuy;
    if (pending()) {
      const n = S.picks.length; T('의문의 조력자', 12, 30, 10, '#5eb5f7', 'left', 800);
      api.setBy(42); bubble(LINES[n] || LINES[LINES.length - 1], false);
      const y0 = api.getBy() + 2, cw = (LW - 28) / 3, ch = 108;
      BR.forEach((b, i) => { const L = lv(b) + 1, why = canPick(b), x = 10 + i * (cw + 4), arm = S.arm === b, hot = !why && api.hot(x, y0, cw, ch);
        R(x, y0, cw, ch, why ? '#141c26' : arm ? '#1f3a52' : hot ? '#1a2f44' : '#182533'); k2.frame(x, y0, cw, ch, why ? '#2a3442' : arm ? '#ffffff' : BC[b], arm ? 2 : 1);
        R(x + 6, y0 + 6, k2.TW(BN[b], 9, 800) + 10, 14, why ? '#2a3442' : BC[b]); T(BN[b], x + 11, y0 + 13, 9, '#0e1621', 'left', 800);
        if (L <= 5) { const [nm, ef] = STEP[b][L - 1]; T(`${L}단계`, x + cw - 6, y0 + 13, 9, why ? '#4a5a6a' : '#9fc4e0', 'right', 800);
          api.wrap(nm, cw - 12, 12).slice(0, 2).forEach((ln, j) => T(ln, x + 6, y0 + 32 + j * 14, 12, why ? '#4a5a6a' : '#ffffff', 'left', 800));
          api.wrap(ef, cw - 12, 9).slice(0, 3).forEach((ln, j) => T(ln, x + 6, y0 + 62 + j * 11, 9, why ? '#4a5a6a' : '#b8cfe0', 'left', 700)); }
        T(why || (arm ? '한 번 더 누르면 설치' : '이걸로'), x + cw / 2, y0 + ch - 10, 10, why ? '#6d7f8f' : arm ? '#ffffff' : BC[b], 'center', 800);
        if (!why) api.push({ x, y: y0, w: cw, h: ch, key: 'gpick:' + b }); });
      T(`고른 건 되돌릴 수 없어요 · 남은 고르기 ${GATES.length - n}번 · 4·5단계는 한 갈래만`, LW / 2, y0 + ch + 12, 9, '#8aa4bc', 'center', 700);
      return true;
    }
    T('의문의 조력자', 12, 30, 10, '#5eb5f7', 'left', 800); api.setBy(42);
    const last = S.picks.length ? S.picks[S.picks.length - 1] : null;
    if (!camSold) {
      bubble('초소형 카메라 찾으시죠? 한국은 다 품절이라던데', false); bubble('재고 있어요?', true);
      bubble(`해외 창고에 딱 남았음. ${crWon(camCost())}, 선입금`, false);
      const ok = G.cr >= camCost(); T('초소형 단추 카메라 · 사진 1장, 8초 뒤 브로커 풀이 · 가방 1칸', 12, LH - 78, 10, '#9fc4e0', 'left', 800);
      api.btn(LW - 10 - 220, LH - 62, 220, 26, ok ? `입금하기 · 크레딧 ${camCost()}` : `크레딧 ${camCost() - G.cr} 모자람`, ok ? 'gcam' : null, { off: !ok, bg: '#2b5278', col: '#5eb5f7', fg: '#ffffff', size: 13 });
      return true;
    }
    if (last) { const L = lv(last), [nm, ef] = STEP[last][L - 1]; bubble('이걸로 해 주세요', true); bubble('작업 끝. 안경에 올려 뒀어요. 다음 관문 붙으면 또 연락하죠', false); T(`받은 것: ${nm} · ${ef}`, 12, LH - 50, 10, '#8fd8a8', 'left', 800); return true; }
    bubble('입금했어요', true); bubble('확인. 택배 보냄. 우린 모르는 사이. 토익 붙으면 안경 손봐 드릴게요', false);
    T(camOwn ? '받은 것: 초소형 단추 카메라 (가방에 넣어 가세요)' : '받은 것: 초소형 단추 카메라', 12, LH - 50, 10, '#8fd8a8', 'left', 800);
    return true;
  }
  function camCost() { return 3; }
  function key(a, b) { // hub 키 (game.js hubKey 가 먼저 부른다)
    if (!ON) return false; const S = st();
    if (a === 'gpick') { if (!pending() || canPick(b)) { sfx.no(); return true; }
      if (S.arm !== b) { S.arm = b; sfx.flip(); return true; }
      S.picks.push(b); S.arm = null; syncGear(); const L = lv(b), [nm] = STEP[b][L - 1]; addNews('reg', `텔레그램: 안경에 '${nm}' 설치 (${BN[b]} ${L}단계)`); sfx.buy(); save(); return true; }
    if (a === 'gcam') { if (G.flags.camBuy || G.cr < camCost()) { sfx.no(); return true; } G.cr -= camCost(); G.flags.camBuy = true; ITEMS.give('cam'); sfx.buy(); addNews('reg', '텔레그램: 초소형 단추 카메라 입금 · 택배가 온다'); save(); return true; }
    return false;
  }
  function onPass(i, out) { // 처음 합격했을 때 (game.js unlockNews)
    if (!ON) return; const id = TIERS[i] && TIERS[i].id;
    if (GATES.includes(id) && pending()) { addNews('reg', '텔레그램: 브로커가 안경을 손봐 주겠다고 한다'); out.push('안경 업그레이드 (텔레그램)'); }
    if (TIERS[i + 1] && TIERS[i + 1].id === 'toeic' && !st().met) { addNews('reg', '텔레그램: 모르는 사람에게서 메시지가 왔다'); out.push('텔레그램 새 메시지'); }
  }

  // ---- AI마켓 '안경' 탭: 지금 안경과 갈래 표 ----
  function drawTab(k2, api) { // api: { LW, LH, push(rect), hot(x, y, w, h) }
    const { R, T } = k2, { LW } = api, S = st(), top = 58, cw = (LW - 20) / 3, rh = 20, g = G.gear;
    T(`지금 안경 · ${g.lword || 'AI 안경'}`, 10, top + 4, 13, '#12161f', 'left', 800);
    if (pending()) { const bw = 132, bx = LW - 8 - bw, by = top - 5; R(bx, by, bw, 18, api.hot(bx, by, bw, 18) ? '#3a8fd0' : '#2aa3e0'); T('텔레그램에서 고르기', bx + bw / 2, by + 9, 11, '#ffffff', 'center', 800); api.push({ x: bx, y: by, w: bw, h: 18, key: 'app:tg' }); }
    else T(`고른 ${S.picks.length} / ${GATES.length}`, LW - 10, top + 4, 11, '#5a6474', 'right', 800);
    BR.forEach((b, i) => { const x = 8 + i * (cw + 2), n = lv(b), y0 = top + 16;
      R(x, y0, cw, 14, BC[b]); T(`${BN[b]} · ${n}단계`, x + cw / 2, y0 + 7, 9, '#0e1621', 'center', 800);
      STEP[b].forEach(([nm], j) => { const y = y0 + 16 + j * rh, got = j < n, next = j === n && !canPick(b);
        R(x, y, cw, rh - 2, got ? '#ffffff' : '#e9ecf2'); k2.frame(x, y, cw, rh - 2, got ? BC[b] : next ? '#7a8494' : '#d0d5de', got ? 2 : 1);
        T(`${j + 1}`, x + 8, y + (rh - 2) / 2, 9, got ? BC[b] : '#9aa3b2', 'center', 800);
        const fs = k2.TW(nm, 10, 800) > cw - 22 ? 9 : 10; T(nm, x + 16, y + (rh - 2) / 2, fs, got ? '#12161f' : j >= 3 ? '#a0a8b6' : '#5a6474', 'left', got ? 800 : 700); }); });
    const nx = GATES.find(id => { const j = ti(id); return j >= 0 && !G.cleared[j]; });
    const msg = pending() ? '관문을 붙었어요 · 텔레그램에서 갈래 하나를 골라요' : nx ? `다음 고르기: ${TIERS[ti(nx)].name} 합격 뒤 · 4·5단계는 한 갈래만` : '여덟 번 다 골랐어요';
    T(msg, LW / 2, top + 16 + 16 + 5 * rh + 6, 10, pending() ? '#e8453e' : '#5a6474', 'center', 800);
  }

  function checkSet(picks, met) { // 점검: ?gpick=eye,eye,shadow (관문을 안 붙어도 그대로 넣는다) · ?gmet=1 (브로커를 만나고 카메라를 산 뒤)
    const S = st(); if (picks) { S.picks = String(picks).split(',').filter(b => BR.includes(b)); SG = null; st(); }
    if (met) { S.met = true; G.flags.camBuy = true; } syncGear(); }

  return { checkSet, ON, GATES, BR, BN, BC, STEP, st, lv, pending, badge, desk, meetDue, canPick, sync, glassOn, examStart, afterStart, update, onPhase, k, adj, pulseK, cctvOff, scanK, longK, paperMin, scanFloor, eyeLv, shadowLv, drawHud, drawTg, key, onPass, drawTab };
})();
