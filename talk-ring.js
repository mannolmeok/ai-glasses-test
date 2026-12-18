// [t115] 원 고리 스캔 판 · 시험지 보기 이름표 · 감독관 말풍선 — 12-11 승민 시안(슬라이드 '원 고리·말풍선', 16:02 정함) → 12-12 '원고리/말풍선도 이어서 넣어줘'
//   고리(?scanui=old 예전 위 가로 막대): 기본 AI 안경 화면만. 시험지 오른쪽(중심 548,132) 104x52 옅은 검은 판 + 세 칸 고리(지울 보기 둘 + 정답 하나, 초록) + '가만히… 보는 중'
//     (눈 2단계·그림자 3단계 화면은 그 자리에 자기 분석 판이 있어 예전 막대 그대로, 군용·뉴럴링코는 원래 막대 없음)
//     → 다 차면 바깥 테·가운데 점·'다 봤어요' → DONE_T 뒤 판째 꺼짐. exam-art.js 가 예전 막대 자리에서 TALK.ring 을 부른다
//   이름표(고리와 같이 켜짐): 기본 AI 안경(hudStage 'used')의 시험지 표시(줄 긋기·초록 상자·스캔 꺾쇠)를 '아님'(지운 보기)·'정답 N%'(고른 보기) 이름표로. 남은 보기는 비워 둠
//   말풍선(?talk=old 예전 자막): '이름: "말"' 자막 줄을 말한 사람 머리 위 → 위가 좁으면 머리 옆(화면 가운데 쪽) → 둘 다 안 되면 밑, 말한 사람이 화면 밖이면 위 가운데.
//     질문은 '질문' 표시. 적발 순간·단추 스티커 컷은 예전 자막 그대로. 말한 사람을 모르는 줄(사건 알림 등)도 그대로
//   글씨는 안경 화면 도트 글꼴(Galmuri11), 판은 얇은 선 (12-11 15:22 HUD 규칙)
const TALK = (() => {
  const QS = new URLSearchParams(location.search);
  const RING = QS.get('scanui') !== 'old', TAGS = RING, BUB = QS.get('talk') !== 'old';
  const W = 640, H = 360, TAU = Math.PI * 2, DOT = '"Galmuri11"', WH = '#f4f7f6';
  const DONE_T = 1.1, FADE = 0.35; // '다 봤어요' 판이 떠 있는 시간 · 사라지는 시간 (임시값)
  const PX = 548, PY = 132; // 고리 판 가운데 (시험지 오른쪽, 1차 시안 ⑧ 판 그대로)
  const rgb = c => { const h = String(c).replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  const lite = c => '#' + rgb(c).map(v => Math.round(v + (255 - v) * 0.5).toString(16).padStart(2, '0')).join(''); // 차오르는 중인 칸: 안경 색과 흰색 반반
  const rr = (b, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); b.beginPath(); b.moveTo(x + r, y); b.arcTo(x + w, y, x + w, y + h, r); b.arcTo(x + w, y + h, x, y + h, r); b.arcTo(x, y + h, x, y, r); b.arcTo(x, y, x + w, y, r); b.closePath(); };
  const box = (b, x, y, w, h, r, fill, line) => { b.save(); rr(b, x, y, w, h, r); if (fill) { b.fillStyle = fill; b.fill(); } if (line) { b.strokeStyle = line; b.lineWidth = 0.8; b.stroke(); } b.restore(); };
  const tx = (b, s, x, y, sz, col, al) => { b.save(); b.font = `400 ${sz}px ${DOT}`; b.textAlign = al || 'left'; b.textBaseline = 'middle'; b.fillStyle = col; b.fillText(s, x, y); b.restore(); };

  // ---------- 원 고리: 세 칸(1/3 · 2/3 · 끝) = 오답 하나 · 오답 하나 · 정답. 12시에서 시계 방향으로 찬다 ----------
  function ringDraw(b, cx, cy, p, done, col) {
    const r = 12, lw = 3, N = 3, gap = 0.30, seg = (TAU - N * gap) / N, A0 = -Math.PI / 2 + gap / 2;
    const ang = f => { const s2 = Math.min(N - 1, Math.floor(f * N + 1e-9)), k2 = f * N - s2; return A0 + s2 * (seg + gap) + k2 * seg; };
    const n = done ? 1 : Math.max(0, Math.min(1, p)), half = String(col).toLowerCase() === '#74ff8e' ? '#b9ffcb' : lite(col);
    b.save(); b.lineCap = 'butt';
    const arc = (a0, a1, c, glow) => { if (a1 <= a0) return; b.strokeStyle = c; b.lineWidth = lw; if (glow) { b.shadowColor = glow; b.shadowBlur = 5; } else b.shadowBlur = 0; b.beginPath(); b.arc(cx, cy, r, a0, a1); b.stroke(); };
    for (let s2 = 0; s2 < N; s2++) { const a0 = A0 + s2 * (seg + gap); arc(a0, a0 + seg, rgba(col, 0.22)); } // 빈 칸
    for (let s2 = 0; s2 < N; s2++) { const f0 = s2 / N, f1 = Math.min((s2 + 1) / N, n); if (f1 <= f0) continue; const full = f1 >= (s2 + 1) / N - 1e-6; arc(ang(f0), ang(f1), full ? col : half, full ? rgba(col, 0.9) : null); }
    b.shadowBlur = 0;
    if (!done && n > 0 && n < 1) { const a = ang(n); b.fillStyle = '#ffffff'; b.shadowColor = 'rgba(255,255,255,0.9)'; b.shadowBlur = 4; b.beginPath(); b.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, lw * 0.62, 0, TAU); b.fill(); b.shadowBlur = 0; } // 차오르는 끝
    if (done) { b.strokeStyle = rgba(col, 0.5); b.lineWidth = 1; b.shadowColor = rgba(col, 0.95); b.shadowBlur = 9; b.beginPath(); b.arc(cx, cy, r + lw / 2 + 1.6, 0, TAU); b.stroke(); b.shadowBlur = 6; b.fillStyle = col; b.beginPath(); b.arc(cx, cy, 1.8, 0, TAU); b.fill(); }
    b.restore();
  }
  let lastErr = null; const oops = (w, e) => { lastErr = w + ': ' + String(e && e.message || e); };
  const RS = { ex: null, key: '', seen: false, doneAt: -1 };
  function ring(k, E, now, ink, can) { try { ring0(k, E, now, ink, can); } catch (e) { oops('ring', e); } }
  function ring0(k, E, now, ink, can) { // exam-art.js drawExamHud 가 예전 스캔 막대 자리에서 매 프레임 부른다
    const b = k.b, scanning = E.scan > 0 && !E.ai && !E.fb, key = E.qi + '|' + E.part;
    const col = typeof ITEMS !== 'undefined' && ITEMS.kpOn && ITEMS.kpOn(E) ? '#8fe8ff' : ink || '#74ff8e'; // [t110] 캐시 메모리 칩: 손을 뗀 뒤 줄어드는 동안 하늘색 (예전 막대와 같은 색)
    if (RS.ex !== E || RS.key !== key) { RS.ex = E; RS.key = key; RS.seen = false; RS.doneAt = -1; }
    if (scanning) { RS.seen = true; RS.doneAt = -1; }
    else if (E.ai && !E.fb) { if (RS.seen && RS.doneAt < 0) RS.doneAt = now; } // 이번 문제를 스캔해서 다 찬 순간부터
    else RS.doneAt = -1;
    if (!can) return;
    let a = 1, done = false;
    if (!scanning) { if (RS.doneAt < 0 || !(E.ai && !E.fb)) return; const t = now - RS.doneAt; if (t > DONE_T + FADE) return; done = true; if (t > DONE_T) a = 1 - (t - DONE_T) / FADE; }
    b.save(); b.globalAlpha *= Math.max(0, Math.min(1, a));
    box(b, PX - 52, PY - 26, 104, 52, 26, 'rgba(10,12,14,0.40)', null);
    ringDraw(b, PX - 30, PY, E.scan, done, col);
    if (done) tx(b, '다 봤어요', PX - 10, PY + 1, 10, WH);
    else { tx(b, '가만히…', PX - 10, PY - 6, 10, WH); tx(b, '보는 중', PX - 10, PY + 8, 10, WH); }
    b.restore();
  }

  // ---------- 시험지 위 보기 이름표: 지운 보기 = 아님, 고른 보기 = 정답 N%, 남은 하나는 표시 없음 (시험지 그림 720x1000) ----------
  function tags(g, E, q, nE, picked, cs, F) { try { tags0(g, E, q, nE, picked, cs, F); } catch (e) { oops('tags', e); } }
  function tags0(g, E, q, nE, picked, cs, F) { // exam-art.js drawPaperTexture0 가 기본 AI 안경일 때 부른다 (cs·F = 보기 글자 크기·글꼴)
    if (!q || !q.choices) return;
    g.save(); g.font = `700 ${cs}px ${F}`; const ends = q.choices.map(c => 140 + (q.kind === 'alien' ? 300 : g.measureText(String(c)).width)); g.restore();
    const elim = (q.elim || []).slice(0, nE);
    for (let i = 0; i < q.choices.length; i++) {
      const isA = picked && i === q.aiPick, out = elim.includes(i); if (!isA && !out) continue;
      const label = isA ? `정답 ${q.conf}%` : '아님';
      g.save(); g.font = `400 26px ${DOT}`; const w = g.measureText(label).width + 40, x = PAPER_W - 44 - w, up = ends[i] + 24 > x - 34; // 보기 글이 길면 이름표를 줄 위로
      const y = up ? PAPER_ROW(i) - cs - 22 : PAPER_ROW(i) - 22;
      g.fillStyle = isA ? 'rgba(31,154,58,0.95)' : 'rgba(30,34,40,0.78)';
      if (!up) { g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x, y); g.strokeStyle = isA ? 'rgba(31,154,58,0.9)' : 'rgba(30,34,40,0.55)'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(x - 34, y, 5, 0, TAU); g.fill(); }
      rr(g, x, y - 20, w, 40, 20); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(label, x + 20, y + 1); g.restore();
    }
  }

  // ---------- 말풍선: 자막 함수(K.SUB)로 들어오는 '이름: "말"' 줄을 잡아 말한 사람 머리 곁에 ----------
  const SPEAK = /^([^:"()0-9][^:"()]{0,13}):\s*(.+)$/;
  let live = false, Q = [], cont = null;
  const at = (x, chin, top, hw) => ({ x, y: (top + chin) / 2, chin, top, hw }); // 고정 자리 [x, 턱, 정수리, 머리 반너비]
  function headOf(name) { // 말한 사람 머리 자리 (640x360). 모르는 사람이면 undefined → 예전 자막
    if (scene === 'probe') return name === '조사관' ? at(320, 150, 111, 18) : undefined; // 조사실: 탁자 건너 조사관
    if (!E || !E.T) return undefined;
    if (name === 'Ω' && E.T.id === 'hle') return Object.assign(at(328, 92, 42, 34), { mint: 46 }); // 인류의 마지막 시험: 왕관 쓴 거상 옆
    if (name === 'AI 면접관') return E.T.id === 'aiiv2' ? at(321, 145, 57, 36) : { off: 1, x: W / 2, y: -60, chin: -50 }; // AI 대면 면접: 홀로그램 흉상 옆
    const i0 = (E.staff || []).findIndex(s => s && s.name === name), i1 = i0 >= 0 && typeof HACK !== 'undefined' && HACK.called(E.staff[i0]) ? E.staff.findIndex(s => s.name === name && !HACK.called(s)) : -1, i = i1 >= 0 ? i1 : i0; /* [12-17 해킹 3단계] 같은 이름이 불려 나가 있으면 방에 있는 쪽 */ // 그 이름의 첫 감독관 = 말한 사람 (시작·쉬는 시간·끝 말은 늘 0번)
    if (i < 0) return (E.T.staff || []).some(s => s.name === name) ? { off: 1, x: W / 2, y: -60, chin: -50 } : undefined;
    const h = typeof WORLD !== 'undefined' && WORLD.staffHead ? WORLD.staffHead(i) : null;
    return h || { off: 1, x: W / 2, y: -60, chin: -50 }; // 이름은 있는데 화면에 안 보임 = 앞쪽(화면 밖)
  }
  const isQuestion = t => { // 지금 문제의 질문을 읽는 줄인가 (AI 대면 면접처럼 아래쪽에 여러 줄로 나오는 질문). 위쪽(y<64) 질문 줄은 따로 셈
    const q = E && E.qs && E.qs[Math.min(E.qi, E.qs.length - 1)], qq = q && typeof q.q === 'string' ? q.q.trim() : '';
    return qq.length > 3 && t.replace(/^["“]\s*/, '').startsWith(qq.slice(0, 10));
  };
  const okNow = () => scene === 'probe' || (scene === 'play' && E && !E.caught && !E.stkCut);
  function wrapKit(K) {
    if (!K || K.__talk) return K; K.__talk = true; const S0 = K.SUB;
    K.SUB = function (str, x, y, size) {
      if (live && BUB && okNow()) try {
        const s = String(str), m = s.match(SPEAK);
        if (m && !/^\d/.test(m[1])) { const name = m[1].trim(), hd = headOf(name); if (hd !== undefined) { const text = m[2].trim(), it = { name, text, x, y, size, hd, a: K.b.globalAlpha, pill: (y < 64 || isQuestion(text)) ? '질문' : null }; Q.push(it); cont = it; return 0; } }
        else if (cont && Math.abs(x - cont.x) < 1 && size === cont.size && y - cont.y > 12 && y - cont.y < 24) { cont.text += ' ' + s.trim(); cont.y = y; return 0; } // 여러 줄로 나눈 말의 다음 줄
        cont = null; // 다음 줄로 이어 붙이는 건 말 바로 다음에 그린 줄만
      } catch (e) { oops('sub', e); }
      return S0.apply(this, arguments);
    };
    return K;
  }
  function wrapTxt(b, s, maxW, sz) { b.save(); b.font = `400 ${sz}px ${DOT}`; const ws = s.split(' '), L = []; let cur = '';
    for (const w of ws) { const t2 = cur ? cur + ' ' + w : w; if (b.measureText(t2).width > maxW && cur) { L.push(cur); cur = w; } else cur = t2; } if (cur) L.push(cur);
    const mw = Math.max(...L.map(l => b.measureText(l).width)); b.restore(); return { L, mw }; }
  // [12-15 스캔 갈래 3단계부터] 크로노 화면은 위 양쪽에 의심 게이지·시계가 있다: 말풍선이 거기 걸릴 때만 그 밑이나 둘 사이로 비킨다 (다른 안경 화면은 그대로)
  const CHR_BOX = [[138, 54, 218, 102], [421, 46, 531, 105]];
  function chronoPlace(hd, maxW, place) {
    const ML = 58, MR = W - 40, MINT = hd.mint || 62, p0 = place(ML, MR, MINT, maxW);
    if (scene !== 'play' || !E || E.start > 0 || E.intro || E.over || E.result || typeof hudStage !== 'function' || hudStage(E) !== 'chrono') return p0;
    const hit = p => CHR_BOX.some(([a, t, c, d]) => p.x < c && p.x + p.Lo.w > a && p.top < d && p.top + p.Lo.h > t); if (!hit(p0)) return p0;
    const c = [place(220, 420, MINT, 180, true), place(ML, MR, 106, maxW, true)].filter(p => !hit(p)); return c.find(p => p.how === 'up') || c.find(p => p.how !== 'down') || c[0] || p0; // 둘 사이에서 머리 위 → 게이지 밑에서 머리 옆
  }
  function bubble(b, it, hd) { // 12-11 16:02 승민: 기본은 머리 위나 머리 옆, 자리가 모자랄 때만 머리 밑
    const name = it.name, text = it.text.replace(/^["“]\s*/, '').replace(/\s*["”]$/, ''), sz = 11, nsz = 8, padX = 10, maxW = 236;
    b.save(); b.font = `400 ${nsz}px ${DOT}`; const nw = b.measureText(name).width; b.restore();
    const pill = it.pill, pw = pill ? 30 : 0;
    const lay = m0 => { const { L, mw } = wrapTxt(b, text, m0, sz); return { L, w: Math.ceil(Math.max(mw, nw + (pill ? pw + 10 : 0)) + padX * 2), h: 22 + L.length * 15 }; };
    const MINT = hd.mint || 62, MAXB = 322, ML = 58, MR = W - 40, GAP = 4, TL = 7, cl = (v, a, c) => Math.max(a, Math.min(c, v)); // ML: 왼쪽 가운데 장비 방울 칸(t114)을 비켜 간다
    const P = chronoPlace(hd, maxW, place); let { Lo, x, top, tail, tx0, ty0, how } = P;
    function place(ML, MR, MINT, maxW, loose) { let Lo = lay(maxW), x = 0, top = 0, tail = null, tx0 = 0, ty0 = 0, how = ''; // 놓을 수 있는 칸(왼쪽·오른쪽 끝, 위 끝) 안에서 머리 위 → 옆 → 밑
    const off = hd.off || hd.x < 24 || hd.x > W - 24 || hd.y < 34 || hd.y > H - 30;
    if (!off) {
      const t0 = hd.top != null ? hd.top : hd.y - (hd.chin - hd.y), hw = hd.hw != null ? hd.hw : Math.max(8, (hd.chin - t0) / 2), mid = (t0 + hd.chin) / 2;
      const upTop = t0 - GAP - TL - Lo.h;
      if (upTop >= MINT) { how = 'up'; tail = 'down'; top = upTop; x = cl(hd.x - Lo.w / 2, ML, MR - Lo.w); tx0 = hd.x; } // 1) 머리 위
      else { // 2) 머리 옆: 화면 가운데 쪽부터. 넓이가 모자라면 줄을 더 나눠 맞춘다
        for (const sd of (hd.x <= W / 2 ? ['R', 'L'] : ['L', 'R'])) {
          const room = sd === 'R' ? MR - (hd.x + hw + GAP + TL) : (hd.x - hw - GAP - TL) - ML;
          let lo = Lo; if (lo.w > room) { if (room - padX * 2 < 100) continue; lo = lay(room - padX * 2); if (lo.w > room) continue; }
          const st = cl(Math.round(mid - lo.h / 2), MINT, MAXB - lo.h); if (loose ? st + 10 > hd.chin - 4 : mid < st + 6 || mid > st + lo.h - 6) continue; // loose: 꼬리가 턱까지만 닿으면 된다
          Lo = lo; how = 'side'; tail = sd === 'R' ? 'left' : 'right'; top = st; x = sd === 'R' ? hd.x + hw + GAP + TL : hd.x - hw - GAP - TL - lo.w; ty0 = mid; break;
        }
        if (!how) { how = 'down'; tail = 'up'; top = hd.chin + 10; x = cl(hd.x - Lo.w / 2, ML, MR - Lo.w); tx0 = hd.x; } // 3) 자리가 없을 때만 머리 밑
      }
    } else { how = 'off'; x = cl(W / 2 - Lo.w / 2, ML, MR - Lo.w); top = 54; tail = 'up'; tx0 = cl(hd.x, W / 2 - Lo.w / 2 + 14, W / 2 + Lo.w / 2 - 14); } // 말한 사람이 화면 밖(앞쪽): 위 가운데, 꼬리는 그쪽으로
      return { Lo, x: Math.round(x), top: Math.round(cl(top, 46, MAXB - Lo.h)), tail, tx0, ty0, how }; }
    const { L, w, h } = Lo;
    const fill = 'rgba(10,12,14,0.60)';
    box(b, x, top, w, h, 9, fill, 'rgba(255,255,255,0.20)');
    if (tail) { b.save(); b.fillStyle = fill; b.beginPath();
      if (tail === 'up' || tail === 'down') { const ax = cl(tx0, x + 12, x + w - 12); if (tail === 'up') { b.moveTo(ax - 6, top + 0.5); b.lineTo(ax + 6, top + 0.5); b.lineTo(ax, top - TL); } else { b.moveTo(ax - 6, top + h - 0.5); b.lineTo(ax + 6, top + h - 0.5); b.lineTo(ax, top + h + TL); } }
      else { const ay = cl(ty0, top + 10, top + h - 10); if (tail === 'left') { b.moveTo(x + 0.5, ay - 6); b.lineTo(x + 0.5, ay + 6); b.lineTo(x - TL, ay); } else { b.moveTo(x + w - 0.5, ay - 6); b.lineTo(x + w - 0.5, ay + 6); b.lineTo(x + w + TL, ay); } }
      b.closePath(); b.fill(); b.restore(); }
    tx(b, name, x + padX, top + 10, nsz, 'rgba(244,247,246,0.62)');
    if (pill) { box(b, x + w - padX - pw + 2, top + 4, pw - 2, 12, 6, 'rgba(116,255,142,0.16)', 'rgba(116,255,142,0.6)'); tx(b, pill, x + w - padX - pw / 2 + 1, top + 10.5, 7, '#74ff8e', 'center'); }
    L.forEach((ln, i) => tx(b, ln, x + padX, top + 25 + i * 15, sz, i === L.length - 1 ? WH : 'rgba(244,247,246,0.86)'));
    return { x, y: top, w, h, how };
  }
  let last = [];
  function flush(b) {
    const q = Q, fd = typeof STEALTH !== 'undefined' ? STEALTH.fade() : 1; Q = []; cont = null; last = []; if (fd < 0.02) return; // [12-15 스텔스 5단계] 추궁 동안 면접 질문 말풍선은 비켜 준다
    for (const it of q) { b.save(); b.globalAlpha = (it.a == null ? 1 : it.a) * fd; const r = bubble(b, it, it.hd); b.restore(); last.push(Object.assign({ name: it.name, text: it.text.slice(0, 40) }, r)); }
  }
  function wrapScene(nm) { // 장면을 그린 뒤 맨 위에 말풍선
    const sc = typeof scenes !== 'undefined' && scenes[nm]; if (!sc || sc.__talk) return; sc.__talk = 1; const d0 = sc.draw;
    sc.draw = function (B) {
      if (!BUB) return d0.apply(this, arguments);
      wrapKit(B.k); live = true; Q = []; cont = null;
      try { d0.apply(this, arguments); } finally { live = false; }
      try { flush(B.k.b); } catch (e) { Q = []; cont = null; oops('bubble', e); }
    };
  }
  wrapScene('play'); wrapScene('probe');
  return { RING, TAGS, BUB, ring, tags, headOf, get last() { return last; }, get err() { return lastErr; } };
})();
