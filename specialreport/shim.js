/* Loaded before /defcon/sim.js. The simulation sets arc colours with setAttribute('style', ...) on SVG
   elements, which this page's Content-Security-Policy blocks. This applies the same value through the
   CSSOM (element.style), which the policy allows. The simulation file itself is unchanged. */
(function () {
  'use strict';
  var SVG = 'http://www.w3.org/2000/svg';
  var orig = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (name === 'style' && this.namespaceURI === SVG) { this.style.cssText = String(value); return; }
    return orig.call(this, name, value);
  };
})();
