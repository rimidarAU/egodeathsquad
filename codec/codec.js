// Codec call viewer. Reads window.CODEC_CALLS (calls.js) and steps through the dialogue.
// Text is written with textContent only; nothing from the data is parsed as HTML.
(function () {
  "use strict";

  var calls = window.CODEC_CALLS || [];
  var lines = [];
  calls.forEach(function (call, ci) {
    (call.lines || []).forEach(function (ln, li) {
      lines.push({ call: ci, index: li, who: ln.who, text: ln.text });
    });
  });

  var SPEAKER = { C: "Colonel (effigy)", S: "Synthsona" };
  var $ = function (id) { return document.getElementById(id); };
  var cur = 0;

  var els = {
    portraitC: document.querySelector('[data-who="C"]'),
    portraitS: document.querySelector('[data-who="S"]'),
    speaker: $("line-speaker"),
    text: $("line-text"),
    counter: $("counter"),
    callLabel: $("call-label"),
    prev: $("prev"),
    next: $("next"),
    transcript: $("transcript"),
    progress: $("progress")
  };

  function setPanel(i) {
    if (!lines.length) return;
    cur = Math.max(0, Math.min(lines.length - 1, i));
    var ln = lines[cur];
    var call = calls[ln.call];
    var lit = ln.who;
    if (els.portraitC) els.portraitC.classList.toggle("on", lit === "C");
    if (els.portraitS) els.portraitS.classList.toggle("on", lit === "S");
    els.speaker.textContent = SPEAKER[lit] || lit;
    els.speaker.className = "speaker " + (lit === "C" ? "is-c" : "is-s");
    els.text.textContent = ln.text;
    els.callLabel.textContent = "Call " + pad(call.n) + " / " + pad(calls.length) + " · " + call.title;
    els.counter.textContent = "Line " + (cur + 1) + " / " + lines.length;
    els.prev.disabled = cur === 0;
    els.next.disabled = cur === lines.length - 1;
    els.progress.style.width = ((cur + 1) / lines.length * 100).toFixed(2) + "%";
    var active = els.transcript.querySelector(".tline.current");
    if (active) active.classList.remove("current");
    var target = els.transcript.querySelector('[data-line="' + cur + '"]');
    if (target) target.classList.add("current");
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function buildTranscript() {
    var frag = document.createDocumentFragment();
    var flat = 0;
    calls.forEach(function (call, ci) {
      var sec = document.createElement("section");
      sec.className = "call";
      sec.id = "call-" + pad(call.n);
      var h = document.createElement("h3");
      h.className = "mono-label call-head";
      h.textContent = "Call " + pad(call.n) + " · " + call.title;
      sec.appendChild(h);
      var ol = document.createElement("ol");
      ol.className = "lines";
      (call.lines || []).forEach(function () {
        var ln = lines[flat];
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tline " + (ln.who === "C" ? "is-c" : "is-s");
        btn.setAttribute("data-line", String(flat));
        var tag = document.createElement("span");
        tag.className = "tag mono-label";
        tag.textContent = ln.who === "C" ? "COL" : "SYN";
        var body = document.createElement("span");
        body.className = "tbody";
        body.textContent = ln.text;
        btn.appendChild(tag);
        btn.appendChild(body);
        (function (idx) {
          btn.addEventListener("click", function () { setPanel(idx); });
        })(flat);
        li.appendChild(btn);
        ol.appendChild(li);
        flat++;
      });
      sec.appendChild(ol);
      frag.appendChild(sec);
    });
    els.transcript.appendChild(frag);
  }

  function init() {
    if (!lines.length) {
      els.text.textContent = "The dialogue did not load. Reload the page.";
      els.prev.disabled = true; els.next.disabled = true;
      return;
    }
    buildTranscript();
    els.prev.addEventListener("click", function () { setPanel(cur - 1); });
    els.next.addEventListener("click", function () { setPanel(cur + 1); });
    document.addEventListener("keydown", function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") setPanel(cur + 1);
      if (e.key === "ArrowLeft") setPanel(cur - 1);
    });
    setPanel(0);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
