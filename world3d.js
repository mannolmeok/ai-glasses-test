// PROTOTYPE - NOT FOR PRODUCTION
// Question: 감독관 눈치를 보며 AI 안경으로 스캔하는 긴장감이, 장비와 시험이 함께 커지는 성장과 맞물려 엔딩까지 재밌나?
// Date: 2026-11-17
// 3D 세계: PSX풍 저해상도(640x360) 1인칭. 시험장(교실형·마주 앉는 방·고시원 노트북·허공), 감독관 여러 종, 수험생, 내 손과 시험지,
// CCTV·탐지 전파·드론·촛불·와인잔·Ω 같은 시험 장치, 허브인 고시원 방(노트북·일정표·폰으로 다가가는 카메라, 택배 상자),
// figures 줄 세우기. 그리기만 하고 규칙은 game.js가 정한다. 색은 줄이고 디더링하며, 정점은 화면 격자에 붙여 PSX처럼 떨리게 한다.
'use strict';

const WORLD = (() => {
  const LOOK_PIXEL = (new URLSearchParams(location.search).get('look') || CONFIG.look) === 'pixel'; // 3D는 그대로, 화면만 2D 픽셀 그림처럼
  const RW = LOOK_PIXEL ? 426 : 640, RH = LOOK_PIXEL ? 240 : 360; // 픽셀 그림 모드는 점을 더 크게
  const Q3 = new URLSearchParams(location.search);
  const RAW = Q3.get('raw') === '1' && !LOOK_PIXEL; // 시안 ?raw=1 (12-02 7차): '생으로' — 목각 걷기 테스트 페이지와 같은 방식(색 관리·sRGB 출력·중립 톤·환경광, 계단 없는 화면). 덧붙이는 효과(구석 그늘·가장자리 어둡게·채도·잡티·색 계단·벽 얼룩)는 하나도 없다
  if (RAW) THREE.ColorManagement.enabled = true; // 색을 만들기 전에 켠다
  const REAL = (Q3.get('psx') === '0' || RAW) && !LOOK_PIXEL; // 시안 ?psx=0: PSX 무드(저해상도 픽셀·정점 떨림·색 계단·잡티)를 빼고 선명하게. 부드러운 그림자·구석 그늘·매끈한 질감
  const NOCONE = Q3.get('cone') === '0'; // 시안 ?cone=0 (12-02 6차): 감독관·CCTV 시선(붉은·흰 빛 뿔)을 그리지 않는다
  // 시안 ?roomlook=a (12-03 8차, 승민이 고른 분위기 A '밝은 회벽'을 크레딧 없이 코드로): 보통 교실의 벽·천장을 무늬 없는 흰 칠로, 벽 아랫단 대신 낮은 나무 걸레받이.
  //   ?roomlook=a2: 거기에 창틀도 나무색으로 (분위기 그림 A처럼). 우주·저승·평행우주·서버실·밤 법정 같은 특별한 방은 그대로
  const ROOMLOOK = Q3.get('roomlook') || '', ROOMA = /^a2?$/.test(ROOMLOOK), ROOMA2 = ROOMLOOK === 'a2';
  // 시안 ?ivroom=wide (12-05, 승민이 B 고름): 마주 앉는 방(면접·스피킹)을 목각 몸집에 맞춰 다시 짓는다 — 넓은 방, 면접관 수만큼 긴 탁자(낮게, 손을 올려 둔다)와 큰 의자,
  //   나는 따로 작은 책상, 카메라는 뒤로. 홀로그램·로봇 면접관 방은 그대로. 월가 보스전 2·3페이즈 연출 자리도 이 방에 맞춰 옮긴다(boss-ibank.js layFor)
  const IVROOM = Q3.get('ivroom') === 'wide' ? 'wide' : '';
  // 넓은 면접방 치수: 방 x1·z0·z1·hy · 면접관 탁자 윗면 ty·폭 tw(면접관 1·2·3명 tw1·tw2·tw)·면접관 쪽 끝 tz0·깊이 pd · 면접관 엉덩이 z sz·의자 등받이 cz
  //   의자 간격 sx·등받이 높이 ch·폭 cw·밑 cb · 내 눈 ey·ez(1·2·3명 ez1·ez2·ez) · 내 책상 깊이 md·폭 mw(눈 0.7m 앞에서 시작) · 고개 pit·화각 fov · 면접관 엉덩이 높이 seat
  const IVW = { x1: 3.7, z0: -3.5, z1: 3.0, hy: 3.6, ty: 0.64, tw: 4.3, tw2: 3.4, tw1: 2.5, tz0: -1.22, pd: 0.9, sz: -1.3, cz: -1.64, sx: 1.45, ch: 1.27, cw: 0.74, cb: 0.45, ey: 1.2, ez: 1.8, ez2: 1.65, ez1: 1.5, md: 0.55, mw: 1.0, pit: -0.1, fov: 62, seat: 0.55 };
  const WIDE = Q3.get('room') === 'wide'; // 시안 ?room=wide: 목각 감독관 몸집에 맞춘 넓은 시험장 (통로·줄 간격·천장·창문·책상·의자 다시)
  // ?res=540|720: 3D를 그리는 해상도만 올린다 (화면 좌표·HUD·카메라 비율은 그대로 640x360 기준). 잡티·디더링·정점 떨림 격자도 같은 배율로 촘촘해진다
  const RES = LOOK_PIXEL ? 1 : Math.max(1, Math.min(3, (Number(new URLSearchParams(location.search).get('res')) || 360) / 360)), DW = Math.round(RW * RES), DH = Math.round(RH * RES);
  const W = { ok: false, RW, RH, DW, DH, REAL, RAW, WIDE };
  if (typeof THREE === 'undefined') return Object.assign(W, { init() { }, renderExam() { }, renderHub() { }, renderTitle() { }, renderFigures() { }, renderEnding() { }, renderTableau() { }, pickChoice: () => -1, pickHub: () => null, hubLabels: () => [], figureLabels: () => [], hubRect: () => null, hubUV: () => null, laptopCanvas: () => document.createElement('canvas') });

  let renderer = null, rt = null, post = null, postCam = null, postMat = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => k * k * (3 - 2 * k);
  const angTo = (a, b, k) => { const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
  const FONT = FONT_BODY; // 시험지·칠판 글자는 HUD 글꼴을 따라가지 않는다

  // ---------- 렌더러: 640x360 + 비네트·잡티·디더링 ----------
  function init(canvas) {
    try {
      THREE.ColorManagement.enabled = RAW;
      renderer = new THREE.WebGLRenderer({ canvas, antialias: RAW });
      renderer.outputColorSpace = RAW ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
      if (RAW) { renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = Number(Q3.get('rawexp')) || 1; }
      renderer.setPixelRatio(1); renderer.setSize(DW, DH, false);
      if (REAL) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; canvas.style.imageRendering = 'auto'; }
      rt = new THREE.WebGLRenderTarget(DW, DH, REAL ? { samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } : { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      rt.depthTexture = new THREE.DepthTexture(DW, DH); // 픽셀 그림 모드의 외곽선용
      post = new THREE.Scene(); postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      postMat = new THREE.ShaderMaterial({
        uniforms: { tex: { value: rt.texture }, dep: { value: rt.depthTexture }, res: { value: new THREE.Vector2(DW, DH) }, time: { value: 0 }, vig: { value: 1 }, pix: { value: LOOK_PIXEL ? 1 : 0 }, grain: { value: new URLSearchParams(location.search).get('grain') === '0' ? 0 : 1 }, nf: { value: new THREE.Vector2(0.05, 30) }, real: { value: REAL ? 1 : 0 }, fovT: { value: new THREE.Vector2(0.5, 0.3) }, dsat: { value: 0 }, emp: { value: new THREE.Vector4(0, 0, 0, 0) }, empL: { value: new THREE.Vector3(0, 1, 0) } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform sampler2D tex; uniform sampler2D dep; uniform vec2 res; uniform vec2 nf; uniform float time; uniform float vig; uniform float pix; uniform float grain; uniform float real; uniform vec2 fovT; uniform float dsat; uniform vec4 emp; uniform vec3 empL; varying vec2 vUv;
          const int PN = 36;
          float lin(vec2 uv){ float d = texture2D(dep, uv).x * 2.0 - 1.0; return 2.0 * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)); }
          vec3 nearestPal(vec3 c){ vec3 P[PN]; P[0]=vec3(0.090,0.082,0.110); P[1]=vec3(0.114,0.106,0.137); P[2]=vec3(0.141,0.133,0.169); P[3]=vec3(0.169,0.165,0.200); P[4]=vec3(0.204,0.192,0.235); P[5]=vec3(0.243,0.239,0.278); P[6]=vec3(0.298,0.290,0.337); P[7]=vec3(0.361,0.349,0.400); P[8]=vec3(0.435,0.420,0.471); P[9]=vec3(0.518,0.498,0.545); P[10]=vec3(0.608,0.584,0.631); P[11]=vec3(0.706,0.678,0.722); P[12]=vec3(0.812,0.784,0.820); P[13]=vec3(0.902,0.875,0.847); P[14]=vec3(0.957,0.933,0.902); P[15]=vec3(0.180,0.122,0.137); P[16]=vec3(0.329,0.086,0.141); P[17]=vec3(0.478,0.122,0.180); P[18]=vec3(0.659,0.188,0.247); P[19]=vec3(0.227,0.173,0.173); P[20]=vec3(0.310,0.239,0.227); P[21]=vec3(0.400,0.314,0.282); P[22]=vec3(0.502,0.400,0.353); P[23]=vec3(0.604,0.502,0.439); P[24]=vec3(0.490,0.373,0.376); P[25]=vec3(0.659,0.522,0.498); P[26]=vec3(0.788,0.655,0.612); P[27]=vec3(0.149,0.188,0.184); P[28]=vec3(0.200,0.259,0.239); P[29]=vec3(0.267,0.341,0.310); P[30]=vec3(0.145,0.165,0.239); P[31]=vec3(0.204,0.235,0.337); P[32]=vec3(0.286,0.329,0.478); P[33]=vec3(0.165,0.435,0.478); P[34]=vec3(0.247,0.722,0.769); P[35]=vec3(0.549,0.478,0.227);
            vec3 best = P[0]; float bd = 9.0; for (int i = 0; i < PN; i++) { vec3 d = (c - P[i]) * vec3(0.9, 1.1, 0.8); float e = dot(d, d); if (e < bd) { bd = e; best = P[i]; } } return best; }
          float b2(vec2 p){ return mod(2.0 * p.x + 3.0 * p.y, 4.0); }
          float bayer4(vec2 p){ vec2 q = mod(p, 4.0); return (4.0 * b2(mod(q, 2.0)) + b2(floor(q / 2.0))) / 16.0; }
          vec3 empSky(vec3 c, float up){ // [평행우주 EMP 예고] 천장에서 푸른 빛이 번져 내려온다 (emp-glitch.js sky). emp = 빛 끝의 높이 · 세기 · 흐르는 물결 · 천장에 모인 빛, up: 위를 보는 면일수록 1
            float x = vUv.x - 0.5, y = 1.0 - vUv.y, fy = emp.x * 1.22 - 0.3 * x * x;
            float m = 1.0 - smoothstep(fy - 0.22, fy, y), rip = 0.5 + 0.5 * sin(6.2832 * (y * 2.2 - emp.z));
            float a = clamp(emp.y * m * (0.72 + 0.28 * rip) * mix(0.55, 1.0, up) * mix(1.0, 0.8, y), 0.0, 1.0);
            float l = dot(c, vec3(0.3, 0.59, 0.11)); vec3 blue = mix(c * vec3(0.55, 0.74, 1.02), vec3(0.58, 0.76, 1.10) * l, 0.6) + vec3(0.13, 0.18, 0.28) * (1.0 - 0.45 * l);
            return mix(c, blue, a); }
          vec3 vpos(vec2 uv, float d){ return vec3((uv * 2.0 - 1.0) * fovT * d, -d); }
          vec3 realLook(){
            vec2 uv = vUv, e = 1.0 / res; vec4 c4 = texture2D(tex, uv); vec3 col = c4.rgb; float d0 = lin(uv), up = 0.6;
            if (d0 < nf.y * 0.6 && abs(c4.a - 0.25) > 0.06) { // 알파 0.25 = 창밖 먼 풍경(고시원·기숙사 창 유리, hub-carve.js farView): 구석 그늘을 얹지 않는다
              float dr = lin(uv + vec2(e.x, 0.0)), dl = lin(uv - vec2(e.x, 0.0)), du = lin(uv + vec2(0.0, e.y)), dd = lin(uv - vec2(0.0, e.y));
              vec3 P = vpos(uv, d0);
              vec3 dx = abs(dr - d0) < abs(dl - d0) ? vpos(uv + vec2(e.x, 0.0), dr) - P : P - vpos(uv - vec2(e.x, 0.0), dl);
              vec3 dy = abs(du - d0) < abs(dd - d0) ? vpos(uv + vec2(0.0, e.y), du) - P : P - vpos(uv - vec2(0.0, e.y), dd);
              vec3 N = normalize(cross(dx, dy)); up = smoothstep(0.05, 0.9, dot(N, empL));
              float R = 0.34 * clamp((d0 - 0.3) / 2.2, 0.12, 1.0); vec2 ruv = min(vec2(0.06), R / (2.0 * d0 * fovT)); // 가까운 책상 위는 그늘 반경을 줄인다
              float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), occ = 0.0;
              for (int i = 0; i < 16; i++) {
                float fi = float(i), a = (fi + ign) * 2.39996, r = sqrt((fi + 0.5) / 16.0);
                vec2 su = uv + vec2(cos(a), sin(a)) * r * ruv; if (su.x < 0.0 || su.y < 0.0 || su.x > 1.0 || su.y > 1.0) continue;
                vec3 v = vpos(su, lin(su)) - P; float vv = dot(v, v);
                occ += R * max(0.0, dot(v, N) - 0.004 * d0) / (vv + 0.02 * R * R) * smoothstep(R * R * 4.0, R * R, vv);
              }
              float ao = clamp(1.0 - occ * 0.1, 0.0, 1.0); ao = ao * ao;
              col *= mix(1.0, ao, 0.8 * smoothstep(0.7, 1.6, d0)); // 눈앞 책상 위(손·펜)는 구석 그늘을 빼고 진짜 그림자만
            }
            float v = smoothstep(1.05, 0.3, length((vUv - 0.5) * vec2(1.25, 1.0)));
            col *= mix(1.0 - 0.28 * vig, 1.0, v);
            col = col * 1.03;
            col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.94); // 채도는 살짝 낮춰 덜 장난감처럼
            if (emp.y > 0.001) col = empSky(col, up);
            return col;
          }
          vec3 desat(vec3 c){ float l = dot(c, vec3(0.3, 0.59, 0.11)) * 0.93; l = (l - 0.5) * 1.06 + 0.5; return mix(c, vec3(l) + vec3(-0.022, 0.006, 0.026), dsat); } // [12-15 스캔 갈래 3단계 피버] 교실 색이 빠진다: 흑백 + 차가운 회청색 (시안의 흑백 덮개를 3D 뒤처리로)
          void main(){
            if (real > 0.5) { vec3 rc = realLook(); if (dsat > 0.0001) rc = desat(rc); gl_FragColor = vec4(rc, 1.0); return; }
            vec2 px = floor(vUv * res);
            vec3 c = texture2D(tex, (px + 0.5) / res).rgb;
            if (pix > 0.5) { // 2D 픽셀 그림처럼: 밝고 따뜻하게, 정해진 색으로만, 물체 가장자리에 먹선
              vec2 uv = (px + 0.5) / res, e = 1.0 / res;
              float d0 = lin(uv), dm = max(max(abs(lin(uv + vec2(e.x, 0.0)) - d0), abs(lin(uv - vec2(e.x, 0.0)) - d0)), max(abs(lin(uv + vec2(0.0, e.y)) - d0), abs(lin(uv - vec2(0.0, e.y)) - d0)));
              float edge = smoothstep(0.035, 0.09, dm / max(d0, 0.2));
              c = pow(c, vec3(1.12)) * 0.8;
              float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 0.42) * vec3(0.97, 0.94, 1.06) + vec3(0.012, 0.008, 0.02);
              c += (bayer4(px) - 0.5) * 0.035;
              c = nearestPal(clamp(c, 0.0, 1.0));
              c = mix(c, vec3(0.09, 0.08, 0.11), edge * 0.3);
              float v2 = smoothstep(1.0, 0.35, length((vUv - 0.5) * vec2(1.25, 1.0))); c = mix(vec3(0.09, 0.083, 0.11), c, mix(0.3, 1.0, v2));
              gl_FragColor = vec4(c, 1.0); return;
            }
            float v = smoothstep(0.95, 0.25, length((vUv - 0.5) * vec2(1.25, 1.0)));
            c *= mix(1.0 - 0.5 * vig, 1.0, v);
            if (emp.y > 0.001) c = empSky(c, 0.8);
            float n = fract(sin(dot(px + floor(time * 12.0) * 7.0, vec2(12.9898, 78.233))) * 43758.5453);
            c += (n - 0.5) * 0.035 * grain;
            if (dsat > 0.0001) c = desat(c);
            if (grain > 0.5) c = floor(c * 22.0 + bayer4(px)) / 22.0; // ?grain=0: 잡티와 색 계단(22단계)을 끈다
            gl_FragColor = vec4(c, 1.0);
          }`,
        depthTest: false, depthWrite: false,
      });
      post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
      W.ok = true;
    } catch (e) { W.ok = false; W.error = String(e && e.message || e); }
  }
  function draw(scene, cam, now, vig = 1) {
    if (!W.ok) return;
    postMat.uniforms.time.value = now; postMat.uniforms.vig.value = vig; postMat.uniforms.nf.value.set(cam.near, cam.far);
    if (RAW) { realPrep(scene); rawPrep(scene); renderer.setRenderTarget(null); renderer.render(scene, cam); return; } // 생으로: 뒤 처리 없이 바로
    if (REAL) { realPrep(scene); const t = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); postMat.uniforms.fovT.value.set(t * cam.aspect, t); }
    renderer.setRenderTarget(rt); renderer.render(scene, cam);
    renderer.setRenderTarget(null); renderer.render(post, postCam);
  }

  // ---------- 재질·상자·한 덩어리 묶음 ----------
  const SNAP = new THREE.Vector2(DW / 2, DH / 2);
  function psx(m) {
    if (REAL) return m;
    m.onBeforeCompile = sh => {
      sh.uniforms.snapRes = { value: SNAP };
      sh.vertexShader = 'uniform vec2 snapRes;\n' + sh.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n  gl_Position.xy = floor(gl_Position.xy / gl_Position.w * snapRes + 0.5) / snapRes * gl_Position.w;');
    };
    m.customProgramCacheKey = () => 'psx';
    return m;
  }
  const PXD = LOOK_PIXEL && window.PX ? window.PX : null, PXT = {};
  // ---- 리얼 그림 도우미 ----
  let GRAIN = null;
  function grainTex() { // 칠한 벽·나무·쇠 위의 아주 옅은 얼룩과 결 (밝기 0.92~1.05)
    if (GRAIN) return GRAIN;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = seeded(5);
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const v = 200 + Math.floor(r() * 55); g.fillStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.08})`; const w = 6 + r() * 40; g.fillRect(r() * 256, r() * 256, w, 2 + r() * 10); }
    for (let i = 0; i < 2400; i++) { const v = Math.floor(r() * 255); g.fillStyle = `rgba(${v},${v},${v},0.05)`; g.fillRect(r() * 256, r() * 256, 1, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return (GRAIN = t);
  }
  function realDetail(m) {
    if (RAW) return m; // 생으로: 벽·나무 얼룩을 얹지 않는다
    const tex = grainTex();
    m.onBeforeCompile = sh => {
      sh.uniforms.grainMap = { value: tex };
      sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normal;');
      sh.fragmentShader = 'uniform sampler2D grainMap; varying vec3 vWp; varying vec3 vWn;\n' + sh.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n  { vec3 an = abs(vWn); vec2 tuv = an.y > 0.5 ? vWp.xz : an.x > 0.5 ? vWp.zy : vWp.xy; diffuseColor.rgb *= texture2D(grainMap, tuv * 0.9).rgb * 1.04; }');
    };
    m.customProgramCacheKey = () => 'realgrain';
    return m;
  }
  let RAWENV = null; const RAWSEEN = new WeakMap();
  function rawPrep(scene) { // 생으로: 테스트 페이지와 같은 은은한 방 환경광(무광 나무에 부드럽게 비침) + 그림·글씨 텍스처를 sRGB로 읽게
    if (!scene.environment) {
      if (!RAWENV) { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
        es.add(new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshBasicMaterial({ color: 0x8e959a, side: THREE.BackSide })));
        for (const [x, y, z, w, h, d, c] of [[0, 2.95, 0, 6, 0.05, 6, 0xffffff], [-4.95, 1.4, 0, 0.05, 2.2, 6, 0xdfe9f3], [4.95, 1.4, 1, 0.05, 1.6, 3, 0xfff0dc]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); es.add(m); }
        RAWENV = pm.fromScene(es, 0.04).texture; pm.dispose(); }
      scene.environment = RAWENV;
    }
    scene.traverse(o => { if (!o.material) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { if (RAWSEEN.has(m) && RAWSEEN.get(m) === m.map) continue; RAWSEEN.set(m, m.map); // 매 장면 훑되, 이미 본 재질은 건너뛴다 (나중에 붙는 그림도 놓치지 않게)
      for (const k of ['map', 'emissiveMap']) { const t = m[k]; if (t && !t.isRenderTargetTexture && !t.isDepthTexture && t.colorSpace !== THREE.SRGBColorSpace) { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; } } } });
  }
  let REALN = 0;
  function realPrep(scene) { // 리얼: 물건마다 그림자를 드리우고 받게 한다 (빛나는 것·투명한 것·얇은 판은 드리우지 않는다). 새로 생긴 물건도 가끔 다시 훑는다
    if (scene.userData.realAt && (++REALN % 20)) return; scene.userData.realAt = 1;
    scene.traverse(o => {
      if (!o.isMesh || o.userData.realOk) return; o.userData.realOk = 1;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return;
      const basic = m.isMeshBasicMaterial || m.isPointsMaterial || m.isShaderMaterial, thin = o.geometry && o.geometry.type === 'PlaneGeometry';
      o.receiveShadow = !basic && !m.transparent; o.castShadow = !basic && !m.transparent && !thin && !o.userData.noCast;
    });
  }
  function shadowFit(light, box, size, pad = 0.5) { // 방 상자(바닥~천장) 전체가 그림자 카메라 안에 들어오게
    const c = new THREE.Vector3((box.X0 + box.X1) / 2, 0, (box.Z0 + box.Z1) / 2), dir = light.position.clone().normalize();
    light.target.position.copy(c); light.position.copy(c).addScaledVector(dir, 30); light.updateMatrixWorld(); light.target.updateMatrixWorld();
    const cam = light.shadow.camera; cam.position.copy(light.position); cam.lookAt(c); cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const x of [box.X0, box.X1]) for (const y of [box.y0 == null ? 0 : box.y0, box.HY]) for (const z of [box.Z0, box.Z1]) { const p = new THREE.Vector3(x, y, z).applyMatrix4(inv); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, -p.z); z1 = Math.max(z1, -p.z); }
    Object.assign(cam, { left: x0, right: x1, bottom: y0, top: y1, near: Math.max(0.1, z0 - pad), far: z1 + 0.5 }); cam.updateProjectionMatrix();
    light.castShadow = true; light.shadow.mapSize.set(size, size); light.shadow.bias = -0.0004; light.shadow.normalBias = 0.02; light.shadow.radius = 3;
  }
  function realFloorTex(kind) { // 바닥: 고운 나무 마루·타일·쇠판 (1장 = 1.6m)
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = seeded(kind.length * 7 + 3);
    if (kind === 'wood' || kind === 'darkwood') {
      const base = kind === 'wood' ? [156, 110, 74] : [104, 72, 50];
      for (let i = 0; i < 8; i++) { const off = Math.floor(r() * N);
        for (const x0 of [off - N, off]) { const k = 0.9 + r() * 0.16, col = base.map(v => Math.round(v * k)); g.fillStyle = `rgb(${col})`; g.fillRect(x0, i * 64, N, 64);
          for (let j = 0; j < 14; j++) { const y = i * 64 + 4 + r() * 56; g.strokeStyle = `rgba(${base.map(v => Math.round(v * 0.62))},${0.12 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x0, y); for (let x = 0; x <= N; x += 24) g.lineTo(x0 + x, y + Math.sin((x + j * 40) * 0.013) * (1 + r() * 2.5)); g.stroke(); } }
        g.fillStyle = 'rgba(40,26,16,.55)'; g.fillRect(0, i * 64 + 63, N, 1.5); g.fillRect(off, i * 64, 1.5, 64); }
    } else if (kind === 'metal') {
      g.fillStyle = '#5e6676'; g.fillRect(0, 0, N, N);
      for (let i = 0; i < 1600; i++) { const v = 80 + r() * 60; g.fillStyle = `rgba(${v},${v + 6},${v + 16},.25)`; g.fillRect(r() * N, r() * N, 20 + r() * 80, 1); }
      g.fillStyle = 'rgba(30,34,42,.8)'; g.fillRect(0, N / 2 - 2, N, 4); g.fillRect(N / 2 - 2, 0, 4, N);
      g.fillStyle = '#9aa3b4'; for (const [x, y] of [[20, 20], [N / 2 - 20, 20], [20, N / 2 - 20], [N / 2 - 20, N / 2 - 20]]) for (const [ox, oy] of [[0, 0], [N / 2, 0], [0, N / 2], [N / 2, N / 2]]) { g.beginPath(); g.arc(x + ox, y + oy, 4, 0, 7); g.fill(); }
    } else {
      const dark = kind !== 'tile', a = dark ? [60, 64, 78] : [190, 195, 202];
      for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) { const k = 0.95 + r() * 0.08; g.fillStyle = `rgb(${a.map(v => Math.round(v * k))})`; g.fillRect(tx * N / 2, ty * N / 2, N / 2, N / 2);
        for (let i = 0; i < 260; i++) { const v = r() < 0.5 ? 0.88 : 1.08; g.fillStyle = `rgba(${a.map(x => Math.round(x * v))},.35)`; g.beginPath(); g.arc(tx * N / 2 + r() * N / 2, ty * N / 2 + r() * N / 2, 1 + r() * 5, 0, 7); g.fill(); } }
      g.fillStyle = dark ? 'rgba(20,22,28,.9)' : 'rgba(120,124,132,.9)'; g.fillRect(0, 0, N, 3); g.fillRect(0, N / 2 - 1.5, N, 3); g.fillRect(0, 0, 3, N); g.fillRect(N / 2 - 1.5, 0, 3, N);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function pxTex(src, rx = 1, ry = 1) { // data URL 그림을 점 그대로 보이는 텍스처로
    const key = src.length + ':' + src.slice(-24) + rx + ',' + ry; if (PXT[key]) return PXT[key];
    const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    const img = new Image(); img.onload = () => { t.image = img; t.needsUpdate = true; }; img.src = src; return (PXT[key] = t);
  }
  const PXGEO = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), PXMAT = {}; let PXDESK = null;
  function pxSprite(name, height) { // 발이 바닥에 닿는 세워 둔 그림 한 장
    const d = PXD.sprites[name]; if (!PXMAT[name]) PXMAT[name] = new THREE.MeshBasicMaterial({ map: pxTex(d.src), alphaTest: 0.5, side: THREE.DoubleSide, color: 0xe4e0dc });
    const m = new THREE.Mesh(PXGEO, PXMAT[name]); m.scale.set(height * d.w / d.h, height, 1); m.userData.w = height * d.w / d.h; return m;
  }
  function psxDetail(m) { // 모든 면에 손그림 결을 곱한다 (세계 좌표 기준이라 UV가 없어도 된다)
    const tex = pxTex(PXD.tex.detail);
    m.onBeforeCompile = sh => {
      sh.uniforms.snapRes = { value: SNAP }; sh.uniforms.detailMap = { value: tex };
      sh.vertexShader = 'uniform vec2 snapRes; varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n  vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normal;\n  gl_Position.xy = floor(gl_Position.xy / gl_Position.w * snapRes + 0.5) / snapRes * gl_Position.w;');
      sh.fragmentShader = 'uniform sampler2D detailMap; varying vec3 vWp; varying vec3 vWn;\n' + sh.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n  { vec3 an = abs(vWn); vec2 tuv = an.y > 0.5 ? vWp.xz : an.x > 0.5 ? vWp.zy : vWp.xy; diffuseColor.rgb *= texture2D(detailMap, tuv * 0.45).rgb * 1.2; }');
    };
    m.customProgramCacheKey = () => 'psxd';
    return m;
  }
  const GEN_ROOM = (new URLSearchParams(location.search).get('assets') || CONFIG.room_assets) === 'gen' && window.MODELS && window.MODELS.desk; // 시험장을 생성 모델로
  const DESK_YAW = 0, STU_YAW = { stu1: Math.PI + 0.878, stu2: Math.PI + 0.95, stu3: Math.PI + 0.9 }, PROCTOR_YAW = 0; // 모델이 비스듬히 만들어져서 Blender 위에서 본 각도로 맞췄다 // 생성 모델이 바라보는 방향 보정
  const MODEL_CACHE = {}; let GENWIN = null;
  function modelInst(name) { // 같은 모델을 여러 번 세울 때 도형과 재질을 함께 쓴다
    if (!(name in MODEL_CACHE)) MODEL_CACHE[name] = modelMesh(name);
    const b = MODEL_CACHE[name]; return b ? new THREE.Mesh(b.geometry, b.material) : null;
  }
  function animMesh(name) { // 구워 둔 정점 애니메이션(걷기): 프레임 사이를 이어 붙여 움직인다
    const d = window.MODELS && window.MODELS[name]; if (!d) return null;
    const bin = b64 => { const s2 = atob(b64), a = new Uint8Array(s2.length); for (let i = 0; i < s2.length; i++) a[i] = s2.charCodeAt(i); return a.buffer; };
    if (!d._pos) { d._pos = new Int16Array(bin(d.pos)); d._uv = new Float32Array(bin(d.uv)); d._idx = new Uint16Array(bin(d.idx)); d._mat = psx(new THREE.MeshLambertMaterial({ color: 0xffffff }));
      const img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; d._mat.map = t; d._mat.needsUpdate = true; }; img.src = d.tex; }
    const g = new THREE.BufferGeometry(), pos = new Float32Array(d.n * 3), attr = new THREE.BufferAttribute(pos, 3);
    g.setAttribute('position', attr); g.setAttribute('uv', new THREE.BufferAttribute(d._uv, 2)); g.setIndex(new THREE.BufferAttribute(d._idx, 1));
    const mesh = new THREE.Mesh(g, d._mat), n3 = d.n * 3; mesh.frustumCulled = false;
    mesh.userData.pose = (t, moving) => {
      const f = moving ? (t / d.dur * d.frames) % d.frames : d.stand, i0 = Math.floor(f) % d.frames, i1 = (i0 + 1) % d.frames, k = moving ? f - Math.floor(f) : 0, a = i0 * n3, b = i1 * n3, P = d._pos, q = 1 / d.q;
      if (mesh.userData.key === i0 + ':' + k.toFixed(2)) return; mesh.userData.key = i0 + ':' + k.toFixed(2);
      for (let i = 0; i < n3; i++) pos[i] = (P[a + i] + (P[b + i] - P[a + i]) * k) * q;
      attr.needsUpdate = true; if (!mesh.userData.nrm) { g.computeVertexNormals(); mesh.userData.nrm = 1; }
    };
    mesh.userData.pose(0, false);
    return mesh;
  }
  const MATS = new Map();
  function mat(color) { if (!MATS.has(color)) MATS.set(color, psx(new THREE.MeshLambertMaterial({ color, flatShading: true }))); return MATS.get(color); }
  function ownMat(color, extra) { return psx(new THREE.MeshLambertMaterial(Object.assign({ color, flatShading: true }, extra || {}))); }
  const glowMat = color => new THREE.MeshBasicMaterial({ color, fog: false });
  let LAMPM = null;
  // ---------- [평행우주 EMP 예고] 천장 등: 먼저 푸르게 물들고, 등마다 빛기둥이 아래로 자란다 (앞·옆을 볼 때 '천장에서 온다'가 읽히게). 세기는 emp-glitch.js sky ----------
  let EMPL = null;
  function empLamps(sc, at, HY, m) { // at: 등 자리 [x, z] 목록, m: 이 방 등만 쓰는 재질
    const top = HY - 0.07, len = Math.max(0.6, top - 1.5), pos = [], v = [], idx = []; // 기둥 끝은 앉은 눈높이보다 위: 시험지를 볼 때는 화면에 안 들어온다
    for (const [x, z] of at) { const b = pos.length / 3; for (const [k, y, t] of [[1, top, 0], [2.1, top - len, 1]]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + sx * 0.25 * k, y, z + sz * 0.6 * (1 + (k - 1) * 0.45)); v.push(t); }
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(b + i, b + j, b + 4 + i, b + j, b + 4 + j, b + 4 + i); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('t', new THREE.Float32BufferAttribute(v, 1)); g.setIndex(idx);
    const sm = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, f: { value: 0 } }, vertexShader: 'attribute float t; varying float vT; void main(){ vT = t; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float k; uniform float f; varying float vT; void main(){ float a = k * pow(1.0 - vT, 1.4) * (1.0 - smoothstep(f - 0.4, f, vT)); gl_FragColor = vec4(vec3(0.42, 0.68, 1.0) * a, 1.0); }', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const o = new THREE.Mesh(g, sm); o.visible = false; o.frustumCulled = false; sc.add(o); EMPL = { sc, o, sm, m, base: m.color.clone(), blue: new THREE.Color(0.64, 0.86, 1.0) };
  }
  function empLight(s) { // s: 지금 예고 (없으면 원래대로)
    const L = EMPL; if (!L || L.sc !== EX.scene) return; const k = s ? s.top : 0; L.m.color.copy(L.base).lerp(L.blue, Math.min(1, k * 2.2)); L.o.visible = k > 0.01; L.sm.uniforms.k.value = 0.62 * k; L.sm.uniforms.f.value = s ? 0.35 + 1.05 * s.f * (1 - 0.75 * s.g) : 0;
  }
  const UNIT = new THREE.BoxGeometry(1, 1, 1), UNI = UNIT.clone().toNonIndexed();
  function bx(parent, w, h, d, color, x, y, z, m) { const o = new THREE.Mesh(UNIT, m || mat(color)); o.scale.set(w, h, d); o.position.set(x, y, z); parent.add(o); return o; }
  const MOLE2 = !!new URLSearchParams(location.search).get('mole2'); // 시안: 앞자리 비밀 감독관 새 연출 (글씨 없이 의자째 떨다가 돌아본다)
  function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
  const PLAINGLOW = Number('0x' + (Q3.get('wallglow') || '5c5b58')); // 리얼 그림의 흰 칠 벽: 방 안에서 되비친 빛만큼 스스로 밝게 (리얼 그림은 벽에 닿는 빛이 적어 흰 벽이 잿빛이 된다). ?wallglow=점검용
  function batch(plain) { // plain: 리얼 그림에서도 얼룩(realDetail)을 얹지 않는다 (흰 칠 벽)
    const P = [], N = [], C = [];
    return {
      box(w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) {
        _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(w, h, d));
        const g = UNI.clone().applyMatrix4(_m), c = new THREE.Color(color), p = g.attributes.position.array, n = g.attributes.normal.array;
        for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
        for (let i = 0; i < p.length / 3; i++) C.push(c.r, c.g, c.b);
        g.dispose();
      },
      mesh() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        return new THREE.Mesh(g, (PXD ? psxDetail : REAL && !plain ? realDetail : psx)(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: plain && REAL && !RAW ? PLAINGLOW : 0x000000 })));
      },
    };
  }
  function canvasTex(w, h, smooth) {
    if (REAL) smooth = true; // 리얼: 그림판 글씨·그림도 부드럽게 늘린다
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
    t.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
    t.generateMipmaps = !!smooth; if (smooth) t.anisotropy = 4;
    return { c, g: c.getContext('2d'), t };
  }
  function plane(parent, w, h, material, x, y, z, rx = 0, ry = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); parent.add(m); return m; }
  function seeded(n) { let s = n * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function disposeScene(sc) {
    if (!sc) return;
    sc.traverse(o => {
      if (o.geometry && o.geometry !== UNIT) o.geometry.dispose(); if (o.isInstancedMesh || o.isLight) o.dispose(); if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); // [12-17] 묶음 물건의 자리 자료 · 조명의 그림자 그림 · 뼈 자료도 같이 비운다 (안 비우면 시험마다 쌓인다)
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) { if ([...MATS.values()].includes(m)) continue; if (m.map) m.map.dispose(); m.dispose(); }
    });
  }

  // ---------- 감독관 ----------
  const SKIN = 0xdcae88;
  const STAFF_LOOK = {
    homeroom: { top: 0xd9705f, sleeve: 0xc8604f, leg: 0x2f3b62, skirt: true, shirt: 0xf6efe4, hair: 'bun', hairC: 0x3a2418, prop: 'book' },
    dean: { top: 0x33405f, sleeve: 0x2b3650, leg: 0x2a3350, shirt: 0xf3f3ee, tie: 0xb8362e, hair: 'bald', hairC: 0x33261f, glasses: 'metal', prop: 'clipboard' },
    suneung: { top: 0x7d8796, sleeve: 0xeeeeea, leg: 0x3b3f4a, shirt: 0xf1f1ec, hair: 'spiky', hairC: 0x1d1a22, prop: 'wand', badge: true },
    agent: { top: 0x1f2129, sleeve: 0x1b1d24, leg: 0x15161c, shirt: 0xf4f4f0, tie: 0x111216, hair: 'buzz', hairC: 0x2a2420, glasses: 'sun', prop: 'cross', ear: true },
    ta: { top: 0x5a6a8a, sleeve: 0x55657f, leg: 0x2a2f3a, shirt: 0x5a6a8a, hair: 'spiky', hairC: 0x221c1a, prop: 'clipboard', hood: true },
    prof: { top: 0x7a5a3a, sleeve: 0x6a4a2e, leg: 0x3a332c, shirt: 0xeee8da, tie: 0x2a4a3a, hair: 'bald', hairC: 0xb8b4ac, glasses: 'metal', prop: 'book' },
    teacher: { top: 0x3f7a5a, sleeve: 0x3a7052, leg: 0x3a4a62, shirt: 0xf0ece0, hair: 'bun', hairC: 0x7a4a2a, prop: 'mug', skin: 0xe8c4a0 },
    cnproctor: { top: 0xf2f2ee, sleeve: 0xe8e8e4, leg: 0x23262e, shirt: 0xf2f2ee, hair: 'buzz', hairC: 0x15131a, prop: 'wand', armband: 0xc0282a },
    don: { top: 0x15141a, sleeve: 0x1a1920, leg: 0x15141a, shirt: 0xf4f4f0, tie: 0xe8e8e4, robe: true, hair: 'bald', hairC: 0xd8d6d0, glasses: 'metal', skin: 0xe8c8b0 },
    don2: { top: 0x15141a, sleeve: 0x1a1920, leg: 0x15141a, shirt: 0xf4f4f0, robe: true, hair: 'bun', hairC: 0x8a6a4a, skin: 0xead0b8 },
    judge: { top: 0x1a1a1e, sleeve: 0x16161a, leg: 0x1a1a1e, shirt: 0xf4f4f0, tie: 0x7a1a2a, hair: 'buzz', hairC: 0x2a2420, prop: 'tastevin' },
    banker: { top: 0x1c2238, sleeve: 0x181d30, leg: 0x1c2238, shirt: 0xf4f4f0, tie: 0x2a4a8a, hair: 'buzz', hairC: 0x3a3028, glasses: 'metal' },
    alien: { top: 0xa8b4c8, sleeve: 0x98a4b8, leg: 0x6a7488, shirt: 0xa8b4c8, hair: 'none', skin: 0x7ad06a, eyes3: true, antenna: true },
    reaper: { top: 0x101014, sleeve: 0x0c0c10, leg: 0x101014, shirt: 0x101014, robe: true, hair: 'none', skin: 0xd8d4cc, hat: 'gat' },
    yeomra: { top: 0x9a1a1a, sleeve: 0x8a1616, leg: 0x9a1a1a, shirt: 0xd8b04a, robe: true, hair: 'none', skin: 0xc89a7a, hat: 'crown', beard: 0x15131a, big: 1.25 },
  };
  function gazeCone() { // 시선 예측 장비가 그리는 시선: 머리에서 앞으로 퍼지는 반투명 원뿔
    const g = new THREE.ConeGeometry(0.25, 1, 14, 1, true); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
    m.visible = false; return m;
  }
  function makeHuman(o) {
    const root = new THREE.Group(), body = pivot(root, 0, 0, 0), legs = [], arms = [], props = [], skin = o.skin || SKIN;
    if (o.big) body.scale.setScalar(o.big);
    for (const s of [-1, 1]) {
      const p = pivot(body, s * 0.08, 0.84, 0);
      if (o.skirt) bx(p, 0.09, 0.6, 0.1, 0xc9a07e, 0, -0.52, 0); else if (!o.robe) bx(p, 0.12, 0.82, 0.14, o.leg, 0, -0.41, 0);
      bx(p, 0.13, 0.06, 0.22, 0x1b1b20, 0, -0.81, 0.04); legs.push(p);
    }
    if (o.skirt) bx(body, 0.36, 0.34, 0.26, o.leg, 0, 0.74, 0);
    if (o.robe) bx(body, 0.44, 0.84, 0.3, o.top, 0, 0.44, 0);
    bx(body, 0.4, 0.6, 0.22, o.top, 0, 1.12, 0);
    bx(body, 0.12, 0.34, 0.012, o.shirt, 0, 1.27, 0.112);
    if (o.tie) bx(body, 0.04, 0.26, 0.012, o.tie, 0, 1.25, 0.12);
    if (o.hood) bx(body, 0.3, 0.12, 0.1, o.top, 0, 1.42, -0.12);
    if (o.badge) { bx(body, 0.1, 0.12, 0.012, 0xffffff, 0.1, 1.12, 0.118); bx(body, 0.1, 0.03, 0.013, 0x3b6fd6, 0.1, 1.15, 0.12); }
    else if (!o.robe && !o.antenna) { bx(body, 0.08, 0.1, 0.012, 0xffffff, 0.11, 1.14, 0.118); bx(body, 0.08, 0.025, 0.013, 0x3b6fd6, 0.11, 1.16, 0.12); } // 감독관 명찰
    if (o.prop === 'tastevin') { bx(body, 0.07, 0.012, 0.07, 0xd8dce4, 0, 1.05, 0.125); bx(body, 0.01, 0.2, 0.01, 0xd8dce4, 0, 1.18, 0.12); }
    for (const s of [-1, 1]) {
      const p = pivot(body, s * 0.25, 1.38, 0);
      bx(p, 0.09, 0.56, 0.11, o.sleeve, 0, -0.28, 0); bx(p, 0.08, 0.1, 0.09, skin, 0, -0.6, 0);
      if (s < 0 && o.armband) bx(p, 0.1, 0.08, 0.12, o.armband, 0, -0.14, 0);
      if (s > 0 && o.prop === 'wand') { bx(p, 0.035, 0.32, 0.035, 0x1d1d22, 0, -0.68, 0.1); bx(p, 0.06, 0.08, 0.05, 0xe7c13a, 0, -0.84, 0.12); }
      if (s > 0 && o.prop === 'clipboard') { bx(p, 0.2, 0.26, 0.015, 0x8a5a32, 0, -0.62, 0.08); bx(p, 0.17, 0.2, 0.004, 0xf4f1e6, 0, -0.63, 0.09); }
      if (s > 0 && o.prop === 'mug') { bx(p, 0.07, 0.09, 0.07, 0xf4f4f0, 0, -0.66, 0.06); bx(p, 0.02, 0.05, 0.03, 0xf4f4f0, 0.045, -0.66, 0.06); }
      if (s < 0 && o.prop === 'book') props.push(bx(p, 0.16, 0.22, 0.03, 0xf4efe2, 0, -0.62, 0.08), bx(p, 0.02, 0.22, 0.035, 0xc45f54, 0, -0.62, 0.08));
      arms.push(p);
    }
    bx(body, 0.08, 0.06, 0.08, skin, 0, 1.45, 0);
    const head = pivot(body, 0, 1.6, 0);
    bx(head, 0.2, 0.24, 0.21, skin, 0, 0, 0);
    const H = o.hairC;
    if (o.hair === 'bald') { bx(head, 0.03, 0.08, 0.15, H, -0.105, 0.0, -0.02); bx(head, 0.03, 0.08, 0.15, H, 0.105, 0.0, -0.02); bx(head, 0.21, 0.08, 0.05, H, 0, -0.02, -0.09); }
    else if (o.hair === 'buzz') { bx(head, 0.21, 0.04, 0.22, H, 0, 0.12, 0); bx(head, 0.21, 0.14, 0.04, H, 0, 0.05, -0.095); }
    else if (o.hair !== 'none') {
      bx(head, 0.21, 0.07, 0.22, H, 0, 0.12, -0.005); bx(head, 0.21, 0.2, 0.05, H, 0, 0.02, -0.09);
      bx(head, 0.03, 0.12, 0.17, H, -0.105, 0.04, -0.02); bx(head, 0.03, 0.12, 0.17, H, 0.105, 0.04, -0.02);
      if (o.hair === 'bun') bx(head, 0.1, 0.1, 0.08, H, 0, 0.08, -0.15);
      if (o.hair === 'spiky') for (const sx of [-0.06, 0, 0.06]) bx(head, 0.05, 0.07, 0.07, H, sx, 0.17, 0.02);
    }
    const eyeC = o.eyeC || 0x15151a;
    for (const s of [-1, 1]) { bx(head, 0.035, 0.022, 0.01, eyeC, s * 0.048, 0.02, 0.108); if (o.hair !== 'none') bx(head, 0.05, 0.01, 0.01, H, s * 0.048, 0.055, 0.108); }
    if (o.eyes3) { bx(head, 0.04, 0.03, 0.01, 0x15151a, 0, 0.075, 0.108); bx(head, 0.02, 0.012, 0.012, 0xffffff, 0.006, 0.08, 0.11); }
    if (o.antenna) for (const s of [-1, 1]) { bx(head, 0.012, 0.14, 0.012, 0x4a7a3a, s * 0.06, 0.18, 0); bx(head, 0.035, 0.035, 0.035, 0xff5a8a, s * 0.06, 0.26, 0, glowMat(0xff6a9a)); }
    if (o.glasses === 'metal') { for (const s of [-1, 1]) { bx(head, 0.06, 0.008, 0.006, 0x8a8f99, s * 0.048, 0.04, 0.114); bx(head, 0.06, 0.006, 0.006, 0x8a8f99, s * 0.048, 0.0, 0.114); } bx(head, 0.03, 0.006, 0.006, 0x8a8f99, 0, 0.03, 0.114); }
    if (o.glasses === 'sun') { bx(head, 0.17, 0.045, 0.01, 0x15161c, 0, 0.02, 0.112); }
    if (o.ear) bx(head, 0.02, 0.03, 0.02, 0xe8e8e8, 0.108, -0.01, 0.0);
    if (o.hat === 'gat') { bx(head, 0.44, 0.012, 0.44, 0x0c0c10, 0, 0.13, 0); bx(head, 0.17, 0.15, 0.17, 0x0c0c10, 0, 0.21, 0); bx(head, 0.004, 0.2, 0.004, 0x3a3a40, 0.1, 0.02, 0.1); }
    if (o.hat === 'crown') { bx(head, 0.24, 0.12, 0.22, 0x15131a, 0, 0.17, 0); bx(head, 0.34, 0.02, 0.26, 0x15131a, 0, 0.24, 0); for (const sx of [-0.14, -0.07, 0, 0.07, 0.14]) bx(head, 0.012, 0.09, 0.012, 0xd8b04a, sx, 0.19, 0.13); }
    if (o.beard) bx(head, 0.16, 0.12, 0.06, o.beard, 0, -0.14, 0.08);
    else bx(head, 0.05, 0.012, 0.01, 0x9a5a4a, 0, -0.07, 0.108);
    const cone = gazeCone(); cone.position.set(0, 0.02, 0.11); head.add(cone);
    return { root, body, legs, arms, props, head, cone, look: o, yaw: Math.PI, headYaw: 0, headPitch: 0, last: 0 };
  }
  function makeRobot() { // 목각 로봇 (12-16 고른 모양): 떠 있는 받침, 법복처럼 겹친 옷깃, 가운데 렌즈와 옆머리까지 감아 도는 눈 유리. 머리·팔 축과 시선 자리는 예전 상자 로봇 그대로
    const root = new THREE.Group(), body = pivot(root, 0, 0, 0), head = pivot(body, 0, 1.12, 0), arms = [-1, 1].map(s => pivot(body, 0.3 * s, 0.88, 0));
    const paint = (PXD ? psxDetail : REAL ? realDetail : psx)(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x060404 })), visorMat = glowMat(0x7a1f2c), glow = glowMat(0xff3048);
    const bone = 0xf5dec2, rim = 0xffedcf, slate = 0x454761, ink = 0x171822, brass = 0xe49953, oak = 0x824832;
    const lots = new Map(); // 붙일 축 → 재질 → 삼각형 (mm). 축·재질마다 한 덩어리로 묶는다
    function tri(part, m, color, a, b, d) {
      if (!lots.has(part)) lots.set(part, new Map()); const lot = lots.get(part); if (!lot.has(m)) lot.set(m, { p: [], c: [] });
      const o = lot.get(m), c = new THREE.Color(color).multiplyScalar(0.98 + 0.085 * Math.sin(o.p.length * 1.4)); for (const v of [a, b, d]) { o.p.push(...v); o.c.push(c.r, c.g, c.b); } // 면마다 밝기를 조금씩 달리한다
    }
    // 물레로 깎듯 단면을 쌓는다. rows: [높이, 가로 반지름, 앞뒤 반지름, 색, 옆으로, 앞으로, 앞쪽 기울임] · n 모서리 수 · curve 1 이면 둥글고 작을수록 네모 · lie: 높이 대신 앞뒤(z)로 쌓는다
    function mill(part, rows, n = 10, m = paint, curve = 0.72, lie = 0) {
      let prev; const pow = x => Math.sign(x) * Math.pow(Math.abs(x), curve);
      for (const [y, w, h, color, x = 0, z = 0, tilt = 0] of rows) {
        const ring = Array.from({ length: n }, (_, j) => { const a = (j + 0.5) * 2 * Math.PI / n, u = pow(Math.sin(a)), v = pow(Math.cos(a)); return lie ? [x + w * u, z + h * v, y + tilt * v] : [x + w * u, y + tilt * v, z + h * v]; });
        const face = (a, b, d) => lie ? tri(part, m, color, a, d, b) : tri(part, m, color, a, b, d);
        for (let j = 0; j < n; j++) { const k = (j + 1) % n; if (prev) { face(prev[j], prev[k], ring[k]); face(prev[j], ring[k], ring[j]); } else if (j > 0 && j < n - 1) face(ring[0], ring[k], ring[j]); }
        prev = ring; if (y === rows.at(-1)[0]) for (let j = 1; j < n - 1; j++) face(ring[0], ring[j], ring[j + 1]);
      }
    }
    const disc = (part, y, rows, m = paint, n = 10) => mill(part, rows.map(([z, r, c]) => [z, r, r, c, 0, y]), n, m, 1, 1); // 앞을 보는 둥근 판 (렌즈)
    // 받침과 밑의 빛, 몸통, 앞뒤 껍데기, 목
    mill(body, [[114, 112, 100, ink], [154, 175, 153, slate], [183, 182, 162, brass], [223, 150, 133, slate], [248, 96, 80, ink], [347, 96, 74, ink]]);
    mill(body, [[109, 103, 95, ink], [137, 147, 140, ink]], 12, glow);
    mill(body, [[310, 176, 125, ink], [336, 205, 138, brass], [412, 187, 129, slate], [575, 151, 98, slate], [772, 181, 121, slate], [885, 180, 110, ink], [931, 147, 94, slate], [1000, 67, 62, ink]]);
    mill(body, [[524, 150, 135, oak, 0, 12, -38], [647, 194, 171, bone, 0, 10, -40], [820, 211, 183, bone, 0, 9, -15], [893, 192, 147, rim], [921, 135, 103, bone]]);
    mill(body, [[912, 112, 80, ink], [945, 126, 100, brass], [971, 92, 81, slate]]);
    for (const s of [-1, 1]) { // 겹친 옷깃: 따뜻한 테두리 둘과 어두운 목
      const a = [0, 617, 198], b = [s * 146, 889, 136], c = [s * 68, 918, 127], d = [0, 892, 181], mid = [s * 94, 807, 199], end = [s * 111, 804, 194], patch = (u, v, w, color) => s > 0 ? tri(body, paint, color, u, v, w) : tri(body, paint, color, w, v, u);
      patch(a, mid, d, slate); patch(d, mid, b, ink); patch(b, c, d, slate); patch(a, end, mid, brass); patch(mid, end, b, brass);
    }
    disc(body, 755, [[168, 71, oak], [207, 57, brass], [215, 46, ink]], paint, 8); disc(body, 755, [[216, 26, ink], [222, 19, ink]], glow, 8); // 가슴의 등
    for (const [i, a] of arms.entries()) { const s = 2 * i - 1; // 팔: 손끝부터 어깨까지, 그 위에 아래팔·어깨 껍데기와 팔꿈치 띠
      mill(a, [[-547, 43, 54, ink], [-493, 62, 64, slate], [-449, 54, 54, ink], [-405, 43, 44, ink], [-290, 48, 55, oak], [-190, 52, 58, ink], [-95, 62, 64, slate], [24, 52, 54, ink, -30 * s]], 8);
      mill(a, [[-453, 61, 65, oak], [-426, 72, 82, brass], [-316, 72, 80, bone], [-274, 55, 62, rim]], 8);
      mill(a, [[-155, 65, 82, oak], [-128, 80, 96, brass], [-45, 80, 108, bone], [24, 65, 92, bone, -15 * s], [46, 30, 54, rim, -27 * s]], 8);
      mill(a, [[-241, 55, 56, ink], [-223, 62, 65, brass], [-207, 56, 62, oak]], 8);
    }
    // 머리, 챙, 안테나와 끝의 빛
    mill(head, [[-113, 78, 80, ink], [-84, 131, 109, oak], [-54, 149, 131, bone], [38, 159, 142, ink], [101, 134, 118, oak]], 12);
    mill(head, [[29, 176, 168, ink, 0, 5, -7], [48, 184, 167, brass, 0, 6, -8], [104, 172, 143, bone], [141, 124, 103, rim], [146, 67, 65, bone]], 12);
    mill(head, [[126, 14, 14, ink, 80], [269, 9, 10, brass, 80, -18]], 6); mill(head, [[269, 15, 15, ink, 80, -18], [287, 25, 23, ink, 80, -18], [311, 12, 12, ink, 80, -18]], 8, glow);
    // 눈: 앞 유리, 양옆으로 감아 도는 유리(옆에서도 보인다)와 그 앞쪽의 작은 빛
    mill(head, [[106, 142, 35, ink, 0, -13], [141, 129, 23, ink, 0, -13]], 10, visorMat, 0.55, 1);
    for (const s of [-1, 1]) {
      const edge = [[100, 144, 22], [136, 135, 27], [158, 110, 21], [177, 80, 26], [183, 42, 20]]; // [옆, 앞, 유리 반높이] 앞모서리에서 귀 쪽으로
      for (let j = 1; j < edge.length; j++) {
        const [x, z, r] = edge[j - 1], [u, v, w] = edge[j], a = [x * s, -10 - r, z], b = [u * s, -10 - w, v], c = [u * s, -10 + w, v], d = [x * s, -10 + r, z], pane = (e, f, g) => tri(head, visorMat, ink, e, s > 0 ? f : g, s > 0 ? g : f);
        pane(a, b, c); pane(c, d, a);
      }
      const spark = glowMat(0xffac63); spark.side = THREE.DoubleSide; const q = [[180, -11, 98], [188, 3, 79], [190, -11, 57], [188, -25, 79]].map(([x, y, z]) => [x * s, y, z]);
      for (const [e, f, g] of [[0, 1, 2], [0, 2, 3]]) tri(head, spark, ink, q[e], q[s > 0 ? f : g], q[s > 0 ? g : f]);
    }
    disc(head, -9, [[130, 58, ink], [154, 52, brass], [165, 45, ink]]); disc(head, -9, [[166, 38, ink], [179, 30, ink]], visorMat); disc(head, -9, [[178, 16, ink], [181, 12, ink]], glowMat(0xffc190)); // 가운데 렌즈
    disc(head, 79, [[138, 42, brass], [164, 37, brass], [171, 26, oak]], paint, 8); // 이마 단추
    for (const s of [-1, 1]) mill(head, [[-60, 23, 46, oak, s * 145], [-18, 29, 62, brass, s * 149], [28, 28, 66, bone, s * 150]], 8); // 귀
    for (let j = 0; j < 3; j++) mill(body, [[-177 - j * 2, 86, 9, ink, 0, 680 + j * 38], [-142, 106, 13, ink, 0, 680 + j * 38]], 8, paint, 0.5, 1); // 등 통풍구
    for (const [part, lot] of lots) for (const [m, o] of lot) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.scale(0.001, 0.001, 0.001); g.computeVertexNormals(); part.add(new THREE.Mesh(g, m)); }
    const cone = gazeCone(); cone.position.set(0, 0, 0.15); head.add(cone);
    return { root, body, legs: [], arms, head, cone, robot: true, visorMat, yaw: Math.PI, headYaw: 0, headPitch: 0, last: 0 };
  }
  function makeOmega() { // 인류의 마지막 시험의 감독관: 떠 있는 거대한 눈
    const root = new THREE.Group(), head = pivot(root, 0, 0, 0);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), psx(new THREE.MeshLambertMaterial({ color: 0xe8e4ee, flatShading: true }))); head.add(ball);
    const irisMat = glowMat(0x3a6aff), pupilMat = glowMat(0x050508);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.46, 18), irisMat); iris.position.z = 0.97; head.add(iris);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), pupilMat); pupil.position.z = 0.985; head.add(pupil);
    const rings = [];
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.45 + i * 0.28, 0.025, 4, 40), glowMat(i === 1 ? 0x45e5ee : 0x8a6cd6)); r.rotation.x = 1.2 + i * 0.5; root.add(r); rings.push(r); }
    const cone = gazeCone(); cone.position.set(0, 0, 1.0); head.add(cone);
    return { root, head, legs: [], arms: [], cone, omega: true, irisMat, rings, yaw: 0, headYaw: 0, headPitch: 0, last: 0 };
  }
  // ---------- [AI 대면 면접] 홀로그램 면접관: 실체 없이 테이블 위 투사기에서 비춰지는 상반신 ----------
  // 타이틀 글자처럼: 가로 줄무늬, 빨강·파랑으로 살짝 어긋난 겹침, 가장자리가 밝게 번지는 빛, 가끔 한 번 흔들림 (깜빡이지는 않는다)
  const IV2_ROBOT = new URLSearchParams(location.search).get('iv2') === 'robot'; // 예전 로봇 면접관·흰 방으로 되돌려 보기
  const HOLO_V = 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vY = wp.y; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }';
  const HOLO_F = 'uniform vec3 col; uniform float time; uniform float alpha; uniform float fadeY; varying vec3 vN; varying vec3 vV; varying float vY;\n' +
    'void main(){ float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5); float line = mod(floor(gl_FragCoord.y), 3.0) < 1.0 ? 0.18 : 1.0; float band = 0.78 + 0.22 * sin(vY * 26.0 - time * 2.2);\n' +
    '  float key = max(0.0, dot(normalize(vN), vec3(0.0, 0.54, 0.84)));\n' + // 앞 위에서 비추는 듯한 빛: 얼굴·어깨 형태가 읽히게
    '  float a = (0.2 + 0.55 * fr + 0.4 * key) * line * band * alpha * smoothstep(fadeY, fadeY + 0.22, vY); gl_FragColor = vec4(col * (0.5 + 0.8 * fr + 0.45 * key), a); }';
  function holoMat(hex, a) { return new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(hex) }, time: { value: 0 }, alpha: { value: a }, fadeY: { value: -99 } }, vertexShader: HOLO_V, fragmentShader: HOLO_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); }
  const HOLO_RED = new THREE.Color(0xff4a5a);
  const IVLOOK_HEAD = /[?&]ivlook=head/.test(location.search); // [AI 대면 면접] t76~t78 방식으로 비교: 고개를 돌려 3D 공간의 대본 창을 본다
  const HOLO_PRIM = /[?&]holo=prim/.test(location.search); // 예전(코드로 만든) 홀로그램 몸으로 비교해 보기
  const holoModel = () => !HOLO_PRIM && window.HOLO_MODEL ? window.HOLO_MODEL : null; // Meshy로 만든 흉상 (holo-model.js)
  function holoGeo(o, s) { // 구워 둔 흉상: 16비트 정수 위치 + 16비트 번호. 법선은 여기서 다시 구한다 (매끈하게)
    const raw = b => { const bin = atob(b), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return u.buffer; };
    const q = new Int16Array(raw(o.p)), f = new Float32Array(q.length); for (let k = 0; k < q.length; k++) f[k] = q[k] / s;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(o.i)), 1)); g.computeVertexNormals(); return g; }
  const HOLO_GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); return t; })();
  function makeHolo() {
    const HM = holoModel(), root = new THREE.Group(), layers = [[0x9ff5d8, 1, 0], [0xff3a5a, 0.36, 0.016], [0x3a78ff, 0.36, -0.016]].map(([c, a, dx]) => ({ mat: holoMat(c, a), base: new THREE.Color(c), dx, main: a === 1 }));
    const part = (parent, geo, x, y, z, sx, sy, sz, rz) => { for (const L of layers) { const o = new THREE.Mesh(geo, L.mat); o.position.set(x + L.dx, y, z); o.scale.set(sx, sy, sz); if (rz) o.rotation.z = rz; o.renderOrder = 5; parent.add(o); } };
    const body = pivot(root, 0, 0, 0); let head, eyeAt, mouthAt, eyeW = 0.03;
    if (HM) { // 흉상 모델: 목을 축으로 머리를 따로 움직인다
      const gb = holoGeo(HM.body, HM.s), gh = holoGeo(HM.head, HM.s); part(body, gb, 0, 0, 0, 1, 1, 1); head = pivot(body, HM.neck[0], HM.neck[1], HM.neck[2]); part(head, gh, 0, 0, 0, 1, 1, 1);
      const shell = new THREE.ShaderMaterial({ vertexShader: 'void main(){ vec3 p = position - normal * 0.012; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }', transparent: true, colorWrite: false, depthWrite: true }); // 겉면만 보이게 하는 깊이 막 (뒤 배경은 그대로 비친다)
      for (const [par, g] of [[body, gb], [head, gh]]) { const o = new THREE.Mesh(g, shell); o.renderOrder = 4; par.add(o); }
      eyeAt = HM.eyes || []; mouthAt = HM.mouth || null; if (HM.eyeW) eyeW = HM.eyeW; }
    else {
      part(body, new THREE.CylinderGeometry(0.25, 0.15, 0.36, 10), 0, 0.18, 0, 1, 1, 0.5);          // 몸통: 어깨가 넓고 아래로 좁아진다
      part(body, new THREE.IcosahedronGeometry(1, 1), 0, 0.345, 0, 0.27, 0.07, 0.13);             // 둥근 어깨
      for (const sx of [-1, 1]) part(body, new THREE.CylinderGeometry(0.052, 0.042, 0.27, 6), sx * 0.255, 0.215, 0, 1, 1, 1, sx * 0.07); // 팔
      for (const sx of [-1, 1]) part(body, new THREE.BoxGeometry(0.016, 0.17, 0.016), sx * 0.04, 0.29, 0.122, 1, 1, 1, sx * 0.45); // 깃(V)
      part(body, new THREE.BoxGeometry(0.03, 0.15, 0.012), 0, 0.2, 0.124, 1, 1, 1);               // 넥타이
      part(body, new THREE.CylinderGeometry(0.045, 0.055, 0.08, 6), 0, 0.41, 0, 1, 1, 1);         // 목
      head = pivot(body, 0, 0.45, 0); part(head, new THREE.IcosahedronGeometry(0.13, 1), 0, 0.13, 0, 0.88, 1.12, 0.95); // 머리
      eyeAt = [[-0.048, 0.15, 0.122], [0.048, 0.15, 0.122]]; mouthAt = [0, 0.065, 0.118]; eyeW = 0.046; }
    // 눈: 빛나는 점 (보통 흰빛 · 분석 예고 노랑 · 분석 빨강). 입: 말할 때만 은은하게 흔들리는 빛 줄
    const eyeMat = new THREE.MeshBasicMaterial({ map: HOLO_GLOW, color: 0xd8fff6, transparent: true, opacity: 0.95, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const p of eyeAt) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), eyeMat); e.scale.set(eyeW * 1.6, eyeW * 0.9, 1); e.position.set(p[0], p[1], p[2]); e.renderOrder = 6; head.add(e); }
    let visor = null, visorMat = null;
    if (HM && HM.visor && HM.visor.pts && HM.visor.pts.length > 2) { const V = HM.visor, n = V.pts.length, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
      V.pts.forEach((p, i) => { for (let k = 0; k < 2; k++) { const j = (i * 2 + k); pos[j * 3] = p[0]; pos[j * 3 + 1] = V.y + (k ? 0.5 : -0.5) * V.h; pos[j * 3 + 2] = p[1]; uv[j * 2] = i / (n - 1); uv[j * 2 + 1] = k; } if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
      visorMat = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(0xd8fff6) }, scan: { value: 0.5 }, amt: { value: 0.3 }, alpha: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 col; uniform float scan; uniform float amt; uniform float alpha; varying vec2 vUv; void main(){ float mid = 1.0 - abs(vUv.y - 0.5) * 2.0; float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x); float d = (vUv.x - scan) / 0.09; float hot = exp(-d * d) * amt; float a = alpha * edge * (0.38 + 0.62 * mid) * (0.55 + hot * 1.6); gl_FragColor = vec4(col * a, a); }' });
      visor = new THREE.Mesh(g, visorMat); visor.renderOrder = 7; head.add(visor); }
    let mouth = null; if (mouthAt) { mouth = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), eyeMat); mouth.scale.set(eyeW * 1.8, 0.006, 1); mouth.position.set(mouthAt[0], mouthAt[1], mouthAt[2]); mouth.renderOrder = 6; head.add(mouth); }
    const ringMat = holoMat(0x9ff5d8, 0.8), ring = new THREE.Mesh(new THREE.TorusGeometry(HM ? 0.3 : 0.42, 0.004, 4, 48), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; ring.visible = !HM; root.add(ring); // 바닥 고리는 빛 속에 녹지 않게 따로 (흉상 모델은 투사기 고리·빛 원뿔로 충분해서 숨긴다)
    // 투사기에서 올라오는 빛 원뿔과, 그 속을 떠오르는 먼지
    const beamMat = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(0x7ff0dc) }, time: { value: 0 }, alpha: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vh; varying vec3 vN; varying vec3 vV; void main(){ vh = clamp((position.y + 0.11) / 0.2, 0.0, 1.0); vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'uniform vec3 col; uniform float time; uniform float alpha; varying float vh; varying vec3 vN; varying vec3 vV; void main(){ float face = abs(dot(normalize(vN), normalize(vV))); float a = alpha * pow(1.0 - vh, 1.6) * (0.35 + 0.65 * face) * (0.8 + 0.2 * sin(vh * 18.0 - time * 2.6)); gl_FragColor = vec4(col * a, a); }' });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.08, 0.2, 28, 1, true), beamMat); beam.position.y = HM ? -0.01 : 0.04; beam.renderOrder = 4; root.add(beam);
    const ND = 24, dpos = new Float32Array(ND * 3), dseed = []; let ds = 977; const dr = () => { ds = (ds * 16807) % 2147483647; return ds / 2147483647; }; for (let i = 0; i < ND; i++) dseed.push([dr() * 6.283, dr(), 0.35 + dr() * 0.65, 0.04 + dr() * 0.06]);
    const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0xbffbe8, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const dust = new THREE.Points(dgeo, dustMat); dust.frustumCulled = false; dust.renderOrder = 6; root.add(dust);
    const cone = gazeCone(); cone.visible = false; head.add(cone);
    return { root, body, head, legs: [], arms: [], cone, holo: true, layers, eyeMat, mouth, visor, visorMat, ring, ringMat, beamMat, dust, dseed, dustMat, lean: 0, redK: 0, boot: null, yaw: 0, headYaw: 0, headPitch: 0, last: 0 };
  }
  function poseHolo(m, o) { // 숨 쉬듯 떠 있고, 표정 분석 때는 몸을 내 쪽으로 기울이며 붉어진다. 질문할 때는 입이 움직인다
    m.root.visible = !o.hidden; if (o.hidden) return;
    const t = o.now, red = o.phase === 'watch' ? 1 : 0, amb = o.phase === 'tell' ? 1 : 0;
    if (m.boot == null) m.boot = t; const on = clamp((t - m.boot - 0.3) / 0.9, 0, 1), onE = on * on * (3 - 2 * on); // 켜질 때: 투사기 빛에서 아래부터 차오른다
    m.lean += ((red ? 1 : amb ? 0.45 : 0) - m.lean) * 0.08; m.redK += ((red || o.caught ? 1 : 0) - m.redK) * 0.1;
    const gl = (t % 8.3) > 8.2 ? 0.02 : 0; // 가끔 한 번 옆으로 밀린다 (타이틀 글자처럼, 깜빡이지는 않게)
    const sc = (o.scale || 1) * (1 + 0.06 * m.lean); m.root.position.set(o.x + gl, (o.y || 0) + Math.sin(t * 0.8) * 0.01, o.z + 0.08 * m.lean); m.root.scale.set(sc, sc * (0.08 + 0.92 * onE), sc);
    const fy = (o.y || 0) - 0.04 + (1 - onE) * 0.5 * sc; // 이 높이 아래는 빛 속으로 녹는다
    m.head.rotation.set(0.14 * m.lean + Math.sin(t * 0.37) * 0.03, Math.sin(t * 0.23) * 0.09 * (1 - m.lean), 0);
    for (const L of m.layers) { L.mat.uniforms.time.value = t; L.mat.uniforms.fadeY.value = fy; L.mat.uniforms.col.value.copy(L.base); if (L.main) L.mat.uniforms.col.value.lerp(HOLO_RED, m.redK * 0.8); }
    m.eyeMat.opacity = 0.95 * onE; m.ringMat.uniforms.time.value = t; m.ringMat.uniforms.col.value.setHex(0x9ff5d8).lerp(HOLO_RED, m.redK * 0.8); m.ringMat.uniforms.alpha.value = 0.8 * Math.min(1, on * 3);
    m.eyeMat.color.setHex(red || o.caught ? 0xff3a4a : amb ? 0xffc04a : 0xd8fff6);
    if (m.visorMat) { const U = m.visorMat.uniforms, hot = red || o.caught; U.col.value.setHex(hot ? 0xff3a4a : amb ? 0xffc04a : 0xd8fff6); U.alpha.value = onE * (hot ? 1.25 : amb ? 1.1 : 0.9);
      U.scan.value = hot ? 0.5 + 0.48 * Math.sin(t * 6.8) : 0.5 + 0.48 * Math.sin(t * 1.4); U.amt.value = hot ? 1 : amb ? 0.55 : 0.3; } // 분석 중엔 빨간 빛이 바이저를 빠르게 좌우로 훑는다
    if (m.mouth) m.mouth.scale.y = o.talk ? 0.006 * (1 + 1.6 * Math.abs(Math.sin(t * 11))) : 0.006;
    if (o.talk) m.head.rotation.x += Math.sin(t * 5.3) * 0.025; // 말할 때 고개를 살짝 끄덕인다
    m.ring.rotation.z = t * 0.4;
    m.beamMat.uniforms.time.value = t; m.beamMat.uniforms.alpha.value = 0.42 * Math.min(1, on * 2.5); m.beamMat.uniforms.col.value.setHex(0x7ff0dc).lerp(HOLO_RED, m.redK * 0.7);
    { const P = m.dust.geometry.attributes.position.array; m.dustMat.opacity = 0.55 * onE; m.dustMat.color.setHex(0xbffbe8).lerp(HOLO_RED, m.redK * 0.6); // 빛 속 먼지: 천천히 떠올라 위에서 사라졌다가 다시 아래에서
      for (let i = 0; i < m.dseed.length; i++) { const d = m.dseed[i], h = (d[1] + t * d[3]) % 1, r = (0.07 + 0.22 * h) * d[2], a = d[0] + t * 0.2; P[i * 3] = Math.cos(a) * r; P[i * 3 + 1] = -0.11 + h * 0.24; P[i * 3 + 2] = Math.sin(a) * r * 0.7; }
      m.dust.geometry.attributes.position.needsUpdate = true; }
  }
  function makeStaff(type, role) { const m = type === 'holo' && !IV2_ROBOT ? makeHolo() : type === 'robot' || type === 'holo' ? makeRobot() : type === 'omega' ? makeOmega() : type === 'webcam' ? null : makeHuman(STAFF_LOOK[type] || STAFF_LOOK.dean); if (m) { m.type = type; m.role = role; } return m; } // role: 이름 (목각 모델을 사람마다 고를 때: 월가 상무·인사 담당)
  // [t112] 목각 감독관의 입실 금속 탐지: 탐지봉 끝이 가리킬 내 몸 앞의 점. 왼쪽 어깨 → 오른쪽 주머니로 훑고(0.4~1.5초), 주머니에서 삑(~2.4초), 팔을 내린다(2.6~3.3초)
  const _fk = new THREE.Vector3();
  function friskAim(t) { const k = ease(clamp((t - 0.4) / 1.1, 0, 1)), j = t > 1.5 && t < 2.4 ? Math.sin(t * 23) * 0.015 : 0;
    return _fk.set(EX.eye.x + lerp(-0.45, 0.12, k) + j, EX.eye.y + lerp(-0.12, -0.42, k), EX.eye.z - 0.5); }
  function friskW(t) { return Math.min(ease(clamp((t - 0.1) / 0.35, 0, 1)), 1 - ease(clamp((t - 2.6) / 0.7, 0, 1))); }
  function poseModel(m, o) { // o: {x, y, z, yaw, moving, walk, phase, now, headYaw, headPitch, coneLen, predict, away, hidden, seated}
    if (m.holo) { m.last = o.now; return poseHolo(m, o); }
    const dt = clamp(o.now - m.last, 0, 0.1); m.last = o.now;
    m.root.visible = !o.hidden;
    if (o.hidden) return;
    if (!m.posed) { m.posed = true; m.yaw = o.yaw || 0; m.headYaw = o.headYaw || 0; m.headPitch = o.headPitch || 0; } // [t105] 처음 놓일 때는 그 방향 그대로 (뒤를 보던 모델이 앞으로 돌며 면접관끼리 마주 보는 모습이 안 나오게)
    const rate = o.phase === 'tell' ? 3.0 : o.phase === 'watch' ? 9 : 6;
    m.yaw = angTo(m.yaw, o.yaw, Math.min(1, dt * rate));
    m.headYaw = angTo(m.headYaw, o.headYaw || 0, Math.min(1, dt * 8));
    m.headPitch = lerp(m.headPitch, o.headPitch || 0, Math.min(1, dt * 6));
    if (m.omega) {
      m.root.position.set(o.x, (o.y || 0) + Math.sin(o.now * 0.8) * 0.12, o.z); m.root.scale.setScalar(o.scale || 1);
      m.head.rotation.set(m.headPitch, m.yaw + m.headYaw, 0);
      m.rings.forEach((r, i) => { r.rotation.z = o.now * (0.3 + i * 0.2); });
      m.irisMat.color.setHex(o.asleep ? 0x0a0a12 : o.phase === 'watch' ? 0xff2e47 : o.phase === 'tell' ? 0xffa030 : 0x3a6aff);
      m.head.scale.y = lerp(m.head.scale.y, o.asleep ? 0.12 : 1, Math.min(1, dt * 3)); // 눈이 감긴다
    } else {
      const sw = o.moving ? Math.sin(o.walk * 7) : 0;
      const sit = o.sit != null ? o.sit : o.seated ? 1 : 0; // 1 앉음 · 0 섬 (사이 값이면 일어나는 중)
      const y = m.robot ? 0.06 + Math.sin(o.now * 4) * 0.03 : (sit > 0 ? -0.4 * sit : o.moving ? Math.abs(sw) * 0.02 : 0);
      m.root.position.set(o.x, y + (o.y || 0), o.z); m.root.scale.setScalar(o.scale || 1);
      m.root.rotation.y = m.yaw; m.head.rotation.set(m.headPitch, m.headYaw, 0);
      if (m.legs.length) { const lk = -1.4 * sit; m.legs[0].rotation.x = lk + sw * 0.45; m.legs[1].rotation.x = lk - sw * 0.45; }
      const crossArms = m.look && m.look.prop === 'cross' && !o.moving;
      if (sit > 0.5) { m.arms[0].rotation.set(-0.9, 0, 0.15); m.arms[1].rotation.set(o.raise ? -2.7 : o.phase === 'stand' ? -1.1 : -0.9, 0, o.raise ? -0.25 : -0.15); }
      else if (crossArms) { m.arms[0].rotation.set(-1.05, 0, 0.55); m.arms[1].rotation.set(-1.05, 0, -0.55); }
      else if (o.raise) { m.arms[0].rotation.set(-sw * 0.35, 0, 0); m.arms[1].rotation.set(-0.5, 0, 0); }
      else { m.arms[0].rotation.set(-sw * 0.35, 0, 0); m.arms[1].rotation.set(o.phase === 'watch' && !m.robot ? -0.35 : sw * 0.35, 0, 0); }
      const H = o.hold, grab = H ? Math.max(H.reach, H.lift) : 0; // 바칼로레아: 몸을 숙여 답안지를 집고, 두 손으로 들어 읽는다
      if (H && m.arms.length > 1) { const ax = lerp(lerp(m.arms[0].rotation.x, -0.62, H.reach), -0.86, H.lift); m.arms[0].rotation.set(ax, 0, 0.13 * grab); m.arms[1].rotation.set(ax, 0, -0.13 * grab); }
      if (m.body && !m.robot) m.body.rotation.x = H ? 0.2 * H.reach * (1 - H.lift) : 0;
      if (m.props) for (const pp of m.props) pp.visible = grab < 0.05;
      if (m.visorMat) m.visorMat.color.setHex(o.phase === 'watch' ? 0xff2e47 : o.phase === 'tell' ? 0xc03040 : 0x7a1f2c);
    }
    const c = m.cone;
    c.visible = !!o.predict && !(o.phase === 'stand' && o.away);
    if (c.visible) {
      const col = o.phase === 'watch' ? 0xff3040 : o.phase === 'tell' ? 0xffa030 : 0xffffff;
      c.material.color.setHex(col); c.material.opacity = o.phase === 'watch' ? 0.2 : o.phase === 'tell' ? 0.16 : 0.05;
      const L = o.coneLen || 3.5; c.scale.set(L * 0.9, L * 0.9, L);
    }
  }

  // ---------- 시험장 ----------
  const SKY = {
    day: { amb: [0xfff2e0, 1.0], hemi: [0xfff0d4, 0x4a3a2e, 1.2], sun: [0xffe2b8, 2.5], fog: 0xb8ad96, glass: ['#9fd2f2', '#e8f4fb', '#7fae7a'] },
    dawn: { amb: [0xffe6dc, 0.95], hemi: [0xffe0d0, 0x4a3a3e, 1.1], sun: [0xffc8a0, 2.3], fog: 0xb8a39a, glass: ['#f2b49a', '#ffe1c4', '#8f7f86'] },
    dusk: { amb: [0xffd8b8, 0.85], hemi: [0xffcfa0, 0x3a2a2e, 1.0], sun: [0xff9a5a, 2.3], fog: 0x9a7f6a, glass: ['#e98a5a', '#f6c18a', '#5a4a5a'] },
    night: { amb: [0xc8d4ff, 0.75], hemi: [0xd0dcff, 0x1a1a2a, 0.9], sun: [0xdfe8ff, 1.5], fog: 0x1c2030, glass: ['#0d1430', '#1c2650', '#0a0d1c'] },
    space: { amb: [0xc8d0ff, 0.8], hemi: [0xb8c8ff, 0x1a1a30, 1.0], sun: [0xe8f0ff, 1.8], fog: 0x0a0c1a, glass: ['#02030a', '#0a0c22', '#2a1a4a'] },
    hell: { amb: [0xff9a8a, 0.55], hemi: [0xff7a6a, 0x1a0608, 0.8], sun: [0xff5a3a, 1.2], fog: 0x1a0a0e, glass: ['#3a0a0a', '#8a1a0a', '#1a0505'] },
    glitch: { amb: [0xd8c8ff, 0.8], hemi: [0xff8aff, 0x1a1a40, 1.0], sun: [0x8affff, 1.8], fog: 0x221a3a, glass: ['#ff3aa0', '#3affd0', '#2a1a5a'] },
    white: { amb: [0xffffff, 1.2], hemi: [0xffffff, 0x8a92a0, 1.2], sun: [0xffffff, 2.0], fog: 0xdfe4ea, glass: ['#e8f0f8', '#ffffff', '#c8d0d8'] },
    mars: { amb: [0xffc8a0, 0.9], hemi: [0xffb080, 0x3a1a10, 1.0], sun: [0xff9a60, 2.2], fog: 0x9a4a2a, glass: ['#c8602a', '#e89a5a', '#8a3a1a'] },
    sea: { amb: [0x9ae0ff, 0.9], hemi: [0x8ad8f0, 0x0a2a3a, 1.0], sun: [0xc8f4ff, 1.6], fog: 0x0e4a5e, glass: ['#0a4a6a', '#2a8aa8', '#0a2a3a'] },
    dreamy: { amb: [0xffd8f4, 1.0], hemi: [0xf4c8ff, 0x4a3a6a, 1.1], sun: [0xffe0f8, 2.0], fog: 0xcaa8e0, glass: ['#ffb8e0', '#fff0c8', '#b8a0ff'] },
    storm: { amb: [0xa8b0d8, 0.55], hemi: [0x9aa4d0, 0x0a0a14, 0.7], sun: [0xd8e0ff, 1.1], fog: 0x12141f, glass: ['#0a0c18', '#2a3050', '#0a0a12'] },
    void: { amb: [0xb8c0ff, 0.7], hemi: [0xc8d0ff, 0x05050a, 0.9], sun: [0xffffff, 1.4], fog: 0x020208, glass: ['#000000', '#05050a', '#000000'] },
  };
  const ROOMS = {
    hs: { wall: 0xe6e0cc, wain: 0x9a8a6a, floor: 'wood', board: 'green', sky: 'day', tv: true },
    suneung: { wall: 0xe8e2d2, wain: 0xa58e6c, floor: 'wood', board: 'green', sky: 'dawn', tv: true },
    lecture: { wall: 0xe8dcc4, wain: 0xb59a74, floor: 'wood', board: 'white', sky: 'day' },
    toeic: { wall: 0xdfe6dc, wain: 0x8f9d8a, floor: 'wood', board: 'green', sky: 'day', speaker: true },
    history: { wall: 0xece0c0, wain: 0xa98b62, floor: 'wood', board: 'green', sky: 'day' },
    civil: { wall: 0xd3d9e0, wain: 0x7d8794, floor: 'tile', board: 'green', sky: 'day' },
    tax: { wall: 0xeef0f2, wain: 0x9aa1ab, floor: 'tile', board: 'white', sky: 'day', hall: true },
    cpa: { wall: 0xe4e8ee, wain: 0x8a93a3, floor: 'tile', board: 'white', sky: 'dusk', hall: true },
    leet: { wall: 0xc9b08e, wain: 0x6e5238, floor: 'darkwood', board: 'green', sky: 'dusk' },
    bar: { wall: 0x2c3550, wain: 0x1c2236, floor: 'darktile', board: 'screen', sky: 'night', hall: true, redLight: true },
    usclass: { wall: 0xd8e2ea, wain: 0x5a7a9a, floor: 'tile', board: 'white', sky: 'day', lockers: [0x3b6fb6, 0x3466a8] },
    gaokao: { wall: 0xf0ece0, wain: 0x9a3a2a, floor: 'tile', board: 'red', sky: 'day', banner: '诚信考试' },
    testcenter: { wall: 0xdadfe4, wain: 0x6a7480, floor: 'tile', board: 'white', sky: 'day', partitions: true },
    cfa: { wall: 0xe8e8ec, wain: 0x7a808c, floor: 'tile', board: 'white', sky: 'dusk', hall: true },
    convention: { wall: 0xc8ccd4, wain: 0x4a505a, floor: 'darktile', board: 'screen', sky: 'day', hall: true, huge: true },
    space: { wall: 0x9aa4b8, wain: 0x4a5468, floor: 'metal', board: 'screen', sky: 'space', floaty: true, ceil: 0x6a7488 },
    underworld: { wall: 0x3a1e22, wain: 0x1a0c10, floor: 'darkwood', board: 'red', sky: 'hell', candles: true, ceil: 0x1a0c10 },
    multiverse: { wall: 0x3a2c58, wain: 0x221a3a, floor: 'darktile', board: 'screen', sky: 'glitch', hall: true, ceil: 0x221a3a },
    server: { wall: 0xf2f4f6, wain: 0xc8ccd2, floor: 'tile', board: 'screen', sky: 'white', racks: true },
    void: { void: true, sky: 'void', floor: 'none', board: 'none' },
    todai: { wall: 0xe8e4d8, wain: 0x5a4a3a, floor: 'darkwood', board: 'green', sky: 'dawn', hall: true },
    iit: { wall: 0xe8d8b0, wain: 0x8a6a3a, floor: 'tile', board: 'green', sky: 'day', hall: true, huge: true },
    bac: { wall: 0xf0e8d8, wain: 0x6a7a9a, floor: 'wood', board: 'green', sky: 'day' },
    nasa: { wall: 0xdfe4ea, wain: 0x3a4a6a, floor: 'metal', board: 'screen', sky: 'night', ceil: 0x8a94a6 },
    mars: { wall: 0xb86a4a, wain: 0x6a3a2a, floor: 'metal', board: 'screen', sky: 'mars', ceil: 0x7a4a3a },
    sea: { wall: 0x2a7a8a, wain: 0x1a4a5a, floor: 'tile', board: 'red', sky: 'sea', floaty: true, ceil: 0x1a5a6a },
    dream: { wall: 0xf4d8f0, wain: 0xb8a0e0, floor: 'wood', board: 'white', sky: 'dreamy', floaty: true },
    mirror: { wall: 0xe8eef4, wain: 0xa8b4c4, floor: 'tile', board: 'white', sky: 'white', hall: true },
    tele: { wall: 0x4a3a7a, wain: 0x2a1f4a, floor: 'darktile', board: 'screen', sky: 'glitch', ceil: 0x2a1f4a },
    court: { wall: 0x2a2e3a, wain: 0x14161e, floor: 'darktile', board: 'screen', sky: 'night', hall: true, racks: true, redLight: true },
    hole: { wall: 0x1a1a2a, wain: 0x0a0a14, floor: 'metal', board: 'screen', sky: 'space', floaty: true, ceil: 0x0a0a14 },
    storm: { wall: 0xc8c8d0, wain: 0x8a8a96, floor: 'tile', board: 'none', sky: 'storm', hall: true, ceil: 0x3a3c4a },
    aiface: { layout: 'table', wall: 0xdfe8f0, wain: 0x8aa0b8, floor: 'tile', sky: 'white' },
    aiholo: { layout: 'table', holo: true, wall: 0x161d26, wain: 0x1c2531, floor: 'darktile', sky: 'night' }, // [AI 대면 면접] 어두운 면접실 + 홀로그램 면접관
    ielts: { layout: 'table', wall: 0xdfe6ea, wain: 0x9aa8b4, floor: 'tile', sky: 'day' },
    taxi: { layout: 'table', wall: 0x5a6a4a, wain: 0x3a4630, floor: 'darkwood', sky: 'day', shelves: true },
    oxford: { layout: 'table', wall: 0x6a4a32, wain: 0x4a3222, floor: 'darkwood', sky: 'dusk', shelves: true },
    tasting: { layout: 'table', wall: 0x2a2228, wain: 0x1a1418, floor: 'darkwood', sky: 'night', cloth: true, glasses: true },
    ibank: { layout: 'table', wall: 0x2a3040, wain: 0x1a2030, floor: 'darktile', sky: 'night' },
    home: { layout: 'home' },
  };
  function floorTex(kind) {
    const T = canvasTex(64, 64, false), g = T.g;
    if (kind === 'wood' || kind === 'darkwood') {
      const a = kind === 'wood' ? ['#9c6c47', '#93633f', '#a3724c', '#7c5233'] : ['#6e4b33', '#654430', '#77523a', '#4f3524'];
      g.fillStyle = a[0]; g.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? a[1] : a[2]; g.fillRect(0, i * 16, 64, 15); g.fillStyle = a[3]; g.fillRect(0, i * 16 + 15, 64, 1); g.fillRect((i * 23) % 64, i * 16, 1, 15); }
    } else if (kind === 'metal') {
      g.fillStyle = '#5a6272'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#6a7384'; g.fillRect(2, 2, 60, 60); g.fillStyle = '#4a5262';
      g.fillRect(0, 31, 64, 2); g.fillRect(31, 0, 2, 64); g.fillStyle = '#8a94a6'; for (const [x, y] of [[6, 6], [56, 6], [6, 56], [56, 56], [26, 26], [36, 36]]) g.fillRect(x, y, 2, 2);
    } else {
      const a = kind === 'tile' ? ['#b9bec6', '#a3a9b2', '#c6cbd2'] : ['#3b3f4f', '#2c2f3b', '#454a5c'];
      g.fillStyle = a[0]; g.fillRect(0, 0, 64, 64); g.fillStyle = a[2]; g.fillRect(2, 2, 28, 28); g.fillRect(34, 34, 28, 28);
      g.fillStyle = a[1]; g.fillRect(0, 31, 64, 2); g.fillRect(31, 0, 2, 64);
    }
    T.t.wrapS = T.t.wrapT = THREE.RepeatWrapping; T.t.needsUpdate = true; return T.t;
  }
  function skyTex(sky) {
    const T = canvasTex(32, 32, false), g = T.g, c = SKY[sky].glass, gr = g.createLinearGradient(0, 0, 0, 32);
    gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    if (sky === 'space' || sky === 'void') { g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) g.fillRect((i * 11) % 31, (i * 7) % 31, 1, 1); g.fillStyle = '#c87a4a'; g.fillRect(18, 18, 7, 7); g.fillStyle = '#e8a06a'; g.fillRect(19, 19, 4, 3); }
    else if (sky === 'hell') { g.fillStyle = '#ff6a2a'; for (let i = 0; i < 10; i++) g.fillRect((i * 7) % 30, 20 + (i * 3) % 10, 2, 12); }
    else if (sky === 'glitch') { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ff3aa0' : '#3affd0'; g.fillRect(0, i * 4, 32, 1); } g.fillStyle = c[2]; g.fillRect(4, 20, 24, 12); }
    else { g.fillStyle = c[2]; for (let i = 0; i < 8; i++) g.fillRect(i * 4, 22 + (i * 5) % 6, 3, 10); }
    if (sky === 'night') { g.fillStyle = '#f5cc4a'; for (let i = 0; i < 9; i++) g.fillRect((i * 7) % 30, 24 + (i * 3) % 7, 1, 1); g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) g.fillRect((i * 11) % 31, (i * 5) % 14, 1, 1); }
    T.t.needsUpdate = true; return T.t;
  }
  function boardTex(kind, lines) {
    const T = canvasTex(512, 128, false), g = T.g, white = kind === 'white', screen = kind === 'screen', red = kind === 'red';
    g.fillStyle = white ? '#f2f2ee' : screen ? '#06080f' : red ? '#8a1a1a' : '#2f5a48'; g.fillRect(0, 0, 512, 128);
    const n = lines.length, fg = white ? '#24324a' : screen ? '#7ff6ff' : red ? '#ffd86a' : '#e9f1e8', fg2 = white ? '#c0392b' : screen ? '#ff5a6e' : red ? '#ffffff' : '#f2c4cf';
    g.textAlign = 'center';
    lines.forEach((ln, i) => { g.fillStyle = i === 0 ? fg : i === n - 1 && n > 1 ? fg2 : fg; g.font = `${i === 0 ? 800 : 700} ${i === 0 ? 28 : 21}px ${FONT}`; g.fillText(ln, 256, n === 2 ? 52 + i * 38 : n === 1 ? 72 : 36 + i * 36); });
    if (screen) { g.strokeStyle = '#1e3a4a'; g.lineWidth = 2; g.strokeRect(6, 6, 500, 116); }
    T.t.needsUpdate = true; return T.t;
  }
  function noteTex(str) {
    const T = canvasTex(128, 96, false), g = T.g;
    g.fillStyle = '#fbf9f1'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#d9473f'; g.fillRect(0, 0, 128, 14);
    g.fillStyle = '#2a2838'; g.textAlign = 'center'; g.font = `800 13px ${FONT}`;
    const words = str.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > 112 && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
    lines.slice(0, 4).forEach((ln, i) => g.fillText(ln, 64, 40 + i * 17 - (lines.length - 1) * 6));
    T.t.needsUpdate = true; return T.t;
  }
  function bannerTex(text) {
    const T = canvasTex(256, 48, false), g = T.g;
    g.fillStyle = '#b81a1a'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#ffe08a'; g.textAlign = 'center'; g.font = `800 30px ${FONT}`; g.fillText(text, 128, 36);
    T.t.needsUpdate = true; return T.t;
  }

  const EX = { scene: null, tier: -1, home: false };
  const VIEWS_ROOM = { result: { yaw: 0, pitch: -0.83, fov: 33 }, front: { yaw: 0, pitch: -0.1, fov: 62 }, paper: { yaw: 0, pitch: -0.83, fov: 40 }, left: { yaw: 0.8, pitch: -0.1, fov: 58 }, right: { yaw: -0.8, pitch: -0.1, fov: 58 } };
  const VIEWS_VOID = { result: { yaw: 0, pitch: -0.83, fov: 33 }, front: { yaw: 0.1, pitch: 0.18, fov: 60 }, paper: { yaw: 0, pitch: -0.83, fov: 40 }, left: { yaw: 0.1, pitch: 0.18, fov: 60 }, right: { yaw: 0.1, pitch: 0.18, fov: 60 } };
  const VIEWS_TABLE = { paper: { yaw: 0, pitch: -0.08, fov: 62 }, left: { yaw: 0, pitch: -0.08, fov: 62 }, right: { yaw: 0, pitch: -0.08, fov: 62 } };
  const VIEWS_HOLO = { paper: { yaw: 0, pitch: 0.02, fov: 60 }, left: { yaw: 0, pitch: 0.02, fov: 60 }, right: { yaw: 0, pitch: 0.02, fov: 60 } }; // [AI 대면 면접] 떠 있는 면접관 얼굴을 보도록

  function lights(sc, S, sky, box) {
    if (RAW && box) { // 생으로: 목각 걷기 테스트 페이지의 빛 그대로 — 차갑고 부드러운 바탕빛 + 흰 주광 하나(그림자) + 뒤쪽 푸른 테두리 빛
      sc.add(new THREE.HemisphereLight(0xf2f5f8, 0xa29d95, 1.05));
      const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 6, 4.5); sc.add(key); sc.add(key.target); shadowFit(key, box, 2048);
      const rim = new THREE.DirectionalLight(0xc6dcff, 0.5); rim.position.set(3, 2.5, -3); sc.add(rim);
      return;
    }
    const R2 = REAL && box, dark = ['night', 'space', 'hell', 'glitch', 'void', 'storm'].includes(sky), LK = k => Number(Q3.get(k)) || 1; // LK: 밝기 맞추기용 (점검)
    sc.add(new THREE.AmbientLight(S.amb[0], S.amb[1] * (R2 ? 0.75 * LK('la') : 1))); sc.add(new THREE.HemisphereLight(S.hemi[0], S.hemi[1], S.hemi[2] * (R2 ? 0.85 * LK('lh') : 1)));
    const sun = new THREE.DirectionalLight(S.sun[0], S.sun[1] * (R2 ? (dark ? 0.8 : 2.0) * LK('ls') : 1)); sun.position.set(sky === 'night' || sky === 'void' ? 0 : -6, 8, -1.5); sc.add(sun); sc.add(sun.target);
    if (R2) { // 리얼: 해는 창 쪽에서 낮게 들어와 창틀 모양 빛을 바닥·책상에 남기고, 천장 형광등이 바로 아래로 짧은 그림자를 만든다
      if (!dark && sky !== 'white') { sun.position.set(-7, 4.6, -2.4); shadowFit(sun, box, 2048); } // 밤·우주처럼 해가 없는 방은 그림자 없는 고른 빛
      const ceil = new THREE.DirectionalLight(sky === 'hell' ? 0xffb0a0 : 0xf4f6ff, S.sun[1] * (dark ? 1.2 : 1.0) * LK('lc')); ceil.position.set(0.003, 6, 0.004); sc.add(ceil); sc.add(ceil.target);
      shadowFit(ceil, Object.assign({}, box, { HY: box.HY - 0.12 }), 2048, 0); // 형광등: 천장 바로 아래에서 곧게 내리비춘다 (천장 판은 그림자 카메라 뒤라 빛을 막지 않는다)
    }
  }
  // 내 책상 위: 시험지(또는 태블릿), 수험표, 손, 사인펜, 스마트워치
  function myDesk(sc, MY, ti, device) {
    const tablet = device === 'tablet';
    const paperTex = canvasTex(PAPER_W, PAPER_H, true);
    const pw = tablet ? 0.27 : 0.31, ph = tablet ? 0.38 : 0.43;
    if (tablet) { const b = pivot(sc, MY.x, 0.744, MY.z - 0.02); bx(b, pw + 0.03, 0.012, ph + 0.03, 0x1a1c22, 0, 0, 0); }
    const paper = plane(sc, pw, ph, (PXD ? new THREE.MeshBasicMaterial({ map: paperTex.t, color: 0xf2ece0 }) : new THREE.MeshLambertMaterial({ map: paperTex.t })), MY.x, tablet ? 0.752 : 0.744, MY.z - 0.02, -Math.PI / 2);
    if (!tablet) plane(paper, pw, ph, PXD ? new THREE.MeshBasicMaterial({ color: 0xe9e3d6 }) : new THREE.MeshLambertMaterial({ color: 0xeee8da, emissive: 0x4a4438 }), 0, 0, -0.0015, 0, Math.PI); // 뒷면: 누가 집어 들면 내 쪽에서는 빈 뒷면이 보인다
    paper.userData.home = { p: paper.position.clone(), r: paper.rotation.clone() };
    const ticket = canvasTex(128, 80, false);
    { const g = ticket.g; g.fillStyle = '#eef4f8'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#2b5f8a'; g.fillRect(0, 0, 128, 16); g.fillStyle = '#ffffff'; g.font = `800 11px ${FONT}`; g.fillText('수 험 표', 44, 12); g.fillStyle = '#2a2838'; g.font = `700 10px ${FONT}`; g.fillText('수험번호 ' + (31000000 + ti * 1234567), 8, 36); g.fillText('성명  김수험', 8, 54); g.fillStyle = '#c9b8a6'; g.fillRect(92, 26, 28, 36); ticket.t.needsUpdate = true; }
    plane(sc, 0.11, 0.07, psx(new THREE.MeshLambertMaterial({ map: ticket.t })), MY.x - 0.24, 0.743, MY.z - 0.16, -Math.PI / 2);
    const HSK = 0xd9a57c, SLV = 0x3f5285, hands = pivot(sc, 0, 0, 0), HANDS = PXD && PXD.sprites.handL ? PXD.sprites : null, ARMS = GEN_ROOM && window.MODELS.armL && window.MODELS.armR;
    const hand = (x, z, side) => {
      const g = pivot(hands, x, 0.752, z); g.rotation.y = side * 0.35;
      if (ARMS) { const a = modelInst(side < 0 ? 'armL' : 'armR'); a.scale.setScalar(0.82); a.position.set(side * 0.07, -0.008, -0.05); a.rotation.y = side * -0.3; g.add(a); return g; } // 생성 시험장: 다른 수험생과 같은 모델의 팔·손
      if (HANDS) { // 위에서 내려다본 손 그림을 책상에 눕힌다
        const d = HANDS[side < 0 ? 'handL' : 'handR'], L = 0.4, m = new THREE.Mesh(new THREE.PlaneGeometry(L * d.w / d.h, L), new THREE.MeshBasicMaterial({ map: pxTex(d.src), alphaTest: 0.5, color: PXD ? 0xe4e0dc : 0xffffff }));
        m.rotation.x = -Math.PI / 2; m.position.set(side < 0 ? -0.07 : 0.03, 0.004, L / 2 - 0.1); g.add(m); return g;
      }
      bx(g, 0.075, 0.026, 0.07, HSK, 0, 0, 0);
      for (let i = 0; i < 4; i++) bx(g, 0.015, 0.018, 0.045 - Math.abs(i - 1.5) * 0.006, HSK, -0.027 + i * 0.018, -0.002, -0.055);
      bx(g, 0.018, 0.018, 0.04, HSK, side * -0.045, 0, -0.02).rotation.y = side * 0.5;
      bx(g, 0.1, 0.07, 0.3, SLV, side * 0.01, 0.01, 0.18); bx(g, 0.104, 0.074, 0.03, 0x2f3e66, side * 0.01, 0.01, 0.045);
      return g;
    };
    const lh = hand(MY.x - 0.2, MY.z + 0.21, -1); hand(MY.x + 0.19, MY.z + 0.19, 1);
    const watch = pivot(lh, 0, 0.02, 0.06);
    bx(watch, 0.06, 0.012, 0.05, 0x20303a, 0, 0, 0); bx(watch, 0.044, 0.004, 0.036, 0, 0, 0.007, 0, glowMat(0x45e5ee));
    const pen = pivot(sc, MY.x + 0.15, 0.772, MY.z + 0.13); pen.rotation.set(0.3, 0.75, 0);
    const gpen = ARMS && window.PROCTOR_GEN && window.PROCTOR_GEN.pen && window.PROCTOR_GEN.pen(1, 0.15);
    if (gpen) { gpen.rotation.x = Math.PI / 2; gpen.position.set(0, 0, -0.075); pen.add(gpen); } // 생성 시험장: 샤프
    else if (!HANDS) { bx(pen, 0.009, 0.009, 0.1, 0x24242c, 0, 0, 0); bx(pen, 0.01, 0.01, 0.018, 0xdedee6, 0, 0, -0.058); } // 그림 손은 펜을 쥐고 있다
    // 안경 전 단계의 책상 위 소품: 필통 속 폰 · 지우개 액정 (스캔할 때만 열리고 켜진다)
    const gx = MY.x - 0.25, gz = MY.z - 0.045;
    const pcase = pivot(sc, gx, 0.744, gz); pcase.rotation.y = 0.14; pcase.visible = false;
    const genCase = GEN_ROOM && window.MODELS.pcase ? modelInst('pcase') : null; // 생성 시험장: 필통 뚜껑은 생성 모델
    bx(pcase, 0.15, genCase ? 0.02 : 0.024, 0.07, 0x2c3a5c, 0, genCase ? 0.01 : 0.012, 0); bx(pcase, 0.142, 0.002, 0.062, 0x08080b, 0, 0.0245, 0);
    const caseT = canvasTex(260, 104, true), caseFace = plane(pcase, 0.134, 0.0536, new THREE.MeshBasicMaterial({ map: caseT.t, fog: false }), 0, 0.0262, 0, -Math.PI / 2);
    const lid = pivot(pcase, 0, 0.026, -0.035);
    if (genCase) { genCase.scale.set(0.158, 0.034, 0.078); genCase.position.set(0, 0.012, 0.036); lid.add(genCase); }
    else { bx(lid, 0.152, 0.008, 0.072, 0x3a4a72, 0, 0.004, 0.036); bx(lid, 0.146, 0.003, 0.004, 0xc9b458, 0, 0.004, 0.071); }
    const eraser = pivot(sc, gx + 0.01, 0.744, gz); eraser.rotation.y = 0.2; eraser.visible = false;
    bx(eraser, 0.035, 0.026, 0.044, 0xf4f1e8, -0.048, 0.013, 0); bx(eraser, 0.082, 0.028, 0.046, 0x2b5f8a, 0.01, 0.014, 0); bx(eraser, 0.068, 0.002, 0.036, 0x0b0b0e, 0.01, 0.0285, 0);
    const lcdT = canvasTex(128, 64, false), lcdFace = plane(eraser, 0.062, 0.031, new THREE.MeshBasicMaterial({ map: lcdT.t, fog: false }), 0.01, 0.0298, 0, -Math.PI / 2);
    // 입실 검사 소품: 물그릇과 안경(가오카오), 탐지봉(수능). 그 장면에서만 보인다
    const bowl = pivot(sc, MY.x + 0.2, 0.744, MY.z - 0.1); bowl.visible = false;
    bx(bowl, 0.2, 0.012, 0.15, 0x8f98a4, 0, 0.006, 0); for (const [w, d, x, z] of [[0.2, 0.012, 0, -0.07], [0.2, 0.012, 0, 0.07], [0.012, 0.15, -0.095, 0], [0.012, 0.15, 0.095, 0]]) bx(bowl, w, 0.05, d, 0x9aa3ae, x, 0.03, z);
    bx(bowl, 0.176, 0.004, 0.126, 0, 0, 0.044, 0, new THREE.MeshBasicMaterial({ color: 0x4fa3c8, transparent: true, opacity: 0.8 }));
    const dunk = pivot(bowl, 0, 0.3, 0); for (const x of [-0.035, 0.035]) { bx(dunk, 0.06, 0.006, 0.04, 0x17151c, x, 0, 0); bx(dunk, 0.048, 0.007, 0.028, 0x9fd8ee, x, 0, 0); } bx(dunk, 0.012, 0.006, 0.006, 0x17151c, 0, 0, 0);
    bx(dunk, 0.5, 0.07, 0.07, 0xb03a30, 0.36, 0.05, 0.0); bx(dunk, 0.07, 0.03, 0.06, 0xd9a57c, 0.09, 0.02, 0.0);
    const bubbles = [0, 1, 2, 3].map(i => bx(bowl, 0.01, 0.01, 0.01, 0xffffff, -0.05 + i * 0.033, 0.05, (i % 2) * 0.03 - 0.015));
    const wand = pivot(sc, MY.x, 1.0, MY.z - 0.25); wand.visible = false; bx(wand, 0.04, 0.03, 0.3, 0x17151c, 0, 0, -0.1); bx(wand, 0.12, 0.014, 0.12, 0x2a2a32, 0, 0, 0.1); const wandLed = glowMat(0x3a1010); bx(wand, 0.03, 0.01, 0.03, 0, 0, 0.02, 0.0, wandLed); bx(wand, 0.07, 0.07, 0.4, 0x1c2a4a, 0, 0.02, -0.45);
    // 단추 스티커 장면: 고개를 숙여 내려다본 내 옷. 감독관 손이 단추마다 스티커를 붙인다
    const shirt = pivot(sc, 0, -5, 0); shirt.visible = false;
    bx(shirt, 0.9, 0.62, 0.02, 0x3f5285, 0, 0, 0); bx(shirt, 0.06, 0.62, 0.006, 0x4a5f96, 0, 0, 0.012); bx(shirt, 0.012, 0.62, 0.004, 0x34447a, 0.03, 0, 0.016);
    for (const sx of [-1, 1]) { const c = bx(shirt, 0.2, 0.07, 0.016, 0x34447a, sx * 0.12, 0.27, 0.018); c.rotation.z = sx * 0.5; }
    const stk = canvasTex(64, 64, false); { const g = stk.g; g.clearRect(0, 0, 64, 64); g.fillStyle = '#b05a10'; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.fillStyle = '#4a2400'; g.font = `800 17px ${FONT}`; g.textAlign = 'center'; g.fillText('검사필', 32, 38); stk.t.needsUpdate = true; }
    const stickers = [0.15, 0, -0.15].map((y, i) => { bx(shirt, 0.03, 0.03, 0.008, 0xe8ecf2, 0, y, 0.018); if (i === 0) bx(shirt, 0.011, 0.011, 0.004, 0x101014, 0, y, 0.024); const m = plane(shirt, 0.085, 0.085, new THREE.MeshBasicMaterial({ map: stk.t, transparent: true, alphaTest: 0.5, fog: false }), 0, y, 0.028); m.rotation.z = (i - 1) * 0.25; m.visible = false; return m; });
    const sArm = pivot(shirt, 0.6, 0.15, 0.05); bx(sArm, 0.6, 0.085, 0.07, 0xb03a30, 0.37, 0, 0); bx(sArm, 0.09, 0.06, 0.05, 0xd9a57c, 0.03, 0, 0);
    return { paper, paperTex, watch, pen, gadget: { pcase, lid, caseT, caseFace, eraser, lcdT, open: 0, bowl, dunk, bubbles, wand, wandLed, shirt, stickers, sArm } };
  }
  let MOLE = null, EVS = null, EX_DOOR = null; // EVS: 변호사시험 2교시에 끌려 나가는 앞자리 수험생
  function seat() { return EX && EX.my && EX.X0 != null ? [(EX.my.x - (EX.X0 + 0.5)) / ((EX.X1 - 0.5) - (EX.X0 + 0.5)), (EX.my.z + 0.2 - EX.zFront) / (EX.zBack - EX.zFront)] : [0.5, 0.6]; }
  // [저승] 저승 입학시험: 떠도는 망자(물방울)와, 이름 부르는 사자의 고개·촛불 ---------------------------------------
  W.uwYawTo = (side, u) => { if (!EX || !EX.my || EX.AL == null || !EX.eye) return null; const x = side === 'L' ? EX.AL : EX.AR, z = lerp(EX.zBack, EX.zFront, u); return Math.atan2(-(x - EX.eye.x), -(z - EX.eye.z)); }; // 고개를 이만큼(왼쪽 +) 돌리면 그 자리가 보인다
  W.flk = () => W.ok && EX && EX.layout === 'room' && !EX.home && EX.paper && EX.my && EX.desks && EX.desks.length && EX.AR != null && EX.zFront != null ? EX : null; // [t111 시안 ?flick=aim] 책상 줄이 있는 교실형 시험장 (flick-aim.js)
  W.aisle = () => EX && EX.AL != null && EX.zBack != null ? { AL: EX.AL, AR: EX.AR, zB: EX.zBack, zF: EX.zFront } : null; // [t108] 동선 예측 칩: 감독관이 갈 길을 화면에 찍을 때
  W.staffAt = (s, i, E) => { if (!W.ok || !EX || !EX.eye || EX.AL == null && !s.fixed) return null; const p = staffPlace(s, i, E); return p ? { x: p.x, z: p.z, d: Math.hypot(p.x - EX.eye.x, p.z - EX.eye.z) } : null; }; // [12-15 스텔스 4단계] 감독관이 화면에서 실제로 서 있는(앉아 있는) 자리와 나까지 거리 (m)
  W.uwMyU = () => EX && EX.my && EX.zBack != null ? (EX.zBack - EX.my.z) / (EX.zBack - EX.zFront) : 0.45; // 내 줄의 u (0 뒤 · 1 앞)
  let UW = null;
  function uwBuild(sc, MY) {
    const m = makeHuman({ top: 0xc9ced2, sleeve: 0xc9ced2, leg: 0xc9ced2, shirt: 0xc9ced2, robe: true, hair: 'none', skin: 0xc4d0d6, eyeC: 0x050506 }), H = 0x07080b; // 소복 입은 망자
    bx(m.head, 0.22, 0.08, 0.23, H, 0, 0.125, -0.005); bx(m.head, 0.23, 0.52, 0.07, H, 0, -0.13, -0.1); bx(m.head, 0.035, 0.44, 0.19, H, -0.112, -0.09, 0); bx(m.head, 0.035, 0.44, 0.19, H, 0.112, -0.09, 0); bx(m.head, 0.085, 0.36, 0.02, H, -0.055, -0.07, 0.113); // 젖어서 늘어진 긴 머리 (얼굴 왼쪽 절반을 가리고 한쪽 눈만 보인다)
    m.head.children.forEach(c => { if (c.isMesh && Math.abs(c.position.y + 0.07) < 0.001 && c.position.z > 0.1) c.material = mat(0x241818); }); // 입은 핏기 없이 어둡게
    m.root.traverse(o => { if (o.isMesh && o.material && o !== m.cone) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.86; if (o.material.emissive && o.material.color && o.material.color.getHSL({}).l > 0.4) o.material.emissive.setHex(0x14202a); } }); m.cone.visible = false; sc.add(m.root); // 피부·소복만 촛불 아래에서도 차갑고 창백하게 (머리카락은 그대로 검게)
    const dm = new THREE.MeshBasicMaterial({ color: 0xd8efff, transparent: true, opacity: 0.9, fog: false }), drops = [];
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(UNIT, dm); d.scale.set(0.006, 0.018, 0.006); d.visible = false; sc.add(d); drops.push(d); }
    const wet = canvasTex(128, 128, true); { const g = wet.g; let sd = 41; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // 젖은 종이: 울퉁불퉁하게 번진 얼룩, 짙은 가장자리, 가운데 고인 물
      const blob = (cx, cy, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283, q = r * (0.8 + 0.28 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(a * 7)); i ? g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) : g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.fill(); };
      blob(64, 64, 52, 'rgba(70,78,84,0.34)'); blob(64, 64, 47, 'rgba(120,128,130,0.5)'); blob(62, 66, 38, 'rgba(96,106,112,0.42)'); for (let i = 0; i < 5; i++) blob(64 + (rr() - 0.5) * 80, 64 + (rr() - 0.5) * 80, 7 + rr() * 9, 'rgba(100,110,116,0.45)');
      const gr = g.createRadialGradient(58, 58, 2, 62, 62, 22); gr.addColorStop(0, 'rgba(235,245,255,0.5)'); gr.addColorStop(0.6, 'rgba(190,210,230,0.16)'); gr.addColorStop(1, 'rgba(190,210,230,0)'); g.fillStyle = gr; g.fillRect(30, 30, 70, 70);
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(52, 50, 8, 4, -0.6, 0, Math.PI * 2); g.fill(); wet.t.needsUpdate = true; } // 시험지에 번진 물자국
    const marks = []; for (let i = 0; i < 14; i++) { const p = plane(sc, 0.085, 0.085, new THREE.MeshBasicMaterial({ map: wet.t, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0.7466, 0, -Math.PI / 2); p.visible = false; marks.push(p); }
    const sh = canvasTex(64, 64, true); { const g = sh.g, gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sh.t.needsUpdate = true; } // 머리 위에 무언가 있을 때 시험지에 드리우는 그림자
    const shadow = plane(sc, 0.38, 0.32, new THREE.MeshBasicMaterial({ map: sh.t, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1 }), MY.x, 0.7464, MY.z - 0.14, -Math.PI / 2); shadow.visible = false;
    UW = { m, drops, marks, shadow, sc };
  }
  function uwRender(E, now) {
    const U = UW, g = E.ghost, m = U.m, C = E.call;
    if (C && C.by) { const sm = EX.staff[E.staff.indexOf(C.by)]; if (sm && sm.head) { if (C.phase === 'call') sm.head.rotation.z = 0.1 + Math.sin(now * 1.3) * 0.12; else if (C.phase === 'nod') sm.head.rotation.x = Math.sin(clamp(C.k / 0.8, 0, 1) * Math.PI * 2) * 0.35; } } // 부르는 동안 고개를 갸웃, 돌아봐 주면 끄덕인다
    if (EX.candle) { const f = EX.candle.flame; if (C && C.phase === 'call') f.rotation.set(-(1 - Math.min(1, Math.abs(C.yaw))) * 0.5, 0, clamp(C.yaw, -1, 1) * 0.6); else f.rotation.set(0, 0, 0); } // 촛불이 부르는 사자 쪽으로 눕는다
    if (!g) { m.root.visible = false; U.shadow.visible = false; return; }
    const over = { x: EX.my.x, z: EX.my.z - 0.62 }, aisle = (side, u) => ({ x: (side === 'L' ? EX.AL : EX.AR) + (side === 'L' ? 0.22 : -0.22), z: lerp(EX.zBack, EX.zFront, u) });
    let p, yaw, lean = 0, hp = 0.3;
    if (g.phase === 'roam') { p = aisle(g.side, g.u); yaw = g.du > 0 ? Math.PI : 0; }
    else if (g.phase === 'come') { const a = aisle(g.from.side, g.from.u), k = ease(clamp(g.k, 0, 1)); p = { x: lerp(a.x, over.x, k), z: lerp(a.z, over.z, k) }; yaw = Math.atan2(over.x - a.x, over.z - a.z); lean = 0.1 * k; }
    else if (g.phase === 'over') { p = over; yaw = Math.atan2(EX.eye.x - over.x, EX.eye.z - over.z); lean = 0.15; hp = E.caught && E.caughtHow === 'ghost' ? 0.5 : 0.85; } // 내 책상 너머로 몸을 숙여 시험지를 내려다본다 (시험지를 보는 동안은 화면 밖)
    else { const b = aisle(g.to.side, g.to.u), k = ease(clamp(g.k, 0, 1)); p = { x: lerp(over.x, b.x, k), z: lerp(over.z, b.z, k) }; yaw = Math.atan2(b.x - over.x, b.z - over.z); lean = 0.15 * (1 - k); }
    poseModel(m, { x: p.x, y: 0.03 + Math.sin(now * 1.7) * 0.02, z: p.z, yaw, moving: false, walk: 0, phase: 'stand', now, headPitch: hp, hidden: false }); // 발이 닿지 않고 조금 떠서 미끄러진다
    m.body.rotation.x = lean; m.arms[0].rotation.set(0.25, 0, 0.06); m.arms[1].rotation.set(0.25, 0, -0.06); // 팔은 등 뒤로 늘어뜨린다 (시험지를 보는 동안 화면에 손이 들어오지 않게)
    if (window.PROCTOR_GEN) { m.type = 'ghost'; // 시안(12-04): 목각 망자. 상자처럼 조금 떠서, 허리를 숙이고, 팔은 뒤로. 몸은 조금 비친다
      if (PROCTOR_GEN.pose(m, { p: { x: p.x, y: 0.03 + Math.sin(now * 1.7) * 0.02, z: p.z, moving: false }, now, scene: U.sc, snap: REAL ? null : SNAP, extra: { bend: lean * 2, la: 0.25, ra: 0.25 } }) && m.carve && !m.carve.userData.ghostly) { m.carve.userData.ghostly = 1; m.carve.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.material.opacity = 0.86; } }); } }
    if (EX.views && !EX.views.ghostlook) EX.views.ghostlook = { yaw: 0, pitch: 0.22, fov: 56 }; // 올려다본 순간: 내려다보는 망자의 얼굴
    const P = EX.paper ? EX.paper.position : { x: EX.my.x, z: EX.my.z - 0.02 }, pw = 0.31, ph = 0.43;
    U.drops.forEach((d, i) => { const dd = g.drops[i]; d.visible = !!dd; if (dd) { const k = clamp(dd.t / 0.32, 0, 1); d.position.set(P.x + (dd.u - 0.5) * pw, 1.3 - 0.55 * k * k, P.z + (dd.v - 0.5) * ph); } }); // 떨어지는 물방울
    U.marks.forEach((mk, i) => { const M = g.marks[g.marks.length - 1 - i]; mk.visible = !!M; if (M) { const gr = M.s * (0.3 + 0.7 * (1 - Math.pow(1 - Math.min(1, M.t / 2.2), 2))); mk.scale.set(gr, gr, 1); mk.rotation.z = (M.u * 37 + M.v * 91) % 6.28; /* 떨어진 자리에서 천천히 번진다 */ mk.position.set(P.x + (M.u - 0.5) * pw, 0.7466 + i * 0.00002, P.z + (M.v - 0.5) * ph); mk.material.opacity = 0.85 * (1 - clamp((M.t - 9) / 5, 0, 1)); } });
    const pres = g.phase === 'over' ? 1 : g.phase === 'come' ? g.k : g.phase === 'go' ? 1 - g.k : 0; U.shadow.visible = pres > 0.01; U.shadow.material.opacity = 0.5 * pres;
  }
  function secDevices(sc, tier, X1, HY, Z0, X0, MY) { // CCTV·탐지 전파 장치·드론
    let cctv = null, pulse = null, drone = null;
    if (tier.sec.includes('cctv')) {
      const g = pivot(sc, X1 - 0.25, HY - 0.32, Z0 + 1.9); bx(g, 0.06, 0.2, 0.06, 0x9b9eac, 0, 0.12, 0); bx(g, 0.2, 0.05, 0.2, 0x9b9eac, 0.1, 0.22, 0);
      const body = pivot(g, 0, 0, 0); bx(body, 0.16, 0.14, 0.32, 0xd4d6de, 0, 0, 0); bx(body, 0.1, 0.1, 0.02, 0x1b2030, 0, 0, 0.17);
      const led = glowMat(0x6b2a2a); bx(body, 0.03, 0.03, 0.02, 0, 0.05, 0.05, 0.165, led);
      const cone = gazeCone(); cone.position.set(0, 0, 0.18); body.add(cone);
      cctv = { body, led, cone, base: Math.atan2(MY.x - (X1 - 0.25), MY.z + 0.42 - (Z0 + 1.9)) };
    }
    if (tier.sec.includes('pulse')) {
      const g = pivot(sc, X1 - 1.4, 2.0, Z0 + 0.16); bx(g, 0.36, 0.26, 0.14, tier.pulse === 'screen' ? 0x2a3a5a : 0x3a3f4a, 0, 0, 0);
      const led = glowMat(0x5a2a2a); bx(g, 0.06, 0.06, 0.02, 0, -0.1, 0.04, 0.08, led);
      bx(g, 0.02, 0.3, 0.02, 0x2a2a30, 0.1, 0.28, 0); bx(g, 0.05, 0.05, 0.05, 0, 0.1, 0.44, 0, glowMat(0xff3048));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 48), new THREE.MeshBasicMaterial({ color: tier.pulse === 'screen' ? 0x45e5ee : tier.pulse === 'emp' ? 0x7fb4ff : 0xff3048, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(X1 - 1.4, 1.6, Z0 + 0.4); ring.visible = false; sc.add(ring);
      pulse = { led, ring };
    }
    if (tier.mech.includes('drone')) { { // 교실 안을 돌아다니는 순찰 드론
        drone = pivot(sc, 0, 2.0, 0); bx(drone, 0.34, 0.08, 0.34, 0x2a2c34, 0, 0, 0); bx(drone, 0.1, 0.06, 0.1, 0x111216, 0, -0.06, 0.1);
        for (const [dx, dz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) { bx(drone, 0.03, 0.06, 0.03, 0x2a2c34, dx, 0.04, dz); bx(drone, 0.2, 0.008, 0.03, 0x8a8f99, dx, 0.08, dz); }
        const dled = glowMat(0x6b2a2a); bx(drone, 0.05, 0.05, 0.05, 0, 0, -0.1, 0.1, dled); drone.userData.led = dled;
        const beam = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.25, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); beam.position.y = -0.7; drone.add(beam); drone.userData.beam = beam;
      }
    }
    return { cctv, pulse, drone, X0, X1 };
  }
  function buildClassroom(ti, tier, R) {
    const S = SKY[R.sky], big = !!R.hall, huge = !!R.huge, rnd = seeded(ti + 3), vd = !!R.void;
    // ?room=wide: 줄 간격 2.4m(통로 1.7m)·앞뒤 1.75m·천장 3.3m 이상. 책상 수와 내 자리(앞에서 몇째 줄)는 그대로
    const WD = !WIDE ? null : huge ? { X1: 11.6, Z0: -13.1, Z1: 9.2, HY: 5.0, COLS: [-9.0, -6.6, -4.2, -1.8, 0.6, 3.0, 5.4, 7.8, 10.2], ROWS: [-10.5, -8.75, -7.0, -5.25, -3.5, -1.75, 0, 1.75, 3.5, 5.25, 7.0] }
      : big ? { X1: 8.4, Z0: -9.5, Z1: 7.4, HY: 4.0, COLS: [-6.6, -4.2, -1.8, 0.6, 3.0, 5.4], ROWS: [-7.0, -5.25, -3.5, -1.75, 0, 1.75, 3.5, 5.25] }
      : { X1: 6.0, Z0: -7.5, Z1: 5.6, HY: 3.3, COLS: [-4.2, -1.8, 0.6, 3.0], ROWS: [-5.25, -3.5, -1.75, 0, 1.75, 3.5] };
    const X1 = WD ? WD.X1 : huge ? 8.6 : big ? 6.4 : 4.6, X0 = -X1, Z0 = WD ? WD.Z0 : huge ? -9.6 : big ? -7.6 : -6, Z1 = WD ? WD.Z1 : huge ? 7.6 : big ? 6.2 : 4.6, HY = WD ? WD.HY : huge ? 4.4 : big ? 3.6 : 3;
    const COLS = WD ? WD.COLS : huge ? [-7.2, -5.4, -3.6, -1.2, 0.6, 2.4, 4.2, 6.0, 7.8] : big ? [-4.8, -3.0, -1.2, 0.6, 2.4, 4.2] : [-3.0, -1.2, 0.6, 2.4];
    const ROWS = WD ? WD.ROWS : huge ? [-8.4, -7.0, -5.6, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2, 5.6] : big ? [-5.6, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2] : [-4.2, -2.8, -1.4, 0, 1.4, 2.8];
    const AIS = WD ? 1.2 : 0.9, FOGK = WD ? 1.35 : 1; // 내 자리에서 양옆 통로까지
    const WIN = WD ? { w: 2.4, h: 1.75, y: 1.9, step: 3.0, z0: 2.0 } : { w: 2.0, h: 1.5, y: 1.85, step: 2.6, z0: 1.8 }; // 창문 (왼쪽 벽)
    const MY = { x: 0.6, z: 0 }, sc = new THREE.Scene(), B = batch();
    const BS = null, BW = B; // (천장·벽도 그림자를 드리운다: 해는 창 구멍으로만 들어온다)
    const AL = ROOMA && !vd && !R.candles && !R.racks && !['space', 'hell', 'glitch', 'night', 'white'].includes(R.sky); // ?roomlook=a: 이 방에 흰 칠을 쓰나
    const BP = AL ? batch(true) : BW, WALL = AL ? 0xefebe3 : R.wall; // 흰 칠 벽·천장은 따로 묶어 얼룩 없이
    let clockKeep = null;
    const fogC = R.fogC || S.fog;
    sc.background = new THREE.Color(fogC); sc.fog = new THREE.Fog(fogC, (vd ? 6 : big ? 9 : 7) * FOGK, (vd ? 40 : huge ? 30 : big ? 24 : 18) * FOGK);
    lights(sc, S, R.sky, vd ? null : { X0, X1, Z0, Z1, HY });
    if (R.redLight || R.board === 'screen' && R.sky === 'night') { const red = new THREE.PointLight(0xff2040, 6, 9, 1.5); red.position.set(0, 2.6, Z0 + 1.2); sc.add(red); }
    let candle = null, glowLamps = [];
    if (vd) { // 인류의 마지막 시험: 벽도 바닥도 없는 허공에 내 책상 하나
      const pts = [], r = seeded(77);
      for (let i = 0; i < 700; i++) { const a = r() * Math.PI * 2, b = (r() - 0.5) * Math.PI, d = 22 + r() * 10; pts.push(Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d, Math.sin(a) * Math.cos(b) * d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      sc.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));
      B.box(2.2, 0.06, 2.2, 0x1c1e2a, MY.x, -0.02, MY.z + 0.2);
    } else {
      const GENW = GEN_ROOM && window.FX && !R.candles && R.sky !== 'space'; // 벽·바닥도 생성 텍스처로
      const ft = PXD ? pxTex(PXD.tex.floor, (X1 - X0) / 1.6, (Z1 - Z0) / 1.6) : GENW ? pxTex(window.FX.tex.floor, (X1 - X0) / 2.2, (Z1 - Z0) / 2.2) : REAL ? realFloorTex(R.floor) : floorTex(R.floor); if (!PXD && !GENW) ft.repeat.set((X1 - X0) / (REAL ? 1.6 : 1.3), (Z1 - Z0) / (REAL ? 1.6 : 1.3));
      plane(sc, X1 - X0, Z1 - Z0, psx(new THREE.MeshLambertMaterial({ map: ft })), 0, 0, (Z0 + Z1) / 2, -Math.PI / 2);
      BP.box(X1 - X0, 0.05, Z1 - Z0, AL ? 0xf5f3ee : R.ceil || (R.sky === 'night' ? 0x2a2f40 : 0xe8e4d8), 0, HY, (Z0 + Z1) / 2);
      BP.box(X1 - X0, HY, 0.1, WALL, 0, HY / 2, Z0 - 0.05); BP.box(X1 - X0, HY, 0.1, WALL, 0, HY / 2, Z1 + 0.05);
      BP.box(0.1, HY, Z1 - Z0, WALL, X1 + 0.05, HY / 2, (Z0 + Z1) / 2);
      if (!REAL) BP.box(0.1, HY, Z1 - Z0, WALL, X0 - 0.05, HY / 2, (Z0 + Z1) / 2);
      else { // 리얼: 창 쪽 벽은 창 자리를 비워서 쌓는다 → 해가 창 모양으로만 들어온다
        const wins = []; for (let z = Z0 + WIN.z0; z < Z1 - 1; z += WIN.step) wins.push(z);
        const yb = WIN.y - WIN.h / 2 - 0.05, yt = WIN.y + WIN.h / 2 + 0.05, wx = X0 - 0.05;
        BP.box(0.1, yb, Z1 - Z0, WALL, wx, yb / 2, (Z0 + Z1) / 2); BP.box(0.1, HY - yt, Z1 - Z0, WALL, wx, (HY + yt) / 2, (Z0 + Z1) / 2);
        let zc = Z0; for (const z of wins) { const a = z - WIN.w / 2 - 0.05; if (a > zc) BP.box(0.1, yt - yb, a - zc, WALL, wx, (yb + yt) / 2, (zc + a) / 2); zc = z + WIN.w / 2 + 0.05; }
        if (Z1 > zc) BP.box(0.1, yt - yb, Z1 - zc, WALL, wx, (yb + yt) / 2, (zc + Z1) / 2);
      }
      for (const [w, d, x, z] of [[X1 - X0, 0.04, 0, Z0 + 0.02], [X1 - X0, 0.04, 0, Z1 - 0.02], [0.04, Z1 - Z0, X0 + 0.02, (Z0 + Z1) / 2], [0.04, Z1 - Z0, X1 - 0.02, (Z0 + Z1) / 2]]) {
        if (GENW) continue; // 벽 그림에 아랫단이 들어 있다
        if (AL) { BW.box(w + 0.01, 0.12, d + 0.02, 0x8f6a46, x, 0.06, z); continue; } // 흰 칠: 아랫단 대신 낮은 나무 걸레받이
        BW.box(w, 0.95, d, R.wain, x, 0.475, z); BW.box(w + 0.01, 0.05, d + 0.01, 0x5a4330, x, 0.97, z);
      }
      if (GENW) { // 네 벽 안쪽에 벽 그림을 붙인다
        const wm = n => psx(new THREE.MeshLambertMaterial({ map: pxTex(window.FX.tex.wall, n, 1) }));
        plane(sc, X1 - X0, HY, wm((X1 - X0) / 3), 0, HY / 2, Z0 + 0.004); plane(sc, X1 - X0, HY, wm((X1 - X0) / 3), 0, HY / 2, Z1 - 0.004, 0, Math.PI);
        plane(sc, Z1 - Z0, HY, wm((Z1 - Z0) / 3), X0 + 0.004, HY / 2, (Z0 + Z1) / 2, 0, Math.PI / 2); plane(sc, Z1 - Z0, HY, wm((Z1 - Z0) / 3), X1 - 0.004, HY / 2, (Z0 + Z1) / 2, 0, -Math.PI / 2);
      }
      const genProp = GENW; // 생성 시험장: 벽·천장에 붙는 소품도 생성 모델로 세운다
      const EL = tier.pulse === 'emp' ? [] : null; let ELM = null; // [평행우주] EMP 예고 때 물드는 천장 등
      if (!R.candles) for (let i = 0; i * 3 < Z1 - Z0 - 1; i++) for (let x = X0 + 2.2; x < X1 - 1; x += 2.4) {
        const lm = genProp && modelInst('light'); // 천장 형광등
        if (lm) { lm.scale.set(0.34, 0.12, 1.25); lm.position.set(x, HY - 0.085, Z0 + 2 + i * 3); sc.add(lm); }
        else if (REAL) { BW.box(0.62, 0.05, 1.32, 0xd8dade, x, HY - 0.03, Z0 + 2 + i * 3); const lt = bx(sc, 0.5, 0.012, 1.2, 0, x, HY - 0.06, Z0 + 2 + i * 3, LAMPM || (LAMPM = glowMat(R.sky === 'glitch' ? 0xe8c8ff : 0xfffcf2))); lt.userData.noCast = true; if (EL) { lt.material = ELM || (ELM = LAMPM.clone()); EL.push([x, Z0 + 2 + i * 3]); } } // 리얼: 형광등 판은 스스로 빛난다
        else B.box(0.5, 0.04, 1.2, R.sky === 'glitch' ? 0xd8a8ff : 0xfafaf4, x, HY - 0.03, Z0 + 2 + i * 3);
      }
      if (EL && EL.length) empLamps(sc, EL, HY, ELM);
      // 창문 (왼쪽 벽)
      const skyMat = new THREE.MeshBasicMaterial({ map: skyTex(R.sky), fog: false });
      const shine = new THREE.MeshBasicMaterial({ color: R.sky === 'dusk' ? 0xff9a50 : 0xffeab0, transparent: true, opacity: ['night', 'space', 'hell', 'glitch', 'void'].includes(R.sky) ? 0 : 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      for (let z = Z0 + WIN.z0; z < Z1 - 1; z += WIN.step) {
        if (WD) { // 넓은 시험장: 창이 더 크고, 창틀은 가운데 문설주로 두 짝
          plane(sc, WIN.w, WIN.h, skyMat, X0 + 0.02, WIN.y, z, 0, Math.PI / 2);
          const fr = AL && ROOMA2 ? 0x8a6442 : R.sky === 'space' ? 0x8a94a8 : R.candles ? 0x2a1010 : 0xf2efe6;
          for (const dz of [-WIN.w / 2 - 0.04, 0, WIN.w / 2 + 0.04]) B.box(0.09, WIN.h + 0.12, 0.08, fr, X0 + 0.05, WIN.y, z + dz);
          B.box(0.09, 0.08, WIN.w + 0.16, fr, X0 + 0.05, WIN.y + WIN.h / 2 + 0.04, z); B.box(0.2, 0.06, WIN.w + 0.16, fr, X0 + 0.1, WIN.y - WIN.h / 2 - 0.03, z);
          B.box(0.05, 0.035, WIN.w, fr, X0 + 0.06, WIN.y + 0.18, z);
          if (shine.opacity > 0 && !REAL) plane(sc, WIN.w - 0.1, 1.5, shine, X0 + 2.2, 0.012, z + 0.4, -Math.PI / 2);
          continue;
        }
        plane(sc, 2.0, 1.5, skyMat, X0 + 0.02, 1.85, z, 0, Math.PI / 2);
        const fr = AL && ROOMA2 ? 0x8a6442 : R.sky === 'space' ? 0x8a94a8 : R.candles ? 0x2a1010 : 0xf2efe6, wf = genProp && window.FX.sprites && window.FX.sprites.window;
        if (wf) plane(sc, wf.w, wf.h, GENWIN || (GENWIN = new THREE.MeshLambertMaterial({ map: pxTex(wf.src), alphaTest: 0.5, color: 0xe6e6e6 })), X0 + 0.06, wf.y, z, 0, Math.PI / 2); // 창틀 그림 한 장 (유리 자리는 뚫려 있어 창밖이 보인다)
        else { for (const dz of [-1.04, 0, 1.04]) B.box(0.08, 1.62, 0.08, fr, X0 + 0.05, 1.85, z + dz);
          B.box(0.08, 0.08, 2.16, fr, X0 + 0.05, 2.64, z); B.box(0.16, 0.06, 2.16, fr, X0 + 0.08, 1.07, z); }
        if (shine.opacity > 0 && !REAL) plane(sc, 1.9, 1.3, shine, X0 + 2.0, 0.012, z + 0.4, -Math.PI / 2); // 리얼: 바닥의 햇빛은 진짜 그림자로
      }
      // 앞: 칠판·시계, 오른쪽: 문·안내문, 뒤: 사물함
      if (R.board !== 'none') {
        const genBoard = GEN_ROOM && window.MODELS.board && R.board !== 'screen' && !R.candles && R.sky !== 'space'; // 생성 시험장: 칠판 틀·받침은 생성 모델이 맡는다 (proctor-gen.js)
        if (!genBoard) BW.box(5.6, 1.5, 0.08, R.board === 'screen' ? 0x0c0e16 : 0x6b4a30, 0, 1.6, Z0 + 0.06);
        plane(sc, 5.4, 1.32, psx(new THREE.MeshLambertMaterial({ map: boardTex(R.board, tier.lines.length ? tier.lines : [tier.name]), emissive: R.board === 'screen' ? 0x223344 : 0x000000 })), 0, 1.6, Z0 + 0.105);
        if (!genBoard) B.box(5.6, 0.05, 0.14, 0x6b4a30, 0, 0.84, Z0 + 0.12);
        else { const bd = modelInst('board'); bd.scale.set(5.92, 1.7, 0.2); bd.position.set(0, 1.565, Z0 + 0.045); sc.add(bd); } // 칠판 틀과 분필 받침: 글씨는 위의 판이 앞에서 그대로 보인다
      }
      if (R.tv && genProp && window.MODELS.tv) { // TV: 몸통(앞쪽 정점들)이 원래 자리(1.1 × 0.7)를 딱 채우게 크기를 재서 맞춘다
        const tv = modelInst('tv'), P = tv.geometry.attributes.position; tv.geometry.computeBoundingBox(); const bb = tv.geometry.boundingBox, zc = bb.max.z * 0.6; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (let i = 0; i < P.count; i++) if (P.getZ(i) > zc) { x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
        const sx = 1.16 / (x1 - x0), sy = 0.76 / (y1 - y0); tv.scale.set(sx, sy, 0.42 / bb.max.z); tv.position.set(3.6 - (x0 + x1) / 2 * sx, 2.35 - (y0 + y1) / 2 * sy, Z0 + 0.02); sc.add(tv);
      } else if (R.tv) B.box(1.1, 0.7, 0.1, 0x1c1d22, 3.6, 2.35, Z0 + 0.1);
      const spk = R.speaker && genProp && modelInst('speaker');
      if (spk) { spk.scale.set(0.42, 0.5, 0.4); spk.position.set(X1 - 0.22, HY - 0.5, Z0 + 2.6); spk.rotation.y = -Math.PI / 2; sc.add(spk); }
      else if (R.speaker) { B.box(0.4, 0.5, 0.2, 0x2a2a30, X1 - 0.3, HY - 0.5, Z0 + 2.6); B.box(0.3, 0.3, 0.02, 0x15151a, X1 - 0.41, HY - 0.5, Z0 + 2.6); }
      if (R.banner) plane(sc, 3.2, 0.6, new THREE.MeshBasicMaterial({ map: bannerTex(R.banner) }), 0, HY - 0.45, Z0 + 0.11);
      const clockT = canvasTex(64, 64, false);
      plane(sc, 0.42, 0.42, new THREE.MeshBasicMaterial({ map: clockT.t, transparent: true }), 0, HY - 0.38, Z0 + 0.11);
      if (genProp && window.MODELS.clock) { const c = modelInst('clock'); c.scale.set(0.54, 0.54, 0.07); c.position.set(0, HY - 0.38, Z0 + 0.065); sc.add(c); } // 시계 몸통: 바늘은 위의 판에 게임이 그린다
      clockKeep = clockT;
      if (GEN_ROOM && !R.candles && R.sky !== 'space') { const m = modelInst('door'); if (m) { m.position.set(X1 - 0.09, 0, Z0 + 1.4); m.scale.setScalar(2.15); m.rotation.y = -Math.PI / 2; sc.add(m); } const pd = modelInst('podium'); if (pd) { pd.position.set(0.6, 0, Z0 + 0.7); pd.scale.setScalar(1.08); pd.rotation.y = Math.PI; sc.add(pd); } }
      else if (tier.id === 'bar') { // 변호사시험: 열리는 문. 열리면 복도 불빛이 들어온다 (2교시에 앞자리를 데리고 나가는 문)
        const lit = plane(sc, 0.96, 2.06, new THREE.MeshBasicMaterial({ color: 0xfff1d6, fog: false }), X1 - 0.055, 1.03, Z0 + 1.4, 0, -Math.PI / 2);
        const hinge = pivot(sc, X1 - 0.04, 0, Z0 + 0.9); bx(hinge, 0.08, 2.1, 1.0, 0x8a6a4a, 0, 1.05, 0.5); bx(hinge, 0.1, 0.5, 0.36, 0xcfe8f5, -0.02, 1.55, 0.35);
        const glow = new THREE.PointLight(0xffe6b8, 0, 6, 1.4); glow.position.set(X1 - 0.7, 1.7, Z0 + 1.4); sc.add(glow); EX_DOOR = { hinge, lit, glow, sc }; }
      else { BW.box(0.08, 2.1, 1.0, 0x8a6a4a, X1 - 0.04, 1.05, Z0 + 1.4); BW.box(0.1, 0.5, 0.36, 0xcfe8f5, X1 - 0.06, 1.55, Z0 + 1.25); }
      plane(sc, 0.64, 0.48, psx(new THREE.MeshLambertMaterial({ map: noteTex(tier.lines[tier.lines.length - 1] || tier.name) })), X1 - 0.02, 1.6, Z0 + 3.6, 0, -Math.PI / 2);
      B.box(0.3, 0.3, 0.2, 0x3a3a40, X1 - 0.12, HY - 0.4, Z0 + 4.6);
      const LK = R.lockers || [0x9aa0a8, 0x8d939c];
      if (R.racks) for (let x = X0 + 1.3; x < X1 - 0.6; x += 1.32) { B.box(1.0, 2.0, 0.6, 0x2a2e36, x, 1.0, Z1 - 0.35); for (let k = 0; k < 6; k++) B.box(0.8, 0.04, 0.02, k % 2 ? 0x45e5ee : 0x62d84a, x, 0.4 + k * 0.28, Z1 - 0.65); }
      else if (GEN_ROOM && !R.candles && R.sky !== 'space') for (let x = X0 + 1.3; x < X1 - 0.6; x += 1.32) { const m = modelInst('lockers'); if (m) { m.position.set(x, 0, Z1 - 0.3); m.scale.setScalar(1.35); m.rotation.y = Math.PI; sc.add(m); } }
      else for (let x = X0 + 1.3; x < X1 - 0.6; x += 1.32) B.box(1.1, 1.2, 0.5, (Math.round(x * 10) % 2) ? LK[0] : LK[1], x, 0.6, Z1 - 0.28);
      if (R.candles) { // 저승: 벽 등롱
        for (let z = Z0 + 1.5; z < Z1 - 1; z += 3) for (const x of [X0 + 0.2, X1 - 0.2]) { B.box(0.18, 0.3, 0.18, 0x8a1a1a, x, 2.2, z); const l = new THREE.PointLight(0xff5a2a, 2.2, 5, 1.6); l.position.set(x + (x < 0 ? 0.3 : -0.3), 2.1, z); sc.add(l); glowLamps.push(l); }
      }
    }
    // 책상·의자·수험생
    const TOP = R.floor === 'darktile' || R.floor === 'metal' ? 0x6a5a4a : R.candles ? 0x4a2a1a : 0xc89a64, METAL = 0x8c9099, SEAT = 0xb98a58, DMET = 0x6a6e76;
    const CLOTH = R.sky === 'space' ? [0x6a8a5a, 0x5a6a9a, 0x8a5a9a, 0x4a8a8a] : R.candles ? [0xe8e4dc, 0xd8d4cc, 0xc8c4bc] : [0x3f4f78, 0x5a5f6b, 0x7a3b3b, 0x2f5d50, 0x4b4b4b, 0x6b5a46, 0x8a8f99, 0x3b3550, 0xb0a48c, 0x24324a];
    const SKINS = R.sky === 'space' ? [0x7ad06a, 0x6ac0d0, 0xb08ad0] : R.candles ? [0xd8d4cc] : [0xe2b48e];
    const HAIRS = [0x1f1a1c, 0x2b211c, 0x3a2a20, 0x161214, 0x4a3226];
    const GENR = GEN_ROOM && !R.candles && R.sky !== 'space' && !vd; // 사람이 치는 보통 시험장만 생성 모델로
    const put = (name, x, y, z, sx, sy, sz, ry) => { const m = modelInst(name); if (m) { m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry || 0; sc.add(m); } return m; };
    const desks = [], walls = [], PXS = PXD && !R.candles && R.sky !== 'space'; // walls: 시선을 가리는 칸막이 선분 (hack-branch.js 5단계 대상 고르기가 씀, 12-18) // 사람 수험생만 그림으로 바꾼다
    const SCSET = R.sky === 'space' ? 'alien' : R.candles ? 'dead' : null; // 12-06: 우주 방은 목각 외계 수험생, 저승은 목각 망자 (stu-carve.js SETS, 없으면 예전처럼 상자 수험생)
    const SCB = WD && window.STU_CARVE && (!SCSET || window.STU_CARVE.sets) && !vd && !GENR && !PXS ? window.STU_CARVE.begin(SCSET) : null; // 시안 ?stu3d=1: 목각 수험생·책상·의자 (stu-carve.js)
    const FRONTZ = Math.max(...ROWS.filter(r => r < MY.z - 0.01), -99), MOLET = tier.mech.includes('mole'), BART = tier.id === 'bar';
    ROWS.forEach(z => COLS.forEach(x => {
      const mine = x === MY.x && z === MY.z;
      if (vd && !mine) return;
      const dz = z - 0.02, fy = R.floaty && !mine ? Math.sin(x * 3 + z * 2) * 0.06 : 0;
      const F3 = x === MY.x && z === FRONTZ && (MOLET || BART), S3 = !SCB ? null : mine ? SCB.mine(x, dz) : SCB.seat(x, z, fy, F3 ? { kind: 'stu_man3', s: window.STU_CARVE.H, noStu: true, noChair: MOLET && !BART } : null);
      if (GENR) put('desk', x, fy, dz, 0.62, 0.741, 0.56, DESK_YAW); // 윗면이 시험지 바로 아래에 오게 높이를 맞춘다
      else if (WD && S3 && !S3.box) { /* 목각 책상은 stu-carve.js 가 한 번에 붙인다 (실사 ?stureal=1 은 box: 리얼 책상 그대로) */ }
      else if (WD) { // 넓은 시험장 책상: 윗판(가장자리 띠) + 책 받침 + 네 다리 + 발 받침
        const y = fy, EDGE = 0x3a3c42;
        B.box(0.68, 0.03, 0.48, TOP, x, 0.725 + y, dz); B.box(0.69, 0.012, 0.49, EDGE, x, 0.704 + y, dz);
        B.box(0.6, 0.012, 0.34, DMET, x, 0.6 + y, dz - 0.05); B.box(0.6, 0.1, 0.012, DMET, x, 0.65 + y, dz - 0.22); B.box(0.012, 0.1, 0.34, DMET, x - 0.3, 0.65 + y, dz - 0.05); B.box(0.012, 0.1, 0.34, DMET, x + 0.3, 0.65 + y, dz - 0.05);
        for (const sx of [-0.31, 0.31]) for (const sz of [-0.2, 0.2]) B.box(0.028, 0.7, 0.028, METAL, x + sx, 0.35 + y, dz + sz);
        for (const sx of [-0.31, 0.31]) { B.box(0.022, 0.022, 0.4, METAL, x + sx, 0.1 + y, dz); B.box(0.022, 0.03, 0.4, METAL, x + sx, 0.685 + y, dz); }
        B.box(0.6, 0.022, 0.022, METAL, x, 0.1 + y, dz + 0.17);
      } else {
        B.box(0.62, 0.04, 0.44, TOP, x, 0.72 + fy, dz); B.box(0.56, 0.08, 0.36, METAL, x, 0.64 + fy, dz);
        B.box(0.03, 0.62, 0.4, METAL, x - 0.28, 0.31 + fy, dz); B.box(0.03, 0.62, 0.4, METAL, x + 0.28, 0.31 + fy, dz);
      }
      if ((!(PXS || GENR) || mine) && WD && !(S3 && !mine && !S3.box)) { // 넓은 시험장 의자: 나무 자리·등받이 + 쇠 다리 넷 + 등 기둥 둘
        const cz = z + 0.45 + (mine && window.ME_CHAIR_BACK ? window.ME_CHAIR_BACK : 0);
        B.box(0.42, 0.028, 0.4, SEAT, x, 0.45, cz); B.box(0.4, 0.2, 0.022, SEAT, x, 0.78, cz + 0.22, -0.1);
        for (const sx of [-0.18, 0.18]) { for (const sz of [-0.17, 0.17]) B.box(0.024, 0.44, 0.024, METAL, x + sx, 0.22, cz + sz); B.box(0.024, 0.46, 0.024, METAL, x + sx, 0.66, cz + 0.2, -0.1); B.box(0.024, 0.024, 0.36, METAL, x + sx, 0.08, cz); }
      } else if ((!(PXS || GENR) || mine) && !(S3 && !mine && !S3.box)) { // 목각 자리(?stu3d=1)는 목각 의자만 (예전엔 이 상자 의자의 등판이 목각 수험생 등을 뚫고 같이 보였다)
        const cb = mine && window.ME_CHAIR_BACK ? window.ME_CHAIR_BACK : 0; // 시안 ?me3d=carve: 내 의자를 목각 주인공 엉덩이 자리로
        B.box(0.4, 0.03, 0.38, SEAT, x, 0.44, z + 0.42 + cb); B.box(0.4, 0.26, 0.03, SEAT, x, 0.72, z + 0.62 + cb);
        B.box(0.03, 0.44, 0.36, METAL, x - 0.18, 0.22, z + 0.42 + cb); B.box(0.03, 0.44, 0.36, METAL, x + 0.18, 0.22, z + 0.42 + cb);
      }
      if (R.partitions) { const py = S3 && !mine ? S3.top - 0.74 : 0, dz = S3 && !mine ? S3.deskZ : z - 0.02; B.box(0.02, 0.5, 0.5, 0xb8c0c8, x - 0.33, 0.98 + py, dz); walls.push({ a: [x - 0.33, dz - 0.25], b: [x - 0.33, dz + 0.25], y0: 0.73 + py, y1: 1.23 + py }); if (!(mine && (tier.mech.includes('mole') || tier.id === 'bar'))) { B.box(0.62, 0.5, 0.02, 0xb8c0c8, x, 0.98 + py, dz - 0.24); walls.push({ a: [x - 0.31, dz - 0.24], b: [x + 0.31, dz - 0.24], y0: 0.73 + py, y1: 1.23 + py }); } /* 앞자리에 암행 감독관이 있는 시험은 내 책상 앞 가림막이 없다 (가리면 안 보인다) */ if (!mine) { B.box(0.3, 0.2, 0.02, 0x1a1c22, x, 0.9 + py, dz - 0.15); } }
      if (PXS) plane(sc, 0.62, 0.44, PXDESK || (PXDESK = new THREE.MeshLambertMaterial({ map: pxTex(PXD.tex.desk, 1, 1) })), x, 0.7412 + fy, dz, -Math.PI / 2);
      if (mine) return;
      desks.push({ x, z });
      if (S3) B.box(0.24, 0.004, 0.32, R.candles ? 0xe8d8b0 : 0xf4f1e6, x - 0.04, S3.top + 0.008, S3.deskZ + 0.02, 0, 0.1); else
      B.box(0.24, 0.004, 0.32, R.candles ? 0xe8d8b0 : 0xf4f1e6, x - 0.04, 0.743 + fy, dz + 0.02, 0, 0.1);
      const cl = CLOTH[Math.floor(rnd() * CLOTH.length)], hr = HAIRS[Math.floor(rnd() * HAIRS.length)], lean = 0.18 + rnd() * 0.12, sk = SKINS[Math.floor(rnd() * SKINS.length)];
      const front = x === MY.x && z === Math.max(...ROWS.filter(r => r < MY.z - 0.01), -99), mole = m => { if (!front || !m || !(tier.mech.includes('mole') || tier.id === 'bar')) return; const eyes = pivot(sc, x, 1.02, z + 0.56); bx(eyes, 0.035, 0.025, 0.01, 0, -0.045, 0, 0, glowMat(0xff3048)); bx(eyes, 0.035, 0.025, 0.01, 0, 0.045, 0, 0, glowMat(0xff3048)); eyes.visible = false; MOLE = { obj: m, eyes, y0: m.position.y, ry0: m.rotation.y, sx: m.scale.x, sprite: !!m.isSprite || !!(m.material && m.material.map && !m.children.length), sc }; };
      if (GENR) { const sk0 = Math.floor(rnd() * 3), sn = sk0 === 0 ? (desks.length % 2 ? 'stu2' : 'stu3') : 'stu' + (sk0 + 1), jx = x + (rnd() - 0.5) * 0.04, jy = (rnd() - 0.5) * 0.1, PG = window.PROCTOR_GEN;
        mole((PG && PG.student && PG.student(sn, jx, 0, z + 0.47, jy, sc)) || put(sn, jx, 0, z + 0.47, 1.2, 1.2, 1.2, STU_YAW[sn] + jy)); return; } // 뼈대 학생(움직인다). 아직 안 실렸으면 굳은 모델. 남학생(stu1)은 주인공 모습이라 다른 자리에는 앉히지 않는다
      if (PXS) { // 내 자리에서 보이는 방향에 맞춰 뒷모습이나 옆모습 그림을 세운다
        const ex = MY.x, ez = MY.z + 0.45, sx = x, sz = z + 0.42, dx = sx - ex, dz = sz - ez, sideOn = z >= MY.z - 0.1;
        const sp = pxSprite((sideOn ? 'ss' : 'sb') + Math.floor(rnd() * 3), sideOn ? 1.2 : 1.22);
        sp.position.set(sx, 0, sz); sp.rotation.y = Math.atan2(ex - sx, ez - sz); if (sideOn && dx < 0) sp.scale.x *= -1;
        sc.add(sp); mole(sp); return;
      }
      if (front && tier.id === 'bar') { const st = makeHuman({ top: cl, sleeve: cl, leg: 0x2b2f3d, shirt: 0xe8e8e8, hairC: hr, skin: sk }); sc.add(st.root); EVS = { m: st, x, z: z + 0.42, sc, plan: null }; return; }
      if (S3 && !F3) return; // 시안 ?stu3d=1: 목각 수험생은 stu-carve.js 가 앉혔다
      const moleSeat = front && tier.mech.includes('mole'), seat = moleSeat ? pivot(sc, x, 0, z) : null; // 앞자리 비밀 감독관의 의자는 따로 떼어 둔다 (들썩일 때 같이 흔들리게)
      if (seat && S3) { seat.userData.x0 = x; } // 목각: 의자를 이 판에 넣어 같이 흔들리게 (아래 STU_CARVE.mole)
      else if (seat) { seat.userData.x0 = x; bx(seat, 0.34, 0.14, 0.36, 0x2b2f3d, 0, 0.52, 0.3); bx(seat, 0.12, 0.42, 0.12, 0x2b2f3d, -0.08, 0.22, 0.12); bx(seat, 0.12, 0.42, 0.12, 0x2b2f3d, 0.08, 0.22, 0.12); }
      else if (!S3) { B.box(0.34, 0.14, 0.36, 0x2b2f3d, x, 0.52, z + 0.3);
      B.box(0.12, 0.42, 0.12, 0x2b2f3d, x - 0.08, 0.22, z + 0.12); B.box(0.12, 0.42, 0.12, 0x2b2f3d, x + 0.08, 0.22, z + 0.12); }
      if (front && (tier.mech.includes('mole') || tier.id === 'bar')) { // 앞자리 비밀 감독관(또는 변호사시험에서 끌려 나가는 수험생): 윗몸을 따로 만들어 움직일 수 있게 한다
        if (S3) { const g = pivot(sc, x, 0, z + 0.4), m3 = window.STU_CARVE.mole(g, seat, fy), eyes = pivot(g, 0, m3.eyeY, m3.eyeZ); bx(eyes, 0.035, 0.022, 0.01, 0, -0.045, 0, 0, glowMat(0xff3048)); bx(eyes, 0.035, 0.022, 0.01, 0, 0.045, 0, 0, glowMat(0xff3048)); eyes.visible = false;
          MOLE = { obj: g, eyes, y0: 0, ry0: 0, sx: 1, sprite: false, sc, seat, x0: g.position.x, z0: g.position.z }; return; } // 시안 ?stu3d=1: 목각 남학생 모습의 비밀 감독관
        const g = pivot(sc, x, 0, z + 0.4); bx(g, 0.36, 0.46, 0.2, cl, 0, 0.8, 0.04); bx(g, 0.09, 0.1, 0.3, cl, -0.17, 0.79, -0.2); bx(g, 0.09, 0.1, 0.3, cl, 0.17, 0.79, -0.2);
        bx(g, 0.19, 0.22, 0.2, sk, 0, 1.08, -0.05); bx(g, 0.2, 0.09, 0.21, hr, 0, 1.19, -0.04); bx(g, 0.2, 0.17, 0.06, hr, 0, 1.11, 0.06);
        bx(g, 0.16, 0.035, 0.012, 0x15161c, 0, 1.1, -0.156); bx(g, 0.07, 0.012, 0.012, 0x5a2a22, 0, 1.02, -0.156); // 선글라스 같은 검은 안경과 굳게 다문 입
        const eyes = pivot(g, 0, 1.1, -0.165); bx(eyes, 0.035, 0.022, 0.01, 0, -0.045, 0, 0, glowMat(0xff3048)); bx(eyes, 0.035, 0.022, 0.01, 0, 0.045, 0, 0, glowMat(0xff3048)); eyes.visible = false;
        MOLE = { obj: g, eyes, y0: 0, ry0: 0, sx: 1, sprite: false, sc, seat, x0: g.position.x, z0: g.position.z }; return; }
      B.box(0.36, 0.46, 0.2, cl, x, 0.8, z + 0.44, -lean);
      B.box(0.09, 0.1, 0.34, cl, x - 0.17, 0.79, z + 0.16); B.box(0.09, 0.1, 0.34, cl, x + 0.17, 0.79, z + 0.16);
      B.box(0.19, 0.22, 0.2, sk, x, 1.08, z + 0.33, -lean * 0.6);
      if (R.candles) { B.box(0.21, 0.24, 0.22, 0xf0ece4, x, 1.1, z + 0.36, -lean * 0.6); } // 소복 입은 망자
      else if (R.sky !== 'space') { B.box(0.2, 0.09, 0.21, hr, x, 1.19, z + 0.34, -lean * 0.6); B.box(0.2, 0.17, 0.06, hr, x, 1.11, z + 0.44, -lean * 0.6); if (rnd() < 0.3) B.box(0.1, 0.1, 0.08, hr, x, 1.12, z + 0.5); }
      else { B.box(0.02, 0.12, 0.02, 0x4a7a3a, x, 1.25, z + 0.33); }
    }));
    sc.add(B.mesh()); if (BP !== BW) sc.add(BP.mesh()); if (BS) { const ms = BS.mesh(); ms.userData.noCast = true; sc.add(ms); } if (SCB) SCB.flush(sc);
    const D = myDesk(sc, MY, ti, tier.device);
    if (R.candles) { // 내 책상 촛불: 저승사자가 가까이 오면 흔들린다
      const g = pivot(sc, MY.x + 0.27, 0.744, MY.z - 0.2); bx(g, 0.035, 0.09, 0.035, 0xf4efe0, 0, 0.045, 0);
      const flame = new THREE.Mesh(UNIT, glowMat(0xffb04a)); flame.scale.set(0.02, 0.04, 0.02); flame.position.set(0, 0.11, 0); g.add(flame);
      const light = new THREE.PointLight(0xffa040, 0.8, 1.6, 2); light.position.set(0, 0.14, 0); g.add(light);
      candle = { flame, light };
    }
    if (tier.id === 'afterlife') uwBuild(sc, MY); // [저승] 떠도는 망자·물방울·물자국
    const dev = secDevices(sc, tier, X1, HY, Z0, X0, MY);
    const staff = tier.staff.map(d => { const m = makeStaff(d.type, d.name); if (m) sc.add(m.root); return m; });
    // 손 드는 수험생 (다른 수험생 이벤트)
    const raise = pivot(sc, 0, 0, 0); bx(raise, 0.08, 0.36, 0.08, 0x3f4f78, 0, 0.18, 0); bx(raise, 0.07, 0.09, 0.07, 0xe2b48e, 0, 0.4, 0); raise.visible = false;
    // 염라대왕 책상
    if (tier.staff.some(s => s.type === 'yeomra')) { const b2 = batch(); b2.box(1.6, 0.82, 0.5, 0x4a0e0e, -1.8, 0.41, ROWS[0] - 1.15); b2.box(0.5, 0.06, 0.3, 0xe8d8b0, -1.8, 0.85, ROWS[0] - 1.15); sc.add(b2.mesh()); }
    const cam = new THREE.PerspectiveCamera(40, RW / RH, 0.03, 80); cam.rotation.order = 'YXZ';
    const eye = new THREE.Vector3(MY.x, 1.2, MY.z + 0.42); cam.position.copy(eye);
    Object.assign(EX, { scene: sc, tier: ti, paper: D.paper, paperTex: D.paperTex, paperSig: '', staff, ...dev, cam, eye, watch: D.watch, pen: D.pen, gadget: D.gadget, clock: clockKeep, clockSec: -1,
      AL: MY.x - AIS, AR: MY.x + AIS, zFront: ROWS[0] - (WD ? 0.9 : 0.75), zBack: ROWS[ROWS.length - 1] + (WD ? 0.9 : 0.75), my: MY, desks, walls, raise, candle, lamps: glowLamps, views: vd ? VIEWS_VOID : VIEWS_ROOM,
      layout: 'room', floaty: !!R.floaty, glasses: null, X0, X1, frontZ: ROWS[0], door: { x: X1 - 0.4, z: Z0 + 1.4 } });
  }
  function buildTable(ti, tier, R) { // 마주 앉는 방: 면접관·심사위원이 테이블 건너편에
    const S = SKY[R.sky], sc = new THREE.Scene(), B = batch();
    sc.background = new THREE.Color(S.fog); sc.fog = new THREE.Fog(S.fog, 4, 12);
    const IW = IVROOM === 'wide' && !R.holo && !tier.staff.some(s => s.type === 'holo' || s.type === 'robot'), KR = IW ? 1.35 : 1, K = IVW; // wide: 방 폭·깊이·천장, 책장·창 크기 (홀로그램·로봇 면접관 방은 그대로)
    const NFX = tier.staff.filter(d => d.fixed).length, NN = Math.max(1, Math.min(3, NFX)), EZ = IW ? [0, K.ez1, K.ez2, K.ez][NN] : 0; // 넓은 방: 면접관 수에 따라 탁자 폭·내 자리
    lights(sc, S, R.sky, REAL ? (IW ? { X0: -K.x1, X1: K.x1, Z0: K.z0, Z1: K.z1, HY: K.hy } : { X0: -2.6, X1: 2.6, Z0: -2.4, Z1: 2.2, HY: 2.8 }) : null);
    const warm = new THREE.PointLight(R.holo ? 0x6fe8d8 : 0xffd8a0, R.holo ? 1.6 : 2.4, 6, 1.5); warm.position.set(0, R.holo ? 1.5 : 2.4, R.holo ? -0.55 : -0.4); sc.add(warm); // 홀로그램 면접실: 빛은 면접관(홀로그램)에서 나온다
    const X1 = IW ? K.x1 : 2.6, X0 = -X1, Z0 = IW ? K.z0 : -2.4, Z1 = IW ? K.z1 : 2.2, HY = IW ? K.hy : 2.8;
    const TY = IW ? K.ty : 0.77, TW = IW ? [0, K.tw1, K.tw2, K.tw][NN] : 2.6, TZ0 = IW ? K.tz0 : -0.725, TZ1 = IW ? EZ - 0.7 : 0.225, SZ = IW ? K.sz : -0.95, CZ = IW ? K.cz : -1.12; // 탁자 윗면 높이·폭·앞뒤 끝, 면접관 자리, 의자 등받이
    const ft = floorTex(R.floor); ft.repeat.set(4 * (X1 - X0) / 5.2, 4 * (Z1 - Z0) / 4.6);
    plane(sc, X1 - X0, Z1 - Z0, psx(new THREE.MeshLambertMaterial({ map: ft })), 0, 0, (Z0 + Z1) / 2, -Math.PI / 2);
    B.box(X1 - X0, HY, 0.1, R.wall, 0, HY / 2, Z0); B.box(0.1, HY, Z1 - Z0, R.wall, X0, HY / 2, (Z0 + Z1) / 2); B.box(0.1, HY, Z1 - Z0, R.wall, X1, HY / 2, (Z0 + Z1) / 2);
    B.box(X1 - X0, 0.05, Z1 - Z0, 0x2a2018, 0, HY, (Z0 + Z1) / 2);
    B.box(X1 - X0, 0.9, 0.06, R.wain, 0, 0.45, Z0 + 0.05);
    if (R.holo) { // 어두운 벽에 가는 빛 줄, 양옆에는 서버 장, 뒷벽에 회사 이름 판
      for (const x of [-1.55, 1.55]) bx(sc, 0.03, 1.7, 0.02, 0, x * KR, 1.45, Z0 + 0.07, glowMat(0x2fb8a8));
      bx(sc, X1 - X0 - 0.2, 0.02, 0.02, 0, 0, 0.92, Z0 + 0.09, glowMat(0x1f6a72));
      for (const x of [-2.0, 2.0]) { B.box(0.7, 2.0, 0.5, 0x0d1218, x, 1.0, Z0 + 0.3); for (let k = 0; k < 7; k++) bx(sc, 0.5, 0.012, 0.01, 0, x, 0.35 + k * 0.24, Z0 + 0.56, glowMat(k % 3 ? 0x1f4a52 : 0x3a8a7a)); }
      const sign = canvasTex(256, 64, true); { const g = sign.g; g.clearRect(0, 0, 256, 64); g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#7ff0e0'; g.font = `700 22px ${FONT}`; g.textAlign = 'center'; g.fillText('AI INTERVIEW', 128, 30); g.fillStyle = '#3a8a84'; g.font = `500 14px ${FONT}`; g.fillText('FINAL ROUND', 128, 52); sign.t.needsUpdate = true; }
      plane(sc, 0.9, 0.225, new THREE.MeshBasicMaterial({ map: sign.t, transparent: true, fog: false }), 0.95, 2.05, Z0 + 0.07); // 면접관 머리 뒤에 겹치지 않게 오른쪽 위
    } else if (R.shelves) for (const x0 of [-1.9, 1.9]) { const x = x0 * (IW ? 1.42 : 1), k2 = KR; B.box(1.1 * k2, 2.2 * k2, 0.36 * k2, 0x4a3020, x, 1.1 * k2, Z0 + 0.25 * k2); for (let k = 0; k < 5; k++) for (let j = 0; j < 9; j++) B.box(0.09 * k2, 0.3 * k2, 0.24 * k2, [0x7a2a2a, 0x2a4a6a, 0x6a5a2a, 0x2a5a3a][(j + k) % 4], x + (-0.45 + j * 0.11) * k2, (0.3 + k * 0.42) * k2, Z0 + 0.32 * k2); }
    else for (const x0 of [-1.9, 1.9]) { const x = x0 * (IW ? 1.42 : 1), k2 = KR; B.box(1.0 * k2, 1.6 * k2, 0.4 * k2, 0x2a1418, x, 0.8 * k2, Z0 + 0.3 * k2); for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) B.box(0.08 * k2, 0.3 * k2, 0.08 * k2, j % 2 ? 0x5a1a2a : 0x2a3a1a, x + (-0.35 + j * 0.14) * k2, (0.25 + k * 0.38) * k2, Z0 + 0.35 * k2); }
    if (!R.holo) { const win = new THREE.MeshBasicMaterial({ map: skyTex(R.sky), fog: false }); plane(sc, 1.0 * KR, 1.1 * KR, win, 0, 1.8 * KR, Z0 + 0.06); }
    // 테이블
    const TZ1a = IW ? TZ0 + K.pd : TZ1; // 넓은 방: 면접관 탁자 내 쪽 끝 (내 책상은 따로, TZ1 에서 시작)
    B.box(TW, 0.06, TZ1a - TZ0, R.holo ? 0x10161d : R.cloth ? 0xf2f0ea : 0x5a3a24, 0, TY - 0.03, (TZ0 + TZ1a) / 2); B.box(TW - 0.1, TY - 0.07, 0.06, R.holo ? 0x0c1117 : R.cloth ? 0xe8e6e0 : 0x4a3020, 0, IW ? (TY - 0.07) / 2 : 0.36, TZ0 + 0.045);
    if (IW) B.box(TW - 0.1, TY - 0.07, 0.06, R.holo ? 0x0c1117 : 0x4a3020, 0, (TY - 0.07) / 2, TZ1a - 0.05); // 긴 탁자: 내 쪽 가림판
    if (IW) { B.box(K.mw, 0.05, K.md, 0x5a3a24, 0, TY - 0.025, TZ1 - K.md / 2); for (const sx of [-1, 1]) for (const sz of [0, 1]) B.box(0.05, TY - 0.05, 0.05, 0x3a2416, sx * (K.mw / 2 - 0.05), (TY - 0.05) / 2, TZ1 - 0.05 - sz * (K.md - 0.1)); } // 내 책상
    if (R.holo) { bx(sc, 2.6, 0.012, 0.012, 0, 0, 0.772, 0.225, glowMat(0x2fb8a8)); // 테이블 앞 가장자리 빛 줄과 투사기
      B.box(0.26, 0.035, 0.26, 0x1a222c, 0, 0.785, -0.6); const pr = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 4, 24), glowMat(0x6ff0e0)); pr.rotation.x = Math.PI / 2; pr.position.set(0, 0.805, -0.6); sc.add(pr);
      }
    if (R.cloth) B.box(TW + 0.02, 0.3, 0.02, 0xf2f0ea, 0, TY - 0.17, TZ1a + 0.005);
    const SX = IW ? K.sx : 0.9, CH = IW ? K.ch : 0.9, CW = IW ? K.cw : 0.42, CB = IW ? K.cb : 0.45; // 의자 간격·등받이 높이·폭·밑(앉는 판) 높이
    const SEATW = IW ? { 1: [0], 2: [-SX * 0.54, SX * 0.54], 3: [-SX, 0, SX] } : null; // 넓은 방: 앉는 자리 (둘이면 가운데 둘)
    const FITCH = !R.holo && window.PROCTOR_GEN && PROCTOR_GEN.fitChairs && tier.staff.filter(d => d.fixed).every(d => PROCTOR_GEN.canCarve(d.type)); // 12-05 승민 '자리마다 다른 의자': 면접관이 모두 목각이면 등판 대신 몸에 맞춘 의자 (proctor-carve.js)
    const chairs = R.holo || FITCH ? [] : (IW ? SEATW[NN] : [-SX, 0, SX]).map(x => { const c = bx(sc, CW, CH, 0.08, 0x2a1a12, x, CB + CH / 2, CZ); c.userData.h = CH; c.userData.y0 = CB; return c; }); // 면접관 의자 등받이 (해외 보스전 3페이즈에서 낮춘다). 홀로그램 면접관은 의자가 없다
    if (R.holo) { B.box(0.3, 0.02, 0.22, 0xd8dee6, -0.75, 0.78, -0.1, 0, 0.2); } // 내 이력서 한 장
    else if (!R.glasses) { const ty = TY + 0.01, tz = IW ? TZ1 - 0.3 : -0.4; B.box(0.3, 0.02, 0.22, 0xf4f1e6, IW ? -0.22 : -0.55, ty, tz, 0, 0.2); B.box(0.08, 0.07, 0.08, 0xf4f4f0, IW ? 0.32 : 0.6, ty + 0.02, tz + 0.1); }
    else { B.box(0.2, 0.18, 0.2, 0x8a8f99, 1.05, TY + 0.09, IW ? TZ1a - 0.4 : -0.4); B.box(0.24, 0.02, 0.16, 0xd8b884, -1.05, TY + 0.01, IW ? TZ1a - 0.4 : -0.4); }
    sc.add(B.mesh());
    // 심사위원·면접관 자리
    const staff = tier.staff.map(d => { const m = makeStaff(d.type, d.name); if (m) sc.add(m.root); return m; });
    // 와인잔 6개
    let glasses = null;
    if (R.glasses) {
      glasses = [];
      for (let i = 0; i < 6; i++) {
        const g = pivot(sc, -0.75 + i * 0.3, TY, IW ? TZ1a - 0.2 : 0.02);
        bx(g, 0.08, 0.01, 0.08, 0xe8eef4, 0, 0, 0); bx(g, 0.012, 0.09, 0.012, 0xe8eef4, 0, 0.05, 0);
        bx(g, 0.07, 0.08, 0.07, 0xdfe8f2, 0, 0.13, 0, new THREE.MeshBasicMaterial({ color: 0xdfe8f2, transparent: true, opacity: 0.35, fog: false }));
        const wine = new THREE.Mesh(UNIT, glowMat(0x6a0a1a)); wine.scale.set(0.06, 0.04, 0.06); wine.position.set(0, 0.11, 0); g.add(wine);
        glasses.push({ g, wine });
      }
    }
    const cam = new THREE.PerspectiveCamera(IW ? K.fov : 62, RW / RH, 0.03, 40); cam.rotation.order = 'YXZ';
    const eye = new THREE.Vector3(0, IW ? K.ey : 1.17, IW ? EZ : 0.9); cam.position.copy(eye);
    const VW = IW ? { paper: { yaw: 0, pitch: K.pit, fov: K.fov }, left: { yaw: 0, pitch: K.pit, fov: K.fov }, right: { yaw: 0, pitch: K.pit, fov: K.fov } } : null; // 넓은 방 시야
    Object.assign(EX, { scene: sc, tier: ti, paper: null, paperTex: null, paperSig: '', staff, cctv: null, pulse: null, drone: null, cam, eye, watch: null, pen: null, clock: null, clockSec: -1,
      AL: -0.9, AR: 0.9, zFront: -1, zBack: 1, my: { x: 0, z: eye.z - 0.3 }, desks: [], raise: null, candle: null, lamps: [], views: R.holo ? VIEWS_HOLO : VW || VIEWS_TABLE, layout: 'table', floaty: false, glasses, frontZ: -1, chairs, fitChairs: FITCH, ty: TY, tz: SZ, seats: SEATW, tseat: IW ? K.seat : null, room: IW ? { X0, X1, Z0, Z1, HY, TZ0, TZ1, CZ, wide: true } : null });
  }
  function buildHomeExam(ti) { // 토플 홈에디션: 고시원 방 노트북 화면이 시험지
    buildHub();
    const screenTex = canvasTex(SCREEN_W, SCREEN_H, true);
    const c = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion();
    HUB.shopFace.getWorldPosition(c); HUB.shopFace.getWorldQuaternion(q); n.set(0, 0, 1).applyQuaternion(q);
    const eye = c.clone().addScaledVector(n, 0.36); eye.y += 0.04;
    const d = c.clone().sub(eye).normalize(), yaw = Math.atan2(-d.x, -d.z), pitch = Math.asin(d.y);
    const cam = new THREE.PerspectiveCamera(46, RW / RH, 0.02, 30); cam.rotation.order = 'YXZ'; cam.position.copy(eye);
    const views = { paper: { yaw, pitch, fov: 46 }, left: { yaw: yaw + 0.95, pitch: pitch + 0.25, fov: 60 }, right: { yaw: yaw - 0.95, pitch: pitch + 0.25, fov: 60 } };
    Object.assign(EX, { scene: HUB.scene, home: true, tier: ti, paper: HUB.shopFace, paperTex: screenTex, paperSig: '', staff: [], cctv: null, pulse: null, drone: null, cam, eye, watch: null, pen: null, clock: null, clockSec: -1,
      AL: 0, AR: 0, zFront: 0, zBack: 0, my: { x: 0, z: 0 }, desks: [], raise: null, candle: null, lamps: [], views, layout: 'home', floaty: false, glasses: null, frontZ: 0 });
  }
  function buildExam(ti) {
    if (EX.tier === ti && EX.scene) return;
    if (EX.home) { HUB.shopFace.material.map = HUB.shop.t; HUB.shopFace.material.needsUpdate = true; } else disposeScene(EX.scene);
    EX.scene = null; EX.home = false;
    const tier = CONFIG.tiers[ti], R = (tier.room === 'aiholo' && IV2_ROBOT ? ROOMS.aiface : ROOMS[tier.room]) || ROOMS.hs;
    if (R.layout === 'home') buildHomeExam(ti);
    else if (R.layout === 'table') buildTable(ti, tier, R);
    else buildClassroom(ti, tier, R);
  }
  const zOf = u => lerp(EX.zBack, EX.zFront, u);
  function drawClockFace(sec) {
    if (!EX.clock) return;
    const g = EX.clock.g; g.clearRect(0, 0, 64, 64);
    g.fillStyle = '#2a2838'; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = '#fbfaf3'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill();
    g.strokeStyle = '#2a2838'; g.lineWidth = 3; const h = 0.55 * 6.283, m = (sec / 60) * 6.283;
    g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.sin(h) * 13, 32 - Math.cos(h) * 13); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.sin(m) * 20, 32 - Math.cos(m) * 20); g.stroke();
    EX.clock.t.needsUpdate = true;
  }
  const SEATS = { 1: [0], 2: [-0.45, 0.45], 3: [-0.9, 0, 0.9] };
  const sheetK = c => { const e = c.e || 0, d = c.dur || 4; return { reach: clamp(e / 0.3, 0, 1) * clamp((d - e) / 0.3, 0, 1), lift: ease(clamp((e - 0.3) / 0.5, 0, 1)) * (1 - ease(clamp((e - (d - 0.65)) / 0.4, 0, 1))) }; }; // 장학관 손: 뻗기·들어 올리기
  // 변호사시험 2교시: 감독관 둘이 앞자리 수험생을 문으로 데리고 나가고, 셋이 되어 돌아온다 (글자 없이 '감독 강화'를 보여 준다)
  const EV_V = 2.9, EV_BACK = 3.0;
  function evPath(pts) { const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); seg.push(l); L += l; } return { pts, seg, L }; }
  function evAt(P, d) { // 경로 위 d 지점과 그 지점의 진행 방향
    d = clamp(d, 0, P.L); let i = 0; while (i < P.seg.length - 1 && d > P.seg[i]) { d -= P.seg[i]; i++; }
    const a = P.pts[i], b = P.pts[i + 1], k = P.seg[i] ? clamp(d / P.seg[i], 0, 1) : 0;
    return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), yaw: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  function evPlan(E) {
    const sx = EVS.x, sz = EVS.z, fz = EX.zFront + 0.25, dx = EX.door.x, dSeat = 0.7, gA = 0.8, gB = -0.65;
    const P = evPath([{ x: sx - dSeat, z: sz }, { x: sx, z: sz }, { x: EX.AR, z: sz }, { x: EX.AR, z: fz }, { x: dx, z: fz }, { x: dx + 0.6, z: fz }]), Ld = P.L - 0.6;
    const pick = [evAt(P, dSeat + gA), evAt(P, dSeat + gB)], st = pick; // 종이 울리고 고개를 들면 감독관 둘이 이미 앞자리 양옆에 서 있다
    const T1 = 0.6, tStand = T1 + 0.45, tGo = tStand + 0.1;
    const passT = g => tGo + (Ld + 0.5 - (dSeat + g)) / EV_V, tOut = passT(gB), tBack = tOut + 0.5;
    const back = E.staff.slice(0, 3).map((s, j) => { const f = staffPlace0(s, j, E), R = evPath([{ x: dx + 0.3, z: fz }, { x: dx, z: fz }, { x: f.x, z: fz }, { x: f.x, z: f.z }]), e = tBack + j * 0.3; return { R, e, a: e + R.L / EV_BACK, f }; });
    const end = tBack + 1.1, endAll = Math.max(...back.map(b => b.a)) + 0.05; // end: 고개가 따라가는 장면 끝 · endAll: 셋이 각자 자리에 닿는 때(그동안은 걸어 들어오기만 한다)
    return { P, Ld, dSeat, gA, gB, st, pick, T1, tStand, tGo, tOut, tBack, back, end, endAll, sDoor: passT(0) - 0.5 / EV_V, doors: [passT(gA) - 0.5 / EV_V, tBack] };
  }
  function evStaff(i, t, E) { // 장면이 도는 동안 감독관 i의 자리 (null이면 평소대로)
    const V = E.evict.plan; if (!V || i > 2) return null;
    if (i < 2 && t < V.tOut + 0.01) {
      const g = i ? V.gB : V.gA, a = V.st[i], b = V.pick[i];
      if (t < V.tGo) return { x: b.x, z: b.z, yaw: Math.atan2(EVS.x - b.x, EVS.z - b.z), moving: false, headPitch: 0.35 };
      const d = V.dSeat + g + EV_V * (t - V.tGo), q = evAt(V.P, d); return { x: q.x, z: q.z, yaw: q.yaw, moving: true, headPitch: 0, walk: t, hiddenNow: d > V.Ld + 0.5 };
    }
    const B = V.back[i]; if (t < B.e) return { x: B.f.x, z: B.f.z, yaw: 0, moving: false, hiddenNow: true };
    if (t >= B.a) return null; const q = evAt(B.R, EV_BACK * (t - B.e)); return { x: q.x, z: q.z, yaw: q.yaw, moving: true, headPitch: 0, walk: t };
  }
  function staffPlace(s, i, E) { const ev = E.evict && E.evict.plan && E.evict.t < E.evict.plan.endAll ? evStaff(i, E.evict.t, E) : null, p = ev || (s.hk && typeof HACK !== 'undefined' ? HACK.place(s, i, E, staffPlace0(s, i, E)) : staffPlace0(s, i, E)); /* [12-16 해킹 갈래] 휴대폰 · 가짜 호출 · 소란으로 걷는 감독관 */ return E.boss && window.BOSS && BOSS[E.boss].place ? BOSS[E.boss].place(s, i, E, p) || p : p; } // 보스전은 자세를 덧입힌다
  function staffPlace0(s, i, E) { // 게임 규칙의 위치(왼쪽·오른쪽 통로, 앞뒤 u, 자리)를 방 좌표로
    const T = E.T;
    if (s.fixed) {
      const toMe = x => Math.atan2(EX.eye.x - x, EX.eye.z - (EX.layout === 'table' ? (EX.tz || -0.95) : EX.frontZ - 1.55));
      const pitch = s.phase === 'stand' ? 0.55 : s.phase === 'tell' ? 0.22 : 0;
      if (EX.layout === 'table') { const fx = T.staff.map((d, j) => j).filter(j => T.staff[j].fixed), n = fx.length, k = fx.indexOf(i), ST = EX.seats || SEATS, x = (ST[n] || ST[3])[Math.max(0, k)];
        if (s.type === 'holo' && !IV2_ROBOT) { const hm = !!holoModel(); return { x: 0, z: -0.6, y: hm ? 0.93 : 0.86, scale: hm ? 1.15 : 1.25, yaw: 0, moving: false, headPitch: 0, seated: false }; } // 투사기(테이블 위) 바로 위에 떠 있는 상반신
        const bigAI = s.type === 'robot' || s.type === 'holo'; return { x, z: bigAI ? -0.7 : (EX.tz || -0.95), y: bigAI ? -1.15 : 0, scale: bigAI ? 2.2 : 1, seatY: EX.tseat || undefined, yaw: toMe(x) * (s.phase === 'stand' ? 0.3 : 1), moving: false, headPitch: pitch, seated: !bigAI, chair: !bigAI && EX.fitChairs ? 1 : 0, tableY: bigAI ? undefined : EX.ty }; } // [t104→t105] tableY: 목각 면접관 주먹을 탁자 밑으로 (proctor-carve.js)
      if (s.type === 'omega') return { x: 0, y: 2.3, z: -5.5, yaw: s.asleep ? 0 : s.phase === 'stand' ? (s.away ? 0.7 : -0.7) : 0, headPitch: s.phase === 'stand' ? -0.2 : 0.18, moving: false };
      return { x: -1.8, z: EX.frontZ - 1.55, yaw: toMe(-1.8), moving: false, headPitch: pitch, seated: true, chair: s.type === 'yeomra' ? 1 : 0 }; // 염라대왕(제우스): 붉은 책상 뒤 옥좌 (목각일 때)
    }
    let x = s.side === 'L' ? EX.AL : EX.AR, z = zOf(s.u), yaw, moving = s.phase === 'walk', headPitch = 0;
    if (s.phase === 'cross' && WIDE) { // 넓은 방 시안(12-02 4차): 책상 줄을 다 지난 끝(맨 뒤·맨 앞 줄 너머)에서 건너고, 새 통로로 조금 들어와 선다 — 수험생·책상을 뚫지 않게
      const k = clamp(s.t / s.dur, 0, 1), fromX = s.from === 'L' ? EX.AL : EX.AR, toX = s.from === 'L' ? EX.AR : EX.AL, back = s.crossEnd === 'back';
      const z0 = zOf(s.u), zE = zOf(back ? 0 : 1), z2 = zOf(back ? 0.06 : 0.94), d1 = Math.abs(zE - z0), d2 = Math.abs(toX - fromX), d3 = Math.abs(z2 - zE), d = k * (d1 + d2 + d3);
      if (d < d1) { x = fromX; z = z0 + Math.sign(zE - z0) * d; yaw = zE < z0 ? Math.PI : 0; }
      else if (d < d1 + d2) { x = fromX + Math.sign(toX - fromX) * (d - d1); z = zE; yaw = toX > fromX ? Math.PI / 2 : -Math.PI / 2; }
      else { x = toX; z = zE + Math.sign(z2 - zE) * (d - d1 - d2); yaw = z2 < zE ? Math.PI : 0; }
      moving = true;
    } else if (s.phase === 'cross') { // 앞이나 뒤 끝으로 가서 반대편 통로로 건너간다
      const k = clamp(s.t / s.dur, 0, 1), fromX = s.from === 'L' ? EX.AL : EX.AR, toX = s.from === 'L' ? EX.AR : EX.AL;
      const endZ = zOf(s.crossEnd === 'back' ? 0.06 : 0.94), z0 = zOf(s.u), sp = clamp(s.crossSplit == null ? 0.35 : s.crossSplit, 0.05, 0.95);
      z = lerp(z0, endZ, clamp(k / sp, 0, 1)); x = lerp(fromX, toX, clamp((k - sp) / (1 - sp), 0, 1));
      yaw = k < sp ? (endZ < z0 ? Math.PI : 0) : (toX > fromX ? Math.PI / 2 : -Math.PI / 2); moving = true;
    } else if (s.phase === 'walk') yaw = s.dir > 0 ? Math.PI : 0;
    else if (s.phase === 'stand') { yaw = s.away ? (s.side === 'L' ? -Math.PI / 2 : Math.PI / 2) : Math.PI; if (s.away && s.lookP) { yaw = Math.atan2(s.lookP.x - x, s.lookP.z - z); headPitch = 0.4; } /* [t111 시안 ?flick=aim] 튕긴 지우개가 떨어진 자리를 내려다본다 */ if (s.dozeT > 0) headPitch = 0.62 + 0.3 * Math.max(0, Math.sin(s.dozeT * 2.6)); } // [t108] 라벤더 향수로 조는 중: 고개를 꾸벅인다
    else if (s.phase === 'help' && s.help) { // 손 든 수험생 쪽으로 가서 그쪽을 본다
      const k = clamp(s.help.k, 0, 1), tz = zOf(s.help.u);
      z = lerp(zOf(s.help.u0), tz, ease(k)); moving = k < 1; yaw = k < 1 ? (tz < zOf(s.help.u0) ? Math.PI : 0) : (s.side === 'L' ? -Math.PI / 2 : Math.PI / 2); headPitch = 0.25;
    } else if (s.phase === 'peek' && s.peek) { // 책상 건너편 바닥에 쪼그려 앉아 책상 너머로 눈만 내밀고 올려다본다
      const up = s.peek.stage === 'stare' ? clamp((tune.peek_stare - s.peek.t) / 0.25, 0, 1) : 0;
      return { x: EX.my.x - 0.39, y: -1.1 + up * 0.28, z: EX.my.z + 0.04, yaw: 0.75, moving: false, headPitch: -0.7, hiddenNow: s.peek.stage !== 'stare' };
    } else if (s.phase === 'check' && s.check) { // 내 책상 앞으로 와서 수험표·계산기를 본다
      const ax = s.side === 'L' ? EX.AL : EX.AR, az = zOf(s.check.u0), tx = EX.my.x + (s.side === 'L' ? -0.3 : 0.3), tz = EX.my.z - 0.62, k = ease(clamp(s.check.k, 0, 1));
      if (WIDE) { // 넓은 방 시안: 통로를 따라 내 앞줄 사이까지 간 뒤 옆으로 들어온다 (대각선으로 남의 책상을 뚫지 않게). 갈 땐 가는 쪽, 돌아갈 땐 돌아가는 쪽을 본다
        const d1 = Math.abs(tz - az), d2 = Math.abs(tx - ax), d = k * (d1 + d2), ret = s.check.stage === 'back';
        if (d < d1) { x = ax; z = az + Math.sign(tz - az) * d; yaw = (tz < az) !== ret ? Math.PI : 0; }
        else { x = ax + Math.sign(tx - ax) * (d - d1); z = tz; yaw = (tx > ax) !== ret ? Math.PI / 2 : -Math.PI / 2; }
        moving = s.check.stage !== 'at'; if (!moving) yaw = Math.atan2(EX.eye.x - x, EX.eye.z - z); headPitch = s.check.stage === 'at' ? 0.5 : 0;
      } else {
      x = lerp(ax, tx, k); z = lerp(az, tz, k); yaw = Math.atan2(EX.eye.x - x, EX.eye.z - z); moving = s.check.stage !== 'at'; headPitch = s.check.stage === 'at' ? 0.5 : 0; }
    } else yaw = Math.atan2(EX.eye.x - x, EX.eye.z - z);
    return { x, z, yaw, moving, headPitch };
  }
  // ---------- [변호사시험 3교시] AI 감독관의 EMP 총 ----------
  function makeEmpGun(m) { // 오른손에 쥐는 총: 팔이 뻗는 쪽(-y)이 총구. 코일과 총구 빛은 충전되는 만큼 밝아진다
    const g = pivot(m.arms[1], 0, -0.55, 0.02), coils = [0, 1, 2].map(() => glowMat(0x1a4a5a)), coil = coils[0], tip = glowMat(0x1a4a5a);
    bx(g, 0.05, 0.1, 0.06, 0x23272f, 0, 0, -0.05);                                  // 손잡이
    bx(g, 0.075, 0.3, 0.085, 0x3a4152, 0, -0.12, 0.02);                              // 몸통
    [-0.05, -0.11, -0.17].forEach((y, i) => bx(g, 0.095, 0.018, 0.1, 0, 0, y, 0.02, coils[i])); // 코일 세 줄 (꺼낼 때 하나씩 켜진다)
    bx(g, 0.11, 0.035, 0.11, 0x8d96aa, 0, -0.28, 0.02);                              // 총구 테
    bx(g, 0.07, 0.012, 0.07, 0, 0, -0.3, 0.02, tip);                                 // 총구 속
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xaaf4ff, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
    orb.position.set(0, -0.34, 0.02); orb.scale.setScalar(0.001); orb.visible = false; g.add(orb);
    return { g, coil, coils, tip, orb };
  }
  function empArm(m, s, E, now, p) { // 순찰할 때는 총구를 아래로 들고 다니고, 겨눌 때 팔을 들어 나를 향한다. 쏘면 반동으로 튀었다가 내려간다
    const M = E.emp; if (!M) { if (m.emp) m.emp.g.visible = false; return; }
    const G2 = m.emp || (m.emp = makeEmpGun(m)), drawing = M.phase === 'draw' && s.phase === 'emp'; G2.g.visible = m.root.visible && !(drawing && M.k < 0.12);
    const ph = s.phase === 'emp' ? M.phase : 'idle', k = M.k; let rx = -0.3 + (p && p.moving ? Math.sin((p.walk != null ? p.walk : s.walk) * 7) * 0.08 : 0), glow = 0.16, orb = 0, lit = null;
    if (ph === 'draw') { // 3교시 시작: 등 뒤에서 총을 꺼내 높이 들어 보이고, 코일이 하나씩 켜지며 철컥 장전한 뒤 내려 든다
      const up = ease(clamp(k / 0.45, 0, 1)), down = ease(clamp((k - 2.05) / 0.6, 0, 1)), c = clamp((k - 0.45) / 1.1, 0, 1);
      rx = lerp(lerp(0.2, -2.35, up), -0.3, down) + (k > 1.6 && k < 1.75 ? -0.12 : 0); lit = [c > 0.05, c > 0.4, c > 0.75]; glow = down > 0 ? lerp(1, 0.16, down) : c; orb = k > 1.6 && k < 1.95 ? 0.03 + 0.13 * (1 - (k - 1.6) / 0.35) : 0.015 * c; }
    else if (ph === 'aim') { const u = ease(clamp(k / 0.35, 0, 1)), c = clamp(k / tune.emp_aim, 0, 1); rx = lerp(-0.3, -1.5, u) + Math.sin(now * 38) * 0.012 * c; glow = c; orb = 0.02 + 0.06 * c * (0.85 + 0.15 * Math.sin(now * 14)); }
    else if (ph === 'fire') { const back = clamp((k - (tune.emp_recoil - 0.35)) / 0.35, 0, 1); rx = lerp(-1.5 - 0.35 * Math.exp(-k * 9), -0.3, ease(back)); glow = Math.max(0, 1 - k * 2.5); orb = k < 0.12 ? 0.04 + 0.14 * (1 - k / 0.12) : 0; }
    m.arms[1].rotation.set(rx, 0, 0);
    G2.coils.forEach((c, i) => { const v = lit ? (lit[i] ? glow : 0) : glow; c.color.setRGB(0.1 + 0.4 * v, 0.29 + 0.62 * v, 0.35 + 0.65 * v); }); G2.tip.color.copy(G2.coils[0].color);
    G2.orb.visible = orb > 0.002; G2.orb.scale.setScalar(Math.max(0.001, orb));
    if (m.visorMat && s.phase === 'emp') m.visorMat.color.setHex(0x2fb8cc); // 겨누는 동안은 눈이 하늘색: 나를 보는 게 아니라 총에 정신이 팔려 있다
  }
  const EMPV = new THREE.Vector3();
  function empWave(E) { // 총구에서 퍼진 파동이 내 자리를 지나간다 (지나가는 순간이 E.emp.hit: 렌즈가 지직거리고 스캔이 느려진다)
    const M = E.emp; let w = EX.empWave; if (w && w.parent !== EX.scene) w = EX.empWave = null;
    const life = tune.emp_travel * 2.6, i = M ? E.staff.findIndex(s => s.type === 'robot' && !s.fixed) : -1, m = i >= 0 ? EX.staff[i] : null;
    if (!M || M.phase !== 'fire' || M.k > life || !m || !m.emp) { if (w) w.visible = false; return; }
    if (!w) { w = EX.empWave = new THREE.Group(); const mat1 = new THREE.MeshBasicMaterial({ color: 0x7fe9ff, wireframe: true, transparent: true, opacity: 0.5, fog: false, depthWrite: false });
      const mat2 = new THREE.MeshBasicMaterial({ color: 0xbff6ff, transparent: true, opacity: 0.3, fog: false, depthWrite: false, side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40), mat2);
      ring.rotation.x = -Math.PI / 2; w.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat1)); w.add(ring); w.userData = { mat1, mat2, ring }; EX.scene.add(w); }
    m.emp.orb.getWorldPosition(EMPV);
    const d = Math.max(0.5, EMPV.distanceTo(EX.cam.position)), r = Math.max(0.02, d * M.k / Math.max(0.05, tune.emp_travel)), f = clamp(M.k / life, 0, 1);
    w.visible = true; w.position.copy(EMPV); w.scale.setScalar(r); w.userData.mat1.opacity = 0.42 * (1 - f); w.userData.mat2.opacity = 0.3 * (1 - f); w.userData.ring.position.y = (0.03 - EMPV.y) / r; // 바닥에는 고리가 번진다
  }
  function renderExam(E, now) {
    if (!W.ok) return;
    buildExam(E.tier);
    if (E.evict && EVS && EVS.sc === EX.scene && !E.evict.plan) { const V = E.evict.plan = evPlan(E); E.evict.end = V.end; E.evict.endAll = V.endAll; E.evict.arrive = V.back.map(b => b.a); E.evict.doors = V.doors; EX.evCam = null; }
    if (E.evict && E.evict.plan && E.evict.t < E.evict.plan.end + 0.5) { // 끌려 나가는 쪽 → 문 → 돌아오는 감독관들로 고개가 따라간다
      const V = E.evict.plan, t = E.evict.t; let fx, fz;
      if (t < V.sDoor) { const q = t < V.tGo ? { x: EVS.x, z: EVS.z } : evAt(V.P, V.dSeat + EV_V * (t - V.tGo)); fx = q.x; fz = q.z; }
      else if (t < V.tBack + 0.2) { fx = EX.door.x; fz = EX.door.z; }
      else { let on = V.back.map((b, j) => evStaff(j, t, E) || b.f).filter(p => !p.hiddenNow); if (!on.length) on = [EX.door]; fx = on.reduce((a, p) => a + p.x, 0) / on.length; fz = on.reduce((a, p) => a + p.z, 0) / on.length; }
      const fd = Math.hypot(fx - EX.eye.x, fz - EX.eye.z), ty = Math.atan2(-(fx - EX.eye.x), -(fz - EX.eye.z)), tp = Math.atan2(1.0 - EX.eye.y, fd), c = EX.evCam || (EX.evCam = { yaw: 0, pitch: -0.1, last: t }), k = 1 - Math.exp(-clamp(t - c.last, 0, 0.5) * 3.2);
      c.last = t; c.yaw += (ty - c.yaw) * k; c.pitch += (tp - c.pitch) * k; c.fov = (c.fov || 62) + (clamp(64 - (fd - 2.5) * 3.4, 36, 62) - (c.fov || 62)) * k; // 멀어질수록 그쪽에 눈이 간다(조금 당겨 본다)
      EX.views.evict = { yaw: c.yaw, pitch: c.pitch, fov: c.fov }; }
    if (E.emp && E.emp.phase === 'draw' && EX.views) { const i = E.staff.findIndex(s => s.type === 'robot' && !s.fixed); // [변호사시험 3교시 시작] 총을 꺼내는 AI 감독관 쪽으로 고개가 돌아가고 당겨 본다
      if (i >= 0) { const p = staffPlace(E.staff[i], i, E), fd = Math.max(0.5, Math.hypot(p.x - EX.eye.x, p.z - EX.eye.z)); EX.views.empdraw = { yaw: Math.atan2(-(p.x - EX.eye.x), -(p.z - EX.eye.z)), pitch: Math.atan2(1.3 - EX.eye.y, fd), fov: clamp(20 + fd * 4, 28, 50) }; } }
    if (EX_DOOR && EX_DOOR.sc === EX.scene) { const V = E.evict && E.evict.plan, t = E.evict ? E.evict.t : 0, win = (a, b) => clamp((t - a) / 0.4, 0, 1) * clamp((b - t) / 0.45, 0, 1); // 데리고 나갈 때 한 번, 셋이 돌아올 때 한 번 열린다
      const o = V ? Math.max(win(V.doors[0] - 0.55, V.tOut + 0.25), win(V.tBack - 0.35, V.back[2].e + 0.9)) : 0; EX_DOOR.hinge.rotation.y = -ease(o) * 1.35; EX_DOOR.glow.intensity = 2.6 * o; }
    const shS = EX.my && EX.views && E.staff.find(s => s.check && s.check.kind === 'sheet');
    if (shS) { const dx = EX.my.x + (shS.side === 'L' ? -0.3 : 0.3) - EX.eye.x, dz = EX.my.z - 0.62 - EX.eye.z; EX.views.sheet = { yaw: Math.atan2(-dx, -dz) * 0.85, pitch: Math.atan2(1.34 - EX.eye.y, Math.hypot(dx, dz)), fov: 60 }; } // 답안지를 든 장학관 쪽으로 고개를 든다
    if (E.scare && MOLE && MOLE.obj && EX.views) { const o = MOLE.obj, dx = o.position.x - EX.eye.x, dz = o.position.z + 0.06 - EX.eye.z, dy = 1.13 - EX.eye.y; // 시안: 앞자리 얼굴로 시점이 확 들린다 (점점 당겨 본다)
      EX.views.molelook = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), fov: 30 - 9 * ease(clamp(E.scare.t / 1.2, 0, 1)) }; }
    const V = EX.views, a = V[E.prevView] || V.paper, b = V[E.view] || V.paper, k = ease(clamp(E.viewT, 0, 1)), cam = EX.cam;
    const breath = GEN_ROOM ? 0 : 1; // 생성 시험장: 무늬가 촘촘한 그림은 숨 쉬는 흔들림에 화면 전체가 한 칸씩 들썩여 보인다 → 가만히 둔다
    cam.position.copy(EX.eye); cam.position.y += Math.sin(now * 1.3) * 0.003 * breath;
    cam.rotation.order = 'YXZ'; cam.rotation.z = E.roll || 0; cam.rotation.y = lerp(a.yaw, b.yaw, k); cam.rotation.x = lerp(a.pitch, b.pitch, k) + Math.sin(now * 0.9) * 0.004 * breath;
    if (E.scare && E.scare.t < 0.4) { const sh = (1 - E.scare.t / 0.4) * 0.014; cam.rotation.x += Math.sin(now * 91) * sh; cam.rotation.y += Math.cos(now * 77) * sh; } // 시안: 고개가 들리는 순간 흠칫
    let eyeZoom = false;
    if (EX.layout === 'table' && E.ivLook != null) { const u = ease(clamp(E.ivLook, 0, 1)); // [AI 대면 면접] 대본을 볼 때
      if (IVLOOK_HEAD) { cam.rotation.y += 0.62 * u; cam.rotation.x -= 0.05 * u; } // (비교용) 고개가 왼쪽 허공의 대본 창으로 돈다
      else if (u > 0.002) { const z = 1 + 0.12 * u, w = 640 / z, h = 360 / z; cam.setViewOffset(640, 360, (640 - w) / 2 - 118 * u / z, (360 - h) / 2, w, h); eyeZoom = true; } } // 시선만 옮긴다: 고개는 그대로, 화면이 대본 쪽(왼쪽)으로 살짝 당겨지며 확대된다
    if (!eyeZoom && cam.view && cam.view.enabled) cam.clearViewOffset();
    if (E.shake > 0) { const sa = Math.min(1, E.shake / 0.5); cam.rotation.y += (Math.sin(now * 83) * 0.014 + Math.sin(now * 47) * 0.009) * sa; cam.rotation.x += Math.sin(now * 67) * 0.012 * sa; } // [변호사시험 3교시] EMP에 맞은 순간 화면이 흔들린다
    const fov = lerp(a.fov, b.fov, k); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const predict = E.gear.predict > 0 || (E.gear.thirdeye > 0 && E.T.mech.includes('threeeyes'));
    // 평행우주: 늘어난 감독관 모델을 만든다
    while (EX.staff.length < E.staff.length) { const s = E.staff[EX.staff.length], m = makeStaff(s.type); if (m) { m.root.traverse(o => { if (o.material && o.material.color && o.material !== m.cone.material) { o.material = o.material.clone(); o.material.color.offsetHSL(0.1 * EX.staff.length, 0, 0); } }); EX.scene.add(m.root); } EX.staff.push(m); }
    let helping = null, sheetAt = null;
    for (let i = E.staff.length; i < EX.staff.length; i++) if (EX.staff[i]) EX.staff[i].root.visible = false;
    E.staff.forEach((s, i) => {
      let m = EX.staff[i];
      if (m && m.type !== s.type) { EX.scene.remove(m.root); if (m.bb) EX.scene.remove(m.bb); if (m.gen) EX.scene.remove(m.gen); m = EX.staff[i] = makeStaff(s.type); if (m) EX.scene.add(m.root); } // 블록마다 감독관 교대
      if (!m) return;
      const p = staffPlace(s, i, E), toMe = Math.atan2(EX.eye.x - p.x, EX.eye.z - p.z);
      const headYaw = s.phase === 'tell' && !s.fixed ? clamp(angTo(0, toMe - (m.yaw || 0), 1), -1.1, 1.1) : 0;
      const dist = Math.hypot(EX.eye.x - p.x, EX.eye.z - p.z);
      if (s.phase === 'help' && s.help && s.help.k >= 1) helping = s;
      const frisk = i === 0 && E.intro && E.intro.kind === 'metal' && m.arms && m.arms.length > 1; // 입실 검사: 감독관이 내 앞 통로에 서서, 손에 든 탐지봉으로 나를 훑는다
      if (frisk) { const sw = ease(clamp((E.intro.t - 0.5) / 2.2, 0, 1)), fx = EX.eye.x - 0.62, fz = EX.eye.z - 1.5, face = Math.atan2(EX.eye.x - fx, EX.eye.z - fz), swing = lerp(0.34, -0.3, sw);
        p.x = fx; p.z = fz; p.yaw = face + swing; p.moving = false; p.headPitch = 0.14; p.hiddenNow = false; p.seated = false; }
      const hold = s.phase === 'check' && s.check && s.check.kind === 'sheet' && s.check.stage === 'at' ? sheetK(s.check) : null; if (hold) sheetAt = { p, hold };
      poseModel(m, { talk: !!(E.iv && E.iv.t < E.iv.ask && !E.fb), caught: !!E.caught, hold, sit: p.sit, raise: p.raise, x: p.x, y: p.y, z: p.z, scale: p.scale, yaw: p.yaw, moving: p.moving, walk: p.walk != null ? p.walk : s.walk, phase: s.phase === 'check' && s.check && s.check.stage === 'at' ? 'watch' : frisk ? 'watch' : s.phase, now, headYaw: frisk ? -(p.yaw - Math.atan2(EX.eye.x - p.x, EX.eye.z - p.z)) : headYaw, headPitch: p.headPitch,
        predict: predict && !s.asleep && !hold && !(E.evict && E.evict.plan && E.evict.t < E.evict.plan.endAll), asleep: s.asleep, away: s.away, hidden: s.out || s.blink > 0 || p.hiddenNow, seated: p.seated, coneLen: s.phase === 'watch' ? Math.max(0.6, dist - 0.55) : 3.5 });
      if (m.robot) empArm(m, s, E, now, p); // [변호사시험 3교시] AI 감독관의 EMP 총
      const carved = !!(window.PROCTOR_GEN && window.PROCTOR_GEN.pose(m, { p, s, now, scene: EX.scene, snap: REAL ? null : SNAP, frisk, hold, real: REAL, wand: frisk ? EX.gadget.wand : null, friskT: frisk ? E.intro.t : 0, eye: EX.eye, aim: frisk ? friskAim(E.intro.t) : null, aimW: frisk ? friskW(E.intro.t) : 1 })); // [t112] 탐지봉도 넘겨 입실 검사도 목각 감독관이 한다
      if (frisk && !carved) { const W2 = EX.gadget.wand, mt = E.intro.t; if (W2.parent !== m.arms[1]) { m.arms[1].add(W2); W2.position.set(0, -1.02, 0.1); W2.rotation.set(Math.PI / 2, 0, 0); W2.scale.setScalar(0.9); if (W2.children[3]) W2.children[3].visible = true; }
        m.arms[1].rotation.set(-1.17 + Math.sin(mt * 4.2) * 0.05, 0, 0); m.arms[0].rotation.set(0, 0, 0); W2.visible = true; }
      if (carved) { /* 목각(proctor-carve.js) 또는 시험판 생성 모델(?proctor=gen)이 세웠다 */ } else
      if (GEN_ROOM && !m.robot && m.type !== 'omega') { // 상자 몸 대신 걷는 동작이 들어간 생성 모델
        if (!m.gen) { m.gen = animMesh('proctorWalk'); if (m.gen) { m.gen.scale.setScalar(1.76); EX.scene.add(m.gen); } }
        if (m.gen) { const shown = m.root.visible; m.root.visible = false; m.gen.visible = shown;
          if (shown) { m.gen.userData.pose(now, !!p.moving); m.gen.position.set(p.x, p.y || 0, p.z); m.gen.rotation.y = (p.yaw || 0) + headYaw * 0.35 + PROCTOR_YAW; } }
      } else
      if (PXD && !m.robot && m.type !== 'omega') { // 3D 몸 대신 그림 한 장: 나를 향한 각도에 맞는 자세를 골라 세운다
        if (!m.bb) { m.bb = new THREE.Group(); m.bbs = {}; for (const n of ['stand', 'walk', 'back', 'side', 'lean']) { const sp = pxSprite(n, n === 'lean' ? 1.58 : 1.76); m.bbs[n] = sp; m.bb.add(sp); } EX.scene.add(m.bb); }
        const shown = m.root.visible; m.root.visible = false; m.bb.visible = shown;
        if (shown) {
          const cx = EX.cam.position.x, cz = EX.cam.position.z, toCam = Math.atan2(cx - p.x, cz - p.z);
          let rel = (p.yaw || 0) + headYaw * 0.5 - toCam; rel = ((rel + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
          const ar = Math.abs(rel), near = dist < 2.2, name = ar < 0.75 ? (p.moving ? 'walk' : (near && (s.phase === 'watch' || s.phase === 'tell' || s.phase === 'peek' || s.phase === 'check')) ? 'lean' : 'stand') : ar > 2.3 ? 'back' : 'side';
          const stepN = p.moving ? Math.floor(now / 0.3) % 2 : 0, bob = p.moving ? Math.abs(Math.sin(now / 0.3 * Math.PI)) * 0.03 : 0;
          for (const n in m.bbs) { const sp = m.bbs[n]; sp.visible = n === name; if (n === name) { const flip = n === 'side' ? (rel > 0 ? -1 : 1) : (n === 'walk' || n === 'back') && stepN ? -1 : 1; sp.scale.x = sp.userData.w * flip; } }
          m.bb.position.set(p.x, (p.y || 0) + bob, p.z); m.bb.rotation.y = toCam;
        }
      }
    });
    empWave(E); // [변호사시험 3교시] EMP 총에서 퍼지는 파동
    if (EX.paper && EX.paper.userData.home && !EX.home) { const P0 = EX.paper, h0 = P0.userData.home; // 바칼로레아: 답안지가 책상에서 장학관 손으로 올라갔다 내려온다
      if (sheetAt && sheetAt.hold.lift > 0) { const { p, hold } = sheetAt, k = hold.lift, yw = p.yaw || 0, hx = p.x + Math.sin(yw) * 0.42, hz = p.z + Math.cos(yw) * 0.42;
        let yH = yw + Math.PI; yH = ((yH + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        P0.rotation.order = 'YXZ'; P0.position.set(lerp(h0.p.x, hx, k), lerp(h0.p.y, 1.2, k) + Math.sin(k * Math.PI) * 0.08, lerp(h0.p.z, hz, k));
        P0.rotation.set(lerp(h0.r.x, -0.5 + Math.sin(now * 0.9) * 0.04 * k, k), lerp(0, yH, k), Math.sin(now * 1.7) * 0.025 * k); P0.userData.moved = true; }
      else if (P0.userData.moved) { P0.position.copy(h0.p); P0.rotation.order = 'XYZ'; P0.rotation.copy(h0.r); P0.userData.moved = false; } }
    if (EX.raise) { // 손 든 수험생
      EX.raise.visible = !!helping;
      if (helping) { const tx = (helping.side === 'L' ? EX.AL : EX.AR) + (helping.side === 'L' ? -0.6 : 0.6); EX.raise.position.set(tx, 1.05 + Math.sin(now * 5) * 0.02, zOf(helping.help.u) + 0.3); }
    }
    if (EX.drone && E.drone) { const d = E.drone, x0 = EX.X0 + 0.5, x1 = EX.X1 - 0.5; // 순찰 드론: 머리 위에 오면 불빛이 붉어지고 빛기둥이 짙어진다
      EX.drone.visible = true; EX.drone.position.set(lerp(x0, x1, d.u), 1.95 + Math.sin(now * 5) * 0.04, lerp(EX.zFront, EX.zBack, d.v)); EX.drone.rotation.y = now * 0.6;
      EX.drone.userData.led.color.setHex(d.near ? (Math.floor(now * 6) % 2 ? 0xff3048 : 0xffb0b0) : d.close ? 0xffa030 : 0x6b2a2a); EX.drone.userData.beam.material.opacity = d.near ? 0.3 : d.close ? 0.16 : 0.07; }
    if (EVS && EVS.sc === EX.scene) { const m = EVS.m, V = E.evict && E.evict.plan, t = E.evict ? E.evict.t : 0;
      if (!V) poseModel(m, { x: EVS.x, z: EVS.z, yaw: Math.PI, seated: true, now, phase: 'stand', headPitch: 0.45, moving: false, walk: 0 });
      else if (t < V.tGo) { const up = clamp((t - V.T1) / 0.45, 0, 1); poseModel(m, { x: EVS.x, z: EVS.z, yaw: up > 0.6 ? Math.PI / 2 : Math.PI, sit: 1 - up, now, phase: 'stand', headPitch: 0.5, moving: false, walk: 0 }); }
      else { const d = V.dSeat + EV_V * (t - V.tGo), q = evAt(V.P, d); poseModel(m, { x: q.x, z: q.z, yaw: q.yaw, sit: 0, now, phase: 'walk', headPitch: 0.55, moving: true, walk: t, hidden: d > V.Ld + 0.5 }); } }
    if (MOLE && MOLE.obj && MOLE.sc === EX.scene && E.evict) { if (!E.evict.end) E.evict.end = 3.6; const o = MOLE.obj, t = E.evict.t; if (MOLE.x0 == null) MOLE.x0 = o.position.x; // 변호사시험 2교시: 앞자리 수험생이 일어나 통로로 끌려 나간다
      o.visible = t < 3.4; o.position.y = MOLE.y0 + Math.min(0.26, t * 0.5) + (t > 0.7 ? Math.abs(Math.sin(t * 9)) * 0.02 : 0); if (!MOLE.sprite) o.rotation.y = MOLE.ry0 + clamp((t - 0.5) / 0.5, 0, 1) * -Math.PI / 2; o.position.x = MOLE.x0 + Math.max(0, t - 0.9) * 1.5; o.rotation.z = t > 0.9 ? Math.sin(t * 9) * 0.05 : 0; MOLE.eyes.visible = false; }
    else if (MOLE && MOLE.obj && MOLE.sc === EX.scene) { const m = E.mole, o = MOLE.obj, caughtM = E.caught && E.caughtHow === 'mole', ph = caughtM ? 'look' : m ? m.phase : 'idle'; // 앞자리 비밀 감독관: 들썩 → 뒤돌아봄
      const turn = ph === 'look' ? clamp((caughtM ? 1 : m.k / 0.25), 0, 1) : 0;
      if (MOLE2) { const v = ph === 'tell' && typeof moleShakeAt === 'function' ? moleShakeAt(m, m.k) * 0.03 : 0; o.rotation.z = 0; o.position.y = MOLE.y0; if (MOLE.x0 != null) o.position.x = MOLE.x0 + v; if (MOLE.seat) MOLE.seat.position.x = MOLE.seat.userData.x0 + v; } // 시안: 의자째 좌우로 잘게 떤다 (눈치챌 만큼만)
      else { o.rotation.z = ph === 'tell' ? Math.sin(now * 22) * 0.05 : 0; o.position.y = MOLE.y0 + (ph === 'tell' ? Math.abs(Math.sin(now * 11)) * 0.035 : 0); }
      if (MOLE.sprite) o.scale.x = MOLE.sx * (1 - 2 * turn) || 0.001; else o.rotation.y = MOLE.ry0 + Math.PI * turn;
      MOLE.eyes.visible = turn > 0.6;
      if (MOLE2 && E.scare && MOLE.z0 != null) { const u = ease(clamp(E.scare.t / 0.35, 0, 1)); o.position.z = MOLE.z0 + 0.15 * u; o.rotation.z = 0.09 * u; MOLE.eyes.scale.setScalar(1 + 0.6 * u); } // 시안: 눈이 마주치자 몸을 내 쪽으로 기울이며 고개를 살짝 꺾는다
      else if (MOLE.z0 != null) { o.position.z = MOLE.z0; MOLE.eyes.scale.setScalar(1); } }
    if (EX.cctv) {
      const c = EX.cctv, on = E.cctv && E.cctv.on, jammed = E.gear.cctvjam >= 3;
      c.body.rotation.y = c.base + (E.cctv ? E.cctv.a : 0) * 0.9;
      c.led.color.setHex(on && !jammed ? (Math.floor(now * 4) % 2 ? 0xff3048 : 0xff9a9a) : 0x6b2a2a);
      c.cone.visible = predict && !NOCONE; c.cone.material.color.setHex(on && !jammed ? 0xff3040 : 0xff8080); c.cone.material.opacity = on && !jammed ? 0.16 : 0.05; c.cone.scale.set(6, 6, 7);
    }
    if (EX.pulse && E.pulse) {
      const p = EX.pulse, warn = E.pulse.warn > 0 && Math.floor(now * 8) % 2 === 0;
      p.led.color.setHex(E.T.pulse === 'emp' ? (E.pulse.warn > 0 || E.pulse.active > 0 ? 0x9fd0ff : 0x5a2a2a) : warn || E.pulse.active > 0 ? 0xff3048 : 0x5a2a2a); // [평행우주] EMP 는 깜빡이지 않고 푸르게
      p.ring.visible = E.pulse.active > 0 && E.T.pulse !== 'drone';
      if (p.ring.visible) { const kk = 1 - E.pulse.active / 0.6; p.ring.scale.setScalar(0.3 + kk * 16); p.ring.material.opacity = 0.6 * (1 - kk) + 0.1; }
      if (EX.drone && E.T.pulse === 'drone') { const on = E.pulse.warn > 0 || E.pulse.active > 0; EX.drone.visible = on; if (on) { const kk = E.pulse.active > 0 ? 1 - E.pulse.active / 0.6 * 0.3 : 1 - E.pulse.warn / 1.6; EX.drone.position.set(EX.X0 - 0.9, 2.2 + Math.sin(now * 6) * 0.05, lerp(EX.zBack, EX.zFront, clamp(kk, 0, 1))); } }
    }
    if (EX.candle) { // 저승사자가 낌새를 보이거나 가까우면 촛불이 흔들린다
      const near = E.staff.some(s => s.type === 'reaper' && (s.phase === 'tell' || s.phase === 'watch' || Math.abs(zOf(s.u) - EX.my.z) < 1.2 && !s.blink));
      const f = near ? 0.6 + Math.abs(Math.sin(now * 23)) * 0.8 : 1 + Math.sin(now * 3) * 0.08;
      EX.candle.flame.scale.set(0.02 * (near ? 1.3 : 1), 0.04 * f, 0.02); EX.candle.flame.position.x = near ? Math.sin(now * 31) * 0.008 : 0; EX.candle.light.intensity = near ? 0.4 + Math.abs(Math.sin(now * 37)) * 0.8 : 0.8;
    }
    if (UW && UW.sc === EX.scene) uwRender(E, now); // [저승]
    if (EX.glasses) EX.glasses.forEach((gl, i) => {
      const q = E.qs[i], cur = i === E.qi && !E.over;
      if (q) gl.wine.material.color.setHex(q.color === 'white' ? 0xe8d070 : 0x6a0a1a);
      gl.wine.visible = !!q; gl.g.position.y = 0.77 + (cur ? 0.06 + Math.sin(now * 2) * 0.01 : 0); gl.g.position.z = 0.02 + (cur ? 0.14 : 0);
    });
    if (EX.home) { // 토플: 노트북 웹캠 불
      const w = E.staff[0], led = HUB.camLed;
      if (w && led) led.color.setHex(w.phase === 'watch' ? 0xff2030 : w.phase === 'tell' ? (Math.floor(now * 8) % 2 ? 0xffa030 : 0x3a1a10) : 0x2a1010);
      HUB.shopFace.material.map = EX.paperTex.t; HUB.shopFace.material.needsUpdate = true;
    }
    if (EX.watch) EX.watch.visible = E.gear.watch > 0;
    if (EX.pen) EX.pen.position.y = 0.772 + (E.fb ? Math.sin(E.fb.t * 40) * 0.006 : 0);
    if (EX.paper && EX.floaty && !EX.home) { EX.paper.rotation.z = Math.sin(now * 0.7) * 0.08 * E.float; EX.paper.position.y = 0.744 + Math.max(0, Math.sin(now * 1.1)) * 0.03 * E.float; }
    const sec = Math.floor(typeof SCAN !== 'undefined' ? SCAN.wallT(now) : now) % 60; if (sec !== EX.clockSec) { EX.clockSec = sec; drawClockFace(sec); } // [12-15 스캔 3단계] 피버 동안 벽시계도 느려진다 (초가 바뀔 때만 다시 그림)
    if (EX.paperTex) {
      const q = E.qs[Math.min(E.qi, E.qs.length - 1)];
      const sig = [E.qi, E.part, E.ar, E.clear, E.dead, !!E.intro, E.es && E.es.done + '/' + Math.floor(E.es.w * 14), E.finalQ && Math.floor(now * 12), Math.min(3, Math.floor(E.scan * 3 + 1e-6)), E.ai, E.answers[E.qi], !!E.fb, E.scan > 0, q && q.pre, E.start > 0, E.breakT > 0, Math.floor((E.listen || 0) * 10), E.pulse && E.pulse.active > 0, E.pulse && E.pulse.warn > 0, typeof gmkSig === 'function' ? gmkSig(E, now) : 0, typeof ITEMS !== 'undefined' && ITEMS.paperSig ? ITEMS.paperSig(E) : '', typeof STEALTH !== 'undefined' ? STEALTH.paperSig(now) : ''].join(); // 끝: 스텔스 화면의 글씨 칠이 줄거나 빠지는 동안(손을 뗀 뒤 · 다 읽은 뒤)에도 바와 같이 다시 그린다
      if (E.holding || sig !== EX.paperSig) { EX.paperSig = sig; (EX.home ? drawScreenTexture : drawPaperTexture)(EX.paperTex.g, E, now); EX.paperTex.t.needsUpdate = true; }
      if (!EX.home && E.bh && (E.bh.phase !== 'idle' || E.bh.staleT > 0)) { drawPaperTexture(EX.paperTex.g, E, now); EX.paperTex.t.needsUpdate = true; EX.paperSig = ''; } // [블랙홀] 떨림·일그러짐·낡은 표시 잔상은 매 프레임 다시 그린다
    }
    if (EX.gadget && !EX.home) { // 책상 위 소품: 스캔하는 동안만 뚜껑이 열리고 화면이 켜진다
      const G2 = EX.gadget, st = hudStage(E), I = E.intro, ring = !E.caught && E.pulse && E.T.pulse === 'alert' && E.pulse.warn > 0 && E.gear.lens < 2, on = ring || (!I && E.start <= 0 && !E.over && !E.caught && (E.scan > 0 || (E.ai && !E.fb) || E.tryHold));
      G2.pcase.rotation.z = ring ? Math.sin(now * 80) * 0.035 : 0; // 재난문자: 필통이 떤다
      const wt = I && I.kind === 'water' ? I.t : -1; G2.bowl.visible = wt >= 0;
      if (wt >= 0) { const dn = clamp((wt - 0.9) / 0.5, 0, 1) - clamp((wt - 3.0) / 0.5, 0, 1); G2.dunk.position.y = lerp(0.3, 0.052, ease(dn)) + (dn >= 1 ? Math.sin(now * 9) * 0.004 : 0); G2.dunk.rotation.z = (1 - dn) * 0.25;
        G2.bubbles.forEach((m, i) => { const p = (now * 1.6 + i * 0.27) % 1; m.visible = dn >= 1; m.position.y = 0.05 + p * 0.07; }); }
      const kt = I && I.kind === 'sticker' ? I.t : -1; G2.shirt.visible = kt >= 0;
      if (kt >= 0) { const inn = ease(clamp(kt / 0.45, 0, 1)) * (1 - ease(clamp((kt - 3.1) / 0.4, 0, 1))); // 고개를 숙이면 옷이 화면 아래에서 올라온다
        G2.shirt.scale.setScalar(0.33); G2.shirt.quaternion.copy(cam.quaternion).multiply(_qs.setFromEuler(_es.set(-0.3, 0.05, 0.03)));
        _ps.set(0, -0.012 - (1 - inn) * 0.3, -0.2).applyQuaternion(cam.quaternion); G2.shirt.position.copy(cam.position).add(_ps);
        const ys = [0.15, 0, -0.15], at = [0.9, 1.4, 1.9]; G2.stickers.forEach((m, i) => { const p = clamp((kt - at[i]) / 0.12, 0, 1); m.visible = p > 0; m.scale.setScalar(0.4 + 0.6 * p + (p < 1 ? 0.2 : 0)); });
        const ti = kt < 1.15 ? 0 : kt < 1.65 ? 1 : 2, out = kt > 2.3 ? ease(clamp((kt - 2.3) / 0.5, 0, 1)) : 0; G2.sArm.position.y += (ys[ti] - G2.sArm.position.y) * 0.3; G2.sArm.position.x = 0.05 + (1 - ease(clamp(kt / 0.7, 0, 1))) * 0.7 + out * 0.8; }
      const mt = I && I.kind === 'metal' ? I.t : -1; if (mt < 0) G2.wand.visible = false; // 탐지봉은 감독관의 손에 붙어 있다 (위의 감독관 자세에서 붙인다)
      if (mt >= 0) { G2.wandLed.color.setHex(mt > 1.5 && mt < 2.3 && Math.floor(now * 10) % 2 ? 0xff3030 : 0x3a1010); }
      G2.pcase.visible = st === 'case'; G2.eraser.visible = st === 'eraser';
      G2.open += ((on ? 1 : 0) - G2.open) * 0.3; G2.lid.rotation.x = -G2.open * 1.95; G2.caseFace.visible = G2.open > 0.04;
      if (st === 'case' && G2.open > 0.04) { drawGadgetScreen(G2.caseT.g, E, now, 'case'); G2.caseT.t.needsUpdate = true; }
      if (st === 'eraser') { drawGadgetScreen(G2.lcdT.g, E, now, 'eraser'); G2.lcdT.t.needsUpdate = true; }
    }
    if (window.HAZ3D) HAZ3D(E, now, bossApi()); // 외계 시험의 방해 요소를 시험장에 그린다 (haz3d.js)
    if (typeof BOON !== 'undefined' && BOON.ON) BOON.world(E, now, bossApi()); // [새 틀 5단계 ②] 보스 입실 때 가방 걷기 (boss-boon.js)
    if (typeof VEN !== 'undefined' && VEN.ON) VEN.world(E, now, bossApi()); // [새 틀 5단계 ③ → t104] 메두사 뱀 머리·탐지견 (exam-venue.js)
    if (E.boss && window.BOSS && BOSS[E.boss].world) BOSS[E.boss].world(E, now, bossApi()); // 보스전 연출: 카메라·시세판·눈·거울 속 나
    if (NOCONE || (typeof BOON !== 'undefined' && BOON.warnOff())) for (const m of EX.staff) if (m && m.cone) m.cone.visible = false; // [5단계 ②] 뉴럴링코 베타: 시선 뿔(경고)도 끈다
    if (typeof HACK !== 'undefined') HACK.world(E, now, bossApi()); // [12-16 해킹 갈래] 뚫린 CCTV·드론 · 무전기 · 문 · 발자국 · 수험생 안경 · 홀로그램 (hack-branch.js, 갈래 0 이면 아무것도 안 한다)
    if (window.EXAM_HOOKS) for (const f of window.EXAM_HOOKS) f(E, now, EX, cam); // 시안 모듈(내 목각 몸 등)
    const ds = Math.max(typeof SCAN !== 'undefined' ? SCAN.desat() : 0, typeof STEALTH !== 'undefined' ? STEALTH.desat() : 0); postMat.uniforms.dsat.value = ds; // [12-15 스캔 3단계] 피버: 3D 색 빼기 (평소 0 = 예전 그대로)
    const sk = E.T.pulse === 'emp' && typeof EMPG !== 'undefined' ? EMPG.sky() : null; if (sk) { postMat.uniforms.emp.value.set(sk.y, sk.a, sk.ph % 1, sk.top); cam.updateMatrixWorld(); postMat.uniforms.empL.value.set(0, 0.94, -0.34).transformDirection(cam.matrixWorldInverse); } empLight(sk); // [평행우주 EMP 예고] 위에서 내려오는 푸른 빛 (emp-glitch.js)
    draw(EX.scene, cam, now, E.stkCut ? 0 : 1); postMat.uniforms.dsat.value = 0; if (sk) postMat.uniforms.emp.value.set(0, 0, 0, 0); // [t107] 단추 스티커 컷(감독관 시점)은 렌즈 가장자리 그늘도 뺀다 (exam-gimmick.js STK3D)
  }
  let BAPI = null;
  function bossApi() { return BAPI || (BAPI = { THREE, EX, bx, pivot, plane, glowMat, mat, ownMat, makeHuman, makeStaff, poseModel, canvasTex, batch, psx, RW, RH, clamp, lerp, ease, angTo, renderer: () => renderer, snap: REAL ? null : SNAP }); } // 보스 연출이 쓰는 3D 도구
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickChoice(x, y) { // 화면(640x360 좌표)에서 톡 친 자리 → 시험지 보기 번호
    if (!W.ok || !EX.scene || !EX.paper) return -1;
    ndc.set(x / RW * 2 - 1, -(y / RH * 2 - 1)); ray.setFromCamera(ndc, EX.cam);
    const hit = ray.intersectObject(EX.paper)[0]; if (!hit || !hit.uv) return -1;
    return EX.home ? screenRowAt(hit.uv.x * SCREEN_W, (1 - hit.uv.y) * SCREEN_H) : paperRowAt((1 - hit.uv.y) * PAPER_H);
  }

  // ---------- 허브: 고시원 방 ----------
  const HUB = { scene: null };
  // 구간별 거점 후보 (테스트: 주소에 ?hub=<이름>). 책상·노트북·일정표·폰의 자리는 고시원과 같고 벽·바닥·불빛·창밖·소품만 다르다
  const HUB_THEMES = {
    gosi: { bg: 0x15131c, amb: [0xcfc4ff, 0.95], hemi: 0xffe2c0, lamp: 0xffc888, tube: 0xe8f0ff, wall: ['#d6cfbf', '#cbc3b1', '#ddd6c8'], floorKind: 'tile', floorC: 0xb8a888, ceil: 0xd8d2c6, trim: 0x8a7a64, desk: [0xb08a5e, 0x8c6a46, 0x9c7a50], frame: 0xe8e4da, win: 1 },
    dorm: { door: 0xf0e8d8, bg: 0x1a2030, amb: [0xfff0d8, 1.05], hemi: 0xfff4e0, lamp: 0xffd8a0, tube: 0xfff6e8, wall: ['#e8e2d0', '#ddd6c2', '#f0ead8'], floorKind: 'wood', floorC: 0xffffff, ceil: 0xf0ece0, trim: 0x7a4a2a, desk: [0xd8b888, 0xb89468, 0xc8a878], frame: 0x7a4a2a, win: 'campus',
      extra(B) { B.box(0.5, 0.34, 0.01, 0x1f3a6a, 0.82, 1.55, -0.69); B.box(0.44, 0.06, 0.012, 0xf2e6c0, 0.82, 1.6, -0.688); B.box(0.3, 0.04, 0.012, 0xf2e6c0, 0.82, 1.5, -0.688); // 학교 깃발
        B.box(0.3, 0.42, 0.01, 0xc8442e, 0.82, 1.05, -0.69); B.box(0.24, 0.2, 0.012, 0xf4e8c8, 0.82, 1.1, -0.688); // 포스터
        B.box(0.42, 0.6, 0.24, 0x2e6a8a, 0.9, 0.3, -0.5); B.box(0.2, 0.05, 0.04, 0x1a1a20, 0.9, 0.63, -0.5); B.box(0.44, 0.03, 0.26, 0x1f4a62, 0.9, 0.3, -0.5); // 캐리어
        for (let i = 0; i < 3; i++) B.box(0.09, 0.09, 0.09, [0xe8442e, 0xf2c13a, 0x3a8a5a][i], 0.5 + i * 0.01, 0.8 + i * 0.09, -0.5); } }, // 컵라면 탑
    capsule: { door: 0xc8d4dc, bg: 0x0a0c12, amb: [0xd8e8ff, 0.9], hemi: 0xe0f0ff, lamp: 0x8fd8ff, tube: 0xbfe8ff, wall: ['#eef2f4', '#dfe6ea', '#ffffff'], floorKind: 'darktile', floorC: 0x9aa4b0, ceil: 0xf4f6f8, trim: 0x4ab8e8, desk: [0xf2f2ee, 0xd8dade, 0xe8eaee], frame: 0x2a2e36, win: 'tokyo',
      extra(B, sc, D) { B.box(D.X1 - D.X0, 0.03, 0.03, 0x4ad8ff, 0, 2.3, -0.68); B.box(D.X1 - D.X0, 0.03, 0.03, 0x4ad8ff, 0, 0.12, -0.68); // 조명 띠
        for (let i = 0; i < 5; i++) B.box(0.02, 2.2, 0.02, 0xc8d0d8, 0.5 + i * 0.18, 1.2, -0.69); // 플라스틱 벽 이음매
        B.box(0.5, 0.3, 0.02, 0x1a1e26, 0.86, 1.5, -0.68); B.box(0.44, 0.24, 0.022, 0x2a6a9a, 0.86, 1.5, -0.675); // 벽 붙박이 화면
        B.box(0.5, 0.16, 0.3, 0xf4f4f0, 0.86, 0.5, -0.5); B.box(0.5, 0.06, 0.3, 0x4ab8e8, 0.86, 0.61, -0.5); // 개어 둔 이불
        const l = new THREE.PointLight(0x4ad8ff, 1.2, 3, 2); l.position.set(0.8, 2.0, -0.2); sc.add(l); } },
    motel: { door: 0x5a2a1a, bg: 0x120c14, amb: [0xffc8b0, 0.8], hemi: 0xffb890, lamp: 0xffa860, tube: 0xffd0a8, wall: ['#a8683e', '#8c5430', '#b87848'], floorKind: 'darkwood', floorC: 0xc86a5a, ceil: 0xd8c8b0, trim: 0x4a2a1a, desk: [0x7a4a2a, 0x5a3418, 0x6a3e22], frame: 0x4a2a1a, win: 'neon',
      extra(B, sc) { B.box(0.52, 0.2, 0.03, 0xff3a8a, 0.84, 1.62, -0.68); B.box(0.4, 0.05, 0.035, 0xffe0f0, 0.84, 1.62, -0.67); // 네온 간판 빛이 새는 창 위 간판
        B.box(0.34, 0.44, 0.02, 0x2a1a12, 0.84, 1.1, -0.69); B.box(0.28, 0.38, 0.022, 0x7ab0c8, 0.84, 1.1, -0.685); // 싸구려 풍경화
        B.box(0.5, 0.5, 0.4, 0x6a3e22, 0.86, 0.25, -0.45); B.box(0.3, 0.22, 0.26, 0x2a2a30, 0.86, 0.62, -0.45); B.box(0.24, 0.16, 0.01, 0x8ab8d8, 0.86, 0.62, -0.31); // 브라운관 TV와 협탁
        const l = new THREE.PointLight(0xff3a8a, 1.6, 3.2, 2); l.position.set(0.6, 1.5, -0.3); sc.add(l); } },
    cabin: { door: 0x4a5262, bg: 0x05070c, amb: [0xb8d0ff, 0.85], hemi: 0xc8e0ff, lamp: 0x6ad8ff, tube: 0xd0e8ff, wall: ['#7a8494', '#667080', '#8a94a4'], floorKind: 'metal', floorC: 0xffffff, ceil: 0x5a6474, trim: 0x2a3240, desk: [0x8a94a6, 0x5a6474, 0x6a7484], frame: 0x2a3240, win: 'earth',
      extra(B, sc, D) { for (const x of [-1.15, -0.33, 0.15, 0.55, 0.95, 1.35]) B.box(0.05, 2.4, 0.05, 0x4a5262, x, 1.2, -0.68); // 선체 늑골: 시험 일정표(x −1.10~−0.38)를 가리지 않게 양옆에 세운다
        B.box(D.X1 - D.X0, 0.07, 0.07, 0x3a4250, 0, 2.2, -0.64); B.box(D.X1 - D.X0, 0.05, 0.05, 0xc87a3a, 0, 2.08, -0.65); // 배관
        B.box(0.1, 0.025, 0.02, 0x4affd8, (D.X0 - 1.15) / 2, 0.9, -0.69); B.box(D.X1 + 0.33, 0.025, 0.02, 0x4affd8, (D.X1 - 0.33) / 2, 0.9, -0.69); // 바닥 쪽 조명 띠 (일정표 아래는 비운다)
        for (let i = 0; i < 2; i++) { B.box(0.3, 0.9, 0.3, 0x5a6474, 0.7 + i * 0.34, 0.45, -0.5); B.box(0.24, 0.04, 0.02, 0xf2c13a, 0.7 + i * 0.34, 0.7, -0.34); B.box(0.04, 0.04, 0.02, 0x4affd8, 0.7 + i * 0.34, 0.8, -0.34); } // 사물함
        B.box(0.26, 0.34, 0.02, 0xe8e8e0, 0.86, 1.4, -0.68); B.box(0.2, 0.05, 0.022, 0xc8242a, 0.86, 1.5, -0.675); // 비상 수칙 판
        const l = new THREE.PointLight(0x4affd8, 1.0, 3, 2); l.position.set(0.7, 1.0, -0.2); sc.add(l); } },
    station: { door: 0xcbbce8, bg: 0x0c0818, amb: [0xe0c8ff, 0.95], hemi: 0xf0d8ff, lamp: 0xff9af0, tube: 0xe8d8ff, wall: ['#e8e0f4', '#d4c8ec', '#f4eeff'], floorKind: 'darktile', floorC: 0xb8a0e8, ceil: 0xf0e8ff, trim: 0xb07aff, desk: [0xf0ecf8, 0xc8bce0, 0xdcd4ec], frame: 0xb07aff, win: 'nebula',
      extra(B, sc, D) { B.box(D.X1 - D.X0, 0.04, 0.03, 0xff7af0, 0, 2.28, -0.68); B.box(0.03, 2.3, 0.03, 0xb07aff, 0.45, 1.2, -0.68); B.box(0.03, 2.3, 0.03, 0xb07aff, 1.2, 1.2, -0.68);
        for (let i = 0; i < 5; i++) B.box(0.08 + (i % 2) * 0.04, 0.08 + (i % 2) * 0.04, 0.08, [0xff7af0, 0x7afff0, 0xfff07a][i % 3], 0.6 + i * 0.13, 1.0 + ((i * 37) % 60) / 100, -0.45 - (i % 2) * 0.1, i * 0.7, i * 0.5); // 떠다니는 물건들
        B.box(0.5, 0.08, 0.34, 0xf4eeff, 0.84, 0.46, -0.48); B.box(0.06, 0.4, 0.06, 0xb07aff, 0.84, 0.22, -0.48); // 떠 있는 듯한 원반 탁자
        const l = new THREE.PointLight(0xff7af0, 1.4, 3.2, 2); l.position.set(0.8, 1.6, -0.2); sc.add(l); } },
    alien: { door: 0x5a3a80, bg: 0x061008, amb: [0xc8ffd8, 0.85], hemi: 0xd8ffc8, lamp: 0xc8ff6a, tube: 0xd8ffe8, wall: ['#3e6a5a', '#32584a', '#4a7a68'], floorKind: 'darkwood', floorC: 0x8a6ab8, ceil: 0x2a4a3e, trim: 0xc8ff6a, desk: [0x8a5ab0, 0x5a3a80, 0x6e4a98], frame: 0xc8ff6a, win: 'moons',
      extra(B, sc) { for (let i = 0; i < 6; i++) B.box(0.1 - i * 0.012, 0.2, 0.1 - i * 0.012, i % 2 ? 0x7ad06a : 0x5ab04a, 0.95 + Math.sin(i * 0.9) * 0.08, 0.1 + i * 0.2, -0.5, 0, i * 0.4); // 구불구불한 외계 식물
        for (let i = 0; i < 4; i++) B.box(0.09, 0.09, 0.09, 0xfff07a, 0.55 + i * 0.16, 1.9 - (i % 2) * 0.12, -0.6, 0.6, 0.6); // 빛나는 열매 전등
        B.box(0.4, 0.5, 0.02, 0x2a1a3a, 0.72, 1.2, -0.69); B.box(0.1, 0.1, 0.022, 0xff6a8a, 0.66, 1.3, -0.685); B.box(0.1, 0.1, 0.022, 0x6ad8ff, 0.8, 1.14, -0.685); B.box(0.07, 0.07, 0.022, 0xfff07a, 0.7, 1.05, -0.685); // 외계 가족사진
        const l = new THREE.PointLight(0xc8ff6a, 1.3, 3, 2); l.position.set(0.8, 1.7, -0.2); sc.add(l); } },
  };
  function windowTex(act) {
    const T = canvasTex(64, 48, false), g = T.g;
    if (act === 'campus') { g.fillStyle = '#8fc8f0'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#ffffff'; g.fillRect(8, 6, 14, 4); g.fillRect(40, 10, 16, 4); g.fillStyle = '#9a4a34'; g.fillRect(4, 20, 30, 28); g.fillRect(14, 10, 8, 12); g.fillStyle = '#e8e0c8'; for (let i = 0; i < 4; i++) g.fillRect(8 + i * 7, 26, 4, 6); g.fillStyle = '#4a8a4a'; g.fillRect(0, 40, 64, 8); g.fillStyle = '#3a6a3a'; g.fillRect(44, 24, 12, 18); }
    else if (act === 'tokyo') { g.fillStyle = '#1a1030'; g.fillRect(0, 0, 64, 48); for (let i = 0; i < 9; i++) { g.fillStyle = '#0c0a1a'; g.fillRect(i * 7, 8 + (i * 5) % 14, 6, 40); g.fillStyle = ['#ff3a8a', '#3ad8ff', '#fff07a'][i % 3]; g.fillRect(i * 7 + 1, 12 + (i * 5) % 14, 2, 8); } g.fillStyle = '#ff3a3a'; g.fillRect(30, 2, 2, 46); g.fillRect(27, 10, 8, 1); }
    else if (act === 'neon') { g.fillStyle = '#14081c'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#ff3a8a'; g.fillRect(6, 8, 30, 3); g.fillRect(6, 8, 3, 16); g.fillRect(6, 15, 22, 3); g.fillStyle = '#3ad8ff'; g.fillRect(40, 14, 3, 22); g.fillRect(40, 14, 16, 3); g.fillStyle = '#2a1a2a'; g.fillRect(0, 38, 64, 10); g.fillStyle = '#f5cc4a'; g.fillRect(10, 40, 6, 3); g.fillRect(44, 41, 6, 3); }
    else if (act === 'earth') { g.fillStyle = '#02030a'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) g.fillRect((i * 17) % 63, (i * 11) % 47, 1, 1); g.fillStyle = '#2a6ad9'; g.beginPath(); g.arc(34, 30, 17, 0, 7); g.fill(); g.fillStyle = '#3a9a5a'; g.fillRect(26, 22, 10, 7); g.fillRect(36, 30, 8, 9); g.fillStyle = '#e8f4ff'; g.fillRect(24, 34, 12, 2); g.fillRect(34, 18, 10, 2); }
    else if (act === 'nebula') { g.fillStyle = '#12082a'; g.fillRect(0, 0, 64, 48); for (let i = 0; i < 40; i++) { g.fillStyle = ['#ff7af0', '#7a9aff', '#b07aff'][i % 3]; g.globalAlpha = 0.35; g.fillRect((i * 23) % 60, (i * 13) % 44, 8, 5); } g.globalAlpha = 1; g.fillStyle = '#ffffff'; for (let i = 0; i < 20; i++) g.fillRect((i * 19) % 63, (i * 7) % 47, 1, 1); g.fillStyle = '#f2e6c0'; g.fillRect(8, 30, 40, 2); g.fillStyle = '#e8c88a'; g.beginPath(); g.arc(28, 31, 7, 0, 7); g.fill(); }
    else if (act === 'moons') { g.fillStyle = '#1a3a2e'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(18, 14, 8, 0, 7); g.fill(); g.fillStyle = '#ff9ad0'; g.beginPath(); g.arc(44, 20, 5, 0, 7); g.fill(); g.fillStyle = '#0e241c'; for (let i = 0; i < 6; i++) { g.fillRect(i * 11, 30 - (i * 7) % 9, 4, 20); g.beginPath(); g.arc(i * 11 + 2, 30 - (i * 7) % 9, 5, 0, 7); g.fill(); } }
    else if (act === 3) { g.fillStyle = '#05040e'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) g.fillRect((i * 17) % 63, (i * 11) % 47, 1, 1); g.fillStyle = '#c87a4a'; g.fillRect(36, 10, 14, 14); g.fillStyle = '#e8a06a'; g.fillRect(38, 12, 7, 5); g.fillStyle = '#8a6cd6'; g.fillRect(30, 16, 26, 1); }
    else if (act === 2) { g.fillStyle = '#2a2a4a'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#c86a4a'; g.fillRect(0, 22, 64, 4); for (let i = 0; i < 7; i++) { g.fillStyle = '#14142a'; g.fillRect(i * 9 + 2, 16 + (i * 7) % 10, 7, 32); } g.fillStyle = '#14142a'; g.fillRect(26, 6, 4, 42); g.fillRect(22, 14, 12, 2); g.fillStyle = '#f5cc4a'; for (let i = 0; i < 16; i++) g.fillRect((i * 13) % 62, 28 + (i * 7) % 18, 1, 1); }
    else { g.fillStyle = '#0d1430'; g.fillRect(0, 0, 64, 48); for (let i = 0; i < 9; i++) { g.fillStyle = '#080b18'; g.fillRect(i * 7, 20 + (i * 5) % 12, 6, 30); } g.fillStyle = '#f5cc4a'; for (let i = 0; i < 18; i++) g.fillRect((i * 13) % 62, 26 + (i * 7) % 20, 1, 1); }
    T.t.needsUpdate = true; return T.t;
  }
  const HUB_KEEP = {}; // 방을 새로 지어도(이사) 그대로 쓰는 화면 캔버스들
  function buildHub() {
    if (HUB.scene) return;
    const sc = new THREE.Scene(), B = batch(), hubAct = CONFIG.tiers[typeof nextTierIndex === 'function' ? nextTierIndex(G) : 0].act, THN = new URLSearchParams(location.search).get('hub') || CONFIG.hub_by_act[hubAct - 1], TH = HUB_THEMES[THN] || HUB_THEMES.gosi; HUB.themed = TH !== HUB_THEMES.gosi; HUB.room = HUB_THEMES[THN] ? THN : 'gosi'; HUB.builtAct = hubAct;
    sc.background = new THREE.Color(TH.bg); sc.fog = new THREE.Fog(TH.bg, 3, 7);
    sc.add(new THREE.AmbientLight(TH.amb[0], TH.amb[1])); sc.add(new THREE.HemisphereLight(TH.hemi, 0x1c1620, 0.8));
    const lamp = new THREE.PointLight(TH.lamp, 1.1, 2.4, 2); lamp.position.set(-0.85, 0.98, -0.3); sc.add(lamp);
    const tube = new THREE.PointLight(TH.tube, 1.8, 5, 1.6); tube.position.set(0, 2.25, 0.6); sc.add(tube);
    const X0 = -1.25, X1 = 1.25, Z0 = -0.7, Z1 = 2.2, HY = 2.4;
    const genProps = (new URLSearchParams(location.search).get('props') || CONFIG.hub_props) === 'gen' && window.MODELS && window.MODELS.lamp && window.TEXTURES; // 소품·표면을 생성한 것으로 바꿔 끼울지
    const genTex = (n, rx, ry) => { const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; const img = new Image(); img.onload = () => { t.image = img; t.needsUpdate = true; }; img.src = window.TEXTURES[n]; return t; };
    const wallT = canvasTex(32, 32, false); { const g = wallT.g; g.fillStyle = TH.wall[0]; g.fillRect(0, 0, 32, 32); g.fillStyle = TH.wall[1]; for (let i = 0; i < 8; i++) g.fillRect(i * 4 + 1, 0, 1, 32); g.fillStyle = TH.wall[2]; g.fillRect(0, 15, 32, 1); wallT.t.wrapS = wallT.t.wrapT = THREE.RepeatWrapping; wallT.t.repeat.set(8, 6); wallT.t.needsUpdate = true; }
    const wallM = psx(new THREE.MeshLambertMaterial({ map: genProps ? genTex('wall', 2.2, 2) : wallT.t }));
    plane(sc, X1 - X0, HY, wallM, 0, HY / 2, Z0); plane(sc, Z1 - Z0, HY, wallM, X0, HY / 2, (Z0 + Z1) / 2, 0, Math.PI / 2); plane(sc, Z1 - Z0, HY, wallM, X1, HY / 2, (Z0 + Z1) / 2, 0, -Math.PI / 2);
    const fl = floorTex(TH.floorKind); fl.repeat.set(4, 5); plane(sc, X1 - X0, Z1 - Z0, psx(new THREE.MeshLambertMaterial(genProps ? { map: genTex('floor', 2.5, 3) } : { map: fl, color: TH.floorC })), 0, 0, (Z0 + Z1) / 2, -Math.PI / 2);
    B.box(X1 - X0, 0.04, Z1 - Z0, TH.ceil, 0, HY, (Z0 + Z1) / 2); B.box(0.6, 0.04, 0.12, 0xf4f4f0, 0, HY - 0.03, 0.6);
    B.box(X1 - X0, 0.08, 0.02, TH.trim, 0, 0.04, Z0 + 0.01);
    // 책상과 위 선반
    if (genProps) { // 나뭇결을 입힌 책상과 선반
      const top = psx(new THREE.MeshLambertMaterial({ map: genTex('wood', 2, 1) })), side = psx(new THREE.MeshLambertMaterial({ map: genTex('wood', 1, 1), color: 0xc9b8a4 }));
      bx(sc, 1.62, 0.04, 0.62, 0, -0.43, 0.74, -0.38, top); bx(sc, 0.04, 0.72, 0.58, 0, -1.21, 0.36, -0.38, side); bx(sc, 0.04, 0.72, 0.58, 0, 0.35, 0.36, -0.38, side);
      bx(sc, 1.62, 0.03, 0.26, 0, -0.43, 1.46, -0.56, top); bx(sc, 0.03, 0.2, 0.26, 0, 0.36, 1.36, -0.56, side);
    } else {
      B.box(1.62, 0.04, 0.62, TH.desk[0], -0.43, 0.74, -0.38); B.box(0.04, 0.72, 0.58, TH.desk[1], -1.21, 0.36, -0.38); B.box(0.04, 0.72, 0.58, TH.desk[1], 0.35, 0.36, -0.38);
      B.box(1.62, 0.03, 0.26, TH.desk[2], -0.43, 1.46, -0.56); B.box(0.03, 0.2, 0.26, TH.desk[1], 0.36, 1.36, -0.56);
    }
    const spines = [0xb8362e, 0x2b5f8a, 0xe7c13a, 0x3f7a4a, 0xd9705f, 0x24324a, 0x8a5a32];
    if (!genProps) {
    for (let i = 0; i < 5; i++) B.box(0.035, 0.22 + (i % 3) * 0.02, 0.18, spines[i % spines.length], -1.2 + i * 0.042, 1.585 + (i % 3) * 0.01, -0.58); // 책은 선반 왼쪽 끝, 오른쪽 끝은 TV 자리
    for (let i = 0; i < 4; i++) B.box(0.22, 0.04, 0.3, spines[(i + 2) % spines.length], 0.22, 0.78 + i * 0.04, -0.52, 0, i * 0.12); // 수험서 더미
    B.box(0.05, 0.11, 0.05, 0x2a6ad9, 0.3, 0.815, -0.16); B.box(0.05, 0.11, 0.05, 0x22a058, 0.24, 0.815, -0.24); // 에너지 음료
    B.box(0.03, 0.34, 0.03, 0x2a2a30, -1.13, 0.93, -0.5); B.box(0.18, 0.08, 0.12, 0x2a2a30, -1.09, 1.1, -0.42); B.box(0.12, 0.02, 0.12, 0x2a2a30, -1.13, 0.77, -0.5); // 스탠드 (일정표를 가리지 않게 책상 왼쪽 끝)
    } else { // [이름, x, 바닥 y, z, 높이, 돌림]
      for (const [n, x, y, z, h, yaw, w] of [['lamp', -1.0, 0.76, -0.5, 0.44, 3.5], ['books', 0.22, 0.76, -0.5, 0.18, 0.25, 0.3], ['cans', 0.3, 0.76, -0.2, 0.125, -0.3], ['shelf', 0.1, 1.475, -0.57, 0.24, 0], ['ramen', -0.72, 0.76, -0.34, 0.14, 0.4], ['mug', -0.15, 0.76, -0.56, 0.15, 0.3], ['strip', 0.06, 0.76, -0.63, 0.09, 1.57], ['tray', -0.88, 0.76, -0.14, 0.11, 0.5]]) { const m = modelMesh(n); if (m) { m.position.set(x, y, z); m.scale.set(w || h, h, w || h); m.rotation.y = yaw; sc.add(m); } } // w: 높이와 따로 주는 가로 크기
    }
    // 창문 (막마다 바깥 풍경이 바뀐다)
    const winMat = new THREE.MeshBasicMaterial({ map: windowTex(TH.win), fog: false });
    plane(sc, 0.5, 0.38, winMat, 0.05, 1.16, Z0 + 0.01);
    B.box(0.56, 0.03, 0.03, TH.frame, 0.05, 1.36, Z0 + 0.02); B.box(0.56, 0.03, 0.03, TH.frame, 0.05, 0.96, Z0 + 0.02); B.box(0.03, 0.42, 0.03, TH.frame, -0.22, 1.16, Z0 + 0.02); B.box(0.03, 0.42, 0.03, TH.frame, 0.32, 1.16, Z0 + 0.02); B.box(0.02, 0.4, 0.02, TH.frame, 0.05, 1.16, Z0 + 0.025);
    if (TH.extra) TH.extra(B, sc, { X0, X1, Z0, Z1, HY });
    sc.add(B.mesh());
    // 누르는 물건들 (각자 재질을 따로 둬서 마우스를 올리면 밝아진다)
    const hot = { exams: [], gear: [], log: [], go: [], parcel: [], tv: [], bag: [] }, hm = (key, color, extra) => { const m = ownMat(color, extra); hot[key].push(m); return m; };
    const cork = canvasTex(256, 176, false), boardT = HUB_KEEP.boardT || (HUB_KEEP.boardT = canvasTex(800, 534, true)); // boardT: 다가갔을 때의 진짜 일정표
    const board = pivot(sc, -0.74, 1.12, Z0 + 0.012); bx(board, 0.72, 0.5, 0.02, 0, 0, 0, 0, genProps ? hm('exams', 0xb89a80, { map: genTex('wood', 1, 1), flatShading: false }) : hm('exams', 0x8a6a46));
    const corkFace = plane(board, 0.66, 0.44, hm('exams', 0xffffff, { map: cork.t }), 0, 0, 0.012);
    const boardFace = plane(board, 0.66, 0.44, new THREE.MeshBasicMaterial({ map: boardT.t, fog: false, color: 0xe6e0d4 }), 0, 0, 0.0128); boardFace.visible = false; // 다가갔을 때만 보이는 진짜 일정표
    const laptop = pivot(sc, -0.42, 0.76, -0.33); bx(laptop, 0.36, 0.02, 0.24, 0, 0, 0, 0, hm('gear', 0x3a3d46));
    if (genProps) plane(laptop, 0.352, 0.232, hm('gear', 0xffffff, { map: genTex('keys', 1, 1), flatShading: false }), 0, 0.0105, 0, -Math.PI / 2); // 자판 면
    const scr = pivot(laptop, 0, 0.0, -0.12); scr.rotation.x = -0.32; bx(scr, 0.36, 0.23, 0.012, 0, 0, 0.115, 0, hm('gear', 0x2c2f38));
    const screenT = HUB_KEEP.screenT || (HUB_KEEP.screenT = canvasTex(800, 480, true));
    const shop = canvasTex(256, 160, false), shopFace = plane(scr, 0.33, 0.2, new THREE.MeshBasicMaterial({ map: shop.t, fog: false }), 0, 0.115, 0.008); hot.gear.push(shopFace.material);
    const camLed = glowMat(0x2a1010); bx(scr, 0.01, 0.006, 0.004, 0, 0, 0.222, 0.008, camLed); bx(scr, 0.016, 0.01, 0.003, 0x0a0a0e, 0.016, 0.222, 0.007);
    const phone = pivot(sc, 0.06, 0.765, -0.2); phone.rotation.set(-Math.PI / 2, 0, -0.25); bx(phone, 0.08, 0.15, 0.012, 0, 0, 0, 0, hm('log', 0x1a1a20));
    const phoneT = HUB_KEEP.phoneT || (HUB_KEEP.phoneT = canvasTex(64, 120, false)), phoneFace = plane(phone, 0.07, 0.135, new THREE.MeshBasicMaterial({ map: phoneT.t, fog: false }), 0, 0, 0.0065); hot.log.push(phoneFace.material);
    const held = pivot(sc, 0, -5, 0); held.visible = false; bx(held, 0.1, 0.16, 0.01, 0, 0, 0, 0, ownMat(0x0c0c10)); // 집어 든 폰: 카메라 앞에 든다
    const heldMail = pivot(sc, 0, -5, 0); heldMail.visible = false; // 집어 든 성적 통지표
    const heldBook = pivot(sc, 0, -5, 0); heldBook.visible = false; // 12-08 승민 a_note A: 집어 펼친 감독관 노트 (두 쪽, 쪽마다 시험 하나의 감독관들)
    const bookT = HUB_KEEP.bookT || (HUB_KEEP.bookT = canvasTex(800, 500, true)), bookFace = plane(heldBook, 0.24, 0.15, new THREE.MeshBasicMaterial({ map: bookT.t, fog: false }), 0, 0, 0.0035); bx(heldBook, 0.25, 0.158, 0.006, 0x2f4a3a, 0, 0, 0);
    const mailT = HUB_KEEP.mailT || (HUB_KEEP.mailT = canvasTex(PAPER_W, PAPER_H, true)), mailFace = plane(heldMail, 0.118, 0.164, new THREE.MeshBasicMaterial({ map: mailT.t, fog: false, color: 0xe6e0d2 }), 0, 0, 0); bx(heldMail, 0.118, 0.164, 0.0006, 0x2a2620, 0.003, -0.004, -0.004);
    const heldT = HUB_KEEP.heldT || (HUB_KEEP.heldT = canvasTex(504, 810, true)), heldFace = plane(held, 0.092, 0.148, new THREE.MeshBasicMaterial({ map: heldT.t, fog: false }), 0, 0, 0.0056);
    const door = pivot(sc, 0.84, 1.03, Z0 + 0.03);
    bx(door, 0.82, 2.06, 0.05, 0, 0, 0, 0, genProps ? hm('go', 0xffffff, { map: genTex('door', 1, 1), flatShading: false }) : hm('go', TH.door || 0x7a5a3c)); bx(door, 0.06, 0.06, 0.08, 0, -0.3, -0.02, 0.05, hm('go', 0xd4b25a));
    const sign = canvasTex(512, 384, true); plane(door, 0.36, 0.27, hm('go', 0xffffff, { map: sign.t }), 0.05, 0.35, 0.03);
    if (typeof ITEMS !== 'undefined') { // [새 틀 3단계] 문고리에 건 가방 (12-05 상점·가방 해 보기 시안의 목각 가방 모델). 누르면 다가가 열린 가방 안에 장비를 담는다
      // 모델 불러오기: 목각 수험생과 같은 형식 (assets/gear/*.json + jpg). 가장 긴 변 1, 바닥 y=0
      const GP = {}, GW = [], gb64 = s2 => { const t = atob(s2), a2 = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a2[i] = t.charCodeAt(i); return a2.buffer; };
      const gpLoad = name => fetch('assets/gear/' + name + '.json?v=g1').then(r => r.json()).then(m => {
        const buf = gb64(m.data); let o = 0; const take = n2 => { const a2 = buf.slice(o, o + n2); o += n2; return a2; };
        const q = new Int16Array(take(m.n * 6)), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = q[i] / m.q;
        const uv = new Float32Array(take(m.n * 8)), ix = new Uint16Array(take(m.tris * 6)), g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
        const t = new THREE.Texture(), img = new Image(); t.flipY = false; t.anisotropy = 4;
        img.onload = () => { t.image = img; t.needsUpdate = true; GP[name] = { geo: g, map: t }; for (let i = GW.length - 1; i >= 0; i--) if (GW[i][0] === name) GW.splice(i, 1)[0][1](GP[name]); };
        img.src = 'assets/gear/' + name + '.jpg?v=g1';
      }).catch(e => console.warn('gear model', name, e));
      const gpWhen = (name, fn) => { if (GP[name]) fn(GP[name]); else { if (!GW.some(w => w[0] === name)) gpLoad(name); GW.push([name, fn]); } };
      // 가방: 손잡이 고리를 문고리에 건다. 다가가면 조금 커지며(가까이 보는 느낌) 열린 입구 안이 보인다
      const KNOB = new THREE.Vector3(0.54, 1.0, Z0 + 0.1), LOOP = [-0.04, 0.99, -0.3], S0 = 0.46, S1 = 0.8; // LOOP: 가방 안에서 손잡이 고리 자리(크기 1 기준)
      let sNow = S0; const bagG = pivot(sc, 0, 0, 0), place = s2 => { sNow = s2; bagG.scale.setScalar(s2); bagG.position.set(KNOB.x - LOOP[0] * s2, KNOB.y - LOOP[1] * s2, KNOB.z - LOOP[2] * s2); }; place(S0); bagG.userData.action = 'bag';
      HUB.bagKnob = (x, y, z) => { const dx = x - KNOB.x, dy = y - KNOB.y, dz = z - KNOB.z, P2 = HUB.poses && HUB.poses.bag; KNOB.set(x, y, z); place(sNow); if (P2) { P2.pos.x += dx; P2.pos.y += dy; P2.pos.z += dz; P2.look.x += dx; P2.look.y += dy; P2.look.z += dz; } const an = (HUB.anchors || []).find(a2 => a2[0] === 'bag'); if (an) an[1].add(new THREE.Vector3(dx, dy, dz)); }; // 목각 문(손잡이 자리가 다름)이면 hub-carve 뒤에 옮긴다 (다가간 카메라도 같이)
      const pickM = new THREE.MeshBasicMaterial({ visible: false }); bx(bagG, 0.8, 0.62, 0.6, 0, 0, 0.31, 0, pickM); // 누르는 자리 (모델이 오기 전에도 눌린다)
      const bagMat = new THREE.MeshLambertMaterial({ color: 0xf0f0f0, side: THREE.DoubleSide }); hot.bag.push(bagMat);
      gpWhen('g_bag', d => { bagMat.map = d.map; bagMat.needsUpdate = true; const m = new THREE.Mesh(d.geo, bagMat); m.rotation.y = -Math.PI / 2; bagG.add(m); }); // 모델 앞면(+x)을 방 쪽(+z)으로
      HUB.bagHang = bagG;
      // 가방 속(크기 1 기준): 바닥 y 0.31, 가로 x -0.2..0.16, 앞뒤 z -0.16..0.14
      const FLOOR = 0.315, CX = -0.02, CZ = 0.0, TS0 = 0.07, BM = c => new THREE.MeshBasicMaterial({ color: c }); let TS = TS0, gap = 0.085;
      const slotM = [], tiles = {}, tileGeo = new THREE.BoxGeometry(1, 1, 1);
      for (let i = 0; i < 10; i++) { const s2 = pivot(bagG, 0, FLOOR, 0); bx(s2, TS + 0.006, 0.002, TS + 0.006, 0, 0, 0, 0, new THREE.MeshBasicMaterial({ color: 0x5f86b8, transparent: true, opacity: 0.5 })); s2.visible = false; slotM.push(s2); }
      const FIT = { g_watch: [0.072, -Math.PI / 2 + 0.25, 0], g_pen: [0.075, 0.2, 0], g_eraser: [0.08, 0.5, 0] }; // 모델마다 [크기, 돌림, 띄움]
      const tmp = new THREE.Vector3(), _bp = new THREE.Vector3();
      const NETY = FLOOR + 0.12, NETZ = -0.128, NETW = 0.27, NETH = 0.15; let netG = null;
      const netMake = () => { // [t108] 안감 그물 주머니 (12-07 승민): 가방 안쪽 뒷벽에 박음질한 그물. 한 칸짜리 장비 하나를 끼운다
        const g = pivot(bagG, CX, NETY, NETZ); g.rotation.x = -0.08;
        const ct = canvasTex(256, 144, true), c = ct.g; c.clearRect(0, 0, 256, 144);
        c.strokeStyle = 'rgba(24,26,34,0.92)'; c.lineWidth = 2.4; for (let x = -150; x < 420; x += 17) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x + 128, 144); c.stroke(); c.beginPath(); c.moveTo(x + 128, 16); c.lineTo(x, 144); c.stroke(); } // 마름모 그물
        c.fillStyle = '#2a2e38'; c.fillRect(0, 0, 256, 18); c.fillStyle = '#5a6172'; c.fillRect(0, 5, 256, 3); c.fillRect(0, 11, 256, 2); // 위 고무줄 띠
        c.fillStyle = '#2a2e38'; c.fillRect(0, 0, 7, 144); c.fillRect(249, 0, 7, 144); c.fillRect(0, 137, 256, 7); // 박음질 테두리
        ct.t.needsUpdate = true;
        const net = new THREE.Mesh(new THREE.PlaneGeometry(NETW, NETH), new THREE.MeshBasicMaterial({ map: ct.t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); net.position.z = 0.03; net.renderOrder = 3; g.add(net);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(NETW, NETH), new THREE.MeshBasicMaterial({ color: 0x353a47 })); back.position.z = -0.004; g.add(back); // 그물 뒤 어두운 안감
        for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(0.034, NETH), new THREE.MeshBasicMaterial({ map: ct.t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); side.rotation.y = Math.PI / 2; side.position.set(sx * NETW / 2, 0, 0.013); g.add(side); } // 옆 그물 (불룩하게)
        return g; };
      W.bagSync = o => { // o: { items: [{ n, s, m(모델 이름), draw(g) }] (담은 것만), cap, z, full }
        const k = ease(clamp((o.z - 0.15) / 0.85, 0, 1)); place(S0 + (S1 - S0) * k); const on = o.z > 0.3;
        const n = o.cap, rows = n > 2 ? 2 : 1; let cols = Math.ceil(n / rows); if (rows === 2 && cols % 2 && n % 2 === 0) cols++; // 두 칸짜리가 늘 한 줄에 들어가게 줄 길이를 맞춘다
        gap = Math.min(0.15, 0.36 / cols, 0.29 / rows); TS = gap * 0.9; const KS = gap / 0.085, len = [Math.min(cols, n), Math.max(0, n - cols)], cell = (r, c) => [CX + (c - (len[r] - 1) / 2) * gap, CZ + (r - (rows - 1) / 2) * gap + (rows === 1 ? 0.02 : -0.02)], slotPos = i => i < cols ? cell(0, i) : cell(1, i - cols);
        if (o.lining && !netG) netG = netMake(); if (netG) netG.visible = on && !!o.lining;
        const occ = [[], []], spot = {}; for (const it of o.items.filter(x => !x.lin).sort((a2, b2) => b2.s - a2.s)) { let done = false; for (let r = 0; r < rows && !done; r++) for (let c = 0; c + it.s <= len[r] && !done; c++) if (!occ[r][c] && (it.s < 2 || !occ[r][c + 1])) { occ[r][c] = 1; if (it.s === 2) occ[r][c + 1] = 1; spot[it.n] = cell(r, c); done = true; } if (!done) spot[it.n] = cell(0, 0); }
        slotM.forEach((s2, i) => { s2.visible = on && i < n; if (i < n) { const [sx, sz] = slotPos(i); s2.position.set(sx, FLOOR, sz); s2.scale.setScalar(TS / TS0); s2.children[0].material.color.setHex(o.full ? 0xc04a56 : 0x5f86b8); } });
        if (!on) { for (const nm in tiles) tiles[nm].visible = false; return []; }
        const out = [], seen = {};
        for (const it of o.items) { if (!spot[it.n] && !it.lin) continue; seen[it.n] = 1; let t = tiles[it.n]; /* 칸이 모자라 자리가 없는 건 안 그린다 (점검 주소로 칸보다 많이 넣었을 때) */
          if (!t) { t = tiles[it.n] = new THREE.Group(); bagG.add(t);
            if (it.m && FIT[it.m]) { const f = FIT[it.m]; gpWhen(it.m, d => { const m = new THREE.Mesh(d.geo, new THREE.MeshLambertMaterial({ map: d.map, color: 0xf4f4f4 })); m.scale.setScalar(f[0]); m.rotation.y = f[1]; m.position.y = f[2]; t.add(m); }); }
            else { const w2 = it.s === 2, ct = canvasTex(w2 ? 192 : 96, 96, true); if (w2) { ct.g.fillStyle = '#eef1f6'; ct.g.fillRect(0, 0, 192, 96); ct.g.translate(48, 0); } it.draw(ct.g); ct.t.needsUpdate = true; const top = new THREE.Mesh(tileGeo, [BM(0xd9dde6), BM(0xd9dde6), new THREE.MeshBasicMaterial({ map: ct.t }), BM(0x8a94a4), BM(0xb9c0cc), BM(0xb9c0cc)]); top.scale.set(TS0 * 0.92, 0.02, TS0 * 0.92); top.position.y = 0.011; t.add(top); t.userData.top = top; } }
          const wide = it.s === 2 && !it.lin ? 1 : 0, [sx, sz] = it.lin ? [CX, 0] : spot[it.n], tx = sx + (wide ? gap / 2 : 0), ty = it.lin ? NETY - 0.004 : FLOOR + 0.002, tz = it.lin ? NETZ - 0.008 : sz; t.rotation.x = it.lin ? Math.PI / 2 - 0.08 : 0; /* 그물 주머니: 세워서 그물 뒤에 끼운다 */
          if (!t.visible || !t.userData.bp) t.userData.bp = new THREE.Vector3(tx * 0.5, 0.75, 0.42); // 내 손에서: 위쪽 앞에서 떨어져 들어간다
          const bp = t.userData.bp; t.scale.setScalar(KS); if (t.userData.top) t.userData.top.scale.x = (TS * 0.86 + wide * gap) / KS; tmp.set(tx, ty, tz); bp.lerp(tmp, 0.2); t.position.copy(bp); t.visible = true;
          const hh = t.userData.top ? 0.02 : 0.08 * KS, pr = (dx, dy, dz) => { _bp.set(t.position.x + dx, t.position.y + dy, t.position.z + dz); bagG.localToWorld(_bp); _bp.project(HUB.cam); return [(_bp.x + 1) / 2 * RW, (1 - _bp.y) / 2 * RH]; };
          const hw = TS / 2 + wide * gap / 2, pts = it.lin ? [pr(-hw, -hw, 0), pr(hw, hw, 0), pr(hw, -hw, 0), pr(-hw, hw, 0)] : [pr(-hw, 0, -TS / 2), pr(hw, 0, TS / 2), pr(hw, 0, -TS / 2), pr(-hw, 0, TS / 2), pr(-hw, hh, -TS / 2), pr(hw, hh, -TS / 2)], xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
          out.push({ n: it.n, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }); }
        for (const nm in tiles) if (!seen[nm]) tiles[nm].visible = false;
        return out;
      };
    }
    // 택배 상자 (문 앞)
    const parcel = pivot(sc, 0.22, 0.94, -0.5); parcel.rotation.y = 0.2; parcel.scale.setScalar(0.8); // 수험서 더미 위에 올려 둔 택배
    bx(parcel, 0.32, 0.2, 0.24, 0, 0, 0.1, 0, genProps ? hm('parcel', 0xffffff, { map: genTex('card', 1, 1), flatShading: false }) : hm('parcel', 0xb98a56)); bx(parcel, 0.33, 0.012, 0.05, 0xd8c8a0, 0, 0.205, 0);
    const lidA = pivot(parcel, 0, 0.2, -0.12), lidB = pivot(parcel, 0, 0.2, 0.12);
    bx(lidA, 0.32, 0.012, 0.12, 0, 0, 0, 0.06, (genProps ? hm('parcel', 0xffffff, { map: genTex('card', 1, 1), flatShading: false }) : hm('parcel', 0xc89a62))); bx(lidB, 0.32, 0.012, 0.12, 0, 0, 0, -0.06, (genProps ? hm('parcel', 0xffffff, { map: genTex('card', 1, 1), flatShading: false }) : hm('parcel', 0xc89a62)));
    const label = canvasTex(64, 32, false); { const g = label.g; g.fillStyle = '#fbf9f1'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#d9473f'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#2a2838'; g.font = `800 11px ${FONT}`; g.fillText('AI마켓', 6, 22); label.t.needsUpdate = true; }
    plane(parcel, 0.12, 0.06, psx(new THREE.MeshLambertMaterial({ map: label.t })), 0.06, 0.12, 0.121);
    parcel.visible = false;
    const mail = pivot(sc, -0.62, 0.762, -0.02); mail.rotation.y = 0.4; // 우편으로 온 성적 통지표
    bx(mail, 0.2, 0.006, 0.13, 0, 0, 0, 0, (hot.mail = [ownMat(0xf4f1e6)])[0]); bx(mail, 0.06, 0.007, 0.03, 0xd9473f, 0.06, 0.001, -0.04); bx(mail, 0.1, 0.007, 0.004, 0x8a8f99, -0.03, 0.001, 0.02); mail.visible = false; mail.userData.action = 'mail';
    // 산 장비가 책상과 선반에 놓인다
    const gear = {};
    const glasses = pivot(sc, -0.06, 0.745, -0.42); bx(glasses, 0.1, 0.012, 0.08, 0x2a2434, 0, 0.006, 0); bx(glasses, 0.012, 0.11, 0.012, 0x2a2434, 0, 0.06, 0);
    const lensM = glowMat(0x9fe0ff); lensM.transparent = true; lensM.opacity = 0.75;
    const gl = pivot(glasses, 0, 0.125, 0.01);
    for (const s of [-1, 1]) { bx(gl, 0.07, 0.05, 0.008, 0x2a2434, s * 0.042, 0, 0, hm('gear', 0x2a2434)); bx(gl, 0.058, 0.04, 0.009, 0, s * 0.042, 0, 0.001, lensM); bx(gl, 0.006, 0.006, 0.12, 0x2a2434, s * 0.078, 0.012, -0.06); }
    bx(gl, 0.016, 0.008, 0.008, 0x2a2434, 0, 0.012, 0);
    gear.predict = bx(gl, 0.01, 0.01, 0.01, 0, 0.075, 0.03, 0.006, glowMat(0xf6a234));
    gear.thirdeye = bx(gl, 0.02, 0.02, 0.008, 0, 0, 0.04, 0.004, glowMat(0x7ad06a));
    gear.wide = bx(gl, 0.16, 0.012, 0.01, 0x45e5ee, 0, -0.03, 0.005);
    const item = (id, x, y, z, parts) => { const p = pivot(sc, x, y, z); for (const [w, h, d, c, px, py, pz, glow] of parts) bx(p, w, h, d, c, px, py, pz, glow ? glowMat(c) : undefined); gear[id] = p; return p; };
    item('watch', -0.66, 0.75, -0.16, [[0.05, 0.012, 0.14, 0x3a3248, 0, 0, 0], [0.05, 0.016, 0.05, 0x20303a, 0, 0.006, 0], [0.04, 0.004, 0.04, 0x45e5ee, 0, 0.015, 0, 1]]);
    item('earbud', -0.2, 0.755, -0.16, [[0.06, 0.03, 0.045, 0xf2f2f4, 0, 0, 0], [0.008, 0.008, 0.004, 0x45e5ee, 0, 0.004, 0.024, 1]]);
    item('autoscan', -0.86, 0.746, -0.2, [[0.09, 0.006, 0.07, 0x1f6b3a, 0, 0, 0], [0.03, 0.01, 0.03, 0x111111, 0.01, 0.006, 0], [0.07, 0.002, 0.004, 0xe7c13a, 0, 0.004, 0.025]]);
    item('model', -0.98, 0.8, -0.58, [[0.18, 0.1, 0.12, 0x15161c, 0, 0, 0], [0.16, 0.01, 0.002, 0x8a5cff, 0, 0, 0.061, 1]]);
    item('cctvjam', -1.12, 0.79, -0.26, [[0.1, 0.08, 0.08, 0xd4d6de, 0, 0, 0], [0.01, 0.12, 0.01, 0x2a2a30, 0.03, 0.1, 0], [0.02, 0.02, 0.004, 0xea4540, -0.02, 0.01, 0.041, 1]]);
    item('jammer', -1.12, 0.79, -0.08, [[0.1, 0.07, 0.07, 0x3a3f4a, 0, 0, 0], [0.01, 0.16, 0.01, 0x2a2a30, -0.03, 0.12, 0], [0.02, 0.02, 0.004, 0x45e5ee, 0.02, 0.01, 0.036, 1]]);
    const coach = item('coach', -0.2, 0.8, -0.62, [[0.16, 0.11, 0.008, 0x1a1a20, 0, 0, 0], [0.14, 0.09, 0.002, 0x2f7a5a, 0, 0, 0.005, 1]]); coach.rotation.x = -0.25;
    item('deepcam', -0.42, 0.98, -0.47, [[0.04, 0.025, 0.02, 0x15151a, 0, 0, 0], [0.01, 0.01, 0.004, 0x62d84a, 0, 0, 0.011, 1]]);
    item('autooff', -0.74, 0.746, -0.12, [[0.05, 0.006, 0.05, 0x3a1f6b, 0, 0, 0], [0.02, 0.008, 0.02, 0xd8b04a, 0, 0.004, 0]]);
    // 2막·3막 장비는 선반 위에 한 줄로
    const shelf = [['glasscase', [[0.1, 0.04, 0.05, 0x7a5a3a, 0, 0.02, 0]]], ['gazefix', [[0.04, 0.02, 0.04, 0xe8eef4, 0, 0.01, 0], [0.04, 0.004, 0.04, 0x45e5ee, 0, 0.022, 0, 1]]],
      ['eyedrop', [[0.025, 0.07, 0.025, 0xf4f4f8, 0, 0.035, 0], [0.012, 0.02, 0.012, 0x2a8af0, 0, 0.08, 0]]], ['calccover', [[0.06, 0.012, 0.09, 0x2a2c34, 0, 0.006, 0], [0.05, 0.004, 0.025, 0x9ae0a0, 0, 0.014, -0.025, 1]]],
      ['screenfilm', [[0.03, 0.06, 0.03, 0xc8d0d8, 0, 0.03, 0]]], ['taste', [[0.05, 0.03, 0.03, 0x8a1a2a, 0, 0.015, 0], [0.01, 0.01, 0.01, 0xff5a8a, 0, 0.035, 0, 1]]],
      ['candle', [[0.025, 0.06, 0.025, 0xf4efe0, 0, 0.03, 0], [0.012, 0.022, 0.012, 0xffb04a, 0, 0.072, 0, 1]]], ['clone', [[0.06, 0.08, 0.01, 0x8a6a46, 0, 0.04, 0], [0.05, 0.06, 0.002, 0x8a6cd6, 0, 0.04, 0.006, 1]]],
      ['humanmod', [[0.05, 0.006, 0.05, 0x6b1f3a, 0, 0.003, 0], [0.02, 0.01, 0.02, 0xe8e8e8, 0, 0.008, 0]]], ['offbeat', [[0.05, 0.08, 0.04, 0x5a3a24, 0, 0.04, 0], [0.004, 0.07, 0.004, 0xe8e8e8, 0, 0.07, 0.022]]]];
    shelf.forEach(([id, parts], i) => item(id, 0.04 + i * 0.034 - 0.6, 1.475, -0.5 + (i % 2) * 0.02, parts));
    const bots = [];
    for (let i = 0; i < 8; i++) { const b = pivot(sc, -0.96 + i * 0.1, 1.475, -0.52); bx(b, 0.06, 0.05, 0.05, 0x9aa3b8, 0, 0.04, 0); bx(b, 0.05, 0.02, 0.006, 0, 0, 0.045, 0.026, glowMat(0x7ff6ff)); bx(b, 0.008, 0.03, 0.008, 0x2a2a30, 0, 0.08, 0); bx(b, 0.07, 0.03, 0.06, 0x8a5a32, 0, 0.01, 0); b.visible = false; bots.push(b); }
    // 선반 오른쪽 위의 작은 TV: 뉴스가 나오고, 밑에는 전수조사 빨간 등 3개
    const tv = pivot(sc, 0.16, 1.475, -0.57); tv.rotation.y = -0.1; tv.userData.action = 'tv';
    bx(tv, 0.4, 0.27, 0.07, 0, 0, 0.155, 0, hm('tv', 0x2a2930)); bx(tv, 0.14, 0.02, 0.09, 0x1b1a20, 0, 0.01, 0); bx(tv, 0.012, 0.1, 0.012, 0x4a4a52, 0.13, 0.33, -0.01).rotation.z = -0.35; bx(tv, 0.012, 0.1, 0.012, 0x4a4a52, 0.09, 0.33, -0.01).rotation.z = 0.3;
    const tvT = canvasTex(640, 360, true), tvFace = plane(tv, 0.36, 0.2025, new THREE.MeshBasicMaterial({ map: tvT.t, fog: false }), 0, 0.178, 0.036);
    const tvLamps = [-1, 0, 1].map(i => { const m = glowMat(0x3a1a1c); m.lampMesh = bx(tv, 0.016, 0.016, 0.008, 0, i * 0.034, 0.05, 0.036, m); return m; }); // lampMesh: 뒷거래 계약이면 셋째 칸을 감춘다 (boss-boon.js)
    // 책상 위 초콜릿: 누르면 집었다가 내려놓는다 (단맛은 참는 거라고 했다)
    const choco = pivot(sc, -0.76, 0.762, -0.3); choco.rotation.y = 0.45; choco.userData.action = 'choco';
    bx(choco, 0.13, 0.018, 0.055, 0x5a2c16, 0, 0.009, 0); bx(choco, 0.075, 0.02, 0.057, 0xc8302e, -0.03, 0.009, 0); bx(choco, 0.05, 0.021, 0.02, 0xf0d9a0, -0.03, 0.009, 0); for (let i = 0; i < 2; i++) bx(choco, 0.004, 0.019, 0.055, 0x3e1c0c, 0.025 + i * 0.03, 0.0095, 0);
    // 책상 위 감독관 노트 (덮인 채): 누르면 집어서 펼친다 (12-08 승민 a_note A)
    const book = pivot(sc, -0.17, 0.762, -0.08); book.rotation.y = 0.2; book.userData.action = 'notebook';
    bx(book, 0.15, 0.012, 0.2, 0, 0, 0.006, 0, (hot.notebook = [ownMat(0x2f4a3a)])[0]); bx(book, 0.144, 0.009, 0.194, 0xf2ede0, 0.004, 0.0055, 0); // 표지 · 종이
    for (let i = 0; i < 8; i++) bx(book, 0.01, 0.016, 0.007, 0x9aa0aa, -0.073, 0.008, -0.084 + i * 0.024); // 스프링
    bx(book, 0.075, 0.0015, 0.04, 0xf4efe2, 0.012, 0.0125, -0.045); bx(book, 0.05, 0.0018, 0.004, 0x3a3f4a, 0.012, 0.0128, -0.05); bx(book, 0.036, 0.0018, 0.004, 0x3a3f4a, 0.005, 0.0128, -0.038); // 이름표
    const cam = new THREE.PerspectiveCamera(60, RW / RH, 0.02, 30); cam.rotation.order = 'YXZ';
    HUB.mail = mail; Object.assign(HUB, { tv, tvT, tvFace, tvLamps, choco });
    Object.assign(HUB, { screenT, boardT, boardFace, heldMail, mailT, mailFace, held, heldT, heldFace, heldBook, bookT, bookFace, book, scene: sc, cam, hot, cork, corkFace, shop, shopFace, camLed, phoneT, phone, sign, gear, bots, lensM, parcel, lidA, lidB, wallM, winMat, act: 1, sigs: {}, anchors: [
      ['exams', new THREE.Vector3(-0.74, 1.4, Z0 + 0.05)],
      ['gear', new THREE.Vector3(-0.42, 1.02, -0.38)],
      ['log', new THREE.Vector3(0.06, 0.84, -0.2)],
      ['go', new THREE.Vector3(0.84, 1.68, Z0 + 0.06)],
      ['parcel', new THREE.Vector3(0.22, 1.2, -0.5)],
      ['mail', new THREE.Vector3(-0.62, 0.84, -0.02)],
      ['tv', new THREE.Vector3(0.16, 1.44, -0.5)],
      ['notebook', new THREE.Vector3(-0.17, 0.82, -0.08)],
    ], pickables: [board, laptop, phone, door, glasses, parcel].map((o, i) => { o.userData.action = ['exams', 'gear', 'log', 'go', 'gear', 'parcel'][i]; return o; }) });
    // 카메라가 다가가는 자리: 방 전체 · 노트북 화면 · 일정표 · 폰
    const c = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion();
    const poseAt = (obj, dist, lift = 0) => { obj.updateMatrixWorld(true); obj.getWorldPosition(c); obj.getWorldQuaternion(q); n.set(0, 0, 1).applyQuaternion(q); const p = c.clone().addScaledVector(n, dist); p.y += lift; return { pos: p, look: c.clone() }; };
    sc.updateMatrixWorld(true);
    HUB.pickables.push(mail, tv, choco, book);
    if (HUB.bagHang) { HUB.anchors.push(['bag', new THREE.Vector3(0.56, 0.9, Z0 + 0.3)]); HUB.pickables.push(HUB.bagHang); }
    HUB.poses = { bag: { pos: new THREE.Vector3(0.556, 0.97, -0.09), look: new THREE.Vector3(0.556, 0.38, -0.345) }, tv: (() => { const p = poseAt(tvFace, 0.36, 0); p.pos.y -= 0.075; p.look.y -= 0.022; return p; })(), mail: { pos: new THREE.Vector3(-0.56, 1.1, 0.26), look: new THREE.Vector3(-0.62, 0.76, -0.02) }, laptop: poseAt(shopFace, 0.24, 0.0), board: (() => { const p = poseAt(corkFace, 0.5, 0.0); return { pos: new THREE.Vector3(p.look.x + 0.07, p.look.y + 0.015, p.look.z + 0.52), look: p.look }; })(), phone: { pos: new THREE.Vector3(0.0, 1.12, 0.22), look: new THREE.Vector3(0.05, 0.77, -0.2) }, notebook: { pos: new THREE.Vector3(-0.15, 1.12, 0.24), look: new THREE.Vector3(-0.17, 0.77, -0.08) } };
    if (window.HUB_CARVE) window.HUB_CARVE.build(HUB, sc, { X0, X1, Z0, Z1, HY, ROOM_POSE, poseAt, lamp }); // 시안 ?hubcarve=1: 고시원 방 물건을 목각 모델로 (hub-carve.js)
  }
  function drawCork(G) { // 방에서 보이는 일정표: 이번 막에서 합격한 시험과 다음 시험만
    const g = HUB.cork.g, nt = nextTierIndex(G), act = CONFIG.tiers[nt].act;
    g.fillStyle = '#c79a62'; g.fillRect(0, 0, 256, 176); g.fillStyle = '#b98a54'; for (let i = 0; i < 60; i++) g.fillRect((i * 37) % 256, (i * 23) % 176, 2, 2);
    g.fillStyle = '#fbf9f1'; g.fillRect(12, 8, 232, 160); g.fillStyle = '#d9473f'; g.fillRect(12, 8, 232, 18);
    g.fillStyle = '#ffffff'; g.font = `800 12px ${FONT}`; g.textAlign = 'left'; g.fillText(`${CONFIG.acts[act - 1]} 시험 일정표`, 20, 22);
    const list = CONFIG.tiers.map((t, i) => ({ t, i })).filter(o => o.t.act === act && o.i <= nt);
    list.slice(-8).forEach(({ t, i }, k) => {
      const y = 42 + k * 16;
      g.fillStyle = i === nt ? '#ffe9a8' : 'rgba(0,0,0,0)'; g.fillRect(14, y - 11, 228, 15);
      g.fillStyle = '#2a2838'; g.font = `${i === nt ? 800 : 700} 11px ${FONT}`; g.fillText(t.name, 20, y);
      if (G.cleared[i]) { g.textAlign = 'right'; g.fillStyle = '#2f8a3a'; g.fillText('합격', 192, y); g.textAlign = 'left'; } // [새 틀 2단계] 응시료 대신 별 셋
      if (typeof drawStars === 'function') drawStars(g, 204, y - 4, 4.6, (G.stars && G.stars[i]) || 0, (G.stars && G.stars[i]) || 0, 12);
    });
    HUB.cork.t.needsUpdate = true;
  }
  function drawShop(G) { // 방에서 보이는 노트북 화면: AI마켓, 새로 들어온 게 있으면 NEW
    const g = HUB.shop.g; g.fillStyle = '#0d1018'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#45e5ee'; g.font = `800 18px ${FONT}`; g.textAlign = 'left'; g.fillText('AI마켓', 12, 26); g.fillStyle = '#2a8f9a'; g.fillRect(12, 34, 232, 1);
    const fresh = shopNewCount();
    if (fresh) { g.fillStyle = '#ea4540'; g.fillRect(170, 10, 74, 22); g.fillStyle = '#ffffff'; g.font = `800 13px ${FONT}`; g.fillText(`NEW ${fresh}`, 180, 26); }
    g.fillStyle = '#c9f6fa'; g.font = `700 12px ${FONT}`; g.fillText('오늘의 특가 · 시험 전 총알배송', 12, 56);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#1c2230'; g.fillRect(12 + i * 80, 70, 72, 70); g.fillStyle = '#f5cc4a'; g.fillText('주문', 30 + i * 80, 130); }
    HUB.shop.t.needsUpdate = true;
  }
  function drawPhone(G) {
    const g = HUB.phoneT.g; g.fillStyle = '#10131c'; g.fillRect(0, 0, 64, 120);
    g.fillStyle = '#8fa0b8'; g.font = `700 8px ${FONT}`; g.textAlign = 'center'; g.fillText('크레딧', 32, 16);
    if (typeof drawCoin === 'function') drawCoin(g, 32, 30, 6, false); g.fillStyle = '#f5cc4a'; g.font = `800 11px ${FONT}`; g.fillText(String(Math.round(STATE.shown)), 32, 50);
    const unread = phoneUnread();
    if (unread) { g.fillStyle = '#ea4540'; g.beginPath(); g.arc(52, 10, 7, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = `800 8px ${FONT}`; g.fillText(String(Math.min(9, unread)), 52, 13); }
    g.fillStyle = '#45e5ee'; g.font = `700 7px ${FONT}`; g.fillText(fmtRun(runSecs()), 32, 64);
    g.fillStyle = '#2a2f3c'; for (let i = 0; i < 3; i++) g.fillRect(8, 76 + i * 12, 48, 8);
    HUB.phoneT.t.needsUpdate = true;
  }
  // ---------- 문에 붙인 '다음 시험' 안내문 (12-16 고른 '다'): 인쇄한 종이에 빨간 펜으로 시험 이름만 동그라미. 별은 일정표에만 ----------
  //  글꼴 둘은 시험 이름에 쓰는 글자만 남긴 것이다(assets/fonts/Memo*.woff). 없는 글자가 생기거나 글꼴을 못 받으면 그 글자는 게임 글꼴(FONT)로 나온다.
  //  줄 나눔·글씨 크기·동그라미는 글꼴을 재지 않고 글자 폭 표로 정한다: 글꼴이 늦게 와도 글씨 모양만 바뀌고 자리는 안 움직인다.
  const SIGN_W = { I: 0.242, ' ': 0.28, '·': 0.29, '(': 0.363, ')': 0.363, '-': 0.363, J: 0.363, L: 0.484, F: 0.503, S: 0.545, T: 0.545, E: 0.576, R: 0.622, C: 0.672, A: 0.727, D: 0.727, N: 0.727, U: 0.727, O: 0.787, G: 0.797, M: 0.969 };
  const signW = s => [...s].reduce((w, c) => w + (SIGN_W[c] || (c < '\u0100' ? 0.606 : 0.94)), 0); // 글씨 크기가 1 일 때의 폭 (숫자 0.606, 한글 0.94)
  let signFonts = 0; // 글꼴이 다 오면 1: 종이를 한 번 다시 그린다 (updateHub)
  if (typeof FontFace === 'function' && document.fonts) Promise.all(['MemoSerif', 'MemoSans'].map(n => new FontFace(n, `url(assets/fonts/${n}.woff)`, { weight: '800' }).load().catch(() => null)))
    .then(a => { const ok = a.filter(Boolean); ok.forEach(f => document.fonts.add(f)); if (ok.length) signFonts = 1; });
  function signRows(name) { // 길면 두 줄로, 되도록 낱말 사이에서 나눈다. 둘째 줄의 긴 괄호 영문은 셋째 줄로 (의·치의학교육입문검사(MDEET))
    if (signW(name) <= 6.1) return [name];
    let best = [name], low = Infinity;
    for (let i = 1; i < name.length; i++) {
      const a = name.slice(0, i).trim(), b = name.slice(i).trim();
      if (!a || !b || (/[A-Za-z0-9(·-]$/.test(a) && /^[A-Za-z0-9)·-]/.test(b)) || /^[·)-]/.test(b) || /[·(-]$/.test(a)) continue;
      const cost = Math.max(signW(a), signW(b)) + (b.startsWith('비행사') ? 4 : 0) + (name[i] === ' ' || name[i] === '(' || b.startsWith('입문검사') ? 0 : 1.45); // '우주비행사'는 안 쪼개고, '교육 | 입문검사'는 낱말 사이로 친다
      if (cost < low) { low = cost; best = [a, b]; }
    }
    const p = best.length > 1 && signW(best[1]) > 7 ? best[1].indexOf('(') : -1;
    return p > 0 ? [best[0], best[1].slice(0, p), best[1].slice(p)] : best;
  }
  function drawSign(G) { // 자리는 128×96 눈금으로 적고 네 배로 크게 그린다
    const g = HUB.sign.g, rows = signRows(CONFIG.tiers[nextTierIndex(G)].name), three = rows.length > 2, multi = rows.length > 1, ink = '#141c29', blue = '#214364', white = '#fffdf3', cy = 58.6;
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const line = (c, w, ...p) => { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    const print = (text, font, size, x, y, color, w, stroke) => { // 가운데가 (x, y), 폭이 w 인 인쇄 글씨. 잉크가 종이에 스민 가장자리까지
      g.save(); g.translate(x, y); g.font = `800 ${size}px ${font},${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
      const m = g.measureText(text), k = w / m.width, dy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      if (Math.abs(k - 1) > 0.01) g.scale(k, 1); g.fillStyle = g.strokeStyle = color; g.lineWidth = stroke; g.shadowColor = '#28374b90'; g.shadowBlur = 1.9; g.shadowOffsetY = 0.35;
      g.strokeText(text, 0, dy); g.fillText(text, 0, dy); g.restore();
    };
    g.setTransform(4, 0, 0, 4, 0, 0);
    // 종이 결, 파란 띠와 철 구멍 두 개
    rect(0, 0, 128, 96, white); let s = 153; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 5400; i++) rect(128 * rnd(), 96 * rnd(), 0.18 + 0.58 * rnd(), 0.28, rnd() < 0.5 ? '#92612b12' : '#fff9df42');
    rect(0, 0, 128, 21, blue); rect(0, 21.8, 128, 0.85, blue); for (const x of [6, 9]) rect(x, 5, 1.2, 11, '#ffebc8');
    print('다음 시험', 'MemoSerif', 13, 44, 10.7, white, 53, 0.25);
    // 접힌 자국: 글씨보다 먼저 깔아 검은 글자를 끊지 않게 한다
    const fold = g.createLinearGradient(42, 0, 71, 0); for (const [x, c] of [[0, '#764b2300'], [0.45, '#794e2011'], [0.48, '#69431a29'], [0.515, '#ffffff39'], [1, '#ffffff00']]) fold.addColorStop(x, c);
    rect(0, 0, 128, 96, fold); rect(0, 94.8, 128, 1.2, '#77492744');
    line('#74471738', 0.4, [0, 68], [58, 69], [127, 68.5]); line('#ffffff88', 0.65, [0, 68.8], [58, 69.7], [127, 69.1]);
    // 시험 이름: 띠 아래 가운데에 한 줄에서 세 줄
    const size = three ? 15.9 : Math.max(16, Math.min(110 / Math.max(...rows.map(signW)), multi ? 19.6 : 26.6)), gap = three ? 17.95 : size + 3.6, wide = rows.map(t => Math.min(three ? 93 : 100, signW(t) * size));
    rows.forEach((t, i) => print(t, 'MemoSans', size, 64, cy + (i - (rows.length - 1) / 2) * gap, ink, wide[i], 0.17));
    // 빨간 펜: 두 번 돌린 동그라미와 밑줄. 줄이 많을수록 네모에 가깝게 돌아 첫 글자와 끝 글자를 안 지난다
    const rx = Math.min(59, Math.max(...wide) * 0.5 + 12.1), ry = three ? 30.85 : multi ? 29.2 : 24.9, bow = (v, p) => Math.sign(v) * Math.abs(v) ** p;
    g.save(); g.translate(63.15, cy); g.rotate(-0.017); g.lineCap = 'round'; g.strokeStyle = '#c22e1acb';
    for (const [from, to, p, off, w] of [[-1.32, 5.58, three ? 0.42 : multi ? 0.55 : 0.78, 0.25, 1.62], [3.45, 5.73, three ? 0.45 : multi ? 0.58 : 0.81, -0.85, 0.74]]) {
      g.beginPath(); g.lineWidth = w;
      for (let a = from; a < to; a += 0.032) { const q = three && Math.sin(a) > 0 ? 0.64 : p; // 세 줄일 때 아래쪽은 일찍 굽혀 말린 귀에 안 가린다
        g.lineTo(rx * bow(Math.cos(a), q) + 0.65 * Math.sin(3 * a) + off + 1.15 * Math.cos(2 * a), ry * bow(Math.sin(a), q) + 0.55 * Math.cos(4 * a) + off - 0.7 * a / 6); }
      g.stroke();
    }
    g.beginPath(); g.moveTo(-rx * 0.68, ry - 4.5); g.quadraticCurveTo(-rx * 0.2, ry + 4.9, rx * 0.68, ry - (three ? 3.3 : 4)); g.lineWidth = 0.89; g.stroke(); g.restore();
    HUB.sign.t.needsUpdate = true;
  }
  function updateHub(G, now, hover, hv) {
    const sigs = HUB.sigs, examSig = G.unlocked + '|' + G.cleared.join() + '|' + nextTierIndex(G) + '|' + (G.stars || []).join();
    if (sigs.cork !== examSig) { sigs.cork = examSig; drawCork(G); }
    const signSig = nextTierIndex(G) + '|' + signFonts; if (sigs.sign !== signSig) { sigs.sign = signSig; drawSign(G); }
    const shopSig = shopNewCount(); if (sigs.shop !== shopSig) { sigs.shop = shopSig; drawShop(G); }
    if (now - (sigs.phoneT || -9) > 0.25) { sigs.phoneT = now; drawPhone(G); }
    const act = CONFIG.tiers[nextTierIndex(G)].act;
    if (HUB.builtAct !== act && !new URLSearchParams(location.search).get('hub')) { HUB.scene = null; buildHub(); return; } // 구간이 바뀌면 방을 새로 짓는다 (이사)
    if (HUB.act !== act && !HUB.themed) { HUB.act = act; HUB.winMat.map = windowTex(act); HUB.winMat.needsUpdate = true; HUB.wallM.color.setHex(act === 3 ? 0xb8a8d8 : act === 2 ? 0xc8d4e0 : 0xffffff); }
    const g = G.gear, hid = (hv && hv.hidden) || {};
    for (const id in HUB.gear) { const lv = id === 'model' ? g.model : g[id]; HUB.gear[id].visible = lv > 0 && !hid[id]; }
    HUB.bots.forEach((b, i) => { b.visible = i < g.bot && !hid.bot; b.position.y = 1.475 + (i < g.bot ? Math.abs(Math.sin(now * 3 + i)) * 0.006 : 0); });
    HUB.lensM.color.setHex(g.stealth ? 0x8a6cd6 : [0xbfe8ff, 0x9fe0ff, 0x7fd6ff, 0x5fe0e8, 0x45e5ee][Math.min(4, Math.floor(g.lens / 2))]);
    HUB.mail.visible = !!(hv && hv.mail);
    { const u = hv && hv.chocoT != null ? clamp((now - hv.chocoT) / 1.3, 0, 1) : 1, lift = Math.sin(u * Math.PI); HUB.choco.visible = !!(hv && hv.choco); HUB.choco.position.y = 0.762 + lift * 0.09; HUB.choco.rotation.z = lift * 0.35; }
    { const lm = typeof BOON !== 'undefined' ? BOON.lampMax() : 3; HUB.tvLamps.forEach((m, i) => { if (m.lampMesh) m.lampMesh.visible = i < lm; }); } // [5단계 ②] 뒷거래 계약: 칸 2
    HUB.tvLamps.forEach((m, i) => m.color.setHex(i < (G.lamps || 0) ? (i === G.lamps - 1 && hv && hv.tvNew && Math.floor(now * 3) % 2 ? 0xff9a8a : 0xff3b30) : 0x3a1a1c)); HUB.tvT.t.needsUpdate = true;
    const pc = hv && hv.parcel;
    HUB.parcel.visible = !!pc;
    if (pc) { const k = pc.phase === 'open' ? clamp(pc.t / 0.5, 0, 1) : 0, drop = pc.phase === 'arrive' ? clamp(1 - pc.t / 0.35, 0, 1) : 0; HUB.lidA.rotation.x = -k * 2.0; HUB.lidB.rotation.x = k * 2.0; HUB.parcel.position.y = 0.94 + drop * 0.4; }
    for (const key in HUB.hot) for (const m of HUB.hot[key]) if (m.emissive) m.emissive.setHex(key === hover ? 0x3a3424 : 0x000000);
    if (HUB.carve) window.HUB_CARVE.update(HUB, G, now, hover, hv);
  }
  const ROOM_POSE = { pos: new THREE.Vector3(-0.3, 1.2, 0.66), yaw: -0.12, pitch: -0.1, fov: 60 }; // 선반 위 TV와 빨간 등까지 한 화면에
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _look = new THREE.Object3D();
  function renderHub(G, now, hover, hv) {
    if (!W.ok) return;
    buildHub();
    const wantMap = hv && hv.view === 'laptop' ? HUB.screenT.t : HUB.shop.t; // 다가가면 진짜 화면, 멀리서는 작은 그림
    if (HUB.shopFace.material.map !== wantMap) { HUB.shopFace.material.map = wantMap; HUB.shopFace.material.needsUpdate = true; }
    if (hv && hv.view === 'laptop') HUB.screenT.t.needsUpdate = true;
    HUB.boardFace.visible = !!(hv && hv.view === 'board'); if (HUB.boardFace.visible) HUB.boardT.t.needsUpdate = true; // 일정표도 다가가면 벽의 판 위에 진짜 내용을 그린다
    updateHub(G, now, hover, hv);
    const c = HUB.cam, z = hv ? ease(clamp(hv.zoom, 0, 1)) : 0, target = hv && HUB.poses[hv.view];
    const roomYaw = ROOM_POSE.yaw + Math.sin(now * 0.3) * 0.01, roomPitch = ROOM_POSE.pitch + Math.sin(now * 0.45) * 0.006;
    _e.set(roomPitch, roomYaw, 0, 'YXZ'); _qa.setFromEuler(_e);
    if (target && z > 0) {
      _look.position.copy(target.pos); _look.lookAt(target.look); _qb.copy(_look.quaternion);
      // Object3D.lookAt는 +z가 대상을 향하게 돌리므로 카메라(-z가 앞)는 반 바퀴 돌린다
      _qb.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      c.position.copy(ROOM_POSE.pos).lerp(target.pos, z); c.quaternion.copy(_qa).slerp(_qb, z);
      const fov = lerp(ROOM_POSE.fov, hv.view === 'phone' ? 55 : 50, z); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
    } else {
      c.position.copy(ROOM_POSE.pos); c.quaternion.copy(_qa);
      if (c.fov !== ROOM_POSE.fov) { c.fov = ROOM_POSE.fov; c.updateProjectionMatrix(); }
    }
    c.updateMatrixWorld();
    const ph = !!(hv && hv.view === 'phone'); HUB.held.visible = ph; HUB.phone.visible = !ph; // 폰: 책상의 폰을 집어 눈앞에 든다
    if (ph) { HUB.heldT.t.needsUpdate = true; _qb.setFromEuler(_e.set(-0.08, 0.07, 0.015, 'YXZ')); HUB.held.quaternion.copy(c.quaternion).multiply(_qb); _p.set(0.003, 0.004 - (1 - z) * 0.22, -0.167).applyQuaternion(c.quaternion); HUB.held.position.copy(c.position).add(_p); HUB.held.updateMatrixWorld(true); }
    const nb = !!(hv && hv.view === 'notebook'); HUB.heldBook.visible = nb; HUB.book.visible = !nb; // 노트: 책상의 노트를 집어 펼쳐 든다
    if (nb) { HUB.bookT.t.needsUpdate = true; _qb.setFromEuler(_e.set(-0.05, 0, 0, 'YXZ')); HUB.heldBook.quaternion.copy(c.quaternion).multiply(_qb); _p.set(0, 0.002 - (1 - z) * 0.24, -0.2).applyQuaternion(c.quaternion); HUB.heldBook.position.copy(c.position).add(_p); HUB.heldBook.updateMatrixWorld(true); }
    const ml = !!(hv && hv.view === 'mail'); HUB.heldMail.visible = ml; if (ml) { HUB.mail.visible = false; _qb.setFromEuler(_e.set(-0.1, -0.06, -0.035, 'YXZ')); HUB.heldMail.quaternion.copy(c.quaternion).multiply(_qb); _p.set(0, 0.002 - (1 - z) * 0.24, -0.19).applyQuaternion(c.quaternion); HUB.heldMail.position.copy(c.position).add(_p); HUB.heldMail.updateMatrixWorld(true); }
    draw(HUB.scene, c, now);
  }
  function renderTitle(G, now) { // 밤의 고시원: 책상 위 AI 안경을 천천히 비춘다
    if (!W.ok) return;
    buildHub(); updateHub(G, now, null, null);
    const c = HUB.cam; c.position.set(0.05 + Math.sin(now * 0.2) * 0.06, 1.0, 0.05); c.rotation.set(-0.3, 0.2 + Math.sin(now * 0.2) * 0.05, 0, 'YXZ');
    if (c.fov !== 50) { c.fov = 50; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    draw(HUB.scene, c, now, 1.3);
  }
  const _p = new THREE.Vector3();
  function hubLabels() { // 물건 이름표 위치 (640x360 좌표)
    if (!W.ok || !HUB.scene) return [];
    return HUB.anchors.map(([action, v]) => { _p.copy(v).project(HUB.cam); return { action, x: (_p.x + 1) / 2 * RW, y: (1 - _p.y) / 2 * RH, show: _p.z < 1 && (action !== 'parcel' || HUB.parcel.visible) && (action !== 'mail' || HUB.mail.visible) }; });
  }
  function hubRect(view) { // 다가간 노트북 화면·일정표가 화면에서 차지하는 사각형 (640x360 좌표)
    if (!W.ok || !HUB.scene) return null;
    const face = view === 'laptop' ? HUB.shopFace : view === 'board' ? HUB.boardFace : view === 'phone' ? HUB.heldFace : view === 'notebook' ? HUB.bookFace : view === 'mail' ? HUB.mailFace : view === 'tv' ? HUB.tvFace : null; if (!face) return null;
    const w = face.geometry.parameters.width / 2, h = face.geometry.parameters.height / 2;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [px, py] of [[-w, -h], [w, -h], [w, h], [-w, h]]) { _p.set(px, py, 0); face.localToWorld(_p); _p.project(HUB.cam); const sx = (_p.x + 1) / 2 * RW, sy = (1 - _p.y) / 2 * RH; x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function moleRect() { // 앞자리 비밀 감독관이 화면에서 차지하는 자리 (640x360 좌표)
    if (!W.ok || !MOLE || !MOLE.obj || !EX.cam || MOLE.sc !== EX.scene) return null; _p.setFromMatrixPosition(MOLE.obj.matrixWorld); const bx = _p.x, bz = _p.z;
    _p.set(bx, 0.6, bz); _p.project(EX.cam); if (_p.z > 1 || Math.abs(_p.x) > 1.2) return null; const x = (_p.x + 1) / 2 * RW, y1 = (1 - _p.y) / 2 * RH;
    _p.set(bx, 1.32, bz); _p.project(EX.cam); const y0 = (1 - _p.y) / 2 * RH, h = y1 - y0; if (h <= 0) return null; return { x: x - h * 0.32, y: y0, w: h * 0.64, h }; }
  function moleSeatRect() { // 시안(?mole2=1): 앞자리 의자 + 앉은 몸 아래쪽이 화면에서 차지하는 자리 (640x360). 화면 밖으로 나간 부분은 잘라서, 보이는 데가 없으면 null
    if (!W.ok || !MOLE || !MOLE.seat || !EX.cam || MOLE.sc !== EX.scene) return null; const sp = { x: MOLE.seat.userData.x0 != null ? MOLE.seat.userData.x0 : MOLE.seat.position.x, z: MOLE.seat.position.z }; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; // 떨려도 HUD는 가만히: 의자가 쉬는 자리 기준
    let cut = false; const add = (x, y, z) => { _p.set(x, y, z); _p.project(EX.cam); if (_p.z > 1) return; const sx = (_p.x + 1) * 320, sy = (1 - _p.y) * 180; if (sy < -24) { cut = true; return; } n++; x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); }; // 화면 위로 한참 나간 점(시험지를 볼 때의 몸)은 폭에 넣지 않는다
    for (const dx of [-0.17, 0.17]) { for (const yy of [0.05, 0.59]) add(sp.x + dx, yy, sp.z + 0.14); add(sp.x + dx, 0.59, sp.z + 0.3); } // 의자: 다리 아래 · 방석 (뒤쪽 절반)
    const o = MOLE.obj.position, ox = MOLE.x0 != null ? MOLE.x0 : o.x; for (const dx of [-0.19, 0.19]) for (const yy of [0.62, 1.3]) add(ox + dx, yy, o.z); // 앉은 몸 (역시 쉬는 자리 기준)
    if (!n) return null; if (cut) y0 = Math.min(y0, 0); if (EX.my && EX.layout === 'room') { _p.set(sp.x, 0.741, EX.my.z - 0.28); _p.project(EX.cam); if (_p.z <= 1) y1 = Math.min(y1, (1 - _p.y) * 180); } // 내 책상에 가려지는 아래쪽은 뺀다
    const cx0 = Math.max(0, x0), cy0 = Math.max(0, y0), cx1 = Math.min(640, x1), cy1 = Math.min(360, y1); if (cx1 - cx0 < 8 || cy1 - cy0 < 8) return null;
    return { x: cx0, y: cy0, w: cx1 - cx0, h: cy1 - cy0, cut: cut || y0 < 0 }; }
  const _pj = new THREE.Vector3();
  function projEx(x, y, z) { if (!W.ok || !EX.cam) return null; _pj.set(x, y, z).project(EX.cam); if (_pj.z > 1) return null; return [(_pj.x + 1) * 320, (1 - _pj.y) * 180]; } // 시험장 카메라로 본 점의 화면 자리 (640x360). 카메라 뒤면 null
  function exEye() { return W.ok && EX.cam ? EX.eye || null : null; } // 시험장에서 내 눈 자리
  function staffRects(cam) { // 시험장의 감독관들이 화면에서 차지하는 자리 (640x360 좌표). 군용 렌즈의 표적 표시에 쓴다 · cam: 다른 카메라로 볼 때 ([12-15] 스캔 갈래 사이드미러)
    const out = []; if (!W.ok || !EX.staff || !EX.cam) return out; const CM = cam || EX.cam;
    EX.staff.forEach((m, i) => { if (!m || !m.root || !m.root.visible) return;
      _p.setFromMatrixPosition(m.root.matrixWorld); const fy = _p.y; _p.project(CM); if (_p.z > 1 || Math.abs(_p.x) > 1.3) return; const x = (_p.x + 1) / 2 * RW, y1 = (1 - _p.y) / 2 * RH;
      _p.setFromMatrixPosition(m.root.matrixWorld); _p.y = fy + 1.72; _p.project(CM); const y0 = (1 - _p.y) / 2 * RH, h = y1 - y0; if (h <= 0) return;
      out.push({ i, x: x - h * 0.19, y: y0, w: h * 0.38, h }); });
    return out;
  }
  function staffHead(i) { // [t115] 말풍선: 그 감독관 머리가 화면(640x360)에서 어디인가. 목각이면 머리뼈, 아니면 몸 높이로 어림. 안 보이면 null
    if (!W.ok || !EX.staff || !EX.cam) return null; const m = EX.staff[i]; if (!m || !m.root || !m.root.visible) return null;
    const pj = (x, y, z) => { _p.set(x, y, z).project(EX.cam); return _p.z > 1 ? null : [(_p.x + 1) * 320, (1 - _p.y) * 180]; };
    let g = null; m.root.traverse(o => { if (!g && o.visible && o.userData && o.userData.D && o.userData.B && o.userData.D.J && o.userData.D.J.Head != null) g = o; });
    if (g) { const v = new THREE.Vector3().setFromMatrixPosition(g.userData.B[g.userData.D.J.Head].matrixWorld), c = pj(v.x, v.y + 0.06, v.z), ch = pj(v.x, v.y - 0.16, v.z), tp = pj(v.x, v.y + 0.30, v.z);
      return c && ch && tp ? { x: c[0], y: c[1], chin: ch[1], top: tp[1], hw: Math.max(6, (ch[1] - tp[1]) * 0.5) } : null; }
    _p.setFromMatrixPosition(m.root.matrixWorld); const fy = _p.y, f = pj(_p.x, fy, _p.z); _p.setFromMatrixPosition(m.root.matrixWorld); const t = pj(_p.x, fy + 1.72, _p.z); if (!f || !t) return null;
    const h = f[1] - t[1]; if (h <= 0) return null; return { x: f[0], y: t[1] + h * 0.06, chin: t[1] + h * 0.17, top: t[1], hw: Math.max(6, h * 0.38 * 0.22) };
  }
  function mailTex() { buildHub(); return HUB.mailT; }
  function tvTex() { buildHub(); return HUB.tvT; }
  function laptopCanvas() { buildHub(); return HUB.screenT.c; }
  function surfaceCanvas(view) { buildHub(); return (view === 'board' ? HUB.boardT : view === 'phone' ? HUB.heldT : view === 'notebook' ? HUB.bookT : HUB.screenT).c; }
  function hubUV(x, y, view) { // 화면에서 누른 자리 → 노트북 화면 위의 위치(0~1), 화면 밖이면 null
    if (!W.ok || !HUB.scene) return null;
    ndc.set(x / RW * 2 - 1, -(y / RH * 2 - 1)); ray.setFromCamera(ndc, HUB.cam);
    const hit = ray.intersectObject(view === 'board' ? HUB.boardFace : view === 'phone' ? HUB.heldFace : view === 'notebook' ? HUB.bookFace : HUB.shopFace)[0]; return hit && hit.uv ? [hit.uv.x, 1 - hit.uv.y] : null;
  }
  function pickHub(x, y) {
    if (!W.ok || !HUB.scene) return null;
    ndc.set(x / RW * 2 - 1, -(y / RH * 2 - 1)); ray.setFromCamera(ndc, HUB.cam);
    const hit = ray.intersectObjects(HUB.pickables.filter(o => o.visible), true)[0]; if (!hit) return null;
    let o = hit.object; while (o && !o.userData.action) o = o.parent;
    return o ? o.userData.action : null;
  }

  // ---------- 엔딩: 처음으로 보이는 내 모습. AI 장비에 뒤덮여 있다 ----------
  const END = { scene: null };
  function modelMesh(name) { // assets/의 생성 모델(정점·UV·면 base64)을 메시로. 없으면 null
    const d = window.MODELS && window.MODELS[name]; if (!d) return null;
    const bin = b64 => { const s2 = atob(b64), a = new Uint8Array(s2.length); for (let i = 0; i < s2.length; i++) a[i] = s2.charCodeAt(i); return a.buffer; };
    const m = psx(new THREE.MeshLambertMaterial({ color: d.tex ? 0xffffff : 0x8a93a8, flatShading: !d.tex }));
    if (d.tex) { const img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; m.map = t; m.needsUpdate = true; }; img.src = d.tex; }
    const one = p => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin(p.pos)), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin(p.uv)), 2));
      g.setIndex(new THREE.BufferAttribute(p.wide ? new Uint32Array(bin(p.idx)) : new Uint16Array(bin(p.idx)), 1));
      g.computeVertexNormals();
      return new THREE.Mesh(g, m);
    };
    if (!d.parts) return one(d);
    const root = new THREE.Group(); root.userData.arms = []; // 부품으로 나뉜 모델: 팔은 회전 중심에 놓아 따로 움직인다
    for (const p of d.parts) { const me = one(p); me.position.fromArray(p.pivot); root.add(me); if (p.name !== 'body') root.userData.arms.push(me); }
    return root;
  }
  function buildEnding() {
    if (END.scene) return;
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x05050a); sc.fog = new THREE.Fog(0x05050a, 3, 9);
    sc.add(new THREE.AmbientLight(0x8890c0, 0.5));
    const key = new THREE.SpotLight(0xdfe8ff, 30, 9, 0.5, 0.6, 1.2); key.position.set(0.6, 3.6, 2.2); key.target.position.set(0, 1.2, 0); sc.add(key); sc.add(key.target);
    const rim = new THREE.PointLight(0x45e5ee, 3, 4, 1.5); rim.position.set(-1.2, 1.6, -0.8); sc.add(rim);
    const B = batch(); B.box(8, 0.02, 8, 0x14141c, 0, -0.01, 0); sc.add(B.mesh());
    const me = makeHuman({ top: 0x3f5285, sleeve: 0x3f5285, leg: 0x2b2f3d, shirt: 0x3f5285, hair: 'spiky', hairC: 0x1f1a1c, hood: true, skin: 0xd9a57c });
    me.root.rotation.y = 0; me.cone.visible = false; sc.add(me.root);
    const M = 0x2a2c34, W2 = 0x15151a, glow = c => glowMat(c), leds = [];
    const led = (p, w, h, d, c, x, y, z) => { const m = glow(c); bx(p, w, h, d, c, x, y, z, m); leds.push(m); return m; };
    const H = me.head, Bd = me.body;
    // 머리: 겹겹이 쌓인 안경과 렌즈, 이마의 세 번째 눈, 두개골 임플란트, 안테나, 귀의 이어폰 다발
    for (let i = 0; i < 3; i++) { for (const sx of [-1, 1]) { bx(H, 0.085, 0.06, 0.012, W2, sx * 0.05, 0.02, 0.112 + i * 0.03); led(H, 0.07, 0.045, 0.006, i === 2 ? 0x45e5ee : 0x2a8f9a, sx * 0.05, 0.02, 0.12 + i * 0.03); } bx(H, 0.02, 0.01, 0.01, W2, 0, 0.03, 0.112 + i * 0.03); }
    for (const sx of [-1, 1]) { bx(H, 0.04, 0.04, 0.09, M, sx * 0.05, 0.02, 0.24); led(H, 0.03, 0.03, 0.006, 0xff3048, sx * 0.05, 0.02, 0.288); } // 망원 렌즈
    bx(H, 0.05, 0.05, 0.03, M, 0, 0.1, 0.11); led(H, 0.03, 0.03, 0.006, 0x7ad06a, 0, 0.1, 0.128);
    bx(H, 0.16, 0.06, 0.16, M, 0, 0.16, -0.02); for (let i = 0; i < 4; i++) led(H, 0.012, 0.012, 0.012, i % 2 ? 0x45e5ee : 0xf5cc4a, -0.05 + i * 0.033, 0.195, 0.05);
    for (const [ax, ah] of [[-0.06, 0.22], [0.02, 0.3], [0.07, 0.16]]) { bx(H, 0.008, ah, 0.008, 0x8a8f99, ax, 0.19 + ah / 2, -0.04); led(H, 0.02, 0.02, 0.02, 0xff3048, ax, 0.2 + ah, -0.04); }
    for (const sx of [-1, 1]) { bx(H, 0.03, 0.07, 0.05, 0xf2f2f4, sx * 0.115, -0.01, 0); bx(H, 0.02, 0.04, 0.03, 0xf2f2f4, sx * 0.13, -0.06, 0.01); bx(H, 0.006, 0.3, 0.006, W2, sx * 0.12, -0.2, -0.02); }
    bx(H, 0.006, 0.006, 0.2, W2, 0.06, 0.12, -0.1); bx(H, 0.006, 0.006, 0.2, W2, -0.05, 0.14, -0.1);
    // 몸통: 단추마다 카메라, 가슴의 액정, 등에 진 배터리와 서버, 전선
    for (let i = 0; i < 5; i++) { bx(Bd, 0.03, 0.03, 0.02, W2, 0, 1.36 - i * 0.11, 0.118); led(Bd, 0.014, 0.014, 0.006, 0xff3048, 0, 1.36 - i * 0.11, 0.13); }
    bx(Bd, 0.14, 0.1, 0.02, W2, -0.1, 1.2, 0.118); led(Bd, 0.12, 0.08, 0.006, 0x0c3a1c, -0.1, 1.2, 0.13); led(Bd, 0.08, 0.012, 0.007, 0x7dff9a, -0.1, 1.21, 0.134);
    bx(Bd, 0.36, 0.5, 0.18, M, 0, 1.15, -0.2); for (let i = 0; i < 5; i++) led(Bd, 0.3, 0.012, 0.006, i % 2 ? 0x45e5ee : 0x62d84a, 0, 0.98 + i * 0.09, -0.293);
    bx(Bd, 0.008, 0.5, 0.008, 0xb8362e, 0.12, 1.5, -0.14); bx(Bd, 0.008, 0.5, 0.008, 0xf5cc4a, -0.1, 1.5, -0.15); bx(Bd, 0.008, 0.4, 0.008, 0x45e5ee, 0.02, 1.5, -0.16);
    bx(Bd, 0.14, 0.1, 0.2, 0xd4d6de, 0.27, 1.5, 0); bx(Bd, 0.08, 0.08, 0.02, W2, 0.27, 1.5, 0.11); led(Bd, 0.03, 0.03, 0.006, 0xff3048, 0.3, 1.53, 0.124); // 어깨 위 CCTV
    bx(Bd, 0.1, 0.18, 0.02, W2, 0.1, 0.62, 0.08); led(Bd, 0.08, 0.15, 0.006, 0x1c4a8a, 0.1, 0.62, 0.092); // 허벅지 폰
    // 팔: 손목부터 줄줄이 찬 시계와 소매 액정
    for (const [i, arm] of me.arms.entries()) { for (let j = 0; j < 4; j++) { bx(arm, 0.1, 0.035, 0.12, 0x20303a, 0, -0.5 + j * 0.09, 0); led(arm, 0.05, 0.025, 0.006, [0x45e5ee, 0x7dff9a, 0xf5cc4a, 0xff3048][(j + i) % 4], 0, -0.5 + j * 0.09, 0.062); } bx(arm, 0.006, 0.3, 0.006, W2, 0.05, -0.2, 0.03); }
    me.arms[0].rotation.set(0, 0, 0.12); me.arms[1].rotation.set(0, 0, -0.12);
    // 등에서 뻗어 나온 기계 팔 넷: 폰, 액정, 카메라, 시험지를 들고 있다
    const mech = [];
    for (const [sx, sy, hold] of [[-1, 1.5, 'phone'], [1, 1.5, 'cam'], [-1, 1.15, 'lcd'], [1, 1.15, 'paper']]) {
      const a = pivot(Bd, sx * 0.16, sy, -0.2); a.rotation.set(0.5, 0, sx * -(sy > 1.3 ? 1.9 : 1.2));
      bx(a, 0.035, 0.42, 0.035, 0x6c7590, 0, -0.21, 0); bx(a, 0.05, 0.05, 0.05, 0x9aa3b8, 0, -0.42, 0);
      const f = pivot(a, 0, -0.42, 0); f.rotation.set(-1.3, 0, sx * 0.5); bx(f, 0.03, 0.36, 0.03, 0x6c7590, 0, -0.18, 0);
      if (hold === 'phone') { bx(f, 0.09, 0.16, 0.012, W2, 0, -0.42, 0.02); led(f, 0.075, 0.14, 0.004, 0x1c4a8a, 0, -0.42, 0.028); }
      else if (hold === 'cam') { bx(f, 0.1, 0.08, 0.08, 0xd4d6de, 0, -0.4, 0.02); led(f, 0.04, 0.04, 0.006, 0xff3048, 0, -0.4, 0.064); }
      else if (hold === 'lcd') { bx(f, 0.16, 0.11, 0.012, W2, 0, -0.42, 0.02); led(f, 0.14, 0.09, 0.004, 0x0c3a1c, 0, -0.42, 0.028); led(f, 0.09, 0.012, 0.005, 0x7dff9a, 0, -0.41, 0.03); }
      else bx(f, 0.16, 0.22, 0.004, 0xf6f2e6, 0, -0.44, 0.02);
      mech.push({ a, f, sx });
    }
    END.mech = mech;
    // 더 기괴하게: 얼굴을 뒤덮은 렌즈 다발, 입을 막은 스피커, 목의 고정대, 굽은 등뼈 안테나, 바닥까지 늘어진 전선
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const lx = -0.09 + c * 0.06 + (r % 2) * 0.02, ly = -0.06 + r * 0.055, d = 0.03 + ((r * 5 + c * 3) % 4) * 0.025;
      bx(H, 0.045, 0.045, d, M, lx, ly, 0.2 + d / 2); led(H, 0.03, 0.03, 0.006, [0xff3048, 0x45e5ee, 0x7ad06a, 0xf5cc4a][(r + c) % 4], lx, ly, 0.2 + d + 0.004); }
    bx(H, 0.14, 0.07, 0.05, W2, 0, -0.1, 0.13); for (let i = 0; i < 4; i++) bx(H, 0.1, 0.006, 0.006, 0x8a8f99, 0, -0.125 + i * 0.016, 0.158);
    bx(Bd, 0.2, 0.08, 0.2, 0x8a8f99, 0, 1.46, 0); for (const sx of [-1, 1]) bx(Bd, 0.02, 0.2, 0.02, 0x8a8f99, sx * 0.09, 1.55, -0.08);
    for (let i = 0; i < 6; i++) { bx(Bd, 0.05, 0.05, 0.06, M, 0, 0.85 + i * 0.11, -0.31); bx(Bd, 0.006, 0.12 + (i % 3) * 0.08, 0.006, 0x8a8f99, 0, 0.9 + i * 0.11, -0.4); led(Bd, 0.018, 0.018, 0.018, 0xff3048, 0, 0.97 + i * 0.11 + (i % 3) * 0.04, -0.4); }
    const wires = batch(), wc = [0xb8362e, 0xf5cc4a, 0x45e5ee, 0x15151a, 0x62d84a];
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r0 = 0.18, r1 = 0.7 + (i % 4) * 0.35, x0 = Math.cos(a) * r0, z0 = -0.2 + Math.sin(a) * r0 * 0.5, x1 = Math.cos(a) * r1, z1 = Math.sin(a) * r1;
      wires.box(0.012, 0.95, 0.012, wc[i % 5], x0, 0.48, z0 - 0.08); const len = Math.hypot(x1 - x0, z1 - z0); wires.box(len, 0.012, 0.012, wc[i % 5], (x0 + x1) / 2, 0.012, (z0 + z1) / 2 - 0.08, 0, -Math.atan2(z1 - z0, x1 - x0), 0); }
    sc.add(wires.mesh());
    for (const lg of me.legs) { bx(lg, 0.09, 0.16, 0.012, W2, 0, -0.3, 0.08); led(lg, 0.075, 0.13, 0.004, 0x1c4a8a, 0, -0.3, 0.088); bx(lg, 0.14, 0.04, 0.16, M, 0, -0.6, 0); led(lg, 0.02, 0.02, 0.006, 0x62d84a, 0.04, -0.6, 0.082); }
    me.body.rotation.x = 0.16; me.head.position.z += 0.05; // 굽은 등, 앞으로 빠진 목
    for (const [sx, sy] of [[-1, 0.85], [1, 0.85]]) { const a = pivot(Bd, sx * 0.14, sy, -0.24); a.rotation.set(0.9, 0, sx * -0.9); bx(a, 0.03, 0.5, 0.03, 0x6c7590, 0, -0.25, 0); const f = pivot(a, 0, -0.5, 0); f.rotation.set(-1.6, 0, 0); bx(f, 0.025, 0.4, 0.025, 0x6c7590, 0, -0.2, 0); bx(f, 0.06, 0.05, 0.05, 0x15151a, 0, -0.42, 0); led(f, 0.03, 0.03, 0.006, 0xff3048, 0, -0.42, 0.03); mech.push({ a, f, sx }); }
    const pick = new URLSearchParams(location.search).get('me') || CONFIG.ending_model, alt = pick && pick !== 'box' ? modelMesh(pick) : null;
    if (alt) { me.root.visible = false; alt.scale.setScalar(1.85); alt.rotation.y = 0; sc.add(alt); END.alt = alt; } // 생성 모델로 바꿔 끼운다 (전선은 그대로 바닥에)
    const cam = new THREE.PerspectiveCamera(40, RW / RH, 0.05, 30);
    Object.assign(END, { scene: sc, cam, me, leds, rim });
    END.mech = END.mech || [];
  }
  // 엔딩 앞 장면들: CCTV에 찍힌 세상. 모두가 그렇게 합격했다
  const TAB = {};
  function addGlasses(m, col) { for (const sx of [-1, 1]) { bx(m.head, 0.075, 0.05, 0.012, 0x15151a, sx * 0.05, 0.02, 0.112); bx(m.head, 0.06, 0.036, 0.006, 0, sx * 0.05, 0.02, 0.12, glowMat(col || 0x45e5ee)); } bx(m.head, 0.02, 0.008, 0.01, 0x15151a, 0, 0.03, 0.112); m.cone.visible = false; }
  function buildTableau(kind) {
    if (TAB[kind]) return TAB[kind];
    const sc = new THREE.Scene(), B = batch(), bg = { doctor: 0x9ab0b4, court: 0x4a3a2c, school: 0xb8ad96 }[kind];
    sc.background = new THREE.Color(bg); sc.fog = new THREE.Fog(bg, 5, 14);
    sc.add(new THREE.AmbientLight(0xffffff, 1.0)); sc.add(new THREE.HemisphereLight(0xffffff, 0x3a3a40, 1.0)); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-3, 6, 4); sc.add(sun);
    const put = (look, x, z, yaw, seated) => { const m = makeHuman(look); m.root.position.set(x, seated ? -0.4 : 0, z); m.root.rotation.y = yaw; if (seated) { m.legs[0].rotation.x = -1.4; m.legs[1].rotation.x = -1.4; } sc.add(m.root); return m; };
    const people = [];
    if (kind === 'doctor') { // 진료실: 안경 쓴 의사가 환자 앞에서 허공만 본다
      B.box(8, 0.02, 8, 0xc8d4d4, 0, -0.01, 0); B.box(8, 3, 0.1, 0xdfe8e8, 0, 1.5, -2.2); B.box(0.1, 3, 8, 0xdfe8e8, -3, 1.5, 0);
      B.box(1.9, 0.5, 0.8, 0xf4f4f0, 0.3, 0.55, 0); B.box(1.9, 0.08, 0.8, 0x8a9aa0, 0.3, 0.3, 0); for (const lx of [-0.5, 1.1]) B.box(0.06, 0.3, 0.7, 0x8a9aa0, lx, 0.15, 0);
      B.box(0.5, 0.26, 0.5, 0xd9a57c, -0.4, 0.92, 0); B.box(1.2, 0.2, 0.6, 0x9ad0e0, 0.5, 0.86, 0); // 누운 환자
      B.box(0.06, 1.7, 0.06, 0x8a8f99, 1.5, 0.85, -0.5); B.box(0.2, 0.3, 0.06, 0xe8f0f8, 1.5, 1.6, -0.5); B.box(0.5, 0.4, 0.3, 0x2a2c34, -1.6, 1.0, -1.6); B.box(0.4, 0.3, 0.02, 0x62d84a, -1.6, 1.0, -1.44);
      const d = put({ top: 0xf4f4f0, sleeve: 0xf0f0ec, leg: 0x3a4a62, shirt: 0x9ad0e0, hair: 'buzz', hairC: 0x2a2420, robe: true }, 0.3, -0.75, 0, false); addGlasses(d, 0xff3048); d.arms[1].rotation.set(-1.2, 0, -0.2); people.push(d);
      const n = put({ top: 0x9ad0e0, sleeve: 0x9ad0e0, leg: 0x9ad0e0, shirt: 0x9ad0e0, hair: 'bun', hairC: 0x3a2418 }, 1.4, 0.3, -1.2, false); addGlasses(n); people.push(n);
    } else if (kind === 'court') { // 법정: 변호사도 판사도 안경만 본다
      B.box(9, 0.02, 9, 0x6e4b33, 0, -0.01, 0); B.box(9, 3.4, 0.1, 0x5a3a24, 0, 1.7, -3); B.box(3.2, 1.3, 0.7, 0x4a3020, 0, 0.65, -2.2); B.box(3.4, 0.08, 0.8, 0x3a2418, 0, 1.32, -2.2);
      const j = put(STAFF_LOOK.don, 0, -2.7, 0, false); j.root.position.y = 0.35; addGlasses(j, 0xf5cc4a); people.push(j);
      for (const sx of [-1, 1]) { B.box(1.5, 0.06, 0.6, 0x5a3a24, sx * 1.5, 0.74, 0.2); B.box(1.4, 0.7, 0.05, 0x4a3020, sx * 1.5, 0.37, -0.08); }
      const l = put(STAFF_LOOK.banker, -1.5, 0.75, Math.PI, true); addGlasses(l, 0xff3048); l.root.rotation.y = Math.PI; people.push(l);
      const c = put({ top: 0x7a5a3a, sleeve: 0x6a4a2e, leg: 0x3a332c, shirt: 0xeee8da, hair: 'spiky', hairC: 0x221c1a }, -0.9, 0.75, Math.PI, true); people.push(c); // 의뢰인만 안경이 없다
      const p = put(STAFF_LOOK.agent, 1.5, 0.75, Math.PI, true); addGlasses(p); people.push(p);
    } else { // 교실: 책은 덮여 있고 모두 렌즈만 본다
      B.box(9, 0.02, 9, 0x9c6c47, 0, -0.01, 0); B.box(9, 3, 0.1, 0xe6e0cc, 0, 1.5, -3.2); B.box(4.6, 1.3, 0.06, 0x2f5a48, 0, 1.6, -3.12);
      const t = put(STAFF_LOOK.homeroom, -1.8, -2.6, 0.3, false); people.push(t); t.arms[1].rotation.set(-2.2, 0, 0);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = -1.8 + c * 1.2, z = -1.2 + r * 1.3;
        B.box(0.62, 0.04, 0.44, 0xc89a64, x, 0.72, z); B.box(0.03, 0.7, 0.4, 0x8c9099, x - 0.28, 0.35, z); B.box(0.03, 0.7, 0.4, 0x8c9099, x + 0.28, 0.35, z); B.box(0.22, 0.03, 0.3, [0xb8362e, 0x2b5f8a, 0x3f7a4a][(r + c) % 3], x, 0.755, z);
        const st = put({ top: [0x3f4f78, 0x5a5f6b, 0x2f5d50][(r * 2 + c) % 3], sleeve: 0x3f4f78, leg: 0x2b2f3d, shirt: 0xf4f4f0, hair: (r + c) % 2 ? 'bun' : 'spiky', hairC: 0x1f1a1c }, x, z + 0.5, Math.PI, true); addGlasses(st, (r + c) % 3 ? 0x45e5ee : 0x7ad06a); st.head.rotation.x = -0.35; people.push(st); }
    }
    sc.add(B.mesh());
    const cam = new THREE.PerspectiveCamera(58, RW / RH, 0.05, 30); // 천장 구석 CCTV 자리
    cam.position.set(kind === 'school' ? 3.2 : 2.6, 2.7, kind === 'doctor' ? 2.4 : 3.0); cam.lookAt(kind === 'court' ? -0.3 : 0, 0.8, kind === 'doctor' ? -0.2 : -0.8);
    return (TAB[kind] = { scene: sc, cam, people });
  }
  function renderTableau(kind, now) { if (!W.ok) return; const T2 = buildTableau(kind); T2.cam.rotation.z = Math.sin(now * 0.3) * 0.004; draw(T2.scene, T2.cam, now, 1.8); }
  function renderEnding(t, now) { // 눈앞의 렌즈에서 시작해 천천히 물러나며 전신이 드러난다
    if (!W.ok) return;
    buildEnding();
    const k = ease(clamp((t - 1.2) / 7.5, 0, 1)), d = lerp(0.55, 3.4, k), a = lerp(0.0, 0.35, k) + Math.sin(now * 0.2) * 0.03;
    END.cam.position.set(Math.sin(a) * d, lerp(1.62, 1.25, k), Math.cos(a) * d); END.cam.lookAt(0, lerp(1.62, 1.05, k), 0);
    END.me.head.rotation.set(Math.sin(now * 0.7) * 0.03, Math.sin(now * 0.4) * 0.05, 0);
    if (END.alt && END.alt.userData.arms) END.alt.userData.arms.forEach((m, i) => { m.rotation.z = Math.sin(now * 1.1 + i * 1.7) * 0.16; m.rotation.x = Math.sin(now * 0.8 + i * 2.3) * 0.12; m.rotation.y = Math.sin(now * 0.6 + i) * 0.1; });
    (END.mech || []).forEach((m, i) => { m.f.rotation.x = -1.3 + Math.sin(now * 1.3 + i * 1.7) * 0.18; m.a.rotation.x = 0.5 + Math.sin(now * 0.9 + i) * 0.08; });
    END.leds.forEach((m, i) => { const on = Math.sin(now * (2 + (i % 5)) + i) > -0.6; if (!m.userData.c) m.userData.c = m.color.getHex(); m.color.setHex(on ? m.userData.c : 0x101014); });
    draw(END.scene, END.cam, now, 1.4);
  }

  const _qs = new THREE.Quaternion(), _es = new THREE.Euler(), _ps = new THREE.Vector3();
  // ---------- 계단: LEET 쉬는 시간에 전력으로 오르내리는 계단 ----------
  const ST = { scene: null, i: 0, yaw: 0, pitch: 0 }, ST_N = 14, ST_H = 0.17, ST_D = 0.3;
  function buildStairs() {
    if (ST.scene) return;
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x9aa0a8); sc.fog = new THREE.Fog(0x9aa0a8, 3, 12);
    sc.add(new THREE.AmbientLight(0xffffff, 1.0)); sc.add(new THREE.HemisphereLight(0xeef4ff, 0x6a6258, 1.1));
    const sun = new THREE.DirectionalLight(0xfff0d0, 1.6); sun.position.set(2, 6, -3); sc.add(sun);
    const B = batch(), top = ST_N * ST_H, zt = -ST_N * ST_D;
    for (let i = 0; i < ST_N; i++) { const h = (i + 1) * ST_H; B.box(1.7, h, ST_D, i % 2 ? 0xb4afa2 : 0xc2bdb0, 0, h / 2, -i * ST_D); B.box(1.7, 0.012, 0.035, 0x3e3e46, 0, h + 0.006, -i * ST_D + ST_D / 2 - 0.02); }
    B.box(1.7, 0.1, 2.4, 0x8f8a7e, 0, -0.05, 1.3); B.box(1.7, top, 1.8, 0xb4afa2, 0, top / 2, zt - 0.75); // 아래·위 층계참
    B.box(0.1, 8, 12, 0xdcd8cc, -0.9, 3, -2); B.box(0.1, 8, 12, 0xd2cec2, 0.9, 3, -2); B.box(0.12, 8, 12, 0x5a7a5a, -0.84, -2.9, -2); B.box(0.12, 8, 12, 0x5a7a5a, 0.84, -2.9, -2); // 벽과 아래쪽 초록 띠
    B.box(1.9, 8, 0.1, 0xd6d2c6, 0, 3, zt - 1.7); B.box(1.9, 8, 0.1, 0xd6d2c6, 0, 3, 2.5); B.box(1.9, 0.1, 12, 0xe6e2d8, 0, 5.2, -2);
    for (let i = 0; i <= ST_N; i += 2) B.box(0.04, 0.9, 0.04, 0x4a4a52, 0.78, i * ST_H + 0.6, -i * ST_D + 0.1); // 난간 기둥
    sc.add(B.mesh());
    plane(sc, 0.9, 1.1, new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }), 0, top + 1.9, zt - 1.64); // 층계참 창문
    const sign = canvasTex(128, 64, false); { const g = sign.g; g.fillStyle = '#2b5f8a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ffffff'; g.font = `800 34px ${FONT}`; g.textAlign = 'center'; g.fillText('3F', 64, 44); sign.t.needsUpdate = true; }
    plane(sc, 0.4, 0.2, new THREE.MeshBasicMaterial({ map: sign.t, fog: false }), -0.84, top + 1.9, zt - 0.6, 0, Math.PI / 2);
    const exit = canvasTex(128, 64, false); { const g = exit.g; g.fillStyle = '#1c8a4a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ffffff'; g.font = `800 22px ${FONT}`; g.textAlign = 'center'; g.fillText('2F 고사실', 64, 40); exit.t.needsUpdate = true; }
    plane(sc, 0.5, 0.25, new THREE.MeshBasicMaterial({ map: exit.t, fog: false }), 0, 2.2, 2.44, 0, Math.PI);
    // 계단 끝 위층 바닥 안쪽 구석에 앉은 작은 검은 고양이 (오르는 내내, 다 올라서도 보이는 자리)
    const cat = pivot(sc, -0.5, top, zt - 1.35), ck = 0x0c0c10; cat.rotation.y = 0.3; cat.scale.setScalar(1.5); cat.visible = !!CONFIG.eggs.cat;
    bx(cat, 0.1, 0.13, 0.13, ck, 0, 0.065, 0); bx(cat, 0.085, 0.05, 0.05, ck, 0, 0.025, 0.07);
    const chead = pivot(cat, 0, 0.16, 0.035); bx(chead, 0.095, 0.08, 0.08, ck, 0, 0.02, 0); for (const s of [-1, 1]) { bx(chead, 0.028, 0.035, 0.02, ck, s * 0.032, 0.072, 0); bx(chead, 0.016, 0.014, 0.004, 0, s * 0.022, 0.028, 0.041, glowMat(0xffd83a)); }
    const ctail = pivot(cat, 0.04, 0.02, -0.06); bx(ctail, 0.022, 0.022, 0.14, ck, 0, 0, -0.07); bx(ctail, 0.022, 0.07, 0.022, ck, 0, 0.035, -0.14);
    const cam = new THREE.PerspectiveCamera(72, RW / RH, 0.03, 30); cam.rotation.order = 'YXZ';
    Object.assign(ST, { scene: sc, cam, cat, chead, ctail });
  }
  function renderStairs(S, now) {
    if (!W.ok) return; buildStairs();
    const m = S.steps % (2 * ST_N), up = m < ST_N, i = m <= ST_N ? m : 2 * ST_N - m; // 끝까지 오르면 돌아서 내려온다
    ST.i += (i - ST.i) * 0.35; ST.yaw += ((up ? 0 : Math.PI) - ST.yaw) * 0.22; ST.pitch += ((up ? 0.02 : -0.62) - ST.pitch) * 0.2;
    const run = S.phase === 'run', bob = run ? Math.abs(Math.sin(S.steps * Math.PI / 2 + now * 9)) * 0.035 : Math.sin(now * 1.4) * 0.006, c = ST.cam;
    c.position.set((S.last === 'L' ? -0.05 : 0.05) * (run ? 1 : 0) + (S.stumble > 0 ? Math.sin(now * 60) * 0.03 : 0), ST.i * ST_H + 1.52 + bob, -ST.i * ST_D + 0.55);
    c.rotation.set(ST.pitch + (S.stumble > 0 ? -0.12 : 0), ST.yaw, run ? (S.last === 'L' ? 0.035 : -0.035) : 0);
    const fov = run ? 78 : 70; if (Math.abs(c.fov - fov) > 0.5) { c.fov += (fov - c.fov) * 0.2; c.updateProjectionMatrix(); }
    ST.ctail.rotation.y = Math.sin(now * 1.7) * 0.5; ST.chead.rotation.y = clamp((c.position.x - ST.cat.position.x) * 0.9, -0.8, 0.8) - 0.3; ST.chead.rotation.z = Math.sin(now * 0.6) > 0.94 ? 0.25 : 0; // 꼬리를 흔들고, 올라오는 나를 눈으로 따라온다
    c.updateMatrixWorld(); draw(ST.scene, c, now);
  }

  // ---------- 재시험 조사실: 책상 하나, 형광등 하나, 맞은편의 조사관 ----------
  const PB = { scene: null, k: 0, last: 0 };
  function buildProbe() {
    if (PB.scene) return;
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0b0c0f); sc.fog = new THREE.Fog(0x0b0c0f, 2.6, 7.5);
    const amb = new THREE.AmbientLight(0xffffff, 0.75); sc.add(amb); sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x24262a, 0.7));
    const sun = new THREE.DirectionalLight(0xf2f6ff, 1.5); sun.position.set(0.2, 4, 0.6); sc.add(sun);
    const B = batch();
    B.box(4, 0.04, 4.4, 0x2a2c30, 0, -0.02, -0.4); B.box(4, 0.04, 4.4, 0x34373c, 0, 2.52, -0.4); // 바닥·천장
    B.box(4, 2.6, 0.06, 0x3d4247, 0, 1.25, -2.0); B.box(0.06, 2.6, 4.4, 0x383c41, -1.8, 1.25, -0.4); B.box(0.06, 2.6, 4.4, 0x383c41, 1.8, 1.25, 0.9); B.box(0.06, 2.6, 0.9, 0x383c41, 1.8, 1.25, -1.72); B.box(0.06, 0.5, 1.0, 0x383c41, 1.8, 2.3, -0.8); // 벽 (오른쪽에 문 자리)
    B.box(4, 0.9, 0.02, 0x2e3237, 0, 0.45, -1.96); // 아래쪽 띠
    B.box(1.0, 0.62, 0.03, 0x50555c, -0.95, 1.45, -1.96); B.box(0.92, 0.54, 0.035, 0x121418, -0.95, 1.45, -1.955); // 안이 안 보이는 창
    B.box(1.6, 0.05, 0.95, 0x6b5a48, 0, 0.74, -0.38); for (const [x, z] of [[-0.72, -0.78], [0.72, -0.78], [-0.72, 0.02], [0.72, 0.02]]) B.box(0.05, 0.72, 0.05, 0x3a3f46, x, 0.36, z); // 책상
    B.box(0.28, 0.018, 0.18, 0x8a9098, -0.5, 0.774, -0.2); B.box(0.24, 0.006, 0.14, 0x3c4046, -0.5, 0.785, -0.2); // 트레이
    B.box(1.0, 0.03, 0.14, 0x555a62, 0, 2.48, -0.5);
    sc.add(B.mesh());
    bx(sc, 0.9, 0.02, 0.1, 0, 0, 2.46, -0.5, glowMat(0xf2f7ff)); // 형광등
    const inv = makeStaff('agent'); sc.add(inv.root);
    const paperT = canvasTex(600, 800, true), paper = plane(sc, 0.42, 0.56, new THREE.MeshBasicMaterial({ map: paperT.t, fog: false, color: 0xe8e2d4 }), 0.02, 0.768, -0.2, -Math.PI / 2, 0); paper.rotation.z = 0.03;
    const gl = pivot(sc, 0, 0, 0); for (const s of [-1, 1]) { bx(gl, 0.062, 0.006, 0.04, 0x15161a, s * 0.04, 0, 0); bx(gl, 0.05, 0.007, 0.03, 0, s * 0.04, 0, 0, glowMat(0x1c2a22)); bx(gl, 0.006, 0.006, 0.1, 0x15161a, s * 0.072, 0, -0.05); } bx(gl, 0.02, 0.006, 0.008, 0x15161a, 0, 0, 0);
    const led = glowMat(0x62d84a); bx(gl, 0.008, 0.008, 0.008, 0, 0.072, 0.003, 0.012, led);
    const door = pivot(sc, 1.8, 0, -1.27); bx(door, 0.05, 2.05, 0.92, 0x4a4f57, 0, 1.025, 0.46); bx(door, 0.07, 0.05, 0.05, 0xc9ced6, -0.03, 1.0, 0.8);
    const glow = plane(sc, 0.92, 2.05, new THREE.MeshBasicMaterial({ color: 0xfff3cc, fog: false }), 1.95, 1.025, -0.81, 0, -Math.PI / 2); glow.visible = false;
    const cop = makeStaff('agent'); sc.add(cop.root); bx(cop.head, 0.27, 0.07, 0.27, 0x10182a, 0, 0.2, 0); bx(cop.head, 0.2, 0.02, 0.1, 0x10182a, 0, 0.17, 0.16); bx(cop.head, 0.05, 0.04, 0.01, 0xe7c13a, 0, 0.21, 0.137); cop.root.visible = false;
    const torch = bx(cop.arms[1], 0.05, 0.05, 0.16, 0x2a2c34, 0, -0.62, 0.1); bx(cop.arms[1], 0.045, 0.045, 0.01, 0, 0, -0.62, 0.185, glowMat(0xfffbe0));
    const cuffs = pivot(sc, 0.36, 0.78, -0.02); const ring = psx(new THREE.MeshLambertMaterial({ color: 0xc9ced6, flatShading: true }));
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 5, 10), ring); t.rotation.x = Math.PI / 2; t.position.x = s * 0.055; cuffs.add(t); } bx(cuffs, 0.04, 0.008, 0.012, 0x9aa0aa, 0, 0, 0); cuffs.rotation.y = 0.5; cuffs.visible = false;
    const cam = new THREE.PerspectiveCamera(62, RW / RH, 0.03, 20); cam.rotation.order = 'YXZ';
    Object.assign(PB, { scene: sc, cam, amb, inv, paper, paperT, gl, led, door, glow, cop, cuffs });
  }
  const PB_FRONT = { pos: new THREE.Vector3(0, 1.24, 0.66), look: new THREE.Vector3(0, 1.0, -0.6) }, PB_PAPER = { pos: new THREE.Vector3(0.02, 1.37, -0.13), look: new THREE.Vector3(0.02, 0.77, -0.215) };
  function renderProbe(P, now) {
    if (!W.ok) return; buildProbe();
    const dt = clamp(now - PB.last, 0, 0.1); PB.last = now;
    const want = P.phase === 'play' ? 1 : 0; PB.k += (want - PB.k) * Math.min(1, dt * 5); if (P.snap) { PB.k = want; P.snap = false; }
    const k = ease(clamp(PB.k, 0, 1)), c = PB.cam, fail = P.phase === 'fail', t = P.t;
    _p.copy(PB_FRONT.pos).lerp(PB_PAPER.pos, k); c.position.copy(_p); c.position.x += Math.sin(now * 0.7) * 0.004; c.position.y += Math.sin(now * 1.1) * 0.003;
    _look.position.copy(c.position); _p.copy(PB_FRONT.look).lerp(PB_PAPER.look, k); if (fail && t > 1.6) _p.x += ease(clamp((t - 1.6) / 0.7, 0, 1)) * 0.75; // 문 쪽으로 고개가 돌아간다
    _look.lookAt(_p); c.quaternion.copy(_look.quaternion).multiply(_qb.setFromAxisAngle(_p.set(0, 1, 0), Math.PI)); c.updateMatrixWorld();
    poseModel(PB.inv, { x: 0, z: -1.16, yaw: 0, seated: true, phase: 'stand', now, headPitch: P.phase === 'judge' ? 0.55 : P.phase === 'play' ? 0.2 : 0, headYaw: fail && t > 1.7 ? -0.9 : 0 });
    const g = P.phase === 'in' ? ease(clamp((t - 0.6) / 1.3, 0, 1)) : 1; // 안경을 벗어 트레이에 놓는다
    PB.gl.position.set(lerp(0, -0.5, g), lerp(1.08, 0.795, g) + Math.sin(g * Math.PI) * 0.05, lerp(0.42, -0.2, g)); PB.gl.rotation.set(lerp(-0.9, 0, g), lerp(0, 0.3, g), 0);
    PB.led.color.setHex(P.phase === 'in' && t < 2.2 && Math.floor(now * 6) % 2 ? 0x62d84a : 0x1a2a1c);
    const open = fail ? ease(clamp((t - 1.6) / 0.45, 0, 1)) : 0; PB.door.rotation.y = open * 1.45; PB.glow.visible = open > 0.05;
    PB.cop.root.visible = fail && t > 1.75;
    if (PB.cop.root.visible) { const u = ease(clamp((t - 1.75) / 1.3, 0, 1)); poseModel(PB.cop, { x: lerp(2.25, 1.22, u), z: -0.78, yaw: -1.05, moving: u < 1, walk: t * 1.1, phase: 'watch', now, raise: true }); PB.cop.arms[1].rotation.set(-1.25, 0, 0);
      if (window.PROCTOR_GEN) { const C = PB.cop; C.type = 'police'; // 시안(12-04): 목각 경찰. 손전등을 든 오른팔을 앞으로
        if (PROCTOR_GEN.pose(C, { p: { x: lerp(2.25, 1.22, u), z: -0.78, y: 0, moving: u < 1 }, now, scene: PB.scene, snap: null, extra: { ra: -1.25 } }) && C.carve && !C.carve.userData.torch) {
          const g = C.carve, q = g.userData, hb = q.B[q.D.J.RightHand]; PROCTOR_GEN._setPose(q.D, q.mesh, q.B, PROCTOR_GEN.STAND); g.updateMatrixWorld(true); const hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld);
          const T = new THREE.Group(); bx(T, 0.05, 0.16, 0.05, 0x2a2c34, 0, 0, 0); bx(T, 0.045, 0.01, 0.045, 0, 0, -0.085, 0, glowMat(0xfffbe0)); T.position.set(hp.x, hp.y - 0.06, hp.z + 0.02); T.rotation.y = g.rotation.y; T.updateMatrix();
          T.matrix.premultiply(hb.matrixWorld.clone().invert()); T.matrix.decompose(T.position, T.quaternion, T.scale); hb.add(T); q.torch = T; } } }
    else if (PB.cop.carve) PB.cop.carve.visible = false;
    PB.cuffs.visible = fail && t > 3.1; if (PB.cuffs.visible) PB.cuffs.position.y = 0.78 + Math.max(0, 0.32 * (1 - (t - 3.1) / 0.22));
    PB.amb.color.setHex(fail && t > 2.0 ? (Math.floor(now / 0.32) % 2 ? 0xff8a8a : 0x8aa2ff) : 0xffffff);
    PB.paperT.t.needsUpdate = true;
    draw(PB.scene, c, now, 1.25);
  }
  function probeTex() { buildProbe(); return PB.paperT; }
  function probePick(x, y) { // 누른 자리 → 시험지 위의 위치(0~1). 종이 밖이면 null
    if (!W.ok || !PB.scene) return null;
    ndc.set(x / RW * 2 - 1, -(y / RH * 2 - 1)); ray.setFromCamera(ndc, PB.cam);
    const hit = ray.intersectObject(PB.paper)[0]; return hit && hit.uv ? [hit.uv.x, 1 - hit.uv.y] : null;
  }
  function probeSpot() { // 경찰 손전등이 화면에서 있는 자리 (640x360 좌표)
    if (!W.ok || !PB.scene || !PB.cop.root.visible) return null;
    _p.setFromMatrixPosition(PB.cop.root.matrixWorld); _p.y += 1.18; _p.project(PB.cam); return _p.z > 1 ? null : [(_p.x + 1) / 2 * RW, (1 - _p.y) / 2 * RH];
  }

  // ---------- figures: 감독관 줄 세우기 ----------
  const FIG = { scene: null };
  const FIG_TYPES = [['homeroom', 'dean', 'suneung', 'agent', 'robot', 'ta', 'prof', 'teacher'], ['cnproctor', 'don', 'don2', 'banker', 'alien', 'reaper', 'yeomra', 'omega']];
  function buildFigures() {
    if (FIG.scene) return;
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0xd8cdb4);
    sc.add(new THREE.AmbientLight(0xffffff, 1.3)); sc.add(new THREE.HemisphereLight(0xfff4dc, 0x5a4a3a, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.position.set(-3, 5, 6); sc.add(sun);
    const B = batch(); B.box(16, 0.02, 10, 0xbfae8c, 0, -0.01, -1.5); sc.add(B.mesh());
    const ms = [];
    FIG_TYPES.forEach((row, r) => row.forEach((t, i) => {
      const m = makeStaff(t), x = -4.55 + i * 1.3, z = r ? -3.4 : 0;
      if (m) { m.root.position.set(x, t === 'omega' ? 0.9 : 0, z); if (t === 'omega') m.root.scale.setScalar(0.4); m.root.rotation.y = 0; sc.add(m.root); }
      ms.push({ m, label: PROCTOR_NAME[t] || t, pose: 'watch', x, z, top: !!r });
    }));
    const cam = new THREE.PerspectiveCamera(30, RW / RH, 0.1, 60); cam.position.set(0, 4.6, 12.5); cam.lookAt(0, 0.7, -1.6);
    Object.assign(FIG, { scene: sc, cam, ms });
  }
  function renderFigures(now) {
    if (!W.ok) return;
    buildFigures();
    for (const f of FIG.ms) if (f.m && f.m.robot) f.m.root.position.y = 0.06 + Math.sin(now * 4) * 0.03;
    draw(FIG.scene, FIG.cam, now, 0.3);
  }
  function figureLabels() {
    if (!W.ok || !FIG.scene) return [];
    return FIG.ms.map(f => { _p.set(f.x, f.top ? 2.3 : -0.15, f.z).project(FIG.cam); return { text: f.label, x: (_p.x + 1) / 2 * RW, y: (1 - _p.y) / 2 * RH, pose: f.pose }; });
  }

  // [12-15 스캔 갈래 4단계 사이드미러] 시험장을 cam2 로 캔버스 왼쪽 아래 w×h 칸에만 한 번 더 그려 dst(2D) 에 옮겨 담는다 (scan-branch.js, 초당 8장)
  //   뒤처리·그림자 다시 그리기 없이 작게만 — 바로 뒤에 원래 화면(draw)이 캔버스 전체를 덮는다
  const _vp = new THREE.Vector4(), _vs = new THREE.Vector4();
  function snapView(cam2, dst, w, h) {
    if (!W.ok || !renderer || !EX || !EX.scene || !dst) return false;
    const cv = renderer.domElement, st = renderer.getScissorTest(), sm = renderer.shadowMap.autoUpdate; renderer.getViewport(_vp); renderer.getScissor(_vs);
    try { renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(null); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
      renderer.render(EX.scene, cam2); dst.clearRect(0, 0, w, h); dst.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
    } finally { renderer.setScissorTest(st); renderer.setViewport(_vp); renderer.setScissor(_vs); renderer.shadowMap.autoUpdate = sm; }
    return true;
  }
  function hasView(v) { return !!(EX && EX.views && EX.views[v]); }
  return Object.assign(W, { projEx, exEye, hasView, init, renderExam, renderHub, renderTitle, renderFigures, renderEnding, renderTableau, pickChoice, seat, moleRect, moleSeatRect, pickHub, hubLabels, figureLabels, hubRect, hubUV, laptopCanvas, surfaceCanvas, staffRects, snapView, mailTex, tvTex, renderProbe, probeTex, probePick, probeSpot, renderStairs, staffHead, layout: () => EX.layout });
})();
