// Renderer, materials, geometry kit, GPU particles and the post-processing chain.
import * as T from 'three';
import { probe } from './frame.js';
export const $ = i => document.getElementById(i);
export const mobile = matchMedia('(pointer:coarse)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);

export const R3 = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
// Slow graphics chips get cheaper shadows and fewer moving lights from the start; the rest is adjusted while playing
export const speed = probe(R3.getContext()), weak = speed > .2; R3.resetState();
R3.shadowMap.enabled = true; R3.shadowMap.type = mobile || weak ? T.PCFShadowMap : T.PCFSoftShadowMap; R3.autoClear = true; R3.info.autoReset = false;
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .3, 260);
scene.fog = new T.FogExp2(0x0a1016, .0135);

// ---------- textures ----------
const canvas = (s, f) => { const c = document.createElement('canvas'); c.width = c.height = s; f(c.getContext('2d', { willReadFrequently: true }), s); return c; };
const ctex = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
// tileable fractal noise, used by particles and by surface grime
export const NOISE = (() => {
  const S = 256, d = new Uint8Array(S * S * 4), lat = n => Array.from({ length: n * n }, Math.random), L = [8, 16, 32, 64].map(n => [n, lat(n)]), L2 = [4, 8, 24].map(n => [n, lat(n)]);
  const f = (Ls, x, y) => { let v = 0, a = .5, t = 0; for (const [n, l] of Ls) { const u = x / S * n, w = y / S * n, i = u | 0, j = w | 0; let p = u - i, q = w - j; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const g = (a, b) => l[(b % n) * n + a % n]; v += a * mix(mix(g(i, j), g(i + 1, j), p), mix(g(i, j + 1), g(i + 1, j + 1), p), q); t += a; a *= .55; } return v / t; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; d[o] = f(L, x, y) * 255; d[o + 1] = f(L2, x, y) * 255; d[o + 2] = Math.random() * 255; d[o + 3] = 255; }
  const t = new T.DataTexture(d, S, S); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
function normalFrom(c, k) {
  const s = c.width, a = c.getContext('2d').getImageData(0, 0, s, s).data, o = new Uint8Array(s * s * 4), h = (x, y) => a[(((y + s) % s) * s + (x + s) % s) * 4];
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const dx = (h(x - 1, y) - h(x + 1, y)) / 255 * k, dy = (h(x, y + 1) - h(x, y - 1)) / 255 * k * -1, l = Math.hypot(dx, dy, 1), i = (y * s + x) * 4; o[i] = (dx / l * .5 + .5) * 255; o[i + 1] = (-dy / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255; }
  const t = new T.DataTexture(o, s, s); t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function deck() {
  const N = mobile ? 1024 : 2048, KS = N / 1024, cells = []; // irregular plating on an 8x8 grid
  const used = new Set(), sz = [[2, 2], [2, 1], [1, 2], [4, 2], [1, 1]];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { if (used.has(x + y * 8)) continue; for (const [w, h] of [...sz].sort(() => Math.random() - .5).concat([[1, 1]])) { let ok = x + w <= 8 && y + h <= 8; for (let j = 0; ok && j < h; j++) for (let i = 0; i < w; i++) if (used.has(x + i + (y + j) * 8)) ok = false; if (!ok) continue; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add(x + i + (y + j) * 8); cells.push([x, y, w, h, Math.random(), Math.random()]); break; } }
  const N1 = 1024, u = N1 / 8, H = canvas(N, g => { g.scale(KS, KS);
    g.fillStyle = '#000'; g.fillRect(0, 0, N1, N1);
    for (const [x, y, w, h, r, k] of cells) {
      const X = x * u, Y = y * u, W = w * u, V = h * u; g.fillStyle = '#6a6a6a'; g.fillRect(X + 3, Y + 3, W - 6, V - 6); const b = 150 + r * 50 | 0; g.fillStyle = `rgb(${b},${b},${b})`; g.fillRect(X + 6, Y + 6, W - 12, V - 12);
      if (k < .3) { g.fillStyle = '#ffffff'; for (let i = 0; i < W / 26 - 1; i++) for (let j = 0; j < V / 26 - 1; j++) { g.save(); g.translate(X + 24 + i * 26, Y + 24 + j * 26); g.rotate((i + j) % 2 ? .78 : -.78); g.fillRect(-9, -2, 18, 4); g.restore(); } }
      else if (k < .45) { g.fillStyle = '#1c1c1c'; for (let i = 0; i < (V - 40) / 16; i++) g.fillRect(X + 22, Y + 22 + i * 16, W - 44, 8); }
      else if (k < .6) { g.strokeStyle = '#3a3a3a'; g.lineWidth = 4; g.strokeRect(X + 24, Y + 24, W - 48, V - 48); }
      g.fillStyle = '#f4f4f4'; for (const [i, j] of [[14, 14], [W - 14, 14], [14, V - 14], [W - 14, V - 14]]) { g.beginPath(); g.arc(X + i, Y + j, 4.5, 0, 7); g.fill(); }
    }
  });
  const scr = (g, n, a) => { for (let i = 0; i < n; i++) { g.strokeStyle = Math.random() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.lineWidth = rnd(.5, 1.6); const x = rnd(0, N1), y = rnd(0, N1), t = rnd(0, 6.3), l = rnd(8, 90); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); } };
  const C = canvas(N, g => { g.scale(KS, KS);
    g.fillStyle = '#1a1c1f'; g.fillRect(0, 0, N1, N1);
    for (const [x, y, w, h, r, k] of cells) { const v = 128 + r * 34; g.fillStyle = `rgb(${v * .94 | 0},${v | 0},${v * 1.07 | 0})`; g.fillRect(x * u + 4, y * u + 4, w * u - 8, h * u - 8); if (k > .45 && k < .6) { g.fillStyle = 'rgba(150,160,170,.3)'; g.fillRect(x * u + 26, y * u + 26, w * u - 52, h * u - 52); } }
    scr(g, 1500, .14); for (let i = 0; i < 70; i++) { const x = rnd(0, N1), y = rnd(0, N1), r = rnd(30, 130), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(20,22,26,.13)'); q.addColorStop(1, 'rgba(8,7,6,0)'); g.fillStyle = q; for (const a of [0, N1, -N1]) { g.save(); g.translate(a, 0); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } }
  });
  const Q = canvas(N, g => { g.scale(KS, KS); g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, N1, N1); for (const [x, y, w, h, r] of cells) { const v = 66 + r * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * u + 4, y * u + 4, w * u - 8, h * u - 8); } scr(g, 1700, .22); for (let i = 0; i < 46; i++) { const x = rnd(0, N1), y = rnd(0, N1), r = rnd(30, 110), k = Math.random() < .55, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, k ? 'rgba(20,20,20,.75)' : 'rgba(210,210,210,.5)'); q.addColorStop(1, 'rgba(90,90,90,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  return { map: ctex(C, true), normalMap: normalFrom(H, 2.6), roughnessMap: ctex(Q) };
}

// ---------- materials ----------
export const U = { dk: { value: 0 }, dc: { value: new T.Vector3(1.12, .98, .74) }, dl: { value: Array.from({ length: 10 }, () => new T.Vector4()) }, hA: { value: new T.Color(0, 0, 0) }, hB: { value: new T.Color(0, 0, 0) }, hD: { value: new T.Vector3(0, .3, -1) }, rim: { value: new T.Color(.4, .5, .6) }, th: { value: new T.Vector4() }, t: { value: 0 }, noise: { value: NOISE }, refl: { value: null }, rM: { value: new T.Matrix4() }, rOn: { value: 1 } };
// Panel lines, rivets, vents and scratches, projected onto every surface: normal xy, cavity, tone
const DETAIL = (() => {
  const N = 512, tone = canvas(N, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, N, N); }), tg = tone.getContext('2d'), H = canvas(N, c => {
    c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, N, N); const cut = (x, y, w, h, d) => { if (d > 0 && w > 90 && h > 90 || Math.max(w, h) > 220) { const k = rnd(.32, .68); if (w > h) { cut(x, y, w * k, h, d - 1); cut(x + w * k, y, w * (1 - k), h, d - 1); } else { cut(x, y, w, h * k, d - 1); cut(x, y + h * k, w, h * (1 - k), d - 1); } return; }
      const v = rnd(95, 165) | 0; tg.fillStyle = `rgb(${v},${v},${v})`; tg.fillRect(x, y, w, h); c.strokeStyle = '#303030'; c.lineWidth = 3; c.strokeRect(x, y, w, h); c.strokeStyle = '#eeeeee'; c.lineWidth = 1; c.strokeRect(x + 3, y + 3, w - 6, h - 6); const q = Math.random();
      if (q < .22) for (let i = 0; i < (h - 40) / 11; i++) { c.fillStyle = '#2a2a2a'; c.fillRect(x + 16, y + 20 + i * 11, w - 32, 5); } else if (q < .42) { c.fillStyle = '#a4a4a4'; c.fillRect(x + 14, y + 14, w - 28, h - 28); c.strokeStyle = '#505050'; c.lineWidth = 2; c.strokeRect(x + 14, y + 14, w - 28, h - 28); } else if (q < .55) { c.fillStyle = '#555'; c.beginPath(); c.arc(x + w / 2, y + h / 2, Math.min(w, h) * .2, 0, 7); c.fill(); }
      c.fillStyle = '#fff'; for (const [i, j] of [[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]]) { c.beginPath(); c.arc(x + i, y + j, 2.6, 0, 7); c.fill(); } }; cut(0, 0, N, N, 4);
    for (let i = 0; i < 160; i++) { c.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '60,60,60'},.3)`; c.lineWidth = 1; const x = rnd(0, N), y = rnd(0, N), t = rnd(0, 6.3), l = rnd(6, 44); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); c.stroke(); }
  }), t = normalFrom(H, 2.2), d = t.image.data, h = H.getContext('2d').getImageData(0, 0, N, N).data, w = tg.getImageData(0, 0, N, N).data; for (let i = 0; i < d.length; i += 4) { d[i + 2] = h[i]; d[i + 3] = w[i]; } t.needsUpdate = true; return t;
})();
// One physically based material for every model: colour, metalness, roughness and glow come from vertices.
export function uber(o = {}, { scale = 1.15, floor = 0, inst = 0, dead = 0, rim = 0 } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, ...o }); m.customProgramCacheKey = () => `uber${scale}|${floor}|${inst}|${dead}|${rim}`;
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = U.noise; s.uniforms.uRim = U.rim; if (rim === 1) { s.uniforms.hA = U.hA; s.uniforms.hB = U.hB; s.uniforms.hD = U.hD; } s.uniforms.uDet = { value: DETAIL };
    s.vertexShader = 'attribute vec3 aP; attribute vec3 aK; varying vec3 vK; varying vec3 vP; varying vec3 vO; varying vec3 vNo;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vNo=objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=aP; vK=aK; vO=position;' + (inst ? '\n#ifdef USE_INSTANCING\n vO=(instanceMatrix*vec4(position,1.)).xyz;\n#endif' : ''));
    s.fragmentShader = `${rim === 1 ? 'uniform vec3 hA,hB,hD; ' : ''}uniform vec3 uRim; varying vec3 vK; varying vec3 vP; varying vec3 vO; varying vec3 vNo; uniform sampler2D uNoise; uniform sampler2D uDet; uniform mat3 normalMatrix;\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an=abs(vNo), px=dFdx(vO), py=dFdy(vO), tT, tB; vec2 du, d1, d2; float ax=0.;
        if(an.y>=an.x&&an.y>=an.z){ du=vO.xz; d1=px.xz; d2=py.xz; tT=vec3(1.,0.,0.); tB=vec3(0.,0.,1.); } else if(an.x>an.z){ ax=1.; du=vO.zy; d1=px.zy; d2=py.zy; tT=vec3(0.,0.,1.); tB=vec3(0.,1.,0.); } else { ax=2.; du=vO.xy; d1=px.xy; d2=py.xy; tT=vec3(1.,0.,0.); tB=vec3(0.,1.,0.); }
        const float DS=${scale.toFixed(3)}; vec4 det=textureGrad(uDet,du*DS,d1*DS,d2*DS); float gr=texture2D(uNoise,vO.xz*.23+vO.y*.31).r, g2=texture2D(uNoise,vO.xy*.9+vO.z*.7).r;
        float liv=step(.5,vK.x), org=max(step(.79,vP.y)*step(vP.x,.15),liv), fur=clamp(vK.y,0.,1.), oh=0.; det=mix(det,vec4(.5,.5,.62,.5),org); float solid=1.-step(.0005,vP.z), cv=length(fwidth(vNo))/max(length(fwidth(vO)),1e-4), edge=smoothstep(9.,26.,cv)*smoothstep(.36,.6,g2)*solid*(1.-org);
        ${rim === 1 ? 'if(liv>.5){ gr=.52; g2=.5; }' : ''} if(solid>.5){ diffuseColor.rgb*=mix(.66,1.1,smoothstep(.25,.7,gr))*mix(.88,1.07,g2)*mix(.42,1.,smoothstep(.15,.6,det.b))*mix(.82,1.16,det.a);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.52,.54),edge*.6*(1.-liv)); if(liv>.5){ ${rim === 1 ? 'du=vec2(vO.x+vO.z*.8,vO.y-vO.z*.35); d1=dFdx(du); d2=dFdy(du); ax=0.;' : ''} vec2 f1=mix(vec2(1.5),vec2(3.8,.75),fur), f2=mix(vec2(5.2),vec2(12.,2.2),fur); float n1=textureGrad(uNoise,du*f1,d1*f1,d2*f1).r, n2=textureGrad(uNoise,du*f2+.37,d1*f2,d2*f2).r; oh=n1*.55+n2*.45; float cl=step(.05,fur)*step(fur,.3); diffuseColor.rgb*=mix(1.,mix(.8,1.16,smoothstep(.3,.7,n1))*mix(.86,1.1,smoothstep(.3,.7,n2)),1.-cl*(fur<.1?${rim === 1 ? '1.' : '.94'}:${rim === 1 ? '.86' : '.72'})); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.2,.84,.78),smoothstep(.5,.7,g2)*vK.z*.45); } ${floor ? 'diffuseColor.rgb*=mix(.38,1.,smoothstep(-.05,1.15,vO.y)); float stain=smoothstep(.5,.72,texture2D(uNoise,vec2(du.x*.55,du.y*.07)).r)*step(an.y,.5); diffuseColor.rgb*=1.-stain*.45;' : ''} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vP.y+(.55-gr)*.38+(g2-.5)*.16+(det.a-.5)*.22-edge*.18*(1.-liv),mix(.12,.34,liv*step(vK.z,.9)),1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(vP.x,.95,edge*.8);')
      .replace('#include <normal_fragment_maps>', inst ? '#include <normal_fragment_maps>' : '#include <normal_fragment_maps>\n if(solid>.5) normal=normalize(normalMatrix*normalize(normalize(vNo)+(tT*(det.x*2.-1.)+tB*(det.y*2.-1.))*.75))*faceDirection;\n if(liv>.5&&fwidth(ax)<.01){ float hh=oh*(fur>.05&&fur<.1?' + (rim === 1 ? '0.' : '.0025') + ':fur>.05&&fur<.3?' + (rim === 1 ? '.0022:.005' : '.011:mix(.034,.04,fur)') + '); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), R1=cross(sy,normal), R2=cross(normal,sx); float dt=dot(sx,R1); vec3 gd=sign(dt)*(dFdx(hh)*R1+dFdy(hh)*R2); normal=normalize(abs(dt)*normal-gd); }')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=vColor.rgb*vP.z${dead ? '*.05' : rim === 1 ? '*.42' : ''};${rim === 1 ? ' { float fr=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=vec3(.62,.8,1.)*pow(fr,2.8)*(liv>.5?(fur>.3?.07:fur>.05&&fur<.1?.12:.2):.34)*solid+diffuseColor.rgb*.16*solid; vec3 hn=normalize(normal), hd=normalize((viewMatrix*vec4(hD,0.)).xyz); float hb=clamp(dot(hn,hd)*.75+.42,0.,1.); totalEmissiveRadiance+=(hA*pow(fr,2.2)*hb*1.5*(.35+diffuseColor.rgb*.9)+hB*pow(fr,3.)*(1.-hb)*.6)*solid; }' : ''} if(liv>.5||${rim === 2 ? '1' : '0'}==1){ float fk=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*vK.z*(.07+pow(fk,1.7)*.72)+(.5+.5*cos(6.283*(fk*1.1+vec3(.1,.42,.72))))*pow(fk,1.8)*.22*clamp(-vK.y,0.,1.)${rim === 2 ? '+uRim*pow(fk,3.2)*.34*solid' : ''}; }`);
  };
  return m;
}
export const UBS = uber({}, { scale: .42, floor: 1 }), UBI = uber({}, { scale: .3, inst: 1 });
export const UB = uber();
// other missions get their own ground: irregular stone, garden paving or hexagonal station tile
function stone(kind) {
  const N = 1024, G = { slag: 7, garden: 9, ice: 9, sand: 5, street: 9 }[kind], C = document.createElement('canvas'), H = document.createElement('canvas'), Q = document.createElement('canvas'); for (const c of [C, H, Q]) c.width = c.height = N; const px = [], hex = kind === 'ice', rows = hex ? 10 : G, J = kind === 'slag' || kind === 'sand' ? .42 : .26; for (let j = 0; j < rows; j++) for (let i = 0; i < G; i++) px.push([(i + .5 + (hex ? (j % 2) * .5 - .25 : rnd(-J, J))) / G * N, (j + .5 + (hex ? 0 : rnd(-J, J))) / rows * N, Math.random(), Math.random()]);
  if (hex) for (let j = 0; j < rows; j++) for (let i = 0; i < G; i++) px[j * G + i][0] = (i + (j % 2 ? .75 : .25)) / G * N;
  const g = [C, H, Q].map(c => c.getContext('2d')), I = g.map(q => q.createImageData(N, N)), nd = NOISE.image.data, S = 256, nz = (x, y) => nd[(((y | 0) & 255) * S + ((x | 0) & 255)) * 4] / 255, cw = N / G, ch = N / rows, gap = { slag: 13, garden: 9, ice: 4, sand: 16, street: 8 }[kind];
  for (let y = 0; y < N; y++) { const cj = y / ch | 0; for (let x = 0; x < N; x++) { const ci = x / cw | 0; let a = 1e9, b = 1e9, p = null, wx = 0, wy = 0; const X = kind === 'ice' ? x : x + (nz(x * .5, y * .5) - .5) * 26, Y = kind === 'ice' ? y : y + (nz(y * .5 + 90, x * .5) - .5) * 26; for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const jj = (j + rows) % rows, ii = (i + G) % G, q = px[jj * G + ii], qx = q[0] + (i - ii) / G * N, qy = q[1] + (j - jj) / rows * N, d = (X - qx) ** 2 + (Y - qy) ** 2; if (d < a) { b = a; wx = qx; wy = qy; a = d; p = q; } else if (d < b) b = d; } const e = Math.sqrt(b) - Math.sqrt(a), t = Math.min(1, Math.max(0, (e - gap * .5) / (gap * 1.1))), m = t * t * (3 - 2 * t), n = nz(x * .25, y * .25), f = nz(x * 1.3 + 40, y * 1.3), o = (y * N + x) * 4; let c, h, rg;
      if (kind === 'slag') { const v = (54 + p[2] * 34) * (.62 + n * .75) * (.86 + f * .28); c = [v * 1.08, v * .97, v * .88]; c = c.map(q => q * (.18 + .82 * m)); h = m * (150 + p[3] * 60) + n * 34 + f * 14; rg = 215 - p[2] * 40 - n * 30; }
      else if (kind === 'sand') { const bare = p[3] > .56 ? 1 : 0, cv = m * bare * Math.min(1, Math.max(0, (n - .30) * 5)), v = (150 + p[2] * 40) * (.84 + n * .3), sv = 148 + n * 56 + f * 20 + Math.sin((y + nz(x * .12, y * .12) * 150) * .11) * 9; c = [sv * 1.08 * (1 - cv) + v * 1.0 * cv, sv * .93 * (1 - cv) + v * .92 * cv, sv * .77 * (1 - cv) + v * .84 * cv]; h = cv * 120 + n * 46 + f * 12 + Math.sin((y + nz(x * .12, y * .12) * 150) * .11) * 12 * (1 - cv); rg = 232 - cv * 40; }
      else if (kind === 'street') { const v = (74 + p[2] * 40) * (.72 + n * .55) * (.9 + f * .2); c = [v * 1.02, v, v * .97].map(q => q * (.3 + .7 * m)); h = m * (150 + p[2] * 50) + n * 24 + f * 8; rg = 150 - n * 90 - p[3] * 30; }
      else if (kind === 'garden') { const v = (112 + p[2] * 46) * (.74 + n * .5) * (.9 + f * .2), w = p[3] > .72; c = w ? [v * .92, v * .74, v * .6] : [v * 1.02, v, v * .87]; const so = 26 + n * 22; c = c.map((q, i) => q * m + [so * 1.1, so * .95, so * .6][i] * (1 - m)); h = m * (165 + p[2] * 40) + n * 20 + f * 8; rg = 190 - n * 40; }
      else { const v = (136 + p[2] * 34) * (.9 + n * .2), bl = p[3] > .86; c = bl ? [v * .42, v * .5, v * .62] : [v * .93, v * 1, v * 1.08]; c = c.map(q => q * (.3 + .7 * m)); h = m * 190 + f * 5; rg = bl ? 70 : 92 + n * 60; }
      for (let i = 0; i < 3; i++) { I[0].data[o + i] = c[i]; I[1].data[o + i] = h; I[2].data[o + i] = rg; } I[0].data[o + 3] = I[1].data[o + 3] = I[2].data[o + 3] = 255; } } g.forEach((q, i) => q.putImageData(I[i], 0, 0));
  return { map: ctex(C, true), normalMap: normalFrom(H, kind === 'ice' ? 1.2 : 2.4), roughnessMap: ctex(Q) };
}
// engineered decks: octagonal growing trays with drains between them, or a fighting floor of braced triangles
function plates(kind) {
  const N = mobile ? 1024 : 2048, K = N / 1024, u = 256, arena = kind === 'arena', cell = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) cell.push([i * u, j * u, Math.random(), Math.random(), (i + j) % 2]);
  const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); }, oct = (x, y, a, b) => [[x + a + b, y + a], [x + u - a - b, y + a], [x + u - a, y + a + b], [x + u - a, y + u - a - b], [x + u - a - b, y + u - a], [x + a + b, y + u - a], [x + a, y + u - a - b], [x + a, y + a + b]], tri = (x, y, d, k, m) => { const q = d ? [[0, 0], [1, 1]] : [[1, 0], [0, 1]], o = k ? (d ? [1, 0] : [0, 0]) : (d ? [0, 1] : [1, 1]), P = [...q, o], cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3; return P.map(([a, b]) => [x + (cx + (a - cx) * m) * u, y + (cy + (b - cy) * m) * u]); }, corners = f => { for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) f(i * u, j * u, (i % 4 + j % 4 * 3) % 5); }, dia = (x, y, q) => [[x, y - q], [x + q, y], [x, y + q], [x - q, y]];
  const scr = (g, n, a) => { for (let i = 0; i < n; i++) { g.strokeStyle = Math.random() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.lineWidth = rnd(.5, 1.7); const x = rnd(0, 1024), y = rnd(0, 1024), t = rnd(0, 6.3), l = rnd(8, 90); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); } };
  const H = canvas(N, g => { g.scale(K, K); g.fillStyle = '#080808'; g.fillRect(0, 0, 1024, 1024); for (const [x, y, a, b, d] of cell) { if (arena) for (const k of [0, 1]) { poly(g, tri(x, y, d, k, .95), '#5a5a5a'); poly(g, tri(x, y, d, k, .9), '#a8a8a8'); if (b < .4) { poly(g, tri(x, y, d, k, .56), '#3c3c3c'); poly(g, tri(x, y, d, k, .52), '#868686'); } for (const [p, q] of tri(x, y, d, k, .72)) { g.fillStyle = '#f0f0f0'; g.beginPath(); g.arc(p, q, 6, 0, 7); g.fill(); } }
      else { poly(g, oct(x, y, 5, 52), '#5c5c5c'); poly(g, oct(x, y, 10, 52), '#a4a4a4'); if (a < .34) { g.fillStyle = '#1a1a1a'; for (let i = 0; i < 9; i++) g.fillRect(x + 62, y + 58 + i * 17, u - 124, 8); } else if (a < .6) { g.strokeStyle = '#303030'; g.lineWidth = 5; g.beginPath(); g.arc(x + u / 2, y + u / 2, 66, 0, 7); g.stroke(); g.beginPath(); g.arc(x + u / 2, y + u / 2, 30, 0, 7); g.stroke(); } else { g.strokeStyle = '#4a4a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + u / 2, y + 14); g.lineTo(x + u / 2, y + u - 14); g.stroke(); } g.fillStyle = '#f0f0f0'; for (const [p, q] of oct(x, y, 26, 44)) { g.beginPath(); g.arc(p, q, 4.5, 0, 7); g.fill(); } } }
    if (!arena) corners((x, y) => { poly(g, dia(x, y, 48), '#4a4a4a'); poly(g, dia(x, y, 42), '#7a7a7a'); g.fillStyle = '#121212'; for (let i = -2; i <= 2; i++) g.fillRect(x - 26 + Math.abs(i) * 7, y + i * 11 - 2.5, 52 - Math.abs(i) * 14, 5); }); else corners((x, y) => { g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); g.fillStyle = '#d0d0d0'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); g.fillStyle = '#303030'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }); });
  const C = canvas(N, g => { g.scale(K, K); g.fillStyle = arena ? '#22252a' : '#22282a'; g.fillRect(0, 0, 1024, 1024); for (const [x, y, a, b, d] of cell) { if (arena) for (const k of [0, 1]) { const v = 128 + (k ? a : b) * 34; poly(g, tri(x, y, d, k, .93), `rgb(${v * .97 | 0},${v | 0},${v * 1.03 | 0})`); if (a > .8 && k) poly(g, tri(x, y, d, k, .5), 'rgba(214,150,60,.3)'); } else { const v = 132 + a * 30; poly(g, oct(x, y, 7, 52), b > .84 ? `rgb(${v * .72 | 0},${v * .78 | 0},${v * .78 | 0})` : `rgb(${v * .97 | 0},${v | 0},${v * 1.01 | 0})`); } }
    corners((x, y, k) => { if (arena) { g.fillStyle = '#7c8288'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); } else poly(g, dia(x, y, 44), k === 1 ? '#8a9698' : '#4a5456'); }); scr(g, 1500, .13); for (let i = 0; i < 80; i++) { const x = rnd(0, 1024), y = rnd(0, 1024), q = rnd(30, 130), m = g.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, 'rgba(20,22,26,.12)'); m.addColorStop(1, 'rgba(8,7,6,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, 2 * q, 2 * q); } });
  const Q = canvas(N, g => { g.scale(K, K); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 1024, 1024); for (const [x, y, a, b, d] of cell) { if (arena) for (const k of [0, 1]) { const v = 70 + (k ? b : a) * 62 | 0; poly(g, tri(x, y, d, k, .93), `rgb(${v},${v},${v})`); } else { const v = 86 + b * 60 | 0; poly(g, oct(x, y, 7, 52), `rgb(${v},${v},${v})`); } } scr(g, 1500, .2); for (let i = 0; i < 40; i++) { const x = rnd(0, 1024), y = rnd(0, 1024), q = rnd(30, 110), k = Math.random() < .5, m = g.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, k ? 'rgba(20,20,20,.7)' : 'rgba(210,210,210,.5)'); m.addColorStop(1, 'rgba(90,90,90,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, 2 * q, 2 * q); } });
  return { map: ctex(C, true), normalMap: normalFrom(H, 2.4), roughnessMap: ctex(Q) };
}
const dk = deck(), DECKS = { steel: dk };
export function setDeck(k) { const d = DECKS[k] ||= k === 'garden' || k === 'arena' ? plates(k) : stone(k); FLOOR.map = d.map; FLOOR.normalMap = d.normalMap; FLOOR.roughnessMap = d.roughnessMap; FLOOR.metalness = { steel: .52, slag: .12, garden: .26, ice: .2, arena: .4, sand: 0, street: .1 }[k]; const n = { steel: .55, slag: 1, garden: .7, ice: .5, arena: .65, sand: .8, street: .9 }[k]; FLOOR.normalScale.set(n, n); }
export const FLOOR = new T.MeshStandardMaterial({ ...dk, color: 0x6d747c, metalness: .7, roughness: 1, normalScale: new T.Vector2(.55, .55) });
FLOOR.onBeforeCompile = s => {
  Object.assign(s.uniforms, { refl: U.refl, rM: U.rM, rOn: U.rOn });
  s.uniforms.uN = U.noise; s.uniforms.uTh = U.th; s.uniforms.uT = U.t; s.vertexShader = 'uniform mat4 rM; varying vec4 vR; varying vec2 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vR=rM*modelMatrix*vec4(transformed,1.); vW=transformed.xz;');
  s.fragmentShader = 'uniform sampler2D refl; uniform float rOn; varying vec4 vR; varying vec2 vW; uniform sampler2D uN; uniform vec4 uTh; uniform float uT;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    float big=texture2D(uN,vW*.017).r, mid=texture2D(uN,vW*.061+.3).r, wet=smoothstep(.56,.66,texture2D(uN,vW*.034+.7).r*.75+mid*.25); diffuseColor.rgb*=mix(.92,1.08,smoothstep(.3,.7,big))*mix(.94,1.05,mid)*mix(vec3(1.01,1.,.985),vec3(.985,1.,1.02),big)*(1.-wet*.1);
    float fine=texture2D(uN,vW*.31).r, moss=uTh.x*smoothstep(.5,.62,mid*.55+big*.2+fine*.25), crk=0., fro=uTh.z*smoothstep(.28,.74,mid*.75+fine*.25);
    if(moss>0.) diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.014,.034,.01),vec3(.05,.092,.026),fine)*mix(.7,1.3,texture2D(uN,vW*1.3).r),moss*.94);
    if(uTh.y>0.){ float rg=abs(texture2D(uN,vW*.043+.13).r-.5), r2=abs(texture2D(uN,vW*.12+.4).r-.5); crk=(smoothstep(.016,.0,rg)*smoothstep(.42,.6,big)+smoothstep(.012,.0,r2)*smoothstep(.55,.68,mid)*.7)*uTh.y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.032,.026)*mix(.6,1.5,fine),uTh.y*smoothstep(.4,.6,mid)*.85); }
    if(fro>0.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.23,.3)*mix(.75,1.2,fine),fro*.75);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(clamp(roughnessFactor*mix(.9,1.1,mid)+.03,.18,1.),.2,wet*(1.-moss)*.7); roughnessFactor=mix(roughnessFactor,.95,moss); roughnessFactor=mix(roughnessFactor,mix(.12,.6,fine),fro*.6);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor*=1.-moss*.97; metalnessFactor*=1.-uTh.y*.5*smoothstep(.4,.6,mid); metalnessFactor*=1.-fro*.8;').replace('#include <emissivemap_fragment>', `
    totalEmissiveRadiance+=vec3(2.1,.42,.05)*crk*(.65+.35*sin(uT*1.7+big*30.));
    if(rOn>.5){ vec2 nn=texture2D(normalMap,vNormalMapUv).xy*2.-1.; vec2 ru=vR.xy/vR.w+nn*.007; float lod=clamp(roughnessFactor*5.2-.5,0.,5.), sp=.0012*exp2(lod*.8); vec3 rf=vec3(0.);
      rf+=textureLod(refl,ru,lod).rgb*.34; rf+=textureLod(refl,ru+vec2(sp,sp*.6),lod).rgb*.22; rf+=textureLod(refl,ru-vec2(sp,sp*.6),lod).rgb*.22; rf+=textureLod(refl,ru+vec2(-sp*.4,sp*1.8),lod+.6).rgb*.22;
      totalEmissiveRadiance+=min(rf,vec3(6.))*pow(1.-clamp(roughnessFactor,0.,1.),1.5)*.85; }`);
};
{ // reflections on metal come from a small studio of light panels
  const s = new T.Scene(), g = new T.BoxGeometry(), b = (c, k, x, y, z, w, h, d) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
  b(0x18222c, 1, 0, 0, 0, 20, 14, 20); b(0xcfe6ff, 16, 0, 6.6, -3, 9, .2, 1.2); b(0xcfe6ff, 12, 0, 6.6, 4, 9, .2, .8); b(0xff7a26, 9, -9.6, 1, 0, .2, 1, 12); b(0x2cc6d8, 6, 9.6, 2, 0, .2, .8, 12); b(0xffffff, 5, 3, 2, -9.6, 5, 2.4, .2);
  const p = new T.PMREMGenerator(R3); scene.environment = p.fromScene(s, .03).texture; scene.environmentIntensity = .62;
}

// ---------- geometry kit: bevelled parts merged into one mesh ----------
const C3 = new T.Color();
export const SKIN = { cur: {} };
export const PAL = {
  white: [0xc4cad0, .25, .42, 0], grey: [0x59626c, .7, .42, 0], dark: [0x1e2329, .75, .42, 0], black: [0x0b0d10, .3, .5, 0], steel: [0x98a1aa, .95, .26, 0], orange: [0xd9520c, .3, .38, 0], yellow: [0xe0a312, .25, .45, 0], red: [0xa81e16, .35, .4, 0], teal: [0x1d5a62, .45, .4, 0], olive: [0x55603f, .4, .5, 0], copper: [0xb06a3a, .95, .3, 0], cloth: [0x2c3945, .1, .72, 0], skin: [0xa06a48, 0, .6, 0],
  gCyan: [0x2fd8ff, 0, .5, 5], gOrange: [0xff6a14, 0, .5, 6], gRed: [0xff1c10, 0, .5, 7], gWhite: [0xdfeeff, 0, .5, 5], gGreen: [0x7ff0b8, 0, .5, 3], gMint: [0x9ff0e0, 0, .5, 3.2], gAmber: [0xffa428, 0, .5, 4.5], gViolet: [0xb45cff, 0, .5, 6]
};
// 24 vertices and 44 triangles; normals blend across the chamfer so edges read as rounded
export function bevel(w, h, d, b = .04) {
  b = Math.min(b, w * .45, h * .45, d * .45); const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], id = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) { const p = [0, 0, 0], n = [0, 0, 0], g = [0, 0, 0], B = (a + 1) % 3, C = (a + 2) % 3; g[a] = s; g[B] = u; g[C] = v; p[a] = s * H[a]; p[B] = u * (H[B] - b); p[C] = v * (H[C] - b); n[a] = s; id[a + g.join()] = P.length / 3; P.push(...p); N.push(...n); }
  const at = (i, k) => P[i * 3 + k], tri = (i, j, k) => { const e = [0, 1, 2].map(q => at(j, q) - at(i, q)), f = [0, 1, 2].map(q => at(k, q) - at(i, q)), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], o = c.reduce((t, v, q) => t + v * (N[i * 3 + q] + N[j * 3 + q] + N[k * 3 + q]), 0); o > 0 ? I.push(i, j, k) : I.push(i, k, j); }, quad = (a, b, c, d) => { tri(a, b, c); tri(b, d, c); }, S = [-1, 1];
  for (let a = 0; a < 3; a++) { const B = (a + 1) % 3, C = (a + 2) % 3, k = (ax, s, u, v) => { const g = [0, 0, 0]; g[a] = s; g[B] = u; g[C] = v; return id[ax + g.join()]; }; for (const s of S) { quad(k(a, s, -1, -1), k(a, s, 1, -1), k(a, s, -1, 1), k(a, s, 1, 1)); for (const u of S) quad(k(a, s, u, -1), k(a, s, u, 1), k(B, s, u, -1), k(B, s, u, 1)); } }
  for (const x of S) for (const y of S) for (const z of S) tri(id['0' + [x, y, z]], id['1' + [x, y, z]], id['2' + [x, y, z]]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const M4 = new T.Matrix4(), QU = new T.Quaternion(), EU = new T.Euler(), V1 = new T.Vector3(), V2 = new T.Vector3();
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.i = []; this.parts = []; this.o = null; }
  add(g, pal, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sc) {
    const P = typeof pal === 'string' ? SKIN.cur[pal] || PAL[pal] : pal; M4.compose(V1.set(x, y, z), QU.setFromEuler(EU.set(rx, ry, rz)), sc ? V2.set(...sc) : V2.set(1, 1, 1)); if (this.o) M4.premultiply(this.o);
    g.applyMatrix4(M4); const b = this.p.length / 3, A = g.attributes, ix = g.index, i0 = this.i.length; C3.set(P[0]); this.p.push(...A.position.array); this.n.push(...A.normal.array);
    for (let k = 0; k < A.position.count; k++) { this.c.push(C3.r, C3.g, C3.b); this.a.push(P[1], P[2], P[3]); } if (ix) for (const k of ix.array) this.i.push(b + k); else for (let k = 0; k < A.position.count; k++) this.i.push(b + k); this.parts.push([i0, this.i.length - i0]); return this;
  }
  at(x, y, z, ry = 0, s = 1) { this.o = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)); return this; }
  b(w, h, d, pal, ...r) { return this.add(bevel(w, h, d, Math.min(w, h, d) * .18), pal, ...r); }
  bx(w, h, d, pal, ...r) { return this.add(new T.BoxGeometry(w, h, d), pal, ...r); }
  c1(a, b, h, n, pal, ...r) { return this.add(new T.CylinderGeometry(a, b, h, n), pal, ...r); }
  cap(r, l, pal, ...a) { return this.add(new T.CapsuleGeometry(r, l, 5, 12), pal, ...a); }
  sp(r, p0, p1, t0, t1, pal, ...a) { return this.add(new T.SphereGeometry(r, 20, 12, p0, p1, t0, t1), pal, ...a); }
  s(r0, pal, x, y, z, rx, ry, rz, sc, n = 14) { return this.add(new T.SphereGeometry(r0, n, Math.max(6, n * .7 | 0)), pal, x, y, z, rx, ry, rz, sc); }
  t(R, r, pal, x, y, z, rx, ry, rz, n = 20, arc = Math.PI * 2) { return this.add(new T.TorusGeometry(R, r, 6, n, arc), pal, x, y, z, rx, ry, rz); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(this.a, 3)); g.setIndex(this.i); g.userData.parts = this.parts; return g; }
  mesh(parent, mat = UB, x = 0, y = 0, z = 0) { const m = new T.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); parent?.add(m); return m; }
}

// ---------- lights ----------
export const key = new T.DirectionalLight(0xc6d8e8, 2.3); key.castShadow = true; const SHM = mobile || weak ? 1536 : 3072; key.shadow.mapSize.setScalar(SHM); Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 66 }); key.shadow.bias = -.0008; key.shadow.normalBias = .04;
export const hemi = new T.HemisphereLight(0x6f8ba6, 0x2a1a10, .5); scene.add(key, key.target, hemi);
const LP = Array.from({ length: weak ? 4 : mobile ? 5 : 8 }, () => { const l = new T.PointLight(0xffffff, 0, 14, 1.7); l.life = 0; scene.add(l); return l; });
export function flash(x, y, z, c, pw, life, dist = 14) { let l = LP[0]; for (const q of LP) if (q.life * (q.pw || 0) < l.life * (l.pw || 0)) l = q; l.position.set(x, y, z); l.color.set(c); l.pw = pw; l.max = l.life = life; l.distance = dist; }

// ---------- GPU particles. kinds: 0 fire, 1 smoke, 2 spark, 3 glow, 4 ground ring, 5 scorch, 6 plasma ----------
const PN = mobile ? 1500 : 2800, pg = new T.InstancedBufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); pg.instanceCount = PN;
const AT = ['iA', 'iB', 'iC', 'iD'].map(n => { const a = new T.InstancedBufferAttribute(new Float32Array(PN * 4), 4); a.setUsage(T.DynamicDrawUsage); if (n === 'iA') a.array.fill(-999); pg.setAttribute(n, a); return a; });
const pm = new T.ShaderMaterial({
  uniforms: { t: U.t, N: U.noise }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation,
  vertexShader: `attribute vec4 iA,iB,iC,iD; uniform float t; varying vec2 u; varying vec4 vC; varying float a,sd,kd;
    void main(){ float tt=t-iA.w; a=tt/iB.w; u=position.xy; vC=iC; sd=iD.y; kd=iD.x; if(a<0.||a>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float k=kd==2.?1.6:3.; float e=(1.-exp(-k*tt))/k; vec3 p=iA.xyz+iB.xyz*e; p.y-=iD.w*tt*tt*.5; if(kd!=5.&&kd!=4.&&kd!=7.&&kd!=9.) p.y=max(p.y,.06);
      float g=1.-(1.-a)*(1.-a); float s=iC.w*(1.+iD.z*g);
      if(kd==4.||kd==5.||kd==7.||kd==9.){ vec2 q=u*s; float c=cos(sd*6.3),n=sin(sd*6.3); q=mat2(c,n,-n,c)*q; gl_Position=projectionMatrix*viewMatrix*vec4(p+vec3(q.x,0.,q.y),1.); return; }
      vec4 v=viewMatrix*vec4(p,1.);
      if(kd==2.){ vec3 w=iB.xyz*exp(-k*tt); w.y-=iD.w*tt; vec2 d=(viewMatrix*vec4(w,0.)).xy; float l=length(d); d=l>.01?d/l:vec2(0.,1.); v.xy+=d*u.y*(s+l*.035)+vec2(-d.y,d.x)*u.x*s; }
      else if(kd>7.5&&kd<8.5){ float r=sd*6.3+tt*(4.+sd*7.)*(sd>.5?1.:-1.); float c=cos(r),n=sin(r); vec2 q=u*s; q.x*=cos(tt*(5.+sd*6.)+sd*9.); v.xy+=mat2(c,n,-n,c)*q; v.xy+=vec2(sin(tt*3.+sd*20.),0.)*.18; }
      else if(kd>9.5){ vec3 vv=mat3(viewMatrix)*vec3(iB.x,iB.y-iD.w*tt,iB.z); float l=length(vv.xy); vec2 dr=vv.xy/max(l,.001); float sl=1.+min(l*.1,1.2); v.xy+=dr*u.x*s*sl+vec2(-dr.y,dr.x)*u.y*s/sqrt(sl); }
      else { float r=sd*6.3+(sd-.5)*tt*1.6; float c=cos(r),n=sin(r); v.xy+=mat2(c,n,-n,c)*u*s; v.z+=s*.35; }
      gl_Position=projectionMatrix*v; }`,
  fragmentShader: `uniform sampler2D N; uniform float t; varying vec2 u; varying vec4 vC; varying float a,sd,kd;
    void main(){ float d=length(u); vec4 o=vec4(0.);
      if(kd<1.5){ vec2 wp=(texture2D(N,u*.22+sd*5.+a*.09).rg-.5)*.34; float n=texture2D(N,u*.27+sd*7.+wp+vec2(0.,a*.13)).r, n2=texture2D(N,u*.62+sd*3.+wp*1.6-a*.1).r; float ds=smoothstep(.0,.5,1.05-d-(1.-n)*.95-(n2-.5)*.4-a*.25);
        if(kd<.5){ float h=ds*(1.35-a*1.55)+(n2-.5)*.5*(1.-a); h=clamp(h,0.,1.3); vec3 c=mix(vec3(.05,.03,.025),vC.rgb*vec3(1.2,.35,.18),smoothstep(.0,.3,h)); c=mix(c,vC.rgb*2.6,smoothstep(.25,.62,h)); c=mix(c,vC.rgb*2.6+vec3(2.6,1.9,.8),smoothstep(.6,1.1,h)); float al=ds*(1.-smoothstep(.55,1.,a)); o=vec4(c*al*.62,al*mix(.45,.9,a)); }
        else { float al=ds*.62*(1.-a)*smoothstep(0.,.12,a); o=vec4(vC.rgb*(.55+.9*n*(.5-u.y*.35+.3))*al,al); } }
      else if(kd<2.5){ float w=(1.-abs(u.x))*(1.-abs(u.y)); o=vec4(vC.rgb*w*w*7.*(1.-a),0.); }
      else if(kd<3.5){ float w=max(0.,1.-d); o=vec4(vC.rgb*w*w*w*(1.-a)*(1.-a),0.); }
      else if(kd<4.5){ float w=smoothstep(.84,.975,d)*smoothstep(1.,.975,d); w+=smoothstep(.35,1.,d)*step(d,1.)*.03; o=vec4(vC.rgb*w*(1.-a)*(1.-a)*1.5,0.); }
      else if(kd<5.5){ float n=texture2D(N,u*.4+sd*5.).r; float w=smoothstep(1.,.25,d+(n-.5)*.8); float ht=smoothstep(.12,0.,a)*smoothstep(.55,.0,d+(n-.5)); float cr=smoothstep(.045,.0,abs(texture2D(N,u*.33+sd*9.).r-.5))*smoothstep(.95,.2,d)*smoothstep(.34,.0,a); w*=1.-smoothstep(.7,1.,a); o=vec4(vC.rgb*(ht*2.*n+cr*2.6),w*.6); }
      else if(kd>6.5&&kd<7.5){ float an=atan(u.y,u.x); float m=smoothstep(.95,.25,abs(an)); float n=texture2D(N,vec2(an*.5,d*.4)+sd).r; float w=smoothstep(.7,.96,d)*smoothstep(1.,.96,d)*(.4+n)+smoothstep(.1,.9,d)*step(d,1.)*.06*n; o=vec4(vC.rgb*w*m*(1.-a)*(1.-a)*2.2,0.); }
      else { float n=texture2D(N,u*.45+sd*7.+a*.3).r; float w=smoothstep(.0,.6,1.-d-(1.-n)*.7); o=vec4(vC.rgb*w*w*4.*(1.-a),w*.12*(1.-a)); }
      if(kd>9.5){ float w=smoothstep(1.,.86,d); float z=sqrt(max(0.,1.-d*d)); vec3 n=vec3(u,z); float li=.35+.65*max(0.,dot(n,normalize(vec3(-.4,.7,.6)))); float sp=pow(max(0.,dot(n,normalize(vec3(-.35,.62,.7)))),38.); float al=w*(1.-smoothstep(.85,1.,a)); o=vec4((vC.rgb*li+vC.rgb*pow(1.-z,2.)*.5+sp*1.4)*al,al); }
      else if(kd>8.5){ vec2 q=u; float n=texture2D(N,q*.21+sd*9.).r*.65+texture2D(N,q*.55+sd*4.).r*.35; float e=d+(n-.5)*1.15; float gw=min(1.,a*30.); float w=smoothstep(.8*gw,.8*gw-.07,e); float rim=smoothstep(.8*gw-.22,.8*gw-.02,e); float n2=texture2D(N,q*.21+sd*9.+.02).r; float sp=smoothstep(.012,.03,n-n2)*(1.-rim)*w; float al=w*(1.-smoothstep(.7,1.,a))*.92; o=vec4((vC.rgb*mix(.5,.16,rim)+sp*.55)*al,al); }
      else if(kd>7.5){ float w=step(abs(u.x)*1.6+abs(u.y),1.); float li=.55+.45*abs(sin(t*7.+sd*40.)); float al=w*(1.-smoothstep(.75,1.,a)); o=vec4(vC.rgb*li*al,al); }
      gl_FragColor=o; }`
});
const PART = new T.Mesh(pg, pm); PART.frustumCulled = false; PART.renderOrder = 10; scene.add(PART); let ph = 0, lo = 1e9, hi = -1;
export function part(k, x, y, z, vx, vy, vz, life, size, col, grow = 0, grav = 0, seed = Math.random()) {
  const i = ph++ % PN, o = i * 4, [A, B, C, D] = AT; C3.set(col); A.array.set([x, y, z, U.t.value], o); B.array.set([vx, vy, vz, life], o); C.array.set([C3.r, C3.g, C3.b, size], o); D.array.set([k, seed, grow, grav], o); lo = Math.min(lo, i); hi = Math.max(hi, i);
}
const flushP = () => { if (hi < 0) return; for (const a of AT) { a.clearUpdateRanges(); a.addUpdateRange(lo * 4, (hi - lo + 1) * 4); a.needsUpdate = true; } lo = 1e9; hi = -1; };
const PV = new T.Vector3(), waves = Array.from({ length: 5 }, () => ({ t: 9, p: new T.Vector3(), s: 1 }));
export const FX = { shake: 0, hurt: 0, fade: 0, dust: 0x4a4642, bits: 0, crack: null };
const BITS = [[0x8a9098, 0x5a6068, 0xb06a3a], [0x3c7426, 0x6a9a34, 0xff9ac0], [0x2a211c, 0x3a2c24, 0xff7a2a], [0xe8f4ff, 0xbfe0f8, 0xffffff]];
// loose stuff thrown up off the ground: scrap, leaves, ash or snow depending on where you are
export function bits(x, y, z, n, sp = 5, up = 6, dx = 0, dz = 0) { const L = BITS[FX.bits]; for (let i = 0; i < n * (mobile ? .6 : 1); i++) { const a = rnd(0, 6.3), v = rnd(.3, 1) * sp; part(8, x + rnd(-.4, .4), y + rnd(0, .5), z + rnd(-.4, .4), Math.cos(a) * v + dx * sp, rnd(.3, 1) * up, Math.sin(a) * v + dz * sp, rnd(1.2, 2.8), rnd(.05, .13), L[Math.random() * 3 | 0], 0, FX.bits === 0 ? 9 : 2.2); } }
export function boom(x, y, z, s = 1, col = 0xff7a22, o = {}) {
  s = Math.min(s, 2.1);
  const q = mobile ? .62 : 1, n = Math.min(26, (9 + 6 * s) * q) | 0;
  const aim = o.dx || o.dz ? Math.atan2(o.dz, o.dx) : null; for (let i = 0; i < n; i++) { const a = aim !== null && Math.random() < .6 ? aim + rnd(-.7, .7) : rnd(0, 6.3), r = rnd(.2, 1) * s, u = rnd(.1, 1); part(0, x + Math.cos(a) * r * .35, y + u * .3 * s, z + Math.sin(a) * r * .35, Math.cos(a) * r * 6.5, u * 5.5 * s, Math.sin(a) * r * 6.5, rnd(.4, .85) * (1 + s * .12), rnd(.55, 1) * s, col, .9, -1.2); }
  for (let i = 0; i < 5 * q + s * 2; i++) { const a = rnd(0, 6.3); part(1, x, y + .4, z, Math.cos(a) * 3 * s, rnd(2, 5) * s, Math.sin(a) * 3 * s, rnd(1.1, 2.1), rnd(.7, 1.2) * s, s > 1 && i % 3 === 0 ? 0x4a2a18 : 0x24211f, 1.3, -1.1); }
  for (let i = 0; i < (14 + 14 * s) * q; i++) { const a = rnd(0, 6.3), v = rnd(5, 20) * (.6 + s * .35); part(2, x, y + .2, z, Math.cos(a) * v, rnd(3, 15), Math.sin(a) * v, rnd(.35, 1), rnd(.025, .055), col === 0xff7a22 ? 0xffa040 : col, 0, 17); }
  for (let i = 0; i < (6 + 7 * s) * q; i++) { const a = rnd(0, 6.3), r = rnd(.2, 1.4) * s; part(2, x + Math.cos(a) * r, y + rnd(.2, 1.2), z + Math.sin(a) * r, rnd(-1.6, 1.6), rnd(1.5, 4.5), rnd(-1.6, 1.6), rnd(.9, 2.1), rnd(.018, .034), 0xff8a30, 0, 1.6); } if (!o.air) { const m = (7 + 5 * s) * q | 0; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rnd(-.2, .2), v = rnd(7, 11) * s ** .6; part(1, x + Math.cos(a) * .4, .22, z + Math.sin(a) * .4, Math.cos(a) * v, rnd(.1, .7), Math.sin(a) * v, rnd(.7, 1.35), rnd(.34, .6) * s ** .7, FX.dust, 1.5, -.15); } bits(x, .1, z, 5 + 7 * s, 3.5 * s, 7); }
  if (s > .8) for (let i = 0; i < 5 * q; i++) { const a = rnd(0, 6.3), r = s * rnd(.2, .7); part(0, x + Math.cos(a) * r, y + rnd(.8, 1.7) * s, z + Math.sin(a) * r, Math.cos(a) * 1.4, rnd(2, 4.5), Math.sin(a) * 1.4, rnd(.65, 1.05), rnd(.4, .7) * s, col, .9, -.8); }
  part(3, x, y + .6 * s, z, 0, 0, 0, .14, 3.4 * s, col); part(4, x, .07, z, 0, 0, 0, .42, s * .6, col, 5.5); if (!o.air && !o.wet) part(5, x, .025 + Math.random() * .012, z, 0, 0, 0, 13, s * 1.55, 0xff5510);
  flash(x, y + 1.3, z, col, 34 * s + 16, .45, 9 + 5 * s); const w = waves.reduce((a, b) => a.t > b.t ? a : b); if (!waves.some(q => q.t < .12 && q.p.distanceTo(PV.set(x, y, z)) < 5)) { w.t = 0; w.s = s; w.p.set(x, y + .3, z); } FX.shake = Math.min(1.3, FX.shake + .16 * s);
}
// hot debris
const DN = 150, DM = new T.InstancedMesh(new Kit().b(.24, .1, .16, 'grey').geo(), UBI, DN); DM.castShadow = true; DM.frustumCulled = false; scene.add(DM); const DB = Array.from({ length: DN }, () => ({ t: 0 })), DO = new T.Object3D(); let dn = 0;
for (let i = 0; i < DN; i++) DM.setColorAt(i, C3.set(0xffffff));
export function debris(x, y, z, n, col = 0xb0b8c0, sp = 7, s = 1, dx = 0, dz = 0) { for (let i = 0; i < n * (mobile ? .7 : 1); i++) { const k = dn++ % DN, a = dx || dz ? Math.atan2(dz, dx) + rnd(-.75, .75) : rnd(0, 6.3), v = rnd(.3, 1) * sp; DB[k] = { x, y, z, vx: Math.cos(a) * v, vy: rnd(4, 11), vz: Math.sin(a) * v, t: rnd(1.3, 2.8), s: rnd(.5, 1.7) * s, r: rnd(-14, 14), q: rnd(0, 6) }; DM.setColorAt(k, C3.set(col).multiplyScalar(rnd(.6, 1.3))); } DM.instanceColor.needsUpdate = true; }

// ---------- post ----------
const vs = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const qs = new T.Scene(), qm = new T.Mesh(tri), qc = new T.Camera(); qm.frustumCulled = false; qs.add(qm); const sm = (un, fs, o = {}) => new T.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: 'varying vec2 u;\n' + fs, depthTest: false, depthWrite: false, ...o });
const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }), HDR = rt({ depthBuffer: true, samples: 4 }), LDR = rt({ type: T.UnsignedByteType }), RF = rt({ depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), MI = Array.from({ length: 6 }, () => rt()); U.refl.value = RF.texture;
const dnM = sm({ s: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } }, 'uniform sampler2D s; uniform vec2 px; uniform float th; vec3 g(vec2 o){ vec3 c=min(texture2D(s,u+o*px).rgb,vec3(24.)); if(th>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,1.9,l); c/=1.+l*.05; } return c; } void main(){ gl_FragColor=vec4((g(vec2(0.))*4.+g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))/8.,1.); }');
const upM = sm({ s: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D s; uniform vec2 px; vec3 g(float x,float y){ return texture2D(s,u+vec2(x,y)*px).rgb; } void main(){ gl_FragColor=vec4((g(-2.,0.)+g(2.,0.)+g(0.,2.)+g(0.,-2.)+2.*(g(-1.,1.)+g(1.,1.)+g(1.,-1.)+g(-1.,-1.)))/12.*.85,1.); }', { blending: T.AdditiveBlending, transparent: true });
const fin = sm({ s: { value: null }, b: { value: null }, W: { value: Array.from({ length: 5 }, () => new T.Vector4()) }, as: { value: 1 }, t: U.t, hurt: { value: 0 }, fade: { value: 0 }, dk: U.dk, L: U.dl, lc: U.dc }, `uniform sampler2D s,b; uniform float dk; uniform vec4 L[10]; uniform vec3 lc; uniform vec4 W[5]; uniform float as,t,hurt,fade;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec2 v=u; for(int i=0;i<5;i++){ vec2 d=u-W[i].xy; d.x*=as; float l=length(d); float k=smoothstep(.055,0.,abs(l-W[i].z))*W[i].w; v-=normalize(d+1e-5)*vec2(1./as,1.)*k; }
    vec2 c=v-.5; float ca=dot(c,c)*.006+hurt*.004; vec3 q=vec3(texture2D(s,v+c*ca).r,texture2D(s,v).g,texture2D(s,v-c*ca).b); if(dk>.01){ float li=0., wm=0.; for(int i=0;i<10;i++){ if(L[i].w<=0.) continue; vec2 d=(u-L[i].xy)*vec2(as,1.24); float k=smoothstep(L[i].z,L[i].z*.22,length(d))*L[i].w; li=max(li,k)+min(li,k)*.4; wm+=k*step(.5,float(i)); } float pk=max(q.r,max(q.g,q.b)), g=smoothstep(.9,2.6,pk); float f=mix(1.,max(min(li,1.15),.035),dk); vec3 t0=mix(vec3(1.),mix(vec3(.62,.78,1.15),lc,clamp(wm/(li+.001),0.,1.)),dk*(1.-g)); q*=mix(f,1.,g*.9)*t0; }
    q+=texture2D(b,v).rgb*.34*(1.-dk*.35);
    q*=1.32; q=aces(q); float l=dot(q,vec3(.3,.59,.11)); q=mix(vec3(l),q,1.12); q=mix(q*vec3(.97,1.,1.03),q*vec3(1.02,1.,.975),smoothstep(.1,.7,l));
    q*=1.-dot(c,c)*.95; q=mix(q,vec3(.7,.05,.02),hurt*.6*smoothstep(.12,.6,dot(c,c)*1.4)); q=pow(q,vec3(1./2.2)); gl_FragColor=vec4(mix(q,vec3(.02,.03,.04),fade),1.); }`);
// edge smoothing, then a contrast-aware sharpen so fine detail stays crisp
const aa = sm({ s: { value: null }, px: { value: new T.Vector2() }, t: U.t, sh: { value: .7 }, old: { value: 0 } }, `uniform sampler2D s; uniform vec2 px; uniform float t, sh, old; float by(vec2 p){ p=mod(floor(p),4.); float a=mod(p.x+p.y*2.,4.); return (a+mod(p.x*2.+floor(p.y*.5),2.)*4.)/8.-.5; } float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
  void main(){ vec3 m=texture2D(s,u).rgb; if(old>.5){ vec3 k=floor(m*31.+.5+by(gl_FragCoord.xy)*.95)/31.; gl_FragColor=vec4(k,1.); return; } vec3 n=texture2D(s,u+vec2(0.,px.y)).rgb, o=texture2D(s,u-vec2(0.,px.y)).rgb, e=texture2D(s,u+vec2(px.x,0.)).rgb, w=texture2D(s,u-vec2(px.x,0.)).rgb;
    float a=L(texture2D(s,u+vec2(-px.x,px.y)).rgb), b=L(texture2D(s,u+px).rgb), c=L(texture2D(s,u-px).rgb), d=L(texture2D(s,u+vec2(px.x,-px.y)).rgb), l=L(m); float lo=min(l,min(min(a,b),min(c,d))), hi=max(l,max(max(a,b),max(c,d)));
    vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=max((a+b+c+d)*.03,.0078), k=1./(min(abs(v.x),abs(v.y))+r); v=clamp(v*k,-8.,8.)*px; vec3 A=.5*(texture2D(s,u+v*(1./3.-.5)).rgb+texture2D(s,u+v*(2./3.-.5)).rgb), B=A*.5+.25*(texture2D(s,u-v*.5).rgb+texture2D(s,u+v*.5).rgb); float q=L(B); vec3 f=(q<lo||q>hi)?A:B; float ed=smoothstep(.22,.5,hi-lo)*.55; vec3 mn=min(m,min(min(n,o),min(e,w))), mx=max(m,max(max(n,o),max(e,w))), sp=m+(m-(n+o+e+w)*.25)*sh*1.6; sp=clamp(sp,mn-(mx-mn)*.05,mx+(mx-mn)*.05); f=mix(sp,f,ed);
    f+=(fract(sin(dot(u*vec2(917.,1013.)+fract(t)*7.,vec2(12.98,78.23)))*43758.5)-.5)*.014; gl_FragColor=vec4(f,1.); }`);
export const Q = { px: 1, refl: true, lvl: 0, half: false, ms: 4, soft: 0 };
export const retro = v => { Q.old = v; aa.uniforms.old.value = v ? 1 : 0; };
export function size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const dpr = devicePixelRatio || 1, top = Math.min(dpr, mobile ? 2.3 : 2, Math.sqrt((mobile ? 1.9e6 : 3e6) / (w * h))); R3.setPixelRatio(Q.old ? 270 / Math.min(w, h) : Math.max(top * Q.px, Math.min(.7, dpr))); if (HDR.samples !== Q.ms) { HDR.samples = Q.ms; HDR.dispose(); } const sh = Q.lvl > 3 ? SHM * 2 / 3 : SHM; if (key.shadow.mapSize.x !== sh) { key.shadow.mapSize.setScalar(sh); key.shadow.map?.dispose(); key.shadow.map = null; } R3.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const s = R3.getDrawingBufferSize(new T.Vector2()); HDR.setSize(s.x, s.y); LDR.setSize(s.x, s.y); aa.uniforms.px.value.set(1 / s.x, 1 / s.y); aa.uniforms.sh.value = .6 + (1 - Q.px) * .9; const k = mobile ? 3 : 2; RF.setSize(s.x / k | 0, s.y / k | 0); MI.forEach((m, i) => m.setSize(Math.max(2, s.x >> i + 1 + Q.soft), Math.max(2, s.y >> i + 1 + Q.soft))); fin.uniforms.as.value = w / h; }
const pass = (m, t) => { qm.material = m; R3.setRenderTarget(t); R3.render(qs, qc); }, rc = new T.PerspectiveCamera(), BIAS = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
export const hideInMirror = [], before = []; let dfr = 0;
export function draw(tx, ty, tz) {
  flushP(); R3.info.reset(); dfr++; R3.shadowMap.autoUpdate = !Q.half || dfr % 2 === 0; U.rOn.value = Q.refl ? 1 : 0; cam.updateMatrixWorld(); for (const f of before) f(tx, tz);
  if (Q.refl && !Q.menu) { rc.fov = cam.fov; rc.aspect = cam.aspect; rc.near = cam.near; rc.far = 90; rc.updateProjectionMatrix(); rc.position.set(cam.position.x, -cam.position.y, cam.position.z); rc.up.set(0, -1, 0); rc.lookAt(tx, -ty, tz); rc.updateMatrixWorld(); U.rM.value.copy(BIAS).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse); const vis = hideInMirror.map(o => o.visible); hideInMirror.forEach(o => { o.visible = false; }); R3.setRenderTarget(RF); const au = R3.shadowMap.autoUpdate; R3.shadowMap.autoUpdate = false; R3.render(scene, rc); R3.shadowMap.autoUpdate = au; hideInMirror.forEach((o, i) => { o.visible = vis[i]; }); }
  R3.setRenderTarget(HDR); R3.render(scene, cam);
  let src = HDR; MI.forEach((m, i) => { dnM.uniforms.s.value = src.texture; dnM.uniforms.px.value.set(1 / src.width, 1 / src.height); dnM.uniforms.th.value = i ? 0 : 1; pass(dnM, m); src = m; }); R3.autoClear = false; for (let i = 5; i > 0; i--) { upM.uniforms.s.value = MI[i].texture; upM.uniforms.px.value.set(.5 / MI[i].width, .5 / MI[i].height); pass(upM, MI[i - 1]); } R3.autoClear = true;
  waves.forEach((w, i) => { PV.copy(w.p).project(cam); const l = .5 * w.s ** .5 + .15, a = w.t / l; fin.uniforms.W.value[i].set(PV.x * .5 + .5, PV.y * .5 + .5, a * .24 * w.s ** .6, a < 1 ? (1 - a) * .0085 : 0); });
  fin.uniforms.s.value = HDR.texture; fin.uniforms.b.value = MI[0].texture; fin.uniforms.hurt.value = FX.hurt; fin.uniforms.fade.value = FX.fade; pass(fin, LDR); aa.uniforms.s.value = LDR.texture; pass(aa, null);
}
export function tickFx(dt) {
  U.t.value += dt; for (const w of waves) w.t += dt; FX.shake = Math.max(0, FX.shake - dt * 2); FX.hurt = Math.max(0, FX.hurt - dt * 2.2); for (const l of LP) { l.life = Math.max(0, l.life - dt); l.intensity = l.life > 0 ? l.pw * (l.life / l.max) ** 2 : 0; }
  for (let i = 0; i < DN; i++) { const p = DB[i]; if (p.t > 0) { p.t -= dt; p.vy -= 24 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .08) { p.y = .08; p.vy *= -.35; p.vx *= .6; p.vz *= .6; p.r *= .6; } p.q += p.r * dt; DO.position.set(p.x, p.y, p.z); DO.rotation.set(p.q, p.q * .7, 0); DO.scale.setScalar(p.s * Math.min(1, p.t * 3)); if (p.vy > -3 && Math.random() < dt * 9) part(1, p.x, p.y, p.z, 0, .5, 0, .6, .12, 0x3a3634, 1.6); } else DO.scale.setScalar(0); DO.updateMatrix(); DM.setMatrixAt(i, DO.matrix); } DM.instanceMatrix.needsUpdate = true;
}
