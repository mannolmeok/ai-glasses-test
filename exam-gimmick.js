// [새 틀 5단계 ①] 시험 고유 장치 셋 — 12-04 승민이 정한 것 (기획 시안 `기획/고유장치_해보기/목각/gimmick.js` 를 새 틀에 맞춤)
//   가오카오 물 검사: 젖은 안경이 진짜 고장 난 것처럼 답이 두 개 사이에서 오락가락한다. 손을 뗐다가 다시 스캔하면 하나로 (처음 네 번)
//   감정평가사 단추 스티커 (2번 안): 단추 카메라에 스티커. 카메라를 꾹 누르는 동안만 들춰지고(0.6초), 다 들춰지면 찍힌다. 왼쪽 아래에 카메라 화면
//   [t104] 12-07 승민: 모든 AI 장비는 옷 어딘가에 숨긴 카메라로 본다는 설정 → 초소형 카메라가 없어도 스티커는 늘 붙고, 스캔(꾹)도 먼저 스티커를 다 들춘 뒤에야 읽는다.
//          붙이는 장면은 예전 상자 셔츠 대신 목각 주인공 몸통 + 목각 감독관 팔 (아래 STK3D). t105: 고개를 숙여 화면 가득한 내 몸통에 붙인다
//          t106: 감독관이 마주 보는 시점(바로 세운 내 재킷 앞모습이 화면 가득). t107: 그 화면으로 컷처럼 바로 바뀌고(안경 HUD·필터 없음), 다 붙이면 다시 원래 시점으로
//   토익 듣기: 방송이 나오는 동안 꾹 누른 만큼만 녹음 → 80% 이상 답 하나, 50~80% 둘 중 하나(확률), 그 아래는 못 품. 시작 종소리 + 영어 음성
// 새 틀(처음부터 AI 안경)에 맞춘 것: 단추 카메라 = 브로커 카메라(가방에 넣어 왔을 때만), 듣기 결과는 지우개 액정 대신 안경 화면에.
// 예전 사다리가 저절로 주던 방수(glasscase)·이어폰(earbud)은 이 장치들을 지우지 않는다. 목각 감정평가사 화면의 몸 보기·손 들기 안은 안 씀.
// 새 틀(GLASS.ON)에서만 켜지고, ?gimmick=old 면 예전 그대로. game.js 앞에서 불러온다(choiceConf·drawExamHud·drawPaperTexture 를 감싼다).
const STK_CUT = new URLSearchParams(location.search).get('stkcut') !== '0'; // [t107] 12-07 승민: 옷이 아래에서 올라오지 않고 카메라가 바로 바뀌듯(컷) → 안경 HUD·필터 없이 보여 주고 다시 원래 시점으로. ?stkcut=0 이면 t106 처럼 올라옴
const STK_AT = STK_CUT ? [1.25, 1.8] : [1.05, 1.6], STK_DUR = STK_CUT ? 3.8 : 3.6, STK_CUTT = [0.7, 3.2]; // [t104] 단추 스티커 장면: 스티커가 붙는 시각(소리도 이때) · 장면 길이 · [t107] 감독관 시점으로 바뀌는 시각·돌아오는 시각
const GMK = (() => { const on = typeof GLASS !== 'undefined' && GLASS.ON && new URLSearchParams(location.search).get('gimmick') !== 'old'; return { on, wet: on, stk: on, lc: on, WETQ: 4, PEEL: 0.6 }; })();
const gmkRnd = n => { const h = Math.sin(n * 12.9898) * 43758.5453; return h - Math.floor(h); };
var gmkNow = 0, gmkC0 = null; // gmkC0: 둘로 갈린 동안 그리는 사이 원래 확신도

// ---- 시험 시작: game.js 의 입실 검사 자리에서 부른다 ----
function gmkStart(E, T, glassOn, N) {
  E.stk = null; E.wetQ = 0; E.lcOn = false; E.lcShow = false; E.lcBonus = false; E.lcWait = false; E.gmkWasManual = false;
  if (!GMK.on) return false;
  let did = false;
  if (T.mech.includes('glasscheck')) { did = true; // 안경을 물에 담근다: 고장 난 것처럼 오락가락 (방수가 있어도)
    if (glassOn) { E.intro = { kind: 'water', t: 0, dur: 4.6, ok: false, wet: true }; E.wetQ = GMK.WETQ; N.push({ text: '안경이 물을 먹었다. 화면이 오락가락한다', col: PAL.bad }); }
    else N.push({ text: '안경 물 검사: 얼굴에 안경이 없어 그냥 지나감', col: PAL.good });
  }
  if (T.mech.includes('sticker')) { did = true; const cam = typeof ITEMS !== 'undefined' && ITEMS.has('cam'); // [t104] 카메라 장비가 없어도 늘 붙는다 (옷 속 숨은 카메라)
    E.intro = { kind: 'sticker', t: 0, dur: STK_DUR, cam, at: STK_AT };
    E.stk = { p: 0, on: false, shot: false, go: false, used: false, cam: false };
    N.push({ text: '단추마다 스티커 · 스캔하려면 먼저 들춘다', col: PAL.warn });
  }
  return did;
}

// ---- 물 검사 ----
function gmkWetScan(q) { // completeScan 직전: 첫 스캔은 답을 둘로 가르고, 다시 스캔하면 하나로
  if (!q || q.wetDone || q.broker || !q.choices || q.choices.length !== 4 || !q.elim || q.kind === 'essay' || q.kind === 'speak' || q.final) return; /* 브로커 풀이는 마른 단추 카메라로 찍은 거라 갈리지 않는다 */
  if (q.wetAlt == null) { q.wetAlt = [0, 1, 2, 3].find(i => i !== q.aiPick && !q.elim.includes(i)); if (q.wetAlt == null) { q.wetDone = true; return; } q.wetA = q.aiPick; q.wetSeed = Math.floor(gmkRnd(E.qi + 3.1) * 1000); }
  else { q.wetAlt = null; q.wetDone = true; E.wetQ = Math.max(0, E.wetQ - 1); }
}
function gmkNext(q) { // 다음 문제로: 둘로 갈린 채 찍고 넘어가도 젖은 문제 수는 준다 · 듣기 음성은 끊는다
  if (q && q.wetAlt != null) { q.wetAlt = null; q.wetDone = true; E.wetQ = Math.max(0, E.wetQ - 1); }
  E.lcOn = false; E.lcShow = false; try { if (GMK.lc && window.speechSynthesis) speechSynthesis.cancel(); } catch (_) { }
}
function gmkWetLive(E) { const q = E && E.qs && E.qs[E.qi]; return GMK.wet && q && q.wetAlt != null && E.ai && !E.fb ? q : null; }
function gmkWetPick(q, now) { // 불규칙하게 뒤집힌다: 길게 머무는 박자 + 짧게 튀는 박자. 두 답이 반반씩 보인다
  const slow = gmkRnd(Math.floor(now * 2.1) + q.wetSeed) < 0.5, fast = gmkRnd(Math.floor(now * 11) + q.wetSeed * 3) < 0.22;
  return slow !== fast ? q.wetA : q.wetAlt;
}
function gmkSig(E, now) { return gmkWetLive(E) ? 'w' + Math.floor(now * 11) : 0; } // 시험지 표시도 같이 오락가락하게 다시 그린다 (world3d)
function gmkRescan(q, manual) { // 젖은 안경: 손을 뗐다가 다시 누르면 한 번 더 읽는다
  if (GMK.wet && E.ai && !E.fb && q && q.wetAlt != null && manual && !E.gmkWasManual) { E.ai = false; E.scan = 0; }
  E.gmkWasManual = manual;
}
{
  const cc0 = choiceConf;
  choiceConf = function (q) {
    if (!(GMK.wet && q && q.wetAlt != null && typeof E !== 'undefined' && E && E.ai)) return cc0(q);
    const t = Math.floor(gmkNow * 7), o = [0, 1, 2, 3].map(i => Math.floor(gmkRnd(t + i * 5) * 9)), c = gmkC0 != null ? gmkC0 : q.conf; /* 두 답 모두 원래 확신도의 50~80%: 다시 읽으면 확신이 오른다 */
    o[q.wetA] = Math.max(1, Math.floor(c * (0.5 + gmkRnd(t + 31) * 0.3))); o[q.wetAlt] = Math.max(1, Math.floor(c * (0.5 + gmkRnd(t + 47) * 0.3))); return o;
  };
  const swap = (E, now, fn) => { const q = gmkWetLive(E); gmkNow = now; if (!q || gmkC0 != null) return fn(); const p0 = q.aiPick, c0 = q.conf; gmkC0 = c0; q.aiPick = gmkWetPick(q, now); q.conf = choiceConf(q)[q.aiPick]; try { return fn(); } finally { q.aiPick = p0; q.conf = c0; gmkC0 = null; } };
  const hud0 = drawExamHud; drawExamHud = function (k, L, E, now, H) { const r = swap(E, now, () => hud0(k, L, E, now, H)); try { gmkHud(k, L, E, now); } catch (_) { } return r; };
  const pt0 = drawPaperTexture; drawPaperTexture = function (g, E, now) { return swap(E, now, () => pt0(g, E, now)); };
  const in0 = drawIntro; drawIntro = function (k, L, E, now) { // 입실 검사 자막: 새 틀에 맞춘 말
    const I = E.intro; if (!GMK.on || !I || (I.kind !== 'water' && I.kind !== 'sticker')) return in0(k, L, E, now);
    const W = L.W, HH = L.H, who = E.T.staff[0].name, say = s => k.SUB(`${who}: "${s}"`, W / 2, HH - 48, 12, '#ffffff', 'center'), me = s => k.SUB(s, W / 2, HH - 48, 12, '#ffffff', 'center');
    if (I.kind === 'water') { if (I.t < 3.5) say('안경은 전부 물에 담갔다가 돌려드립니다.'); else me('(…화면이 이상하다.)'); }
    else say('단추마다 스티커 붙이겠습니다. 떼면 퇴실입니다.'); // [t104] 속마음 설명 줄은 뺐다 (스캔 때 들추는 모습·카메라 화면으로 보인다)
  };
}

// ---- 안경 화면에 덧그리기: 물 먹은 화면 · 단추 카메라 화면 · 듣기 녹음 ----
function gmkHud(k, L, E, now) {
  if (!GMK.on || !E || E.intro || E.caught || E.over) return;
  const b = k.b, W = L.W, H = L.H, S = k.S || HUD_SCALE;
  if (GMK.wet && E.wetQ > 0 && E.ar && !E.dead) { // 물 먹은 안경: 화면 층만 찢기고 겹쳐 보인다 (교실은 멀쩡하다)
    const live = !!gmkWetLive(E), busy = live || (E.scan > 0 && !E.ai);
    for (let i = 0; i < 7; i++) { const x = 50 + ((i * 197) % (W - 100)), y = 46 + ((i * 131) % (H - 100)), r = 4 + i % 4; b.globalAlpha = 0.26; k.disc(x, y, r, '#cfeaff'); b.globalAlpha = 0.5; k.disc(x - r * 0.3, y - r * 0.3, 1.5, '#ffffff'); } b.globalAlpha = 1;
    const cv = b.canvas, cw = cv.width, ch = cv.height, tk = Math.floor(now * 14), burst = gmkRnd(Math.floor(now * (busy ? 3.2 : 1.1)) + 9) < (busy ? 0.62 : 0.3);
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0);
    if (busy) { b.globalAlpha = 0.3; b.drawImage(cv, Math.round((2 + 3 * gmkRnd(tk + 4)) * S), 0); b.globalAlpha = 1; } // 겹쳐 보이는 잔상
    if (burst) { const n = busy ? 4 : 2; for (let i = 0; i < n; i++) { const y = Math.floor(gmkRnd(tk + i * 17) * ch * 0.9), h = Math.floor((6 + gmkRnd(tk + i * 29) * 26) * S), dx = Math.round((gmkRnd(tk + i * 41) - 0.5) * 70 * S); // 가로로 찢긴 띠
        b.drawImage(cv, 0, y, cw, h, dx, y, cw, h); if (i === 0) { b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 0.85; b.fillRect(dx < 0 ? cw + dx : 0, y, Math.abs(dx), h); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; } } }
    if (busy && gmkRnd(tk + 77) < 0.12) { b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 0.55; b.fillRect(0, 0, cw, ch); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; } // 잠깐 꺼질 듯 어두워진다
    b.restore();
  }
  if (E.stk && (E.stk.p > 0.001 || E.stk.on)) gmkCamPip(k, L, E, now);
  const q = E.qs && E.qs[E.qi], lc = q && q.lc;
  if (GMK.lc && E.lcWait && q && q.kind === 'listen') k.SUB('화면을 한 번 누르면 방송이 시작된다', W / 2, H - 58, 12, '#ffffff', 'center');
  if (GMK.lc && lc && q.kind === 'listen' && !E.fb && !E.ai) gmkLcHud(k, L, E, now, q, lc);
}
function gmkInk(E) { return (typeof HUD_INK !== 'undefined' && HUD_INK[hudStage(E)]) || '#74ff8e'; }
function gmkLcHud(k, L, E, now, q, lc) { // 듣기: 방송 길이만큼의 띠(누른 구간만 하얗게) → 끝나면 결과를 안경 화면에 (예전 지우개 액정 자리)
  const b = k.b, W = L.W, H = L.H, INK = gmkInk(E), x = W / 2 - 120, y = H - 64, w = 240;
  if (!lc.res) {
    b.globalAlpha = 0.5; k.R(x - 2, y - 2, w + 4, 12, '#0a0c0e'); b.globalAlpha = 1; k.R(x, y, w, 8, '#3a3f48');
    for (const s of lc.segs) k.R(x + w * s[0], y, Math.max(1, w * (s[1] - s[0])), 8, '#ffffff');
    if (lc.t >= 0) k.R(x + w * Math.min(1, lc.t / lc.dur) - 1, y - 3, 2, 14, '#ff6a6a');
    const rec = E.lcOn && lc.t >= 0; if (rec && Math.floor(now * 3) % 2) k.disc(x + 4, y - 11, 3.5, '#ff5a5a');
    k.M(lc.t < 0 ? '방송 대기' : `REC ${Math.round(lc.rec * 100)}%`, x + 12, y - 11, 9, rec ? '#ffffff' : INK, 'left', 700);
    k.M(`답 하나 ${Math.round(lc.need[0] * 100)}% · 둘 중 하나 ${Math.round(lc.need[1] * 100)}%`, x + w, y - 11, 7, INK, 'right', 700);
    return;
  }
  if (lc.res === 'one') return; // 답 하나: 보통 스캔처럼 시험지에 AI 답
  const bw = 138, bh = lc.res === 'two' ? 46 : 34, bx = W - 174, by = 154 + Math.round(42 * (typeof HACK !== 'undefined' ? HACK.mapOn() : 0)); /* [12-17] 해킹 4단계 지도가 떠 있으면 그 아래로 */ // 오른쪽, 시계 아래 (시험지를 가리지 않게)
  hudDraw(k, c => { c.fillStyle = 'rgba(6,20,12,0.62)'; c.fillRect(bx, by, bw, bh); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1); c.fillStyle = INK; c.fillRect(bx, by, 2, bh); });
  k.M(`듣기 녹음 ${Math.round(lc.rec * 100)}%`, bx + 8, by + 8, 7.5, INK, 'left', 700);
  if (lc.res === 'two') { const pr = [lc.pair[0] === q.aiPick ? lc.pa : 100 - lc.pa, 0]; pr[1] = 100 - pr[0]; // 진짜 답 쪽이 꼭 높지는 않다
    lc.pair.forEach((c, i) => { const yy = by + 22 + i * 14; k.M(`${c + 1}번`, bx + 10, yy, 9, '#ffffff', 'left', 700); hudDraw(k, g => { g.globalAlpha = 0.3; g.fillStyle = INK; g.fillRect(bx + 42, yy - 5, 70, 8); g.globalAlpha = 1; g.fillRect(bx + 42, yy - 5, 70 * pr[i] / 100, 8); }); k.M(`${pr[i]}%`, bx + bw - 8, yy, 9, '#ffffff', 'right', 700); });
  } else k.M('? ?  못 알아들었다', bx + 10, by + 22, 10, '#ffffff', 'left', 700);
}

// ---- 단추 스티커: 꾹 = 들추기 ----
// [t104] 스캔(꾹)도, 초소형 카메라 장비를 꾹 누르는 것도 먼저 스티커를 들춘다 (0.6초). 다 들춰져야 스캔이 오르고 · 카메라는 찰칵. 떼면 0.2초 만에 다시 붙는다
//  들추는 동안은 스캔하는 것처럼 위험하다 (game.js risky 에 E.stk.on)
function gmkStep(dt) { // game.js 놀이 단계 매 프레임, 스캔 계산보다 먼저: 카메라 장비를 누르고 있나만 본다
  const st = E && E.stk; if (!st) return;
  st.cam = typeof ITEMS !== 'undefined' && ITEMS.holding('cam') && !E.fb && !E.dead && !E.caught && !E.over && !E.intro && !(E.start > 0) && !(E.breakT > 0);
  if (E.start > 0 || E.breakT > 0) gmkPeel(false, dt); // 시작 전·쉬는 시간엔 스캔 계산까지 안 가므로 여기서 다시 붙인다
}
function gmkPeel(scan, dt) { // game.js 스캔 계산 자리: scan = 스캔하려고 꾹 누르고 있나 → 다 들춰졌을 때만 true 를 돌려준다
  const st = E && E.stk; if (!st) return scan;
  const want = !!scan || !!st.cam;
  if (want && !st.on) { sfx.pencil(); st.used = true; } if (!want && st.on && st.p > 0.2) sfx.hand();
  st.on = want; st.p = want ? Math.min(1, st.p + dt / GMK.PEEL) : Math.max(0, st.p - dt / 0.2);
  if (st.p >= 1 && st.cam && !st.shot) { st.shot = true; st.go = true; try { ITEMS.use('cam'); } finally { st.go = false; } } // 초소형 카메라: 다 들춰졌다 → 찰칵
  if (!st.cam) st.shot = false;
  return !!scan && st.p >= 1;
}
function gmkCamBlocked() { return !!(GMK.stk && typeof E !== 'undefined' && E && E.stk && !E.stk.go); } // 스티커가 붙어 있으면 카메라를 눌러도 바로 찍히지 않는다 (items.js)
let gmkPipC = null, gmkPipSig = '';
function gmkCamPip(k, L, E, now) { // 단추 높이에서 내려다본 문제지. 스티커 뒷면(주황)이 오른쪽 아래 귀퉁이부터 대각선으로 들린다
  const b = k.b, p = E.stk.p, w = 132, h = 84, x = 16, y = L.H - h - 58, lift = Math.max(0, (p - 0.15) / 0.85);
  if (!gmkPipC) { gmkPipC = document.createElement('canvas'); gmkPipC.width = PAPER_W; gmkPipC.height = PAPER_H; }
  const sig = E.qi + '|' + E.ai + '|' + Math.floor(E.scan * 3) + '|' + !!E.fb; if (sig !== gmkPipSig) { gmkPipSig = sig; try { drawPaperTexture(gmkPipC.getContext('2d'), E, now); } catch (_) { } }
  hudDraw(k, c => {
    c.fillStyle = 'rgba(8,10,14,0.85)'; c.fillRect(x - 3, y - 3, w + 6, h + 6);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.drawImage(gmkPipC, 0, PAPER_H * 0.05, PAPER_W, PAPER_W * h / w, x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y, w, h);
    const cut = lift * (w + h) * 1.02;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - Math.min(h, cut)); if (cut > h) c.lineTo(x + w - (cut - h), y); c.lineTo(x + w - Math.min(w, cut), y + h); if (cut > w) c.lineTo(x, y + h - (cut - w)); c.lineTo(x, y + h); c.closePath();
    if (cut < w + h) { c.fillStyle = '#e8802a'; c.fill(); c.fillStyle = 'rgba(74,36,0,0.5)'; c.font = `800 15px ${FONT_BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.clip(); c.translate(x + w * 0.4, y + h * 0.42); c.scale(-1, 1); c.fillText('검사필', 0, 0); c.restore(); }
    c.restore();
    if (lift > 0 && cut < w + h) { c.strokeStyle = 'rgba(255,225,190,0.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + w, y + h - Math.min(h, cut)); if (cut > h) c.moveTo(x + w - (cut - h), y); c.lineTo(cut > w ? x : x + w - cut, cut > w ? y + h - (cut - w) : y + h); c.stroke(); } // 들린 가장자리
    if (Math.floor(now * 2) % 2) { c.fillStyle = '#ff4a4a'; c.beginPath(); c.arc(x + 8, y + 8, 2.5, 0, 7); c.fill(); }
  });
  k.M('CAM', x + 14, y + 8.5, 7, '#ffffff', 'left', 700);
}
window.gmkLeft = function (U) { // 왼손(목각 나): 들추는 동안 화면 아래 가슴 쪽으로 빠진다 (me-carve.js)
  if (typeof E === 'undefined' || !E || !E.stk || !(E.stk.p > 0.001)) return null;
  const V3 = THREE.Vector3, u = Math.min(1, E.stk.p / 0.45), e = u * u * (3 - 2 * u);
  return { t: U.LEFT.clone().add(new V3(0.1 * e, -0.02 * e, 0.34 * e)), b: U.backL.clone().lerp(new V3(-0.6, -0.5, 0.6).normalize(), e).normalize() };
};

// ---- 토익 듣기 ----
function gmkChime() { [[659, 0], [523, 0.38], [587, 0.76], [392, 1.14]].forEach(([f, d]) => { toneAt(f, 0.5, 'sine', 0.16, d); toneAt(f * 2, 0.3, 'sine', 0.04, d); }); } // 듣기 평가 시작 종
function gmkLcText(q) { return `Number ${E.qi + 1}. ` + q.choices.map(c => String(c).replace(/^\((\w)\)\s*/, '$1. ')).join(' '); }
function gmkSpeak(q) { // 실제 듣기 평가처럼 영어 음성으로 읽는다 (브라우저 음성 합성, 기기에 따라 안 나올 수 있음)
  try { if (params.get('manual') || muted || !window.speechSynthesis) return; speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(gmkLcText(q)); u.lang = 'en-US'; u.rate = 0.95; u.volume = 0.9;
    const vs = speechSynthesis.getVoices(), v = vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u); } catch (_) { }
}
function gmkListenOn(q) { return GMK.lc && q && q.kind === 'listen'; } // 새 틀의 토익 듣기는 이어폰 대신 이 방식 (귀 가리기·고개 고정 없음)
function gmkListen(q, dt, held) { // game.js 가 듣기 문제마다 매 프레임 부른다. held = 꾹(스페이스·화면)
  if (E.ai || E.fb || E.dead) { E.lcOn = false; return; }
  if (!q.lc && !audio && !params.get('manual')) { E.lcOn = false; E.lcWait = true; return; } E.lcWait = false; // 소리가 켜진 뒤(화면을 한 번 누른 뒤)에 방송을 시작한다
  let b = q.lc;
  if (!b) { // [t110] 녹음 볼펜은 뺐다 (12-08 승민)
    b = q.lc = { t: -1.9, dur: 1.2 + gmkLcText(q).length / 13.5, rec: 0, segs: [], res: null, need: [0.8, 0.5] }; gmkChime();
    if (!E.lcBonus) { E.lcBonus = true; E.timeLeft += 30; } } // 방송을 끝까지 듣는 만큼 시험 시간을 30초 더 준다 (시험마다 한 번)
  E.lcShow = !!b.res && b.res !== 'one' || (b.t >= 0 && !b.res && !!held);
  if (b.res) { E.lcOn = false; return; }
  const prev = b.t; b.t += dt; if (prev < 0 && b.t >= 0) gmkSpeak(q);
  const live = b.t >= 0 && b.t < b.dur; E.lcOn = !!held && b.t >= 0;
  if (live && held) { const f = Math.min(1, b.t / b.dur), last = b.segs[b.segs.length - 1]; b.rec = Math.min(1, b.rec + dt / b.dur); if (last && b.wasRec) last[1] = f; else b.segs.push([Math.max(0, f - dt / b.dur), f]); G.hints.listen = true; }
  b.wasRec = live && held;
  if (b.t >= b.dur) { E.lcOn = false;
    if (b.rec >= b.need[0] - 1e-6) { b.res = 'one'; completeScan(); }
    else if (b.rec >= b.need[1] - 1e-6) { b.res = 'two'; b.pa = 42 + Math.floor(gmkRnd(E.qi * 7.3 + q.aiPick) * 17); const alt = [0, 1, 2, 3].find(i => i !== q.aiPick && !(q.elim || []).includes(i)); b.pair = [q.aiPick, alt].sort(); sfx.elim(); }
    else { b.res = 'none'; sfx.no(); } }
}
function gmkHint(q0) { // 아래쪽 조작 안내 (examHint 맨 앞)
  if (!GMK.on || !E) return null;
  if (gmkListenOn(q0) && !E.ai && !(q0.lc && q0.lc.res)) return '방송이 나오는 동안 꾹 눌러 녹음 · 감독관이 볼 땐 떼기';
  const q = q0; if (GMK.wet && q && q.wetAlt != null && E.ai && !E.fb) return '답이 둘 사이에서 튄다 · 손을 뗐다가 다시 꾹 = 한 번 더 읽기';
  return null;
}

// ---- [t104] 단추 스티커 입실 장면을 새 목각 모델로 (12-07 승민: '예전 픽셀 연출이라 새 모델에 맞게 새로 연출') ----
//  내 몸통(목각 주인공 boy.json 의 재킷, 금단추 둘)이 화면 아래에서 올라와 화면을 채우고, 목각 감독관(proctor.json)의
//  오른팔이 들어와 단추마다 스티커를 하나씩 꾹 붙이고 빠진다. 카메라에 붙여 맨 위에 그린다(책상에 묻히지 않게). 예전 상자 셔츠는 숨긴다.
//  t106: 감독관이 마주 보는 시점(바로 세운 앞모습, 팔은 화면 오른쪽에서 가로로) — 예전 상자 셔츠 구도 그대로
//  t107: 아래에서 올라오지 않는다. STK_CUTT[0] 에 화면이 감독관 시점으로 바로 바뀌고(이동 없음, 안경 HUD·렌즈 필터를 안 그림 = E.stkCut → game.js), STK_CUTT[1] 에 원래 시점으로 바로 돌아온다
//  목각 모델을 못 쓰면(?mokgak=0 · 모델을 아직 받는 중) 예전 연출 그대로. 시각은 위의 STK_AT·STK_DUR
const STK3D = (() => {
  // [t105] 12-07 승민: t104 장면(시험지 위에 몸통이 떠 있음)이 어색 → 예전 상자 셔츠처럼 고개를 숙여 시점을 내 몸통으로 옮기고, 화면 가득한 내 가슴 단추에 붙인다
  // [t106] 12-07 승민: '내가 내려다보는 1인칭이 아니라, 상대방(감독관)이 내 옷을 바라보는 시점. 화면은 내 옷이 정방향으로 꽉 차게' (예전 상자 셔츠 그대로)
  //   → 고개를 숙이지 않고, 몸통을 바로 세워(깃이 위) 앞에서 본 모습으로 화면 가득. 감독관 팔은 예전처럼 화면 오른쪽에서 가로로 들어와 단추마다 붙인다
  const QS = new URLSearchParams(location.search);
  if (!GMK.on || typeof THREE === 'undefined' || typeof WORLD === 'undefined' || QS.get('me3d') !== 'carve') return null;
  const V3 = THREE.Vector3, num = (k, d) => QS.get(k) != null ? +QS.get(k) : d;
  const BTN = [new V3(0.010, 0.457, 0.0035), new V3(0.008, 0.414, 0.0035)], MID = new V3(0.009, 0.4355, 0); // 목각 주인공 금단추 두 개 (모델 좌표, 단추 앞면)
  const DIST = num('stkz', 0.3), FILL = num('stksc', 1.4), TILT = num('stktilt', -0.2), OY = num('stky', -0.1), DIP = num('stkdip', 0), YAW = num('stkyaw', 0.05), RZ = num('stkrz', 0.03); // 몸통까지 거리 · 화면 폭의 몇 배로 채우나 · 기울기(위가 조금 멀게, 예전 상자 셔츠 -0.3) · 단추 가운데 높이(화면 높이 비율) · 고개 숙이는 각(t106: 0 = 안 숙임) · 살짝 돌린 각
  const ADIR = new V3(num('stkdx', 1), num('stkdy', 0.06), num('stkdz', 0.3)).normalize(), ROLL = num('stkroll', 0), ASC = num('stkas', 0.24), EM = num('stkem', 0x70), ARMS = QS.get('stkarm') !== '0'; // ARMS: 소매까지 (?stkarm=0 몸통만) // 감독관 팔이 들어오는 쪽(주먹 → 어깨: 화면 오른쪽에서 가로로, 예전 상자 셔츠의 팔처럼) · 팔 크기(몸통 대비) · 몸통 밝기
  const B = { ok: false };
  const b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  fetch('assets/carve/boy.json?v=b1').then(r => r.json()).then(meta => { // me-carve.js 와 같은 주소 (한 번만 받는다)
    const buf = b64(meta.data), n = meta.n; let o = 0; const take = k => { const a = buf.slice(o, o + k); o += k; return a; };
    const q16 = new Int16Array(take(n * 6)), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q16[i] / meta.q;
    const uv = new Float32Array(take(n * 8)), idx = new Uint16Array(take(meta.tris * 6)), si = new Uint16Array(new Uint8Array(take(n * 4))), w8 = new Uint8Array(take(n * 4));
    const dom = v => { let b = 0; for (let k = 1; k < 4; k++) if (w8[v * 4 + k] > w8[v * 4 + b]) b = k; return meta.joints[si[v * 4 + b]]; };
    const ok = v => { const j = dom(v), y = pos[v * 3 + 1], z = pos[v * 3 + 2]; return z < 0.03 && (j === 'Spine' || (j === 'Hips' && y > 0.37)); }; // 몸통(재킷)만: 무릎·팔·머리·가슴 앞 오른손 조각은 뺀다
    const ARMJ = ['RightArm', 'RightForeArm', 'LeftArm', 'LeftForeArm'], okA = v => ARMS && ARMJ.includes(dom(v)); // [t106] 앞에서 보면 양옆에 소매가 보여야 화면이 옷으로 꽉 찬다 (손은 뺌)
    const keep = [], body = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (ok(a) && ok(b) && ok(c)) { keep.push(a, b, c); body.push(a, b, c); } else if ((ok(a) || okA(a)) && (ok(b) || okA(b)) && (ok(c) || okA(c))) keep.push(a, b, c); }
    let x0 = 9, x1 = -9; for (const v of body) { const y = pos[v * 3 + 1]; if (y > 0.4 && y < 0.48) { x0 = Math.min(x0, pos[v * 3]); x1 = Math.max(x1, pos[v * 3]); } } B.w = Math.max(0.2, Math.min(0.36, (x1 - x0) || 0.3)); // 단추 높이의 몸통 폭 (소매 빼고)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(keep); g.computeVertexNormals(); B.geo = g;
    const tx = new THREE.Texture(), img = new Image(); tx.flipY = false; img.onload = () => { tx.image = img; tx.needsUpdate = true; B.ok = true; }; img.src = 'assets/carve/boy.jpg?v=b1'; B.tex = tx;
  }).catch(e => { B.fail = true; console.warn('stk3d', e); });

  function mat(tex, key, em) { // 목각 재질 (me-carve·proctor-carve 와 같게) + 맨 위에 그리려고 투명 단계로
    const m = new THREE.MeshLambertMaterial({ map: tex, color: WORLD.REAL ? 0xa8a8a8 : 0xf0f0f0, flatShading: true, side: THREE.DoubleSide, transparent: true, fog: false });
    if (em) { m.emissive = new THREE.Color(em, em, em).multiplyScalar(1 / 255); m.emissiveMap = tex; }
    if (!WORLD.REAL) { const snap = new THREE.Vector2(WORLD.DW / 2, WORLD.DH / 2);
      m.onBeforeCompile = sh => { sh.uniforms.snapRes = { value: snap }; sh.vertexShader = 'uniform vec2 snapRes;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.xy = floor(gl_Position.xy / gl_Position.w * snapRes + 0.5) / snapRes * gl_Position.w;'); };
      m.customProgramCacheKey = () => 'psx-stk-' + key; }
    return m;
  }
  function armPiece() { // 목각 감독관의 오른팔 한 덩어리(어깨~주먹). 주먹 끝·팔 축을 잰다
    const D = typeof PROCTOR_GEN !== 'undefined' && PROCTOR_GEN.models && PROCTOR_GEN.models.proctor; if (!D || !D.ok || !D.geo) return null;
    const G = D.geo, P = G.attributes.position.array, SI = G.attributes.skinIndex.array, SW = G.attributes.skinWeight.array, IX = G.index.array, jA = D.J.RightArm, jF = D.J.RightForeArm, jH = D.J.RightHand;
    const dom = v => { let b = 0; for (let k = 1; k < 4; k++) if (SW[v * 4 + k] > SW[v * 4 + b]) b = k; return SI[v * 4 + b]; }, arm = v => { const j = dom(v); return j === jA || j === jF || j === jH; };
    const keep = [], used = new Set(); for (let t = 0; t < IX.length; t += 3) if (arm(IX[t]) && arm(IX[t + 1]) && arm(IX[t + 2])) { keep.push(IX[t], IX[t + 1], IX[t + 2]); used.add(IX[t]); used.add(IX[t + 1]); used.add(IX[t + 2]); }
    if (!keep.length) return null;
    const vs = [...used].map(v => new V3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])).sort((a, b) => b.y - a.y), k = Math.max(1, Math.floor(vs.length * 0.1)), avg = a => a.reduce((s, v) => s.add(v), new V3()).multiplyScalar(1 / a.length);
    const top = avg(vs.slice(0, k)), bot = avg(vs.slice(-k)), ax = bot.clone().sub(top).normalize(); // 어깨 → 주먹
    let tip = vs[0]; for (const v of vs) if (v.dot(ax) > tip.dot(ax)) tip = v;
    const tipC = tip.clone().addScaledVector(ax, -0.02); // 주먹 끝에서 조금 안쪽 (누르는 자리)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', G.attributes.position); g.setAttribute('uv', G.attributes.uv); g.setIndex(keep); g.computeVertexNormals();
    return { g, tex: D.tex, ax, tip: tipC };
  }
  function stickerTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#b05a10'; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,244,228,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 21, 0, 7); g.stroke(); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(21, 33); g.lineTo(29, 41); g.lineTo(44, 23); g.stroke(); // 검사필 체크
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; }
  let S = null;
  function build(sc) {
    const A = armPiece(); if (!A || !B.ok) return null;
    const root = new THREE.Group(), torso = new THREE.Group(), armG = new THREE.Group();
    const tm = new THREE.Mesh(B.geo, mat(B.tex, 'boy', EM)); tm.renderOrder = 9990; tm.onBeforeRender = r => r.clearDepth(); torso.add(tm); // 몸통을 그리기 전에 깊이를 지워 책상·손 위에 그린다
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.275), new THREE.MeshBasicMaterial({ color: 0x24232a, transparent: true, fog: false })); bg.position.set(0, 0.4375, 0); bg.renderOrder = 9989; torso.add(bg); // [t106] 몸통·소매 사이 틈으로 책상·바닥이 비치지 않게 뒤에 깔아 두는 어두운 천 (몸통이 덮은 곳은 안 보인다)
    const st = stickerTex(), stk = BTN.map(p => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0135, 18), new THREE.MeshBasicMaterial({ map: st, transparent: true, fog: false })); m.position.copy(p).add(new V3(0, 0, 0.0025)); m.renderOrder = 9991; m.visible = false; torso.add(m); return m; }); // 스티커는 빛과 상관없이 또렷한 주황
    const am = new THREE.Mesh(A.g, mat(A.tex, 'parm')); am.renderOrder = 9992; armG.add(am);
    torso.quaternion.setFromEuler(new THREE.Euler(TILT, YAW, RZ, 'XYZ')); // [t106] 바로 세운 앞모습(깃이 위): 감독관이 내 옷을 마주 보는 시점
    armG.quaternion.setFromUnitVectors(A.ax.clone().negate(), ADIR); if (ROLL) armG.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ADIR, ROLL));
    root.add(torso); root.add(armG); root.visible = false; sc.add(root);
    return { root, torso, armG, A, stk, sc };
  }
  const ease = x => x * x * (3 - 2 * x), cl = x => Math.max(0, Math.min(1, x)), _v = new V3(), _w = new V3(), _n = new V3();
  function key(t, K) { // 감독관 주먹 끝이 지나는 자리들 [시각, 자리] 사이를 부드럽게
    if (t <= K[0][0]) return K[0][1].clone(); for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const a = K[i - 1], b = K[i], u = ease(cl((t - a[0]) / (b[0] - a[0]))); return a[1].clone().lerp(b[1], u); }
    return K[K.length - 1][1].clone();
  }
  (window.EXAM_HOOKS = window.EXAM_HOOKS || []).push((E0, now, EX, cam) => {
    const I = E0 && E0.intro, want = I && I.kind === 'sticker' && EX.layout === 'room' && !EX.home;
    if (S && S.sc !== EX.scene) { S.sc.remove(S.root); S = null; }
    if (E0) E0.stkCut = false;
    if (!want) { if (S) S.root.visible = false; return; }
    if (!S) S = build(EX.scene); if (!S) return; // 모델이 아직 없으면 예전 상자 셔츠 그대로
    if (EX.gadget && EX.gadget.shirt) EX.gadget.shirt.visible = false;
    const t = I.t, cut = STK_CUT && !DIP, inn = cut ? (t >= STK_CUTT[0] && t < STK_CUTT[1] ? 1 : 0) : ease(cl(t / 0.5)) * (1 - ease(cl((t - 3.05) / 0.5))); // [t107] 컷: 그 사이만 통째로 감독관 시점 · (?stkcut=0) 몸통이 화면 아래에서 올라와 화면을 채우고, 끝에 내려간다 (t106)
    E0.stkCut = cut && inn > 0; if (!inn) { S.root.visible = false; return; } // 컷 동안은 안경 화면(HUD·렌즈 필터)을 그리지 않는다 (game.js 입실 장면 그리기)
    if (DIP) { cam.rotation.x -= DIP * inn; cam.updateMatrixWorld(); } // (t105 고개 숙이기: ?stkdip=0.6 일 때만. 이 프레임만 바꾸고 다음 프레임은 원래 자리에서 다시 계산된다)
    S.root.visible = true; S.root.position.copy(cam.position); S.root.quaternion.copy(cam.quaternion);
    const vh = 2 * DIST * Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1), vw = vh * cam.aspect, SC = vw * FILL / B.w; // 화면 폭을 몸통으로 꽉 채우는 크기
    S.torso.scale.setScalar(SC); S.armG.scale.setScalar(SC * ASC);
    _v.copy(MID).multiplyScalar(SC).applyQuaternion(S.torso.quaternion); S.torso.position.set(0, OY * vh - (1 - inn) * vh * 1.25, -DIST).sub(_v); S.torso.updateMatrix();
    const bt = BTN.map(p => p.clone().applyMatrix4(S.torso.matrix)), nm = _n.set(0, 0, 1).applyQuaternion(S.torso.quaternion).clone(), R = vw * 0.9; // R: 화면 밖까지
    STK_AT.forEach((a, i) => { const m = S.stk[i], u = cl((t - a) / 0.1); m.visible = t >= a - 0.02; m.scale.setScalar(1 + 0.25 * (1 - u)); });
    const lift = SC * 0.03, near = SC * 0.004;
    const K = [[STK_AT[0] - 0.5, bt[0].clone().addScaledVector(ADIR, R)], [STK_AT[0] - 0.13, bt[0].clone().addScaledVector(nm, lift).addScaledVector(ADIR, SC * 0.01)], [STK_AT[0] - 0.03, bt[0].clone().addScaledVector(nm, near)], [STK_AT[0] + 0.1, bt[0].clone().addScaledVector(nm, lift)],
      [STK_AT[1] - 0.12, bt[1].clone().addScaledVector(nm, lift)], [STK_AT[1] - 0.03, bt[1].clone().addScaledVector(nm, near)], [STK_AT[1] + 0.1, bt[1].clone().addScaledVector(nm, lift)], [STK_AT[1] + 0.75, bt[1].clone().addScaledVector(ADIR, R)]]; // (t106 시각 0.55 · 0.92 · 2.35 를 스티커 시각에 맞춰 옮김)
    S.armG.visible = t > K[0][0] && t < K[K.length - 1][0];
    if (S.armG.visible) { const tip = key(t, K); _w.copy(S.A.tip).multiplyScalar(SC * ASC).applyQuaternion(S.armG.quaternion); S.armG.position.copy(tip).sub(_w); }
  });
  return { B, get S() { return S; } };
})();
