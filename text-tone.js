// PROTOTYPE - NOT FOR PRODUCTION
// 12-05 승민 고름 (튜토리얼·적발 글씨 점검 보드). 게임 본체 파일은 그대로 두고 감싸서 덧붙인다. bust-fx.js 다음에 불러야 한다.
// 12-05 2차: ?bwtop=gear|cheat|scene 적발 위 흰 글씨(장비 이름·부정행위·현장, 새 글자는 assets/fonts/bhs-tt1~9.woff2), 아래 작은 '○○에게 걸림' 줄은 뺀다
//  ?tutvoice=1  튜토리얼(첫 시험) 안내 = 시안 C '속마음 말투'
//               - 아래 큰 안내 글씨(크기 22, 맨 아래)를 시험장 자막과 같은 크기·자리(12, 아래에서 48)로, 문구는 혼잣말 자막 말투로
//               - 위쪽 검은 안내 막대(필통 폰 번호 보고 마킹 · 누가 보고 있어요)도 같은 자막 줄로 내린다 (첫 시험만)
//               - 글씨가 작아진 만큼 누를 자리 옆 이름표(꾹 누르기 · 정면 보기 …)를 조금 키운다 (8 → 10.5)
//  ?bustword=1  적발 화면 = 시안 A '글씨만 타이틀 방식'
//               - 가운데 배치는 그대로, 'AI 안경 / 적발' 두 줄을 지금 타이틀 글씨처럼 (빨강·파랑 어긋남 + 짙은 번짐 + 글자 안 가로줄)
//               - 화면 전체 빨간 막·화면을 긋는 가로줄 두 개·예전 둥근 안경테는 빼고, 가장자리만 붉게
//               - 왼쪽 위 상태 줄은 타이틀 HUD 자리·글씨로, 오른쪽 위 시험 시계는 가린다
//               - 맨눈 단계(필통 폰·지우개·단추·콘택트·뉴럴링코, bust-fx.js)는 그 장비 화면 그대로 두고 큰 글씨만 '적발' 한 줄로
//  ?pausetext=1 (12-06 시안 → 승민 '시안대로 적용해 보자', 테스트판 t95 기본) 일시정지 화면도 같은 방식: 초록 막·가로줄·예전 둥근 안경테는 빼고 가장자리만 어둡게,
//               '시험(고시원) / 일시정지' 두 줄을 타이틀 글씨처럼(크림 + 초록), 상태 줄은 타이틀 HUD 글씨로. 버튼 글씨는 ui-extras.js 가 타이틀 글꼴로 바꾼다
//               (TEXT_TONE.pauseBack. 새 글자 '험·원'은 assets/fonts/bhs-tt10.woff2)
//  그 밖의 일시정지 화면(같은 함수, 초록)은 건드리지 않는다
'use strict';
(function () {
  const Q = new URLSearchParams(location.search), TUT = Q.get('tutvoice') === '1', BW = Q.get('bustword') === '1', PT = Q.get('pausetext') === '1';
  if ((!TUT && !BW && !PT) || typeof makeKit !== 'function') return;
  const SUB_Y = 48, SUB_SIZE = 12, KEY_UP = 16; // 시험장 자막(감독관 안내 방송·혼잣말)과 같은 자리·크기
  const lastA = { t: -1 }; // 적발 화면을 마지막으로 그린 때 (오른쪽 위 시계 가리기용)
  const bustUp = () => { // 적발 화면이 떠 있는 동안 (감독관 연출·앞자리 눈맞춤 연출 중, 결과 화면은 빼고). 시간이 아니라 시험 상태로 본다: 느린 기기에서도 깜빡이지 않게
    if (lastA.t < 0 || typeof E === 'undefined' || !E || !E.caught || E.result) return false;
    if (E.endT < 0) return false; // 감독관이 걸어오는 연출 중에는 시계를 그대로 둔다
    return !(E.scare && typeof SCARE_T !== 'undefined' && E.scare.t < SCARE_T); };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  // ---------------- 튜토리얼: 속마음 말투 ----------------
  const MONO = {
    '책상을 꾹 누르면 카메라가 문제를 읽는다': '…책상을 꾹 누르고 있으면, 카메라가 문제를 읽어 준다.',
    'Space를 꾹 누르면 카메라가 문제를 읽는다': '…Space를 꾹 누르고 있으면, 카메라가 문제를 읽어 준다.',
    '화면 위쪽을 누르면 정면을 본다': '…화면 위쪽을 누르면, 고개를 들어 앞을 본다.',
    '↑ 키를 누르면 정면을 본다': '…↑ 키를 누르면, 고개를 들어 앞을 본다.',
    '양옆을 누르면 그쪽으로 고개를 돌린다': '…양옆을 누르면, 그쪽으로 고개를 돌린다.',
    '← → 키를 누르면 그쪽으로 고개를 돌린다': '…← → 키를 누르면, 그쪽으로 고개를 돌린다.',
    '감독관이 볼 때는 손을 뗀다. 이제 시작!': '…감독관이 볼 때는 손을 떼자. 이제 시작이다.',
    '필통 속 폰의 번호를 보고, 그 보기를 눌러 마킹 (1~4)': '…필통 속 폰에 뜬 번호. 그 보기를 눌러서 마킹하자.',
    '필통 속 폰의 번호를 보고, 그 보기를 클릭하거나 1~4 키로 마킹': '…필통 속 폰에 뜬 번호. 그 보기를 클릭하거나 1~4 키로 마킹하자.',
    '지우개 액정의 번호를 보고, 그 보기를 눌러 마킹 (1~4)': '…지우개 액정에 뜬 번호. 그 보기를 눌러서 마킹하자.',
    '지우개 액정의 번호를 보고, 그 보기를 클릭하거나 1~4 키로 마킹': '…지우개 액정에 뜬 번호. 그 보기를 클릭하거나 1~4 키로 마킹하자.',
    'AI가 고른 보기를 눌러 마킹 (1~4)': '…AI가 고른 보기. 그걸 눌러서 마킹하자.',
    'AI가 고른 보기를 클릭하거나 1~4 키로 마킹': '…AI가 고른 보기. 클릭하거나 1~4 키로 마킹하자.',
    '누가 보고 있어요! 손 떼기': '…누가 본다. 손 떼자!',
  };
  const TAGS = new Set(['꾹 누르기', '읽는 중', '정면 보기', '왼쪽 보기', '오른쪽 보기']), TAG_SIZE = 10.5;
  const glassWord = t => (typeof t === 'string' && typeof GLASS !== 'undefined' && GLASS.ON ? t.replace('카메라가 문제를', '안경이 문제를') : t); // [새 틀 4단계] 처음부터 AI 안경이라 첫 시험 안내도 '카메라' 대신 '안경'
  function wrapKit(K) {
    if (!K || K.__tt) return K; K.__tt = true;
    const sub = K.SUB, m = K.M, tw = K.TW;
    K.SUB = function (str, x, y, size, col, align) {
      const H = K.b.canvas.height / (K.S || HUD_SCALE);
      if (BW && align === 'right' && y < 70 && bustUp()) return 0;
      if (BW && size === 9 && align === 'center' && Math.abs(y - (H - 42)) < 0.5 && bustUp()) return 0; // 12-05 승민: 적발 화면 아래 작은 '○○에게 걸림' 줄은 뺀다 // 적발 화면이 떠 있는 동안 오른쪽 위 시험 시계·문항 번호는 가린다
      if (TUT && size === 22 && (Math.abs(y - (H - 30)) < 0.5 || Math.abs(y - (H - 30 - KEY_UP)) < 0.5)) return sub.call(this, glassWord(MONO[str] || str), x, H - SUB_Y, SUB_SIZE, col, align); // 첫 시험 조작 안내 → 자막 줄
      return sub.apply(this, arguments);
    };
    if (TUT) {
      K.M = function (str, x, y, size, col, align, w) { if (size === 8 && TAGS.has(str)) return m.call(this, str, x, y + 1, TAG_SIZE, col, align, w); return m.apply(this, arguments); };
      K.TW = function (str, size, w) { if (size === 8 && TAGS.has(str)) return tw.call(this, str, TAG_SIZE, w) + 4; return tw.apply(this, arguments); };
    }
    return K;
  }
  if (typeof BUF !== 'undefined' && BUF) wrapKit(BUF.k);
  if (typeof KITS !== 'undefined') for (const id in KITS) wrapKit(KITS[id]);
  { const mk0 = window.makeKit; window.makeKit = function (b) { return wrapKit(mk0(b)); }; }
  if (TUT && typeof window.drawExamOverlays === 'function') { // 첫 시험의 위쪽 안내 막대 → 아래 자막 줄 (다른 시험의 안내 막대는 그대로)
    const ov0 = window.drawExamOverlays;
    window.drawExamOverlays = function (k, L, E0) {
      const a = Array.prototype.slice.call(arguments), gd = E0 && E0.guide;
      if (gd && gd.k === 'hold' && L && !(typeof STATE !== 'undefined' && STATE.touchUI)) { // PC 첫 안내: Space 키 그림·이름표가 자막 줄과 겹치지 않게 조금 위로 (안내를 그릴 때만 높이를 줄여 보인다)
        const L2 = Object.create(L); Object.defineProperty(L2, 'H', { get: () => (E0.guide ? L.H - KEY_UP : L.H) }); a[1] = L2;
      }
      const h = E0 && E0.hint; if (!h || E0.tier !== 0 || E0.caught || E0.over || E0.result || E0.intro) return ov0.apply(this, a);
      E0.hint = null; try { ov0.apply(this, a); } finally { E0.hint = h; }
      k.SUB(glassWord(MONO[h] || h), L.W / 2, L.H - SUB_Y, SUB_SIZE, '#ffffff', 'center');
    };
  }

  // ---------------- 적발 화면: 글씨만 타이틀 방식 ----------------
  if ((!BW && !PT) || typeof window.drawLensScreen !== 'function') return;
  const BHS = '"Black Han Sans","Do Hyeon","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
  const RED = '#ff5a5a', RDK = '#4a0a0a', CREAM = '#f4ecd6';
  // 12-05 2차 승민: 'AI 안경'은 안경을 안 쓴 단계(필통 폰·지우개 등)와 안 맞는다 → 위 흰 글씨 후보 ?bwtop=cheat '부정행위' · scene '현장' · gear 그 단계 장비 이름 · ai(기본) 예전대로 안경 단계만 'AI 안경'
  const TOP = ({ cheat: 'cheat', scene: 'scene', gear: 'gear' })[Q.get('bwtop')] || 'ai';
  const XF = [['bhs-tt1', 'U+ACB9'], ['bhs-tt2', 'U+B7F4'], ['bhs-tt3', 'U+CC30'], ['bhs-tt4', 'U+B80C,U+C561'], ['bhs-tt5', 'U+B208,U+B9C1,U+CF58,U+D3F0'], ['bhs-tt6', 'U+C988,U+D0DD,U+D544'],
    ['bhs-tt7', 'U+AE00,U+B274,U+B2E8,U+CD94,U+CF54,U+D1B5,U+D589,U+D604'], ['bhs-tt8', 'U+AC1C,U+B77C,U+BA54,U+BD80,U+C6B0,U+C704,U+C758,U+C7A5,U+C81C,U+CE74,U+D2B8'], ['bhs-tt9', 'U+33,U+ACE0'], ['bhs-tt10', 'U+C6D0,U+D5D8']]; // 제목 글꼴에 없던 글자 조각 (Black Han Sans, OFL)
  if ((TOP !== 'ai' || PT) && document.fonts && typeof FontFace === 'function') for (const [f, r] of XF) { try { document.fonts.add(new FontFace('Black Han Sans', `url(assets/fonts/${f}.woff2) format("woff2")`, { weight: '400', unicodeRange: r, display: 'swap' })); } catch (_) { } }
  const LV_WORD = ['필통 폰', '지우개 액정', '단추 카메라', 'AI 안경', 'AI 안경', '정찰 렌즈', '콘택트렌즈', '뉴럴링코', '제3의 눈', '겹눈 고글'];
  function gearWord() { if (typeof E === 'undefined' || !E || !E.gear) return 'AI 안경'; const lv = E.gear.lens || 0, st = typeof hudStage === 'function' ? hudStage(E) : '';
    if (st === 'case') return '필통 폰'; if (st === 'eraser') return lv >= 2 ? '단추 카메라' : '지우개 액정'; if (typeof GLASS !== 'undefined' && GLASS.ON && E.gear.lword && st === E.gear.lstage) return E.gear.lword; return LV_WORD[Math.max(0, Math.min(9, lv))]; }
  const topWord = bare => TOP === 'cheat' ? '부정행위' : TOP === 'scene' ? '현장' : TOP === 'gear' ? gearWord() : (bare ? null : 'AI 안경');
  const fontOk = txt => !document.fonts || document.fonts.check(`400 60px ${BHS}`, txt);
  const ASKED = new Set(); const want = txt => { if (document.fonts && !ASKED.has(txt)) { ASKED.add(txt); document.fonts.load(`400 60px ${BHS}`, txt).catch(() => { }); } };
  want('AI 안경 적발');
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function fitInk(g, str, font, box) { g.font = font; const m = g.measureText(str); return { sy: box.h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), iw: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, ox: m.actualBoundingBoxLeft, oy: m.actualBoundingBoxDescent }; }
  const CACHE = new Map();
  function hudWords(S, A, words) { // title-lens.js 의 제목 처리 그대로: 빨강·파랑 어긋남 + 짙은 번짐 + 글자 안쪽 가로줄. 글자 높이를 상자에 맞추고 가운데 정렬
    const txt = words.map(w => w[0]).join(' '), ok = fontOk(txt), key = S + '|' + ok + '|' + JSON.stringify(words); if (!ok) want(txt); let c = CACHE.get(key); if (c) return c;
    c = cv(A.w * S, A.h * S); const g = c.getContext('2d'), m = cv(A.w * S, A.h * S), mg = m.getContext('2d'), font = `400 100px ${BHS}`;
    const put = (ctx, str, box, col, dx, glow) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const f = fitInk(ctx, str, font, box), x0 = box.x + (box.w - f.iw * f.sy) / 2;
      ctx.setTransform(S, 0, 0, S, -A.x * S, -A.y * S); ctx.translate(x0 + dx, box.y + box.h); ctx.scale(f.sy, f.sy); ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col; if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 4 * S; } ctx.fillText(str, f.ox, -f.oy); ctx.restore(); };
    for (const [str, box] of words) { put(g, str, box, 'rgba(255,60,60,0.45)', 2.5); put(g, str, box, 'rgba(60,160,255,0.4)', -2); }
    for (const [str, box, col, glow] of words) put(mg, str, box, col, 0, glow || RDK);
    mg.globalCompositeOperation = 'source-atop'; mg.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = ((1 - A.y) % 3 + 3) % 3; y < A.h; y += 3) mg.fillRect(0, y * S, A.w * S, S);
    mg.globalCompositeOperation = 'source-over'; g.drawImage(m, 0, 0);
    if (ok) { if (CACHE.size > 12) CACHE.clear(); CACHE.set(key, c); } // 글꼴이 오기 전 그림은 남기지 않는다
    return c;
  }
  function veil(b, W, HH, k0, k1) { // 화면 전체를 칠하지 않고 가장자리만 붉게 + 아주 옅은 빨간 줄
    const gr = b.createRadialGradient(W / 2, HH / 2, HH * 0.3, W / 2, HH / 2, W * 0.62); gr.addColorStop(0, `rgba(30,2,6,${k0})`); gr.addColorStop(1, `rgba(40,2,8,${k1})`);
    b.save(); b.globalAlpha = 1; b.fillStyle = gr; b.fillRect(0, 0, W, HH); b.globalAlpha = 0.07; b.fillStyle = RED; for (let y = 1; y < HH; y += 3) b.fillRect(0, y, W, 1); b.restore(); }
  function dash(b, x0, x1, y, h, a0, a1, col) { const n = Math.max(1, Math.round((x1 - x0) / 6)); b.save(); b.fillStyle = col || RED; for (let i = 0; i < n; i++) { b.globalAlpha = a0 + (a1 - a0) * (i / Math.max(1, n - 1)); b.fillRect(Math.round(x0 + (x1 - x0) * i / n), y, Math.ceil((x1 - x0) / n), h); } b.restore(); }
  function status(k, now) { // 타이틀 HUD 왼쪽 위와 같은 글씨. 게임 안 안경 HUD(LENS-OS·BAT)가 맨 위에 그대로 있으니 그 아래부터 쓴다
    const M = k.M, LX = 40, Y = 70;
    M('LENS-OS 0.9b', LX, Y, 9, RED, 'left', 700); M('LINK ✕ 연결 끊김', LX, Y + 13, 9, RED, 'left', 700);
    M('초점 ......... 해제', LX, Y + 31, 7.5, RED, 'left', 700); M('장비 ......... 노출됨', LX, Y + 42, 7.5, RED, 'left', 700);
    const w = M('감독관 ....... ', LX, Y + 53, 7.5, RED, 'left', 700); if (Math.floor(now * 4) % 2 === 0) M('정면 주시', LX + w, Y + 53, 7.5, '#ffffff', 'left', 700); }
  const jitOf = now => (now * 0.29) % 1 < 0.035 ? Math.round(Math.sin(now * 90) * 3) : 0; // 타이틀처럼 가끔 옆으로 흔들림
  const TWO = { A: { x: 160, y: 90, w: 320, h: 120 }, words: [['AI 안경', { x: 160, y: 96, w: 320, h: 26 }, CREAM], ['적발', { x: 160, y: 130, w: 320, h: 70 }, RED]] };
  const ONE = { A: { x: 160, y: 100, w: 320, h: 110 }, words: [['적발', { x: 160, y: 118, w: 320, h: 76 }, RED]] };
  const setFor = top => top ? { A: TWO.A, words: [[top, TWO.words[0][1], CREAM], TWO.words[1]] } : ONE;
  function word(k, set, now) { const b = k.b, S = k.S || HUD_SCALE, c = hudWords(S, set.A, set.words); b.save(); b.globalAlpha = 1; b.drawImage(c, set.A.x + jitOf(now), set.A.y, set.A.w, set.A.h); b.restore();
    dash(b, 196, 290, 216, 1, 0.05, 0.9); dash(b, 350, 444, 216, 1, 0.9, 0.05); }
  const subLine = (k, o, W) => { if (o.sub) k.M(o.sub, W / 2, 232, 10, RED, 'center', 700); };
  function bareKind() { try { const BF = window.BUSTFX; if (!BF || typeof BF.bareOf !== 'function' || typeof E === 'undefined' || !E || !E.caught) return null; const kd = BF.bareOf(E); return kd && kd !== 'goggle' ? kd : null; } catch (_) { return null; } }
  if (BW) {
  const ls0 = window.drawLensScreen;
  window.drawLensScreen = function (k, L, now, o) {
    if (!o || o.big !== '적발') return ls0.apply(this, arguments); // 일시정지 등은 그대로
    const b = k.b, W = L.W, HH = L.H; lastA.t = nowMs();
    if (!bareKind()) { // 안경·고글 단계: 가장자리만 붉게 + 타이틀 HUD 자리 상태 줄 + '흰 글씨 / 적발'
      veil(b, W, HH, 0.35, 0.78); status(k, now); word(k, setFor(topWord(false)), now); subLine(k, o, W); b.textAlign = 'left'; return;
    }
    // 맨눈 단계: bust-fx.js 의 장비 화면(테두리·상태 줄)은 그대로 그리게 두고, 빨간 막·가로줄·큰 글씨·아랫줄만 빼서 이쪽 방식으로
    veil(b, W, HH, 0.12, 0.62);
    const own = { ft: Object.prototype.hasOwnProperty.call(b, 'fillText'), fr: Object.prototype.hasOwnProperty.call(b, 'fillRect') }, ft0 = b.fillText, fr0 = b.fillRect, tint = String(o.tint || '').toLowerCase();
    b.fillText = function (str) { if (str === o.big || (o.sub && str === o.sub)) return; return ft0.apply(this, arguments); };
    b.fillRect = function (x, y, w, h) { const full = x === 0 && y === 0 && w === W && h === HH && typeof this.fillStyle === 'string' && this.fillStyle.toLowerCase() === tint, rule = x === 0 && w === W && ((y === 165 && h === 5) || (y === 260 && h === 2)); if (full || rule) return; return fr0.apply(this, arguments); };
    try { ls0.apply(this, arguments); } finally { if (own.ft) b.fillText = ft0; else delete b.fillText; if (own.fr) b.fillRect = fr0; else delete b.fillRect; }
    word(k, setFor(topWord(true)), now); subLine(k, o, W); b.textAlign = 'left';
  };
  }

  // ---------------- 일시정지 화면: 같은 방식 (시안 ?pausetext=1) ----------------
  if (!PT) return;
  const PG1 = '#74ff8e', PGDK = '#0a4018'; // 타이틀의 'AI' 초록과 그 번짐
  want('시험 고시원 일시정지');
  const PAUSE = top => ({ A: { x: 140, y: 74, w: 360, h: 100 }, words: [[top, { x: 140, y: 78, w: 360, h: 22 }, CREAM, PGDK], ['일시정지', { x: 140, y: 106, w: 360, h: 58 }, PG1, PGDK]] });
  function pauseVeil(b, W, HH) { // 화면을 초록으로 칠하지 않고 가장자리만 어둡게 + 아주 옅은 초록 줄 (버튼 글씨가 읽히게 가운데도 조금 어둡게)
    const gr = b.createRadialGradient(W / 2, HH / 2, HH * 0.3, W / 2, HH / 2, W * 0.62); gr.addColorStop(0, 'rgba(2,10,6,0.4)'); gr.addColorStop(1, 'rgba(2,14,8,0.82)');
    b.save(); b.globalAlpha = 1; b.fillStyle = gr; b.fillRect(0, 0, W, HH); b.globalAlpha = 0.05; b.fillStyle = PG1; for (let y = 1; y < HH; y += 3) b.fillRect(0, y, W, 1); b.restore(); }
  function pauseStatus(k, now, exam) { // 타이틀 HUD 왼쪽 위와 같은 글씨 (적발 화면 상태 줄과 같은 자리)
    const M = k.M, LX = 40, Y = 70, on = Math.floor(now * 1.5) % 2 === 0, rows = exam ? ['시험 ......... ', '감독관 ....... '] : ['고시원 ....... '];
    M('LENS-OS 0.9b', LX, Y, 9, PG1, 'left', 700); M('LINK ● 대기', LX, Y + 13, 9, PG1, 'left', 700);
    rows.forEach((r, i) => { const w = M(r, LX, Y + 31 + i * 11, 7.5, PG1, 'left', 700); M('멈춤', LX + w, Y + 31 + i * 11, 7.5, on ? '#ffffff' : PG1, 'left', 700); }); }
  function pauseBack(k, L, now, exam) {
    const b = k.b, W = L.W, HH = L.H, set = PAUSE(exam ? '시험' : '고시원'), S = k.S || HUD_SCALE, c = hudWords(S, set.A, set.words);
    pauseVeil(b, W, HH); pauseStatus(k, now, exam);
    b.save(); b.globalAlpha = 1; b.drawImage(c, set.A.x + jitOf(now), set.A.y, set.A.w, set.A.h); b.restore();
    dash(b, 196, 290, 178, 1, 0.05, 0.9, PG1); dash(b, 350, 444, 178, 1, 0.9, 0.05, PG1); b.textAlign = 'left';
  }
  window.TEXT_TONE = Object.assign(window.TEXT_TONE || {}, { pauseBack });
})();
