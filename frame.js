// Everything about where the game is running: how fast the graphics chip is, whether it sits inside another page, and how it fills the screen.
export const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
const FRAG = '#version 300 es\nprecision highp float; out vec4 o; void main(){ vec2 p=gl_FragCoord.xy*.01; float a=0.; for(int i=0;i<40;i++){ p=mat2(.8,-.6,.6,.8)*p+vec2(.1); a+=sin(p.x)*cos(p.y); } o=vec4(a*.02,a*.01,0.,.02); }', VERT = '#version 300 es\nvoid main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }';
// Milliseconds for one 512 by 512 pass of a small test shader. A good chip is far below .1, an old laptop is around .3 or more.
export function probe(g) {
  try {
    const sh = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); return q; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VERT)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return 0;
    const tx = g.createTexture(), fb = g.createFramebuffer(), va = g.createVertexArray(), px = new Uint8Array(4); g.bindTexture(g.TEXTURE_2D, tx); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, 512, 512); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tx, 0);
    g.bindVertexArray(va); g.useProgram(p); g.viewport(0, 0, 512, 512); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const go = n => { const t = performance.now(); for (let i = 0; i < n; i++) g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return (performance.now() - t) / n; };
    go(1); let r = go(4); if (r < 5) r = Math.min(go(30), go(30)); g.disable(g.BLEND); g.bindVertexArray(null); g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(null); g.deleteTexture(tx); g.deleteFramebuffer(fb); g.deleteVertexArray(va); g.deleteProgram(p); return r;
  } catch { return 0; }
}

// ---------- filling the screen ----------
// Three ways, best first: the browser's own full screen; the page around us growing the frame (see WIX-SETUP.md); or, only from the hosted game, a tab of its own.
const D = document, el = D.documentElement, can = !!(D.fullscreenEnabled || D.webkitFullscreenEnabled), full = () => !!(D.fullscreenElement || D.webkitFullscreenElement); let host = null, big = false; const subs = [];
export const pageUrl = () => framed ? host || '' : location.href.split(/[?#]/)[0];
export const screen = {
  ok: () => can || !!host || framed && !!window.coldFuseHosted, on: () => full() || big, watch: f => subs.push(f),
  toggle() {
    if (can) { if (full()) (D.exitFullscreen || D.webkitExitFullscreen).call(D); else Promise.resolve((el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' })).catch(() => {}); return; }
    if (host) { big = !big; parent.postMessage({ coldfuse: big ? 'big' : 'small' }, '*'); subs.forEach(f => f(big)); return; }
    window.open(location.href.split(/[?#]/)[0], '_blank');
  }
};
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, () => subs.forEach(f => f(full())));
if (framed) { addEventListener('message', e => { if (e.source !== parent || e.data?.coldfuse !== 'ready') return; host = /^https?:\/\//.test(e.data.url) ? String(e.data.url) : ''; if (host) subs.forEach(f => f(big)); }); const hi = () => { try { parent.postMessage({ coldfuse: 'hello' }, '*'); } catch {} }; hi(); setTimeout(hi, 1500); setTimeout(hi, 5000); }
// How much of the frame can really be seen on the page around it
export function onView(c, f) { if (!framed || !('IntersectionObserver' in window)) return; new IntersectionObserver(l => { const e = l[l.length - 1], h = e.boundingClientRect.height || 1; f(e.isIntersecting ? e.intersectionRect.height : 0, h); }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }).observe(c); }
