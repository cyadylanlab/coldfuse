// Starts the game on the web. On its own page it loads straight away. Inside another page it shows a light cover and loads nothing heavy until someone presses Play.
const $ = i => document.getElementById(i), D = document, go = $('go'), btns = D.querySelector('#title .btns'), framed = D.documentElement.classList.contains('cover'), touch = matchMedia('(pointer:coarse)').matches, V = __V__, SIZE = __SIZE__;
window.coldFuseHosted = true;
const gl = (() => { try { const g = D.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } })();
const keep = () => { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {}); };
const run = src => new Promise((ok, no) => { const s = D.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; D.body.append(s); });
async function load() {
  go.disabled = true; go.textContent = 'Loading...'; const url = 'game.js?v=' + V;
  try {
    const r = await fetch(url), b = []; if (!r.ok) throw new Error(r.status); let n = 0, w = -1; const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; b.push(value); n += value.length; const p = Math.min(99, n / SIZE * 100 | 0); if (p > w + 3) { w = p; go.textContent = `Loading ${p}%`; } }
    go.textContent = 'Almost there...'; await new Promise(f => setTimeout(f, 60)); const u = URL.createObjectURL(new Blob(b, { type: 'text/javascript' })); await run(u); URL.revokeObjectURL(u);
  } catch { await run(url); }
  D.documentElement.classList.remove('cover'); if (framed) keep();
}
if (!gl) { go.textContent = 'This browser cannot show 3D. Try Chrome, Safari or Edge.'; go.style.fontSize = '16px'; }
else if (framed) {
  $('blurb').textContent = 'Bombs, combos and creatures an AI put back together wrong.'; go.disabled = false; go.textContent = 'Play';
  go.onclick = () => { if (/Android/.test(navigator.userAgent) && D.fullscreenEnabled) D.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); load().catch(() => { go.disabled = false; go.textContent = 'Could not load. Tap to retry'; go.onclick = () => location.reload(); }); };
} else {
  addEventListener('load', keep); const alone = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (!alone) { const b = D.createElement('button'); b.id = 'inst'; b.textContent = 'Put it on your home screen'; b.style.cssText = 'flex:1 1 100%;min-height:44px;font-size:16px;color:var(--sil);text-shadow:0 1px 0 #000,0 0 6px #000;text-decoration:underline;text-underline-offset:4px'; let ask = null; const add = () => btns.append(b);
    if (ios) { add(); b.onclick = () => { b.textContent = 'Tap the Share button, then Add to Home Screen'; b.style.textDecoration = 'none'; }; } else { addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; add(); }); b.onclick = async () => { ask?.prompt(); const r = await ask?.userChoice; if (r?.outcome === 'accepted') b.remove(); }; } addEventListener('appinstalled', () => b.remove()); }
  load().catch(() => { go.disabled = false; go.textContent = 'Could not load. Tap to retry'; go.onclick = () => location.reload(); });
}
