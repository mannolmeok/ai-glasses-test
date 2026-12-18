// PROTOTYPE - NOT FOR PRODUCTION
// Question: 감독관 눈치를 보며 AI 안경으로 스캔하는 긴장감이, 장비와 시험이 함께 커지는 성장과 맞물려 엔딩까지 재밌나?
// Date: 2026-11-18
// 고시원 방에서 물건에 다가갔을 때의 화면: 노트북의 쇼핑몰 "AI마켓"(신상·안경·AI 기기·AI 모델 구독),
// 벽의 시험 일정표(구간별 시험 접수), 폰(알림·기록·설정). 640x360 도트 층에 그리고, 누를 수 있는 곳을 돌려준다.
// 규칙과 숫자는 game.js, 여기서는 그리기만 한다.
'use strict';

const HUBUI = (() => {
  const SHOP_TABS = [['items', '상품'], ['mine', '내 장비'], ['glass', '안경'], ['model', 'AI 모델']]; // [새 틀 3단계] 상품·내 장비는 items.js 가 그린다. 안경 탭엔 4단계까지 예전 세 줄(안경·보조 장비·위장)
  const GEAR_ICON = { lens: 0, aux: 9, cover: 20 }, ICON_IMG = new Image(); ICON_IMG.src = 'assets/gear-icons.jpg'; const MODEL_IMG = new Image(); MODEL_IMG.src = 'assets/model-icons.jpg'; /* AI 모델 15종 그림 (96px 격자, 4칸씩) */ // 힉스필드로 뽑은 제품 그림 (96px 격자, 8칸씩)
  function gearIcon(k, id, lv, x, y, s) { const n = GEAR_ICON[id] + Math.max(1, lv) - 1; if (GEAR_ICON[id] == null || !ICON_IMG.complete || !ICON_IMG.naturalWidth) return false; k.b.drawImage(ICON_IMG, (n % 8) * 96, Math.floor(n / 8) * 96, 96, 96, x, y, s, s); return true; }
  const PHONE_TABS = [['news', '알림'], ['log', '기록'], ['set', '설정']];
  let btns = [], hover = null;
  const inR = (b, p) => p && p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h;
  function btn(k, x, y, w, h, label, key, o = {}) { // 누르는 칸 하나
    const hot = !o.off && inR({ x, y, w, h }, hover), col = o.col || PAL.hud;
    k.R(x, y, w, h, o.off ? '#1a1820' : o.on ? col : hot ? '#17505a' : (o.bg || '#0f3238'));
    k.frame(x, y, w, h, o.off ? '#3a3548' : hot ? PAL.white : col, 1);
    let size = o.size || 11; while (k.TW(label, size, 800) > w - 6 && size > 8) size--;
    k.T(label, x + w / 2, y + h / 2, size, o.off ? '#6d6880' : o.on ? PAL.dark : (o.fg || '#dcfdff'), 'center', 800);
    if (!o.off && key) btns.push({ x, y, w, h, key });
  }
  function crText(k, x, y, n, size, col, align = 'right') { // [새 틀 2단계] 크레딧: 동전 그림 + 숫자
    const s = String(Math.round(n)), tw = k.TW(s, size, 800), r = size * 0.45, w = tw + r * 2 + 4, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    drawCoin(k.b, x0 + r, y, r, false); k.T(s, x0 + r * 2 + 4, y, size, col, 'left', 800); return w; }
  function fitText(k, str, maxW, size, min = 8) { while (k.TW(str, size, 700) > maxW && size > min) size--; return size; }
  function wrap(k, str, maxW, size) {
    const out = []; let cur = '';
    for (const w of String(str).split(' ')) { const t = cur ? cur + ' ' + w : w; if (k.TW(t, size, 700) <= maxW || !cur) cur = t; else { out.push(cur); cur = w; } }
    if (cur) out.push(cur); return out;
  }

  // ---- 노트북: 3D 화면 표면에 직접 그린다 (400x240, 큰 글자, 한 화면에 상품 2개) ----
  const LW = 400, LH = 240;
  function lapHead(k, title, col, bg) { k.R(0, 0, LW, 26, bg); k.T(title, 10, 13, 15, col, 'left', 800); crText(k, LW - 8, 13, STATE.shown, 14, PAL.gold); }
  function lapFoot(k, hv, backLabel, bg, pages, pkey) {
    k.R(0, LH - 28, LW, 28, bg);
    const out = deskOpen(); // 품절·협박 사건 전에는 바탕화면이 없는 것처럼: 뒤로 = 방으로
    btn(k, 6, LH - 24, 92, 20, out ? backLabel : '< 방으로', 'back', { bg: '#1d2433', col: '#4a5a6a', fg: '#ffffff', size: 12 });
    if (out && !G.flags.deskSeen && Math.floor(now * 2) % 2 === 0) k.disc(96, LH - 23, 5, '#e8453e'); // 바탕화면에 새 소식: 빨간 점이 깜빡인다
    if (pages > 1) { const pg = hv.page;
      btn(k, LW / 2 - 62, LH - 24, 34, 20, '<', pg > 0 ? pkey + ':-1' : null, { off: pg <= 0, bg: '#1d2433', col: '#4a5a6a', fg: '#ffffff', size: 13 });
      k.T(`${pg + 1} / ${pages}`, LW / 2, LH - 14, 12, '#5a6474', 'center', 800);
      btn(k, LW / 2 + 28, LH - 24, 34, 20, '>', pg < pages - 1 ? pkey + ':1' : null, { off: pg >= pages - 1, bg: '#1d2433', col: '#4a5a6a', fg: '#ffffff', size: 13 }); }
    const n = hv.order.length; if (n && !(hv.app === 'shop' && hv.tab === 'items')) k.T(`주문 ${n}건 · 방에 택배 옴`, LW - 8, LH - 14, 11, '#c0392b', 'right', 800);
  }
  function drawDesk(k, hv, now) {
    const { R, T } = k, C = PAL;
    for (let i = 0; i < 8; i++) R(0, i * 30, LW, 30, ['#16324a', '#183a52', '#1a425a', '#1c4a60', '#1e5266', '#205a6a', '#22626c', '#24686c'][i]);
    T('내 노트북', 10, 13, 12, '#c9e6f0', 'left', 700); crText(k, LW - 8, 13, STATE.shown, 14, C.gold);
    const icon = (ix, label, key, col, glyph, badge) => {
      const iy = 54, hot = inR({ x: ix, y: iy, w: 120, h: 126 }, hover);
      if (hot) { k.b.globalAlpha = 0.25; R(ix, iy, 120, 126, '#ffffff'); k.b.globalAlpha = 1; }
      R(ix + 24, iy + 8, 72, 72, C.dark); R(ix + 27, iy + 11, 66, 66, col); glyph(ix + 60, iy + 44);
      T(label, ix + 60, iy + 102, 16, C.white, 'center', 800);
      if (badge) { k.disc(ix + 94, iy + 12, 11, '#e8453e'); T(String(badge), ix + 94, iy + 12, 13, C.white, 'center', 800); }
      btns.push({ x: ix, y: iy, w: 120, h: 126, key });
    };
    const tgBadge = G.black || (G.flags.sold && soldOut(gearDef('lens'))) || helperPending() || GLASS.badge() ? 1 : 0; // [새 틀 4단계] 브로커: 첫 연락 · 안경 고르기
    icon(60, 'AI마켓', 'app:shop', '#0f1722', (cx, cy) => T('AI', cx, cy, 30, C.hud, 'center', 800), shopNewCount());
    icon(220, '텔레그램', 'app:tg', '#2aa3e0', (cx, cy) => k.poly([[cx - 22, cy], [cx + 22, cy - 18], [cx + 11, cy + 19], [cx - 3, cy + 7]], '#ffffff'), tgBadge);
    lapFoot(k, hv, '< 방으로', '#0d1f2c', 1);
  }
  function drawTg(k, hv, now) {
    const { R, T } = k, C = PAL;
    R(0, 0, LW, LH, '#0e1621'); lapHead(k, '텔레그램', '#5eb5f7', '#17212b');
    const want = G.flags.sold && soldOut(gearDef('lens')), done = !!G.flags.cam, bl = G.black;
    let by = 34;
    const bubble = (text, mine) => { const ls = wrap(k, text, 250, 12), bw = Math.max(...ls.map(l => k.TW(l, 12, 700))) + 16, bh = ls.length * 15 + 8, bx = mine ? LW - 10 - bw : 10;
      R(bx, by, bw, bh, mine ? '#2b5278' : '#182533'); ls.forEach((l, i) => T(l, bx + 8, by + 12 + i * 15, 12, C.white, 'left', 700)); by += bh + 5; };
    const hp = helperPending(), hl = helperLast(), hh = hp || (!want ? hl : null);
    if (!bl && GLASS.ON && (GLASS.pending() || (!hp && GLASS.meetDue() && (!G.flags.camBuy || !hl))) && GLASS.drawTg(k, { bubble, LW, LH, now, setBy: v => { by = v; }, getBy: () => by, wrap: (t, w, z) => wrap(k, t, w, z), btn: (x, y, w, h, l, key, o) => btn(k, x, y, w, h, l, key, o), push: r => btns.push(r), hot: (x, y, w, h) => inR({ x, y, w, h }, hover) })) { lapFoot(k, hv, '< 바탕화면', '#17212b', 1); return; } // [새 틀 4단계] 브로커: 안경 갈래 고르기 · 초소형 카메라
    if (!bl && hh && !(want && !hp)) { // 의문의 조력자: 정해진 시험 앞에서 먼저 연락한다
      T('의문의 조력자', 12, by - 2, 10, '#5eb5f7', 'left', 800); by += 10;
      const cost = helperCost(hh), has = tgHas(hh.id); (has && hh.dl ? [] : hh.lines.slice(has ? -1 : -3)).forEach(([t, mine]) => bubble(t, mine)); // dl(시안): 받은 뒤 대화는 아래에서 따로 그린다
      if (has && hh.dl) { const d = STATE.tgDl && STATE.tgDl.id === hh.id ? STATE.tgDl.t : 99, f = hh.dl, A = TG_DL; // 시안: 송금하면 파일이 오고(받는 중) → 안경에 설치(단계) → 끝 인사. 연출이 끝나면 그대로 남는다
        if (d < A.arrive) { hh.lines.slice(-1).forEach(([t, mine]) => bubble(t, mine)); bubble('부탁해요', true); }
        else { bubble('부탁해요', true); const p = Math.max(0, Math.min(1, (d - A.arrive) / (A.got - A.arrive))), got = d >= A.got, bw = 236, bh = 40, bx = 10, y = by; // 파일 말풍선
          R(bx, y, bw, bh, '#182533'); R(bx + 8, y + 7, 26, 26, got ? '#2f9e6e' : '#2b5278'); const ix = bx + 21, iy = y + 20;
          if (got) k.poly([[ix - 7, iy], [ix - 3, iy + 5], [ix + 7, iy - 5], [ix + 5, iy - 7], [ix - 3, iy + 1], [ix - 5, iy - 2]], '#ffffff'); else { R(ix - 1.5, iy - 8, 3, 9, '#ffffff'); k.poly([[ix - 6, iy], [ix + 6, iy], [ix, iy + 7]], '#ffffff'); }
          T(f.file, bx + 42, y + 13, 11, '#ffffff', 'left', 800); T(got ? `${f.mb}MB · 받음` : `받는 중 ${Math.round(p * 100)}% · ${(f.mb * p).toFixed(1)} / ${f.mb}MB`, bx + 42, y + 26, 9, got ? '#8fd8a8' : '#8aa4bc', 'left', 700);
          R(bx + 42, y + 33, bw - 52, 3, '#2b3a4a'); R(bx + 42, y + 33, (bw - 52) * p, 3, got ? '#2f9e6e' : '#5eb5f7'); by += bh + 5;
          if (got) { const q = Math.max(0, Math.min(1, (d - A.got) / (A.inst - A.got))), done = d >= A.inst, cw = 264, ch = done ? 22 : 40, cx = (LW - cw) / 2, cy = by; // 안경 설치 카드
            R(cx, cy, cw, ch, done ? '#123024' : '#10222f'); k.frame(cx, cy, cw, ch, done ? '#2f9e6e' : '#3f6e8c', 1); const gx = cx + 18, gy = cy + (done ? 11 : 14);
            k.ring(gx - 5, gy, 4, done ? '#8fd8a8' : '#9fc4e0'); k.ring(gx + 5, gy, 4, done ? '#8fd8a8' : '#9fc4e0'); R(gx - 1, gy - 1, 2, 1, done ? '#8fd8a8' : '#9fc4e0');
            if (done) T(`안경에 설치 완료 · ${hh.name}`, cx + 32, cy + 11.5, 10, '#8fd8a8', 'left', 800);
            else { const si = Math.min(f.steps.length - 1, Math.floor(q * f.steps.length)); T(f.title, cx + 32, cy + 13, 10, '#ffffff', 'left', 800); T(`${f.steps[si]}${'.'.repeat(1 + Math.floor(d * 3) % 3)}`, cx + 32, cy + 27, 9, '#9fc4e0', 'left', 700); T(`${Math.round(q * 100)}%`, cx + cw - 8, cy + 13, 9, '#9fc4e0', 'right', 800);
              R(cx + 32, cy + 34, cw - 40, 2, '#2b3a4a'); R(cx + 32, cy + 34, (cw - 40) * q, 2, '#5eb5f7'); }
            by += ch + 5; if (done) { bubble(hh.done, false); if (d >= A.end) T(`받은 것: ${hh.name} · ${hh.effect}`, 12, LH - 50, 10, '#8fd8a8', 'left', 800); } } } }
      else if (has) { bubble('부탁해요', true); bubble(hh.done, false); T(`받은 것: ${hh.name} · ${hh.effect}`, 12, LH - 50, 10, '#8fd8a8', 'left', 800); }
      else { T(`${hh.name} · ${hh.effect}`, 12, LH - 78, 10, '#9fc4e0', 'left', 800); T(hh.need ? '이게 없으면 다음 시험을 볼 수 없다' : '없어도 시험은 볼 수 있다', 12, LH - 49, 9, hh.need ? '#ffb0b0' : '#8a9aa8', 'left', 700);
        btn(k, LW - 10 - 220, LH - 62, 220, 26, '부탁하기 · 받기', 'tgbuy:' + hh.id, { bg: '#2b5278', col: '#5eb5f7', fg: '#ffffff', size: 13 }); } // [새 틀 2단계] 조력자 물건은 공짜
      lapFoot(k, hv, '< 바탕화면', '#17212b', 1); return;
    }
    if (!want && !done && !bl) { T('새 대화가 없습니다', LW / 2, 100, 15, '#6d7f8f', 'center', 800); T('모르는 사람의 메시지는 조심하세요', LW / 2, 124, 11, '#4a5a6a', 'center', 700); }
    else if (bl) { // 다시 연락 온 브로커: 입막음비를 내거나, 제보당하거나
      bubble('사장님 오랜만. TV 보셨어요? 빨간 불이 두 개던데', false);
      bubble(`${crWon(bl.amount)} 보내면 하나 꺼 드림. 안 보내면 제보합니다`, false);
      const ok = G.cr >= bl.amount;
      if (!ok) T('모자라면 AI마켓에서 장비를 팔 수 있다 (산 값 -1)', LW / 2, 144, 10, '#8fb8d8', 'center', 700);
      if (bl.seen) T('다음 시험이 끝날 때까지 답이 없으면 제보한다', LW / 2, 160, 11, PAL.warn, 'center', 800);
      btn(k, 10, LH - 62, 150, 26, '무시 (제보당함)', 'refuse', { bg: '#2a1218', col: PAL.bad, fg: '#ffd6da', size: 12 });
      btn(k, LW - 10 - 210, LH - 62, 210, 26, ok ? `송금 · 크레딧 ${bl.amount}` : `크레딧 ${bl.amount - G.cr} 모자람`, ok ? 'hush' : null, { off: !ok, bg: '#2b5278', col: '#5eb5f7', fg: '#ffffff', size: 13 });
    } else {
      bubble('초소형 카메라 찾으시죠? 한국은 다 품절이라던데', false);
      bubble('재고 있어요?', true);
      bubble(`해외 창고에 딱 남았음. 값은 좀 올랐어요. ${crWon(brokerCost())}, 선입금`, false);
      if (done) { bubble('입금했어요', true); bubble('확인. 택배 보냄. 우린 모르는 사이', false); }
      else { const ok = G.cr >= brokerCost(); btn(k, LW - 10 - 220, LH - 62, 220, 26, ok ? `입금하기 · 크레딧 ${brokerCost()}` : `크레딧 ${brokerCost() - G.cr} 모자람`, ok ? 'broker' : null, { off: !ok, bg: '#2b5278', col: '#5eb5f7', fg: '#ffffff', size: 13 }); }
    }
    lapFoot(k, hv, '< 바탕화면', '#17212b', 1);
  }
  function drawShop(k, hv, now) {
    const { R, T } = k, C = PAL;
    R(0, 0, LW, LH, '#f3f4f7'); lapHead(k, 'AI마켓', C.hud, '#0f1722');
    const fresh = shopNewCount(), tw = Math.floor((LW - 12) / 4);
    SHOP_TABS.forEach(([key, name], i) => {
      const dot = key === 'items' ? ITEMS.fresh() : key === 'glass' ? (GLASS.ON ? GLASS.pending() : !!(G.fresh.lens || G.fresh.aux || G.fresh.cover)) : key === 'model' ? !!G.fresh.model : false, on = hv.tab === key, bx = 6 + i * tw, label = name + (dot ? ' ●' : '');
      R(bx, 30, tw - 4, 22, on ? '#ffffff' : '#dfe3ea'); if (on) R(bx, 30, tw - 4, 3, '#e8453e');
      T(label, bx + (tw - 4) / 2, 42, 13, on ? '#1d2433' : '#5a6474', 'center', 800);
      btns.push({ x: bx, y: 30, w: tw - 4, h: 22, key: 'tab:' + key });
    });
    if (hv.tab === 'items' || hv.tab === 'mine') { const pages = ITEMS.drawCards(k, hv, now, btns, hover, LW, LH); lapFoot(k, hv, '< 바탕화면', '#e3e6ec', pages, 'page'); ITEMS.drawShopOver(k, hv, now, btns, hover, LW, LH); return; }
    if (hv.tab === 'glass' && GLASS.ON) { GLASS.drawTab(k, { LW, LH, push: r => btns.push(r), hot: (x, y, w, h) => inR({ x, y, w, h }, hover) }); lapFoot(k, hv, '< 바탕화면', '#e3e6ec', 1); return; } // [새 틀 4단계] 안경은 사지 않고 브로커에게서 고른다: 지금 안경과 갈래 표
    const list = hv.tab === 'glass' ? [].concat(...['glass', 'aux', 'cover'].map(g => shopItems(g).slice(0, 2))) : shopItems(hv.tab), per = 2, pages = Math.max(1, Math.ceil(list.length / per)); hv.page = Math.max(0, Math.min(pages - 1, hv.page));
    const items = list.slice(hv.page * per, hv.page * per + per), top = 58, cw = 190, ch = 150;
    if (!list.length) { T(hv.tab === 'new' ? '새로 들어온 상품이 없어요' : '아직 입고된 상품이 없어요', LW / 2, 120, 15, '#5a6474', 'center', 800); T('시험에 처음 합격하면 신상이 들어와요', LW / 2, 144, 11, '#8a94a4', 'center', 700); }
    items.forEach((it, i) => {
      const cx = 6 + i * (cw + 8), cy = top, isModel = !!it.m;
      let id, name, sub, eff, isNew, label, key, off, state = '', iconLv = 0, sell = false;
      if (isModel) {
        const m = it.m, cur = G.gear.model === it.i, owned = G.gear.model > it.i, next = G.gear.model + 1 === it.i, need = modelNeed(it.i), have = G.data || 0, ok = have >= need; // [새 틀 2단계] 스캔해서 모은 데이터로 학습
        id = 'model'; name = m.name; sub = cur || owned ? `지능 ${it.i + 1}단계 · ${m.note}` : `학습 데이터 ${Math.min(have, need)} / ${need} · ${m.note}`; eff = `지금 시험 AI 정답률 ${Math.round(aiAccuracyAt(CONFIG.tiers[nextTierIndex()], it.i) * 100)}%`; isNew = it.fresh; if (isNew) markShown('model');
        if (cur) { label = '사용 중'; off = true; } else if (owned) { label = '이전 모델'; off = true; } else if (!next) { label = '앞 모델부터 학습'; off = true; } else { label = ok ? '학습하기' : `데이터 ${need - have}개 더 필요`; key = ok ? 'model' : null; off = !ok; }
      } else {
        const d = it.cur || it, lv = G.gear[d.id], cap = gearCap(d), count = d.kind === 'count', maxed = lv >= cap, cost = gearCost(d.id), ok = !maxed && G.cr >= cost, so = soldOut(d), gone = so && G.flags.sold;
        if (it.cur) { const sl = it.lv || lv, sv = sl === lv ? sellValue(d.id) : 0, arm = sv > 0 && STATE.sellArm && STATE.sellArm.id === d.id && now - STATE.sellArm.t <= 3; id = d.id; name = gearName(d.id, sl); sub = `${d.name} · ${sl} / ${gearMax(d)}단계`; eff = GEAR_TEXT[d.id](sl); iconLv = sl;
          if (sv > 0) { label = arm ? `한 번 더 누르면 팔아요 · +${sv}` : `장착 중 · 팔기 크레딧 +${sv}`; key = 'sell:' + d.id; off = false; sell = true; } else { label = sl === lv ? '장착 중' : '보유 · 지난 제품'; off = true; } } else {
        id = d.id; iconLv = maxed ? lv : lv + 1; name = count ? botName(lv + 1) : maxed ? gearName(d.id, lv) : gearName(d.id, lv + 1); sub = count ? `${d.name} · 지금 ${lv}명` : `${d.name} · ${lv ? '지금 ' + gearName(d.id, lv) : '아직 없음'}`;
        eff = GEAR_TEXT[d.id](maxed ? lv : lv + 1); isNew = !!G.fresh[d.id]; if (isNew) markShown(d.id);
        if (so) state = gone ? '품절' : '남은 재고 1개';
        if (gone) { label = '품절 · 재입고 미정'; off = true; } else if (maxed) { const sv = sellValue(d.id), arm = sv > 0 && STATE.sellArm && STATE.sellArm.id === d.id && now - STATE.sellArm.t <= 3; // 다 산 줄: 장착한 것을 팔 수도 있다
          if (sv > 0) { label = arm ? `한 번 더 누르면 팔아요 · +${sv}` : `${cap >= gearMax(d) ? '최고 사양' : '최신 제품'} 장착 중 · 팔기 +${sv}`; key = 'sell:' + d.id; off = false; sell = true; } else { label = cap >= gearMax(d) ? '최고 사양 장착 중' : '다음 제품은 아직 입고 전'; off = true; } } else { label = ok ? `구매 · 크레딧 ${cost}` : `크레딧 ${cost - G.cr} 모자람`; key = ok ? 'buy:' + d.id : null; off = !ok; } }
      }
      R(cx, cy, cw, ch, '#ffffff'); k.frame(cx, cy, cw, ch, off ? '#d0d5de' : '#2a8f9a', 2);
      R(cx + 8, cy + 8, 46, 46, '#eef1f6'); if (isModel && MODEL_IMG.complete && MODEL_IMG.naturalWidth) k.b.drawImage(MODEL_IMG, (it.i % 4) * 96, Math.floor(it.i / 4) * 96, 96, 96, cx + 8, cy + 8, 46, 46); else if (!gearIcon(k, id, iconLv, cx + 8, cy + 8, 46)) drawGear(k, id, cx + 31, cy + 31, 38, id === 'lens' ? Math.max(1, Math.min(G.gear.lens + 1, gearCap(gearDef('lens')))) : 3); /* 촬영·표시 장비는 카드에 적힌 단계의 그림 */
      if (isNew) { R(cx + cw - 42, cy + 4, 38, 14, '#e8453e'); T('NEW', cx + cw - 23, cy + 11, 10, C.white, 'center', 800); }
      // 이름은 그림 오른쪽에 크게, 구분선 아래 효과는 검은 글씨로 또렷하게, 지금 가진 것은 맨 아래 작게
      const nl = wrap(k, name, cw - 70, 15).slice(0, 2); nl.forEach((ln, j) => T(ln, cx + 62, cy + (nl.length > 1 ? 24 : 32) + j * 18, 15, '#12161f', 'left', 800));
      if (state) { const sw2 = k.TW(state, 10, 800) + 10; R(cx + 8, cy + 58, sw2, 14, state === '품절' ? '#5a6474' : '#e8453e'); T(state, cx + 8 + sw2 / 2, cy + 65, 10, C.white, 'center', 800); }
      R(cx + 8, cy + 60 + (state ? 16 : 0), cw - 16, 1, '#dfe3ea');
      const ty = cy + 74 + (state ? 16 : 0);
      { const room = (cy + ch - 46) - (ty - 7); let fs = 12, lh = 15, ls = wrap(k, eff, cw - 16, fs); if (ls.length * lh > room) { fs = 10; lh = 12; ls = wrap(k, eff, cw - 16, fs); } // 효과 설명이 잘리지 않게: 안 들어가면 글자를 줄여 한 줄 더
        ls.slice(0, Math.max(1, Math.floor(room / lh))).forEach((ln, j) => T(ln, cx + 8, ty - (fs < 12 ? 1 : 0) + j * lh, fs, '#12161f', 'left', 700)); }
      T(sub, cx + 8, cy + ch - 40, fitText(k, sub, cw - 16, 10, 8), '#7a8494', 'left', 700);
      btn(k, cx + 6, cy + ch - 30, cw - 12, 24, label, key, sell ? { bg: '#46505e', col: '#46505e', fg: '#ffffff', size: 12 } : { off, bg: '#e8453e', col: '#e8453e', fg: '#ffffff', size: 13 });
    });
    lapFoot(k, hv, '< 바탕화면', '#e3e6ec', pages, 'page');
  }
  function laptop(k, hv, now, hoverXY) { // 노트북 화면 한 장을 그리고 누를 수 있는 칸을 돌려준다 (화면 좌표 400x240)
    btns = []; hover = hoverXY;
    (hv.app === 'shop' ? drawShop : hv.app === 'tg' ? drawTg : drawDesk)(k, hv, now);
    const b = k.b; b.globalAlpha = 0.06; b.fillStyle = '#000000'; for (let y = 0; y < LH; y += 2) b.fillRect(0, y, LW, 0.5); // 주사선
    b.globalAlpha = 0.05; b.fillStyle = '#ffffff'; b.fillRect(0, ((now * 30) % (LH + 60)) - 30, LW, 18); b.globalAlpha = 1;
    if (STATE.note) { // 품절 같은 알림은 화면 안의 창으로 뜬다
      const w = 230, h = 104, x = (LW - w) / 2, y = (LH - h) / 2 - 6; b.globalAlpha = 0.45; k.R(0, 0, LW, LH, '#000000'); b.globalAlpha = 1;
      k.R(x + 3, y + 4, w, h, 'rgba(0,0,0,0.35)'); k.R(x, y, w, h, '#f4f5f7'); k.frame(x, y, w, h, '#8a93a3', 1); k.R(x, y, w, 22, '#dfe3ea'); k.T('AI마켓 안내', x + 10, y + 11, 12, '#3a4252', 'left', 800); k.T('×', x + w - 12, y + 11, 13, '#6a7282', 'center', 800);
      k.T(STATE.note.text, LW / 2, y + (STATE.note.sub ? 40 : 47), fitText(k, STATE.note.text, w - 24, 15, 10), '#1d2433', 'center', 800);
      if (STATE.note.sub) k.T(STATE.note.sub, LW / 2, y + 57, fitText(k, STATE.note.sub, w - 20, 10, 8), '#5a6474', 'center', 700);
      btn(k, LW / 2 - 40, y + h - 34, 80, 24, '확인', 'noteok', { bg: '#1d2433', col: '#1d2433', fg: '#ffffff', size: 13 });
    }
    if (hover) { const [mx, my] = hover; k.poly([[mx, my], [mx, my + 13], [mx + 4, my + 10], [mx + 10, my + 10]], '#101018'); k.poly([[mx + 1, my + 2], [mx + 1, my + 10], [mx + 3, my + 8], [mx + 7, my + 8]], '#ffffff'); }
    return btns;
  }

  // ---- 벽: 시험 일정표 ----
  // ---- 벽의 시험 일정표: 벽에 걸린 판 위에 직접 그린다 (400x267, 한 장에 시험 3개) ----
  const BW = 400, BH = 267;
  function pager(k, cx, y, page, pages, key, o) { // < 1 / 3 >  (o.gap: 두 자리 쪽수면 단추 사이를 넓힌다)
    const g = o.gap || 0;
    btn(k, cx - 52 - g, y, 28, 20, '<', page > 0 ? key + ':-1' : null, Object.assign({ off: page <= 0, size: 13 }, o));
    k.T(`${page + 1} / ${pages}`, cx, y + 10, 12, o.ink, 'center', 800);
    btn(k, cx + 24 + g, y, 28, 20, '>', page < pages - 1 ? key + ':1' : null, Object.assign({ off: page >= pages - 1, size: 13 }, o));
  }
  function drawBoard(k, hv, now) {
    const { R, T } = k, C = PAL, w = BW, h = BH;
    R(0, 0, w, h, '#c79a62'); k.b.globalAlpha = 0.5; for (let i = 0; i < 90; i++) R((i * 37) % w, (i * 23) % h, 2, 2, '#b98a54'); k.b.globalAlpha = 1;
    R(8, 8, w - 16, h - 16, '#fbf9f1');
    const maxAct = CONFIG.tiers[G.unlocked - 1].act; hv.act = Math.max(1, Math.min(maxAct, hv.act || maxAct));
    R(8, 8, w - 16, 28, '#d9473f'); T(`${CONFIG.acts[hv.act - 1]} 시험 일정표`, 28, 22, 16, C.white, 'left', 800);
    if (maxAct > 1) for (let a = 1; a <= maxAct; a++) btn(k, w - 26 - (maxAct - a + 1) * 50, 12, 46, 20, CONFIG.acts[a - 1], 'act:' + a, { on: a === hv.act, bg: '#8a2a24', col: '#ffffff', fg: '#ffffff', size: 12 });
    const rows = CONFIG.tiers.map((t, i) => ({ t, i })).filter(o => o.t.act === hv.act && o.i <= G.unlocked);
    const top = 41, rh = 63, per = 3, pages = Math.max(1, Math.ceil(rows.length / per));
    if (hv.bpage == null) hv.bpage = Math.floor(rows.findIndex(o => o.i === nextTierIndex()) / per); // 처음엔 다음 시험이 있는 쪽
    hv.bpage = Math.max(0, Math.min(pages - 1, hv.bpage < 0 ? 0 : hv.bpage));
    const nt = nextTierIndex();
    rows.slice(hv.bpage * per, hv.bpage * per + per).forEach(({ t, i }, n) => {
      const ry = top + n * rh, locked = i > G.unlocked - 1, bw = 112, bx = w - 18 - bw, tw = bx - 54;
      R(13, ry, w - 26, rh - 5, i === nt ? '#fff3c8' : '#f1ede0'); k.frame(13, ry, w - 26, rh - 5, i === nt ? '#d9a02a' : '#d8d2c0', 1);
      R(19, ry + 7, 22, 18, '#2b5f8a'); T(String(i + 1), 30, ry + 16, 12, C.white, 'center', 800);
      if (locked) { T('? ? ?', 48, ry + 17, 15, '#8a8676', 'left', 800); T('앞 시험에 합격하면 공개', 48, ry + 38, 12, '#a09a88', 'left', 700); return; }
      const name = t.name + (t.boss ? ' [보스]' : ''), crowned = new URLSearchParams(location.search).get('crown') && G.best[i] >= 100, nfs = fitText(k, name, tw - (crowned ? 20 : 0), 15, 11); T(name, 48, ry + 16, nfs, '#2a2838', 'left', 800);
      if (crowned) drawCrown(k.b, 48 + k.TW(name, nfs, 800) + 5, ry + 9, 15, '#e0a823', '#8a6410'); // 시안: 만점 상금을 이미 받은 시험은 이름 옆에 왕관
      const mech = [...t.mech.filter(m => m !== 'tutorial').map(m => m === 'idcheck' && t.check === 'calc' ? MECH_NAME.calc : MECH_NAME[m]), ...t.sec.map(s => s === 'pulse' && t.pulse ? SEC_NAME[t.pulse] : SEC_NAME[s])].filter(Boolean); // 이름 없는 장치는 '유의:' 줄에서 뺀다 (쉼표만 남지 않게)
      const info = `${t.subject} · ${t.qn * (t.parts ? t.parts.length : 1)}문항`; T(info, 48, ry + 33, fitText(k, info, tw, 12, 9), '#6c6a80', 'left', 700);
      const st = G.stars[i] || 0, warn = mech.length ? `유의: ${mech.join(', ')}` : '눌러서 미션 보기';
      T(warn, 48, ry + 48, fitText(k, warn, tw, 12, 9), mech.length ? '#a04a1a' : '#6c6a80', 'left', 700);
      btns.push({ x: 13, y: ry, w: bx - 20, h: rh - 5, key: 'bsel:' + i }); // [새 틀 2단계] 줄을 누르면 이 시험의 별 셋(합격·미션 둘)을 본다
      btn(k, bx, ry + 6, bw, 28, G.cleared[i] ? '재응시 접수' : '응시 접수', 'exam:' + i, { bg: '#2b5f8a', col: '#2b5f8a', fg: '#ffffff', size: 13 });
      drawStars(k.b, bx + bw - 40, ry + 46, 6.5, st, st, 17);
      if (G.cleared[i]) { k.b.save(); k.b.translate(bx - 26, ry + 20); k.b.rotate(-0.12); k.frame(-24, -11, 48, 22, '#d0282a', 2); T('합격', 0, 0, 13, '#d0282a', 'center', 800); k.b.restore(); }
    });
    const dk = { bg: '#2a2838', col: '#2a2838', fg: '#ffffff', ink: '#2a2838' };
    btn(k, 14, h - 34, 84, 22, '< 방으로', 'back', Object.assign({ size: 12 }, dk));
    if (pages > 1) pager(k, w / 2, h - 33, hv.bpage, pages, 'bpage', dk);
    T(`합격 기준 ${Math.round((tune.pass_mark + (typeof BOON !== 'undefined' ? BOON.passAdd() : 0)) * 100)}점`, w - 16, h - 23, 11, '#6c6a80', 'right', 700);
    paperFx(k, { x: 0, y: 0, w, h });
    if (hv.bsel != null && CONFIG.tiers[hv.bsel] && hv.bsel <= G.unlocked - 1) { // [새 틀 2단계] 시험 하나의 별 셋: 합격 · 미션 · 미션 (t106: 조심·모험 이름 뺌). 처음 딸 때만 크레딧 1
      const i = hv.bsel, t = CONFIG.tiers[i], st = G.stars[i] || 0, ms = typeof missionsOf === 'function' ? missionsOf(i) : ((CONFIG.missions && CONFIG.missions[t.id]) || []), x0 = 30, y0 = 40, w0 = w - 60, h0 = 186; btns.length = 0;
      k.b.globalAlpha = 0.45; R(0, 0, w, h, '#000000'); k.b.globalAlpha = 1;
      R(x0 + 3, y0 + 4, w0, h0, 'rgba(0,0,0,0.3)'); R(x0, y0, w0, h0, '#fbf9f1'); k.frame(x0, y0, w0, h0, '#2a2838', 2); R(x0, y0, w0, 26, '#2b5f8a');
      T(`${i + 1}. ${t.name}`, x0 + 10, y0 + 13, fitText(k, `${i + 1}. ${t.name}`, w0 - 70, 14, 10), C.white, 'left', 800); drawStars(k.b, x0 + w0 - 46, y0 + 13, 6, st, st, 15);
      T(`${t.subject} · ${t.qn * (t.parts ? t.parts.length : 1)}문항 · 별 하나 = 크레딧 1`, x0 + 10, y0 + 38, 10, '#6c6a80', 'left', 700);
      [['합격하기', '합격'], ...ms.map((m, j) => [m[2], typeof MS_OLD !== 'undefined' && MS_OLD ? (j ? '모험' : '조심') : '미션'])].forEach(([text, tag], j) => { const y = y0 + 58 + j * 30, on = !!(st & (1 << j)), hid = j > 0 && typeof msOpen === 'function' && !msOpen(i, j - 1); // [t105 미션 공개] 아직 안 풀린 미션은 ? ? ?
        R(x0 + 8, y - 12, w0 - 16, 25, on ? '#fff3c8' : '#f1ede0'); drawStar(k.b, x0 + 22, y + 0.5, 7, on ? '#e0a823' : null, on ? '#8a6410' : '#a09a88');
        T(tag, x0 + 36, y, 9, '#8a8676', 'left', 800); if (hid) T('? ? ?', x0 + 66, y, 12, '#8a8676', 'left', 800); else T(text, x0 + 66, y, fitText(k, text, w0 - 140, 12, 9), '#2a2838', 'left', 800);
        if (hid) T(j === 1 ? '합격하면 공개' : typeof MS_OLD !== 'undefined' && MS_OLD ? '조심 미션을 깨면 공개' : '앞 미션을 깨면 공개', x0 + w0 - 14, y, 10, '#a09a88', 'right', 700); else T(on ? '받음' : '크레딧 1', x0 + w0 - 14, y, 11, on ? '#2f8a3a' : '#a06a10', 'right', 800); });
      T('미션은 합격해야 인정', x0 + 10, y0 + h0 - 22, 10, '#8a8676', 'left', 700);
      btn(k, x0 + w0 - 126, y0 + h0 - 34, 116, 26, G.cleared[i] ? '재응시 접수' : '응시 접수', 'exam:' + i, { bg: '#2b5f8a', col: '#2b5f8a', fg: '#ffffff', size: 13 });
      btn(k, x0 + w0 - 196, y0 + h0 - 34, 62, 26, '닫기', 'bsel:x', { bg: '#2a2838', col: '#2a2838', fg: '#ffffff', size: 12 });
      btns.push({ x: 0, y: 0, w, h, key: 'bsel:x' }); // 카드 밖을 누르면 닫는다
    }
  }

  // ---- 폰: 집어 든 폰의 화면에 직접 그린다 (168x270). 알림 · 기록 · 설정 ----
  const PW = 168, PH = 270;
  function drawPhone(k, hv, now) {
    const { R, T } = k, C = PAL, w = PW, h = PH;
    if (hv.tip) return drawTip(k, hv.tip.t);
    R(0, 0, w, h, '#10131c');
    R(0, 0, w, 20, '#0a0c12'); T(fmtRun(runSecs()), 7, 10.5, 11, C.hud, 'left', 800); crText(k, w - 7, 10.5, STATE.shown, 12, C.gold);
    const tw = w / 3, unread = phoneUnread(), ty = h - 48, lt = { bg: '#1c2230', col: '#4a5a6a', fg: '#ffffff', ink: '#8fa0b8' };
    PHONE_TABS.forEach(([key, name], i) => {
      const on = hv.ptab === key, bx = i * tw;
      R(bx, ty, tw, 26, on ? '#1c2230' : '#0a0c12'); if (on) R(bx, ty, tw, 2, C.hud);
      T(key === 'news' && unread ? `${name} ${unread}` : name, bx + tw / 2, ty + 14, 12, on ? C.white : '#8fa0b8', 'center', 800);
      btns.push({ x: bx, y: ty, w: tw, h: 26, key: 'ptab:' + key });
    });
    btn(k, 5, h - 20, w - 10, 17, '< 방으로', 'back', Object.assign({ size: 11 }, lt));
    const top = 24, bottom = ty - 2;
    if (hv.ptab === 'news') {
      const per = 2, list = G.news.slice().reverse(), pages = Math.max(1, Math.ceil(list.length / per)); hv.npage = Math.max(0, Math.min(pages - 1, hv.npage || 0));
      if (!list.length) T('아직 알림이 없어요', w / 2, top + 60, 12, '#8fa0b8', 'center', 700);
      list.slice(hv.npage * per, hv.npage * per + per).forEach((n, i) => {
        const ry = top + i * 85, col = { bank: '#f5cc4a', tg: '#5eb5f7', reg: '#f6a234', shop: '#e8453e', model: '#8a5cff', exam: '#2f8a3a', act: '#f5cc4a', bot: '#45e5ee' }[n.kind] || '#8fa0b8';
        R(5, ry, w - 10, 82, '#1a1f2c'); R(5, ry, 3, 82, col);
        T({ bank: '은행', tg: '텔레그램', reg: '뉴스 속보', shop: 'AI마켓', model: 'AI 속보', exam: '시험', act: '새 일정', bot: '대리 응시' }[n.kind] || '알림', 13, ry + 10, 11, col, 'left', 800);
        T(fmtRun(n.t), w - 10, ry + 10, 10, '#5a6474', 'right', 700);
        wrap(k, n.text, w - 24, 11).slice(0, 5).forEach((ln, j) => T(ln, 13, ry + 25 + j * 12.5, 11, C.white, 'left', 700));
      });
      if (pages > 1) pager(k, w / 2, bottom - 22, hv.npage, pages, 'npage', lt);
    } else if (hv.ptab === 'log') {
      const s = G.stats, recs = loadRecords(); let ry = top + 8; hv.lpage = Math.max(0, Math.min(1, hv.lpage || 0));
      const row = (a, b, col) => { const vw = k.TW(b, 11, 800); T(a, 8, ry, fitText(k, a, w - 22 - vw, 11, 8), '#8fa0b8', 'left', 700); T(b, w - 8, ry, 11, col || C.white, 'right', 800); ry += 16; };
      const head = t => { T(t, 8, ry, 12, C.hud, 'left', 800); ry += 18; };
      if (hv.lpage === 0) {
        head('타임어택');
        row(G.run.done ? '이번 기록 (완주)' : '지금까지', fmtRun(runSecs()), C.gold);
        for (let a = 1; a <= 3; a++) { const sp = actSplit(a); row(CONFIG.acts[a - 1] + ' 구간', sp.done ? fmtRun(sp.t) : `${sp.n} / ${sp.total}`, sp.done ? C.white : '#8fa0b8'); }
        row('내 최고 기록', recs.length ? fmtRun(recs[0].t) : '아직 없음', recs.length ? C.gold : '#8fa0b8');
        ry += 6; head('지금 상태');
        row('AI 모델', CONFIG.models[G.gear.model].name, C.hud);
        row('TV 빨간 등', `${'●'.repeat(G.lamps || 0)}${'○'.repeat(Math.max(0, (typeof BOON !== 'undefined' ? BOON.lampMax() : 3) - (G.lamps || 0)))}`, G.lamps >= 2 ? C.bad : G.lamps ? C.warn : C.white);
        { let n = 0; (G.stars || []).forEach(v => { n += (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1); }); row('모은 별', `★ ${n} / ${CONFIG.tiers.length * 3}`, C.gold); }
      } else {
        head('기록');
        row('시험 응시', `${s.exams}번`); row('합격·불합격·적발', `${s.passes} · ${s.fails} · ${s.caught}`); row('수석 합격(만점)', `${s.tops}번`);
        row('직접 고른 답', `${s.selfQ}개`); row('AI가 고른 답', `${s.aiQ}개`); row('AI 학습 데이터', `${G.data || 0}개`); row('받은 크레딧', `${s.earned || 0}`, C.gold);
      }
      pager(k, w / 2, bottom - 22, hv.lpage, 2, 'lpage', lt);
    } else {
      let ry = top + 2; const b = (label, key, o) => { btn(k, 6, ry, w - 12, 23, label, key, Object.assign({ size: 11 }, o)); ry += 26; };
      b(muted ? '소리 켜기' : '소리 끄기', 'opt:mute');
      if (canFullscreen()) b(isFullscreen() ? '전체 화면 끄기' : '전체 화면 켜기 (F)', 'opt:fs');
      b(G.opts.timer ? '시험 중 시계: 켜짐' : '시험 중 시계: 꺼짐', 'opt:timer');
      if (typeof CAN_JUMP !== 'undefined' && CAN_JUMP) { // 테스트 전용: 단계 건너뛰기
        const J = STATE.jump || nextTierIndex() + 1, bw = Math.floor((w - 12 - 9) / 4); [['-5', '◀◀'], ['-1', '◀'], ['1', '▶'], ['5', '▶▶']].forEach(([d, lb], i) => btn(k, 6 + i * (bw + 3), ry, bw, 20, lb, 'jump:' + d, { size: 10 })); ry += 23;
        b(`${J}번 ${TIERS[J - 1].name.slice(0, 9)} 앞으로`, 'jump:go', { bg: '#12283a', col: '#5eb5f7', fg: '#ffffff' });
        { const bk = hasBackup(), hw = bk ? Math.floor((w - 12 - 3) / 2) : w - 12; btn(k, 6, ry, hw, 23, G.opts.rich ? '크레딧: 무한' : '크레딧: 일반', 'opt:rich', { size: 10, bg: G.opts.rich ? '#3a2c08' : undefined, col: G.opts.rich ? '#f0c53a' : undefined, fg: G.opts.rich ? '#ffe9a8' : undefined }); if (bk) btn(k, 6 + hw + 3, ry, hw, 23, '기록 되살리기', 'jump:undo', { size: 10 }); ry += 26; } }
      { const hw = Math.floor((w - 12 - 3) / 2); btn(k, 6, ry, hw, 23, '코드 복사', 'save:export', { size: 10 }); btn(k, 6 + hw + 3, ry, hw, 23, '코드 붙여넣기', 'save:import', { size: 10 }); ry += 26; } // 저장 코드: 한 줄에 둘
      b(STATE.wipeArm > 0 ? '한 번 더 누르면 지워요' : '저장 지우고 처음부터', 'wipe', { bg: '#2a1218', col: PAL.bad, fg: '#ffd6da' });
      for (const ln of ['← → 고개 · Space 스캔', '1~4 마킹 · P 정지 · M 소리', STATE.standalone ? '홈 화면 앱으로 실행 중' : STATE.ios ? '공유 → 홈 화면에 추가' : '']) { if (ln && ry + 6 < bottom) T(ln, w / 2, ry + 6, 10, '#6f7a8c', 'center', 700); ry += 12; }
    }
    const g = k.b; g.globalAlpha = 0.07; g.fillStyle = '#000000'; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 0.5); // 주사선
    g.globalAlpha = 1; let gr = g.createLinearGradient(0, 0, w * 0.9, h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.02)'); gr.addColorStop(0.31, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); // 비스듬한 반사
  }
  function drawTip(k, t) { // 브로커의 제보: 폰이 저절로 들리고 메시지가 하나씩 뜬다
    const { R, T } = k, w = PW, h = PH, b = k.b;
    R(0, 0, w, h, '#17212b'); R(0, 0, w, 30, '#232e3c'); k.disc(17, 15, 9, '#55606e'); T('장비 팔던 사람', 32, 15, 12, '#ffffff', 'left', 800); T('방금', w - 8, 15, 9, '#8fa0b8', 'right', 700);
    const msgs = [`${crWon(STATE.tipAmount || 0)}. 오늘까지라고 했죠`, '답이 없으시네', '그럼 제보합니다', null, '방송국에 보냈어요 ㅎ'];
    let y = 40; const n = Math.min(msgs.length, Math.floor(t / 0.8) + 1);
    for (let i = 0; i < n; i++) { const m = msgs[i];
      if (m == null) { R(8, y, 104, 58, '#232e3c'); b.save(); b.globalAlpha = 0.9; R(12, y + 4, 96, 50, '#3a4a3a'); R(12, y + 34, 96, 20, '#6b5a48'); R(46, y + 22, 30, 22, '#e8e2d4'); R(30, y + 10, 16, 16, '#1b1d24'); R(74, y + 8, 14, 14, '#1b1d24'); for (let j = 0; j < 12; j++) R(12 + (j % 6) * 16, y + 4 + Math.floor(j / 6) * 25, 16, 25, j % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)'); b.restore(); y += 64; continue; } // 흐릿한 시험장 사진
      const lines = wrap(k, m, 110, 11), bh = lines.length * 13 + 10; R(8, y, 126, bh, '#232e3c'); lines.forEach((ln, j) => T(ln, 15, y + 11 + j * 13, 11, '#ffffff', 'left', 700)); y += bh + 6; }
    if (t > 4.4) T('상대방이 대화방을 나갔습니다', w / 2, y + 8, 9, '#8fa0b8', 'center', 700);
    return;
  }
  const TV_IDLE = { tag: '경제', h: 'AI 안경 판매량 석 달 새 4배', s: '"없어서 못 판다" 수험가 품귀', tk: ['전자기기 반입 단속 강화', '내일 전국 흐리고 비', '환율 1,380원대'], icon: 'glass' };
  // 12-08 승민 a_tv A: 시험 중엔 글씨 없이 그림·소리만 나오니, 고시원 TV가 다음 시험의 사건을 미리 귀띔한다 (날씨 코너 · 뉴스 아래 흐르는 줄)
  // 시험 사건을 바꾸면 여기 예보도 같이 고친다. 사건이 없는 시험은 예보 없이 평소 뉴스
  const TV_WX = {
    suneung: { art: 'metal', tag: '사회', cap: '수능 고사장 · 입실', h: '수능 고사장 입구에 금속 탐지기 첫 도입', s: '"탐지봉이 울리면 감독관 눈길이 쏠린다"', tk: ['수험생 입실 30분 앞당겨', '교육부 "작은 전자기기도 잡아낸다"', '수능 날 아침 영하권 추위'] },
    tax: { art: 'alert', tag: '사회', cap: '재난문자 시험 발송', h: '세무사 시험 날 재난문자 시험 발송', s: '"고사장 휴대폰이 울리면 감독관이 그쪽으로"', tk: ['행안부 "훈련용 문자, 놀라지 마세요"', '세무사 시험은 예정대로', '내일 맑고 건조'] },
    appraiser: { art: 'sticker', tag: '사회', cap: '감정평가사 · 입실 검사', h: '감정평가사 시험 "단추 가림 스티커" 도입', s: '입실 때 옷 단추마다 스티커… 초소형 카메라 막는다', tk: ['공단 "숨긴 카메라 원천 차단"', '수험생 "단추 없는 옷 입고 간다"', '내일 구름 많음'] },
    sat: { art: 'mole', tag: '국제', cap: '미국 SAT · 시험장', h: 'SAT 시험장 "암행 감독" 투입', s: '"수험생 사이에 감독관이 섞여 앉는다"', tk: ['태블릿으로 2모듈', '뉴욕 내일 눈', '응시 확인은 여권으로'] },
    iit: { art: 'drone', tag: '국제', cap: '인도 IIT-JEE · 시험장', h: 'IIT-JEE 시험장 감시 드론 투입', s: '"드론이 고사장 위를 돌며 내려다본다"', tk: ['응시자 100만 명 넘어', '경찰도 고사장 배치', '뉴델리 내일 무더위'] },
    gaokao: { art: 'water', tag: '국제', cap: '가오카오 · 입실 검사', h: '가오카오 "안경 물 검사" 시행', s: '입실 때 안경을 물에 담갔다 돌려준다… "방수 아니면 먹통"', tk: ['응시자 1,300만 명 역대 최다', '고사장 감시 드론도', '베이징 내일 황사'] },
    calbar: { art: 'screen', tag: '국제', cap: '캘리포니아 · 시험장', h: '캘리포니아 변호사시험 "화면 빛 탐지기" 가동', s: '"몇 분마다 시험장 전체를 훑는다"', tk: ['순회 요원 4명 배치', 'LA 내일 맑음', '태블릿 시험'] },
    nasa: { art: 'spin', tag: '국제', cap: 'NASA · 선발 시험', h: 'NASA 선발 시험 "회전 의자" 병행', s: '"화면이 기울어도 문제는 계속 푼다"', tk: ['선발관 2명 입회', '휴스턴 내일 맑음', '지원자 1만 2천 명'] },
    galaxy: { art: 'float', tag: '날씨', cap: '은하 시험장 · 내일', h: '은하 시험장 내일 중력 불안정', s: '"시험지가 둥둥 뜰 수 있다"… 시험은 예정대로', tk: ['외계인 감독관 세 번째 눈 주의', '은하 날씨 별똥별 많음', '응시료는 외계 크레딧'] },
    mars: { art: 'storm', tag: '날씨', cap: '화성 기지 · 내일', h: '화성 기지 내일 모래폭풍 주의보', s: '화성 이주 자격시험은 예정대로… "전자기기 잠깐씩 꺼질 수도"', tk: ['기지 측 "폭풍 땐 전자기기 잠깐씩 먹통"', '오후부터 바람 차차 강해져', '응시자 헬멧 점검 당부'] },
    sea: { art: 'sea', tag: '날씨', cap: '용궁 앞바다 · 내일', h: '용궁 앞바다 내일 물살 거세', s: '"깊은 물속이라 숨이 짧다… 신호도 자주 끊겨"', tk: ['용궁 과거시험은 예정대로', '물속이라 휴대폰 먹통', '파고 2~3m'] },
    afterlife: { art: 'ghost', tag: '사회', cap: '저승 · 시험장', h: '저승 입학시험장 망자 출몰 잦아', s: '"시험지에 물이 떨어지면 고개 들지 말 것"', tk: ['저승사자 순간이동 순찰', '염라대왕 직접 감독', '저승 내일 안개'] },
    dream: { art: 'eye', tag: '사회', cap: '꿈속 시험장', h: '꿈속 시험 "담임 선생님" 출몰 주의', s: '"등 뒤가 서늘하면 이미 옆에 서 있다"', tk: ['또 한 명의 담임도 목격', '꿈 날씨 흐리고 몽롱', '알람은 안 울린다'] },
    multi: { art: 'emp', tag: '날씨', cap: '평행우주 · 내일', h: '평행우주 시험장 EMP 주의보', s: '"파동이 칠 때 켜 둔 화면은 깨질 수 있다"', tk: ['다른 우주의 감독관 점점 늘어나', '순찰 드론 투입', '차원 날씨 흐림'] },
    mirror: { art: 'mirror', tag: '사회', cap: '거울 나라 · 시험장', h: '거울 나라 시험 "거울 속 감독관" 주의', s: '"거울에 얼굴이 비칠 땐 들킨다"', tk: ['시험지는 좌우가 뒤집혀 나온다', '거울 나라 내일 맑음', '감독관 2명 배치'] },
    telepathy: { art: 'mind', tag: '사회', cap: '텔레파시 학교 · 입시', h: '텔레파시 학교 입시 "생각 읽기" 감독', s: '"감독관이 바라볼 땐 머릿속까지 들린다"', tk: ['독심 감독관 3명 배치', '전파 탐지기도 함께', '내일 맑음'] },
    aicourt: { art: 'sweep', tag: '사회', cap: 'AI 재판소 · 배심 시험', h: 'AI 재판소 "붉은 스캔" 주기적 가동', s: '"붉은 빛이 법정 전체를 훑고 지나간다"', tk: ['AI 판사 직접 감독', '순찰 드론 투입', '배심 후보 1,000명'] },
    hole: { art: 'warp', tag: '날씨', cap: '블랙홀 가장자리 · 내일', h: '블랙홀 가장자리 시간 왜곡 주의보', s: '"시간이 빨라졌다 느려졌다… 시계를 잘 볼 것"', tk: ['순찰 드론 투입', '사건의 지평선 감독관 3명 배치', '빛도 못 빠져나오는 날씨'] },
    gods: { art: 'bolt', tag: '날씨', cap: '올림포스 · 내일', h: '올림포스 내일 낙뢰 주의보', s: '"천둥이 울리면 곧 번개… 전자기기 꺼질 수도"', tk: ['메두사 시험장 배회 목격담', '아테네 총감독 맡아', '제우스 "번개는 내가 던진다"'] } };
  function tvWx(T) { // 다음 시험 예보 한 건. 전파 탐지기만 있는 시험은 같은 꼴로
    if (!T) return null; let it = TV_WX[T.id];
    if (!it && (T.sec || []).includes('pulse') && !T.pulse) { const nm = T.name.replace(/\(.*\)/, '').trim(); it = { art: 'pulse', tag: '사회', cap: `${nm} · 시험장`, h: `${nm} 시험장 전파 탐지기 가동`, s: '"몇 분마다 전파를 훑는다… 켜져 있는 기기는 잡힌다"', tk: ['시험은 예정대로', '감독관 추가 배치', '내일 구름 조금'] }; }
    return it ? Object.assign({ id: T.id, icon: 'wx' }, it) : null;
  }
  function wxArt(g, a, px, py, pw, ph, now) { // 예보 코너 자료 화면: 사건을 그림 한 장으로 (글씨 없이)
    const cx = px + pw / 2, cy = py + 68;
    const bg = (c0, c1) => { const gr = g.createLinearGradient(px, py, px + pw, py + ph); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(px, py, pw, ph); };
    const P = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); };
    const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const warnTri = (x, y) => { P([[x, y], [x + 12, y + 22], [x - 12, y + 22]], '#f0c53a'); g.fillStyle = '#2a1a10'; g.fillRect(x - 1.5, y + 6, 3, 9); g.fillRect(x - 1.5, y + 17, 3, 3); };
    const blink = Math.floor(now * 2.5) % 2 === 0;
    if (a === 'storm') { // 화성 모래폭풍이 기지로
      bg('#c0643a', '#7a2e18'); for (const [x, y, r] of [[30, 120, 14], [70, 40, 9], [210, 130, 18], [190, 30, 7], [120, 140, 6], [235, 70, 10]]) dot(px + x, py + y, r, 'rgba(60,20,10,0.35)');
      const sx = px + 150, sy = py + 78; for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(245,214,160,${0.75 - i * 0.14})`; g.lineWidth = 9 - i * 1.6; g.beginPath(); for (let t = 0; t < 5.2; t += 0.08) { const r = 6 + t * 9 + i * 5, an = t * 1.15 + i * 1.6 + now * 0.6, x = sx + Math.cos(an) * r, y = sy + Math.sin(an) * r * 0.62; if (t) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
      g.strokeStyle = '#ffffff'; g.setLineDash([7, 6]); g.lineWidth = 3; g.beginPath(); g.moveTo(sx + 30, sy + 4); g.quadraticCurveTo(px + 200, py + 60, px + 64, py + 64); g.stroke(); g.setLineDash([]); P([[px + 58, py + 64], [px + 72, py + 56], [px + 70, py + 72]], '#ffffff');
      g.fillStyle = '#e9edf2'; g.beginPath(); g.ellipse(px + 44, py + 70, 16, 12, 0, Math.PI, 0); g.fill(); g.fillRect(px + 28, py + 70, 32, 5); warnTri(px + 44, py + 82);
    } else if (a === 'bolt') { // 올림포스 먹구름과 번개
      const fl = Math.sin(now * 2.3) > 0.8; bg('#39405a', '#12151f'); for (const [x, y, r] of [[60, 58, 18], [80, 46, 26], [112, 36, 30], [146, 44, 28], [176, 52, 22]]) dot(px + x, py + y, r, '#5a6378');
      P([[px + 128, py + 62], [px + 108, py + 100], [px + 124, py + 100], [px + 110, py + 136], [px + 150, py + 88], [px + 132, py + 88], [px + 146, py + 62]], fl ? '#fff7c0' : '#f0c53a');
      P([[px + 190, py + 96], [px + 232, py + 96], [px + 211, py + 82]], '#d9d3c2'); g.fillStyle = '#d9d3c2'; for (let i = 0; i < 4; i++) g.fillRect(px + 193 + i * 10, py + 98, 5, 26); g.fillRect(px + 188, py + 124, 46, 5);
      if (fl) { g.fillStyle = 'rgba(255,255,230,0.2)'; g.fillRect(px, py, pw, ph); }
    } else if (a === 'emp') { // 평행우주 EMP: 퍼지는 파동과 깨진 칩
      bg('#10224a', '#050a18'); const t = (now * 0.8) % 1; for (let i = 0; i < 4; i++) { const r = ((i / 4 + t) % 1) * 92; g.strokeStyle = `rgba(90,200,255,${Math.max(0, 1 - r / 92)})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      const chip = () => { g.fillStyle = '#2a3346'; g.fillRect(cx - 18, cy - 18, 36, 36); g.strokeStyle = '#9fb6d8'; g.lineWidth = 2; g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(cx - 26, cy + i * 10); g.lineTo(cx - 18, cy + i * 10); g.moveTo(cx + 18, cy + i * 10); g.lineTo(cx + 26, cy + i * 10); g.moveTo(cx + i * 10, cy - 26); g.lineTo(cx + i * 10, cy - 18); g.moveTo(cx + i * 10, cy + 18); g.lineTo(cx + i * 10, cy + 26); } g.stroke(); };
      for (const [y0, y1, dx] of [[-30, -9, 0], [-9, 4, -11], [4, 13, 8], [13, 30, 0]]) { const x = dx ? cx + dx + Math.round(Math.sin(now * 9 + y0) * 2) : cx; for (const [ox, c] of dx ? [[-4, '#ff3d62'], [4, '#38d2ff']] : []) { g.fillStyle = c; g.fillRect(x - 18 + ox, cy + y0, 36, y1 - y0); } g.save(); g.beginPath(); g.rect(0, cy + y0, cx * 2, y1 - y0); g.clip(); g.translate(x - cx, 0); chip(); g.restore(); } // 꺼진 게 아니라 깨진 화면: 가로로 찢겨 어긋나고 빨강·하늘이 갈라진다
    } else if (a === 'alert') { // 재난문자: 울리는 휴대폰
      bg('#3a4a5c', '#1c2430'); g.fillStyle = '#111317'; g.fillRect(cx - 26, cy - 46, 52, 94); g.fillStyle = '#e9edf2'; g.fillRect(cx - 21, cy - 38, 42, 74); g.fillStyle = '#d6202a'; g.fillRect(cx - 21, cy - 32, 42, 18); warnTri(cx, cy - 6);
      g.strokeStyle = blink ? '#ff5a5a' : 'rgba(255,90,90,0.35)'; g.lineWidth = 3; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(cx, cy, 34 + i * 12, -0.5, 0.5); g.stroke(); g.beginPath(); g.arc(cx, cy, 34 + i * 12, Math.PI - 0.5, Math.PI + 0.5); g.stroke(); }
    } else if (a === 'float') { // 은하 시험장: 책상 위로 뜨는 시험지
      bg('#2a1a5a', '#0a0620'); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + (i * 37 % 10) / 14})`; g.fillRect(px + (i * 53) % pw, py + (i * 29) % ph, 2, 2); }
      dot(px + 205, py + 36, 18, '#c98ae0'); g.strokeStyle = '#f0d0ff'; g.lineWidth = 3; g.beginPath(); g.ellipse(px + 205, py + 36, 30, 8, -0.3, 0, 7); g.stroke();
      g.fillStyle = '#8a6a4a'; g.fillRect(cx - 64, py + 122, 128, 8); for (let i = 0; i < 3; i++) { const yy = py + 92 - i * 24 + Math.sin(now * 1.4 + i) * 6, xx = cx - 42 + i * 38; g.save(); g.translate(xx, yy); g.rotate(Math.sin(now + i) * 0.3); g.fillStyle = '#f1efe6'; g.fillRect(-14, -18, 28, 36); g.fillStyle = '#8a8a9a'; for (let j = 0; j < 4; j++) g.fillRect(-10, -12 + j * 7, 20, 2); g.restore(); }
    } else if (a === 'warp') { // 블랙홀: 강착원반과 미친 듯이 도는 시계
      bg('#140a10', '#000000'); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,${150 - i * 30},60,${0.85 - i * 0.2})`; g.lineWidth = 6 - i * 1.5; g.beginPath(); g.ellipse(cx + 20, cy, 74 - i * 10, 22 - i * 3, -0.2, 0, 7); g.stroke(); }
      dot(cx + 20, cy, 26, '#000000'); g.strokeStyle = 'rgba(255,200,120,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(cx + 20, cy, 27, 0, 7); g.stroke();
      const kx = px + 46, ky = py + 108; g.fillStyle = '#e9edf2'; g.beginPath(); g.ellipse(kx, ky, 20, 16, 0, 0, 7); g.fill(); g.strokeStyle = '#1a1d26'; g.lineWidth = 2; const a1 = now * 4, a2 = now * 0.3; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + Math.cos(a1) * 13, ky + Math.sin(a1) * 10); g.moveTo(kx, ky); g.lineTo(kx + Math.cos(a2) * 8, ky + Math.sin(a2) * 6); g.stroke();
    } else if (a === 'mirror') { // 거울 속에서 뜨는 눈
      bg('#3a3550', '#1a1828'); g.fillStyle = '#c9a24a'; g.beginPath(); g.ellipse(cx, cy, 44, 56, 0, 0, 7); g.fill(); g.fillStyle = '#9fb8c8'; g.beginPath(); g.ellipse(cx, cy, 36, 48, 0, 0, 7); g.fill();
      P([[cx - 24, cy - 30], [cx - 10, cy - 40], [cx + 14, cy + 30], [cx, cy + 38]], 'rgba(255,255,255,0.3)'); const op = Math.abs(Math.sin(now * 0.9)); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, 18, 9 * op + 1, 0, 0, 7); g.fill(); if (op > 0.3) dot(cx, cy, 6 * Math.min(1, op * 1.4), '#1a1d26');
    } else if (a === 'eye') { // 꿈: 내 등 뒤에 서는 담임 그림자
      bg('#2b2140', '#0d0a18'); for (const [x, y, r] of [[40, 30, 20], [70, 24, 26], [200, 120, 24], [230, 110, 18]]) dot(px + x, py + y, r, 'rgba(200,180,255,0.16)');
      g.fillStyle = '#6a5a8a'; g.fillRect(cx - 34, py + 112, 68, 8); dot(cx, py + 88, 12, '#c8b8e8'); g.fillRect(cx - 14, py + 96, 28, 16);
      const al = 0.45 + 0.4 * Math.sin(now * 0.8); dot(cx + 44, py + 48, 13, `rgba(10,8,20,${al})`); g.fillStyle = `rgba(10,8,20,${al})`; g.fillRect(cx + 32, py + 60, 24, 54); g.fillStyle = `rgba(255,60,60,${al})`; g.fillRect(cx + 38, py + 46, 3, 3); g.fillRect(cx + 46, py + 46, 3, 3);
    } else if (a === 'mind') { // 텔레파시: 머리에서 새어 나가는 붉은 파동
      bg('#3a1a4a', '#140818'); dot(cx - 14, cy, 30, '#e0c8f0'); P([[cx + 12, cy - 6], [cx + 26, cy + 8], [cx + 12, cy + 12]], '#e0c8f0'); g.fillStyle = '#e0c8f0'; g.fillRect(cx - 26, cy + 22, 24, 24);
      for (let i = 0; i < 3; i++) { const r = 36 + ((now * 20 + i * 18) % 54); g.strokeStyle = `rgba(255,80,80,${Math.max(0, 1 - (r - 36) / 54)})`; g.lineWidth = 3; g.beginPath(); g.arc(cx - 14, cy, r, -1.3, 0.3); g.stroke(); }
    } else if (a === 'sweep') { // AI 재판소: 책상 줄을 훑는 붉은 띠
      bg('#20262e', '#0c1014'); g.fillStyle = '#4a5560'; for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) g.fillRect(px + 20 + c * 46, py + 34 + r * 36, 32, 12);
      const y = py + 18 + ((now * 40) % (ph - 36)), gr = g.createLinearGradient(0, y - 18, 0, y + 18); gr.addColorStop(0, 'rgba(255,40,40,0)'); gr.addColorStop(0.5, 'rgba(255,40,40,0.75)'); gr.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = gr; g.fillRect(px, y - 18, pw, 36);
    } else if (a === 'ghost') { // 저승: 시험지에 물을 떨어뜨리는 망자
      bg('#14282a', '#060e10'); const by = Math.sin(now * 1.2) * 4, gx = cx - 30, gy = cy - 6 + by; g.fillStyle = 'rgba(210,235,240,0.85)'; g.beginPath(); g.arc(gx, gy - 14, 26, Math.PI, 0); g.lineTo(gx + 26, gy + 26); for (let i = 0; i < 4; i++) { g.lineTo(gx + 26 - (i * 2 + 1) * 6.5, gy + 18); g.lineTo(gx + 26 - (i * 2 + 2) * 6.5, gy + 26); } g.closePath(); g.fill();
      g.fillStyle = '#0a1214'; g.beginPath(); g.ellipse(gx - 9, gy - 14, 4, 6, 0, 0, 7); g.ellipse(gx + 9, gy - 14, 4, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#f1efe6'; g.fillRect(cx + 26, py + 100, 56, 40); g.fillStyle = '#8a8a9a'; for (let j = 0; j < 4; j++) g.fillRect(cx + 32, py + 108 + j * 7, 44, 2); const d = (now * 0.8) % 1; dot(cx + 54, py + 56 + d * 44, 4, '#6ab0ff');
    } else if (a === 'sea') { // 용궁: 오르는 물방울과 궁궐 지붕
      bg('#0e4a7a', '#04203a'); P([[px + 60, py], [px + 90, py], [px + 50, py + ph], [px + 10, py + ph]], 'rgba(255,255,255,0.08)');
      P([[cx - 64, py + 122], [cx + 64, py + 122], [cx + 46, py + 104], [cx - 46, py + 104]], '#7a2a2a'); g.fillStyle = '#c84a3a'; g.fillRect(cx - 42, py + 122, 84, 18);
      g.lineWidth = 2; g.strokeStyle = 'rgba(220,240,255,0.85)'; for (let i = 0; i < 9; i++) { const t = (now * 0.35 + i * 0.13) % 1, x = px + 26 + (i * 27) % (pw - 40) + Math.sin(now * 2 + i) * 4, y = py + ph - t * ph; g.beginPath(); g.arc(x, y, 3 + (i % 3) * 2, 0, 7); g.stroke(); }
    } else if (a === 'metal') { // 수능: 울리는 금속 탐지봉
      bg('#2e3a4a', '#141a22'); g.save(); g.translate(cx - 6, cy + 14); g.rotate(-0.5); g.fillStyle = '#1a1a1a'; g.fillRect(-6, 0, 12, 52); g.fillStyle = '#f0c53a'; g.fillRect(-17, -46, 34, 48); g.fillStyle = '#1a1a1a'; g.fillRect(-12, -41, 24, 38); dot(0, 10, 4, blink ? '#ff3030' : '#5a1a1a'); g.restore();
      g.strokeStyle = blink ? '#ff5a5a' : 'rgba(255,90,90,0.3)'; g.lineWidth = 3; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(cx + 30, cy - 18, 8 + i * 10, -1.1, 0.4); g.stroke(); }
      g.strokeStyle = '#e9edf2'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + 72 + s * 14, cy + 34, 11, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx + 69, cy + 34); g.lineTo(cx + 75, cy + 34); g.stroke();
    } else if (a === 'sticker') { // 감정평가사: 단추마다 붙는 스티커
      bg('#3a3a44', '#1c1c22'); P([[cx - 50, py + 8], [cx + 50, py + 8], [cx + 62, py + ph], [cx - 62, py + ph]], '#e8ecf2'); g.strokeStyle = '#b8c0cc'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, py + 8); g.lineTo(cx, py + ph); g.stroke();
      for (let i = 0; i < 3; i++) { const y = py + 34 + i * 36; dot(cx, y, 7, '#c4c9d0'); g.save(); g.translate(cx, y); g.rotate(-0.3 + i * 0.25); g.fillStyle = 'rgba(240,197,58,0.95)'; g.fillRect(-13, -9, 26, 18); g.restore(); }
    } else if (a === 'water') { // 가오카오: 물에 담그는 안경
      bg('#4a3a30', '#1e1612'); g.fillStyle = '#d8e8f0'; g.beginPath(); g.moveTo(cx - 62, py + 100); g.quadraticCurveTo(cx, py + 152, cx + 62, py + 100); g.fill(); g.beginPath(); g.ellipse(cx, py + 100, 62, 16, 0, 0, 7); g.fill(); g.fillStyle = '#4a9ad8'; g.beginPath(); g.ellipse(cx, py + 100, 54, 12, 0, 0, 7); g.fill();
      const dy = (Math.sin(now * 1.2) * 0.5 + 0.5) * 22; g.strokeStyle = '#1a1d26'; g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 18, py + 62 + dy, 13, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - 5, py + 62 + dy); g.lineTo(cx + 5, py + 62 + dy); g.stroke();
    } else if (a === 'pulse' || a === 'screen') { // 전파 탐지기(파랑) · 화면 빛 탐지기(노랑): 탑에서 퍼지는 파동
      const col = a === 'screen' ? '255,226,140' : '120,200,255'; bg('#1c2a3a', '#0a121c'); g.strokeStyle = '#c8d0dc'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 16, py + 132); g.lineTo(cx, py + 52); g.lineTo(cx + 16, py + 132); g.moveTo(cx - 10, py + 106); g.lineTo(cx + 10, py + 106); g.moveTo(cx - 6, py + 82); g.lineTo(cx + 6, py + 82); g.stroke(); dot(cx, py + 50, 5, blink ? '#ff4a4a' : '#7a2020');
      for (let i = 0; i < 3; i++) { const r = 14 + ((now * 26 + i * 22) % 66); g.strokeStyle = `rgba(${col},${Math.max(0, 1 - (r - 14) / 66)})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, py + 50, r, -2.6, -0.54); g.stroke(); }
    } else if (a === 'mole') { // SAT: 수험생 사이에 섞인 감독관
      bg('#3a4a3a', '#1a221a'); for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { const x = px + 30 + c * 48, y = py + 56 + r * 50, m = r === 1 && c === 2; dot(x, y - 14, 9, m ? '#2a2a2a' : '#7a8a7a'); g.fillStyle = m ? '#2a2a2a' : '#7a8a7a'; g.fillRect(x - 11, y - 5, 22, 18); }
      const s = 0.5 + 0.5 * Math.sin(now * 3); g.strokeStyle = `rgba(255,80,80,${0.4 + s * 0.6})`; g.lineWidth = 3; g.beginPath(); g.arc(px + 126, py + 100, 22, 0, 7); g.stroke();
    } else if (a === 'spin') { // NASA: 도는 회전 의자 팔
      bg('#1a2a4a', '#0a1020'); g.fillStyle = '#3a4a6a'; g.fillRect(cx - 6, cy, 12, 50); g.fillRect(cx - 30, cy + 48, 60, 8); const an = now * 1.6, ex = Math.cos(an) * 64, ey = Math.sin(an) * 22;
      g.strokeStyle = '#c8d0dc'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - ex, cy - ey); g.lineTo(cx + ex, cy + ey); g.stroke(); dot(cx + ex, cy + ey, 13, '#e9edf2'); dot(cx - ex, cy - ey, 6, '#9fb6d8'); dot(cx, cy, 8, '#5a6a8a');
    } else if (a === 'drone') { // IIT: 고사장 위를 도는 드론
      bg('#3a4a5a', '#1a222a'); const dx = cx + Math.sin(now * 0.7) * 54, dy = py + 46 + Math.sin(now * 1.9) * 4; P([[dx - 6, dy + 8], [dx + 6, dy + 8], [dx + 36, py + 130], [dx - 36, py + 130]], 'rgba(255,240,160,0.2)');
      g.fillStyle = '#5a6a7a'; for (let c = 0; c < 5; c++) g.fillRect(px + 18 + c * 46, py + 126, 34, 10); g.fillStyle = '#1a1d26'; g.fillRect(dx - 14, dy - 3, 28, 9); g.strokeStyle = '#1a1d26'; g.lineWidth = 2; g.beginPath(); g.moveTo(dx - 26, dy - 6); g.lineTo(dx + 26, dy - 6); g.stroke();
      for (const s of [-1, 1]) { g.fillStyle = 'rgba(200,210,220,0.75)'; g.beginPath(); g.ellipse(dx + s * 26, dy - 8, 12, 2.5, 0, 0, 7); g.fill(); } dot(dx, dy + 7, 2.5, '#ff3030');
    } else bg('#2c4f86', '#0d1c38');
  }
  function tv(g, item, now, lit) { // 선반 위 TV 화면 (640x360). 꺼져 있으면 까만 유리, 켜지면 진짜 방송처럼
    const W = 640, H = 360, F = FONT_BODY; g.setTransform(1, 0, 0, 1, 0, 0); g.textBaseline = 'alphabetic';
    if (!lit) { let gr = g.createRadialGradient(200, 80, 10, 320, 180, 420); gr.addColorStop(0, '#24262e'); gr.addColorStop(1, '#07070a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(190, 0); g.lineTo(90, H); g.lineTo(-60, H); g.fill(); return; }
    const it = item || TV_IDLE, br = it.tag === '속보';
    let gr = g.createRadialGradient(190, 110, 20, 320, 180, 460); gr.addColorStop(0, '#2c4f86'); gr.addColorStop(1, '#0d1c38'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(120,170,255,0.14)'; g.beginPath(); g.moveTo(70, 0); g.lineTo(190, 0); g.lineTo(50, H); g.lineTo(-70, H); g.fill(); g.beginPath(); g.moveTo(300, 0); g.lineTo(340, 0); g.lineTo(200, H); g.lineTo(160, H); g.fill();
    g.fillStyle = '#12203c'; g.fillRect(0, 232, W, 40);
    // 앵커: 얼굴 없는 실루엣
    const ax = 150, bob = Math.sin(now * 1.3) * 1.2;
    g.fillStyle = '#18213a'; g.beginPath(); g.moveTo(ax - 92, 272); g.quadraticCurveTo(ax - 88, 176, ax - 30, 168); g.lineTo(ax + 30, 168); g.quadraticCurveTo(ax + 88, 176, ax + 92, 272); g.fill();
    g.fillStyle = '#e9edf2'; g.beginPath(); g.moveTo(ax - 18, 168); g.lineTo(ax + 18, 168); g.lineTo(ax, 206); g.fill(); g.fillStyle = '#8a1f2a'; g.beginPath(); g.moveTo(ax - 5, 172); g.lineTo(ax + 5, 172); g.lineTo(ax + 7, 214); g.lineTo(ax, 224); g.lineTo(ax - 7, 214); g.fill();
    g.fillStyle = '#b98e76'; g.fillRect(ax - 13, 150 + bob, 26, 22); g.fillStyle = '#cfa88e'; g.beginPath(); g.ellipse(ax, 118 + bob, 33, 40, 0, 0, 7); g.fill();
    g.fillStyle = '#1d1a1c'; g.beginPath(); g.ellipse(ax, 96 + bob, 36, 26, 0, Math.PI, 0); g.fill(); g.fillRect(ax - 36, 94 + bob, 72, 12);
    // 자료 화면
    const px = 350, py = 44, pw = 250, ph = 158; g.fillStyle = '#e9edf2'; g.fillRect(px - 3, py - 3, pw + 6, ph + 6); g.fillStyle = '#20242c'; g.fillRect(px, py, pw, ph);
    g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
    if (it.icon === 'wx') wxArt(g, it.art, px, py, pw, ph, now);
    else if (it.icon === 'paper') { g.fillStyle = '#6b5a48'; g.fillRect(px, py, pw, ph); g.save(); g.translate(px + 125, py + 84); g.rotate(-0.08); g.fillStyle = '#f1efe6'; g.fillRect(-62, -70, 124, 150); g.fillStyle = '#3a3948'; for (let i = 0; i < 5; i++) g.fillRect(-48, -50 + i * 22, 96 - (i % 2) * 24, 5); g.strokeStyle = '#c8242a'; g.lineWidth = 6; g.beginPath(); g.arc(20, 30, 30, 0, 7); g.stroke(); g.fillStyle = '#c8242a'; g.font = `900 26px ${F}`; g.textAlign = 'center'; g.fillText('100', 20, 40); g.restore(); }
    else if (it.icon === 'tip') { g.fillStyle = '#2a2e36'; g.fillRect(px, py, pw, ph); for (let j = 0; j < 40; j++) { g.fillStyle = ['#4a5560', '#6b5a48', '#3a4046', '#8a7a64', '#2a2e36'][(j * 7) % 5]; g.fillRect(px + (j % 8) * 32, py + Math.floor(j / 8) * 32, 32, 32); } g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(px, py + ph - 30, pw, 30); }
    else if (it.icon === 'cuffs') { g.fillStyle = '#1c2230'; g.fillRect(px, py, pw, ph); g.fillStyle = 'rgba(255,60,60,0.5)'; g.fillRect(px, py, pw / 2, ph); g.fillStyle = 'rgba(60,100,255,0.5)'; g.fillRect(px + pw / 2, py, pw / 2, ph); g.strokeStyle = '#d9dee6'; g.lineWidth = 9; g.beginPath(); g.arc(px + 96, py + 82, 30, 0, 7); g.stroke(); g.beginPath(); g.arc(px + 160, py + 82, 30, 0, 7); g.stroke(); }
    else if (it.icon === 'stamp') { g.fillStyle = '#6b5a48'; g.fillRect(px, py, pw, ph); g.fillStyle = '#f1efe6'; g.fillRect(px + 50, py + 16, 150, 130); g.save(); g.translate(px + 125, py + 84); g.rotate(-0.14); g.strokeStyle = '#1c5a9a'; g.lineWidth = 5; g.strokeRect(-58, -22, 116, 44); g.fillStyle = '#1c5a9a'; g.font = `900 26px ${F}`; g.textAlign = 'center'; g.fillText('이상 없음', 0, 10); g.restore(); }
    else { g.fillStyle = '#d8d2c6'; g.fillRect(px, py, pw, ph); g.fillStyle = '#b08a5e'; for (let j = 0; j < 8; j++) g.fillRect(px + 14 + (j % 4) * 60, py + 56 + Math.floor(j / 4) * 52, 44, 26); g.fillStyle = '#3f5f4a'; g.fillRect(px + 40, py + 10, 170, 30); g.strokeStyle = '#15161a'; g.lineWidth = 7; g.strokeRect(px + 78, py + 70, 40, 26); g.strokeRect(px + 132, py + 70, 40, 26); g.beginPath(); g.moveTo(px + 118, py + 80); g.lineTo(px + 132, py + 80); g.stroke(); }
    g.restore(); const capT = it.cap || '자료 화면'; g.font = `500 12px ${F}`; g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(px, py + ph - 22, Math.min(pw, Math.max(96, g.measureText(capT).width + 16)), 22); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.fillText(capT, px + 8, py + ph - 7);
    // 방송사 표지와 시계
    g.fillStyle = '#e9edf2'; g.fillRect(18, 14, 52, 24); g.fillStyle = '#10234a'; g.font = `900 18px ${F}`; g.textAlign = 'center'; g.fillText('GSN', 44, 33); g.fillStyle = '#ffffff'; g.font = `700 14px ${F}`; g.textAlign = 'left'; g.fillText('뉴스 9', 78, 32);
    const mm = 4 + Math.floor(now / 60) % 50, ss = Math.floor(now) % 60; g.textAlign = 'right'; g.font = `700 14px ${F}`; g.fillText(`21:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, W - 18, 32);
    // 아래 자막 띠
    gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#0c2a66'); gr.addColorStop(0.6, '#12409a'); gr.addColorStop(1, '#0c2a66'); g.fillStyle = gr; g.fillRect(0, 258, W, 76);
    g.fillStyle = br ? '#d6202a' : '#e9edf2'; g.fillRect(0, 232, 76, 26); g.fillStyle = br ? '#ffffff' : '#10234a'; g.font = `900 15px ${F}`; g.textAlign = 'center'; g.fillText(it.tag || '사회', 38, 251);
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; let fs = 30; g.font = `900 ${fs}px ${F}`; while (g.measureText(it.h).width > W - 36 && fs > 18) { fs -= 1; g.font = `900 ${fs}px ${F}`; } g.fillText(it.h, 18, 294);
    g.fillStyle = '#cfe0ff'; fs = 16; g.font = `500 ${fs}px ${F}`; while (g.measureText(it.s).width > W - 36 && fs > 11) { fs -= 1; g.font = `500 ${fs}px ${F}`; } g.fillText(it.s, 19, 320);
    g.fillStyle = '#f1f3f6'; g.fillRect(0, 334, W, 26); const tk = (it.tk || TV_IDLE.tk).join('   ·   ') + '   ·   '; g.font = `500 13px ${F}`; const tw2 = g.measureText(tk).width, off = (now * 34) % tw2;
    g.save(); g.beginPath(); g.rect(74, 334, W - 74, 26); g.clip(); g.fillStyle = '#1a1d26'; for (let x = 84 - off; x < W; x += tw2) g.fillText(tk, x, 352); g.restore();
    g.fillStyle = '#12409a'; g.fillRect(0, 334, 74, 26); g.fillStyle = '#ffffff'; g.font = `700 13px ${F}`; g.textAlign = 'center'; g.fillText('이 시각', 37, 352);
    g.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    gr = g.createRadialGradient(W / 2, H / 2, 150, W / 2, H / 2, 420); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  // ---- 감독관 노트 (12-08 승민 a_note A '책상 위 노트, 쪽마다 감독관 정보 · 일종의 도감'): 쪽마다 시험 하나 — 만난 감독관의 그림·이름·지금 아는 것
  //   시험을 한 번 보면(만나면) 그 쪽이 채워진다. 안 본 시험은 빈 쪽(???). 감독관 버릇은 승민이 고른 뒤 여기 줄을 더한다
  const NW = 400, NH = 250, PORT = {};
  function port(n) { if (!n) return null; if (!(n in PORT)) { PORT[n] = null; const im = new Image(); im.onload = () => { PORT[n] = im; }; im.src = 'assets/note/' + n + '.jpg?v=n1'; } return PORT[n]; }
  function noteCast(T) { // 그 시험의 감독관들 (이름·모델이 같으면 한 칸에 ×n) + 감독관처럼 다가오는 것
    const M = T.mech || [], out = [], tell = Math.max(T.tell || 0, typeof tune !== 'undefined' ? tune.tell_min : 0.5), QS = new URLSearchParams(location.search);
    for (const s of T.staff || []) {
      const D = window.PROCTOR_GEN && PROCTOR_GEN.canCarve(s.type) ? PROCTOR_GEN.modelFor(s.type, s.name) : null, key = D ? D.name : null;
      const same = out.find(o => o.name === s.name && o.key === key && o.type === s.type); if (same) { same.n++; continue; }
      const L = [];
      if (s.type === 'webcam') L.push('화면 너머로 내 눈을 본다');
      else if (T.layout === 'table' || s.type === 'holo') L.push('마주 앉아 나를 본다');
      else if (s.fixed && M.includes('bolt')) L.push('지켜보지 않는다 · 번개만 던진다');
      else if (s.fixed) L.push('제자리에서 움직이지 않는다');
      else L.push(`걸어 다닌다 · 돌아보기 전 낌새 ${tell.toFixed(1)}초`);
      if (s.type === 'alien' && M.includes('threeeyes')) L.push('등을 돌려도 세 번째 눈으로 본다');
      if (s.type === 'reaper') L.push('이름을 세 번 부른다 · 돌아봐야 끝난다');
      if (s.type === 'omega') L.push('스캔 박자를 읽는다');
      out.push({ name: s.name, key, type: s.type, n: 1, lines: L });
    }
    if (T.id === 'afterlife') out.push({ name: '망자', key: 'ghost', type: 'ghost', n: 1, lines: ['시험지를 볼 때 다가와 물을 떨군다', '그때 올려다보면 들킨다'] });
    if (T.id === 'gods' && QS.get('medusa') !== 'old' && QS.get('venue') !== 'old') out.push({ name: '메두사', key: 'medusa1', type: 'medusa', n: 1, lines: ['돌아다니다 내 책상 앞에 와서 시험지를 본다', '그때 눈이 마주치면 3초 굳는다'] });
    if (M.includes('mole')) out.push({ name: '숨은 감독관', key: null, type: 'mole', n: 1, lines: ['수험생 사이에 섞여 앉아 있다'] });
    return out.slice(0, 4);
  }
  function noteFace(k, e, x, y, w, h) { // 사진처럼 붙인 그림 (모델이 없는 감독관은 연필 그림)
    const b = k.b; b.save(); b.translate(x + w / 2, y + h / 2); b.rotate(((e.name.length * 7) % 5 - 2) * 0.012); b.translate(-w / 2, -h / 2);
    b.fillStyle = 'rgba(0,0,0,0.12)'; b.fillRect(1.5, 2, w, h); b.fillStyle = '#ffffff'; b.fillRect(0, 0, w, h);
    const im = port(e.key); if (im) b.drawImage(im, 2, 2, w - 4, h - 4);
    else { b.fillStyle = '#efe8d6'; b.fillRect(2, 2, w - 4, h - 4); b.strokeStyle = '#4a4d5a'; b.lineWidth = 1.2; const cx = w / 2;
      if (e.type === 'robot' || e.type === 'holo') { b.strokeRect(cx - 9, 10, 18, 15); b.strokeRect(cx - 13, 28, 26, 14); b.beginPath(); b.moveTo(cx, 10); b.lineTo(cx, 5); b.stroke(); b.fillStyle = '#4a4d5a'; b.fillRect(cx - 5, 15, 3, 3); b.fillRect(cx + 2, 15, 3, 3); }
      else if (e.type === 'webcam') { b.strokeRect(cx - 13, 12, 26, 18); b.beginPath(); b.arc(cx, 21, 5, 0, 7); b.stroke(); b.beginPath(); b.moveTo(cx - 6, 30); b.lineTo(cx - 9, 38); b.lineTo(cx + 9, 38); b.lineTo(cx + 6, 30); b.stroke(); }
      else if (e.type === 'omega') { b.font = `700 22px ${FONT_BODY}`; b.fillStyle = '#4a4d5a'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('Ω', cx, h / 2); }
      else { b.beginPath(); b.arc(cx, 17, 7, 0, 7); b.stroke(); b.beginPath(); b.moveTo(cx - 12, 40); b.quadraticCurveTo(cx, 22, cx + 12, 40); b.stroke(); b.font = `700 12px ${FONT_BODY}`; b.fillStyle = '#c0392b'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('?', cx + 10, 10); } }
    b.fillStyle = 'rgba(240,225,170,0.75)'; b.fillRect(w / 2 - 9, -3, 18, 6); b.restore(); // 테이프
  }
  function notePage(k, t, i, x0, y0, pw, ph, met) {
    const { T } = k, ink = '#262a36', soft = '#6a6f7c', zc = ['#7d8798', '#2a8f9a', '#7b5cc4'][Math.max(0, Math.min(2, t.act - 1))];
    T(`No.${String(i + 1).padStart(2, '0')}`, x0 + 22, y0 + 15, 10, zc, 'left', 800);
    if (!met) { T('???', x0 + 62, y0 + 15, 13, '#b0a890', 'left', 800); T('아직 본 적 없는 시험', x0 + pw / 2, y0 + ph / 2 - 6, 11, '#b0a890', 'center', 700); return; }
    let fs = 13; while (k.TW(t.name, fs, 800) > pw - 70 && fs > 9) fs--; T(t.name, x0 + 62, y0 + 15, fs, ink, 'left', 800);
    const cast = noteCast(t), rows = Math.max(1, cast.length), rh = Math.min(52, (ph - 58) / rows), fh = Math.min(44, rh - 6), fw = Math.round(fh * 0.8);
    cast.forEach((e, j) => { const y = y0 + 30 + j * rh;
      noteFace(k, e, x0 + 22, y + 2, fw, fh);
      const tx = x0 + 22 + fw + 8, mw = pw - (tx - x0) - 6; T(e.n > 1 ? `${e.name} ×${e.n}` : e.name, tx, y + 9, 11, ink, 'left', 800);
      let yy = y + 22; for (const ln of e.lines.slice(0, 2)) { let s = 9; while (k.TW(ln, s, 700) > mw && s > 7) s -= 0.5; T(ln, tx, yy, s, soft, 'left', 700); yy += 11; } });
  }
  function drawNotebook(k, hv, now) {
    const { R } = k, b = k.b, W = NW, H = NH, met = G.met || {}, n = TIERS.length, spreads = Math.ceil(n / 2);
    if (!PORT.__all) { PORT.__all = 1; ['agent', 'alien', 'athene1', 'banker', 'cnproctor', 'don1', 'don2', 'ghost', 'hr3', 'medusa1', 'proctor', 'reaper', 'sangmu1', 'suneung4', 'ta2', 'yeomra'].forEach(port); } // 처음 펼칠 때 그림을 다 받아 둔다
    if (hv.kpage == null) { let last = 0; TIERS.forEach((t, i) => { if (met[t.id]) last = i; }); hv.kpage = Math.floor(last / 2); }
    hv.kpage = Math.max(0, Math.min(spreads - 1, hv.kpage));
    R(0, 0, W, H, '#2f4a3a');
    for (const side of [0, 1]) { const x0 = side ? W / 2 + 2 : 5, pw = W / 2 - 7, y0 = 5, ph = H - 10;
      R(x0, y0, pw, ph, '#f7f1e1'); b.fillStyle = '#d3dcec'; for (let y = y0 + 27; y < y0 + ph - 4; y += 11) b.fillRect(x0 + 4, y, pw - 8, 0.6); b.fillStyle = 'rgba(214,92,92,0.5)'; b.fillRect(x0 + 16, y0, 0.8, ph); // 줄 · 여백 선
      const i = hv.kpage * 2 + side; if (i < n) notePage(k, TIERS[i], i, x0, y0, pw, ph - 18, !!met[TIERS[i].id]); }
    b.fillStyle = 'rgba(0,0,0,0.16)'; b.fillRect(W / 2 - 6, 5, 10, H - 10); // 가운데 접힌 그늘
    for (let y = 12; y < H - 8; y += 10) { b.fillStyle = '#a7adb8'; b.beginPath(); b.ellipse(W / 2 - 1, y, 4.5, 2, 0, 0, 7); b.fill(); } // 스프링
    const dk = { bg: '#2f4a3a', col: '#2f4a3a', fg: '#ffffff', ink: '#2f4a3a' };
    pager(k, W - 70, H - 30, hv.kpage, spreads, 'kpage', dk); // 오른쪽 쪽 아래에서 넘긴다
  }
  // ---- t113 시안 (?patrol=1) — 12-09 승민 '망자·메두사 같은 것도 · 숫자 대신 손그림과 함께': 한 시험 한 펼침
  //   왼쪽 쪽: 그 시험에서 나를 지켜보는 것 전부(감독관 + 감시 장치·망자·메두사…) — 번호 · 사진(없으면 연필 그림) · 이름 · 문장(patrol.js cast)
  //   오른쪽 쪽: 같은 번호 줄에 연필 손그림 2~3칸(위에서 본 교실 지도 · 장면). 연필 선은 시험마다 한 장으로 그려 두고(SKC) 다시 쓴다
  const SKC = {};
  function noteWrap(k, s, maxW, size) { const out = []; let cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (!cur || k.TW(t, size, 700) <= maxW) cur = t; else { out.push(cur); cur = w; } } if (cur) out.push(cur); return out; }
  function noteRows(t, W, H) { // 줄 배치: 줄마다 같은 높이 (왼쪽 글 · 오른쪽 그림이 같은 줄). 그림 칸 크기는 그 펼침에서 모두 같게
    const rows = PATROL.cast(t), top = 33, bot = H - 37, n = Math.max(1, rows.length), rh = (bot - top) / n, bw = W / 2 - 7 - 22 - 6, bh = rh - 8, G2 = 10, GV = 8;
    const fit = c => { let s = 0; for (const cols of [c, Math.ceil(c / 2)]) { const lines = Math.ceil(c / cols), cw = (bw - (cols - 1) * G2) / cols, ch = (bh - (lines - 1) * GV) / lines, w = Math.min(cw, ch / 1.1); if (cols === c ? w > s : w > s * 1.25) s = w; } return s; };
    const ps = Math.min(...rows.map(e => fit(PATROL.panels(e.sb))));
    return rows.map((e, j) => { const y = top + j * rh, c = PATROL.panels(e.sb), one = c * ps + (c - 1) * G2 <= bw + 0.01, cols = one ? c : Math.ceil(c / 2), lines = Math.ceil(c / cols), ph = Math.min(ps * 1.1, (bh - (lines - 1) * GV) / lines);
      const big = rh >= 70, mid = rh >= 44, fh = big ? Math.min(64, rh - 18) : mid ? Math.min(44, rh - 8) : Math.max(20, rh - 8), fw = Math.round(fh * 0.8);
      return { e, y, rh, fx: 27, fy: big ? y + 2 : y + (rh - fh) / 2 - 1, fw, fh, tilt: ((Object.keys(e.names)[0].length * 7) % 5 - 2) * 0.012, c, cols, lines, pw: ps, ph, py: y + 4 + Math.max(0, (bh - lines * ph - (lines - 1) * GV) / 2), big, mid }; }); }
  function noteSketch(k, t, L, W, H) { // 연필 선만 그린 투명한 한 장 (번호 · 얼굴 칸 연필 그림 · 오른쪽 손그림)
    const S = k.S || 2, key = t.id + '|' + S, hit = SKC[key]; if (hit) return hit;
    const cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S); const b = cv.getContext('2d'); b.setTransform(S, 0, 0, S, 0, 0);
    const RX = W / 2 + 2, seed = t.id.length * 17 + (t.slot || 0), ink = '#3a3e4a';
    const arrow = (pts) => { b.save(); b.strokeStyle = ink; b.globalAlpha = 0.7; b.lineWidth = 0.7; b.lineJoin = 'round'; b.beginPath(); pts.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); const [x1, y1] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 2], a = Math.atan2(y1 - y0, x1 - x0);
      b.moveTo(x1 - Math.cos(a - 0.6) * 2.6, y1 - Math.sin(a - 0.6) * 2.6); b.lineTo(x1, y1); b.lineTo(x1 - Math.cos(a + 0.6) * 2.6, y1 - Math.sin(a + 0.6) * 2.6); b.stroke(); b.restore(); };
    PATROL.legend(b, RX + 24, 11, 9, 7); // 오른쪽 쪽 위 범례: 빗금 = 내 자리
    L.forEach((r, j) => {
      for (const x0 of [5, RX]) { b.save(); b.strokeStyle = ink; b.globalAlpha = 0.75; b.lineWidth = 0.8; b.beginPath(); b.arc(x0 + 9, r.y + 9, 5.4, 0, 7); b.stroke(); b.restore(); } // 번호 동그라미 (글자는 매번 그린다)
      if (!r.e.key && r.e.ic) { b.save(); b.translate(r.fx + r.fw / 2, r.fy + r.fh / 2); b.rotate(r.tilt); PATROL.icon(b, r.e.ic, -r.fw / 2 + 3, -r.fh / 2 + 3, r.fw - 6, r.fh - 6); b.restore(); }
      const at = i => [RX + 22 + (i % r.cols) * (r.pw + 10), r.py + Math.floor(i / r.cols) * (r.ph + 8)];
      for (let i = 0; i < r.c; i++) { const [x, y] = at(i); PATROL.sketch(b, r.e.sb, i, x, y, r.pw, r.ph, seed + j * 7 + i);
        if (i + 1 < r.c) { const [x2, y2] = at(i + 1); if (y2 === y) arrow([[x + r.pw + 2, y + r.ph / 2], [x2 - 2, y + r.ph / 2]]); else arrow([[x + r.pw / 2, y + r.ph + 1], [x + r.pw / 2, y2 + r.ph / 2], [x2 + r.pw + 2, y2 + r.ph / 2]]); } } // 칸 사이 화살표 (두 줄이면 ㄱ자로 아래 줄로)
      if (j + 1 < L.length) for (const x0 of [5, RX]) { b.save(); b.strokeStyle = '#8a8f9c'; b.globalAlpha = 0.45; b.lineWidth = 0.5; b.setLineDash([2, 2]); b.beginPath(); b.moveTo(x0 + 18, r.y + r.rh - 1.5); b.lineTo(x0 + W / 2 - 13, r.y + r.rh - 1.5); b.stroke(); b.restore(); }
    });
    return (SKC[key] = cv);
  }
  function drawNotebook2(k, hv) {
    const { R, T } = k, b = k.b, W = NW, H = NH, met = G.met || {}, n = TIERS.length;
    if (!PORT.__all) { PORT.__all = 1; ['agent', 'alien', 'athene1', 'banker', 'cnproctor', 'don1', 'don2', 'ghost', 'hr3', 'medusa1', 'proctor', 'reaper', 'sangmu1', 'suneung4', 'ta2', 'yeomra'].forEach(port); }
    if (hv.kpage == null) { let last = 0; TIERS.forEach((t, i) => { if (met[t.id]) last = i; }); hv.kpage = last; } // 펼치면 마지막으로 본 시험
    hv.kpage = Math.max(0, Math.min(n - 1, hv.kpage));
    const t = TIERS[hv.kpage], ok = !!met[t.id], ink = '#262a36', soft = '#4f5462', zc = ['#7d8798', '#2a8f9a', '#7b5cc4'][Math.max(0, Math.min(2, t.act - 1))], RX = W / 2 + 2;
    R(0, 0, W, H, '#2f4a3a');
    for (const x0 of [5, RX]) { const pw = W / 2 - 7, y0 = 5, ph = H - 10; R(x0, y0, pw, ph, '#f7f1e1'); b.fillStyle = '#d3dcec'; for (let y = y0 + 27; y < y0 + ph - 4; y += 11) b.fillRect(x0 + 4, y, pw - 8, 0.6); b.fillStyle = 'rgba(214,92,92,0.5)'; b.fillRect(x0 + 16, y0, 0.8, ph); }
    T(`No.${String(hv.kpage + 1).padStart(2, '0')}`, 27, 20, 10, zc, 'left', 800);
    if (!ok) { T('???', 67, 20, 13, '#b0a890', 'left', 800); T('아직 본 적 없는 시험', W / 4 + 2, H / 2 - 6, 11, '#b0a890', 'center', 700); }
    else {
      let fs = 13; while (k.TW(t.name, fs, 800) > W / 2 - 80 && fs > 7) fs -= 0.5; T(t.name, 67, 20, fs, ink, 'left', 800);
      T('내 자리', RX + 36, 15, 8, soft, 'left', 700);
      const L = noteRows(t, W, H);
      for (const r of L) { b.save(); b.translate(r.fx + r.fw / 2, r.fy + r.fh / 2); b.rotate(r.tilt); b.fillStyle = 'rgba(0,0,0,0.12)'; b.fillRect(-r.fw / 2 + 1.5, -r.fh / 2 + 2, r.fw, r.fh); b.fillStyle = '#ffffff'; b.fillRect(-r.fw / 2, -r.fh / 2, r.fw, r.fh); if (!r.e.key) { b.fillStyle = '#efe8d6'; b.fillRect(-r.fw / 2 + 2, -r.fh / 2 + 2, r.fw - 4, r.fh - 4); } b.restore(); } // 사진 칸 (종이)
      b.drawImage(noteSketch(k, t, L, W, H), 0, 0, W, H);
      L.forEach((r, j) => { const e = r.e;
        for (const x0 of [5, RX]) T(String(j + 1), x0 + 9, r.y + 9.2, 7.5, ink, 'center', 800);
        b.save(); b.translate(r.fx + r.fw / 2, r.fy + r.fh / 2); b.rotate(r.tilt); const im = e.key && port(e.key); if (im) b.drawImage(im, -r.fw / 2 + 2, -r.fh / 2 + 2, r.fw - 4, r.fh - 4); b.fillStyle = 'rgba(240,225,170,0.75)'; b.fillRect(-9, -r.fh / 2 - 3, 18, 6); b.restore(); // 사진 + 테이프
        const tx = r.fx + r.fw + 7, mw = W / 2 - 7 + 5 - tx - 5, Z = r.big ? { ns: 12, ny: 10, ls: 9, ly: 24, lg: 11.5 } : r.mid ? { ns: 10.5, ny: 9, ls: 8, ly: 21, lg: 10 } : { ns: 9.5, ny: 7, ls: 7.5, ly: 16, lg: 8.2 };
        let ns = Z.ns; const nm = e.n > 1 ? `${e.name} ×${e.n}` : e.name; while (k.TW(nm, ns, 800) > mw && ns > 7) ns -= 0.5; T(nm, tx, r.y + Z.ny, ns, ink, 'left', 800);
        const maxL = Math.max(2, Math.min(6, Math.floor((r.rh - Z.ly + Z.lg - 3) / Z.lg))); let ls = Z.ls, lines;
        for (;;) { lines = e.lines.flatMap(s => noteWrap(k, s, mw, ls)); if (lines.length <= maxL || ls <= 6) break; ls -= 0.5; }
        lines.slice(0, maxL).forEach((s, i) => T(i === maxL - 1 && lines.length > maxL ? s + '…' : s, tx, r.y + Z.ly + i * Z.lg * ls / Z.ls, ls, soft, 'left', 700));
      });
    }
    b.fillStyle = 'rgba(0,0,0,0.16)'; b.fillRect(W / 2 - 6, 5, 10, H - 10);
    for (let y = 12; y < H - 8; y += 10) { b.fillStyle = '#a7adb8'; b.beginPath(); b.ellipse(W / 2 - 1, y, 4.5, 2, 0, 0, 7); b.fill(); }
    pager(k, W - 78, H - 30, hv.kpage, n, 'kpage', { bg: '#2f4a3a', col: '#2f4a3a', fg: '#ffffff', ink: '#2f4a3a', gap: 7 });
  }
  function surface(view, k, hv, now, hoverXY) { // 3D 표면에 그리는 화면: 노트북 · 일정표 · 폰
    if (view === 'laptop') return laptop(k, hv, now, hoverXY);
    btns = []; hover = hoverXY; (view === 'board' ? drawBoard : view === 'notebook' ? (typeof PATROL !== 'undefined' && PATROL.on ? drawNotebook2 : drawNotebook) : drawPhone)(k, hv, now); return btns; // [t113 시안 ?patrol=1] 한 시험 한 펼침 + 손그림
  }

  function screenFx(k, r, now) { // 모니터 느낌: 주사선, 화소 격자, 비스듬한 반사, 가장자리 어둠, 깜빡임
    const x = Math.round(r.x), y = Math.round(r.y), w = Math.round(r.w), h = Math.round(r.h), b = k.b;
    b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip();
    b.globalAlpha = 0.07; b.fillStyle = '#000000'; for (let yy = y; yy < y + h; yy += 2) b.fillRect(x, yy, w, 0.6);
    b.globalAlpha = 0.035; for (let xx = x; xx < x + w; xx += 3) b.fillRect(xx, y, 0.5, h);
    const roll = y + ((now * 46) % (h + 80)) - 40; b.globalAlpha = 0.05; b.fillStyle = '#ffffff'; b.fillRect(x, roll, w, 26); // 천천히 내려가는 밝은 띠
    let gr = b.createLinearGradient(x, y, x + w * 0.7, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.02)'); gr.addColorStop(0.36, 'rgba(255,255,255,0)'); b.globalAlpha = 1; b.fillStyle = gr; b.fillRect(x, y, w, h);
    gr = b.createRadialGradient(x + w / 2, y + h / 2, h * 0.45, x + w / 2, y + h / 2, w * 0.72); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,10,0.38)'); b.fillStyle = gr; b.fillRect(x, y, w, h);
    b.globalAlpha = 0.02 + 0.015 * Math.sin(now * 50); b.fillStyle = '#9fd0ff'; b.fillRect(x, y, w, h);
    b.restore(); b.globalAlpha = 1;
    if (hover && inR({ x, y, w, h }, hover)) { const [mx, my] = hover; k.poly([[mx, my], [mx, my + 11], [mx + 3, my + 8], [mx + 8, my + 8]], '#101018'); k.poly([[mx + 1, my + 2], [mx + 1, my + 8], [mx + 3, my + 6], [mx + 5, my + 6]], '#ffffff'); } // 마우스 커서
  }
  function paperFx(k, r) { // 종이 느낌: 결, 압정, 접힌 그림자
    const x = Math.round(r.x), y = Math.round(r.y), w = Math.round(r.w), h = Math.round(r.h), b = k.b;
    b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip();
    b.globalAlpha = 0.05; b.fillStyle = '#5a4020'; for (let i = 0; i < 260; i++) b.fillRect(x + (i * 97) % w, y + (i * 61) % h, 2 + (i % 5), 0.6);
    let gr = b.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, 'rgba(0,0,0,0.10)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(0.9, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,30,0,0.14)'); b.globalAlpha = 1; b.fillStyle = gr; b.fillRect(x, y, w, h);
    b.globalAlpha = 0.06; b.fillStyle = '#000000'; b.fillRect(x + w / 2 - 0.5, y + 6, 1, h - 12);
    b.restore(); b.globalAlpha = 1;
    if (!(window.HUB_CARVE && window.HUB_CARVE.pins)) for (const px of [x + 16, x + w - 16]) { k.disc(px + 1, y + 9, 5, 'rgba(0,0,0,0.35)'); k.disc(px, y + 8, 5, '#c0392b'); k.disc(px - 1, y + 7, 2, '#f08a7a'); } // 목각 고시원 방(?hubcarve=1)은 목각 압정이 종이를 잡는다
  }
  function drawMail(k, L, z) { // 우편으로 온 성적 통지표: 집어 든 종이(3D) 위에 그린다
    const doc = G.mail || G.audit; if (!doc) return null;
    if (STATE.mailImg !== doc) { const m = WORLD.mailTex(); if (G.mail) drawResultPaper(m.g, G.mail); else drawNoticePaper(m.g, G.audit); m.t.needsUpdate = true; STATE.mailImg = doc; }
    return WORLD.hubRect('mail');
  }
  function draw(k, L, hv, now, hoverXY) { // 2D 층에 그리는 건 우편뿐. 노트북·일정표·폰은 3D 표면(surface)에 그린다
    btns = []; hover = hoverXY; let rect = null;
    const z = hv.zoom * hv.zoom * (3 - 2 * hv.zoom);
    if (hv.view === 'mail') rect = drawMail(k, L, z);
    else rect = WORLD.hubRect(hv.view);
    return { btns, rect };
  }
  return { draw, laptop, surface, tv, wx: tvWx, LW, LH, BW, BH, PW, PH, NW, NH };
})();
