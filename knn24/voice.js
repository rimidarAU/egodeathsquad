/* KNN 24 voices: a small formant speech synthesiser, written for this page.

   text -> words -> phonemes (lexicon.js, with letter-to-sound rules as a fallback)
        -> accent rules for the speaker -> durations and pitch
        -> a source-filter synthesiser (glottal pulses and noise through formant resonators)
        -> Float32Array of samples.

   Two speakers:
     a  Margit  English with a light French inflection: "th" towards "z", soft "h", a back "r",
                tenser vowels, flatter word stress and a lift on the last syllable of a phrase.
     b  Teodor  English with a light Virginia colouring: "I" flattened towards "ah", a slight drawl,
                softened "r" after vowels, "pen" towards "pin", "-ing" towards "-in".

   It is a synthetic voice and sounds like one. Nothing here uses the network. */
(function (root) {
  'use strict';

  var SR = 22050;
  var FRAME = 0.005;            // control rate: 5 ms

  /* Mix levels, found by ear-free calibration against a speech recogniser. */
  var TUNE = { asp: 0.06, fric: 0.5, voice: 0.6, nasal: 0.5, nasalKeep: 0.8, preemph: 0.9, b1: 60, b2: 90, b3: 140, burst: 1.0, vdur: 1.1, weak: 0.45, weakHz: 0.45 };

  /* ---------- phoneme tables (formants in Hz for an adult male; scaled per voice) ---------- */
  var VOWELS = {
    IY: { f: [270, 2290, 3010], d: 0.115 },
    IH: { f: [390, 1990, 2550], d: 0.080 },
    EH: { f: [530, 1840, 2480], d: 0.095 },
    AE: { f: [660, 1720, 2410], d: 0.125 },
    AA: { f: [730, 1090, 2440], d: 0.130 },
    AO: { f: [570, 840, 2410], d: 0.130 },
    UH: { f: [440, 1020, 2240], d: 0.085 },
    UW: { f: [300, 870, 2240], d: 0.115 },
    AH: { f: [640, 1190, 2390], d: 0.090 },
    AX: { f: [500, 1500, 2500], d: 0.055 },
    ER: { f: [490, 1350, 1690], d: 0.115 },
    EY: { f: [480, 1900, 2520], g: [330, 2200, 2750], d: 0.150 },
    AY: { f: [730, 1200, 2500], g: [400, 1950, 2550], d: 0.165 },
    OW: { f: [520, 1000, 2400], g: [360, 820, 2300], d: 0.150 },
    AW: { f: [720, 1350, 2450], g: [420, 900, 2300], d: 0.170 },
    OY: { f: [550, 850, 2400], g: [380, 1900, 2500], d: 0.170 }
  };
  var CONS = {
    W:  { type: 'glide', f: [300, 700, 2200], d: 0.060 },
    Y:  { type: 'glide', f: [280, 2250, 3000], d: 0.055 },
    R:  { type: 'glide', f: [420, 1150, 1500], d: 0.065 },
    L:  { type: 'glide', f: [380, 1000, 2800], d: 0.060, amp: 0.75 },
    RR: { type: 'glide', f: [450, 1250, 2400], d: 0.055, amp: 0.7, nf: 1500, nb: 900, na: 0.05 },   // back, lightly fricated r
    XR: { type: 'glide', f: [480, 1300, 2050], d: 0.040, amp: 0.8 },                               // softened r after a vowel
    M:  { type: 'nasal', f: [270, 1000, 2300], d: 0.065 },
    N:  { type: 'nasal', f: [270, 1700, 2600], d: 0.060 },
    NG: { type: 'nasal', f: [270, 2200, 2800], d: 0.070 },
    S:  { type: 'fric', nf: 5800, nb: 2400, na: 0.50, d: 0.100 },
    SH: { type: 'fric', nf: 2900, nb: 1500, na: 0.60, d: 0.105 },
    F:  { type: 'fric', nf: 3200, nb: 5000, na: 0.10, d: 0.090 },
    TH: { type: 'fric', nf: 2600, nb: 4500, na: 0.07, d: 0.085 },
    Z:  { type: 'fric', nf: 5800, nb: 2400, na: 0.30, d: 0.075, voiced: true },
    ZH: { type: 'fric', nf: 2900, nb: 1500, na: 0.38, d: 0.075, voiced: true },
    V:  { type: 'fric', nf: 3200, nb: 5000, na: 0.05, d: 0.060, voiced: true },
    DH: { type: 'fric', nf: 2600, nb: 4500, na: 0.03, d: 0.045, voiced: true },
    HH: { type: 'asp', d: 0.060 },
    P:  { type: 'stop', nf: 1000, nb: 2500, na: 0.45, locus: 800,  asp: 0.045 },
    T:  { type: 'stop', nf: 4200, nb: 2500, na: 0.70, locus: 1800, asp: 0.050 },
    K:  { type: 'stop', nf: 2000, nb: 900,  na: 0.80, locus: 2300, asp: 0.055 },
    B:  { type: 'stop', nf: 1000, nb: 2500, na: 0.35, locus: 800,  voiced: true },
    D:  { type: 'stop', nf: 4200, nb: 2500, na: 0.50, locus: 1800, voiced: true },
    G:  { type: 'stop', nf: 2000, nb: 900,  na: 0.60, locus: 2300, voiced: true },
    CH: { type: 'affr', nf: 2900, nb: 1500, na: 0.55, d: 0.085 },
    JH: { type: 'affr', nf: 2900, nb: 1500, na: 0.35, d: 0.065, voiced: true }
  };
  var VOICELESS = { P: 1, T: 1, K: 1, F: 1, TH: 1, S: 1, SH: 1, CH: 1, HH: 1 };
  var SIBILANT = { S: 1, Z: 1, SH: 1, ZH: 1, CH: 1, JH: 1 };
  var NASAL = { M: 1, N: 1, NG: 1 };

  /* little words that are not stressed in running speech */
  var FUNCTION_WORDS = {};
  ('a an the of to and in is it that was for on with as at by he she we you they are has have had be been or but i my your his her its ' +
   'our their this there from will would can could do does did so if than then them me us him were am which who what when where how').split(' ')
    .forEach(function (w) { FUNCTION_WORDS[w] = true; });
  var REDUCED = { the: 'DH AX', a: 'AX', an: 'AX N', of: 'AX V', to: 'T AX', and: 'AX N D', 'for': 'F ER', as: 'AX Z', at: 'AX T', that: 'DH AX T', was: 'W AX Z', from: 'F R AX M', than: 'DH AX N', them: 'DH AX M', us: 'AX S', can: 'K AX N', have: 'HH AX V', had: 'HH AX D', has: 'HH AX Z', were: 'W ER' };

  /* ---------- text to words ---------- */
  var ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numberWords(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
    if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + numberWords(n % 100) : '');
    if (n < 1000000) return numberWords(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + numberWords(n % 1000) : '');
    return String(n).split('').map(function (d) { return ONES[+d]; }).join(' ');
  }

  function tokenize(text) {
    var t = String(text).replace(/[‘’]/g, "'")
      .replace(/\d+/g, function (m) { return ' ' + numberWords(parseInt(m, 10)) + ' '; })
      .toLowerCase().replace(/[-–—/]/g, ' ');
    return t.match(/[a-z]+(?:'[a-z]+)*|[.,;:!?]/g) || [];
  }

  /* ---------- letters to sounds, for any word the lexicon does not have ---------- */
  var DIGRAPHS = [
    ['tion', 'SH AH0 N'], ['sion', 'ZH AH0 N'], ['ough', 'AO1'], ['igh', 'AY1'], ['tch', 'CH'], ['dge', 'JH'],
    ['sh', 'SH'], ['ch', 'CH'], ['th', 'TH'], ['ph', 'F'], ['wh', 'W'], ['ck', 'K'], ['ng', 'NG'], ['qu', 'K W'],
    ['ee', 'IY1'], ['ea', 'IY1'], ['oo', 'UW1'], ['ou', 'AW1'], ['ow', 'OW1'], ['ai', 'EY1'], ['ay', 'EY1'],
    ['oi', 'OY1'], ['oy', 'OY1'], ['au', 'AO1'], ['aw', 'AO1'], ['oa', 'OW1'], ['ie', 'IY1'], ['ei', 'EY1'],
    ['er', 'ER0'], ['ar', 'AA1 R'], ['or', 'AO1 R'], ['ir', 'ER1'], ['ur', 'ER1'], ['kn', 'N'], ['wr', 'R'], ['ll', 'L'], ['ss', 'S']
  ];
  var LETTERS = { b: 'B', c: 'K', d: 'D', f: 'F', g: 'G', h: 'HH', j: 'JH', k: 'K', l: 'L', m: 'M', n: 'N', p: 'P', q: 'K', r: 'R', s: 'S', t: 'T', v: 'V', w: 'W', x: 'K S', z: 'Z' };
  var SHORT = { a: 'AE1', e: 'EH1', i: 'IH1', o: 'AA1', u: 'AH1', y: 'IH1' };
  var LONG = { a: 'EY1', e: 'IY1', i: 'AY1', o: 'OW1', u: 'UW1', y: 'AY1' };
  function lettersToSounds(word) {
    var out = [], i = 0, n = word.length;
    while (i < n) {
      var hit = null;
      for (var k = 0; k < DIGRAPHS.length; k++) {
        if (word.substr(i, DIGRAPHS[k][0].length) === DIGRAPHS[k][0]) { hit = DIGRAPHS[k]; break; }
      }
      if (hit) { out.push(hit[1]); i += hit[0].length; continue; }
      var ch = word[i], next = word[i + 1] || '', after = word[i + 2] || '';
      if ('aeiouy'.indexOf(ch) >= 0) {
        if (ch === 'e' && i === n - 1 && n > 2) { i++; continue; }                              // silent final e
        if (ch === 'y' && i === 0) { out.push('Y'); i++; continue; }
        if (ch === 'y' && i === n - 1) { out.push(n <= 3 ? 'AY1' : 'IY0'); i++; continue; }
        var magicE = next && 'aeiouy'.indexOf(next) < 0 && after === 'e' && i + 2 === n - 1;     // a_e, i_e, o_e
        out.push(magicE ? LONG[ch] : SHORT[ch]);
      } else if (ch === 'c' && 'eiy'.indexOf(next) >= 0) out.push('S');
      else if (ch === 'g' && next === 'e' && i + 1 === n - 1) out.push('JH');
      else if (LETTERS[ch] && !(ch === next)) out.push(LETTERS[ch]);
      else if (LETTERS[ch] && ch === next) { /* doubled consonant: say it once */ }
      i++;
    }
    var phones = out.join(' ').split(' ').filter(Boolean), seenStress = false;
    return phones.map(function (p) {                // one main stress, on the first vowel
      if (/1$/.test(p)) { if (seenStress) return p.replace('1', '0'); seenStress = true; }
      return p;
    });
  }

  function lookup(word, lex) {
    if (lex[word]) return lex[word].split(' ');
    var m = /^(.*?)(?:'s|s)$/.exec(word);
    if (m && lex[m[1]]) {
      var base = lex[m[1]].split(' '), last = base[base.length - 1].replace(/\d/, '');
      return base.concat(SIBILANT[last] ? ['IH0', 'Z'] : VOICELESS[last] ? ['S'] : ['Z']);
    }
    if (/^[a-z]$/.test(word) && lex['letter_' + word]) return lex['letter_' + word].split(' ');
    return lettersToSounds(word.replace(/'/g, ''));
  }

  /* ---------- voices ---------- */
  function blend(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function isVowel(p) { return p && !!VOWELS[p.ph]; }

  /* Margit: a light French inflection */
  function accentFrench(items, voice) {
    var on = voice.french || {};
    for (var i = 0; i < items.length; i++) {
      var p = items[i], next = items[i + 1];
      if (p.pause) continue;
      if (p.ph === 'DH' && p.wordStart && on.dh) { p.ph = 'Z'; p.amp = 0.6; p.durScale = 0.75; }      // "the" towards "ze"
      else if (p.ph === 'TH' && p.wordEnd && on.th) { p.ph = 'S'; p.amp = 0.6; }                       // "with", "mouth"
      else if (p.ph === 'HH' && on.h) { p.amp = on.h; p.durScale = 0.7; }                              // soft h
      else if (p.ph === 'R' && on.r) { p.f = blend(CONS.R.f, CONS.RR.f, on.r); }                       // r moved part-way back
      else if (p.ph === 'IH' && p.stress && on.vowels) { p.f = blend(VOWELS.IH.f, VOWELS.IY.f, 0.5 * on.vowels); }   // "is" towards "eez"
      else if (p.ph === 'AE' && on.vowels) { p.f = blend(VOWELS.AE.f, VOWELS.AA.f, 0.35 * on.vowels); }
      else if (p.ph === 'UH' && on.vowels) { p.f = blend(VOWELS.UH.f, VOWELS.UW.f, 0.5 * on.vowels); }
      else if ((p.ph === 'EY' || p.ph === 'OW') && on.vowels) { p.g = blend(VOWELS[p.ph].g, VOWELS[p.ph].f, 0.65 * on.vowels); }   // purer vowels
      else if (p.ph === 'ER' && on.r) { p.f = blend(VOWELS.ER.f, [450, 1400, 2300], on.r); }
      else if (p.ph === 'AX' && on.schwa) { p.durScale = 1.25; }                                       // unstressed vowels not swallowed
      if (p.ph === 'NG' && p.wordEnd && next && !next.pause) { p.durScale = 1.1; }
    }
  }

  /* Teodor: a light Virginia colouring */
  function accentVirginia(items) {
    for (var i = 0; i < items.length; i++) {
      var p = items[i], prev = items[i - 1], next = items[i + 1];
      if (p.pause) continue;
      var nextPh = next && !next.pause ? next.ph : null;
      if (p.ph === 'AY' && (!nextPh || !VOICELESS[nextPh] || p.wordEnd)) {
        p.g = blend(VOWELS.AY.f, VOWELS.AY.g, 0.35);                                              // "time" towards "tahm"
      } else if (p.ph === 'AW') {
        p.f = nextPh && VOICELESS[nextPh] ? [560, 1350, 2450] : [750, 1550, 2450];                // "about", "house"
      } else if (p.ph === 'EH' && NASAL[nextPh]) {
        p.ph = 'IH';                                                                              // "pen" towards "pin"
      } else if (p.ph === 'OW') {
        p.f = [520, 1250, 2400];
      } else if (p.ph === 'NG' && p.wordEnd && prev && prev.ph === 'IH' && !prev.stress && p.syllables > 1) {
        p.ph = 'N';                                                                               // "-ing" towards "-in"
      } else if (p.ph === 'R' && prev && isVowel(prev) && !(nextPh && VOWELS[nextPh] && !p.wordEnd)) {
        p.ph = 'XR';                                                                              // softened r after a vowel
      } else if (p.ph === 'ER') {
        p.f = [490, 1350, 1900];
      }
      if (isVowel(p) && p.stress === 1) {
        p.durScale = (p.durScale || 1) * 1.22;                                                    // the drawl
        if ((p.ph === 'IH' || p.ph === 'EH' || p.ph === 'AE') && !p.g) p.g = blend(VOWELS[p.ph].f, VOWELS.AX.f, 0.4);
      }
    }
  }

  var VOICES = {
    // the French rules are applied at partial strength: an inflection, not a caricature
    a: { f0: 185, scale: 1.15, rate: 1.0, breath: 0.03, tilt: 1, accent: accentFrench,
         stressLift: 0.09, finalLift: 0.10, contRise: 1.16, evenStress: false, finalStretch: 1.45, range: 1.0,
         french: { dh: 1, th: 1, h: 0.35, r: 0.45, vowels: 0.4, schwa: 1 } },
    b: { f0: 112, scale: 1.0, rate: 1.1, breath: 0.012, tilt: 1, accent: accentVirginia,
         stressLift: 0.15, finalLift: 0, contRise: 1.07, evenStress: false, range: 1.15 },
    // plain voice with no accent rules, used only for testing the engine
    n: { f0: 120, scale: 1.0, rate: 1.0, breath: 0.012, tilt: 1, accent: function () {},
         stressLift: 0.12, finalLift: 0, contRise: 1.06, evenStress: false, range: 1.0 }
  };

  /* ---------- from text to a list of timed phonemes ---------- */
  function plan(text, voice, lex) {
    var tokens = tokenize(text), items = [], wordIndex = 0;
    tokens.forEach(function (tok) {
      if (/^[.,;:!?]$/.test(tok)) { items.push({ pause: tok }); return; }
      var func = !!FUNCTION_WORDS[tok];
      var phones = (func && REDUCED[tok] ? REDUCED[tok].split(' ') : lookup(tok, lex));
      var syllables = phones.filter(function (p) { return VOWELS[p.replace(/\d/, '')]; }).length;
      phones.forEach(function (raw, k) {
        var stressDigit = /\d/.exec(raw), ph = raw.replace(/\d/, '');
        var stress = stressDigit ? +stressDigit[0] : 0;
        if (func && syllables <= 1) stress = 0;
        if (ph === 'AH' && stress === 0) ph = 'AX';
        if (!VOWELS[ph] && !CONS[ph]) return;
        items.push({ ph: ph, stress: stress, word: wordIndex, wordStart: k === 0, wordEnd: k === phones.length - 1, func: func, syllables: syllables });
      });
      wordIndex++;
    });
    if (!items.length || !items[items.length - 1].pause) items.push({ pause: '.' });
    if (voice.accent) voice.accent(items, voice);
    return items;
  }

  /* Pitch: declination over each phrase, lifts on stressed syllables, and a tune at the end. */
  function assignPitch(items, voice) {
    var start = 0;
    for (var i = 0; i < items.length; i++) {
      if (!items[i].pause) continue;
      var vowels = [];
      for (var k = start; k < i; k++) if (isVowel(items[k])) vowels.push(items[k]);
      var n = vowels.length, mark = items[i].pause, seenStress = false;
      vowels.forEach(function (v, idx) {
        var pos = n > 1 ? idx / (n - 1) : 0;
        var f = 1.08 - 0.18 * pos;                                         // declination
        if (v.stress === 1) { f *= 1 + voice.stressLift * (seenStress ? 1 : 1.4); seenStress = true; }
        else if (v.stress === 0) f *= 0.97;
        v.f0 = 1 + (f - 1) * voice.range;
      });
      if (n) {
        var last = vowels[n - 1];
        last.durScale = (last.durScale || 1) * (voice.finalStretch || (voice.evenStress ? 1.5 : 1.3));   // phrase-final lengthening
        if (voice.finalLift) last.f0 *= 1 + voice.finalLift;                     // lift on the last syllable
        if (mark === '?') last.f0End = last.f0 * 1.4;
        else if (mark === '.' || mark === '!') last.f0End = last.f0 * (voice.evenStress ? 0.78 : 0.7);
        else last.f0End = last.f0 * voice.contRise;                              // "more to come"
      }
      start = i + 1;
    }
  }

  var PAUSES = { ',': 0.16, ';': 0.22, ':': 0.22, '.': 0.30, '!': 0.30, '?': 0.30 };

  /* Turns timed phonemes into synthesiser segments. */
  function segments(items, voice) {
    var segs = [{ dur: 0.09 }], S = voice.scale, rate = voice.rate;     // a short lead-in, so the first sound is not clipped
    function scaled(f) { return [f[0] * S, f[1] * S, f[2] * S]; }
    for (var i = 0; i < items.length; i++) {
      var p = items[i], prev = items[i - 1], next = items[i + 1];
      if (p.pause) { segs.push({ dur: PAUSES[p.pause] || 0.2 }); continue; }
      var nextPh = next && !next.pause ? next.ph : null, prevPh = prev && !prev.pause ? prev.ph : null;
      var ds = (p.durScale || 1) * rate, amp = p.amp === undefined ? 1 : p.amp;

      if (VOWELS[p.ph]) {
        var v = VOWELS[p.ph];
        var stressScale = voice.evenStress ? (p.stress === 1 ? 1.05 : p.stress === 2 ? 1.0 : 0.88) : (p.stress === 1 ? 1.15 : p.stress === 2 ? 1.0 : 0.72);
        var d = v.d * TUNE.vdur * stressScale * ds * (nextPh && VOICELESS[nextPh] ? 0.85 : 1);
        var g = p.g || v.g;
        segs.push({ dur: d, f: scaled(p.f || v.f), g: g ? scaled(g) : null, av: p.stress ? 1 : 0.8, f0: p.f0 || 1, f0End: p.f0End });
        continue;
      }
      var c = CONS[p.ph];
      if (c.type === 'glide') {
        segs.push({ dur: c.d * ds, f: scaled(p.f || c.f), av: 0.8 * (c.amp || 1), af: (c.na || 0) * amp, nf: c.nf, nb: c.nb });
      } else if (c.type === 'nasal') {
        segs.push({ dur: c.d * ds, f: scaled(c.f), av: TUNE.nasal, nasal: true });
      } else if (c.type === 'fric') {
        var weak = (p.ph === 'F' || p.ph === 'TH' || p.ph === 'V' || p.ph === 'DH') ? TUNE.weak : 1;
        segs.push({ dur: c.d * ds, av: c.voiced ? 0.4 : 0, af: c.na * amp * weak, nf: weak === 1 ? c.nf : c.nf * TUNE.weakHz, nb: c.nb });
      } else if (c.type === 'asp') {
        segs.push({ dur: c.d * ds, ah: 0.45 * amp });
      } else if (c.type === 'stop') {
        var locus = [300, c.locus * S, 2600 * S];
        var final = p.wordEnd && (!nextPh || !VOWELS[nextPh]);
        segs.push({ dur: (c.voiced ? 0.050 : 0.065) * rate, av: c.voiced ? 0.06 : 0, f: c.voiced ? locus : null });   // closure
        segs.push({ dur: 0.015, af: c.na * (final ? 0.6 : 1.4) * TUNE.burst, nf: c.nf, nb: c.nb, f: locus, av: c.voiced ? 0.2 : 0 });   // burst
        if (!c.voiced && !final && prevPh !== 'S') segs.push({ dur: c.asp * rate * (next && next.stress ? 1 : 0.6), ah: 0.4 });
      } else if (c.type === 'affr') {
        segs.push({ dur: 0.040 * rate, av: c.voiced ? 0.10 : 0 });
        segs.push({ dur: c.d * ds, av: c.voiced ? 0.35 : 0, af: c.na, nf: c.nf, nb: c.nb });
      }
    }
    return segs;
  }

  /* ---------- the synthesiser ---------- */
  function fillGaps(arr) {
    var n = arr.length, last = -1;
    for (var i = 0; i < n; i++) {
      if (isNaN(arr[i])) continue;
      if (last < 0) { for (var k = 0; k < i; k++) arr[k] = arr[i]; }
      else if (i - last > 1) { for (k = last + 1; k < i; k++) arr[k] = arr[last] + (arr[i] - arr[last]) * (k - last) / (i - last); }
      last = i;
    }
    if (last < 0) { for (i = 0; i < n; i++) arr[i] = 0; }
    else for (i = last + 1; i < n; i++) arr[i] = arr[last];
  }
  function smooth(arr, passes) {
    for (var p = 0; p < passes; p++) {
      var prev = arr[0];
      for (var i = 1; i < arr.length - 1; i++) { var cur = arr[i]; arr[i] = 0.25 * prev + 0.5 * cur + 0.25 * arr[i + 1]; prev = cur; }
    }
  }

  function synth(segs, voice) {
    var total = 0;
    segs.forEach(function (s) { total += s.dur; });
    var nFrames = Math.ceil(total / FRAME) + 2;
    var F1 = new Float32Array(nFrames).fill(NaN), F2 = new Float32Array(nFrames).fill(NaN), F3 = new Float32Array(nFrames).fill(NaN);
    var AV = new Float32Array(nFrames), AH = new Float32Array(nFrames), AF = new Float32Array(nFrames);
    var NF = new Float32Array(nFrames).fill(NaN), NB = new Float32Array(nFrames).fill(NaN);
    var P0 = new Float32Array(nFrames).fill(NaN), NAS = new Float32Array(nFrames);

    var t = 0;
    segs.forEach(function (s) {
      var a = Math.round(t / FRAME), b = Math.max(a + 1, Math.round((t + s.dur) / FRAME));
      for (var i = a; i < b && i < nFrames; i++) {
        AV[i] = s.av || 0; AH[i] = s.ah || 0; AF[i] = s.af || 0; NAS[i] = s.nasal ? 1 : 0;
        if (s.nf) { NF[i] = s.nf; NB[i] = s.nb; }
      }
      if (s.f) {
        var tr = Math.min(0.03, s.dur * 0.3);
        var fa = Math.round((t + tr) / FRAME), fb = Math.max(fa, Math.round((t + s.dur - tr) / FRAME));
        for (i = fa; i <= fb && i < nFrames; i++) {
          var u = fb > fa ? (i - fa) / (fb - fa) : 0, tgt = s.g ? blend(s.f, s.g, u) : s.f;
          F1[i] = tgt[0]; F2[i] = tgt[1]; F3[i] = tgt[2];
        }
      }
      if (s.f0) {
        var mid = Math.min(nFrames - 1, Math.round((t + s.dur * 0.4) / FRAME));
        P0[mid] = voice.f0 * s.f0;
        if (s.f0End) P0[Math.min(nFrames - 1, Math.round((t + s.dur) / FRAME))] = voice.f0 * s.f0End;
      }
      t += s.dur;
    });
    fillGaps(F1); fillGaps(F2); fillGaps(F3); fillGaps(NF); fillGaps(NB); fillGaps(P0);
    smooth(F1, 2); smooth(F2, 2); smooth(F3, 2); smooth(AV, 2); smooth(AH, 1); smooth(AF, 1); smooth(P0, 2); smooth(NAS, 2);

    var perFrame = Math.round(SR * FRAME), n = (nFrames - 1) * perFrame;
    var out = new Float32Array(n);
    var T = 1 / SR, PI = Math.PI;
    // resonator states: four formants in cascade
    var y1 = [0, 0, 0, 0], y2 = [0, 0, 0, 0], A = [0, 0, 0, 0], B = [0, 0, 0, 0], Cc = [0, 0, 0, 0];
    var bx1 = 0, bx2 = 0, by1 = 0, by2 = 0, b0 = 0, a1 = 0, a2 = 0;      // frication band-pass
    var phase = 0, gPrev = 0, tiltState = 0, lastMixed = 0, f4 = 3500 * voice.scale;
    var TP = 0.40, TC = 0.58;

    function setRes(k, f, bw) {
      f = Math.min(f, SR * 0.45);
      var r = Math.exp(-PI * bw * T);
      Cc[k] = -r * r; B[k] = 2 * r * Math.cos(2 * PI * f * T); A[k] = 1 - B[k] - Cc[k];
    }

    for (var fr = 0; fr < nFrames - 1; fr++) {
      var nasal = NAS[fr];
      setRes(0, F1[fr], TUNE.b1 + nasal * 60);
      setRes(1, F2[fr], TUNE.b2 + nasal * 220);
      setRes(2, F3[fr], TUNE.b3 + nasal * 200);
      setRes(3, f4, 300);
      var nf = Math.min(NF[fr] || 3000, SR * 0.45), q = nf / (NB[fr] || 2000);
      var w0 = 2 * PI * nf * T, alpha = Math.sin(w0) / (2 * q), a0 = 1 + alpha;
      b0 = alpha / a0; a1 = -2 * Math.cos(w0) / a0; a2 = (1 - alpha) / a0;

      var av0 = AV[fr], av1 = AV[fr + 1], ah0 = AH[fr], ah1 = AH[fr + 1], af0 = AF[fr], af1 = AF[fr + 1], p0 = P0[fr], p1 = P0[fr + 1];
      var base = fr * perFrame;
      for (var i = 0; i < perFrame; i++) {
        var u = i / perFrame;
        var av = av0 + (av1 - av0) * u, ah = ah0 + (ah1 - ah0) * u, af = af0 + (af1 - af0) * u, f0 = p0 + (p1 - p0) * u;
        var nas = nasal + (NAS[fr + 1] - nasal) * u;
        var noise = Math.random() * 2 - 1;

        // glottal source: a Rosenberg pulse, differentiated
        phase += f0 * T;
        if (phase >= 1) phase -= 1;
        var g = phase < TP ? 0.5 * (1 - Math.cos(PI * phase / TP)) : phase < TC ? Math.cos(PI * (phase - TP) / (2 * (TC - TP))) : 0;
        var d = (g - gPrev) * (SR / f0) * 0.12;
        gPrev = g;
        tiltState += voice.tilt * (d - tiltState);                         // spectral tilt
        var src = av * (tiltState + noise * voice.breath) + ah * noise * TUNE.asp;

        // cascade of formant resonators
        var x = src;
        for (var k = 0; k < 4; k++) {
          var y = A[k] * x + B[k] * y1[k] + Cc[k] * y2[k];
          y2[k] = y1[k]; y1[k] = y; x = y;
        }

        // frication: noise through a band-pass, added after the vocal tract
        var fx = noise * af;
        var fy = b0 * fx - b0 * bx2 - a1 * by1 - a2 * by2;
        bx2 = bx1; bx1 = fx; by2 = by1; by1 = fy;

        // brighten the voice (lifts the upper formants), but leave nasals their low murmur
        var pre = TUNE.preemph * (1 - TUNE.nasalKeep * nas);
        out[base + i] = (x - pre * lastMixed) * TUNE.voice * 3 * (1 - 0.55 * TUNE.nasalKeep * nas) + fy * TUNE.fric;
        lastMixed = x;
      }
    }

    // level: bring the peak to a fixed level, without boosting near-silence
    var peak = 0;
    for (i = 0; i < n; i++) { var m = Math.abs(out[i]); if (m > peak) peak = m; }
    var gain = Math.min(0.85 / (peak || 1), 6);
    for (i = 0; i < n; i++) out[i] *= gain;
    return out;
  }

  /* ---------- public interface ---------- */
  function render(text, who, lex) {
    var voice = VOICES[who] || VOICES.a;
    lex = lex || root.KNNLexicon || {};
    var items = plan(text, voice, lex);
    assignPitch(items, voice);
    return synth(segments(items, voice), voice);
  }

  function phonemes(text, who, lex) {
    var voice = VOICES[who] || VOICES.a;
    return plan(text, voice, lex || root.KNNLexicon || {}).map(function (p) { return p.pause ? p.pause : p.ph; }).join(' ');
  }

  var api = { SR: SR, render: render, phonemes: phonemes, tokenize: tokenize, VOICES: VOICES, TUNE: TUNE };
  root.KNNVoice = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
