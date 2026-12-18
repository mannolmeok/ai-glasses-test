// stealth-branch.js — [스텔스(예전 '그림자 · 숨김') 갈래 1~5단계] 12-15 게임에 넣음
//   단계 = 안경 갈래에서 고른 '스텔스' 수 (glass.js 의 'shadow'). 1~4단계는 늘 켜진 능력이라 새 버튼이 없고, 5단계만 변명 셋 중 하나를 톡(또는 1·2·3 키) 고른다.
//     1 인식 필터: 감독관 눈으로 오르는 의심이 느리다
//     2 0.5초 필터: 감독관이 나를 보기 시작한 첫 0.5초는 의심이 안 오른다
//     3 맞춤 필터: 같은 감독관이 나를 봤는데 의심이 안 오르고 지나간 게 3번 쌓이면, 그 감독관이 다음에 볼 때 한 번은 스캔해도 의심 0
//     4 거리 필터 + 예고: 멀리 있는 감독관 눈은 늘 의심 0 · 가까운 감독관이 돌아보려 하면 미리 알려 준다
//     5 알리바이: 말로 묻는 감독관(사람 · 외계인 · 로봇 · 저승사자 · 염라대왕)에게 적발되면 변명 셋. 하던 일에 맞는 말을 고르면 시험이 이어진다 (시험마다 1번)
//   화면: 1·2단계는 지금 초록 중고 안경 화면 그대로 + 작은 표시. 스텔스가 주 갈래(glass.js sync)이고 3단계부터는 안경 화면이 통째로 바뀐다(hudStage 'stealth':
//     틀 없음 · 글자마다 알약 칸 · 하늘색 점 말풍선 · 아래 알약 줄). 필터가 걸린 감독관은 3D 모델 자체가 푸른 홀로그램이 된다(재질을 덧씌움).
//   보스전에서는 1~5단계 모두 끈다. CCTV·드론·전파·웹캠 같은 기계는 스텔스가 못 막는다.
//   숫자는 모두 임시값 — 아래 V 한 곳. 점검: STEALTH.state() · STEALTH.err
const STEALTH = (() => {
  // ---------- 임시값 (여기만 바꾸면 된다) ----------
  const V = {
    l1: 0.5,          // 1단계: 감독관 눈(주시·낌새)으로 오르는 의심에 곱하는 값 (0.5 = 절반 빠르기)
    half: 0.5,        // 2단계: 보기 시작한 처음 몇 초는 의심 0
    need: 3,          // 3단계: 무사히 지나간 주시 몇 번이면 맞춤 필터
    far: 3.2,         // 4단계: 이 거리(m)보다 멀면 거리 필터 — 내 눈에서 감독관 자리까지, 3D 화면에 보이는 실제 자리로 잰다
    noFar: ['염라대왕'], //   거리 필터를 안 받는 감독관 이름 (늘 7.6m 자리라 받으면 그 시험 내내 아무것도 안 하게 된다. 1~3단계 필터는 받는다)
    ask: 5,           // 5단계: 변명을 고르는 시간 (초)
    after: 0.35,      //   변명이 통한 뒤 남는 의심 (35%)
    uses: 1,          //   시험마다 몇 번
    come: [0.45, 1.3], //  감독관이 책상 앞까지 오는 시간 (가까울 때 ~ 멀 때, 초)
    desat: 0.42,      //   추궁 동안 3D 색 빼기 (0 그대로 · 1 흑백). 어둡게는 하지 않는다
    see: 0.12,        //   추궁 때 고개를 얼마나 드나: 0 시험지만 · 0.12 시험지 전부 + 감독관 허리·짚은 손 · 1 감독관 얼굴까지(시험지가 작아진다)
    cam: { dy: 0.3, dz: 0.16, pitch: -0.63, fov: 59, yaw: 0, sx: 0.06, sz: 0.02, lean: 0.11, eyeY: 46, upMax: 0.15 }, //   see 가 1 일 때의 고개: 눈 위로 · 뒤로(m) · 숙인 각 · 화각 · 옆 각, 감독관이 서는 자리(내 책상 가운데에서 옆 · 앞 m)
    hand: [0.275, 0.8, -0.28], //  감독관이 짚는 책상 자리 (내 책상 가운데에서 옆 · 높이 · 앞, m)
    winFps: 15,       // 감독관 창 그림이 바뀌는 횟수 (초당)
    winD: 2.85,       // 감독관 창: 얼굴에서 카메라까지 (머리 높이의 몇 배 — 작을수록 얼굴이 크다)
    winLit: { afterlife: 2.3, gods: 1.7, sea: 1.25 }, // 어두운 시험장: 감독관 창 홀로그램의 얼굴 밝기 배수 (다른 시험은 1. 얼굴 밝은 쪽 밝기를 재서 맞춤: 보통 0.43~0.57 · 저승 0.2 · 신들 0.3 · 용궁 0.37)
    up: 0.2, down: 0.28, // 홀로그램이 걸리는 · 풀리는 시간 (초)
    drain: 0.22,      // 스캔 채움(아래 바 · 시험지 글씨 칠): 손을 떼 끊기면 가득 찬 만큼이 빠지는 시간 (초)
    keep: 0.12, gone: 0.45, //   다 읽으면 가득 찬 채로 잠깐 · 그다음 옅어지며 빠지는 시간 (초)
    say: 1,           //   필터가 걸린 채 다 읽어도 이만큼은 필터 이름 대신 '다 읽었어요' (초)
  };
  const W = 640, H = 360, TAU = Math.PI * 2, DOT = '"Galmuri11"';
  const WH = '#f4f7f6', SKY = '#7fd0ff', ICE = '#d9f2ff', GRN = '#74ff8e', RED = '#ff6a5e', AMB = '#ffcf5a';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const back = t => { t = clamp(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const err = []; const oops = (w, e) => { const m = w + ': ' + String(e && e.message || e); if (err.length < 12 && !err.includes(m)) err.push(m); };
  const beep = (f, d, v, del, ty) => { try { if (typeof toneAt === 'function') toneAt(f, d, ty || 'sine', v, del || 0); } catch (_) { } };

  // ---------- 이번 시험의 상태 (저장 안 함) ----------
  let S = { E: null };
  function fresh() {
    S = { E, lv: typeof GLASS !== 'undefined' && GLASS.shadowLv ? GLASS.shadowLv() : 0, t: 0, rec: new Map(), an: {}, dt0: null, ht: null, used: 0, A: null, win: { i: -1, s: null, a: 0, since: 0 }, act: { mark: 99, up: 99, side: 99, flick: 99, hold: 0 }, works: 0, fitUsed: 0, alOk: 0, alNo: 0, half: 0, farN: 0 };
  }
  const cur = () => { if (typeof E === 'undefined' || !E) return false; if (S.E !== E) fresh(); return true; };
  const ab = n => S.lv >= n && !E.boss; // 보스전에서는 갈래 능력을 쓰지 않는다
  const theme = () => typeof hudStage === 'function' && hudStage(E) === 'stealth';
  const eyes = s => !!s && s.type !== 'webcam' && s.type !== 'omega'; // 눈으로 보는 감독관만 (원격 웹캠은 기계)
  function rec(s) { let r = S.rec.get(s); if (!r) { r = { n: 0, ready: false, on: false, dirty: false, ph: null, half: 0, gain: 99, fit: 99, d: null, far: false, u: null }; S.rec.set(s, r); } return r; }
  // 감독관까지의 실제 거리(m): 3D 가 감독관을 세우는 바로 그 함수로 잰다 → 화면에 보이는 자리와 판정이 어긋나지 않는다
  //   (자리에 앉은 감독관의 s.u 는 시험마다 아무 값이나 들어가 있어서 쓰지 않는다)
  function dist(s) { const i = E.staff.indexOf(s); if (i < 0 || typeof WORLD === 'undefined' || !WORLD.staffAt) return null; try { const p = WORLD.staffAt(s, i, E); return p ? p.d : null; } catch (e) { oops('dist', e); return null; } }
  const isFar = s => { if (V.noFar.includes(s.name)) return false; const d = dist(s); return d != null && d > V.far; };
  const nearT = s => { const d = dist(s); return d != null && d > V.far ? '보고 있어요 · 조심' : '가까워요 · 조심'; }; // 멀리 앉은 염라대왕에게 '가까워요'라고 하지 않는다
  const farOn = s => S.lv >= 4 && isFar(s); // 4단계 거리 필터가 걸린 감독관
  const seeT = s => s.t + (rec(s).wt || 0), halfOn = s => S.lv >= 2 && s.phase === 'watch' && seeT(s) < V.half; // 나를 본 시간 (wt: 보는 중에 다시 보기 시작하면 앞에 본 시간을 이어 센다) · 2단계 0.5초 필터가 걸려 있나
  const looking = s => eyes(s) && !s.out && !(s.blink > 0) && !s.blocked && !s.asleep && s.phase === 'watch';
  const soon = s => ab(4) && eyes(s) && !s.out && !(s.blink > 0) && !s.asleep && (s.phase === 'tell' || (s.pre === true && (s.phase === 'stand' || s.phase === 'walk'))) && !isFar(s);
  const warnOff = () => typeof BOON !== 'undefined' && BOON.warnOff(); // 뉴럴링코 베타: 경고 표시를 다 감춘다

  // ---------- 규칙: 감독관 눈으로 오르는 의심의 몫 (glass.js k 가 부른다) ----------
  function k(how, by) {
    if (!cur() || S.lv < 1 || E.boss || E.dead || how !== 'watch' || !by || !eyes(by)) return 1; // E.dead: 번개·모래폭풍으로 안경이 꺼지면 필터도 쉰다
    if (E.hz && E.hz.kind === 'watch' && E.hz.phase === 'on' && by === E.staff[0] && by.phase !== 'watch' && by.phase !== 'tell') return 1; // 꿈속 시험의 '모두가 본다' 는 감독관 눈이 아니다
    if (farOn(by)) return 0;
    const r = rec(by), see = by.phase === 'watch';
    if (S.lv >= 3 && r.ready && (see || by.phase === 'tell')) return 0;
    if (halfOn(by)) return 0;
    return V.l1;
  }
  function press(s) { // 면접에서 나를 보는 중에 블록을 누름 (game.js): 의심이 한 번에 오르는 몫에도 같은 필터를 건다. 걸렸으면 '무사히' 가 아니고, 맞춤 필터가 막았으면 쓴 것으로 친다
    if (!cur() || S.lv < 1 || E.boss || !s || !eyes(s)) return 1; const v = k('watch', s), r = rec(s);
    if (v > 0) r.dirty = true; else if (S.lv >= 3 && r.ready && s.phase === 'watch' && !farOn(s)) useFit(r); return v;
  }
  function useFit(r) { if (r.on) return; r.on = true; r.fit = 0; beep(1180, 0.09, 0.05); beep(1560, 0.12, 0.045, 0.07); }
  function onPhase(s, ph) { // setPhase 마다 (glass.js onPhase)
    if (!cur() || S.lv < 1 || E.boss || !eyes(s)) return; const r = rec(s);
    if (r.ph === 'watch' && ph === 'watch') { r.wt = r.lt || 0; return; } // 보는 중에 다시 보기 시작함(텔레파시 소음 · 용궁 허우적거림): 한 번 본 것으로 이어 센다
    if (r.ph === 'watch') endWatch(s, r);
    r.ph = ph; r.wt = 0; if (ph === 'watch') { r.dirty = !!r.td; r.half = 0; r.on = false; } if (ph !== 'tell') r.td = false; // 낌새 동안 이미 의심이 올랐으면(td) 이번은 '무사히' 가 아니다
  }
  function endWatch(s, r) { // 나를 보던 눈이 떠났다: 의심이 안 올랐으면 한 칸
    if (S.lv < 3) return;
    if (r.on) { r.on = false; r.ready = false; r.n = 0; r.fit = 0; S.fitUsed++; beep(520, 0.12, 0.05); return; } // 맞춤 필터를 썼다
    if (r.dirty || r.ready || E.caught || E.start > 0 || E.breakT > 0) return;
    r.n = Math.min(V.need, r.n + 1); r.gain = 0; beep(880 + r.n * 110, 0.07, 0.05);
    if (r.n >= V.need) { r.ready = true; beep(1480, 0.14, 0.05, 0.08); }
  }
  function post(dt) { // game.js: 시험 중 매 프레임 (의심을 다 정한 뒤)
    try {
      if (!cur() || S.lv < 1) return; S.t += dt;
      const a = S.act; for (const z of ['mark', 'up', 'side', 'flick']) a[z] += dt; a.hold = E.holding ? a.hold + dt : 0;
      if (E.fb) a.mark = 0; if (E.view === 'front') a.up = 0; if (E.view === 'left' || E.view === 'right') a.side = 0; if (typeof FLK !== 'undefined' && FLK.busy && FLK.busy()) a.flick = 0;
      if (E.boss) return;
      const live = !(E.start > 0) && !(E.breakT > 0) && !E.caught && !E.over, mind = E.T.mech.includes('telepathy') && E.ai && !E.fb, act = live && (E.holding || E.lcOn || !!(E.stk && E.stk.on)) && !E.sheetUp, risky = act || live && mind && !E.sheetUp; // mind: 텔레파시 시험에서 답을 떠올리고 있음 (감독관이 보는 중일 때만 읽힌다. 낌새 동안은 의심이 안 오른다)
      for (const s of E.staff) { if (!eyes(s)) continue; const r = rec(s); r.gain += dt; r.fit += dt; if (r.ph == null) r.ph = s.phase;
        if (s.phase === 'tell' && act && E.rising && !s.out && !(s.blink > 0) && !s.blocked && !s.asleep && !s.bribed && k('watch', s) > 0) r.td = true; // 낌새 동안 의심이 정말 올랐을 때만
        if (s.phase !== 'watch' || s.out) { r.lt = 0; continue; } r.lt = (r.wt || 0) + s.t;
        const f = farOn(s), h = halfOn(s);
        if (risky) { if (E.dead) r.dirty = true; else if (f) S.farN += dt; else if (S.lv >= 3 && r.ready) useFit(r); else if (h) { S.half += dt; r.half = 1; } else r.dirty = true; } }
    } catch (e) { oops('post', e); }
  }

  // ---------- 5단계 알리바이 ----------
  //   적발마다 감독관이 말로 추궁하는 상황인지 본다. CCTV·드론·전파·전수 스캔·웹캠·이름 부르기·책상 밑·앞자리 비밀 감독관은 추궁이 없다 → 그대로 적발
  const TALKERS = new Set(['homeroom', 'dean', 'suneung', 'agent', 'ta', 'prof', 'teacher', 'cnproctor', 'don', 'don2', 'judge', 'alien', 'robot', 'reaper', 'yeomra']); // 말로 묻는 감독관 (은행가는 보스전, 홀로그램·Ω·웹캠은 빠짐)
  // 하던 일(게임이 실제로 잰 것) → 안경이 짚는 단서(clue) · 그 단서에 맞는 변명(ok) · 같이 내는 틀린 변명(no). at: 단서를 짚는 자리
  //   틀린 변명은 단서마다 손으로 골랐다: 골라도 억울하지 않게 '그 단서와 앞뒤가 안 맞는 말'만. 새 말을 넣을 땐 그 줄의 단서에 대고 소리 내어 읽어 볼 것
  const ACTS = {
    scan: { clue: '연필 쥔 손만 들여다봤어요', at: 'hand', ok: ['연필심이 부러졌어요', '손에 쥐가 났어요'], no: ['벽시계를 봤어요', '떨어진 지우개를 봤어요', '옆에서 소리가 났어요', '문제를 다시 읽었어요'] },
    stare: { clue: '한 문제만 오래 봤어요', at: 'paper', ok: ['문제를 다시 읽었어요', '헷갈려서 계속 봤어요'], no: ['벽시계를 봤어요', '떨어진 지우개를 봤어요', '옆에서 소리가 났어요', '지우개를 놓쳤어요'] },
    mark: { clue: '방금 적은 답만 봤어요', at: 'paper', ok: ['밀려 썼나 확인했어요', '답 번호를 다시 봤어요'], no: ['벽시계를 봤어요', '떨어진 지우개를 봤어요', '옆에서 소리가 났어요', '단추가 떨어질 뻔했어요'] },
    up: { clue: '방금 앞을 봤어요', at: 'head', ok: ['벽시계를 봤어요', '목이 뻐근해서요'], no: ['문제를 다시 읽었어요', '밀려 썼나 확인했어요', '답 번호를 다시 봤어요', '단추가 떨어질 뻔했어요'] },
    side: { clue: '방금 옆을 봤어요', at: 'head', ok: ['떨어진 지우개를 봤어요', '옆에서 소리가 났어요'], no: ['문제를 다시 읽었어요', '밀려 썼나 확인했어요', '답 번호를 다시 봤어요', '단추가 떨어질 뻔했어요'] },
    flick: { clue: '지우개가 날아갔어요', at: 'hand', ok: ['지우개를 놓쳤어요', '지우다가 미끄러졌어요'], no: ['문제를 다시 읽었어요', '벽시계를 봤어요', '답 번호를 다시 봤어요', '목이 뻐근해서요'] },
    listen: { clue: '방송 중에 손을 멈췄어요', at: 'hand', ok: ['듣기에 집중했어요', '방송이 잘 안 들렸어요'], no: ['이름을 쓰고 있었어요', '답을 지우고 있었어요', '수험 번호를 적었어요', '밑줄을 긋고 있었어요'] },
    button: { clue: '손이 옷 단추에 있었어요', at: 'hand', ok: ['단추가 떨어질 뻔했어요', '스티커가 간지러웠어요'], no: ['벽시계를 봤어요', '떨어진 지우개를 봤어요', '밀려 썼나 확인했어요', '연필심이 부러졌어요'] },
    calc: { clue: '책상에 계산기가 있었어요', at: 'paper', ok: ['끄는 걸 깜빡했어요', '다 쓰고 안 넣었어요'], no: ['벽시계를 봤어요', '목이 뻐근해서요', '떨어진 지우개를 봤어요', '답 번호를 다시 봤어요'] },
    essay: { clue: '같은 줄을 오래 봤어요', at: 'paper', ok: ['문장을 다시 읽었어요', '맞춤법이 헷갈렸어요'], no: ['벽시계를 봤어요', '떨어진 지우개를 봤어요', '옆에서 소리가 났어요', '단추가 떨어질 뻔했어요'] },
    script: { clue: '눈이 잠깐 옆으로 갔어요', at: 'head', ok: ['생각할 때 버릇이에요', '긴장해서 눈을 돌렸어요'], no: ['목소리가 좀 컸나 봐요', '손짓이 많은 편이에요', '손이 차가워서요', '옷이 좀 커서요'] },
    word: { clue: '말이 잠깐 끊겼어요', at: 'head', ok: ['질문을 되새겨 봤어요', '떨려서 숨을 골랐어요'], no: ['목소리가 좀 컸나 봐요', '손짓이 많은 편이에요', '손이 차가워서요', '옷이 좀 커서요'] },
  };
  const ASKS = { room: ['학생, 지금 뭐 하고 있었어요?', '잠깐만요. 방금 뭐 한 거예요?'], table: ['방금 뭘 보신 거예요?', '잠깐만요. 지금 뭐 하신 거죠?'], alien: ['지구인, 방금 무엇을 했나?'],
    robot: ['이상 동작 감지. 사유를 말하십시오.', '확인 안 된 동작 1건. 설명하십시오.'], reaper: ['망자여, 방금 무엇을 보았느냐.', '망자여, 방금 무엇을 하였느냐.'], yeomra: ['네 이놈, 방금 무엇을 하였느냐!', '바른대로 고하라. 무엇을 하였느냐!'], zeus: ['인간아, 방금 무엇을 했느냐?'] };
  const OKS = { room: ['그래요. 계속 푸세요.', '알겠어요. 마저 푸세요.'], table: ['네, 계속 말씀하세요.'], alien: ['이해했다. 계속 풀어라.'],
    robot: ['사유 확인. 시험을 계속하십시오.', '정상 범위입니다. 계속하십시오.'], reaper: ['그러하냐. 마저 풀어라.', '알겠다. 계속 풀어라.'], yeomra: ['흠, 그렇다면 계속하여라.', '옳거니. 마저 풀어라.'], zeus: ['좋다. 계속 풀어 보아라.'] };
  const NOS = { room: ['그건 말이 안 되는데요.'], table: ['그건 설명이 안 되네요.'], alien: ['거짓말이군.'],
    robot: ['진술 불일치. 허위로 판정합니다.'], reaper: ['앞뒤가 맞지 않는구나.'], yeomra: ['내 앞에서 거짓을 고하느냐!'], zeus: ['감히 신을 속이려 드느냐!'] };
  const LATE = { room: ['대답을 못 하네요.'], table: ['대답이 없으시네요.'], alien: ['대답이 없군.'],
    robot: ['응답 시간이 지났습니다.'], reaper: ['대답이 없구나.'], yeomra: ['어찌 대답이 없느냐!'], zeus: ['신의 물음에 침묵하느냐!'] };
  const OWN = { alien: 'alien', robot: 'robot', reaper: 'reaper', yeomra: 'yeomra' }, kindOf = s => s.name === '제우스' ? 'zeus' : OWN[s.type] || (E.layout === 'table' ? 'table' : 'room'); // 말투: 제우스는 염라대왕과 같은 종류(yeomra)라 이름으로 가른다
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const asker = () => E.staff.some(s => TALKERS.has(s.type)); // 이 시험(블록)에 말로 물을 감독관이 한 명이라도 있나 → 없으면 화면 아래 「알리바이 1」도 안 뜬다
  function whyNot(src) { // 이 적발에 알리바이가 안 뜨는 까닭 (null 이면 뜬다)
    if (S.lv < 5) return 'lv'; if (E.boss) return 'boss'; if (S.used >= V.uses) return 'used'; if (S.A) return 'busy'; if (E.scare || E.finalQ || E.result || E.over || E.start > 0) return 'time';
    const how = src && src.how, by = src && src.by; if (how !== 'watch' && how !== 'check') return 'how:' + how;
    if (!by || !TALKERS.has(by.type) || by.out) return 'who:' + (by && by.type);
    if (E.layout === 'home') return 'home'; if (by.phase !== 'watch' && by.phase !== 'check' && by.phase !== 'tell') return 'phase:' + by.phase;
    const X = typeof WORLD !== 'undefined' && WORLD.flk ? WORLD.flk() : null; if (E.layout === 'room' && !X) return 'room';
    return null;
  }
  function seenBy(src) { // 감독관과 CCTV(드론)가 같이 보던 중이면: 필터가 눈 몫을 절반으로 낮춘 탓에 기계가 적발 까닭이 되지 않게, 나를 보고 있던 사람을 까닭으로 친다 (필터로 0 인 눈은 나를 못 본 것이라 뺀다)
    if (!src || (src.how !== 'cctv' && src.how !== 'drone')) return src;
    const s = E.staff.find(o => looking(o) && TALKERS.has(o.type) && k('watch', o) > 0); return s ? { how: 'watch', by: s } : src;
  }
  function actOf(src) { // 들킨 순간 실제로 하던 일
    const a = S.act, q = E.qs[E.qi] || {};
    if (src && src.flick) return 'flick'; if (a.flick < 0.4) return 'flick';
    if (src && src.how === 'check' && !E.holding && E.T.check === 'calc') return 'calc';
    if (E.layout === 'table') return q.kind === 'speak' && E.sq && E.sq.bad > 0 ? 'script' : E.holding ? 'script' : 'word';
    if (E.stk && E.stk.on) return 'button'; if (E.lcOn) return 'listen'; if (q.kind === 'essay') return 'essay';
    if (a.mark < 1.6 && a.hold < 1.6) return 'mark';
    if (a.side < 1.6 && a.hold < 1.4) return 'side'; if (a.up < 1.6 && a.hold < 1.4) return 'up';
    return a.hold > 2 || q.longText ? 'stare' : 'scan';
  }
  function tryAlibi() { // 적발 직전 (getCaught 를 감싼 것): true 면 추궁 장면으로 들어가고 적발은 미뤄진다
    try {
      if (!cur() || E.caught) return false; const src = seenBy(E.source), no = whyNot(src); S.last = no; if (no) return false;
      const s = src.by, i = E.staff.indexOf(s); if (i < 0) return false;
      const act = actOf(src), kind = kindOf(s), A = ACTS[act], no2 = A.no.slice(), d = []; while (d.length < 2) d.push(no2.splice(Math.floor(Math.random() * no2.length), 1)[0]);
      const opts = [{ t: pick(A.ok), ok: true }, ...d.map(t => ({ t, ok: false }))]; for (let j = opts.length - 1; j > 0; j--) { const n = Math.floor(Math.random() * (j + 1)); [opts[j], opts[n]] = [opts[n], opts[j]]; }
      const walk = E.layout === 'room' && !s.fixed, at = s.phase === 'check' && s.check && s.check.stage === 'at', D = dist(s) || 2;
      S.used++; const face = E.layout === 'room' && !!s.fixed, w0 = S.win; Object.assign(S.win, face ? { i, s, a: w0.s === s ? w0.a : 0 } : { i: -1, s: null, a: 0 }); const go = !walk ? 0.35 : at ? 0.3 : clamp(D / 3.4, V.come[0], V.come[1]);
      S.A = { t: 0, st: 'come', go, i, s, src, act, kind, opts, pick: -1, ask: pick(ASKS[kind]), say: null, left: V.ask, walk, at, face, w: 0, sus0: E.sus, hold0: S.act.hold, er: s.phase === 'check' && !!s.check && s.check.kind === 'eraser' }; // er: 튕긴 지우개를 주우러 와 있던(오던) 감독관
      if (walk && !at) { s.help = s.peek = null; s.check = { kind: 'alibi', stage: 'go', k: 0, t: 9, u0: s.u, go }; s.phase = 'check'; s.t = 0; s.pre = null; }
      for (const o of E.staff) if (o !== s && (o.phase === 'watch' || o.phase === 'tell') && !o.bossCtl) { const ph = o.fixed ? 'stand' : 'stand'; setPhase(o, ph, 1.5 + Math.random()); o.away = true; }
      E.holding = false; E.wasHold = false; E.hint = null; if (!E.ai) E.scan = 0; if (typeof ptrs !== 'undefined') ptrs.clear();
      beep(330, 0.16, 0.12, 0, 'triangle'); beep(247, 0.3, 0.1, 0.12, 'triangle');
      return true;
    } catch (e) { oops('alibi', e); S.A = null; return false; }
  }
  const OPT = { x: 67, y: 170, w: 143, h: 25, gap: 7 }; // 변명 세 칸: 수험표 아래 · 시험지 보기 번호 왼쪽
  const optY = j => OPT.y + j * (OPT.h + OPT.gap);
  function hold(dt, taps) { // game.js updateExam 앞쪽: 추궁 장면 동안 시험(시계·감독관·스캔)은 멈춘다
    if (!S.A || !cur() || !S.A) return false; const A = S.A;
    try {
      A.t += dt; if (E.it && E.it.th) E.it.th = null; takeReleases(); E.holding = false; E.rising = false; E.viewT = Math.min(1, E.viewT + dt / Math.max(0.05, tune.look_time)); if (E.layout === 'room' && E.view !== 'paper' && A.st !== 'out') setView('paper'); if (A.st !== 'out') flat(dt);
      if (A.st === 'come') { const c = A.s.check; if (A.walk && !A.at && c) { const k0 = c.k; c.k = clamp(A.t / A.go, 0, 1); A.s.walk += dt * 1.6; if (Math.floor(A.t / 0.26) !== Math.floor((A.t - dt) / 0.26) && k0 < 1 && A.s.type !== 'reaper') sfx.foot(A.s.side === 'L' ? -0.4 : 0.4, 0.14); }
        E.sus = Math.min(E.sus + dt * 2, Math.max(A.sus0, typeof BOON !== 'undefined' ? BOON.susMax() : 1));
        if (A.t >= A.go + 0.12) { if (A.walk && c) { c.k = 1; c.stage = 'at'; c.t = 99; } A.st = 'ask'; A.t = 0; beep(1320, 0.08, 0.06); beep(1760, 0.1, 0.05, 0.07); } }
      else if (A.st === 'ask') { const b4 = Math.ceil(A.left); A.left = Math.max(0, A.left - dt); if (Math.ceil(A.left) !== b4 && A.left > 0 && A.left < 3) beep(700, 0.04, 0.07, 0, 'square');
        let p = -1; if (A.t > 0.25) { for (let j = 0; j < 3; j++) if (pressed('Digit' + (j + 1))) p = j; for (const [x, y] of taps || []) for (let j = 0; j < 3; j++) if (x >= OPT.x - 6 && x <= OPT.x + OPT.w + 6 && y >= optY(j) - OPT.gap / 2 && y <= optY(j) + OPT.h + OPT.gap / 2) p = j; }
        if (p >= 0) { A.pick = p; A.st = A.opts[p].ok ? 'ok' : 'bad'; A.t = 0; A.say = pick(A.opts[p].ok ? OKS[A.kind] : NOS[A.kind]); if (A.opts[p].ok) { beep(1046, 0.08, 0.08); beep(1568, 0.16, 0.08, 0.08); } else beep(196, 0.3, 0.12, 0, 'triangle'); }
        else if (A.left <= 0) { A.st = 'bad'; A.late = true; A.t = 0; A.say = pick(LATE[A.kind]); beep(196, 0.3, 0.12, 0, 'triangle'); } }
      else if (A.st === 'ok') { const to = Math.min(V.after, E.sus); if (A.t > 0.35) E.sus = Math.max(to, E.sus - dt * 1.4);
        if (A.t >= 1.25) { A.st = 'out'; A.t = 0; E.sus = Math.min(E.sus, V.after); S.alOk++; if (A.walk && A.s.check) { if (pickUp(A)) { } else if (A.s.check.kind === 'alibi') { A.s.check.stage = 'back'; A.s.check.k = 1; } else { A.s.check.stage = 'back'; } } else if (!A.walk) { setPhase(A.s, 'stand', 1.6); A.s.away = true; } } }
      else if (A.st === 'out') { if (A.t >= 0.4) { S.A = null; E.source = null; } return false; } // 화면이 돌아오는 동안 시험은 이미 이어진다
      else if (A.st === 'bad') { if (A.t >= 1.1) { const s = A.s; S.alNo++; S.A = null; S.tail = A; E.sus = 1; E.source = A.src; if (A.walk && s.check && s.check.kind === 'alibi') { s.check.k = 1; s.check.stage = 'at'; } S.skip = true; try { getCaught(); } finally { S.skip = false; }
        if (!E.caught) { S.tail = null; S.bk = s; if (A.walk && s.check && !pickUp(A)) s.check.stage = 'back'; S.A = A; A.st = 'out'; A.t = 0; A.sv = true; } } } // 존재감 지우개가 적발을 막아 줬다: 묻던 감독관은 바로 제자리로 돌아간다. 책상 앞 검사(신분 확인 · 계산기 · 지우개 줍기) 중에 물은 것도 같다 (묻는 동안 늘려 둔 대기 시간 99초가 남으면 계속 서 있는다). 화면은 변명이 통했을 때처럼 0.4초('out')에 걸쳐 시험으로 돌아온다 (sv: 안 통한 모습 그대로 옅어진다)
      return true;
    } catch (e) { oops('hold', e); const s = A.s; S.A = null; if (s && s.check && s.check.kind === 'alibi') { s.check = null; setPhase(s, 'stand', 1); } return false; }
  }
  // 화면이 기우는 시험(회전 장치)은 추궁 동안 기울기를 천천히 펴고, 시험이 이어지면 천천히 되돌린다 (game.js 가 기울기를 정하는 줄에서 곱한다). 그대로 두면 변명 칸이 기운 시험지의 보기 번호를 덮는다
  const pickUp = A => (A.er || A.s.check.kind === 'eraser') && typeof FLK !== 'undefined' && !!FLK.resume && FLK.resume(A.s, A.s.check.u0); // 지우개를 주우러 왔던 감독관: 묻기를 마치면 그 자리에서 마저 줍고 돌아간다 (flick-aim.js)
  function flat(dt) { if (!E.roll && !S.fl) return; if (S.r0 == null) { S.r0 = E.roll || 0; S.fl = 0; } S.fl = Math.min(1, S.fl + dt / 0.7); E.roll = S.r0 * (1 - smooth(S.fl)); }
  function level(dt) { if (S.E !== E || !S.fl) return 1; S.fl = Math.max(0, S.fl - dt / 1.1); S.r0 = null; return 1 - smooth(S.fl); }
  const alW = () => { const A = S.A || S.tail; return A && S.E === (typeof E !== 'undefined' ? E : null) ? A.w : 0; };
  const fade = () => 1 - smooth(alW() * 1.8); // 추궁 동안 면접 질문 말풍선·블록 줄은 비켜 준다 (talk-ring.js · exam-art.js)
  const desat = () => V.desat * alW();

  // ---------- 3D: 감독관 모델 자체를 홀로그램으로 (원래 재질 위에 덧씌움) + 실제 몸 윤곽선 ----------
  const HEADV = 'attribute vec3 hn;\n', GL = { glitch: 'float hh(float n){ return fract(sin(n * 127.1 + 3.7) * 43758.5453); }\n' };
  const BODYV = `{ vec4 hwp = modelMatrix * vec4(transformed, 1.0); vHy = hwp.y; float hb = floor(hwp.y * 11.0), hs = floor(hT * 16.0); float hr = hh(hb * 3.1 + hs * 7.7); if (hr > 0.72) gl_Position.x += (hh(hb + hs * 2.3) - 0.5) * hG * gl_Position.w; }`;
  const BODYF = `{ float on = step(vHy, hWipe * 2.3), fr = on * smoothstep(hWipe * 2.3 - 0.11, hWipe * 2.3, vHy) * step(hWipe, 0.995);
      vec3 c0 = gl_FragColor.rgb; float l = dot(c0, vec3(0.3, 0.59, 0.11)) * hLit;
      vec3 lo = mix(vec3(0.07, 0.25, 0.40), vec3(0.03, 0.22, 0.09), hGrn), hi = mix(vec3(0.80, 0.97, 1.0), vec3(0.70, 1.0, 0.74), hGrn);
      vec3 hc = mix(lo, hi, smoothstep(0.02, 0.78, l * 1.12)); // 눈·입·표정이 남게 밝기를 덜 부풀린다
      float s = fract(gl_FragCoord.y / hPx / 3.4 + hT * 1.1), band = smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(0.58, 0.70, s));
      float roll = fract(vHy * 0.45 - hT * 0.33); roll = smoothstep(0.90, 1.0, roll);
      hc = hc * mix(0.91, 1.06, band) + hi * roll * 0.22;
      vec3 c1 = mix(c0, hc, hK * on);
      c1 = mix(c1, mix(c0, hi, 0.62), hS * on * (1.0 - band));
      c1 += hi * (fr * 0.9 * max(hK, hS) + roll * hS * 0.25);
      gl_FragColor.rgb = c1; }`;
  function smoothN(geo) { // 윤곽선용: 같은 자리 점들의 법선을 평균 (각진 모델도 윤곽이 벌어지지 않게)
    if (geo.attributes.hn) return; const p = geo.attributes.position, n0 = geo.attributes.normal, n = p.count, key = new Map(), id = new Int32Array(n), acc = [];
    for (let i = 0; i < n; i++) { const kk = Math.round(p.getX(i) * 1500) + ',' + Math.round(p.getY(i) * 1500) + ',' + Math.round(p.getZ(i) * 1500); let j = key.get(kk); if (j == null) { j = acc.length; key.set(kk, j); acc.push([0, 0, 0]); } id[i] = j; if (n0) { acc[j][0] += n0.getX(i); acc[j][1] += n0.getY(i); acc[j][2] += n0.getZ(i); } }
    const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = acc[id[i]], L = Math.hypot(a[0], a[1], a[2]) || 1; out[i * 3] = a[0] / L; out[i * 3 + 1] = a[1] / L; out[i * 3 + 2] = a[2] / L; }
    geo.setAttribute('hn', new THREE.BufferAttribute(out, 3));
  }
  function patched(orig, U) { // 원래 재질의 사본에 홀로그램 색을 덧붙인다 (hK·hS 가 0 이면 원래 그림 그대로)
    const m = orig.clone(), obc = orig.onBeforeCompile, key0 = orig.customProgramCacheKey ? orig.customProgramCacheKey() : '';
    m.onBeforeCompile = function (sh, r) { if (obc) obc.call(this, sh, r); for (const z in U) sh.uniforms[z] = U[z];
      sh.vertexShader = 'uniform float hT; uniform float hG; varying float vHy;\n' + GL.glitch + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n' + BODYV);
      sh.fragmentShader = 'uniform float hT; uniform float hK; uniform float hS; uniform float hGrn; uniform float hWipe; uniform float hPx; uniform float hLit; varying float vHy;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + BODYF); };
    m.customProgramCacheKey = () => 'stl1|' + key0; m.userData = Object.assign({}, orig.userData, { stl: 1 }); return m;
  }
  function hullMat(U, w, op) { // 몸 바깥 윤곽: 뒷면만 화면에서 w 픽셀 부풀려 그린다
    return new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
      uniforms: { hT: U.hT, hG: U.hG, hRim: U.hRim, hCol: U.hCol, hPx: U.hPx, hw: { value: w }, hop: { value: op }, hres: U.hres },
      vertexShader: HEADV + 'uniform float hT; uniform float hG; uniform float hw; uniform float hPx; uniform vec2 hres; varying float vHy;\n' + GL.glitch + '#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nvoid main(){ vec3 objectNormal = hn;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvec4 cn = projectionMatrix * vec4(normalize(normalMatrix * objectNormal), 0.0); vec2 hd = cn.xy * hres; float hl = length(hd); hd = hl > 1e-5 ? hd / hl : vec2(0.0);\ngl_Position.xy += hd * hw * hPx * 2.0 / hres * gl_Position.w;\n' + BODYV + ' }',
      fragmentShader: 'uniform float hRim; uniform float hop; uniform vec3 hCol; uniform float hT; varying float vHy; void main(){ float p = 0.86 + 0.14 * sin(vHy * 9.0 - hT * 5.0); gl_FragColor = vec4(hCol * p, hRim * hop); }' });
  }
  const _v = typeof THREE !== 'undefined' ? new THREE.Vector3() : null, _w = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
  // 목각 머리의 진짜 자리: 머리뼈에 붙은 점들의 상자 (모델마다 한 번 잰다) → 두 눈 사이 · 정수리 · 턱 · 귀 끝
  function headBox(root) { let g = null; root.traverse(o => { if (!g && o.userData && o.userData.D && o.userData.B && o.userData.D.J && o.userData.D.J.Head != null) g = o; }); if (!g) return null; const D = g.userData.D; if (D.stlHead !== undefined) return D.stlHead && { g, bx: D.stlHead };
    let sk = null; g.traverse(o => { if (!sk && o.isSkinnedMesh && !o.userData.stlHull) sk = o; }); D.stlHead = null; if (!sk) return null; const J = D.J.Head, P = sk.geometry.attributes.position, I = sk.geometry.attributes.skinIndex, Q = sk.geometry.attributes.skinWeight, mn = [9, 9, 9], mx = [-9, -9, -9]; if (!I || !Q) return null;
    const M = new THREE.Matrix4().multiplyMatrices(sk.skeleton.boneInverses[J], sk.bindMatrix); let n = 0; for (let i = 0; i < P.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === J) w += Q.getComponent(i, j); if (w < 0.6) continue; _w.fromBufferAttribute(P, i); const b = [_w.x, _w.y, _w.z]; for (let j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], b[j]); mx[j] = Math.max(mx[j], b[j]); } n++; }
    if (n > 20) D.stlHead = { M, mn, mx, J }; return D.stlHead && { g, bx: D.stlHead }; }
  function bodyBox(m) { // 목각이 아닌 감독관(로봇 등): 몸 상자로 머리 자리를 어림한다 (위 34% 가 머리)
    const K = m._stl; if (!K || m._bb && m._bb.K === K) return m._bb || null; K.root.updateMatrixWorld(true); const b = new THREE.Box3(); for (const [o] of K.body) if (o.visible) b.expandByObject(o); if (b.isEmpty()) return null; return (m._bb = { K, h: b.max.y - K.root.position.y, w: Math.min(b.max.x - b.min.x, b.max.z - b.min.z) }); }
  const headPt = (h, fx, fy, fz) => _w.set(lerp(h.bx.mn[0], h.bx.mx[0], fx), lerp(h.bx.mn[1], h.bx.mx[1], fy), lerp(h.bx.mn[2], h.bx.mx[2], fz)).applyMatrix4(h.bx.M).applyMatrix4(h.g.userData.B[h.bx.J].matrixWorld); // 눕지 않은 자세(앞 = +z)의 상자 안 자리 → 3D 자리
  function newU() { return { hT: { value: 0 }, hK: { value: 0 }, hS: { value: 0 }, hG: { value: 0 }, hGrn: { value: 0 }, hWipe: { value: 1 }, hPx: { value: 2 }, hLit: { value: 1 }, hRim: { value: 0 }, hCol: { value: new THREE.Color(0xffffff) }, hres: { value: new THREE.Vector2(1280, 720) } }; }
  function dress(root, U, body, skip, hw) { // root 밑의 모든 그려지는 덩어리에 재질·윤곽(hw: [굵기 px, 진하기] 두 겹)을 입힌다
    const list = []; root.traverse(o => { if (o.isMesh && !o.userData.stlHull && !(skip && skip(o))) list.push(o); });
    const K = { U, root, body: [], hull: [] };
    for (const o of list) { const geo = o.geometry; if (!geo || !geo.attributes.position || Array.isArray(o.material)) continue; smoothN(geo);
      if (body) { const om = o.material; K.body.push([o, om, o.material = patched(om, U)]); o.layers.enable(2); }
      for (const [w, op] of hw || [[2.6, 0.22], [0.9, 1]]) { const hm = hullMat(U, w, op), h = o.isSkinnedMesh ? new THREE.SkinnedMesh(geo, hm) : new THREE.Mesh(geo, hm); if (o.isSkinnedMesh) { h.bind(o.skeleton, o.bindMatrix); h.bindMode = o.bindMode; }
        if (o.morphTargetInfluences) h.morphTargetInfluences = o.morphTargetInfluences; h.userData.stlHull = 1; h.userData.realOk = 1; h.userData.noCast = 1; h.castShadow = h.receiveShadow = false; h.frustumCulled = o.frustumCulled; h.renderOrder = 3; h.visible = false; h.layers.enable(2); h.raycast = () => { }; o.add(h); K.hull.push(h); } }
    return K;
  }
  function undress(K) { if (!K) return; for (const [o, om, pm] of K.body) { if (o.material === pm) o.material = om; pm.dispose(); } for (const h of K.hull) { if (h.parent) h.parent.remove(h); h.material.dispose(); } }
  function kitOf(m) { // 감독관 모델(목각이면 목각, 아니면 상자)의 홀로그램 재질
    const root = m.carve && m.carve.visible ? m.carve : m.root; if (!root) return null;
    if (m._stl && m._stl.root === root) return m._stl; if (m._stl) undress(m._stl);
    const cone = m.cone; return (m._stl = dress(root, newU(), true, o => { for (let p = o; p; p = p.parent) if (p === cone) return true; return m.carve && root === m.root && !o.visible; }));
  }
  function setKit(K, v, t) { const U = K.U; U.hT.value = t % 1000; U.hK.value = v.k; U.hS.value = v.s; U.hG.value = v.g; U.hGrn.value = v.grn; U.hWipe.value = v.wipe; U.hRim.value = v.rim; U.hCol.value.copy(v.col); U.hPx.value = (WORLD.DH || 360) / 360; U.hres.value.set(WORLD.DW || 640, WORLD.DH || 360); const on = v.rim > 0.01; for (const h of K.hull) h.visible = on; }
  const COLS = typeof THREE !== 'undefined' ? { grn: new THREE.Color(0x5dff86), sky: new THREE.Color(0x9fe2ff), ice: new THREE.Color(0xe8f8ff), red: new THREE.Color(0xffd9cf) } : {};
  // 감독관마다 지금 무엇이 걸려 있나
  function wantOf(s) {
    if (!eyes(s) || s.out || s.blink > 0 || S.lv < 1 || E.boss || E.caught || E.result || E.dead) return null;
    const r = rec(s), w = looking(s), far = farOn(s), grn = S.grn;
    if (S.A) return s === S.A.s ? { k: 0, s: 0, rim: 1, col: COLS.ice, grn: 0 } : null;
    if (far) return { k: 1, s: 0, rim: w ? 1 : 0.6, col: COLS.sky, grn: 0, why: 'far' };
    if (S.lv >= 3 && r.ready && (w || s.phase === 'tell')) return { k: 1, s: 0, rim: 1, col: COLS.sky, grn: 0, why: 'fit' };
    if (w && halfOn(s)) return { k: grn ? 0.8 : 0.95, s: 0, rim: 1, col: grn ? COLS.grn : COLS.sky, grn: grn ? 1 : 0, why: 'half' };
    if (soon(s) && !warnOff()) return { k: 0, s: 0.08, rim: 1, col: COLS.sky, grn: 0, why: 'soon' };
    if (w && !warnOff()) return { k: grn ? 0.08 : 0, s: grn ? 0.34 : 0.1, rim: grn ? 1 : 0.9, col: grn ? COLS.grn : COLS.ice, grn: grn ? 1 : 0, why: 'dim' };
    return null;
  }
  const PS = { cv: null, g: null, cam: null, slot: -1, i: -1, has: false };
  let FLOOR = null, HANDK = null;
  function hook(E0, t, EX, cam) { // world3d.js renderExam 이 화면을 그리기 바로 전 (EXAM_HOOKS 맨 끝)
    try {
      if (!cur() || E0 !== E) return; const dt = S.ht == null ? 0 : clamp(t - S.ht, 0, 0.1); S.ht = t;
      if (S.lv < 1) { handOff(); unshade(); for (const m of EX.staff) if (m && m._stl) { undress(m._stl); m._stl = null; } floor(EX, 0, t); if (HANDK && HANDK.hull.length) HANDK.hull.forEach(h => h.visible = false); return; }
      S.grn = typeof hudStage === 'function' && hudStage(E) === 'used'; // 초록 안경 화면이면 초록, 아니면 하늘색 홀로그램
      prepOff(); alibiCam(dt, EX, cam); handBack(EX);
      E.staff.forEach((s, i) => { const m = EX.staff[i]; if (!m || !m.root || !eyes(s) || m.omega) return; if (!m._stl && !looking(s) && !S.A && !E.boss) { if (S.pw !== t) { S.pw = t; prep(s, m, EX, t); } return; } const w = wantOf(s), r = rec(s), A = r.v || (r.v = { k: 0, s: 0, rim: 0, wipe: 0, g: 0, grn: 0, col: COLS.sky.clone(), a: 0, why: null });
        if (!w && A.a <= 0) { if (m._stl) { A.k = A.s = A.rim = A.g = 0; setKit(m._stl, A, t); } A.why = null; return; }
        if (w && A.why !== w.why) { if (w.why !== 'dim' || !A.why) A.gl = 1; if (A.a <= 0) { A.wipe = 0; A.grn = w.grn; A.col.copy(w.col); } A.why = w.why; }
        A.a = w ? Math.min(1, A.a + dt / V.up) : Math.max(0, A.a - dt / V.down); if (w) A.w = w; const T = A.w || w; if (!T) return;
        const q = 1 - Math.exp(-dt * 14); A.k += (T.k - A.k) * q; A.s += (T.s - A.s) * q; A.grn += (T.grn - A.grn) * q; A.col.lerp(T.col, q);
        A.wipe = w ? Math.min(1, A.wipe + dt / V.up) : Math.max(0, A.a); A.rim += ((w ? T.rim : 0) - A.rim) * (w ? q : 1 - Math.exp(-dt * 10));
        if (w && w.why === 'soon') A.rim = 0.7 + 0.3 * Math.sin(t * 11); A.gl = Math.max(0, (A.gl || 0) - dt / 0.34); if (!w) { A.why = null; A.gl = Math.max(A.gl, A.a * 0.9); }
        A.g = 0.16 * A.gl + (A.k > 0.5 && hash(Math.floor(t * 3) + i * 5) > 0.82 ? 0.035 : 0);
        const K = kitOf(m); if (K) setKit(K, A, t); });
      floor(EX, ab(4) && E.layout === 'room' && !E.caught && !E.intro && !E.dead && !S.A ? 1 : 0, t);
      handGlow(EX, t);
      portrait(EX, t);
    } catch (e) { oops('hook', e); }
  }
  function handGlow(EX, t) { // 추궁: 단서가 가리키는 내 오른손 윤곽
    const U0 = window.__ME, on = S.A && ACTS[S.A.act].at === 'hand' && (S.A.st !== 'out' || S.A.w > 0.02) && U0 && U0.R && U0.sc === EX.scene, mk = () => { if (HANDK) undress(HANDK); HANDK = dress(U0.R.g, newU(), false, null, [[4, 0.24], [1.7, 1]]); };
    if (!on) { if (S.lv >= 5 && !E.boss && S.pw !== t && U0 && U0.R && U0.sc === EX.scene && (!HANDK || HANDK.root !== U0.R.g)) { mk(); setKit(HANDK, { k: 0, s: 0, g: 0, grn: 0, wipe: 1, rim: 0.011, col: COLS.ice }, t); return; } // 첫 추궁에서 멈칫하지 않게 시험 시작 때 미리 (한 장면만 거의 안 보이게)
      if (HANDK) HANDK.hull.forEach(h => h.visible = false); return; }
    if (!HANDK || HANDK.root !== U0.R.g) mk();
    setKit(HANDK, { k: 0, s: 0, g: 0, grn: 0, wipe: 1, rim: S.A.w * (S.A.st === 'ask' ? 0.75 + 0.25 * Math.sin(t * 6) : 0.8), col: COLS.ice }, t);
  }
  function floor(EX, on, t) { // 4단계: 바닥의 '필터 거리' 점선 — 판정과 같은 거리(V.far)에 진짜 바닥 위로 (책상·사람에 가려진다)
    if (!EX || !EX.scene || !EX.eye) return; if (!on && (!FLOOR || FLOOR.sc !== EX.scene)) return;
    if (!FLOOR || FLOOR.sc !== EX.scene) { const g = new THREE.Group(), n = 60, mt = new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide });
      const ge = new THREE.BufferGeometry(), P = [], I = [], in0 = p => (EX.X0 == null || (p[0] > EX.X0 + 0.05 && p[0] < EX.X1 - 0.05)) && p[1] > EX.zFront - 1.6 && p[1] < EX.zBack + 1.2;
      for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 0.56) / n * TAU, q = []; let ok = true; for (let j = 0; j <= 4; j++) { const a = lerp(a0, a1, j / 4); for (const r of [V.far - 0.04, V.far + 0.04]) { const p = [EX.eye.x + Math.sin(a) * r, EX.eye.z - Math.cos(a) * r]; if (!in0(p)) ok = false; q.push(p); } } if (!ok) continue; const b0 = P.length / 3; for (const p of q) P.push(p[0], 0.018, p[1]); for (let j = 0; j < 4; j++) { const a = b0 + j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex(I); const ms = new THREE.Mesh(ge, mt); ms.userData.realOk = 1; ms.frustumCulled = false; ms.renderOrder = 2; g.add(ms); EX.scene.add(g); FLOOR = { sc: EX.scene, g, mt, a: 0 }; }
    FLOOR.a += ((on ? 1 : 0) - FLOOR.a) * 0.16; FLOOR.g.visible = FLOOR.a > 0.02; FLOOR.mt.opacity = FLOOR.a * (0.84 + 0.12 * Math.sin(t * 2.2));
  }
  function portrait(EX, t) { // 감독관 창: 그 감독관만 얼굴 앞 작은 카메라로 한 번 더 (교실은 안 그리고 사람만 — 겹 2)
    const w = S.win; if (w.i < 0 || !w.s || w.a <= 0.01 || E.layout !== 'room') { PS.has = false; return; } const m = EX.staff[w.i]; if (!m || !m._stl || !m.root.visible) { if (!m || !m.root.visible) PS.has = PS.has && PS.i === w.i; if (!m || !m._stl) { if (m && m.root && m.root.visible) kitOf(m); } if (!m || !m._stl) return; }
    const slot = Math.floor(t * V.winFps + 1e-6); if (PS.has && slot === PS.slot && PS.i === w.i) return; PS.slot = slot; PS.i = w.i;
    const px = 176; if (!PS.cv) { PS.cv = document.createElement('canvas'); PS.cv.width = PS.cv.height = px; PS.g = PS.cv.getContext('2d'); }
    if (EX.scene.userData.stlLit !== EX.staff.length) { EX.scene.traverse(o => { if (o.isLight) o.layers.enable(2); }); EX.scene.userData.stlLit = EX.staff.length; }
    const cam = PS.cam || (PS.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 30)); cam.layers.set(2);
    const root = m._stl.root, hb = m.carve === root ? headBox(root) : null; root.updateMatrixWorld(true); let hh = 0.52;
    if (hb) { const t = headPt(hb, 0.5, 1, 0.5).clone(), n = headPt(hb, 0.5, 0, 0.5); hh = Math.max(0.2, t.distanceTo(n)); _v.copy(t).add(n).multiplyScalar(0.5); _v.y -= hh * 0.06; } else { const bb = bodyBox(m), h = bb ? bb.h : 1.6; hh = h * 0.36; _v.setFromMatrixPosition(root.matrixWorld); _v.y += h * 0.78; }
    const dx = EX.eye.x - _v.x, dz = EX.eye.z - _v.z, L = Math.hypot(dx, dz) || 1, D = hh * V.winD; cam.position.set(_v.x + dx / L * D, _v.y + 0.06, _v.z + dz / L * D); cam.lookAt(_v.x, _v.y - 0.02, _v.z); cam.updateMatrixWorld();
    const bg = EX.scene.background, U = m._stl.U, r0 = [U.hres.value.x, U.hres.value.y, U.hPx.value], others = []; EX.staff.forEach((o, j) => { if (j !== w.i && o && o._stl) { const rt = o._stl.root; if (rt.visible) { others.push(rt); rt.visible = false; } } });
    const HL = m._stl.hull, line = on => HL.forEach((h, j) => { const q = h.material; q.transparent = !on; q.blending = on ? THREE.CustomBlending : THREE.NormalBlending; q.blendSrcAlpha = on ? THREE.OneFactor : null; q.blendDstAlpha = on ? THREE.OneMinusSrcAlphaFactor : null; h.renderOrder = on ? (j % 2 ? -1 : -2) : 3; }); // 윤곽선을 몸보다 먼저 그린다 → 몸이 안쪽 선을 덮어 바깥 윤곽만 남는다
    try { EX.scene.background = null; U.hres.value.set(px, px); U.hPx.value = px / 58; U.hLit.value = V.winLit[E.T.id] || 1; line(true); PS.has = !!WORLD.snapView(cam, PS.g, px, px); } finally { line(false); EX.scene.background = bg; U.hres.value.set(r0[0], r0[1]); U.hPx.value = r0[2]; U.hLit.value = 1; others.forEach(o => { o.visible = true; }); }
  }
  let PREP = null;
  function prep(s, m, EX, t) { // 시험이 시작되면 한 장면에 한 명씩: 홀로그램 옷(과 5단계면 손가락 편 손)을 미리 입혀 둔다 → 처음 보는 순간·첫 추궁에서 멈칫하지 않는다. 그 한 장면은 윤곽을 거의 안 보이게(0.011) 그려 그래픽 프로그램까지 만들어 둔다
    const K = kitOf(m); if (K) setKit(K, { k: 0, s: 0, g: 0, grn: 0, wipe: 0, rim: 0.011, col: COLS.sky }, t);
    const g = S.lv >= 5 && E.layout === 'room' && TALKERS.has(s.type) && !s.fixed && !EX.candle ? modelOf(m) : null, H0 = g ? handOf(g.userData.D, EX.scene) : null; if (!H0 || H0.warm) return; H0.warm = true;
    H0.ct.g.setDrawRange(0, 0); const z = new THREE.Mesh(H0.ct.g, H0.hand.material); z.frustumCulled = false; z.userData.realOk = 1; z.userData.stlHull = 1; EX.scene.add(z); // 잘린 몸은 그림 카드에 올려만 둔다 (아무것도 안 그린다)
    H0.m.visible = true; H0.hand.position.set(EX.eye.x, EX.eye.y, EX.eye.z - 2); H0.jt.position.copy(H0.hand.position); H0.hand.scale.setScalar(1e-4); H0.jt.scale.setScalar(1e-4); setKit(H0.kit, { k: 0, s: 0, g: 0, grn: 0, wipe: 1, rim: 0.011, col: COLS.ice }, t); PREP = { H0, z };
  }
  function prepOff() { if (!PREP) return; const { H0, z } = PREP; PREP = null; if (z.parent) z.parent.remove(z); H0.ct.g.setDrawRange(0, Infinity); H0.m.visible = false; }
  function handBack(EX) { // 추궁이 끝난 감독관: 제자리로 돌아갈 때까지 손과 그림자를 그대로 두었다가 되돌린다 (책상 앞에서 손이 바뀌거나 그늘이 확 돌아오지 않게)
    if (S.A || S.tail) return; const s = S.bk, i = s && !E.caught ? E.staff.indexOf(s) : -1, m = i >= 0 ? EX.staff[i] : null, go = m && s.check && s.check.kind === 'alibi', g = go && m.carve && m.carve.visible ? modelOf(m) : null; if (g && HON) { handOn(m.carve, EX, 0, g); return; } if (go && SHD) return; /* 손을 안 바꾼 로봇·저승사자는 그림자만 */ S.bk = null; handOff(); unshade();
  }
  const _q1 = typeof THREE !== 'undefined' ? new THREE.Quaternion() : null, _q2 = typeof THREE !== 'undefined' ? new THREE.Quaternion() : null, _s = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
  // ---------- 추궁하는 감독관의 손가락 편 왼손 ----------
  //   목각 감독관은 팔이 어깨부터 벙어리장갑 같은 주먹까지 한 덩어리다 → 추궁 동안만 왼팔을 손목(소매 끝)에서 잘라 막고, 낮은 면으로 깎은 손을 손목 마디와 함께 이어 붙인다.
  //   새 파일·새 생성 없이 코드로 만든다. 살색은 그 감독관 손 그림에서 뽑는다. 만들기가 무거워서(그림 읽기) 시험 시작 때 미리 만들어 둔다 (prep)
  const HK = { drop: 0.038, s: 1.04 }; // 손목이 책상에서 뜨는 높이(m) · 손 크기
  let HANDS = new Map(), HON = null; // 모델 자료(D) → 손 · 지금 붙여 놓은 손
  function handGeo(r, bare) { // 손목이 원점, +z 손가락 끝, +y 손등, -x 엄지 (감독관 왼손 → 내 화면에서 엄지가 시험지 쪽). r: 잘린 손목 굵기
    const P = [], C = []; let seed = 1; const rnd = () => hash(seed++ * 1.37 + 0.2), face = (a, b, c, sh) => { P.push(...a, ...c, ...b); for (let i = 0; i < 3; i++) C.push(sh, sh, sh); };
    const ring = (o, f, w, h, flat) => { const F = new THREE.Vector3(...f).normalize(), R = new THREE.Vector3(0, 1, 0).cross(F).normalize(), U = F.clone().cross(R); return [[-1, -0.35], [-0.62, 0.72], [0.1, 1], [0.7, 0.66], [1, -0.3], [0.5, -flat], [-0.5, -flat]].map(([x, y]) => [0, 1, 2].map(i => o[i] + R.getComponent(i) * x * w / 2 + U.getComponent(i) * y * h / 2)); };
    const loft = rs => { for (let k = 0; k + 1 < rs.length; k++) { const A = rs[k], B = rs[k + 1], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, s1 = 0.93 + 0.12 * rnd(), s2 = 0.93 + 0.12 * rnd(); if (seed % 4 < 2) { face(A[i], A[j], B[j], s1); face(A[i], B[j], B[i], s2); } else { face(A[i], A[j], B[i], s1); face(A[j], B[j], B[i], s2); } } }
      const L = rs[rs.length - 1], c = [0, 1, 2].map(i => L.reduce((p, q) => p + q[i], 0) / L.length); for (let i = 0; i < L.length; i++) face(L[i], L[(i + 1) % L.length], c, 0.95 + 0.08 * rnd()); };
    const w0 = Math.min(r * (bare ? 1.75 : 1.45), 0.098), h0 = Math.min(r * (bare ? 1.6 : 1.3), 0.076);
    loft([ring([0, 0.026, -0.026], [0, -0.75, 1], w0, h0, 1), ring([0, 0.018, -0.008], [0, -0.6, 1], w0, h0 * 0.94, 1), ring([0, 0.009, 0.012], [0, -0.2, 1], 0.082, 0.052, 0.9), ring([0.001, 0.005, 0.035], [0, -0.05, 1], 0.098, 0.047, 0.8), ring([0.002, 0.001, 0.072], [0, -0.14, 1], 0.107, 0.039, 0.8), ring([0.003, -0.005, 0.088], [0, -0.3, 1], 0.1, 0.03, 0.8)]);
    const finger = (x, z, yaw, len, w) => { const d = [Math.sin(yaw), Math.cos(yaw)], at = (l, y) => [x + d[0] * l, y, z + d[1] * l]; loft([ring(at(-0.012, 0), [d[0], 0.12, d[1]], w, w * 0.98, 0.9), ring(at(len * 0.4, 0.003), [d[0], -0.1, d[1]], w * 1.04, w * 0.96, 0.9), ring(at(len * 0.52, -0.001), [d[0], -0.45, d[1]], w * 0.98, w * 0.9, 0.9), ring(at(len * 0.86, -0.0185), [d[0], -0.42, d[1]], w * 0.86, w * 0.72, 0.9), ring(at(len, -0.0265), [d[0], -0.5, d[1]], w * 0.66, w * 0.44, 0.9), ring(at(len * 1.05, -0.0315), [d[0], -0.9, d[1]], w * 0.34, w * 0.18, 0.9)]); };
    finger(-0.0395, 0.074, -0.2, 0.064, 0.0295); finger(-0.0125, 0.083, -0.04, 0.07, 0.0305); finger(0.0155, 0.081, 0.1, 0.066, 0.0295); finger(0.0415, 0.071, 0.27, 0.055, 0.026);
    { const at = (l, y) => [-0.034 - 0.79 * l, y, 0.02 + 0.61 * l], d = [-0.79, 0, 0.61]; loft([ring(at(-0.012, -0.002), [d[0], -0.1, d[2]], 0.038, 0.04, 0.9), ring(at(0.026, -0.009), [d[0], -0.25, d[2]], 0.034, 0.033, 0.9), ring(at(0.048, -0.0165), [d[0] + 0.2, -0.22, d[2] + 0.2], 0.029, 0.025, 0.9), ring(at(0.068, -0.0245), [d[0] + 0.3, -0.18, d[2] + 0.3], 0.018, 0.013, 0.9)]); } // 엄지
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  }
  function jointGeo() { // 손목: 소매 속(맨팔이면 팔 끝)에서 손등까지 이어 주는 일곱 면 나무 토막. z 0~1 이 길이, 반지름 1
    const P = [], C = [], rs = [[-0.22, 0.62], [-0.02, 0.97], [0.45, 1], [0.95, 0.9], [1.22, 0.55]].map(([z, r], k) => Array.from({ length: 7 }, (_, i) => { const a = (i + (k % 2) * 0.5) / 7 * TAU; return [Math.cos(a) * r, Math.sin(a) * r, z]; })); let seed = 3;
    const face = (a, b, c) => { P.push(...a, ...b, ...c); const sh = 0.93 + 0.12 * hash(seed++ * 1.7); for (let i = 0; i < 9; i++) C.push(sh); };
    for (let k = 0; k + 1 < rs.length; k++) for (let i = 0; i < 7; i++) { const A = rs[k], B = rs[k + 1], q = (i + 1) % 7; if (k % 2) { face(A[i], A[q], B[q]); face(A[i], B[q], B[i]); } else { face(A[i], A[q], B[i]); face(A[q], B[q], B[i]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  }
  function cutOf(D) { // 목각 몸에서 왼손만 뺀 모양 + 살색 + 잘린 자리(손 뼈 기준)·굵기
    if (D.stlCut !== undefined) return D.stlCut; D.stlCut = null; if (D.geo) smoothN(D.geo); const g = D.geo, im = D.tex && D.tex.image; if (!g || !g.index || !im || !g.attributes.skinIndex || D.J.LeftHand == null || D.J.LeftForeArm == null) return null;
    const n = g.attributes.position.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv, P = g.attributes.position, ix = g.index.array, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const px = x.getImageData(0, 0, cv.width, cv.height).data;
    const R = D.rest, par = D.meta.parents, WM = []; for (let j = 0; j < D.nj; j++) { const z = j * 7, m = new THREE.Matrix4().compose(new THREE.Vector3(R[z + 4], R[z + 5], R[z + 6]), new THREE.Quaternion(R[z], R[z + 1], R[z + 2], R[z + 3]), new THREE.Vector3(1, 1, 1)); WM.push(par[j] < 0 ? m : WM[par[j]].clone().multiply(m)); }
    const at = j => new THREE.Vector3().setFromMatrixPosition(WM[j]), e = at(D.J.LeftForeArm), h = at(D.J.LeftHand), ax = h.clone().sub(e).normalize(), L = h.distanceTo(e), arm = new Set([D.J.LeftArm, D.J.LeftForeArm, D.J.LeftHand]), v = new THREE.Vector3();
    const on = i => { let b = 0; for (let z = 1; z < 4; z++) if (sw.getComponent(i, z) > sw.getComponent(i, b)) b = z; return arm.has(si.getComponent(i, b)); }, tt = i => v.fromBufferAttribute(P, i).sub(h).dot(ax), texel = (U, V0) => { const j = (Math.min(cv.height - 1, Math.max(0, Math.floor(V0 * cv.height))) * cv.width + Math.min(cv.width - 1, Math.max(0, Math.floor(U * cv.width)))) * 4; return [px[j] / 255, px[j + 1] / 255, px[j + 2] / 255]; };
    const uvAt = (a, b, c, p, q, r) => { const t = p + q + r; return [(uv.getX(a) * p + uv.getX(b) * q + uv.getX(c) * r) / t, (uv.getY(a) * p + uv.getY(b) * q + uv.getY(c) * r) / t]; }, col = (a, b, c) => { const s = [0, 0, 0]; for (const [p, q, r] of [[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]]) { const t = texel(...uvAt(a, b, c, p, q, r)); for (let i = 0; i < 3; i++) s[i] += t[i] / 4; } return s; };
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), T3 = []; for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2]; if (on(a) && on(b) && on(c)) { va.fromBufferAttribute(P, a); vb.fromBufferAttribute(P, b).sub(va); vc.fromBufferAttribute(P, c).sub(va); T3.push({ t, a, b, c, m: (tt(a) + tt(b) + tt(c)) / 3, c3: col(a, b, c), A: vb.cross(vc).length() }); } }
    const lum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, end = T3.filter(o => o.m > L * 0.35), sk = [0, 0, 0]; let ws = 0; for (const o of end) { ws += o.A; for (let i = 0; i < 3; i++) sk[i] += o.c3[i] * o.A; } if (!ws) return null; for (let i = 0; i < 3; i++) sk[i] /= ws; // 손끝 쪽 = 확실한 살색
    const skin = c => Math.hypot(c[0] - sk[0], c[1] - sk[1], c[2] - sk[2]) < 0.3 && Math.abs(lum(c) - lum(sk)) < 0.24, cloth = T3.filter(o => o.m > -L * 0.5 && !skin(o.c3)), cl = cloth.map(o => o.m).sort((p, q) => p - q), bare = cl.length < 12, e1 = new THREE.Vector3(1, 0, 0).addScaledVector(ax, -ax.x).normalize(), e2 = ax.clone().cross(e1), ang = p => Math.atan2(p.dot(e2), p.dot(e1)), sec = Array(12).fill(-9);
    for (const o of cloth) for (const i of [o.a, o.b, o.c]) { va.fromBufferAttribute(P, i).sub(h); const z = Math.min(11, Math.floor((ang(va) / TAU + 0.5) * 12)); sec[z] = Math.max(sec[z], o.m); }
    const ends = sec.filter(z => z > -9).sort((p, q) => p - q), tc = bare ? -L * 0.12 : Math.min(L * 0.3, Math.max(cl[Math.floor(cl.length * 0.5)], (ends[1] == null ? 0 : ends[1]) - 0.006)); // 자를 자리: 소매 끝 — 둘레를 열두 쪽으로 나눠 가장 짧은 쪽에 맞춘다 (맨팔이면 손목)
    const A = { position: Array.from(P.array), uv: Array.from(uv.array), skinIndex: Array.from(si.array), skinWeight: Array.from(sw.array), normal: Array.from(g.attributes.normal.array) }, ss = { position: 3, uv: 2, skinIndex: 4, skinWeight: 4, normal: 3 }; if (g.attributes.hn) { A.hn = Array.from(g.attributes.hn.array); ss.hn = 3; } const mo = g.morphAttributes.position && Array.from(g.morphAttributes.position[0].array), M = new Map(), rim = []; let nv = n;
    const mid = (i, j) => { const key = i < j ? i + ',' + j : j + ',' + i; if (M.has(key)) return M.get(key); const f = (tc - tt(i)) / (tt(j) - tt(i)); for (const z in A) for (let q = 0; q < ss[z]; q++) { const x0 = A[z][i * ss[z] + q], x1 = A[z][j * ss[z] + q]; A[z].push(z === 'skinIndex' || z === 'skinWeight' ? x0 : x0 + (x1 - x0) * f); } if (mo) mo.push(0, 0, 0); rim.push(nv); M.set(key, nv); return nv++; };
    const arms = new Set(T3.map(o => o.t)), keep = [];
    // 다른 뼈에 잘못 묶인 손 조각도 뺀다. 손 둘레에는 늘어진 옷자락도 있어서(빼면 구멍이 나 윤곽 껍질이 하얗게 비친다) 이어진 모양으로 가른다: 손에만 붙은 섬이면 손, 몸과 이어져 있으면 옷
    const stray = new Set(), zone = [], edge = []; { const key = i => Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4), body = new Set(), hk = new Set(); for (const o of T3) if (o.m > tc) for (const i of [o.a, o.b, o.c]) hk.add(key(i));
      for (let t = 0; t < ix.length; t += 3) { if (arms.has(t)) continue; const q = [ix[t], ix[t + 1], ix[t + 2]]; let n0 = 0, n1 = 0; for (const i of q) { const a = tt(i), d = v.length(); if (a > tc && d < 0.24) n0++; if (d < 0.27) n1++; } if (n0 === 3) zone.push([t, q.map(key), q]); else if (n1) { for (const i of q) body.add(key(i)); if (n0 && !bare && skin(col(...q))) edge.push([t, q.map(key)]); } }
      const isle = L => { const own = new Map(), up = L.map((_, i) => i), fl = L.map(() => 0), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; L.forEach((z, i) => { for (const k of z[1]) { if (own.has(k)) up[root(own.get(k))] = root(i); own.set(k, i); } }); L.forEach((z, i) => { for (const k of z[1]) fl[root(i)] |= (body.has(k) ? 1 : 0) | (hk.has(k) ? 2 : 0); }); return L.map((z, i) => fl[root(i)]); };
      const f1 = isle(zone), both = []; zone.forEach((z, i) => { if (f1[i] === 2 || (f1[i] === 3 && skin(col(...z[2])))) stray.add(z[0]); else if (f1[i] === 3) both.push(z); }); const f2 = isle(both); both.forEach((z, i) => { if (!(f2[i] & 1)) stray.add(z[0]); }); for (const z of zone) if (stray.has(z[0])) z[1].forEach(k => hk.add(k)); for (const z of edge) if (z[1].some(k => hk.has(k))) stray.add(z[0]); } // 손과 옷이 한 덩어리로 붙은 모델(외계인)은 살색을 빼고, 그러면 떨어지는 섬도 손. 자르는 자리에 걸친 살색 조각도
    for (let t = 0; t < ix.length; t += 3) { const q = [ix[t], ix[t + 1], ix[t + 2]]; if (!arms.has(t)) { if (!stray.has(t)) keep.push(...q); continue; } const ins = q.map(i => tt(i) <= tc), z = ins.filter(Boolean).length; if (z === 3) keep.push(...q); else if (z) { const o = []; for (let i = 0; i < 3; i++) { const u = q[i], w = q[(i + 1) % 3]; if (ins[i]) o.push(u); if (ins[i] !== ins[(i + 1) % 3]) o.push(mid(u, w)); } for (let i = 1; i + 1 < o.length; i++) keep.push(o[0], o[i], o[i + 1]); } }
    if (rim.length < 5) return null; const ctr = new THREE.Vector3(), rp = rim.map(i => new THREE.Vector3(A.position[i * 3], A.position[i * 3 + 1], A.position[i * 3 + 2])); rp.forEach(q => ctr.add(q)); ctr.multiplyScalar(1 / rp.length); const rs = rp.map(q => q.distanceTo(ctr)).sort((p, q) => p - q), r = rs[Math.floor(rs.length * 0.6)], rm = rs[Math.floor(rs.length * 0.95)];
    // 잘린 끝을 막는다: 소매면 옷감 색으로 살짝 안으로 들어간 판 (속이 검게 비어 보이지 않게), 맨팔이면 살색
    const ru = rim.map(i => [A.uv[i * 2], A.uv[i * 2 + 1]]).map(q => [q, texel(...q)]), r2 = ru.filter(q => skin(q[1]) === bare).sort((p, q) => lum(p[1]) - lum(q[1])), cu = (r2.length ? r2[Math.floor(r2.length * 0.7)] : ru[0])[0];
    const body = keep.length; { const best = Array(18).fill(null); rim.forEach((i, q) => { const p = rp[q].clone().sub(ctr), a = ang(p), z = Math.min(17, Math.floor((a / TAU + 0.5) * 18)), L2 = p.length(); if (!best[z] || L2 > best[z][1]) best[z] = [i, L2, a]; }); const R2 = best.filter(Boolean).sort((p, q) => p[2] - q[2]).map(z => z[0]); const add = (i, back) => { for (const z in A) for (let q = 0; q < ss[z]; q++) A[z].push(z === 'position' ? (i < 0 ? ctr.getComponent(q) : A.position[i * 3 + q]) - ax.getComponent(q) * back : z === 'normal' || z === 'hn' ? ax.getComponent(q) : z === 'uv' ? cu[q] : A[z][(i < 0 ? R2[0] : i) * ss[z] + q]); if (mo) mo.push(0, 0, 0); return nv++; };
      const c0 = add(-1, 0.01), ed = R2.map(i => add(i, 0)); for (let i = 0; i < ed.length; i++) keep.push(c0, ed[i], ed[(i + 1) % ed.length]); }
    const g2 = new THREE.BufferGeometry(); for (const z in A) g2.setAttribute(z, new THREE.BufferAttribute(z === 'skinIndex' ? new Uint16Array(A[z]) : new Float32Array(A[z]), ss[z])); if (mo) { g2.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(mo), 3)]; g2.morphTargetsRelative = g.morphTargetsRelative; } g2.setIndex(keep); g2.boundingBox = g.boundingBox; g2.computeBoundingSphere();
    const gh = new THREE.BufferGeometry(); for (const z in g2.attributes) gh.setAttribute(z, g2.attributes[z]); Object.assign(gh, { morphAttributes: g2.morphAttributes, morphTargetsRelative: g2.morphTargetsRelative, boundingBox: g2.boundingBox, boundingSphere: g2.boundingSphere }); gh.setIndex(keep.slice(0, body)); // 윤곽선용: 막은 판은 뺀다 (소매 속이 윤곽 색으로 차지 않게)
    return (D.stlCut = { g: g2, gh, odd: [stray.size, zone.length - stray.size], skin: sk, bare, r, rm, c: ctr.applyMatrix4(WM[D.J.LeftHand].clone().invert()) });
  }
  function handOf(D, scene) { // 이 모델의 손 (장면마다 하나씩 만들어 두고 되쓴다)
    let H0 = HANDS.get(D); if (H0 && H0.sc === scene) return H0; const ct = cutOf(D); if (!ct) return null; if (HANDS.size && [...HANDS.values()][0].sc !== scene) HANDS = new Map(); // 새 시험장
    const c = ct.skin.map(z => z * 0xf0 / 255), mt = new THREE.MeshLambertMaterial({ color: new THREE.Color(c[0], c[1], c[2]), vertexColors: true, flatShading: true, side: THREE.DoubleSide }), m = new THREE.Group(), hand = new THREE.Mesh(handGeo(ct.r / HK.s, ct.bare), mt), jt = new THREE.Mesh(jointGeo(), mt);
    for (const o of [hand, jt]) { o.castShadow = o.receiveShadow = true; o.userData.realOk = 1; o.frustumCulled = false; m.add(o); } m.visible = false; scene.add(m); H0 = { sc: scene, D, ct, m, hand, jt, kit: dress(m, newU(), false, null, [[3.4, 0.22], [1.3, 1]]) }; HANDS.set(D, H0); return H0;
  }
  const modelOf = m => { let g = null; if (m && m.carve) m.carve.traverse(o => { if (!g && o.userData && o.userData.D && o.userData.B) g = o; }); return g; };
  function handOff() { if (!HON) return; const { H0, sw } = HON; H0.m.visible = false; sw.forEach(o => { o.geometry = H0.D.geo; }); HON = null; }
  function handOn(root, EX, w, g) { // 추궁 내내: 벙어리장갑 손을 접고 손가락 편 손을 손목에. w 0 = 늘어뜨린 손 · 1 = 책상을 짚은 손
    const D = g.userData.D, B = g.userData.B, bh = B[D.J.LeftHand], bf = B[D.J.LeftForeArm]; if (HON && (HON.H0.D !== D || HON.root !== root || HON.H0.sc !== EX.scene)) handOff(); const H0 = handOf(D, EX.scene); if (!H0) return;
    if (!HON) { const sw = []; root.traverse(o => { if (o.isSkinnedMesh && o.geometry === D.geo) { sw.push(o); o.geometry = o.userData.stlHull ? H0.ct.gh : H0.ct.g; } }); HON = { H0, root, sw }; } H0.m.visible = true; root.updateMatrixWorld(true);
    const ct = H0.ct, j = ct.c.clone().applyMatrix4(bh.matrixWorld), f0 = new THREE.Vector3().setFromMatrixPosition(bh.matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(bf.matrixWorld)).normalize(), ry = root.rotation.y, out = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)), basis = (f, u0) => { const r = u0.clone().cross(f).normalize(), u = f.clone().cross(r); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f)); };
    const q0 = basis(f0, out.addScaledVector(f0, -out.dot(f0)).normalize()), q1 = basis(new THREE.Vector3(-0.14, 0, 1).normalize(), new THREE.Vector3(0, 1, 0)), top = EX.paper ? EX.paper.position.y - 0.002 : 0.742;
    H0.hand.quaternion.copy(q0).slerp(q1, w); H0.hand.scale.setScalar(HK.s); H0.hand.position.copy(j).addScaledVector(f0, 0.016); H0.hand.position.y = lerp(H0.hand.position.y, top + HK.drop * HK.s, w);
    const a = j.addScaledVector(f0, ct.bare ? -0.012 : -0.016), b = new THREE.Vector3(0, 0.006, 0.016).applyQuaternion(H0.hand.quaternion).add(H0.hand.position), d = b.sub(a), jr = ct.bare ? ct.rm * 0.95 : Math.min(ct.r * 0.84, 0.05); H0.jt.position.copy(a); H0.jt.scale.set(jr, jr * 0.94, d.length()); H0.jt.quaternion.copy(basis(d.normalize(), out.set(0, 1, 0.3).addScaledVector(d, -(d.y + d.z * 0.3)).normalize()));
    setKit(H0.kit, { k: 0, s: 0, g: 0, grn: 0, wipe: 1, rim: (S.A ? 1 : 0) * w, col: COLS.ice }, S.ht || 0);
  }
  let SHD = null; // 그림자를 잠깐 꺼 둔 감독관
  function shade(m) { // 추궁하는 감독관의 몸 그림자가 시험지 위쪽을 덮지 않게 끈다 (짚은 손의 그림자는 남는다 · 로봇은 짚는 팔). 돌아간 뒤 unshade. 늦게 실린 모델도 놓치지 않게 추궁 동안 매 장면 본다
    if (!SHD || SHD.m !== m) { unshade(); SHD = { m, list: [] }; } for (const r of [m.root, m.carve]) if (r) r.traverse(o => { if (o.isMesh && o.castShadow && !(m.robot && m.arms[1] === o.parent)) { o.castShadow = false; SHD.list.push(o); } });
  }
  function unshade() { if (SHD) { SHD.list.forEach(o => { o.castShadow = true; }); if (SHD.m.robot) SHD.m.root.rotation.x = 0; SHD = null; } }
  function leanHand(root, EX, w) { // 감독관이 내 책상 앞쪽을 왼손으로 짚는다 (팔이 한 조각이라 어깨에서 돌린다 — proctor-carve.js aimArm 과 같은 방법)
    const h = headBox(root); if (!h || w <= 0) return; const g = h.g, D = g.userData.D, B = g.userData.B, ja = D.J.LeftArm, jh = D.J.LeftHand; if (ja == null || jh == null) return;
    root.updateMatrixWorld(true); _s.setFromMatrixPosition(B[ja].matrixWorld); _v.setFromMatrixPosition(B[jh].matrixWorld).sub(_s).normalize(); _w.set(EX.my.x + V.hand[0], V.hand[1], EX.my.z + V.hand[2]).sub(_s).normalize();
    _q1.setFromUnitVectors(_v, _w); _q1.copy(_q2.identity().slerp(_q1, w)); B[ja].parent.getWorldQuaternion(_q2); B[ja].quaternion.premultiply(_q2.clone().invert().multiply(_q1).multiply(_q2)); root.updateMatrixWorld(true);
  }
  function robotLean(m, EX, w) { // 로봇은 제 장갑 손 그대로(사람 손을 달지 않는다) 왼팔을 어깨에서 돌려 책상에 얹는다. 떠서 흔들리는 몸은 그대로, 손은 책상에 붙어 있게 매 장면 다시 잰다
    const a = m.arms && m.arms[1]; m.root.rotation.x = RL.lean * w; if (!a || w <= 0 || m.emp && m.emp.g.visible) return; m.root.updateMatrixWorld(true); _s.setFromMatrixPosition(a.matrixWorld);
    _w.set(EX.my.x + V.hand[0], (EX.paper ? EX.paper.position.y : 0.744) + RL.up, EX.my.z + RL.z).sub(_s).normalize(); a.parent.getWorldQuaternion(_q2); _q1.setFromUnitVectors(_v.set(0, -1, 0), _w.applyQuaternion(_q2.invert())); a.quaternion.slerp(_q1, w); }
  const RL = { lean: 0.08, up: 0.055, z: -0.27, bk: 0.12 }; // 로봇: 몸을 숙이는 각 · 손 가운데가 책상에서 뜨는 높이(장갑 굵기의 절반) · 손이 닿는 앞뒤 자리(m) · 사람보다 물러서는 거리(m, 팔이 곧아서 가까이 서면 손이 시험지 가운데까지 온다)
  // 추궁 장면 카메라: 시험지와 앞에 선 감독관이 같이 보이게 고개를 조금 든다
  function alibiCam(dt, EX, cam) { const A = S.A || S.tail; if (!A) return; const on = !!S.A && A.st !== 'out'; if (!S.A && A.w <= 0) { S.tail = null; return; } // tail: 변명이 안 통해 적발로 넘어가는 동안 고개·감독관 자리를 이어 준다
    A.w = on ? Math.min(1, A.w + dt / 0.45) : Math.max(0, A.w - dt / 0.35); if (E.layout !== 'room' || !EX.my) return; const w = smooth(A.w), AC = V.cam, wc = w * V.see;
    const m = EX.staff[A.i], c = A.s.check || (S.A ? null : { k: 1 }); if (m && m.robot) A.bk = RL.bk; if (m && m.root && A.walk && c) { const k = smooth(c.k || 0) * (on ? 1 : w), o = m.carve && m.carve.parent !== m.root ? m.carve : m.root, dx = (EX.my.x + AC.sx - o.position.x) * k; for (const z of o === m.root ? [o] : [o, m.root]) { z.position.x += dx; z.position.z += (AC.sz - (A.bk || 0)) * k; const y = Math.atan2(EX.eye.x - z.position.x, EX.eye.z - z.position.z), d = Math.atan2(Math.sin(y - z.rotation.y), Math.cos(y - z.rotation.y)); z.rotation.y += d * k * k; } if (m.carve && m.carve.visible) m.carve.rotation.x += AC.lean * smooth(A.hand || 0); } // 추궁하는 감독관은 책상 바로 앞 가운데에 선다 (변명 줄을 가리지 않게)
    { const want = S.A && A.st !== 'come' && A.st !== 'out' ? 1 : 0; A.hand = clamp((A.hand || 0) + (want ? dt / 0.28 : -dt / 0.25), 0, 1); if (m && m.root && A.walk) shade(m); if (m && m.robot && A.walk) robotLean(m, EX, smooth(A.hand)); else if (m && m.carve && m.carve.visible && A.walk && !EX.candle) { const hw = smooth(A.hand), g = modelOf(m); leanHand(m.carve, EX, hw); if (g) handOn(m.carve, EX, hw, g); } S.bk = A.s; }
    cam.position.y += AC.dy * wc; cam.position.z += AC.dz * wc; let pit = AC.pitch; const hb = m && m.carve && m.carve.visible ? headBox(m.carve) : null; // 키 큰 감독관(아테네·용궁·은하)이면 눈이 화면 위 AC.eyeY 아래로 오게 고개를 더 든다
    if (hb && (!A.walk || !c || (c.k || 0) > 0.5)) { m.carve.updateMatrixWorld(true); const e = headPt(hb, 0.5, 0.45, 0.8), el = Math.atan2(e.y - cam.position.y, Math.hypot(e.x - cam.position.x, e.z - cam.position.z)), need = clamp(el - Math.atan((1 - AC.eyeY / 180) * Math.tan(AC.fov * Math.PI / 360)) - pit, 0, AC.upMax); if (A.bk == null) A.bk = clamp((e.y - 1.31) * 1.2, 0, 0.16); S.ey = e.y; A.lift = A.lift == null && A.t < 0.02 ? need : (A.lift || 0) + (need - (A.lift || 0)) * (1 - Math.exp(-dt * 12)); }
    pit += A.lift || 0; cam.rotation.x = lerp(cam.rotation.x, pit, wc); cam.rotation.y = lerp(cam.rotation.y, AC.yaw, wc); const f = lerp(cam.fov, AC.fov, wc); cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const pj = v => { v.project(cam); return v.z > 1 ? null : [(v.x + 1) * 320, (1 - v.y) * 180]; }; A.eyeP = hb ? pj(headPt(hb, 0.5, 0.4, 0.86)) : null; // 화면 위로 벗어나 있어도 시선 줄의 방향은 진짜 눈에서 온다
    const pp = EX.paper && EX.paper.position, pg = EX.paper && EX.paper.geometry.parameters; if (pp && pg) A.edge = [[-1, -1], [-1, 1], [1, 1]].map(([x, z]) => pj(_v.set(pp.x + x * pg.width / 2, pp.y, pp.z + z * pg.height / 2))); }

  // ---------- 2D 그리기 도구 ----------
  const rr = (b, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); b.beginPath(); b.moveTo(x + r, y); b.arcTo(x + w, y, x + w, y + h, r); b.arcTo(x + w, y + h, x, y + h, r); b.arcTo(x, y + h, x, y, r); b.arcTo(x, y, x + w, y, r); b.closePath(); };
  const tw = (b, s, sz) => { b.save(); b.font = `400 ${sz}px ${DOT}`; const w = b.measureText(s).width; b.restore(); return w; };
  const T = (b, s, x, y, sz, col, al) => { b.save(); b.font = `400 ${sz}px ${DOT}`; b.textAlign = al || 'left'; b.textBaseline = 'middle'; b.fillStyle = col || WH; b.fillText(s, x, y + sz * 0.06); b.restore(); };
  const line = (b, pts, col, lw, dash, off) => { b.save(); b.strokeStyle = col; b.lineWidth = lw; b.lineCap = 'round'; b.lineJoin = 'round'; if (dash) { b.setLineDash(dash); b.lineDashOffset = off || 0; } b.beginPath(); pts.forEach((p, i) => i ? b.lineTo(p[0], p[1]) : b.moveTo(p[0], p[1])); b.stroke(); b.restore(); };
  const dot = (b, x, y, r, col) => { b.save(); b.fillStyle = col; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); b.restore(); };
  const PILL = 'rgba(46,50,56,0.66)', EDGE = 'rgba(232,246,255,0.82)'; // 알약 바탕(밝은 시험장에서도 흰 글씨가 읽힌다) · 얇은 테
  // 알약 칸: 꼬리(tail: 'l'|'r'|'d'|'u', 꼬리 끝 [tx, ty])가 있으면 말풍선
  function pill(b, x, y, w, h, o = {}) {
    b.save(); b.globalAlpha *= o.a == null ? 1 : o.a; if (o.sc != null && o.sc !== 1) { const ox = o.ox == null ? x + w / 2 : o.ox, oy = o.oy == null ? y + h / 2 : o.oy; b.translate(ox, oy); b.scale(o.sc, o.sc); b.translate(-ox, -oy); }
    const r = o.r == null ? h / 2 : o.r; b.fillStyle = o.fill || PILL; b.strokeStyle = o.edge || EDGE; b.lineWidth = o.lw || 0.9; b.lineJoin = 'round';
    const t = o.tail; b.beginPath(); const R = Math.min(r, w / 2, h / 2 - (t && (t[0] === 'l' || t[0] === 'r') ? 3.8 : 0)); // 옆 꼬리는 곧은 변 위에 (둥근 끝에 붙으면 이음매가 보인다)
    b.moveTo(x + R, y); if (t && t[0] === 'u') { b.lineTo(t[1] - 4, y); b.lineTo(t[1], t[2]); b.lineTo(t[1] + 4, y); } b.arcTo(x + w, y, x + w, y + h, R);
    if (t && t[0] === 'r') { b.lineTo(x + w, clamp(t[2], y + R * 0.6, y + h - R * 0.6) - 3.4); b.lineTo(t[1], t[2]); b.lineTo(x + w, clamp(t[2], y + R * 0.6, y + h - R * 0.6) + 3.4); } b.arcTo(x + w, y + h, x, y + h, R);
    if (t && t[0] === 'd') { b.lineTo(t[1] + 4, y + h); b.lineTo(t[1], t[2]); b.lineTo(t[1] - 4, y + h); } b.arcTo(x, y + h, x, y, R);
    if (t && t[0] === 'l') { b.lineTo(x, clamp(t[2], y + R * 0.6, y + h - R * 0.6) + 3.4); b.lineTo(t[1], t[2]); b.lineTo(x, clamp(t[2], y + R * 0.6, y + h - R * 0.6) - 3.4); } b.arcTo(x, y, x + w, y, R); b.closePath(); b.fill(); b.stroke();
    if (o.fn) o.fn(); b.restore();
  }
  function tag(b, s, cx, cy, o = {}) { // 점 + 글씨 한 줄 알약. al: 'c' 가운데 · 'l' 왼쪽 끝 · 'r' 오른쪽 끝이 cx
    const sz = o.sz || 10, h = o.h || 18, d = o.dot === false ? 0 : 9, w = Math.ceil(tw(b, s, sz) + d + (o.px || 8) * 2), x = o.al === 'l' ? cx : o.al === 'r' ? cx - w : cx - w / 2, y = cy - h / 2;
    const X = clamp(x, o.x0 == null ? 4 : o.x0, W - 4 - w);
    pill(b, X, y, w, h, Object.assign({}, o, { fn: () => { if (d) dot(b, X + (o.px || 8) + 2.4, cy, 2.5, o.dot || SKY); T(b, s, X + (o.px || 8) + d, cy, sz, o.col || WH); } })); return { x: X, y, w, h };
  }
  // 뜨고 사라지는 조각들: 0~1 을 시간으로 (뜰 때 살짝 튀고, 사라질 때 작아지며)
  function pop(id, want, up, dn) { const a = S.an[id] || (S.an[id] = { v: 0, on: false, t: 0 }); if (want !== a.on) { a.on = want; a.t = 0; } a.t += S.dd; a.v = want ? Math.min(1, a.v + S.dd / (up || 0.18)) : Math.max(0, a.v - S.dd / (dn || 0.16)); return a.v; }
  const popo = v => ({ a: smooth(v), sc: lerp(0.82, 1, back(v)) });

  // ---------- 감독관 창에 누구를 보여 줄까 ----------
  const WN = { x: 181, y: 22, s: 58 };
  function headIn(i, loose) { let h = WORLD.staffHead ? WORLD.staffHead(i) : null; const X = WORLD.flk && WORLD.flk(), m = h && X && X.staff && X.staff[i];
    if (h && m && m.carve && m.carve.visible) { if (m._hb === undefined || m._hb && m._hb.r !== m.carve) { const b = headBox(m.carve); m._hb = b ? { r: m.carve, b } : null; } if (m._hb) { const b = m._hb.b, pj = (x, y, z) => { const p = headPt(b, x, y, z).project(X.cam); return p.z > 1 ? null : [(p.x + 1) * 320, (1 - p.y) * 180]; }, e = pj(0.5, 0.4, 0.86), c = pj(0.5, 0.5, 0.5), t = pj(0.5, 1, 0.5), n = pj(0.5, 0, 0.6), l = pj(0, 0.5, 0.5), r = pj(1, 0.5, 0.5), f = pj(0.5, 0.5, 1), k = pj(0.5, 0.5, 0); if (e && c && t && n && l && r && f && k) { const xs = [l[0], r[0], f[0], k[0]]; h = { x: c[0], y: c[1], top: t[1], chin: n[1], hw: Math.max(6, (Math.max(...xs) - Math.min(...xs)) / 2), ex: e[0], ey: e[1] }; } } }
    else if (h && m && X && m._stl) { const bb = bodyBox(m), r = m.root.position; if (bb) { const pj = y => { _w.set(r.x, r.y + bb.h * y, r.z).project(X.cam); return _w.z > 1 ? null : [(_w.x + 1) * 320, (1 - _w.y) * 180]; }, t = pj(0.96), n = pj(0.66), e = pj(0.79); if (t && n && e) h = { x: e[0], y: (t[1] + n[1]) / 2, top: t[1], chin: n[1], hw: Math.max(6, (n[1] - t[1]) * 0.75), ex: e[0], ey: e[1] }; } }
    if (h && h.ex == null) { h.ex = h.x; h.ey = lerp(h.top, h.chin, 0.62); } return loose ? (h && h.x > -40 && h.x < W + 40 && h.chin > 6 ? h : null) : h && h.x > 14 && h.x < W - 14 && h.chin > 18 && h.top < H - 30 && h.y > 6 ? h : null; }
  function focus(liveNow) {
    const w = S.win; let best = null, bp = 0;
    if (liveNow && E.layout === 'room' && E.view === 'paper') E.staff.forEach((s, i) => { if (!eyes(s) || s.out || s.blink > 0) return; const r = rec(s); let p = 0;
      if (looking(s)) p = 30 - Math.min(9, dist(s) || 5); else if (soon(s)) p = 20 - Math.min(9, dist(s) || 5); else if (S.lv >= 3 && (r.gain < 1.5 || r.fit < 0.9) && s === w.s) p = 10;
      if (p > bp) { bp = p; best = i; } });
    const on = best != null; if (on && (w.i !== best || E.staff[best] !== w.s)) { w.i = best; w.s = E.staff[best]; w.since = 0; S.wh = 0; if (w.a > 0.2) w.a = 0.2; PS.has = false; }
    w.since += S.dd; w.a = on ? Math.min(1, w.a + S.dd / 0.18) : Math.max(0, w.a - S.dd / 0.2); if (w.a <= 0 && !on) { w.i = -1; w.s = null; } return on;
  }
  function frame(b, grn, v, holo, arcK, hot) { // 감독관 창: 둥근 네모 + 사람 홀로그램 + 바깥 가는 호(남은 시간)
    const { x, y, s } = WN, e = smooth(v), cx = x + s / 2, cy = y + s / 2; if (e <= 0.01) return; const c1 = grn ? '116,255,142' : hot ? '255,236,228' : '190,236,255';
    b.save(); b.globalAlpha *= e; b.translate(cx, cy); b.scale(lerp(0.9, 1, back(v)), lerp(0.55, 1, ease(v))); b.translate(-cx, -cy);
    b.save(); rr(b, x, y, s, s, grn ? 6 : 9); b.clip(); b.fillStyle = grn ? 'rgba(6,30,14,0.72)' : holo > 0.5 ? 'rgba(58,118,150,0.62)' : 'rgba(40,54,64,0.72)'; b.fillRect(x, y, s, s);
    if (PS.has) { b.save(); b.globalCompositeOperation = 'lighter'; b.imageSmoothingEnabled = true; const j = v < 1 ? (hash(Math.floor(S.dnow * 30)) - 0.5) * 8 * (1 - v) : 0; b.drawImage(PS.cv, x + j, y, s, s); b.restore(); }
    b.globalAlpha *= 0.16; b.fillStyle = `rgb(${c1})`; const off = (S.dnow * 9) % 3; for (let yy = y - 3 + off; yy < y + s; yy += 3) b.fillRect(x, yy, s, 1); b.restore();
    if (holo > 0.5) for (let i = 0; i < 3; i++) { const h = hash(Math.floor(S.dnow * 7) + i * 9.1); if (h > 0.45) { b.fillStyle = `rgba(${c1},${0.5 * h})`; b.fillRect(x - 4 + hash(i + Math.floor(S.dnow * 7)) * s * 0.7, y + h * s, 10 + 16 * hash(h * 9), 1.2); } }
    b.strokeStyle = `rgba(${c1},0.95)`; b.lineWidth = 1.1; rr(b, x, y, s, s, grn ? 6 : 9); b.stroke();
    if (grn) { const q = 9, o = 4; b.lineWidth = 1.2; b.beginPath(); for (const [px, py, sx, sy] of [[x - o, y - o, 1, 1], [x + s + o, y - o, -1, 1], [x - o, y + s + o, 1, -1], [x + s + o, y + s + o, -1, -1]]) { b.moveTo(px + sx * q, py); b.lineTo(px, py); b.lineTo(px, py + sy * q); } b.stroke(); }
    else { b.lineWidth = 1; b.strokeStyle = 'rgba(232,246,255,0.35)'; rr(b, x - 4, y - 4, s + 8, s + 8, 12); b.stroke(); if (arcK > 0) { const per = (s + 8) * 4 - 20; b.strokeStyle = 'rgba(244,252,255,0.98)'; b.lineWidth = 1.8; b.setLineDash([per * clamp(arcK, 0, 1), per * 2]); rr(b, x - 4, y - 4, s + 8, s + 8, 12); b.stroke(); b.setLineDash([]); } }
    b.restore();
  }
  function gaze(b, x0, y0, x1, y1, cut, v, hot) { // 시선 줄: cut(0~1) 자리에서 끊기면 조각으로 흩어진다. 1 이면 끝까지 닿는다
    if (v <= 0.01) return; const n = S.dnow, g = smooth(v), at = f => [lerp(x0, x1, f), lerp(y0, y1, f)], col = hot ? '255,228,220' : '224,246,255';
    b.save(); b.globalAlpha *= g; const e = cut >= 1 ? Math.min(1, g) : cut * Math.min(1, v * 1.3);
    const gr = b.createLinearGradient(x0, y0, ...at(Math.max(e, 0.02))); gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(1, `rgba(${col},${cut >= 1 ? 0.8 : 0.55})`); line(b, [at(0), at(e)], gr, hot ? 1.8 : 1.4);
    if (cut >= 1) { for (let i = 0; i < 3; i++) { const f = (n * 0.9 + i / 3) % 1, p = at(f * e); dot(b, p[0], p[1], 1.7, `rgba(${col},${0.9 * (1 - f * 0.4)})`); } }
    else { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; for (let i = 0; i < 11; i++) { const h = hash(i * 3.3), f = cut + ((h + n * (0.16 + 0.1 * hash(i))) % 1) * (0.9 - cut), a = 1 - (f - cut) / (0.9 - cut), p = at(f), sp = (hash(i * 7.1) - 0.5) * 22 * (1 - a), l = 2 + 3 * hash(i * 5.7); line(b, [[p[0] + nx * sp, p[1] + ny * sp], [p[0] + nx * sp + dx / L * l, p[1] + ny * sp + dy / L * l]], `rgba(${col},${0.85 * a})`, 1.2); } }
    b.restore();
  }
  function dots3(b, x, cy, r, o = {}) { // 무사히 지나간 횟수 점 셋. 막 찬 점은 고리가 퍼진다
    for (let i = 0; i < V.need; i++) { const on = i < r.n, px = x + i * 9.4, nw = on && i === r.n - 1 && r.gain < 0.7 ? r.gain / 0.7 : 1; if (on) dot(b, px, cy, 2.9 * (nw < 1 ? back(nw * 1.6) : 1), o.col || SKY); else { b.save(); b.strokeStyle = 'rgba(226,244,255,0.75)'; b.lineWidth = 0.9; b.beginPath(); b.arc(px, cy, 2.4, 0, TAU); b.stroke(); b.restore(); }
      if (nw < 1) { b.save(); b.globalAlpha *= 1 - nw; b.strokeStyle = ICE; b.lineWidth = 1; b.beginPath(); b.arc(px, cy, 3 + nw * 8, 0, TAU); b.stroke(); b.restore(); } }
  }
  function writing(b, x, y, t) { // 종이에 글씨를 써 나가는 작은 그림 ('감독관 눈에는')
    b.save(); b.translate(x, y); b.strokeStyle = WH; b.lineWidth = 1; b.lineJoin = 'round'; b.beginPath(); b.moveTo(0, 0); b.lineTo(13, 0); b.lineTo(17, 4); b.lineTo(17, 19); b.lineTo(0, 19); b.closePath(); b.stroke(); b.beginPath(); b.moveTo(13, 0); b.lineTo(13, 4); b.lineTo(17, 4); b.stroke();
    const f = (t * 0.7) % 1, r = Math.min(2, Math.floor(f * 3)), q = f * 3 - r; for (let i = 0; i <= r; i++) { const yy = 6.5 + i * 4.4, e = i < r ? 11 : 11 * q; b.beginPath(); b.moveTo(3, yy); b.lineTo(3 + e, yy); b.stroke(); }
    const px = 3 + 11 * q, py = 6.5 + r * 4.4 + Math.sin(t * 26) * 0.5; b.fillStyle = WH; b.translate(px, py); b.rotate(-0.8); b.fillRect(1.8, -1.4, 10, 2.8); b.beginPath(); b.moveTo(0, 0); b.lineTo(2.2, -1.4); b.lineTo(2.2, 1.4); b.fill(); b.restore();
  }
  function turnArrow(b, x, y, r, t, v, lf) { // 곧 돌아본다: 머리 옆에서 빙 도는 점선 화살표 (lf: 왼쪽에 그린다)
    const n = 11, e = ease(v), m = lf ? -1 : 1, ry = r * 0.62, run = (t * 1.5) % 1, P = f => { const a = lerp(-0.62, 0.66, f) * Math.PI; return [x + m * Math.cos(a) * r, y + Math.sin(a) * ry]; }; b.save(); b.globalAlpha *= smooth(v);
    for (let i = 0; i < n; i++) { const f = i / n * e * 0.96, p = P(f), g = Math.max(0, 1 - Math.abs(((f - run) % 1 + 1.5) % 1 - 0.5) * 3); dot(b, p[0], p[1], 1.15 + 0.75 * g, `rgba(232,247,255,${0.7 + 0.3 * g})`); }
    const p1 = P(e), p0 = P(e - 0.05), an = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); b.translate(p1[0], p1[1]); b.rotate(an); b.fillStyle = ICE; b.beginPath(); b.moveTo(6, 0); b.lineTo(-2, -4); b.lineTo(-2, 4); b.closePath(); b.fill(); b.restore();
  }
  const meAt = () => [W / 2 - 34, H + 8]; // 시선 줄이 닿는 '나' (화면 아래)

  // ---------- 1·2단계: 지금 초록 중고 안경 화면 위에 (exam-art.js, hudStage 'used') ----------
  function begin(now0) { S.dd = S.dt0 == null ? 0 : clamp(now0 - S.dt0, 0, 0.1); S.dt0 = now0; S.dnow = now0; }
  const quiet = E0 => !!(E0.intro || E0.result || E0.start > 0 || E0.caught || E0.over || E0.dead || E0.stkCut || E0.breakT > 0);
  function drawUsed(k0, E0, t) {
    try { if (!cur() || E0 !== E || S.lv < 1 || E0.boss) return; begin(t); const b = k0.b, live = !quiet(E0) && !S.A, w = live && !warnOff() ? E.staff.filter(looking) : [], on = w.length > 0, near = w.slice().sort((a, c) => (dist(a) || 9) - (dist(c) || 9))[0];
      if (S.A) { drawAlibi(b, k0, t); return; }
      if (E0.layout === 'table' || E0.layout === 'home') { // 면접 탁자: 창 없이 이름표만
      }
      const A = E.hudAt || {}, ax = A.sx != null ? A.sx : 372, ay = A.sy != null ? A.sy : 40, v = pop('arr', on);
      if (v > 0) { const hot = E0.rising ? 1 : 0.55; for (let i = 0; i < 2; i++) { const f = (t * (E0.rising ? 1.9 : 1) + 0.28 - i * 0.28 + 1) % 1, yy = ay + lerp(-1.4, 1.4, (t * (E0.rising ? 1.9 : 1)) % 1); b.save(); b.globalAlpha *= smooth(v) * (0.4 + 0.6 * hot * Math.sin(Math.PI * f)); b.fillStyle = GRN; b.beginPath(); b.moveTo(ax + i * 10, yy - 2.6); b.lineTo(ax + 8 + i * 10, yy - 2.6); b.lineTo(ax + 4 + i * 10, yy + 3); b.closePath(); b.fill(); b.restore(); } if (A.sx != null) A.sx += 24; } // 의심이 느리게 오른다: 아래 화살표
      // 「인식 필터」: 화면에 보이는 감독관이면 머리 곁에 줄로 잇고, 안 보이면 의심 막대 밑에
      const i1 = near ? E.staff.indexOf(near) : S.lastI, hd = i1 != null && i1 >= 0 ? headIn(i1) : null; if (near) S.lastI = i1; const half = near && halfOn(near), v2 = pop('lab', on && !!hd && !half), v3 = pop('lab2', on && !hd && S.lv < 2);
      if (v2 > 0 && hd) { const lf = hd.x > 190, lx = lf ? hd.x - hd.hw - 22 : hd.x + hd.hw + 22, ly = clamp(hd.top + 6, 74, 250); green(b, '인식 필터', lx, ly, lf ? 'r' : 'l', v2); line(b, [[lx + (lf ? 1 : -1), ly + 5], [lx + (lf ? 8 : -8), ly + 13], [hd.x + (lf ? -1 : 1) * hd.hw * 0.9, ly + 13]], `rgba(116,255,142,${0.9 * smooth(v2)})`, 1.1); }
      if (v3 > 0) green(b, '인식 필터', ax - 48, ay + 15, 'l', v3);
      if (S.lv >= 2) { const show = focus(live && !warnOff()), w0 = S.win, s = w0.s, r = s ? rec(s) : null, hf = s && looking(s) && halfOn(s); if (w0.a > 0) frame(b, true, w0.a, hf ? 1 : 0, 0);
        const left = s && looking(s) ? clamp(1 - seeT(s) / V.half, 0, 1) : 0, vh = pop('half', live && !!(near && seeT(near) < V.half + 0.12), 0.08, 0.2); if (near) S.hl = clamp(1 - seeT(near) / V.half, 0, 1);
        if (vh > 0) { const x = 252, y = ay + 17, n = 5, s0 = `필터 ${(Math.ceil((S.hl || 0) * V.half * 10) / 10).toFixed(1)}초`, wl = tw(b, '필터 0.5초', 11) + 13; green(b, s0, x, y, 'l', vh, n * 9 + 6); for (let i = 0; i < n; i++) { const f = clamp((S.hl || 0) * n - i, 0, 1), X0 = x + wl + i * 9; b.save(); b.globalAlpha *= smooth(vh); b.strokeStyle = 'rgba(116,255,142,0.8)'; b.lineWidth = 0.8; b.strokeRect(X0, y - 4.5, 6.6, 9); b.fillStyle = GRN; b.fillRect(X0, y + 4.5 - 9 * f, 6.6, 9 * f); b.restore(); } }
        else if (on && !hd) green(b, '인식 필터', 252, ay + 17, 'l', pop('lab3', true)); if (!(on && !hd) || vh > 0) pop('lab3', false); }
    } catch (e) { oops('used', e); }
  }
  function green(b, s, x, y, al, v, ex) { // 초록 안경 글씨 (옅은 어두운 바탕: 밝은 벽에서도 읽히게)
    const w = tw(b, s, 11) + 10 + (ex || 0), X = al === 'r' ? x - w : al === 'c' ? x - w / 2 : x; b.save(); b.globalAlpha *= smooth(v); b.fillStyle = 'rgba(6,24,12,0.52)'; rr(b, X, y - 8, w, 16, 4); b.fill(); T(b, s, X + 5, y, 11, GRN); b.restore();
  }

  // ---------- 3단계부터: 스캔이 얼마나 됐나 (아래 바 채우기 + 시험지 글씨 칠하기) ----------
  //   바와 시험지가 이 값 하나(v 채운 만큼 0~1 · a 짙기)를 같이 쓴다 → 손을 떼거나 끊겨도 서로 어긋나지 않는다. 한 장면(t)에서 여러 번 불러도 한 번만 나아간다
  const capped = () => !!(E.it && E.it.capQ && E.it.capQ === E.qs[E.qi] && !E.ai && !E.fb); // 저전력 모드 · AI 성격 '신중': 오답 둘만 지우고 2/3 에서 읽기가 끝났다 (items.js scanEnd)
  function fill(t) {
    if (!cur()) return null; const q = E.qi + '|' + E.part, f = S.f || (S.f = { v: 0, a: 0, q, t, full: false, dt: 0 }), d = t === f.t ? 0 : clamp(t - f.t, 0, 0.1); f.t = t;
    if (f.q !== q) { f.q = q; f.v = f.a = 0; f.full = false; } // 다음 문제로: 앞 문제의 칠을 끌고 가지 않는다
    if (capped()) { if (!f.full) { f.full = true; f.dt = 0; } f.dt += d; f.a = f.v > 0 ? 1 - smooth((f.dt - V.keep) / V.gone) : 0; } // 여기까지가 다 읽은 것: 채운 데서 그대로 빠진다
    else if (E.scan > 0 && !E.ai && !E.fb) { if (f.full) { f.v = 0; f.full = false; } f.a = 1; f.v = f.v < E.scan ? Math.min(E.scan, f.v + d * 5) : Math.max(E.scan, f.v - d / V.drain); } // 읽는 중 (저장된 데서 이어 읽기처럼 건너뛸 때도 주르륵)
    else if (E.ai && (f.full || f.v > 0)) { if (!f.full) { f.full = true; f.dt = 0; } f.v = Math.min(1, f.v + d * 5); if (f.v >= 1) f.dt += d; f.a = 1 - smooth((f.dt - V.keep) / V.gone); } // 다 읽음: 가득 → 옅어지며 빠진다. 미리 읽힌 문제는 칠한 적이 없으니 그대로
    else if (f.full) { f.full = false; f.v = f.a = 0; }
    else { f.v = Math.max(0, f.v - d / V.drain); if (f.v <= 0) f.a = 0; } // 손을 떼 끊김: 빠르게 되돌아간다
    return f;
  }
  const paperSig = t => { if (typeof E === 'undefined' || !E || !theme()) return ''; const f = fill(t); return f && f.a > 0 && f.v > 0 ? Math.round(f.v * 400) + '/' + Math.round(f.a * 40) : ''; }; // world3d.js: 이 값이 바뀌면 시험지를 다시 그린다
  const INK = { mark: 'rgb(146,212,248)', line: 'rgb(40,150,215)', // 시험지 글씨를 덮는 형광펜 색(곱하기로 얹어 글씨는 그대로 진하다) · 읽는 자리의 얇은 세로 줄
    by: { human: 'rgb(76,118,142)', mirror: 'rgb(76,118,142)', afterlife: 'rgb(56,178,255)' } }; // 조명이 센 시험장에서도 하늘색으로 보이게 맞춘 값: 화면 전체가 밝게 뜨는 곳(인간 인증 · 거울 나라) · 붉은 불빛(저승)
  function paint(g, E0, q, t) { // 시험지 그림 좌표 720×1000: 문제 줄 → 보기 차례로 읽은 만큼 (글씨 자리는 exam-art.js paperSpans). 긴 지문은 drawPassage 가 같은 값 · 같은 색으로 칠한다
    const f = fill(t); if (!f || f.a <= 0 || f.v <= 0 || typeof gmkPipC !== 'undefined' && gmkPipC && g.canvas === gmkPipC) return; // 단추 카메라 작은 화면은 띄엄띄엄 그려서 칠하지 않는다
    const L = paperSpans(g, q, E0.qi), GAP = 40; if (!L.length) return; let left = f.v * (L.reduce((a, z) => a + z.w + GAP, 0) - GAP), at = null; g.save(); g.globalAlpha = f.a; g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.by[E0.T.id] || INK.mark;
    for (const z of L) { if (left < 0) break; const w = Math.min(z.w, left); if (w > 1) { rr(g, z.x, z.y, w, z.h, 10); g.fill(); } at = [z.x + w, z]; left -= z.w + GAP; }
    if (at && !f.full) { const z = at[1]; g.globalCompositeOperation = 'source-over'; g.fillStyle = INK.line; rr(g, at[0] - 2.5, z.y - z.h * 0.06, 5, z.h * 1.12, 2.5); g.fill(); } g.restore();
  }
  function fillBar(b, x, y, w, h, f, txt, on, t) { // 알약 안: 채운 색 + 필터가 걸렸을 때 지나가는 빛. 글씨는 이 위에 그린다. txt: 글씨가 놓인 칸 [[왼쪽, 오른쪽] …]
    b.save(); rr(b, x + 1, y + 1, w - 2, h - 2, h / 2); b.clip(); const X0 = x + 1, fx = X0 + (w - 2) * (f ? f.v : 0), has = !!f && f.a > 0 && f.v > 0;
    if (on) { const s = (t * 0.9) % 1.4, gr = b.createLinearGradient(x + w * (s - 0.25), 0, x + w * (s + 0.1), 0); gr.addColorStop(0, 'rgba(150,222,255,0)'); gr.addColorStop(0.7, 'rgba(150,222,255,0.42)'); gr.addColorStop(1, 'rgba(150,222,255,0)'); b.fillStyle = gr; b.fillRect(x, y, w, h); }
    if (has) { const al = b.globalAlpha; b.globalAlpha = al * f.a; const g1 = b.createLinearGradient(x, 0, x + w, 0); g1.addColorStop(0, 'rgba(52,128,186,0.96)'); g1.addColorStop(0.55, 'rgba(72,158,216,0.96)'); g1.addColorStop(1, 'rgba(64,146,206,0.96)'); b.fillStyle = g1; b.fillRect(X0, y, fx - X0, h);
      if (!f.full) { const G = 18, k = txt.reduce((m, [a, c]) => Math.min(m, smooth(Math.max(a - fx, fx - G - c) / 9)), 1); // 끝의 흰빛은 글씨 칸을 지날 때 거둔다 (흰 글씨가 묻히지 않게). 얇은 끝 선은 늘 남는다
        if (k > 0) { const g2 = b.createLinearGradient(fx - G, 0, fx, 0); g2.addColorStop(0, 'rgba(226,246,255,0)'); g2.addColorStop(1, `rgba(226,246,255,${0.8 * k})`); b.fillStyle = g2; b.fillRect(Math.max(X0, fx - G), y, Math.min(G, fx - X0), h); }
        b.fillStyle = `rgba(214,242,255,${0.45 + 0.5 * k})`; b.fillRect(fx - 1.1, y, 1.1, h); }
      b.globalAlpha = al; }
    b.restore(); return has;
  }
  function checkP(b, x, y, v) { // 다 읽음: 하늘색 점 + 체크
    if (v <= 0) return; b.save(); b.globalAlpha *= v; dot(b, x, y, 6.4 * back(v), SKY); b.strokeStyle = '#fff'; b.lineWidth = 1.6; b.lineCap = 'round'; b.lineJoin = 'round'; b.beginPath(); b.moveTo(x - 2.6, y + 0.2); b.lineTo(x - 0.6, y + 2.3); b.lineTo(x + 2.9, y - 2); b.stroke(); b.restore();
  }

  // ---------- 3단계부터: 스텔스 안경 화면 (틀 없음 · 알약 칸) ----------
  const SUS = { x: 320, y: 21 }, TM = { x: 560, y: 40 }, BAR = { x: 320, y: 339, w: 172, h: 22 };
  const anchors = E0 => { E0.hudAt = { st: 'stealth', sx: SUS.x + 46, sy: SUS.y, mid: [SUS.x - 57, SUS.y, 'free', 0], cx: TM.x, cy: TM.y, cw: 60, ccx: 606, ccy: 92 }; };
  function drawHud(k0, E0, t) {
    try { anchors(E0); if (!cur() || E0 !== E) return; begin(t); const b = k0.b; if (E0.caught || E0.over || E0.intro || E0.result) { if (E0.intro) clockP(b, E0, t); return; }
      if (S.A) { drawAlibi(b, k0, t); return; }
      const live = !quiet(E0), paper = E0.layout === 'room' && E0.view === 'paper' && E0.viewT > 0.6, seen = live ? E.staff.filter(looking) : [];
      susP(b, E0, t); clockP(b, E0, t); feverP(b, live);
      const sw = focus(live && !warnOff()); if (S.win.a > 0) window3(b, E0, t, sw);
      if (live && !warnOff()) tags3(b, E0, t);
      if (ab(4) && live && E0.layout === 'room' && !paper) floorTag(b, t); else pop('floor', false);
      bar(b, E0, t, seen, live, paper);
    } catch (e) { oops('hud', e); }
  }
  function other(b, E0, t) { const S0 = S; try { fresh(); S.lv = 3; begin(t); susP(b, E0, t); clockP(b, E0, t); } finally { S = S0; } } // [평행우주 EMP] 다른 우주의 스텔스 화면 한 장: 값만 바꾼 시험(E0)으로 그리고 내 상태는 되돌린다 (emp-glitch.js). 아래 바는 안 그린다: 잘린 조각이 시험지에 얼룩처럼 얹히고 '필터 준비' 글도 헷갈린다
  const eyeEx = E0 => E0.T.mech.includes('eyeline') && E0.eye != null; // AI 대면 면접: 의심이 아니라 시선이 바닥나면 떨어진다 → 위 알약은 '시선', 할 일이 없는 필터·알리바이 알약은 감춘다
  function susP(b, E0, t, full) { // 위 가운데: ● 의심 20% (오를 때 점이 붉게 뛴다, 칸이 왼쪽부터 찬다)
    const ey = !full && eyeEx(E0), val = full ? 1 : clamp(ey ? 1 - E0.eye : E0.sus, 0, 1), s = `${ey ? '시선' : '의심'} ${Math.round(val * 100)}%`, hot = full || E0.rising, w1 = tw(b, s, 11) + 30, w = S.sw = S.sw ? S.sw + (w1 - S.sw) * 0.25 : w1, h = 19, x = SUS.x - w / 2, y = SUS.y - h / 2, c = val > 0.7 ? RED : val > 0.4 ? AMB : SKY;
    pill(b, x, y, w, h, { fn: () => { b.save(); rr(b, x + 1, y + 1, w - 2, h - 2, h / 2 - 1); b.clip(); b.globalAlpha *= 0.34; b.fillStyle = c; b.fillRect(x, y, w * val, h); b.restore(); dot(b, x + 11, SUS.y, 2.7 + (hot ? 1.1 * (0.5 + 0.5 * Math.sin(t * 16)) : 0), hot ? RED : c); T(b, s, x + 19, SUS.y, 11, WH); } });
  }
  function clockP(b, E0, t) { // 오른쪽 위: 남은 시간 + 문제 번호
    const off = E0.finalQ || (typeof BOON !== 'undefined' && BOON.clockOff()), sec = Math.max(0, Math.ceil(E0.timeLeft) - (typeof ITEMS !== 'undefined' && ITEMS.clockLag ? ITEMS.clockLag(E0) : 0)), s = off ? '--:--' : `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`, low = !off && E0.timeLeft < 10;
    const w = 54, h = 21; pill(b, TM.x - w / 2, TM.y - h / 2, w, h, { edge: low ? RED : EDGE, fn: () => T(b, s, TM.x, TM.y, 13, low && Math.floor(t * 4) % 2 ? '#ffb4ac' : WH, 'center') }); const q = `${Math.min(E0.qi + 1, E0.qs.length)} / ${E0.qs.length}`, qa = 1 - (S.A ? smooth(S.A.w * 2) : 0); if (qa > 0.02) pill(b, TM.x - 19, TM.y + 14, 38, 14, { a: qa, lw: 0.7, fn: () => T(b, q, TM.x, TM.y + 21, 8, WH, 'center') });
  }
  function feverP(b, live) { // 남은 시간 왼쪽: 스캔 갈래 피버 타임이 켜져 있는 동안 남은 초 (세상이 왜 회색으로 느려졌는지)
    const left = typeof SCAN !== 'undefined' && SCAN.feverLeft ? SCAN.feverLeft() : 0, v = pop('fv', live && left > 0, 0.18, 0.2); if (left > 0) S.fv = left; if (v <= 0) return;
    if (E.hudAt) E.hudAt.cw = 112; // 정지 손목시계 일시정지 표시 · +5 는 이 알약 왼쪽으로 비킨다
    const p = popo(v); tag(b, `피버 ${(Math.ceil(Math.min(S.fv, left || 0) * 10) / 10).toFixed(1)}초`, TM.x - 33, TM.y, { al: 'r', h: 19, a: p.a, sc: p.sc, ox: TM.x - 33 });
  }
  function bar(b, E0, t, seen, live, paper) { // 아래 가운데 알약 줄: 지금 걸린 필터 + (4단계부터) 나를 보는 눈 수 + 스캔이 된 만큼 채운 색과 %
    const fits = E.staff.filter(s => eyes(s) && rec(s).ready).length, end = capped(), scanning = E0.scan > 0 && !E0.ai && !E0.fb && !end, act = seen.map(s => { const r = rec(s); return farOn(s) ? 'far' : r.ready ? 'fit' : halfOn(s) ? 'half' : 'dim'; });
    const nm = act.includes('dim') ? '인식 필터' : act.includes('half') ? '0.5초 필터' : act.includes('fit') ? '맞춤 필터' : act.includes('far') ? '거리 필터' : null, on = !!nm && live && !warnOff();
    if (E0.layout === 'home' || eyeEx(E0)) return; // 방에서 보는 시험: 나를 보는 건 웹캠뿐이라 필터를 걸 사람이 없다
    const tb = E0.layout === 'table', y = tb ? 350 : BAR.y, BH = tb ? 16 : BAR.h, w = BAR.w, x = BAR.x - w / 2, l3 = S.lv < 4 || paper || E0.layout !== 'room', RB = EMPG.back(E0), f = RB != null ? { v: RB, a: 1, full: false, dt: 0 } : fill(t), back0 = f.a > 0 && f.v > 0 && !f.full && !E0.ai && !E0.fb, txt = RB != null ? '다시 켜는 중' /* 평행우주 EMP 에 맞은 동안: 바가 스캔 대신 다시 켜지는 만큼 찬다 */ : (scanning || back0) && !on ? '읽는 중' : (E0.ai || end) && !E0.fb && (!on || f.full && f.dt < V.say) ? '다 읽었어요' : l3 ? (on ? nm : fits ? `맞춤 필터 ${fits}회` : '필터 준비') : `시선 ${warnOff() ? 0 : seen.length}`;
    const sz = tb ? 9 : 10, pv = pop('pct', scanning || RB != null, 0.1, 0.12), dv = pop('done', !!(E0.ai && !E0.fb) && RB == null, 0.16, 0.16), safe = RB == null && !l3 && !seen.length && !warnOff() && !E.staff.some(soon), xr = x + w - 11; if (f.a > 0 && !f.full) S.pct = Math.min(99, Math.round(f.v * 100));
    pill(b, x, y - BH / 2, w, BH, { edge: on ? 'rgba(190,236,255,0.98)' : EDGE, fn: () => { const w1 = tw(b, txt, sz), sf = ' · 안전', pc = `${S.pct || 0}%`;
      fillBar(b, x, y - BH / 2, w, BH, f, [[x + 12, x + 12 + w1 + (safe ? tw(b, sf, sz) : 0)], [xr - tw(b, '88%', sz), xr]], on, t);
      T(b, txt, x + 12, y, sz, WH); if (safe) T(b, sf, x + 12 + w1, y, sz, 'rgba(244,247,246,0.62)');
      if (pv > 0 && dv <= 0) { b.save(); b.globalAlpha *= smooth(pv); T(b, pc, xr, y, sz, WH, 'right'); b.restore(); } checkP(b, x + w - 13, y, dv); } });
    const s2 = on ? nm : fits ? `맞춤 필터 ${fits}회` : RB != null ? `시선 ${warnOff() ? 0 : seen.length}` : '필터 준비'; if (S.s2 !== s2) { S.s2 = s2; S.an.s2 = { v: 0.35, on: true, t: 0 }; } const v2 = pop('s2', !l3 && !E0.hint, 0.16, 0.12); const a5 = S.lv >= 5 && asker(), f5 = a5 && !l3 ? tw(b, '알리바이 0', 9) + 9 + 16 + 6 : 0; if (v2 > 0) tag(b, s2, BAR.x - f5 / 2, y - BAR.h / 2 - 12, { h: 17, sz: 9, px: 8, dot: on || fits ? SKY : 'rgba(226,244,255,0.6)', a: smooth(v2) });
    if (a5 && (l3 || !E0.hint)) { const lf = V.uses - S.used, w2 = tw(b, s2, 9) + 9 + 16, cx = l3 ? x + w + 6 : BAR.x - f5 / 2 + w2 / 2 + 6, cy = l3 ? y : y - BAR.h / 2 - 12, ok = S.alT != null && t - S.alT < 1.4 ? 1 - (t - S.alT) / 1.4 : 0; tag(b, `알리바이 ${lf}`, cx, cy, { al: 'l', h: tb ? 16 : l3 ? 18 : 17, sz: 9, px: 7, dot: lf > 0 ? SKY : 'rgba(226,244,255,0.35)', col: lf > 0 ? WH : 'rgba(244,247,246,0.6)', edge: ok > 0 ? `rgba(170,232,255,${0.82 + 0.18 * ok})` : EDGE, lw: 0.9 + ok }); }
  }
  const winBox = () => S.A || !theme() || !cur() || S.win.a < 0.3 ? null : { x: WN.x, y: WN.y, w: WN.s, h: WN.s }; // 감독관 창 자리 (동선 예측 칩 표시가 비킨다: items.js drawRoute)
  function window3(b, E0, t, sw) { // 시험지를 보는 동안: 나를 보는(돌아보려는) 감독관 창 + 말풍선들
    const w = S.win, s = w.s; if (!s) return; const r = rec(s), far = farOn(s), see = looking(s), half = see && halfOn(s), fit = r.ready && see, sn = !see && soon(s), h0 = far || fit || half ? 1 : 0, holo = see ? (S.wh = h0) : w.a < 1 || !sw || S.an.gz && S.an.gz.v > 0 ? S.wh || 0 : h0, hot = see && !holo, e = w.a, /* 닫히는 동안은 마지막 모습을 붙든다 */ rx = WN.x + WN.s + 4, cy = WN.y + WN.s / 2 + 2;
    frame(b, false, e, holo, see ? (half ? 1 - seeT(s) / V.half : 1 - s.t / Math.max(0.1, s.dur)) : sn ? (s.phase === 'tell' ? 1 - s.t / Math.max(0.1, s.dur) : 1) : 0, hot);
    // 오른쪽 말풍선 한 줄: 지금 상태
    const st = sn ? 'soon' : see && far ? 'far' : see && fit ? 'fit' : see && half ? 'half' : see && S.lv >= 4 ? 'near' : 'dots', TX = { soon: '곧 돌아봐요', far: '멀어요 · 의심 0', near: nearT(s), half: '0.5초 필터' };
    if (S.st3 !== st) { S.an.r3 = { v: S.st3 && S.an.r3 && S.an.r3.v > 0.5 ? 0.45 : 0, on: true, t: 0 }; S.st3 = st; } const v = pop('r3', sw, 0.16, 0.16), p = popo(v), o = { a: Math.min(p.a, smooth(e)), sc: p.sc, ox: rx, oy: cy, tail: ['l', rx + 1, cy], x0: 0 };
    if (TX[st]) tag(b, TX[st], rx + 8, cy, Object.assign(o, { al: 'l', h: 19, dot: st === 'near' ? AMB : SKY }));
    else { const full = r.n >= V.need, ex = pop('fit', full, 0.2, 0.01), W1 = 35 + (tw(b, '맞춤 필터', 10) + 11) * ease(ex), x = rx + 8, h = 19; pill(b, x, cy - h / 2, W1, h, Object.assign(o, { fn: () => { dots3(b, x + 8.5, cy, r); if (ex > 0.4) { b.save(); b.globalAlpha *= smooth((ex - 0.4) / 0.6); T(b, '맞춤 필터', x + 37, cy, 10, WH); b.restore(); } } })); }
    // 맞춤 필터가 일하는 동안만: 감독관 눈에는 문제 푸는 나
    const f1 = pop('eye', sw && see && r.on, 0.2, 0.16), f2 = pop('eye2', sw && see && r.on && s.t > 0.2, 0.26, 0.14);
    if (f1 > 0) { const q = popo(f1), h = 40, w2 = 88, x2 = WN.x - 14, x = x2 - w2, y = 8; pill(b, x, y, w2, h, { a: q.a, sc: q.sc, ox: x2, oy: y + h / 2, r: 9, tail: ['r', WN.x - 6, 36], fn: () => { dot(b, x + 9.5, y + 10.5, 2.5, SKY); T(b, '감독관 눈에는', x + 15.5, y + 10.5, 10, WH); writing(b, x + w2 / 2 - 9, y + 18, t); } }); }
    if (f2 > 0) { const q = popo(f2), s2 = '문제 푸는 중으로 보여요', w2 = tw(b, s2, 9) + 15, x2 = WN.x - 14, x = x2 - w2, y = 53; pill(b, x, y, w2, 17, { a: q.a, sc: q.sc, ox: x2, oy: y + 8, tail: ['r', WN.x - 6, 58], fn: () => T(b, s2, x + 7.5, y + 8.5, 9, WH) }); }
    // 시선 줄: 필터가 걸리면 내려오다 끊기고, 아니면 시험지까지 닿는다
    const gv = pop('gz', sw && see, 0.22, 0.14); if (gv > 0) gaze(b, WN.x + 17, WN.y + WN.s + 6, holo ? 146 : 168, holo ? 248 : 236, holo ? 0.45 : 1, gv, hot);
    if (sn || S.an.ta) { const v2 = pop('ta', sn, 0.2, 0.12); if (v2 > 0) turnArrow(b, WN.x - 9, WN.y + WN.s / 2 + 4, 13, t, v2 * e, true); }
  }
  function tags3(b, E0, t) { // 앞·옆을 볼 때(면접 탁자 포함): 감독관 머리 곁 말풍선 + 시선 줄
    const room = E0.layout === 'room', used = [], all = E.staff.map((s, i) => [s, i]).filter(([s]) => eyes(s)).sort((a, c) => (dist(c[0]) || 0) - (dist(a[0]) || 0));
    for (const [s, i] of all) { const hd = room && E0.view === 'paper' && E0.viewT >= 1 ? null : headIn(i), r = rec(s), far = farOn(s), see = looking(s), half = see && halfOn(s), fit = r.ready && (see || s.phase === 'tell'), sn = !see && soon(s), holo = see ? (r.lh = far || fit || half) : r.lh;
      const st = sn ? 'soon' : see && far ? 'far' : see && fit ? 'fit' : see && half ? 'half' : see && S.lv >= 4 ? 'near' : S.lv >= 3 && (r.n > 0 || see) && !far ? 'dots' : null, id = 'g' + i; if (r.gst !== st && st) { S.an[id] = { v: r.gst && S.an[id] && S.an[id].v > 0.5 ? 0.45 : 0, on: true, t: 0 }; r.gst = st; }
      const v = pop(id, !!st && !!hd, 0.16, 0.16), gz = pop(id + 'z', see && !!hd, 0.22, 0.16), ar = pop(id + 'a', sn && !!hd, 0.2, 0.12); if (!hd) continue; const g = r.gst;
      if (gz > 0) { const m = meAt(); gaze(b, hd.ex, hd.ey, m[0], m[1], holo ? 0.46 : 1, gz, !holo); }
            const rgt = hd.x + hd.hw + 12 + 80 < W - 60; if (ar > 0) { const R = clamp(hd.hw * 0.55, 10, 26); turnArrow(b, hd.x + (rgt ? 1 : -1) * (hd.hw + 4), lerp(hd.top, hd.chin, 0.35) + 20 + R * 0.5, R, t, ar, !rgt); }
      if (v <= 0 || !g) continue; const TX = { soon: '곧 돌아봐요', far: '멀어요 · 의심 0', near: nearT(s), half: '0.5초 필터', fit: '맞춤 필터' }, p = popo(v), lf = hd.x > W / 2, w1 = TX[g] ? tw(b, TX[g], 10) + 25 : 36, h = 18;
      let side = hd.x + hd.hw + 12 + w1 < W - 60 ? 1 : -1, cx = side > 0 ? hd.x + hd.hw + 12 : hd.x - hd.hw - 12 - w1, cy = clamp(lerp(hd.top, hd.chin, 0.35), 74, 300); if (cx < 48) { cx = hd.x + hd.hw + 12; side = 1; }
      for (let n = 0; n < 4; n++) { const hit = used.find(u => Math.abs(u.y - cy) < 21 && cx < u.x + u.w && cx + w1 > u.x); if (!hit) break; cy = hit.y + 22; } used.push({ x: cx, y: cy, w: w1 });
      const o = { a: p.a, sc: p.sc, ox: side > 0 ? cx : cx + w1, oy: cy, tail: [side > 0 ? 'l' : 'r', side > 0 ? cx - 8 : cx + w1 + 8, cy] };
      if (TX[g]) pill(b, cx, cy - h / 2, w1, h, Object.assign(o, { fn: () => { dot(b, cx + 9.5, cy, 2.5, g === 'near' ? AMB : SKY); T(b, TX[g], cx + 16, cy, 10, WH); } })); else pill(b, cx, cy - h / 2, w1, h, Object.assign(o, { fn: () => dots3(b, cx + 8.8, cy, r) })); }
  }
  function floorTag(b, t) { // 바닥 점선 이름표: 점선 위 한 점에 붙는다
    const X = WORLD.flk ? WORLD.flk() : null; if (!X) { pop('floor', false); return; } let best = null; for (const a of [0.62, -0.62, 0.4, -0.4, 0.85, -0.85, 0.2, 1.2, -1.2, 1.6, -1.6]) { const p = WORLD.projEx(X.eye.x + Math.sin(a) * V.far, 0.02, X.eye.z - Math.cos(a) * V.far); if (p && p[0] > 90 && p[0] < W - 90 && p[1] > 150 && p[1] < 312) { best = p; break; } }
    const v = pop('floor', !!best, 0.3, 0.2); if (best) S.fl = best; if (v > 0 && S.fl) tag(b, '필터 거리', S.fl[0], S.fl[1] + 13, { h: 16, sz: 9, px: 7, a: smooth(v) * 0.95 });
  }
  const BRIGHT = ['human', 'mirror']; // 화면 전체가 밝게 뜨는 시험장(인간 인증 · 거울 나라): 보기 이름표 칸을 짙게 해야 글씨가 읽힌다
  function tags(g, E0, q, nE, picked, GEO, t) { // 시험지 위: 읽은 만큼 칠한 글씨 + 보기 이름표 (알약 + 하늘색 점). 시험지 그림 좌표 720×1000. GEO: 보기 글자 크기 · 폭 (exam-art.js paperGeo)
    try { if (!q || !q.choices) return; if (!q.passage) paint(g, E0, q, t); const br = BRIGHT.includes(E0.T.id), cs = GEO.cs, ends = GEO.w.map(w => 140 + w), elim = (q.elim || []).slice(0, nE);
      for (let i = 0; i < q.choices.length; i++) { const isA = picked && i === q.aiPick, out = elim.includes(i); if (!isA && !out) continue; const s = isA ? `정답 ${q.conf}%` : '아님'; g.save(); g.font = `400 26px ${DOT}`; const w = g.measureText(s).width + 58, x = PAPER_W - 44 - w, up = ends[i] + 24 > x, y = up ? PAPER_ROW(i) - cs - 22 : PAPER_ROW(i) - 22;
        rr(g, x, y - 21, w, 42, 21); g.fillStyle = isA ? (br ? 'rgba(14,52,84,0.98)' : 'rgba(58,132,178,0.96)') : br ? 'rgba(20,24,30,0.94)' : 'rgba(70,76,84,0.82)'; g.fill(); g.strokeStyle = isA ? '#dff4ff' : 'rgba(236,246,255,0.85)'; g.lineWidth = 2; g.stroke(); g.fillStyle = isA ? '#ffffff' : 'rgba(150,216,255,0.9)'; g.beginPath(); g.arc(x + 22, y, 6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x + 38, y + 1); g.restore(); }
    } catch (e) { oops('tags', e); }
  }

  // ---------- 5단계 추궁 화면 ----------
  function say(b, name, line, hd, p) { // 감독관의 말: 게임 말풍선(talk-ring.js)과 같은 모양. 얼굴을 가리지 않게 머리 상자를 정확히 재서 늘 오른쪽에 (왼쪽은 변명 줄 자리)
    const w = Math.max(tw(b, line, 11), tw(b, name, 8)) + 20, h = 37, R = hd ? hd.x + hd.hw + 12 : W / 2 - w / 2, x = Math.min(R, W - 12 - w), y = hd ? hd.y0 || clamp(hd.ey - 4, 60, 220) : 45, fill = 'rgba(10,12,14,0.66)';
    b.save(); b.globalAlpha *= p.a; const ox = hd ? x : x + w / 2; b.translate(ox, y + 18); b.scale(p.sc, p.sc); b.translate(-ox, -y - 18); b.fillStyle = fill; rr(b, x, y, w, h, 9); b.fill(); b.strokeStyle = 'rgba(255,255,255,0.22)'; b.lineWidth = 0.8; b.stroke();
    b.beginPath(); if (hd) { b.moveTo(x + 0.5, y + 11); b.lineTo(x + 0.5, y + 23); b.lineTo(x - 7.5, y + 15); } else { b.moveTo(x + w / 2 + 2, y + 0.5); b.lineTo(x + w / 2 + 13, y + 0.5); b.lineTo(x + w / 2 + 9, y - 7); } b.closePath(); b.fill(); // 꼬리: 머리 쪽 (교실 추궁은 얼굴이 화면 위에 있다)
    T(b, name, x + 10, y + 10.5, 8, 'rgba(244,247,246,0.66)'); T(b, line, x + 10, y + 25, 11, WH); b.restore();
  }
  function handXY() { try { const U0 = window.__ME, X = WORLD.flk && WORLD.flk(); if (U0 && U0.R && X && X.cam) { U0.R.g.updateMatrixWorld(true); const c = _v.copy(U0.R.P.c).applyMatrix4(U0.R.m.matrixWorld); c.project(X.cam); if (c.z < 1) return [clamp((c.x + 1) * 320, 380, 580), clamp((1 - c.y) * 180 - 32, 150, 300)]; } } catch (_) { } return [505, 250]; }
  function drawAlibi(b, k0, t) {
    const A = S.A, ask = A.st === 'ask', done = A.st === 'ok' || A.st === 'bad', on = ask || done, ok = A.st === 'ok', act = ACTS[A.act], room = E.layout === 'room', face = A.face && theme(); // face: 자리에서 안 움직이는 염라대왕·제우스는 시험지 화면에 안 보인다 → 나를 볼 때 뜨던 감독관 창을 그대로 켜 두고 그 옆에서 말한다
    if (theme()) { if (A.st === 'ok' || A.st === 'out') susP(b, E, t); else susP(b, E, t, true); }
    if (A.st === 'ok' && A.t > 0.3 && S.alT == null) S.alT = t;
    // 감독관의 말 (자막 → 말풍선 talk-ring.js)
    const line1 = A.st === 'come' && A.t > A.go * 0.6 ? A.ask : ask ? A.ask : done ? A.say : null; if (S.ln !== line1 && line1) { S.ln = line1; S.an.ln = { v: 0, on: true, t: 0 }; } const lv0 = pop('ln', !!line1, 0.16, 0.14);
    const speak = () => { if (lv0 > 0 && S.ln) say(b, A.s.name, S.ln, face ? { x: WN.x + WN.s, hw: 2, y0: 45 } : room && V.see < 0.6 ? null : headIn(A.i, true), popo(lv0)); }, under = A.kind === 'robot' || face; if (!under) speak();
    // 남은 시간
    const tv = pop('at', on, 0.18, 0.16); if (tv > 0) { const f = A.left / V.ask, w = 56, h = 21, x = TM.x - w / 2, y = TM.y - h / 2, low = A.left < 1.6; pill(b, x, y, w, h, { a: smooth(tv), edge: 'rgba(232,246,255,0.4)', fn: () => { const per = 2 * (w - h) + Math.PI * h; b.save(); b.strokeStyle = low ? RED : WH; b.lineWidth = 1.9; b.setLineDash([per * f, per * 2]); rr(b, x, y, w, h, h / 2); b.stroke(); b.restore(); T(b, `${A.left.toFixed(1)}초`, TM.x, TM.y, 12, low && Math.floor(t * 5) % 2 ? '#ffb4ac' : WH, 'center'); } }); } else if (theme()) clockP(b, E, t);
    // 단서: 안경이 짚는 곳 (내 손 · 시험지 · 고개)
    const hd = headIn(A.i, true), hp = act.at === 'hand' && room ? handXY() : act.at === 'paper' && room ? [429, 214] : room ? [470, 352] : [420, 300], cv = pop('cl', on && A.t > (done ? -1 : 0.18), 0.2, 0.14), e0 = room && A.eyeP ? A.eyeP : hd ? [hd.ex, hd.ey] : room ? [W / 2 + 30, -40] : [W / 2, 60], top = face ? 84 : -6, ec = e0[1] < top ? (top - e0[1]) / Math.max(1, hp[1] - 12 - e0[1]) : 0, eyeP = [lerp(e0[0], hp[0] - 6, ec), lerp(e0[1], hp[1] - 12, ec)];
    const gzv = pop('ag', on || A.st === 'come' && (!face || !!line1), 0.3, 0.2); if (gzv > 0 && !ok && (A.st !== 'out' || A.sv)) gaze(b, eyeP[0], eyeP[1], hp[0] - 6, hp[1] - 12, 1, gzv, A.st === 'bad' || A.sv); else if (ok) gaze(b, eyeP[0], eyeP[1], hp[0] - 6, hp[1] - 12, lerp(1, 0.3, ease(A.t / 0.5)) * 0.99, 1 - clamp((A.t - 0.7) / 0.4, 0, 1), false);
    if (face) { const w = S.win; w.a = Math.min(1, w.a + S.dd / 0.18); frame(b, false, w.a, 0, 0, true); } if (under) speak(); // 시선 줄이 글씨 위로 지나가지 않게 줄보다 나중에 (창이 있으면 줄은 말풍선 밑에서 시작한다)
    let cb = null; if (cv > 0) { const p = popo(cv), me = act.at === 'head' && room, cx = clamp(hp[0] + 26, 380, 520), cy = me ? 322 : clamp(hp[1] - 48, 118, 300); /* me: 고개를 든 건 나 → 꼬리가 화면 아래(나)로 */ cb = { x: cx, y: cy }; const w = tw(b, act.clue, 10) + 25; const X0 = me ? 464 : clamp(cx - w / 2, act.at === 'paper' ? 421 : room ? 440 : 330, W - 12 - w); cb.l = X0; cb.r = X0 + w; tag(b, act.clue, X0, cy, { al: 'l', h: 20, a: p.a, sc: p.sc, oy: cy + 10, ox: hp[0], tail: ['d', clamp(hp[0] + 4, X0 + 12, X0 + w - 12), cy + (me ? 30 : 17)] });
      if (!me) { b.save(); b.globalAlpha *= smooth(cv) * (0.65 + 0.35 * Math.sin(t * 7)); b.strokeStyle = ICE; b.lineWidth = 1.2; b.beginPath(); b.arc(hp[0] + 4, cy + 22, 3.4, 0, TAU); b.stroke(); b.restore(); } }
    // 변명 셋
    const tv2 = pop('tt', on, 0.18, 0.14); if (tv2 > 0) { const p = popo(tv2); tag(b, '이렇게 말해 보세요', OPT.x, OPT.y - 15, { al: 'l', h: 19, a: p.a, sc: p.sc, ox: OPT.x }); }
    const bd = A.st === 'bad' || A.sv; // sv: 존재감 지우개로 살아나 옅어지는 중 = 안 통한 모습 그대로
    A.opts.forEach((o, j) => { const v = pop('o' + j, on && (done || A.t > 0.1 + j * 0.09), 0.2, 0.12); if (v <= 0) return; const p = popo(v), y = optY(j), me = A.pick === j, dim = (done || A.st === 'out') && !me && !(bd && o.ok), good = (done || A.st === 'out') && o.ok, sh = me && A.st === 'bad' ? Math.sin(A.t * 50) * 3 * Math.max(0, 1 - A.t / 0.4) : 0, x = OPT.x + sh + (1 - ease(v)) * -14;
      const c = me && bd ? { fill: 'rgba(138,44,40,0.86)', edge: '#ffb4ac' } : good && me ? { fill: 'rgba(58,138,188,0.92)', edge: '#eaf8ff' } : good ? { fill: PILL, edge: '#bfe9ff' } : { fill: 'rgba(40,44,50,0.74)', edge: EDGE };
      pill(b, x, y, OPT.w, OPT.h, { a: p.a * (dim ? 0.45 : 1), fill: c.fill, edge: c.edge, lw: me ? 1.5 : 0.95, r: 11, sc: me ? lerp(1.05, 1, ease(A.t / 0.3)) : 1, fn: () => { b.save(); b.strokeStyle = 'rgba(226,244,255,0.75)'; b.lineWidth = 0.9; b.beginPath(); b.arc(x + 13, y + OPT.h / 2, 6.2, 0, TAU); if (me) { b.fillStyle = bd ? RED : SKY; b.fill(); } b.stroke(); b.restore(); T(b, String(j + 1), x + 13, y + OPT.h / 2, 9, WH, 'center'); T(b, o.t, x + 25, y + OPT.h / 2, 10, WH); } }); });
    // 고른 말이 단서와 이어지면 점선이 달린다
    if (ok && cb) { const y1 = optY(A.pick) + OPT.h / 2, x1 = OPT.x + OPT.w + 2, ed = A.edge && A.edge[0] && A.edge[1] ? A.edge : [[233, 105], [183, 335], [455, 335]], ex = y => lerp(ed[0][0], ed[1][0], (y - ed[0][1]) / Math.max(1, ed[1][1] - ed[0][1])) + 5, yb = 317, xb = (ed[2] ? ed[2][0] : 455) + 4, P = room ? [[x1, y1], [Math.max(x1 + 4, ex(y1)), y1], [ex(yb), yb], [xb, yb], act.at === 'paper' ? [xb - 10, hp[1] + 6] : act.at === 'head' ? [cb.l - 3, yb] : [hp[0] - 34, hp[1] + 22]] : [[x1, y1], [x1 + 18, y1], [x1 + 18, cb.y], [cb.l - 3, cb.y]], L = []; let sum = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(d); sum += d; }
      let left = sum * ease(A.t / 0.55); const pts = [P[0]]; for (let i = 0; i < L.length && left > 0; i++) { const q = Math.min(1, left / L[i]); pts.push([lerp(P[i][0], P[i + 1][0], q), lerp(P[i][1], P[i + 1][1], q)]); left -= L[i]; } b.save(); b.globalAlpha *= 1 - clamp((A.t - 1) / 0.25, 0, 1); line(b, pts, 'rgba(176,232,255,1)', 2.2, [0.5, 5], -t * 26); const e = pts[pts.length - 1]; dot(b, e[0], e[1], 2.4, '#eaf8ff'); b.restore(); }
    // 아래 알약
    const x = BAR.x - BAR.w / 2, BY = E.layout === 'table' ? 350 : BAR.y, BH = E.layout === 'table' ? 16 : BAR.h, lf = V.uses - S.used, txt = bd ? '안 통했어요' : ok || A.st === 'out' ? '통했어요' : `알리바이 ${lf + 1} / ${V.uses}`; if (theme() || on) pill(b, x, BY - BH / 2, BAR.w, BH, { edge: ok ? '#bfe9ff' : EDGE, fn: () => { T(b, txt, x + 12, BY, BH < 20 ? 9 : 10, WH); const c = !bd && (ok || A.st === 'out') ? 1 : 0; b.save(); b.strokeStyle = WH; b.lineWidth = 1.5; b.beginPath(); b.arc(x + BAR.w - 13, BY, 6, 0, TAU); b.stroke(); if (!c && !bd) { b.beginPath(); b.moveTo(x + BAR.w - 13, BY); b.arc(x + BAR.w - 13, BY, 4, -Math.PI / 2, -Math.PI / 2 + TAU * (A.left / V.ask)); b.closePath(); b.fillStyle = WH; b.fill(); } else if (c) dot(b, x + BAR.w - 13, BY, 4, SKY); b.restore(); } });
  }
  // 다른 갈래가 주 갈래인 화면(크로노·뉴럴링코 등)에서는 3D 홀로그램과 추궁 화면만
  function drawOther(k0, E0, t) { try { if (!cur() || E0 !== E || S.lv < 1 || E0.boss) return; begin(t); if (S.A) { drawAlibi(k0.b, k0, t); return; } if (quiet(E0) || warnOff()) return; const b = k0.b, A = E0.hudAt || {}, w = E.staff.filter(looking).sort((a, c) => (dist(a) || 9) - (dist(c) || 9))[0], v = pop('ot', !!w);
      if (w) S.ot = farOn(w) ? '거리 필터' : S.lv >= 3 && rec(w).ready ? '맞춤 필터' : halfOn(w) ? '0.5초 필터' : '인식 필터'; if (v > 0 && S.ot && A.st === 'chrono') tag(b, S.ot, 151, A.mid[1] - 1 + (E0.it && E0.it.has && E0.it.has.badge ? 18 : 0), { h: 15, sz: 8, px: 6, a: popo(v).a, sc: popo(v).sc }); // 크로노 화면: 의심 숫자 밑 · 스캔 빛줄의 '스캔 0.59초' 글(x 184~213)을 비킨 자리 (반장 배지가 있으면 그 밑)
      else if (v > 0 && S.ot && A.sx != null) { const g = tag(b, S.ot, A.sx + 4, A.sy, { al: 'l', h: 15, sz: 8, px: 6, a: popo(v).a, sc: popo(v).sc, ox: A.sx + 4 }); A.sx += g.w + 8; } // 의심 막대 옆 작은 알약
      if (S.lv >= 3) tags3(b, E0, t); } catch (e) { oops('other', e); } }

  // 적발을 추궁으로 바꿔치는 자리: getCaught 를 가장 바깥에서 한 번 감싼다 (bust-fx.js 의 걸어오는 연출보다 먼저)
  const reg = () => { (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E0, t, EX, cam) => hook(E0, t, EX, cam));
    if (typeof getCaught === 'function') { const g0 = getCaught; getCaught = function () { if (!S.skip && typeof E !== 'undefined' && E && !E.caught && tryAlibi()) return; return g0.apply(this, arguments); }; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reg); else reg();
  const busy = () => !!(S.A && cur() && S.A && S.A.st !== 'out');
  const state = () => cur() ? { lv: S.lv, theme: theme(), used: S.used, last: S.last, fitUsed: S.fitUsed, alOk: S.alOk, alNo: S.alNo, half: +S.half.toFixed(2), far: +S.farN.toFixed(2), win: { i: S.win.i, a: +S.win.a.toFixed(2) }, A: S.A && { st: S.A.st, t: +S.A.t.toFixed(2), left: +S.A.left.toFixed(2), act: S.A.act, opts: S.A.opts.map(o => (o.ok ? '○ ' : '× ') + o.t), pick: S.A.pick }, staff: E.staff.map(s => { const r = rec(s), d = dist(s); return { n: s.name, ph: s.phase, d: d == null ? null : +d.toFixed(2), far: isFar(s), dots: r.n, ready: r.ready, on: r.on, k: +k('watch', s).toFixed(2) }; }) } : null; // 점검용
  function end() { if (!S.E || S.E !== E) return; prepOff(); handOff(); unshade(); S.A = S.tail = S.bk = null; } // game.js finishExam: 추궁을 막 넘긴 채 시험이 끝나도 바꿔 둔 손·꺼 둔 그림자가 남지 않게
  const left = () => ({ A: !!S.A, tail: !!S.tail, bk: !!S.bk, hand: !!HON, shade: SHD ? SHD.list.length : 0, prep: !!PREP }); // 점검용: 끝난 뒤 남은 것 (손 · 꺼 둔 그림자 · 미리 만들기)
  const words = k0 => ({ ask: ASKS[k0], ok: OKS[k0], no: NOS[k0], late: LATE[k0] }); // 점검용: 그 말투의 말 전부
  return { V, ACTS, words, k, press, onPhase, post, hold, level, busy, end, fade, desat, drawHud, drawUsed, drawOther, other, winBox, tags, fill, paperSig, INK, state, left, err, whyNot, _S: () => S };
})();
