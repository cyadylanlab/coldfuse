// Bundles the game, three.js and the fonts, so it runs with no internet connection.
// www/ is for the iPhone app. web/ is the installable web app: every file in one flat folder, ready to upload.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, readdirSync } from 'node:fs';
const fonts = [['Michroma', 400, 'michroma/files/michroma-latin-400-normal.woff2', 'font-title.woff2'], ...[500, 600, 700].map(w => ['Saira Semi Condensed', w, `saira-semi-condensed/files/saira-semi-condensed-latin-${w}-normal.woff2`, `font-text-${w}.woff2`])];
const pack = (entry, to, define = {}) => build({ entryPoints: [entry], bundle: true, minify: true, format: 'iife', target: 'safari15', outfile: to, define });
async function out(dir, entry, head = '') {
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir); await pack(entry, dir + '/game.js'); let css = '';
  for (const [f, w, from, to] of fonts) { copyFileSync('node_modules/@fontsource/' + from, `${dir}/${to}`); css += `@font-face{font-family:"${f}";font-weight:${w};font-display:swap;src:url(${to}) format("woff2")}`; }
  let h = readFileSync('src/index.html', 'utf8'); h = h.replace(/<link rel="stylesheet"[^>]*>/, `<style>${css}</style>${head}`).replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '').replace('<script type="module" src="./game.js"></script>', dir === 'web' ? '<script src="boot.js"></script>' : '<script src="game.js"></script>');
  if (/https?:\/\/(?!www\.w3\.org)/.test(h)) throw new Error('index.html still points at the internet'); writeFileSync(dir + '/index.html', h);
}
await out('www', 'src/app.js');
const about = 'Bombs, combos and creatures an AI put back together wrong. Ten missions and an endless pit.';
await out('web', 'src/game.js', `\n<meta name="description" content="${about}"><meta property="og:title" content="Cold Fuse"><meta property="og:description" content="${about}"><meta property="og:image" content="share.jpg"><meta name="theme-color" content="#0b0f13"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Cold Fuse"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>try{if(self!==top)document.documentElement.classList.add('cover')}catch{document.documentElement.classList.add('cover')}</script>
<style>.cover,.cover body{overscroll-behavior:auto;touch-action:pan-y pinch-zoom}.cover #title{background:linear-gradient(#0b0f1370,#0b0f1300 24%,#0b0f1300 48%,#0b0f13d9 82%),#0b0f13 url(cover-tall.webp) 50% 20%/cover;touch-action:pan-y pinch-zoom}@media(orientation:landscape){.cover #title{background:linear-gradient(90deg,#0b0f13c8,#0b0f1360 34%,#0b0f1300 58%),#0b0f13 url(cover-wide.webp) 50% 30%/cover}}.cover #lname,.cover #gearL,.cover #levels,.cover #diffB,.cover #suitB,.cover .fsb{display:none}</style>`);
for (const f of ['icon-192.png', 'icon-512.png', 'icon-mask.png', 'apple-touch-icon.png', 'share.jpg', 'cover-tall.webp', 'cover-wide.webp']) copyFileSync('assets/web/' + f, 'web/' + f);
writeFileSync('web/manifest.webmanifest', JSON.stringify({ name: 'Cold Fuse', short_name: 'Cold Fuse', description: about, id: './', start_url: './', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'], background_color: '#0b0f13', theme_color: '#0b0f13', categories: ['games'], icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
{ const g = readFileSync('web/game.js'), V = createHash('sha1').update(g).digest('hex').slice(0, 8); await pack('src/boot.js', 'web/boot.js', { __V__: JSON.stringify(V), __SIZE__: String(g.length) }); const b = createHash('sha1').update(readFileSync('web/boot.js')).digest('hex').slice(0, 8); writeFileSync('web/index.html', readFileSync('web/index.html', 'utf8').replace('src="boot.js"', `src="boot.js?v=${b}"`)); }
const files = readdirSync('web').filter(f => f !== 'share.jpg').sort(), tag = createHash('sha1'); for (const f of files) tag.update(readFileSync('web/' + f)); const v = tag.digest('hex').slice(0, 10);
writeFileSync('web/sw.js', `// Keeps a full copy of the game on the phone so it opens offline. A new upload replaces it the next time the game is opened.
const V = 'cold-fuse-${v}', FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('cold-fuse-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)))); });
`); console.log('Built www/ and web/, version ' + v);
