// PROTOTYPE - NOT FOR PRODUCTION
// 리얼 시안 2차 (12-02 승민 피드백). 주소 옵션을 붙였을 때만 켜진다. hud-tone.js 다음에 불러야 한다.
//  ?rim=soft    렌즈 모양으로 점점이 찍던 빨간(경고·의심도) 테두리 → 화면 가장자리에서 은은하게 번지는 빛 (안경테 모양 없이)
//  ?startnote=0 시험 시작 자막 아래 줄('장비가 이 시험장을 앞선다 · 스캔 44% 빠름', '탐지봉이 울렸다. 의심 47%에서 시작' 등)을 띄우지 않는다
//  ?botcard=1|2|3 결과 화면 답안봇 알림 카드에서 도트 글씨를 뺀다. 1 카드 모양 그대로 글씨만 매끈하게 / 2 안경 HUD 패널처럼(유리 + 가는 선 + 번짐)
//               3 (3차 12-02) 1번 카드 모양·글씨·자리 그대로, 홀로그램처럼: 비치는 하늘빛 판 + 빛나는 둥근 테 + 옅은 주사선, 위에서 미끄러지는 대신 그 자리에서 빛줄기로 펼쳐지며 깜박 켜진다
'use strict';
(function () {
  const Q = new URLSearchParams(location.search);

  // ---- 1) 은은한 가장자리 빛 ----
  if (Q.get('rim') === 'soft' && typeof window.lensGlow === 'function' && typeof LAYOUTS !== 'undefined') {
    const CACHE = {};
    window.lensGlow = function (side, hex) {
      const id = side + hex; if (CACHE[id]) return CACHE[id];
      const L = LAYOUTS.land, W = L.W, H = L.H, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; // 2배로 그려 확대해도 계단이 안 지게
      const g = c.getContext('2d'), [r, gg, bb] = hexRgb(hex), col = a => `rgba(${r},${gg},${bb},${a})`;
      g.scale(2, 2);
      const blob = (x, y, rx, ry, stops) => { g.save(); g.translate(x, y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [o, a] of stops) gr.addColorStop(o, col(a)); g.fillStyle = gr; g.fillRect(-W / rx * 2, -H / ry * 2, W / rx * 4, H / ry * 4); g.restore(); };
      if (side === 'A') { // 네 가장자리: 가운데는 비우고 바깥으로 갈수록 짙게 (구석이 가장 짙다)
        g.save(); g.translate(W / 2, H / 2); g.scale(W * 0.62, H * 0.66); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, col(0)); gr.addColorStop(0.7, col(0)); gr.addColorStop(0.86, col(0.16)); gr.addColorStop(0.96, col(0.42)); gr.addColorStop(1, col(0.6));
        g.fillStyle = gr; g.fillRect(-2, -2, 4, 4); g.restore();
      } else if (side === 'L' || side === 'R') { // 그쪽 옆에서 스며드는 빛
        blob(side === 'L' ? -W * 0.06 : W * 1.06, H / 2, W * 0.3, H * 0.75, [[0, 0.7], [0.45, 0.3], [0.8, 0.06], [1, 0]]);
      } else if (side === 'T') {
        blob(W / 2, -H * 0.1, W * 0.6, H * 0.36, [[0, 0.65], [0.5, 0.25], [1, 0]]);
      }
      return (CACHE[id] = c);
    };
    // 이미 그려 둔 캔버스를 쓰는 곳은 크기를 맞춰 그린다 (원래 것은 640x360 그대로 그렸다)
    const di = CanvasRenderingContext2D.prototype.drawImage, mine = new WeakSet();
    const lg = window.lensGlow; window.lensGlow = function () { const c = lg.apply(this, arguments); mine.add(c); return c; };
    CanvasRenderingContext2D.prototype.drawImage = function (img) { if (arguments.length === 3 && mine.has(img)) return di.call(this, img, arguments[1], arguments[2], img.width / 2, img.height / 2); return di.apply(this, arguments); };
  }

  // ---- 2) 시작 안내 아랫줄 끄기 ----
  if (Q.get('startnote') === '0' && typeof window.drawExamOverlays === 'function') {
    const ov0 = window.drawExamOverlays;
    window.drawExamOverlays = function (k, L, E) {
      if (!E || !E.startNotes || !E.startNotes.length) return ov0.apply(this, arguments);
      const keep = E.startNotes; E.startNotes = keep.filter(n => /새 시즌/.test(n.text)); // 시즌이 바뀌었다는 알림만 남긴다
      try { return ov0.apply(this, arguments); } finally { E.startNotes = keep; }
    };
  }

  // ---- 3) 결과 화면 답안봇 카드 ----
  const BV = Q.get('botcard');
  if (/^[123]$/.test(BV || '')) {
    const FF = { n: false, k: false }, CACHE = new Map();
    const addFont = (fam, url, w, key) => { try { const f = new FontFace(fam, `url(${url}) format("woff2")`, { weight: w, style: 'normal' }); document.fonts.add(f); f.load().then(() => { FF[key] = true; CACHE.clear(); }).catch(() => {}); } catch (_) {} };
    addFont('ru-num', 'assets/fonts/BarlowCondensed-SemiBold.woff2?v=1', '600', 'n');
    addFont('ru-ko', 'assets/fonts/Pretendard-Medium.subset.woff2?v=1', '500', 'k');
    const FAM0 = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif';
    const fam = num => (num && FF.n ? '"ru-num",' : '') + (FF.k ? '"ru-ko",' : '"Pretendard",') + FAM0;
    // 글자 한 줄 (화면 배율로 찍어 캐시). glow: 같은 색으로 번짐(2번 카드)
    function text(K, str, x, y, size, col, align, o = {}) {
      const S = K.S || HUD_SCALE, key = [str, size, col, S, o.glow || 0, o.num ? 1 : 0, o.sp || 0, FF.n, FF.k].join('|');
      let c = CACHE.get(key);
      if (!c) {
        const m = document.createElement('canvas'), g = m.getContext('2d'), px = size * 1.12 * S, font = `500 ${px}px ${fam(o.num)}`;
        const ls = () => { if ('letterSpacing' in g) g.letterSpacing = ((o.sp || 0.01) * px).toFixed(2) + 'px'; };
        g.font = font; ls(); const tw = Math.ceil(g.measureText(str).width), pad = Math.ceil(((o.glow || 0) + 3) * S);
        m.width = tw + pad * 2; m.height = Math.ceil(px * 1.5) + pad * 2; g.font = font; ls(); g.textBaseline = 'middle'; g.fillStyle = col;
        if (o.glow) { const [r, gg, bb] = col[0] === '#' ? hexRgb(col.slice(0, 7)) : [255, 255, 255]; g.shadowColor = `rgba(${r},${gg},${bb},0.55)`; g.shadowBlur = o.glow * S; }
        g.fillText(str, pad, m.height / 2); g.shadowBlur = 0; g.shadowColor = 'transparent';
        m.tw = tw / S; m.pad = pad / S; c = m; if (CACHE.size > 400) CACHE.clear(); CACHE.set(key, c);
      }
      const w = c.width / S, h = c.height / S, dx = align === 'center' ? x - c.tw / 2 - c.pad : align === 'right' ? x - c.tw - c.pad : x - c.pad;
      K.b.drawImage(c, Math.round(dx * S) / S, Math.round((y - h / 2) * S) / S, w, h); return c.tw;
    }
    const rr = (b, x, y, w, h, r) => { b.beginPath(); if (b.roundRect) b.roundRect(x, y, w, h, r); else b.rect(x, y, w, h); };
    window.BOTCARD = {
      v: BV,
      // 원래 카드 자리(cx, cy, cw, ch)에 그린다. true면 원래 카드는 그리지 않는다
      draw(k, L, Rz, now, cx, cy, cw, ch) {
        const b = k.b, good = Rz.passed && !Rz.caught, col = Rz.caught ? '#ff8a8a' : good ? '#8dffa8' : '#ffcf7a';
        const head = Rz.caught ? '적발 · 퇴실' : Rz.audited ? '가채점은 합격인데...' : `가채점 ${Rz.score}점 · `, tail = Rz.caught || Rz.audited ? '' : Rz.passed ? '합격 예상' : '불합격 예상';
        const sub = Rz.caught ? '이번 시험은 무효 처리돼요.' : `정답 ${+(+Rz.correct || 0).toFixed(1)}/${Rz.qn} · 합격선 ${Rz.pass}점. 통지표는 우편으로 갑니다.`;
        if (BV === '3') { // 홀로그램: 모양(둥근 모서리 12)·배치·글씨는 1번 그대로, 그 자리에서 빛줄기로 펼쳐진다
          const S = k.S || HUD_SCALE, t = now - Rz.shownAt, y0 = 16, mid = y0 + ch / 2;
          const open = Math.min(1, Math.max(0, (t - 0.08) / 0.24)), eo = 1 - Math.pow(1 - open, 3), hh = Math.max(1.2, ch * eo); // 0~0.08초 가는 빛줄기 → 0.32초까지 위아래로 펼침
          const flick = t < 0.55 ? ([1, 0.4, 1, 1, 0.55, 1, 1, 0.75][Math.floor(t * 30) % 8]) : 0.95 + 0.05 * Math.sin(now * 7.3); // 켜질 때만 깜박, 그 뒤엔 아주 은은하게
          const cyan = a => `rgba(134,227,255,${a})`;
          b.save(); b.globalAlpha = flick;
          if (open < 1) { // 펼쳐지는 동안 가운데 빛줄기
            const gw = cw * Math.min(1, t / 0.08 + 0.15); b.shadowColor = cyan(0.9); b.shadowBlur = 8 * S; b.fillStyle = cyan(0.9); b.fillRect(cx + cw / 2 - gw / 2, mid - 0.6, gw, 1.2); b.shadowBlur = 0;
          }
          const pd = 8 * eo; b.beginPath(); b.rect(cx - 12, mid - hh / 2 - pd, cw + 24, hh + pd * 2); b.clip();
          // 비치는 판: 어두운 유리 위에 하늘빛이 아래로 옅어진다
          const fg = b.createLinearGradient(0, y0, 0, y0 + ch); fg.addColorStop(0, 'rgba(70,170,215,0.30)'); fg.addColorStop(1, 'rgba(30,110,160,0.16)');
          b.fillStyle = 'rgba(6,16,24,0.74)'; rr(b, cx, y0, cw, ch, 12); b.fill(); b.fillStyle = fg; rr(b, cx, y0, cw, ch, 12); b.fill();
          b.save(); rr(b, cx, y0, cw, ch, 12); b.clip();
          b.fillStyle = cyan(0.07); for (let yy = y0 + 1; yy < y0 + ch; yy += 2) b.fillRect(cx, yy, cw, 0.5); // 옅은 주사선
          const band = ((now * 0.42) % 1.6) - 0.3; if (band > -0.2 && band < 1.2) { const by = y0 + ch * band, bg = b.createLinearGradient(0, by - 10, 0, by + 10); bg.addColorStop(0, cyan(0)); bg.addColorStop(0.5, cyan(0.1)); bg.addColorStop(1, cyan(0)); b.fillStyle = bg; b.fillRect(cx, by - 10, cw, 20); } // 천천히 내려가는 빛 띠
          b.restore();
          // 빛나는 둥근 테
          b.shadowColor = cyan(0.85); b.shadowBlur = 6 * S; b.strokeStyle = cyan(0.85); b.lineWidth = 1; rr(b, cx + 0.5, y0 + 0.5, cw - 1, ch - 1, 11.5); b.stroke();
          b.shadowBlur = 0; b.strokeStyle = cyan(0.25); b.lineWidth = 0.6; rr(b, cx + 2.5, y0 + 2.5, cw - 5, ch - 5, 9.5); b.stroke();
          // 아이콘 네모(같은 자리·크기·둥근 모서리)를 빛나는 판으로
          b.fillStyle = 'rgba(94,181,247,0.45)'; rr(b, cx + 11, y0 + 10, 24, 24, 6); b.fill(); b.shadowColor = cyan(0.9); b.shadowBlur = 5 * S; b.strokeStyle = cyan(0.95); b.lineWidth = 1; rr(b, cx + 11.5, y0 + 10.5, 23, 23, 5.5); b.stroke(); b.shadowBlur = 0;
          text(k, '답안봇', cx + 45, y0 + 14, 8.5, '#a9d9ea', 'left', { glow: 2 }); text(k, '지금', cx + cw - 12, y0 + 14, 8.5, '#a9d9ea', 'right', { glow: 2 });
          const hw = text(k, head, cx + 45, y0 + 31, 14, Rz.caught ? col : '#ffffff', 'left', { glow: 2.5 }); if (tail) text(k, tail, cx + 45 + hw, y0 + 31, 14, col, 'left', { glow: 3 });
          text(k, sub, cx + 45, y0 + 48, 9.5, '#cfe6ef', 'left', { glow: 1.5 });
          b.restore();
          return true;
        }
        if (BV === '1') { // 카드 모양·자리·색 그대로, 글씨만 매끈한 고딕으로
          b.save(); b.fillStyle = 'rgba(0,0,0,0.35)'; rr(b, cx + 1, cy + 4, cw, ch, 12); b.fill(); b.fillStyle = 'rgba(28,30,38,0.94)'; rr(b, cx, cy, cw, ch, 12); b.fill(); b.fillStyle = '#5eb5f7'; rr(b, cx + 11, cy + 10, 24, 24, 6); b.fill(); b.restore();
          text(k, '답안봇', cx + 45, cy + 14, 8.5, '#9aa3b4', 'left'); text(k, '지금', cx + cw - 12, cy + 14, 8.5, '#9aa3b4', 'right');
          const hw = text(k, head, cx + 45, cy + 31, 14, Rz.caught ? col : '#ffffff', 'left'); if (tail) text(k, tail, cx + 45 + hw, cy + 31, 14, col, 'left');
          text(k, sub, cx + 45, cy + 48, 9.5, '#c9d0dc', 'left');
          return true;
        }
        // 2: 안경 렌즈에 뜨는 HUD 패널. 어두운 유리 + 가는 하늘빛 선 + 번짐, 아이콘도 선으로
        const ink = '#86e3ff', S = k.S || HUD_SCALE;
        b.save();
        b.fillStyle = 'rgba(6,12,18,0.8)'; rr(b, cx, cy, cw, ch, 6); b.fill();
        b.shadowColor = 'rgba(134,227,255,0.6)'; b.shadowBlur = 4 * S; b.strokeStyle = 'rgba(134,227,255,0.55)'; b.lineWidth = 0.8; rr(b, cx + 0.5, cy + 0.5, cw - 1, ch - 1, 6); b.stroke();
        b.strokeStyle = ink; b.lineWidth = 1.2; const t = 9; // 네 귀퉁이 꺾쇠
        for (const [x, y, sx, sy] of [[cx, cy, 1, 1], [cx + cw, cy, -1, 1], [cx, cy + ch, 1, -1], [cx + cw, cy + ch, -1, -1]]) { b.beginPath(); b.moveTo(x + sx * 2, y + sy * (2 + t)); b.lineTo(x + sx * 2, y + sy * 2); b.lineTo(x + sx * (2 + t), y + sy * 2); b.stroke(); }
        const ix = cx + 23, iy = cy + 22; b.lineWidth = 1; b.beginPath(); b.arc(ix, iy, 11, 0, 7); b.stroke(); // 아이콘: 가는 고리 + 도는 호
        b.globalAlpha = 0.9; b.lineWidth = 1.6; b.beginPath(); const a0 = now * 2.2; b.arc(ix, iy, 7, a0, a0 + 1.7); b.stroke(); b.globalAlpha = 1;
        b.shadowBlur = 0; b.fillStyle = 'rgba(134,227,255,0.25)'; b.fillRect(cx + 44, cy + 21, cw - 56, 0.7); // 머리글 아래 가는 줄
        b.restore();
        text(k, 'AI', ix, iy + 0.5, 7, ink, 'center', { num: true, glow: 3, sp: 0.06 });
        text(k, '답안봇', cx + 45, cy + 13, 8.5, ink, 'left', { glow: 3, sp: 0.04 }); text(k, 'NOW', cx + cw - 12, cy + 13, 8, ink, 'right', { num: true, glow: 3, sp: 0.12 });
        const hw = text(k, head, cx + 45, cy + 33, 14, Rz.caught ? col : '#ffffff', 'left', { glow: 2.5 }); if (tail) text(k, tail, cx + 45 + hw, cy + 33, 14, col, 'left', { glow: 3.5 });
        text(k, sub, cx + 45, cy + 50, 9.5, '#c4d6de', 'left', { glow: 1.5 });
        return true;
      },
    };
  }
})();
