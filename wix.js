// Goes on the web page around Cold Fuse. When the game asks, it lets the game's frame fill an iPhone screen, darkens the page behind it, and puts everything back afterwards.
(function () {
  var home = new URL(document.currentScript ? document.currentScript.src : 'https://cyadylanlab.github.io').origin, frame = null, was = '', y = 0, meta = null, tint = null, ruler, css = document.createElement('style');
  css.textContent = 'html.cf-on,html.cf-on body{background:#0b0f13!important;overflow-x:hidden!important}html.cf-on body{min-height:300vh!important}html.cf-on body *{visibility:hidden!important}html.cf-on iframe.cf-game{visibility:visible!important;position:fixed!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;transform:none!important;z-index:2147483647!important;background:#0b0f13!important}';
  document.head.appendChild(css);
  function tell(w, m) { w.postMessage(m, home); }
  function room() { if (frame && ruler) tell(frame.contentWindow, { coldfuse: 'room', tight: innerHeight - ruler.offsetHeight > 24 }); }
  function on(f) {
    if (frame) return; frame = f; y = scrollY; was = f.getAttribute('style') || ''; f.classList.add('cf-game'); document.documentElement.classList.add('cf-on');
    if (f.showPopover) { f.setAttribute('popover', 'manual'); try { f.showPopover(); } catch (e) { f.removeAttribute('popover'); } }
    meta = document.querySelector('meta[name=theme-color]'); if (meta) tint = meta.content; else { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); tint = null; } meta.content = '#0b0f13';
    if (!ruler) { ruler = document.createElement('div'); ruler.style.cssText = 'position:absolute;top:0;left:0;width:0;height:100vh;height:100svh;pointer-events:none'; document.body.appendChild(ruler); } room();
  }
  function off() {
    if (!frame) return; var f = frame; frame = null; if (f.hidePopover && f.hasAttribute('popover')) { try { f.hidePopover(); } catch (e) {} f.removeAttribute('popover'); }
    f.classList.remove('cf-game'); document.documentElement.classList.remove('cf-on'); f.setAttribute('style', was); if (tint === null) meta.remove(); else meta.content = tint; scrollTo(0, y);
  }
  addEventListener('resize', room);
  addEventListener('message', function (e) {
    var ask = e.data && e.data.coldfuse; if (!ask || e.origin !== home) return;
    var f = [].slice.call(document.querySelectorAll('iframe')).filter(function (i) { return i.contentWindow === e.source; })[0]; if (!f) return;
    if (ask === 'hello') tell(e.source, { coldfuse: 'ready', url: location.href.split(/[?#]/)[0] });
    if (ask === 'big') on(f);
    if (ask === 'small') off();
  });
})();
