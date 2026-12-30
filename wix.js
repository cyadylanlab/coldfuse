// Goes on the web page around Walkable Shepherdstown. When the town asks, it lets the frame fill a phone screen, holds the page still so two thumbs cannot zoom it, and puts everything back afterwards.
(function () {
  if (window.townFrame) return; window.townFrame = 1;
  var here = (document.currentScript ? document.currentScript.src : 'https://cyadylanlab.github.io/coldfuse/wix.js').replace(/[^\/]*$/, ''), home = new URL(here).origin, KEY = 'shepherdstown-keep', frame = null, was = '', y = 0, meta = null, tint = null, view = null, view0 = '', ruler, css = document.createElement('style');
  css.textContent = 'html.cf-on,html.cf-on body{background:#0f3d2e!important;overflow:hidden!important;touch-action:none!important;overscroll-behavior:none!important}html.cf-on body *{visibility:hidden!important}html.cf-on iframe.cf-game{visibility:visible!important;position:fixed!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;transform:none!important;z-index:2147483647!important;background:#0f3d2e!important;touch-action:none!important}';
  document.head.appendChild(css);
  function tell(w, m) { w.postMessage(m, home); }
  function room() { if (frame && ruler) tell(frame.contentWindow, { coldfuse: 'room', tight: innerHeight - ruler.offsetHeight > 24 }); }
  function hold(e) { if (frame && e.cancelable && (e.type !== 'touchmove' || e.touches.length > 1)) e.preventDefault(); }
  ['gesturestart', 'gesturechange', 'touchmove', 'dblclick'].forEach(function (t) { document.addEventListener(t, hold, { passive: false, capture: true }); });
  function on(f) {
    if (frame) return; frame = f; y = scrollY; was = f.getAttribute('style') || ''; f.classList.add('cf-game'); document.documentElement.classList.add('cf-on');
    if (f.showPopover) { f.setAttribute('popover', 'manual'); try { f.showPopover(); } catch (e) { f.removeAttribute('popover'); } }
    // the widest this page can be shown is also the closest: a page that was pinched in goes back to fit, and stays there
    view = document.querySelector('meta[name=viewport]'); if (view) { view0 = view.content; var wide = document.documentElement.clientWidth || innerWidth, fit = Math.max(1, Math.min(screen.width, screen.height) / wide); view.content = view0.replace(/,?\s*(maximum-scale|user-scalable)\s*=\s*[^,;]*/g, '') + ', maximum-scale=' + fit.toFixed(3) + ', user-scalable=no'; }
    meta = document.querySelector('meta[name=theme-color]'); if (meta) tint = meta.content; else { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); tint = null; } meta.content = '#0f3d2e';
    if (!ruler) { ruler = document.createElement('div'); ruler.style.cssText = 'position:absolute;top:0;left:0;width:0;height:100vh;height:100svh;pointer-events:none'; document.body.appendChild(ruler); } room(); setTimeout(room, 400);
  }
  function off() {
    if (!frame) return; var f = frame; frame = null; if (f.hidePopover && f.hasAttribute('popover')) { try { f.hidePopover(); } catch (e) {} f.removeAttribute('popover'); }
    f.classList.remove('cf-game'); document.documentElement.classList.remove('cf-on'); f.setAttribute('style', was); if (view) view.content = view0; if (tint === null) meta.remove(); else meta.content = tint; scrollTo(0, y);
  }
  function kept() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  addEventListener('resize', room);
  addEventListener('message', function (e) {
    var ask = e.data && e.data.coldfuse; if (!ask || e.origin !== home) return;
    var f = [].slice.call(document.querySelectorAll('iframe')).filter(function (i) { return i.contentWindow === e.source; })[0]; if (!f) return;
    // a phone that still holds the game that used to be here is sent to the town
    if (ask === 'hello' && !e.data.town) { if (!f.getAttribute('data-town')) { f.setAttribute('data-town', '1'); f.src = here + 'town.html'; } return; }
    // game controllers only reach a framed page that has been given leave to see them, and that is read when the frame loads
    if (ask === 'hello' && e.data.pad && !f.getAttribute('data-pad')) { f.setAttribute('data-pad', '1'); var al = f.getAttribute('allow') || ''; if (!/gamepad/.test(al)) { f.setAttribute('allow', (al ? al.replace(/;?\s*$/, '; ') : '') + 'gamepad'); f.src = f.src; return; } }
    if (ask === 'hello') tell(e.source, { coldfuse: 'ready', url: location.href.split(/[?#]/)[0], keep: kept() });
    if (ask === 'keep' && e.data.data) { try { var s = JSON.stringify(e.data.data); if (s.length < 1500000) localStorage.setItem(KEY, s); } catch (x) {} }
    if (ask === 'big') on(f);
    if (ask === 'small') off();
  });
})();
