// PROTOTYPE - NOT FOR PRODUCTION
// [t113 시안 ?patrol=1] 감독관 버릇 하나씩 — 12-09 승민 '순찰 순서를 정한다기보다 랜덤이긴 한데, 그 와중에 특정 부분이 패턴이 있는 걸로'
//   (그 앞 말: '담임 선생님은 같은 라인 안에서 세 번 움직임 이후 교실 앞·뒤 중 한쪽을 갔다가 다른 라인으로 옮겨 간다. 이런 식으로 손그림과 함께')
//   걷기·서기·돌아보기는 예전처럼 주사위(game.js stepStaff). 감독관 얼굴(모델)마다 버릇 하나만 정해 두고 그 부분만 늘 그렇게 한다.
//   감독관 노트(hub-ui.js)가 버릇 문장을 KINDS 에서, 손그림을 같은 이름(kind)으로 읽는다 — 버릇을 고치면 노트도 같이 고친다.
//   주소에 ?patrol=1 이 없으면 아무것도 하지 않는다 (rng 도 안 불러서 난수 순서가 예전 그대로).
//   game.js 가 부르는 곳: newStaff(init) · setPhase(onPhase) · 걷기 매 프레임(tick) · 낌새를 정할 때(pre) · 서 있기 끝(move) · 지켜보기 끝(afterWatch) · 옆 줄 건너기 끝(afterCross) · 순시 들어올 때(enter)
//   items.js 동선 예측 칩은 버릇이 있는 감독관의 다음 행동을 미리 정하지 않는다(noPlan) — 시안이라 칩 화살표는 안 뜬다
'use strict';
const PATROL = (() => {
  const Q = new URLSearchParams(location.search), ON = Q.get('patrol') === '1';
  // 감독관 얼굴(모델)마다 버릇 하나 — 이름이 먼저, 없으면 종류. 승민이 하나씩 고른다 (임시 안)
  const BY_NAME = { '거북 감독관': 'long', '아테네': 'frontlook', '헤르메스': 'run' };
  const BY_TYPE = { homeroom: 'move3', suneung: 'frontlook', ta: 'quiet', dean: 'crosslook', agent: 'twice', teacher: 'enter', prof: 'enter', cnproctor: 'lookcross', alien: 'sync', robot: 'pace', don: 'long', don2: 'far' };
  const KINDS = {
    move3: { say: '같은 줄에서 세 번 움직이면 꼭 앞이나 뒤 끝으로 가서 옆 줄로 옮긴다.' }, // 12-09 승민 예시 그대로
    move2: { say: '같은 줄에서 두 번 움직이면 꼭 앞이나 뒤 끝으로 가서 옆 줄로 옮긴다.' },
    frontlook: { say: '앞(교탁 쪽)으로 걸을 땐 늘 맨 앞까지 가서 돌아본다.' },
    far: { say: '가까이 있을 땐 안 돌아본다. 끝 쪽에 멀리 가 있을 때만 돌아본다.' },
    quiet: { say: '걸을 때는 돌아보지 않는다. 멈춰 선 뒤에만 돌아본다.' },
    crosslook: { say: '옆 줄로 건너가면 꼭 한 번 돌아본다.' },
    lookcross: { say: '옆 줄로 건너가기 전에 꼭 한 번 돌아본다.' },
    twice: { say: '한 번 돌아보면 곧 한 번 더 돌아본다.' },
    enter: { say: '밖에 있다가 불쑥 들어온다. 들어오면 꼭 먼저 교실을 돌아본다.', coffee: '커피를 가지러 나갔다가, 돌아오면 꼭 먼저 교실을 돌아본다.' },
    sync: { say: '하나가 돌아보면 다른 외계인 감독관도 같이 돌아본다.' },
    long: { say: '한 번 멈추면 한참 서 있다.' },
    run: { say: '걸으면 늘 끝까지 한 번에 간다.' },
    pace: { say: '걷는 거리도 서 있는 시간도 늘 똑같다.' },
  };
  const FRONT = 0.94, BACK = 0.06, STAND_Q = 0.55; // quiet: 걸을 때 안 돌아보는 만큼 멈췄을 때 조금 더 자주 (예전 0.38)
  function own(d) { if (!d || d.fixed || d.type === 'webcam' || d.type === 'holo' || d.type === 'omega' || d.type === 'reaper') return null; return BY_NAME[d.name] || BY_TYPE[d.type] || null; }
  // 한 시험 안에서 얼굴(모델)이 같은 감독관은 버릇도 같다 — 겉모습으로는 누가 누군지 모르니까.
  // 그 얼굴 가운데 먼저 나온 사람의 버릇을 쓰고, 모두에게 맞지 않는 버릇(들어오는 버릇은 드나드는 사람만)이면 다음 사람 것
  function kindOf(d, T) { const k0 = own(d); if (!k0 || !T || !T.staff) return k0;
    const face = photoOf(d) || d.type, grp = T.staff.filter(o => own(o) && (photoOf(o) || o.type) === face);
    for (const o of grp) { const k = own(o); if (k !== 'enter' || grp.every(x => x.visit)) return k; }
    return k0; }
  function sayOf(d, T) { const k = kindOf(d, T), K = k && KINDS[k]; return K ? (d.visit === 'coffee' && K.coffee) || K.say : null; }
  const spd = T => Math.max(0.05, T.speed * tune.proctor_speed);
  const has = s => ON && s && s.pat && !s.fixed;
  function init(s, d, T) { if (!ON) return; s.pat = kindOf(d, T); s.pn = 0; s.owe = 0; s.xn = 0; s.tw = 0; }
  function walkRandom(s, T) { // game.js 의 예전 걷기 그대로 (방향 반반)
    setPhase(s, 'walk', procDur(T.walk)); if (rng() < 0.5) s.dir *= -1;
    if (WIDE_PATHS && aisleMates(s).some(o => o.side === s.side && Math.sign(o.u - s.u) === s.dir && Math.abs(o.u - s.u) < 0.22)) s.dir = -s.dir; return true; }
  // 넓은 방(예전 규칙)은 옆 줄에 누가 있으면 아예 안 건넜다 → 감독관이 둘 이상이면 영영 못 건넌다.
  // 버릇이 있으면: 옆 줄의 그 끝 가까이(0.2)에 아무도 없고 건너는 중인 사람이 없으면 건넌다. 가까운 끝이 막혔으면 먼 끝으로
  function crossOk(s, end) { const e = end === 'front' ? FRONT : BACK, to = s.side === 'L' ? 'R' : 'L';
    return !(WIDE_PATHS && aisleMates(s).some(o => o.phase === 'cross' || (o.side === to && Math.abs(o.u - e) < 0.2))); }
  function crossNear(s, T) { // 가까운 끝(앞·뒤)까지 걸어가서 옆 줄로
    const near = s.u > 0.42 ? 'front' : 'back', far = near === 'front' ? 'back' : 'front', end = crossOk(s, near) ? near : crossOk(s, far) ? far : null;
    if (!end) return false;
    s.from = s.side; s.crossEnd = end;
    const along = Math.abs((s.crossEnd === 'front' ? FRONT : BACK) - s.u), across = 0.22; s.crossSplit = along / (along + across);
    setPhase(s, 'cross', (along + across) / spd(T)); return true; }
  let syncing = false;
  function onPhase(s, ph) { // setPhase 가 부른다 (s.phase·dur 는 이미 바뀐 뒤)
    if (!has(s)) return; const T = E.T, k = s.pat, prev = s.pPrev; s.pPrev = ph; s.pAdj = false; s.hit = null;
    if (ph !== 'tell' && s.pFk) { s.fk = null; s.pFk = false; } // 버릇으로 '진짜로 본' 다음엔 예전처럼
    if (ph === 'walk' && (k === 'move3' || k === 'move2')) s.pn++;
    if (ph === 'cross') s.pn = 0;
    if (ph === 'stand') { if (k === 'long') s.dur *= 2; if (k === 'pace') s.dur = (T.stand[0] + T.stand[1]) / 2 * tune.proctor_pace; }
    if (ph === 'walk' && k === 'pace') s.dur = (T.walk[0] + T.walk[1]) / 2 * tune.proctor_pace;
    if (ph === 'tell') {
      if (s.owe) { s.owe = 0; s.fk = false; s.pFk = true; } // 버릇으로 돌아볼 땐 속임수 없이 진짜로 본다
      if (s.xn === 1) s.xn = 2;
      if (k === 'sync' && !syncing) { syncing = true; // 하나가 돌아보면 나머지 외계인 감독관도 같이
        try { for (const o of E.staff) if (o !== s && o.pat === 'sync' && !o.out && !(o.blink > 0) && (o.phase === 'stand' || o.phase === 'walk')) setPhase(o, 'tell', tellTime(o, T)); } finally { syncing = false; } }
    }
    void prev;
  }
  function tick(s, T) { // 걷기 첫 프레임: 방향이 정해진 뒤에 걸음 길이를 맞춘다 (game.js 는 setPhase 다음에 방향을 바꾸는 곳이 있다)
    if (!has(s) || s.phase !== 'walk') return; const k = s.pat;
    if (s.hit && Math.sign(s.dir) !== s.hitDir) s.hit = null; // 걷다가 앞사람 때문에 돌아섰으면 끝에 안 닿는다
    if (k === 'run' && s.pAdj && Math.sign(s.dir) !== s.rDir) { s.rDir = Math.sign(s.dir); // 앞사람 때문에 돌아서면 반대쪽 끝까지 (끝에 닿아 돌아선 건 그냥 멈춤, 한 걸음에 한 번만)
      if (!s.rFix && s.u > BACK + 0.02 && s.u < FRONT - 0.02) { s.rFix = 1; s.dur = s.t + Math.max(0.2, (s.dir > 0 ? FRONT - s.u : s.u - BACK) / spd(T)); } else s.dur = Math.min(s.dur, s.t); }
    if (s.pAdj) return; s.pAdj = true;
    if (k === 'run') { let room = s.dir > 0 ? FRONT - s.u : s.u - BACK; if (room < 0.05) { s.dir = -s.dir; room = s.dir > 0 ? FRONT - s.u : s.u - BACK; } s.dur = Math.max(0.3, room / spd(T)); s.rDir = Math.sign(s.dir); s.rFix = 0; }
    if (k === 'frontlook') { if (s.dir > 0 && FRONT - s.u < 0.03) s.dir = -1; // 이미 맨 앞이면 돌아서서 (뒤로는 예전처럼 한 토막)
      if (s.dir > 0) { s.dur = Math.max(0.05, (FRONT - s.u) / spd(T)); s.hit = 'front'; s.hitDir = 1; } } // 앞으로 걸을 땐 맨 앞까지
  }
  function pre(s, T) { // 낌새(돌아볼지)를 정할 때: 버릇이 정하면 true/false, 아니면 null (예전 주사위)
    if (!has(s) || (s.fc && s.fc.length)) return null; const k = s.pat; // 눈맞춤 분석 렌즈가 읽어 둔 행동이 있으면 그걸 따른다
    if (s.owe) return true;
    if (k === 'far') { const u = s.phase === 'walk' ? Math.min(FRONT, Math.max(BACK, s.u + s.dir * spd(T) * Math.max(0, s.dur - s.t))) : s.u; // 걷는 중이면 멈춰 설 자리로
      return Math.abs(u - 0.5) < 0.3 ? false : rng() < 0.6; } // 가운데(내 근처)에선 안 보고, 끝 쪽에선 자주
    if (s.phase === 'walk') { if (s.hit) { s.owe = 1; return true; } return k === 'quiet' ? false : null; }
    if (s.phase === 'stand') {
      if (k === 'quiet') return rng() < STAND_Q;
      if (k === 'lookcross') { if (s.xn === 2) return false; if (s.xn === 0 && rng() < 0.62 * T.cross) s.xn = 1; if (s.xn === 1) { s.owe = 1; return true; } return null; }
    }
    return null;
  }
  function move(s, T, r) { // 서 있다가 돌아보지 않을 때 다음 움직임 (버릇이 있으면 늘 여기서 정한다)
    if (!has(s)) return false; const k = s.pat;
    if (k === 'move3' || k === 'move2') { if (s.pn >= (k === 'move3' ? 3 : 2) && crossNear(s, T)) return true; return walkRandom(s, T); } // 세 번 전에는 건너가지 않는다
    if (k === 'lookcross') { if (s.xn === 2) { s.xn = 0; if (crossNear(s, T)) return true; } return walkRandom(s, T); } // 돌아보지 않고는 건너가지 않는다
    if (r < 0.38 + 0.62 * T.cross && crossNear(s, T)) return true; // 나머지는 예전 주사위 그대로 (건너갈 수 있는지만 위 규칙)
    return walkRandom(s, T);
  }
  function afterWatch(s, T) { // 지켜보기가 끝났을 때 (true 면 버릇이 정함)
    if (!has(s)) return false; const k = s.pat;
    if (k === 'twice') { if (!s.tw) { s.tw = 1; s.owe = 1; setPhase(s, 'stand', 0.5 + rng() * 0.4); s.away = false; return true; } s.tw = 0; return false; }
    if (k === 'lookcross' && s.xn === 2) { s.xn = 0; if (crossNear(s, T)) return true; }
    if ((k === 'move3' || k === 'move2') && s.pn >= (k === 'move3' ? 3 : 2) && crossNear(s, T)) return true;
    return false;
  }
  function afterCross(s, T) { // 옆 줄로 건너가 닿았을 때 (true 면 버릇이 정함)
    if (!has(s)) return false; const k = s.pat;
    if (k === 'crosslook' || (k === 'frontlook' && s.crossEnd === 'front')) { s.owe = 1; setPhase(s, 'tell', tellTime(s, T)); return true; }
    return false;
  }
  function enter(s) { if (has(s) && s.pat === 'enter') s.owe = 1; } // 순시·커피에서 들어온 첫 걸음 끝에 돌아본다
  function noPlan(s) { return has(s); }

  // ---- 감독관 노트 (t113 시안, ?patrol=1) — 12-09 승민 '감독관 정보만 있는 게 아니라 망자나 메두사 이런 정보도' · '낌새 1.0초 같은 숫자 말고, 손그림과 함께'
  //   그 시험에서 나를 지켜보는 것 전부: 감독관(버릇 문장) + 감시 장치·망자·메두사·탐지견 등. 한 줄마다 왼쪽 쪽엔 문장, 오른쪽 쪽엔 연필 손그림 2~3칸
  //   hub-ui.js 가 cast(T) 로 줄을 받고, sketch(...) 로 그림을, icon(...) 으로 사진 없는 것의 얼굴 그림을 그린다
  const PHOTO = { homeroom: 'proctor', dean: 'proctor', prof: 'proctor', teacher: 'proctor', suneung: 'suneung4', ta: 'ta2', agent: 'agent', cnproctor: 'cnproctor', alien: 'alien', reaper: 'reaper', yeomra: 'yeomra', don: 'don1', don2: 'don2', banker: 'banker' };
  const PHOTO_ROLE = { banker: { '상무': 'sangmu1', '인사 담당': 'hr3' }, don: { '아테네': 'athene1' } };
  const photoOf = d => (PHOTO_ROLE[d.type] && PHOTO_ROLE[d.type][d.name]) || PHOTO[d.type] || null;
  const WATCH = { // 감독관이 아닌 것 — 이름 · 문장 · 손그림 이름 · 사진(있으면)
    cctv: ['CCTV', 'CCTV가 좌우로 돈다. 렌즈가 나를 향할 때 스캔하면 찍힌다.'],
    pulse: ['AI 탐지 전파', '경고음이 울리고 나서 전파가 지나간다. 그 순간 스캔하면 잡힌다.'],
    wave: ['드론 전파 감시', '경고음이 울리고 나서 드론 전파가 지나간다. 그 순간 스캔하면 잡힌다.'],
    screen: ['화면 검사', '경고음이 울리고 나서 화면 검사가 지나간다. 그 순간 스캔하면 잡힌다.'],
    emp: ['EMP', '윙 하고 차오르다 EMP가 터진다. 그때 스캔하면 안경 화면이 깨진다.'],
    drone: ['순찰 드론', '제멋대로 날아다니다 내 머리 위에 오면 내려다본다. 그때 스캔하면 찍힌다.'],
    peek: ['책상 밑', '감독관이 통로에서 사라졌다가 책상 밑에서 올려다본다. 그때 스캔하면 끝이다.'],
    mole: ['숨은 감독관', '앞자리 수험생이 사실 감독관이다. 의자가 들썩이고 잠시 뒤 돌아본다.'],
    dog: ['탐지견', '시험 전에 가방 냄새를 맡고, 가방 속 장비 하나를 물어 간다.'],
    medusa: ['메두사', '시험지를 내려다보면 다가와 책상 앞에 선다. 그때 고개를 들면 3초 굳는다.', 'medusa1'],
    ghost: ['망자', '시험지를 내려다보면 다가와 물을 떨군다. 그때 고개를 들면 들킨다.', 'ghost'],
    mirror: ['거울 속 감독관', '가끔 거울에 감독관이 비친다. 그동안 스캔하면 거울 속에서 본다.'],
    dream: ['어느새 옆에', '등 뒤가 서늘해지면 담임이 어느새 옆에 서 있다. 그동안 스캔하면 본다.', 'proctor'],
    sweep: ['전수 스캔', '빛의 띠가 교실을 훑고 지나간다. 지날 때 스캔하고 있으면 크게 의심받는다.'],
    clones: ['늘어나는 관리관', '시간이 지날수록 다른 우주의 관리관이 한 명씩 늘어난다.'],
  };
  const SPECIAL = { // 걷지 않는 감독관 · 걸음 말고 다른 게 중요한 감독관
    reaper: '발소리 없이 순간이동한다. 내 이름을 세 번 부르기 전에 돌아봐야 한다.',
    zeus: '지켜보지는 않는다. 천둥이 울리면 곧 번개로 안경을 끈다.',
    fixed: '단 위에 앉아 움직이지 않는다. 가끔 고개를 들어 본다.',
    table: '마주 앉아 있다. 가끔 고개를 들어 나를 본다.', table2: '마주 앉아 있다. 한 번에 한 명씩 고개를 들어 본다.',
    webcam: '불이 깜빡이면 곧 켜져서 나를 본다. 그때 스캔하거나 딴 데를 보면 의심한다.',
    gaze: '카메라가 켜지면 내 눈을 본다. 대본을 오래 보면 탈락이다.',
    eyeline: '대본을 보는 동안 눈 맞춤이 줄어든다. 눈이 빨개지면 더 빨리 준다.',
    omega: '스캔하는 박자를 읽는다.',
  };
  function cast(T) { // 그 시험 노트의 줄들: { name, n, key(사진), type, lines, sb(손그림), ic(사진 없을 때 얼굴 그림) }
    const M = T.mech || [], S = T.sec || [], out = [], QS = Q, fixedN = (T.staff || []).filter(d => d.fixed).length;
    for (const d of T.staff || []) {
      const key = photoOf(d); let sb, line;
      if (d.type === 'reaper') { sb = 'reaper'; line = SPECIAL.reaper; }
      else if (d.fixed && M.includes('bolt')) { sb = 'zeus'; line = SPECIAL.zeus; }
      else if (d.type === 'webcam') { sb = M.includes('gaze') ? 'gaze' : 'webcam'; line = SPECIAL[sb]; }
      else if (d.type === 'holo') { sb = 'eyeline'; line = SPECIAL.eyeline; }
      else if (d.type === 'omega') { sb = 'omega'; line = SPECIAL.omega; }
      else if (d.fixed && T.layout === 'table') { sb = 'table'; line = fixedN > 1 ? SPECIAL.table2 : SPECIAL.table; }
      else if (d.fixed) { sb = 'fixed'; line = SPECIAL.fixed; }
      else { sb = kindOf(d, T); if (sb === 'enter' && d.visit === 'coffee') sb = 'coffee'; line = sayOf(d, T); }
      if (!line) continue;
      const same = out.find(o => (o.key || o.type) === (key || d.type) && o.sb === sb && !o.watch); // 같은 얼굴·같은 버릇이면 한 줄 (이름이 다르면 이어 적는다)
      if (same) { same.names[d.name] = (same.names[d.name] || 0) + 1; continue; }
      const L = [line];
      if (d.type === 'alien' && M.includes('threeeyes')) L.push('등을 돌려도 세 번째 눈으로 본다.');
      if (M.includes('telepathy') && !d.fixed) L.push('답을 떠올리는 동안 보고 있으면 생각을 읽는다.');
      out.push({ names: { [d.name]: 1 }, key, type: d.type, sb, lines: L, ic: key ? null : d.type });
    }
    const add = (w, sb) => { const W = WATCH[w]; out.push({ names: { [W[0]]: 1 }, key: W[2] || null, type: w, sb: sb || w, lines: [W[1]], ic: W[2] ? null : w, watch: true }); };
    if (T.id === 'dream') add('dream'); if (T.id === 'mirror') add('mirror');
    if (T.id === 'afterlife') add('ghost');
    if (T.id === 'gods' && QS.get('medusa') !== 'old' && QS.get('venue') !== 'old' && typeof VEN !== 'undefined') add('medusa');
    if (M.includes('mole')) add('mole'); if (M.includes('peek')) add('peek');
    if (S.includes('cctv')) add('cctv');
    if (S.includes('pulse') && T.pulse !== 'alert') add(T.pulse === 'drone' ? 'wave' : T.pulse === 'screen' ? 'screen' : T.pulse === 'emp' ? 'emp' : 'pulse');
    if (M.includes('drone')) add('drone'); if (T.id === 'aicourt') add('sweep'); if (M.includes('clones')) add('clones');
    if (T.id === 'calbar' && typeof GLASS !== 'undefined' && GLASS.ON && QS.get('venue') !== 'old') add('dog');
    for (const e of out) { const nm = Object.keys(e.names); e.n = nm.length === 1 ? e.names[nm[0]] : 1; e.name = nm.map(x => e.names[x] > 1 && nm.length > 1 ? `${x} ×${e.names[x]}` : x).join(' · '); }
    return out.slice(0, 6);
  }

  // ---- 연필 손그림: 흔들리는 두 겹 선. 같은 칸은 늘 같은 모양 (씨앗 고정) ----
  const INK = '#363a46', RED = '#b5473c';
  const AL = 0.33, AR = 0.67, FY = 0.27, BY = 0.87, MX = 0.5, MY = 0.63; // 교실 지도: 왼·오른 통로, 앞·뒤 끝, 내 자리
  function pen(b, x, y, w, h, seed) {
    let n = (seed * 9973 + 7) % 2147483646 + 1;
    const rr = () => (n = n * 16807 % 2147483647) / 2147483647, S = Math.min(w, h), X = u => x + u * w, Y = v => y + v * h, U = S / 46;
    const P = { S, U, X, Y };
    P.line = (pts, o = {}) => { const lw = (o.w || 1) * U, col = o.col || INK, a = o.a == null ? 1 : o.a;
      for (let pass = 0; pass < 2; pass++) { b.beginPath();
        for (let i = 0; i < pts.length; i++) { const px = X(pts[i][0]) + (rr() - 0.5) * 0.7 * U, py = Y(pts[i][1]) + (rr() - 0.5) * 0.7 * U;
          if (!i) b.moveTo(px, py); else { const qx = X(pts[i - 1][0]), qy = Y(pts[i - 1][1]), dx = px - qx, dy = py - qy, L = Math.hypot(dx, dy) || 1, bow = (rr() - 0.5) * Math.min(1.6 * U, L * 0.09);
            b.quadraticCurveTo((px + qx) / 2 - dy / L * bow, (py + qy) / 2 + dx / L * bow, px, py); } }
        if (o.close) b.closePath();
        b.lineCap = 'round'; b.lineJoin = 'round'; b.lineWidth = lw * (pass ? 0.55 : 1); b.strokeStyle = col; b.globalAlpha = a * (pass ? 0.4 : 0.86);
        if (o.dash) b.setLineDash([o.dash * U, o.dash * 0.9 * U]); b.stroke(); b.setLineDash([]); }
      b.globalAlpha = 1; };
    P.fill = (pts, col, a) => { b.beginPath(); pts.forEach(([u, v], i) => i ? b.lineTo(X(u), Y(v)) : b.moveTo(X(u), Y(v))); b.closePath(); b.globalAlpha = a; b.fillStyle = col || INK; b.fill(); b.globalAlpha = 1; };
    P.rect = (u, v, w2, h2, o) => P.line([[u, v], [u + w2, v], [u + w2, v + h2], [u, v + h2], [u, v + 0.01]], o);
    P.hatch = (u, v, w2, h2, a) => { for (let t = -h2; t < w2; t += 0.035) { const x0 = Math.max(u, u + t), x1 = Math.min(u + w2, u + t + h2); if (x1 > x0) P.line([[x0, v + h2 - (x0 - u - t)], [x1, v + h2 - (x1 - u - t)]], { w: 0.5, a: a || 0.6 }); } };
    P.circ = (u, v, r, o = {}) => { const pts = [], k = 16, s0 = rr() * 6.28, sx = o.sx || 1, sy = o.sy || 1; // r 은 칸의 짧은 변 기준 (sx·sy 로 타원)
      if (o.fill) { b.beginPath(); b.ellipse(X(u), Y(v), r * sx * S * 0.94, r * sy * S * 0.94, 0, 0, 7); b.globalAlpha = o.fill; b.fillStyle = o.col || INK; b.fill(); b.globalAlpha = 1; }
      for (let i = 0; i <= k + 1; i++) { const t = s0 + i / k * 6.28, rr2 = r * (1 + (rr() - 0.5) * 0.12); pts.push([u + Math.cos(t) * rr2 * sx * S / w, v + Math.sin(t) * rr2 * sy * S / h]); } P.line(pts, o); };
    P.arrow = (pts, o = {}) => { P.line(pts, o); const [u1, v1] = pts[pts.length - 1], [u0, v0] = pts[pts.length - 2], dx = (u1 - u0) * w, dy = (v1 - v0) * h, L = Math.hypot(dx, dy) || 1, hs = (o.head || 0.09) * S, ax = dx / L, ay = dy / L;
      const pa = [u1 - (ax * hs + ay * hs * 0.6) / w, v1 - (ay * hs - ax * hs * 0.6) / h], pb = [u1 - (ax * hs - ay * hs * 0.6) / w, v1 - (ay * hs + ax * hs * 0.6) / h]; P.line([pa, [u1, v1], pb], { w: o.w, col: o.col, a: o.a }); };
    P.txt = (s, u, v, sz, o = {}) => { b.globalAlpha = o.a || 0.9; b.fillStyle = o.col || INK; b.font = `${o.wt || 700} ${sz * U}px ${typeof FONT_KO !== 'undefined' ? FONT_KO : 'sans-serif'}`; b.textAlign = o.al || 'center'; b.textBaseline = 'middle'; b.fillText(s, X(u), Y(v)); b.globalAlpha = 1; };
    // 교실 지도 (위에서 본 모습): 칠판 · 교탁 · 책상 3×3 · 내 자리(빗금) · 문(필요할 때)
    P.room = (o = {}) => { P.rect(0.04, 0.05, 0.92, 0.9, { w: 0.9, a: 0.75 }); P.line([[0.3, 0.1], [0.7, 0.1]], { w: 2.2, a: 0.8 }); P.rect(0.43, 0.14, 0.14, 0.055, { w: 0.6, a: 0.5 });
      for (const cx of [0.17, 0.5, 0.83]) for (const cy of [0.45, 0.63, 0.81]) { if (cx === MX && cy === MY) continue; P.rect(cx - 0.07, cy - 0.04, 0.14, 0.08, { w: 0.55, a: 0.32 }); }
      if (!o.noMe) { P.rect(MX - 0.07, MY - 0.04, 0.14, 0.08, { w: 1.1 }); P.hatch(MX - 0.07, MY - 0.04, 0.14, 0.08, 0.7); }
      if (o.door) { P.line([[0.96, 0.13], [0.96, 0.27]], { w: 2.6, col: '#f7f1e1', a: 1 }); P.line([[0.96, 0.13], [0.86, 0.2]], { w: 0.8 }); } };
    // 사람 (위에서 본 머리 + 어깨). look 이면 내 자리로 시선, shut 이면 감은 눈
    P.who = (u, v, o = {}) => { const r = 0.062;
      if (o.snake) for (let i = 0; i < 6; i++) { const t = i / 6 * 6.28; P.line([[u + Math.cos(t) * r * 0.9 * S / w, v + Math.sin(t) * r * 0.9 * S / h], [u + Math.cos(t + 0.5) * r * 1.9 * S / w, v + Math.sin(t + 0.5) * r * 1.9 * S / h]], { w: 0.6 }); }
      if (o.ghost) P.line([[u - r * 1.3 * S / w, v], [u - r * 1.1 * S / w, v + r * 2.2 * S / h], [u - r * 0.4 * S / w, v + r * 1.6 * S / h], [u + r * 0.3 * S / w, v + r * 2.3 * S / h], [u + r * 1.1 * S / w, v + r * 1.7 * S / h], [u + r * 1.3 * S / w, v]], { w: 0.7, dash: o.dim ? 1.6 : 0 });
      else P.circ(u, v, r, { sx: 1.8, sy: 1.05, w: 0.6, fill: o.dim ? 0.06 : 0.14, a: o.dim ? 0.35 : 0.65, dash: o.dim ? 1.4 : 0 }); // 어깨
      if (o.robot) P.rect(u - r * 0.9 * S / w, v - r * 0.9 * S / h, r * 1.8 * S / w, r * 1.8 * S / h, { w: 0.9, a: o.dim ? 0.4 : 1 });
      else P.circ(u, v, r, { w: 0.9, fill: o.dim ? 0 : 0.55, a: o.dim ? 0.45 : 1, dash: o.dim ? 1.4 : 0 });
      if (o.alien) for (const k of [-1, 0, 1]) P.circ(u + k * r * 0.55 * S / w, v - r * 0.15 * S / h, r * 0.16, { w: 0.5, col: '#f7f1e1', fill: 0.9 });
      if (o.look) P.look(u, v, o.at || [MX, MY], o.red);
      if (o.shut) P.eye(u + (u < 0.5 ? -1 : 1) * 0.13, v - 0.1, false);
      if (o.stop) { P.line([[u - 0.07, v + 0.13], [u + 0.07, v + 0.13]], { w: 0.9 }); }
    };
    P.look = (u, v, at, red) => { const [tu, tv] = at; for (const k of [-0.045, 0, 0.045]) P.line([[u, v], [tu + k, tv]], { w: 0.65, dash: 1.5, col: red ? RED : INK, a: 0.85 }); P.eye(u + (tu < u ? 0.12 : -0.12), v - 0.09, true, red); };
    P.eye = (u, v, open, red) => { const ew = 0.085, eh = 0.05 * (w / h); const c = red ? RED : INK;
      if (open) { P.line([[u - ew, v], [u - ew * 0.4, v - eh], [u + ew * 0.4, v - eh], [u + ew, v], [u + ew * 0.4, v + eh], [u - ew * 0.4, v + eh], [u - ew, v]], { w: 0.7, col: c }); P.circ(u, v, 0.02, { w: 0.6, fill: 0.9, col: c }); }
      else { P.line([[u - ew, v - eh * 0.3], [u - ew * 0.3, v + eh * 0.6], [u + ew * 0.3, v + eh * 0.6], [u + ew, v - eh * 0.3]], { w: 0.7, col: c }); for (const k of [-0.5, 0, 0.5]) P.line([[u + k * ew, v + eh * 0.6], [u + k * ew * 1.3, v + eh * 1.5]], { w: 0.5, col: c }); } };
    P.stops = (u, vs) => { const xs = vs.map((_, i) => u + (i % 2 ? 0.035 : -0.035)); // 같은 줄에서 멈춘 자리 1·2·3 (점선으로 이은 동그라미 번호)
      for (let i = 0; i + 1 < vs.length; i++) P.line([[xs[i], vs[i]], [xs[i + 1], vs[i + 1]]], { w: 0.6, dash: 1.3, a: 0.8 });
      vs.forEach((v, i) => { P.circ(xs[i], v, 0.062, { w: 0.8, fill: 0.9, col: '#f7f1e1' }); P.circ(xs[i], v, 0.062, { w: 0.8 }); P.txt(String(i + 1), xs[i], v + 0.004, 6.4, { wt: 800 }); }); };
    P.bang = (u, v) => P.txt('!', u, v, 13, { col: RED, wt: 900 });
    P.beep = (u, v, sc = 1) => { const d = 0.075 * S * sc, du = d / w, dv = d / h; // 삐삐: 스피커 + 소리 물결
      P.line([[u - du, v - 0.5 * dv], [u, v - 0.5 * dv], [u + 0.9 * du, v - 1.2 * dv], [u + 0.9 * du, v + 1.2 * dv], [u, v + 0.5 * dv], [u - du, v + 0.5 * dv], [u - du, v - 0.5 * dv]], { w: 0.9 });
      for (const k of [1, 1.8]) { const pts = []; for (let i = 0; i <= 6; i++) { const t = -0.85 + i / 6 * 1.7; pts.push([u + 0.9 * du + Math.cos(t) * k * du, v + Math.sin(t) * k * dv]); } P.line(pts, { w: 0.75 }); } };
    // 물건들
    P.cam = (u, v, ang, o = {}) => { const c = Math.cos(ang), s = Math.sin(ang), L = o.len || 0.55, sp = 0.32;
      P.rect(u - 0.05, v - 0.04, 0.1, 0.08, { w: 0.9 }); P.circ(u + c * 0.05, v + s * 0.05 * w / h, 0.025, { w: 0.7, fill: 0.8 });
      const p1 = [u + Math.cos(ang - sp) * L, v + Math.sin(ang - sp) * L * w / h], p2 = [u + Math.cos(ang + sp) * L, v + Math.sin(ang + sp) * L * w / h];
      P.line([[u, v], p1], { w: 0.6, dash: 1.5, col: o.red ? RED : INK }); P.line([[u, v], p2], { w: 0.6, dash: 1.5, col: o.red ? RED : INK }); if (o.red) P.fill([[u, v], p1, p2], RED, 0.12); };
    P.drone = (u, v, sc = 1) => { const d = 0.07 * sc; P.line([[u - d, v - d * w / h], [u + d, v + d * w / h]], { w: 0.9 }); P.line([[u - d, v + d * w / h], [u + d, v - d * w / h]], { w: 0.9 }); for (const [a2, b2] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) P.circ(u + a2 * d, v + b2 * d * w / h, 0.04 * sc, { w: 0.6 }); P.circ(u, v, 0.025 * sc, { w: 0.7, fill: 0.8 }); };
    P.waves = (u, v, rs, o = {}) => { for (const r of rs) { const pts = []; for (let i = 0; i <= 10; i++) { const t = (o.a0 || 0.15) * Math.PI + i / 10 * (o.span || 0.7) * Math.PI; pts.push([u + Math.cos(t) * r, v + Math.sin(t) * r * w / h]); } P.line(pts, { w: 0.75, col: o.col, a: 0.85 }); } };
    P.glasses = (u, v, sc = 1, o = {}) => { const r = 0.085 * sc, q = r * S / w, qv = r * S / h;
      if (o.torn) { // 깨진 안경 화면: 위아래가 가로로 찢겨 어긋나고, 찢긴 자리는 빨간 지그재그
        const d = q * 0.8, half = (cx, up) => P.line(Array.from({ length: 9 }, (_, i) => { const t = Math.PI * (i / 8) * (up ? -1 : 1); return [cx + Math.cos(t) * q + (up ? -d : d) / 2, v + Math.sin(t) * qv + (up ? -1 : 1) * qv * 0.22]; }), { w: 1 }); for (const k of [-1, 1]) { half(u + k * q * 1.15, true); half(u + k * q * 1.15, false); P.line([[u + k * q * 2.15 - d / 2, v - qv * 0.3], [u + k * q * 2.7 - d / 2, v - qv * 0.6]], { w: 0.8 }); }
        P.line([[u - q * 0.25 - d / 2, v - qv * 0.3], [u + q * 0.25 - d / 2, v - qv * 0.3]], { w: 0.8 }); P.line(Array.from({ length: 8 }, (_, i) => [u + (i / 3.5 - 1) * q * 2.9, v + (i % 2 ? 0.2 : -0.2) * qv]), { w: 0.8, col: RED }); return; }
      P.circ(u - q * 1.15, v, r, { w: 1 }); P.circ(u + q * 1.15, v, r, { w: 1 }); P.line([[u - q * 0.25, v - qv * 0.2], [u + q * 0.25, v - qv * 0.2]], { w: 0.8 }); P.line([[u - q * 2.15, v - qv * 0.3], [u - q * 2.7, v - qv * 0.6]], { w: 0.8 }); P.line([[u + q * 2.15, v - qv * 0.3], [u + q * 2.7, v - qv * 0.6]], { w: 0.8 });
      if (o.off) { P.line([[u - q * 1.9, v - qv * 1.2], [u - q * 0.6, v + qv * 1.1]], { w: 0.9, col: RED }); P.line([[u + q * 0.4, v - qv * 1.2], [u + q * 1.9, v + qv * 1.1]], { w: 0.9, col: RED }); } };
    P.bolt = (u, v, sc = 1) => P.line([[u + 0.06 * sc, v - 0.2 * sc], [u - 0.03 * sc, v - 0.02 * sc], [u + 0.04 * sc, v - 0.02 * sc], [u - 0.06 * sc, v + 0.2 * sc]], { w: 1.2 });
    P.clock = (u, v, r, hand) => { P.circ(u, v, r, { w: 0.9 }); P.line([[u, v], [u, v - r * 0.75 * S / h]], { w: 0.8 }); P.line([[u, v], [u + Math.cos(hand) * r * 0.6 * S / w, v + Math.sin(hand) * r * 0.6 * S / h]], { w: 0.8 }); };
    P.cup = (u, v) => { P.line([[u - 0.04, v - 0.05], [u - 0.03, v + 0.05], [u + 0.03, v + 0.05], [u + 0.04, v - 0.05]], { w: 0.8 }); P.line([[u + 0.04, v - 0.02], [u + 0.065, v - 0.01], [u + 0.035, v + 0.025]], { w: 0.6 }); P.line([[u - 0.01, v - 0.09], [u + 0.005, v - 0.13]], { w: 0.5 }); };
    P.bubble = (u, v, bw, bh, s) => { P.line([[u - bw / 2, v - bh / 2], [u + bw / 2, v - bh / 2], [u + bw / 2, v + bh / 2], [u - bw * 0.1, v + bh / 2], [u - bw * 0.25, v + bh / 2 + 0.1], [u - bw * 0.25, v + bh / 2], [u - bw / 2, v + bh / 2], [u - bw / 2, v - bh / 2 + 0.005]], { w: 0.8 }); if (s) P.txt(s, u, v, 8); };
    P.desk = (u, v, sc = 1) => { P.line([[u - 0.3 * sc, v], [u + 0.3 * sc, v]], { w: 1.4 }); P.line([[u - 0.26 * sc, v], [u - 0.26 * sc, v + 0.3 * sc]], { w: 0.9 }); P.line([[u + 0.26 * sc, v], [u + 0.26 * sc, v + 0.3 * sc]], { w: 0.9 }); };
    P.face = (u, v, sc = 1, o = {}) => { const r = 0.2 * sc; P.circ(u, v, r, { w: 1 }); for (const k of [-1, 1]) { if (o.closed) P.line([[u + k * r * 0.45 - r * 0.15, v - r * 0.05], [u + k * r * 0.45 + r * 0.15, v - r * 0.05]], { w: 0.9 }); else P.circ(u + k * r * 0.4, v - r * 0.08, r * 0.13, { w: 0.7, fill: o.red ? 0 : 0.9, col: o.red ? RED : INK }); }
      if (o.red) for (const k of [-1, 1]) P.circ(u + k * r * 0.4, v - r * 0.08, r * 0.07, { w: 0.6, fill: 1, col: RED });
      if (o.snake) for (let i = 0; i < 7; i++) { const t = Math.PI * (1.05 + i / 6 * 0.9); P.line([[u + Math.cos(t) * r * S / w, v + Math.sin(t) * r * S / h], [u + Math.cos(t) * r * 1.6 * S / w + 0.02, v + Math.sin(t) * r * 1.6 * S / h - 0.02], [u + Math.cos(t) * r * 1.9 * S / w - 0.01, v + Math.sin(t) * r * 2.0 * S / h]], { w: 0.7 }); }
      if (o.ghost) P.line([[u - r * S / w, v], [u - r * S / w * 1.05, v + 0.32 * sc], [u - r * 0.3 * S / w, v + 0.25 * sc], [u + r * 0.3 * S / w, v + 0.33 * sc], [u + r * S / w * 1.05, v + 0.26 * sc], [u + r * S / w, v]], { w: 0.8 }); };
    P.dog = (u, v, sc = 1, o = {}) => { const k = sc; P.line([[u - 0.22 * k, v], [u - 0.15 * k, v - 0.07 * k], [u + 0.1 * k, v - 0.07 * k], [u + 0.18 * k, v - 0.03 * k]], { w: 1 }); P.line([[u - 0.22 * k, v], [u - 0.2 * k, v + 0.14 * k]], { w: 0.9 }); P.line([[u - 0.1 * k, v + 0.02 * k], [u - 0.1 * k, v + 0.14 * k]], { w: 0.9 }); P.line([[u + 0.04 * k, v + 0.01 * k], [u + 0.06 * k, v + 0.14 * k]], { w: 0.9 }); P.line([[u + 0.14 * k, v], [u + 0.16 * k, v + 0.14 * k]], { w: 0.9 });
      P.line([[u - 0.22 * k, v], [u + 0.14 * k, v]], { w: 0.8 }); P.line([[u - 0.22 * k, v - 0.03 * k], [u - 0.3 * k, v - 0.12 * k]], { w: 0.8 }); // 꼬리
      const hx = u + 0.18 * k, hy = v - 0.06 * k, dn = o.sniff ? 0.08 * k : 0; P.line([[hx, hy], [hx + 0.06 * k, hy - 0.06 * k + dn], [hx + 0.13 * k, hy - 0.01 * k + dn * 1.3], [hx + 0.11 * k, hy + 0.03 * k + dn * 1.3], [hx + 0.02 * k, hy + 0.04 * k]], { w: 0.9 }); P.line([[hx + 0.05 * k, hy - 0.05 * k + dn], [hx + 0.03 * k, hy + 0.02 * k + dn]], { w: 0.7 });
      if (o.item) P.rect(hx + 0.1 * k, hy + dn * 1.3 - 0.005, 0.07 * k, 0.05 * k, { w: 0.8 }); };
    P.bag = (u, v, sc = 1) => { P.line([[u - 0.12 * sc, v - 0.08 * sc], [u + 0.12 * sc, v - 0.08 * sc], [u + 0.14 * sc, v + 0.12 * sc], [u - 0.14 * sc, v + 0.12 * sc], [u - 0.12 * sc, v - 0.075 * sc]], { w: 1 }); P.line([[u - 0.06 * sc, v - 0.08 * sc], [u - 0.04 * sc, v - 0.15 * sc], [u + 0.04 * sc, v - 0.15 * sc], [u + 0.06 * sc, v - 0.08 * sc]], { w: 0.8 }); };
    P.laptop = (u, v, sc = 1, o = {}) => { P.rect(u - 0.24 * sc, v - 0.3 * sc, 0.48 * sc, 0.32 * sc, { w: 1 }); P.line([[u - 0.3 * sc, v + 0.08 * sc], [u + 0.3 * sc, v + 0.08 * sc], [u + 0.24 * sc, v + 0.02 * sc]], { w: 0.9 }); P.line([[u - 0.3 * sc, v + 0.08 * sc], [u - 0.24 * sc, v + 0.02 * sc]], { w: 0.9 });
      P.circ(u, v - 0.255 * sc, 0.018, { w: 0.7, fill: o.on ? 1 : 0.2, col: o.on ? RED : INK }); if (o.blink) for (const a2 of [-2.4, -1.57, -0.7]) P.line([[u + Math.cos(a2) * 0.05, v - 0.255 * sc + Math.sin(a2) * 0.06], [u + Math.cos(a2) * 0.09, v - 0.255 * sc + Math.sin(a2) * 0.11]], { w: 0.6 }); };
    P.table = (u, v, n) => { P.line([[0.08, v], [0.92, v]], { w: 1.3 }); for (let i = 0; i < n; i++) { const x = n === 1 ? u : 0.22 + i * 0.56 / (n - 1); P.circ(x, v - 0.13, 0.07, { w: 0.9, fill: 0.35 }); P.line([[x - 0.12, v - 0.01], [x - 0.08, v - 0.06], [x + 0.08, v - 0.06], [x + 0.12, v - 0.01]], { w: 0.8 }); } };
    P.script = (u, v) => { P.rect(u - 0.1, v - 0.13, 0.2, 0.26, { w: 0.9 }); for (let i = 0; i < 4; i++) P.line([[u - 0.07, v - 0.08 + i * 0.055], [u + 0.07 - (i === 3 ? 0.05 : 0), v - 0.08 + i * 0.055]], { w: 0.5, a: 0.7 }); };
    P.mirror = (u, v) => { P.rect(u - 0.2, v - 0.3, 0.4, 0.6, { w: 1.1 }); P.line([[u + 0.08, v - 0.24], [u + 0.15, v - 0.17]], { w: 0.6, a: 0.6 }); P.line([[u + 0.04, v - 0.22], [u + 0.15, v - 0.11]], { w: 0.6, a: 0.6 }); };
    P.cracks = (u, v) => { for (const [a2, l] of [[0.3, 0.25], [2.4, 0.22], [4.1, 0.2], [5.3, 0.24]]) P.line([[u, v], [u + Math.cos(a2) * l * 0.5, v + Math.sin(a2) * l * 0.5 + 0.03], [u + Math.cos(a2) * l, v + Math.sin(a2) * l]], { w: 0.7 }); };
    P.drops = (u, v) => { for (const [du, dv] of [[-0.06, 0], [0.05, 0.08], [-0.01, 0.15]]) P.line([[u + du, v + dv - 0.035], [u + du - 0.018, v + dv + 0.01], [u + du, v + dv + 0.025], [u + du + 0.018, v + dv + 0.01], [u + du, v + dv - 0.035]], { w: 0.7 }); };
    P.throne = (u, v) => { P.line([[u - 0.18, v + 0.22], [u - 0.18, v - 0.22], [u - 0.1, v - 0.3], [u + 0.1, v - 0.3], [u + 0.18, v - 0.22], [u + 0.18, v + 0.22]], { w: 1.1 }); P.line([[u - 0.24, v + 0.22], [u + 0.24, v + 0.22]], { w: 1.2 }); };
    P.cloud = (u, v) => P.line([[u - 0.2, v + 0.05], [u - 0.21, v - 0.03], [u - 0.12, v - 0.08], [u - 0.06, v - 0.14], [u + 0.05, v - 0.13], [u + 0.1, v - 0.07], [u + 0.2, v - 0.05], [u + 0.21, v + 0.05], [u - 0.2, v + 0.05]], { w: 0.9 });
    return P;
  }
  const scene = P => P.rect(0.04, 0.05, 0.92, 0.9, { w: 0.9, a: 0.75 }); // 지도 아닌 칸의 테두리
  // 이야기판: 버릇·감시마다 2~3칸. 문장(KINDS·WATCH·SPECIAL)과 같은 순서로 읽힌다
  const SB = {
    move3: [p => { p.room(); p.stops(AL, [0.82, 0.5, 0.7]); }, p => { p.room(); p.who(AL, 0.7); p.arrow([[AL, 0.65], [AL, FY - 0.02]]); p.arrow([[AL, 0.75], [AL, BY + 0.02]], { dash: 1.6, a: 0.55 }); }, p => { p.room(); p.arrow([[AL, FY], [AR, FY], [AR, 0.43]]); p.who(AR, 0.43); }],
    move2: [p => { p.room(); p.stops(AL, [0.8, 0.56]); }, p => { p.room(); p.who(AL, 0.56); p.arrow([[AL, 0.51], [AL, FY - 0.02]]); p.arrow([[AL, 0.61], [AL, BY + 0.02]], { dash: 1.6, a: 0.55 }); }, p => { p.room(); p.arrow([[AL, FY], [AR, FY], [AR, 0.43]]); p.who(AR, 0.43); }],
    frontlook: [p => { p.room(); p.who(AL, 0.76, { dim: 1 }); p.arrow([[AL, 0.72], [AL, FY - 0.03]]); }, p => { p.room(); p.who(AL, FY, { look: 1 }); }],
    far: [p => { p.room(); p.who(AL, MY, { shut: 1 }); }, p => { p.room(); p.who(AL, BY, { look: 1 }); }],
    quiet: [p => { p.room(); p.arrow([[AL, 0.86], [AL, 0.5]]); p.who(AL, 0.5, { shut: 1 }); }, p => { p.room(); p.who(AL, 0.5, { look: 1, stop: 1 }); }],
    crosslook: [p => { p.room(); p.who(AL, 0.5, { dim: 1 }); p.arrow([[AL, 0.46], [AL, FY], [AR, FY]]); }, p => { p.room(); p.who(AR, FY, { look: 1 }); }],
    lookcross: [p => { p.room(); p.who(AL, 0.45, { look: 1 }); }, p => { p.room(); p.who(AL, 0.45, { dim: 1 }); p.arrow([[AL, 0.41], [AL, FY], [AR, FY]]); }],
    twice: [p => { p.room(); p.who(AL, 0.45, { look: 1 }); p.txt('1', 0.13, 0.2, 9); }, p => { p.room(); p.who(AL, 0.45, { shut: 1 }); }, p => { p.room(); p.who(AL, 0.45, { look: 1 }); p.txt('2', 0.13, 0.2, 9); }],
    enter: [p => { p.room({ door: 1 }); p.who(0.93, 0.2, { dim: 1 }); }, p => { p.room({ door: 1 }); p.arrow([[0.9, 0.2], [AR, 0.2], [AR, 0.33]]); p.who(AR, 0.33); }, p => { p.room({ door: 1 }); p.who(AR, 0.33, { look: 1 }); }],
    coffee: [p => { p.room({ door: 1 }); p.who(AR, 0.36, { dim: 1 }); p.arrow([[AR, 0.32], [AR, 0.2], [0.93, 0.2]]); p.cup(0.86, 0.33); }, p => { p.room({ door: 1 }); p.arrow([[0.9, 0.2], [AR, 0.2], [AR, 0.33]]); p.who(AR, 0.33); p.cup(0.8, 0.36); }, p => { p.room({ door: 1 }); p.who(AR, 0.33, { look: 1 }); }],
    sync: [p => { p.room(); p.who(AL, 0.33, { look: 1, alien: 1 }); p.who(AR, 0.5, { alien: 1 }); p.who(AL, 0.86, { alien: 1 }); }, p => { p.room(); p.who(AL, 0.33, { look: 1, alien: 1 }); p.who(AR, 0.5, { look: 1, alien: 1 }); p.who(AL, 0.86, { look: 1, alien: 1 }); }],
    long: [p => { p.room(); p.who(AL, 0.5, { stop: 1 }); }, p => { scene(p); p.clock(0.5, 0.5, 0.2, 2.4); p.arrow([[0.68, 0.3], [0.76, 0.5], [0.68, 0.7]], { w: 0.7, head: 0.06 }); p.txt('…', 0.84, 0.5, 11); }],
    run: [p => { p.room(); p.who(AL, BY, { dim: 1 }); p.arrow([[AL, BY - 0.04], [AL, FY - 0.03]], { w: 1.3 }); p.who(AL, FY); for (const y of [0.55, 0.68]) p.line([[AL - 0.08, y], [AL - 0.14, y + 0.05]], { w: 0.5 }); }, p => { p.room(); p.who(AR, FY, { dim: 1 }); p.arrow([[AR, FY + 0.04], [AR, BY + 0.03]], { w: 1.3 }); p.who(AR, BY); for (const y of [0.45, 0.58]) p.line([[AR + 0.08, y], [AR + 0.14, y - 0.05]], { w: 0.5 }); }],
    pace: [p => { p.room(); for (const [a2, b2] of [[0.86, 0.7], [0.66, 0.5], [0.46, 0.3]]) { p.arrow([[AL, a2], [AL, b2]], { w: 0.8, head: 0.06 }); p.line([[AL - 0.06, a2], [AL + 0.06, a2]], { w: 0.6 }); } p.who(AL, 0.28, { robot: 1 }); }, p => { scene(p); p.clock(0.3, 0.5, 0.16, 0.6); p.txt('=', 0.5, 0.5, 14); p.clock(0.7, 0.5, 0.16, 0.6); }],
    // 감독관이지만 걷지 않거나, 걸음보다 다른 게 중요한 것
    reaper: [p => { p.room(); p.who(AL, 0.42, { dim: 1 }); p.line([[AL, 0.42], [0.5, 0.3], [AR, 0.78]], { dash: 1.4, w: 0.6 }); p.who(AR, 0.78); for (const [a2, b2] of [[0.06, -0.08], [0.09, 0.02], [-0.07, -0.07]]) p.txt('✦', AR + a2, 0.78 + b2, 6); }, p => { scene(p); p.bubble(0.5, 0.36, 0.62, 0.3, '○○○!'); p.txt('1·2·3', 0.5, 0.82, 8); }, p => { p.room(); p.who(AR, 0.78); p.look(MX, MY, [AR, 0.78]); }],
    zeus: [p => { scene(p); p.throne(0.5, 0.55); p.circ(0.5, 0.5, 0.08, { w: 0.9, fill: 0.4 }); p.cloud(0.5, 0.2); for (const x of [0.36, 0.5, 0.64]) p.line([[x, 0.3], [x - 0.02, 0.34]], { w: 0.5 }); }, p => { scene(p); p.bolt(0.5, 0.34, 1.1); p.glasses(0.5, 0.74, 0.9, { off: 1 }); }],
    fixed: [p => { scene(p); p.throne(0.5, 0.55); p.circ(0.5, 0.52, 0.08, { w: 0.9, fill: 0.4 }); p.eye(0.5, 0.28, false); }, p => { scene(p); p.throne(0.5, 0.55); p.circ(0.5, 0.45, 0.08, { w: 0.9, fill: 0.4 }); p.look(0.5, 0.45, [0.5, 0.95]); }],
    table: [p => { scene(p); p.table(0.5, 0.62, 3); p.eye(0.5, 0.25, false); }, p => { scene(p); p.table(0.5, 0.62, 3); p.look(0.5, 0.49, [0.5, 0.95]); }],
    webcam: [p => { scene(p); p.laptop(0.5, 0.6, 1, { blink: 1 }); }, p => { scene(p); p.laptop(0.5, 0.6, 1, { on: 1 }); p.eye(0.5, 0.2, true, true); }],
    gaze: [p => { scene(p); p.laptop(0.5, 0.6, 1, { on: 1 }); p.eye(0.5, 0.2, true, true); }, p => { scene(p); p.script(0.38, 0.52); p.clock(0.72, 0.52, 0.14, 0.2); }],
    eyeline: [p => { scene(p); p.face(0.5, 0.5, 1.1); p.script(0.15, 0.62); }, p => { scene(p); p.face(0.5, 0.5, 1.1, { red: 1 }); p.arrow([[0.86, 0.3], [0.86, 0.72]], { w: 0.8 }); }],
    omega: [p => { scene(p); p.txt('Ω', 0.5, 0.42, 24, { wt: 800 }); for (const x of [0.25, 0.42, 0.59, 0.76]) p.line([[x, 0.78], [x, 0.9]], { w: 0.9 }); }],
    // 감독관이 아닌 것
    cctv: [p => { p.room(); p.cam(0.12, 0.13, 1.72, { len: 0.42 }); p.arrow([[0.17, 0.5], [0.27, 0.53], [0.36, 0.47]], { w: 0.6, head: 0.05 }); }, p => { p.room(); p.cam(0.12, 0.13, Math.atan2(p.Y(MY) - p.Y(0.13), p.X(MX) - p.X(0.12)), { len: 0.66, red: 1 }); }],
    pulse: [p => { p.room(); p.beep(0.74, 0.22); }, p => { p.room(); p.waves(0.5, -0.25, [0.66, 0.84, 1.02], { a0: 0.3, span: 0.4, col: RED }); p.bang(0.62, 0.5); }],
    wave: [p => { p.room(); p.drone(0.8, 0.22, 0.8); p.beep(0.56, 0.22, 0.8); }, p => { p.room(); p.drone(0.8, 0.22, 0.8); p.waves(0.8, 0.22, [0.3, 0.45, 0.6], { a0: 0.5, span: 0.55, col: RED }); p.bang(0.62, 0.5); }],
    screen: [p => { p.room(); p.beep(0.74, 0.22); }, p => { p.room(); p.line([[0.06, 0.58], [0.94, 0.58]], { w: 1.6, col: RED, a: 0.7 }); p.arrow([[0.8, 0.4], [0.8, 0.52]], { w: 0.7, col: RED }); p.bang(0.62, 0.48); }],
    emp: [p => { p.room(); p.bolt(0.5, 0.33, 0.5); p.circ(0.5, 0.33, 0.13, { w: 0.7, dash: 1.3 }); for (const x of [0.3, 0.7]) p.arrow([[x, 0.42], [x, 0.24]], { w: 0.6, head: 0.05 }); }, p => { p.room(); p.waves(0.5, 0.42, [0.12, 0.21, 0.3], { a0: 0, span: 2, col: RED }); p.glasses(0.5, 0.83, 0.95, { torn: 1 }); }],
    drone: [p => { p.room(); p.line([[0.12, 0.85], [0.3, 0.5], [0.15, 0.3], [0.5, 0.2], [0.82, 0.4], [0.7, 0.8]], { dash: 1.5, w: 0.6 }); p.drone(0.7, 0.8, 0.9); }, p => { p.room(); p.drone(MX, MY - 0.07, 1); p.circ(MX, MY, 0.12, { w: 0.7, col: RED, dash: 1.3 }); }],
    peek: [p => { p.room(); p.who(AL, 0.5, { dim: 1 }); p.line([[AL, 0.55], [0.42, 0.72], [MX, MY + 0.04]], { dash: 1.4, w: 0.7 }); p.arrow([[0.42, 0.72], [MX - 0.02, MY + 0.05]], { w: 0.6, head: 0.05 }); }, p => { scene(p); p.desk(0.5, 0.32, 1.25); p.eye(0.42, 0.72, true, true); p.eye(0.58, 0.72, true, true); }],
    mole: [p => { p.room(); p.who(MX, 0.45, {}); for (const k of [-1, 1]) { p.line([[MX + k * 0.12, 0.4], [MX + k * 0.15, 0.45], [MX + k * 0.12, 0.5]], { w: 0.6 }); } }, p => { p.room(); p.who(MX, 0.45, { look: 1, at: [MX, MY - 0.02], red: 1 }); }],
    dog: [p => { scene(p); p.bag(0.68, 0.62, 0.9); p.dog(0.38, 0.62, 1, { sniff: 1 }); }, p => { scene(p); p.dog(0.42, 0.6, 1, { item: 1 }); p.arrow([[0.2, 0.86], [0.06, 0.86]], { w: 0.7 }); }],
    medusa: [p => { p.room(); p.who(AL, 0.36, { snake: 1 }); p.line([[AL, 0.4], [AL - 0.04, 0.55], [AL + 0.03, 0.7]], { dash: 1.4, w: 0.6 }); }, p => { p.room(); p.who(MX, MY - 0.12, { snake: 1 }); }, p => { scene(p); p.face(0.5, 0.3, 0.72, { snake: 1 }); p.line([[0.5, 0.45], [0.5, 0.56]], { w: 0.7, dash: 1.2 }); p.face(0.4, 0.75, 0.6, { closed: 1 }); p.hatch(0.29, 0.64, 0.22, 0.22, 0.55); p.txt('3초', 0.77, 0.8, 8); }],
    ghost: [p => { p.room(); p.who(AR, 0.36, { ghost: 1 }); }, p => { p.room(); p.who(MX, MY - 0.14, { ghost: 1 }); p.drops(MX, MY - 0.02); }, p => { scene(p); p.face(0.5, 0.42, 1, { ghost: 1 }); p.bang(0.84, 0.25); }],
    mirror: [p => { scene(p); p.mirror(0.5, 0.5); }, p => { scene(p); p.mirror(0.5, 0.5); p.face(0.5, 0.45, 0.7); p.look(0.5, 0.45, [0.5, 0.95]); }],
    dream: [p => { p.room(); for (const k of [0, 1, 2]) p.line([[MX - 0.1 + k * 0.1, MY + 0.12], [MX - 0.08 + k * 0.1, MY + 0.17], [MX - 0.11 + k * 0.1, MY + 0.22]], { w: 0.6 }); }, p => { p.room(); p.who(MX + 0.15, MY, { look: 1, at: [MX, MY] }); }],
    sweep: [p => { p.room(); p.fill([[0.1, 0.06], [0.2, 0.06], [0.2, 0.94], [0.1, 0.94]], RED, 0.18); p.arrow([[0.22, 0.5], [0.36, 0.5]], { w: 0.8, col: RED }); }, p => { p.room(); p.fill([[0.44, 0.06], [0.56, 0.06], [0.56, 0.94], [0.44, 0.94]], RED, 0.2); p.bang(0.66, 0.5); }],
    clones: [p => { p.room(); p.who(AL, 0.45); }, p => { p.room(); p.who(AL, 0.45); p.who(AR, 0.7); }, p => { p.room(); p.who(AL, 0.45); p.who(AR, 0.7); p.who(AR, 0.32); p.txt('+', 0.86, 0.2, 10); }],
  };
  // 사진이 없는 것의 얼굴 칸 그림 (연필)
  const ICON = {
    robot: p => { p.rect(0.3, 0.22, 0.4, 0.3, { w: 1 }); p.line([[0.5, 0.22], [0.5, 0.12]], { w: 0.8 }); p.circ(0.5, 0.1, 0.03, { w: 0.6 }); p.circ(0.41, 0.37, 0.04, { w: 0.7, fill: 0.8 }); p.circ(0.59, 0.37, 0.04, { w: 0.7, fill: 0.8 }); p.rect(0.26, 0.58, 0.48, 0.3, { w: 1 }); },
    webcam: p => p.laptop(0.5, 0.62, 1.2, { on: 1 }), holo: p => { p.face(0.5, 0.42, 1.2); p.line([[0.22, 0.86], [0.78, 0.86]], { w: 0.8, dash: 1.4 }); }, omega: p => p.txt('Ω', 0.5, 0.5, 26, { wt: 800 }),
    cctv: p => p.cam(0.42, 0.45, 0.6, { len: 0.42 }), pulse: p => p.waves(0.5, 0.15, [0.25, 0.42, 0.59], { a0: 0.2, span: 0.6 }), wave: p => { p.drone(0.5, 0.35, 1.2); p.waves(0.5, 0.35, [0.25, 0.4], { a0: 0.25, span: 0.5 }); },
    screen: p => { p.rect(0.28, 0.18, 0.44, 0.62, { w: 1 }); p.line([[0.24, 0.48], [0.76, 0.48]], { w: 1.2, col: RED }); }, emp: p => { p.bolt(0.5, 0.5, 1.4); p.circ(0.5, 0.5, 0.3, { w: 0.7, dash: 1.4 }); },
    drone: p => p.drone(0.5, 0.5, 1.8), peek: p => { p.desk(0.5, 0.3, 1.2); p.eye(0.4, 0.72, true); p.eye(0.6, 0.72, true); }, mole: p => { p.circ(0.5, 0.35, 0.14, { w: 1, fill: 0.3 }); p.line([[0.3, 0.78], [0.38, 0.55], [0.62, 0.55], [0.7, 0.78]], { w: 1 }); p.txt('?', 0.78, 0.2, 14, { col: RED }); },
    dog: p => p.dog(0.42, 0.55, 1.5, { sniff: 1 }), mirror: p => { p.mirror(0.5, 0.5); p.face(0.5, 0.45, 0.6); }, sweep: p => { p.fill([[0.38, 0.1], [0.62, 0.1], [0.62, 0.9], [0.38, 0.9]], RED, 0.25); p.arrow([[0.66, 0.5], [0.86, 0.5]], { w: 0.8 }); },
    clones: p => { for (const [x, y] of [[0.3, 0.6], [0.5, 0.4], [0.7, 0.6]]) { p.circ(x, y, 0.1, { w: 0.9, fill: 0.4 }); } },
  };
  function panels(sb) { return (SB[sb] || []).length; }
  function sketch(b, sb, i, x, y, w, h, seed) { const f = SB[sb] && SB[sb][i]; if (!f) return; b.save(); f(pen(b, x, y, w, h, seed)); b.restore(); }
  function icon(b, ic, x, y, w, h) { const f = ICON[ic]; if (!f) return false; b.save(); f(pen(b, x, y, w, h, ic.length * 31)); b.restore(); return true; }
  function legend(b, x, y, w, h) { const P = pen(b, x, y, w, h, 3); P.rect(0, 0.15, 1, 0.7, { w: 1.1 }); P.hatch(0, 0.15, 1, 0.7, 0.7); }
  return { get on() { return ON; }, KINDS, kindOf, sayOf, init, onPhase, tick, pre, move, afterWatch, afterCross, enter, noPlan, cast, panels, sketch, icon, legend };
})();
