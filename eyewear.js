// PROTOTYPE - NOT FOR PRODUCTION
// 시안 ?eyewear=1 (12-02 4차): 장비마다 '진짜로 끼고 보는' 느낌. HUD 배치·모양·글씨는 그대로 두고 그 둘레(테·렌즈·흐림)만 더한다.
//  맨눈(지우개 액정·초소형 카메라): 아무것도 없다
//  3 중고 AI 안경: 두꺼운 검은 뿔테(주인공 모델이 쓴 안경). 눈 바로 앞이라 초점이 안 맞아 번진 테 + 테 밖은 안경 없이 보는 흐린 세상
//                  + 렌즈 가장자리 두께 줄 + 옅은 손자국·반사
//  4 실리콘밸리 시제품 안경: 얇은 은색 금속테 + 오른쪽 렌즈 속 화면 판(웨이브가이드)의 아주 옅은 네모 자국
//  5 군용 정찰 렌즈: 얼굴을 감싸는 방탄 고글. 화면 끝·구석에만 두꺼운 고무 테, 코 자리 홈, 렌즈 전체 아주 옅은 호박색
//  6 스마트 콘택트렌즈: 진짜 콘택트렌즈처럼 아무것도 안 보인다 (12-02 승민: 둥근 줄·바깥 흐림이 과하고 눈이 아프다 → 뺌)
//  7 뉴럴링코 · 8 제3의 눈: 눈앞엔 아무것도 없다 (뇌에 바로 뜬다)
//  9 겹눈 고글: 고글 테 + 가장자리로 갈수록 보이는 육각 겹눈 결 (HUD는 뇌에 뜨니 그 아래)
//  경고·의심 때 가장자리 빛(?rim=soft 포함)도 그 장비 렌즈의 안쪽 테두리를 따라 번진다 (뇌에 뜨는 단계는 화면 끝 그대로)
//  콘택트렌즈는 둥근 고리 대신 화면 끝에서 번지는 빛을 더 옅게 (지금 빛의 0.5)
//  모두 화면에 고정 (흔들림·깜박임 없음)
'use strict';
(function () {
  const Q = new URLSearchParams(location.search);
  if (Q.get('eyewear') !== '1' || typeof window.drawExamHud !== 'function' || typeof LAYOUTS === 'undefined') return;
  const LW = 640, LH = 360, MS = 2, MW = LW * MS, MH = LH * MS; // 테·마스크는 640×360 좌표로 계산해 2배 크기 판에 미리 그린다
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.g = c.getContext('2d'); return c; };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // ---- 모양: f < 1 이면 렌즈 안 ----
  const fGlass = (x, y) => lensF(LAYOUTS.land.lenses, x, y);
  const fGog = (x, y, p, a, b) => { const dx = Math.abs(x - 320) / a, dy = Math.abs(y - 181) / b; let f = Math.pow(dx, p) + Math.pow(dy, p); const n = (y - 336) / 36 - Math.abs(x - 320) / 58; if (n > 0) f = Math.max(f, 1 + n * 0.9); return f; }; // 코 자리 홈 (화면 맨 아래 가운데에 살짝)
  const fMil = (x, y) => fGog(x, y, 8, 312, 172), fEye = (x, y) => fGog(x, y, 5, 324, 184);
  const rC = (x, y) => Math.hypot(x - 320, (y - 184) * 1.02);
  // 한 장비의 판들: under(HUD 아래: 렌즈 가장자리·색·반사·손자국·겹눈), over(HUD 위: 테), out(테 밖 흐린 세상이 보일 자리), inner(가장자리 빛을 담을 렌즈 안)
  const KIT = {};
  function field(fn) { const F = new Float32Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) F[y * MW + x] = fn((x + 0.5) / MS, (y + 0.5) / MS); return F; }
  function paint(F, fn) { const c = mk(MW, MH), im = c.g.createImageData(MW, MH), d = im.data; for (let i = 0; i < F.length; i++) { const px = fn(F[i], (i % MW) / MS, Math.floor(i / MW) / MS); if (!px) continue; d[i * 4] = px[0]; d[i * 4 + 1] = px[1]; d[i * 4 + 2] = px[2]; d[i * 4 + 3] = px[3]; } c.g.putImageData(im, 0, 0); return c; }
  function blurred(src, px) { const c = mk(MW, MH); c.g.filter = `blur(${px * MS}px)`; c.g.drawImage(src, 0, 0); c.g.filter = 'none'; return c; }
  function streak(g, x0, y0, x1, y1, w, a) { // 렌즈에 비친 창빛 한 줄기 (아주 옅게)
    g.save(); g.translate(x0 * MS, y0 * MS); const ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0) * MS; g.rotate(ang);
    const gr = g.createLinearGradient(0, -w * MS, 0, w * MS); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    const gl = g.createLinearGradient(0, 0, len, 0); g.fillStyle = gr; g.globalCompositeOperation = 'source-over'; g.fillRect(0, -w * MS, len, w * 2 * MS);
    g.globalCompositeOperation = 'destination-in'; gl.addColorStop(0, 'rgba(0,0,0,0)'); gl.addColorStop(0.3, 'rgba(0,0,0,1)'); gl.addColorStop(0.7, 'rgba(0,0,0,1)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(0, -w * MS, len, w * 2 * MS); g.restore(); g.globalCompositeOperation = 'source-over';
  }
  function smudge(g, x, y, r, a) { const gr = g.createRadialGradient(x * MS, y * MS, 0, x * MS, y * MS, r * MS); gr.addColorStop(0, `rgba(235,232,225,${a})`); gr.addColorStop(0.6, `rgba(235,232,225,${a * 0.5})`); gr.addColorStop(1, 'rgba(235,232,225,0)'); g.fillStyle = gr; g.fillRect((x - r) * MS, (y - r) * MS, r * 2 * MS, r * 2 * MS); }
  function kit(kind) {
    if (KIT[kind] !== undefined) return KIT[kind];
    let K = null;
    if (kind === 'thick' || kind === 'thin') {
      const F = field(fGlass), thick = kind === 'thick', f0 = thick ? 1 : 1.16, f1 = thick ? 1.8 : 1.42;
      const band = paint(F, (f, x, y) => { if (f < f0 || f > f1 + 0.2) return null; const t = (f - f0) / (f1 - f0), up = y < 184 ? 1 : 0.45;
        if (thick) { const hi = (1 - sm(0, 0.1, t)) * 0.5 * up; return [18 + 120 * hi, 15 + 110 * hi, 14 + 100 * hi, 255 * (1 - sm(1, 1.25, t))]; } // 검은 뿔테: 안쪽 모서리에만 위에서 오는 빛
        const hi = (1 - sm(0, 0.35, t)) * up, lo = sm(0.6, 1, t); return [96 + 130 * hi - 30 * lo, 100 + 128 * hi - 30 * lo, 108 + 126 * hi - 28 * lo, 255 * (1 - sm(1, 1.4, t))]; }); // 은색 금속테
      const over = blurred(band, thick ? 9 : 3.5);
      const out = paint(F, f => { const a = sm(f0 + (f1 - f0) * 0.4, f1, f); return a > 0 ? [0, 0, 0, 255 * a] : null; });
      const ub = paint(F, (f, x, y) => { if (thick) { if (f < 0.86 || f > 1.02) return null; const dk = sm(0.86, 0.995, f) * 0.2, br = Math.max(0, 1 - Math.abs(f - 0.955) / 0.012) * 0.1; return br > dk * 0.6 ? [255, 255, 250, 255 * br] : [10, 12, 16, 255 * dk]; } return null; }); // 두꺼운 렌즈 가장자리: 어두운 두께 줄 + 가는 빛 줄
      const under = blurred(ub, 1.5), g = under.g;
      if (thick) { streak(g, 70, 70, 210, 30, 9, 0.06); streak(g, 450, 64, 600, 26, 6, 0.045); smudge(g, 112, 268, 26, 0.045); smudge(g, 540, 250, 20, 0.035); smudge(g, 486, 300, 14, 0.03); } // 쓰던 안경: 창빛 반사 + 손자국
      else { streak(g, 90, 58, 220, 28, 6, 0.04); g.fillStyle = 'rgba(170,205,255,0.035)'; g.fillRect(452 * MS, 80 * MS, 166 * MS, 84 * MS); g.strokeStyle = 'rgba(205,225,255,0.07)'; g.lineWidth = 1 * MS; g.strokeRect(452 * MS, 80 * MS, 166 * MS, 84 * MS); } // 오른쪽 렌즈 속 화면 판
      const inner = paint(F, f => { const a = 1 - sm(f0 - 0.06, f0, f); return a > 0 ? [0, 0, 0, 255 * a] : null; });
      K = { under, over, out, inner, F, edge: v => Math.pow(sm(f0 * 0.5, f0, v), 1.6) * (1 - sm(f0, f0 + 0.05, v)) };
    } else if (kind === 'goggle' || kind === 'compound') {
      const mil = kind === 'goggle', fn = mil ? fMil : fEye, F = field(fn), f1 = mil ? 2.3 : 1.6;
      const band = paint(F, (f, x, y) => { if (f < 1 || f > f1 + 0.4) return null; const t = (f - 1) / (f1 - 1), hi = (1 - sm(0, 0.2, t)) * (y < 184 ? 0.5 : 0.2); return mil ? [27 + 70 * hi, 29 + 68 * hi, 23 + 58 * hi, 255 * (1 - sm(1, 1.3, t))] : [16 + 80 * hi, 16 + 80 * hi, 20 + 86 * hi, 255 * (1 - sm(1, 1.3, t))]; });
      const frame = blurred(band, 8);
      const out = paint(F, f => { const a = sm(1.1, f1, f); return a > 0 ? [0, 0, 0, 255 * a] : null; });
      const inner = paint(F, f => { const a = 1 - sm(0.93, 1, f); return a > 0 ? [0, 0, 0, 255 * a] : null; });
      let under;
      if (mil) { // 호박색 방탄 렌즈: 아주 옅게 + 위쪽 반사 띠
        under = paint(F, f => f < 1.05 ? [255, 176, 82, 255 * (0.05 + 0.05 * sm(0.5, 1, f))] : null); streak(under.g, 140, 26, 500, 22, 7, 0.05);
      } else { // 겹눈: 육각 칸 테두리가 가장자리로 갈수록 보인다 (가운데는 맑게)
        const hexC = mk(MW, MH), g = hexC.g, s = 15; g.lineWidth = 1.2 * MS;
        for (let row = -1; row < LH / (s * 1.5) + 2; row++) for (let col = -1; col < LW / (s * Math.sqrt(3)) + 2; col++) {
          const cx = col * s * Math.sqrt(3) + (row % 2 ? s * Math.sqrt(3) / 2 : 0), cy = row * s * 1.5, f = fEye(cx, cy), a = sm(0.18, 1, f); if (a <= 0.01) continue;
          const hsh = Math.abs(Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453) % 1;
          g.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo']((cx + Math.cos(an) * s) * MS, (cy + Math.sin(an) * s) * MS); } g.closePath();
          g.fillStyle = `rgba(${hsh < 0.5 ? '255,255,255' : '0,0,0'},${0.035 * a})`; g.fill(); g.strokeStyle = `rgba(14,16,12,${0.42 * a})`; g.stroke();
        }
        under = blurred(hexC, 0.6);
      }
      const edge = v => Math.pow(sm(mil ? 0.3 : 0.4, 1, v), 1.6) * (1 - sm(1, 1.06, v));
      if (mil) K = { under, over: frame, out, inner, F, edge };
      else { under.g.drawImage(frame, 0, 0); K = { under, over: null, out, inner, F, edge }; } // 겹눈 고글은 HUD(뇌에 뜸)보다 아래
    } else if (kind === 'contact') { // 아무것도 그리지 않는다. 빛만 따로 (아래 lensGlow)
      K = { under: null, over: null, out: null, inner: null, F: null, edge: null, soft: true };
    }
    return (KIT[kind] = K);
  }
  function kindOf(E) {
    if (!E || E.boss) return null; // 결과 화면(가채점은 기기 화면에)에서도 끼던 안경 그대로 (12-03: 전엔 결과 화면에서 예전 픽셀 테로 돌아갔다)
    const st = hudStage(E), away = E.intro && E.intro.kind === 'water' && E.intro.t > 1.0 && E.intro.t < 3.9;
    if (away || (E.dead && ['used', 'proto', 'mil', 'contact', 'brain', 'chrono', 'stealth', 'hack'].includes(st))) return null; // 안경을 벗었거나 뺏긴 동안은 맨눈
    if (typeof GLASS !== 'undefined' && GLASS.ON && E.gear.lstage === st && E.gear.lshape !== undefined) return E.gear.lshape; // [새 틀 4단계] 갈래마다 안경 모양 (겹눈 고글은 눈 · 스캔 4단계부터)
    return st === 'used' ? 'thick' : st === 'proto' ? 'thin' : st === 'mil' ? 'goggle' : st === 'contact' ? 'contact' : st === 'brain' ? (E.gear.lens >= 9 ? 'compound' : null) : null;
  }
  // ---- 테 밖: 안경 없이 보는 흐린 세상 (3D 화면을 작게 줄였다 키워서) ----
  const S1 = mk(8, 8), S2 = mk(8, 8), S3 = mk(8, 8), TMP = mk(8, 8);
  function blurWorld(b, W, H, K) {
    const wc = document.getElementById('world'); if (!wc || !wc.width || !K.out) return;
    const size = (c, w, h) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.g.imageSmoothingEnabled = true; c.g.clearRect(0, 0, w, h); };
    const w1 = Math.max(8, Math.round(W / 4)), h1 = Math.max(8, Math.round(H / 4)); size(S1, w1, h1); S1.g.drawImage(wc, 0, 0, w1, h1);
    const w2 = Math.max(4, Math.round(w1 / 2)), h2 = Math.max(4, Math.round(h1 / 2)); size(S2, w2, h2); S2.g.drawImage(S1, 0, 0, w2, h2);
    const w3 = Math.max(4, Math.round(w2 / 2)), h3 = Math.max(4, Math.round(h2 / 2)); size(S3, w3, h3); S3.g.drawImage(S2, 0, 0, w3, h3);
    size(TMP, W, H); TMP.g.drawImage(S3, 0, 0, W, H); TMP.g.globalCompositeOperation = 'destination-in'; TMP.g.drawImage(K.out, 0, 0, W, H); TMP.g.globalCompositeOperation = 'source-over';
    b.drawImage(TMP, 0, 0);
  }
  // ---- 가장자리 빛: 화면 끝 대신 그 장비 렌즈의 안쪽 테두리를 따라 (경고·의심 색 그대로) ----
  let CUR = null, IN = false; const GLOW = {}, MINE = new WeakSet(), di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img) { if (arguments.length === 3 && MINE.has(img)) return di.call(this, img, arguments[1], arguments[2], LW, LH); return di.apply(this, arguments); }; // 2배 판을 640×360 자리에
  function glowFor(kind, side, hex) {
    const id = kind + side + hex; if (GLOW[id]) return GLOW[id];
    const K = kit(kind), [r, g, b] = hexRgb(hex);
    const c = paint(K.F, (v, x, y) => { let a = K.edge(v); if (side === 'L') a *= 1 - sm(LW * 0.22, LW * 0.55, x); else if (side === 'R') a *= sm(LW * 0.45, LW * 0.78, x); else if (side === 'T') a *= 1 - sm(LH * 0.22, LH * 0.6, y); return a > 0.004 ? [r, g, b, 255 * Math.min(1, a)] : null; });
    MINE.add(c); return (GLOW[id] = c);
  }
  const SOFTG = {};
  function softGlow(src, id) { // 콘택트렌즈: 화면 끝 빛 그대로, 세기만 절반
    if (SOFTG[id]) return SOFTG[id]; const c = mk(MW, MH); c.g.globalAlpha = 0.5; c.g.drawImage(src, 0, 0, src.width, src.height, 0, 0, MW, MH); MINE.add(c); return (SOFTG[id] = c);
  }
  if (typeof window.lensGlow === 'function') { const lg0 = window.lensGlow; window.lensGlow = function (side, hex) { const K = CUR && kit(CUR); if (!K) return lg0.apply(this, arguments); return K.soft ? softGlow(lg0.apply(this, arguments), side + hex) : glowFor(CUR, side, hex); }; }
  // ---- 지금 픽셀 안경테(중고·시제품)는 이 시안에서 그리지 않는다 ----
  const EMPTY = mk(1, 1);
  if (typeof window.rimFor === 'function') { const rf0 = window.rimFor; window.rimFor = function (key, grow) { return IN && (CUR === 'thick' || CUR === 'thin') ? EMPTY : rf0.apply(this, arguments); }; }
  // ---- 그리기: [3D] → (흐린 세상·렌즈 색·반사) → HUD → 테 → 자막·안내 ----
  function wrap() {
    const dh0 = window.drawExamHud;
    window.drawExamHud = function (k, L, E, now) {
      const kind = kindOf(E), K = kind && kit(kind);
      if (!K) { CUR = null; return dh0.apply(this, arguments); }
      const b = k.b, c = b.canvas, W = c.width, H = c.height;
      CUR = kind; IN = true;
      b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.imageSmoothingEnabled = true;
      blurWorld(b, W, H, K); if (K.under) b.drawImage(K.under, 0, 0, W, H); b.restore();
      let ov = null; const ov0 = window.drawExamOverlays; window.drawExamOverlays = function () { ov = arguments; };
      try { dh0.apply(this, arguments); } finally { window.drawExamOverlays = ov0; IN = false; }
      if (K.over) { b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.imageSmoothingEnabled = true; b.drawImage(K.over, 0, 0, W, H); b.restore(); }
      if (ov) ov0.apply(this, ov);
    };
    window.EYEWEAR = { kit, kindOf };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrap); else setTimeout(wrap, 0); // 다른 시안(?hudholo)보다 바깥에서 감싸게: 스크립트가 다 실린 뒤에
})();
