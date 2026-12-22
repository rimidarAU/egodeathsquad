/* Loaded before /defcon/sim.js, on this page only. Two jobs, neither changing the simulation file:
   1. Arc colours: the simulation sets them with setAttribute('style', ...) on SVG elements. This applies
      the same value through element.style, which the Content-Security-Policy allows.
   2. Scoreboard swatches: the simulation writes its scoreboard with innerHTML, containing
      <i style="background:..."> markup. The policy blocks that, so the markup is rewritten to a data
      attribute and the colour is applied through element.style after the write. Output is unchanged. */
(function () {
  'use strict';
  var SVG = 'http://www.w3.org/2000/svg';

  var setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (name === 'style' && this.namespaceURI === SVG) { this.style.cssText = String(value); return; }
    return setAttr.call(this, name, value);
  };

  var desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  if (desc && desc.set) {
    Object.defineProperty(Element.prototype, 'innerHTML', {
      configurable: true,
      get: desc.get,
      set: function (value) {
        var html = String(value).replace(/ style="background:([^"]*)"/g, ' data-bg="$1"');
        desc.set.call(this, html);
        var swatches = this.querySelectorAll('[data-bg]');
        for (var i = 0; i < swatches.length; i++) swatches[i].style.background = swatches[i].getAttribute('data-bg');
      }
    });
  }
})();
