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

  /* Hide the controls and the pointer after a few seconds without movement. */
  var idleTimer = null;
  function wake() {
    body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { body.classList.add('idle'); }, 3500);
  }
  ['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach(function (ev) { document.addEventListener(ev, wake, { passive: true }); });
  wake();
})();
