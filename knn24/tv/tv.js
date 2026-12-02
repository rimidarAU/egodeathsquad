/* KNN 24 TV view: fits the picture to the screen, and offers fullscreen and casting. */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var fullBtn = document.getElementById('tv-full');
  var castBtn = document.getElementById('tv-cast');
  var startBtn = document.getElementById('start');

  /* The picture is laid out at 1280 x 720 and scaled to the largest size that fits. */
  function fit() {
    var w = window.innerWidth || root.clientWidth, h = window.innerHeight || root.clientHeight;
    root.style.setProperty('--fit', Math.min(w / 1280, h / 720).toFixed(4));
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  fit();

  /* Fullscreen */
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function toggleFull() {
    if (isFull()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      var req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (req) { var p = req.call(root); if (p && p.catch) p.catch(function () {}); }
    }
  }
  function showFull() { if (fullBtn) fullBtn.textContent = isFull() ? 'Exit fullscreen' : 'Fullscreen'; fit(); }
  if (fullBtn) {
    if (root.requestFullscreen || root.webkitRequestFullscreen) fullBtn.addEventListener('click', toggleFull);
    else fullBtn.hidden = true;      // iPhone: no fullscreen for pages; use Add to Home Screen or AirPlay mirroring
  }
  document.addEventListener('fullscreenchange', showFull);
  document.addEventListener('webkitfullscreenchange', showFull);
  document.addEventListener('dblclick', toggleFull);
  document.addEventListener('keydown', function (e) { if (e.key === 'f' || e.key === 'F') toggleFull(); });

  /* Casting: where the browser can present a page on another screen (Chrome and Edge, to a Chromecast
     or cast-ready TV), offer it. The TV shows this same page. */
  if (castBtn && window.PresentationRequest) {
    var request = null;
    try { request = new PresentationRequest([location.href.split('#')[0]]); } catch (e) { request = null; }
    if (request) {
      castBtn.hidden = false;
      castBtn.addEventListener('click', function () {
        var p = request.start();
        if (p && p.catch) p.catch(function () {});     // cancelled, or no screen found
      });
    }
  }
  /* When this page is the one being shown on the TV, nobody can press Start there: try to begin at once. */
  if (navigator.presentation && navigator.presentation.receiver && startBtn) {
    setTimeout(function () { startBtn.click(); }, 500);
  }

  /* Keep the screen awake while the broadcast is up. */
  var lock = null;
  function stayAwake() {
    if (!navigator.wakeLock || document.hidden) return;
    navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () {});
  }
  document.addEventListener('visibilitychange', stayAwake);
  if (startBtn) startBtn.addEventListener('click', stayAwake);

  /* "Watch on a TV" panel */
  var help = document.getElementById('tv-help');
  var helpOpen = document.getElementById('tv-help-open');
  var helpClose = document.getElementById('tv-help-close');
  function helpShown() { return !!help && !help.hidden; }
  function setHelp(on) {
    if (!help) return;
    help.hidden = !on;
    if (helpOpen) helpOpen.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { if (helpClose) helpClose.focus(); }
    else if (helpOpen) helpOpen.focus();
    wake();
  }
  if (helpOpen) helpOpen.addEventListener('click', function () { setHelp(!helpShown()); });
  if (helpClose) helpClose.addEventListener('click', function () { setHelp(false); });

  /* Remote controls. A TV browser has no mouse: OK must start the broadcast, the arrows must reach the
     controls, and Back must close the panel. */
  function started() { return !startBtn || startBtn.classList.contains('done'); }
  function barItems() {
    var all = document.querySelectorAll('#tv-bar button, #tv-bar a'), out = [];
    for (var i = 0; i < all.length; i++) if (!all[i].hidden) out.push(all[i]);
    return out;
  }
  if (startBtn && !started()) { try { startBtn.focus(); } catch (e) { /* not focusable yet */ } }
  document.addEventListener('keydown', function (e) {
    var k = e.key, code = e.keyCode;
    var back = k === 'Escape' || k === 'GoBack' || k === 'BrowserBack' || code === 461 || code === 10009;
    if (back && helpShown()) { setHelp(false); e.preventDefault(); return; }
    if (helpShown()) return;
    var left = k === 'ArrowLeft' || code === 37, right = k === 'ArrowRight' || code === 39;
    var up = k === 'ArrowUp' || code === 38, down = k === 'ArrowDown' || code === 40;
    if (!(left || right || up || down)) return;
    var items = barItems(), at = items.indexOf(document.activeElement);
    if (down && !started()) { startBtn.focus(); }
    else if (at < 0) { if (items[0]) items[0].focus(); }
    else if (left) { items[(at + items.length - 1) % items.length].focus(); }
    else if (right) { items[(at + 1) % items.length].focus(); }
    e.preventDefault();
  });

  /* Hide the controls and the pointer after a few seconds without movement. A hidden control must not keep
     the focus, or OK on a remote would press a button nobody can see. */
  var idleTimer = null;
  function wake() {
    body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (helpShown()) return;
      var a = document.activeElement;
      if (a && a.closest && a.closest('#tv-bar')) a.blur();
      body.classList.add('idle');
    }, 3500);
  }
  ['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach(function (ev) { document.addEventListener(ev, wake, { passive: true }); });
  wake();
})();
