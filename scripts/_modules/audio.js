function createAudio(opts){
  /* ==========================================================================
     SWITCHYARD — the music.

     Two public-domain pieces, written out below as note data and played by a
     piano and a string section that are synthesized here. Nothing is sampled
     and nothing is downloaded: each page stays one file with no network.

       Chapter one, "Inside the moment": J. S. Bach, Prelude in C major,
       BWV 846 (The Well-Tempered Clavier I, 1722). One harmony per bar,
       broken into the same steady figure thirty-two times. It moves without
       ever hurrying, so a reader can choose inside it, and every bar is a
       chord that the moment of impact can stop on.

       Chapter two, "The veil of ignorance": Johann Pachelbel, Canon in D.
       A canon is one rule that every voice obeys in turn, and no voice knows
       which entry it will be. The form is the veil. The two-bar ground
       repeats under everything, so the loop has no seam.

     Mood changes the colour, never the floor. 'warm' is the open sound: pedal,
     fuller dynamics, a moving tempo, and for strings senza sordino. 'cool'
     (the act would use a person as a means) withdraws the hand: una corda, a
     dry pedal, softer and slower, a glassy octave above, and for strings con
     sordino ("veiled") with only the calmer variations. Nothing goes minor,
     nothing drones, and there is no heartbeat.

     API, exactly as the pages call it:
       init()                     first user gesture, or first unmute after it: start the piece
       setMood('warm'|'cool')     re-colours the piece (glides over ~3 s)
       heartbeat()                no-op, kept for compatibility
       impact(lingers)            a fermata: the figure stops on a held chord of
                                  its own bar, then carries on at the next bar
       voice(i, {means, ending})  i = 0..4, one struck note per voice: a chord
                                  tone of what is sounding. means on voice 1 or 2
                                  = an appoggiatura that sighs into the chord.
                                  The first ending:true voice starts the ending.
       whoosh()                   page turn: a soft chord rolled high in the harmony
       choiceHover(on)            the same lift for every choice. The weight
                                  of a decision belongs to its aftermath.
       toggleMute()               fades the master over ~1 s, never cuts
       muted                      getter
     Optional, for the integrator to wire:
       chapter('moment'|'veil')   which piece. Default: createAudio({chapter}),
                                  else the page path (/veil/ -> 'veil').
       ending()                   steer to the final cadence now. It resolves,
                                  rests, then the piece begins again, softer.
       renderOffline(sec, o)      the same engine in an OfflineAudioContext,
                                  -> Promise<AudioBuffer>. o = {chapter, mood,
                                  from, reference, events:[{t, type, ...args}]},
                                  type one of mood|impact|voice|whoosh|hover|
                                  ending|mute. The result carries .switchyard,
                                  the memory a live session would have held.
                                  reference: store notes the old, whole way
                                  (true = 48 kHz, or a rate in Hz).
       stats()                    bytes of audio held now, and the peak.
     ========================================================================== */
  opts = opts || {};
  var W = window;
  var AC = W.AudioContext || W.webkitAudioContext || null;
  var OAC = W.OfflineAudioContext || W.webkitOfflineAudioContext || null;
  var AUDIO = !!AC;

  // ---- small things ---------------------------------------------------------
  var LETTER = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
  function nm(s){
    var m = /^([A-G])(#|b)?(\d)$/.exec(s);
    return 12*(+m[3] + 1) + LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  function ns(str){ return str.trim().split(/\s+/).map(nm); }
  function hz(m){ return 440*Math.pow(2, (m - 69)/12); }
  function pc(m){ return ((m % 12) + 12) % 12; }
  function clamp(x, a, b){ return x < a ? a : (x > b ? b : x); }
  function lerp(a, b, k){ return a + (b - a)*k; }
  function uniq(a){ var r = []; a.forEach(function(x){ if (r.indexOf(x) < 0) r.push(x); }); return r; }
  function prng(seed){            // mulberry32: deterministic, so offline renders repeat
    var s = seed >>> 0;
    return function(){
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0)/4294967296;
    };
  }
  function chordTones(pcs, from, n){
    var r = [];
    for (var m = from; r.length < n && m < from + 48; m++) if (pcs.indexOf(pc(m)) >= 0) r.push(m);
    return r;
  }
  function stepAbove(m, scale){
    for (var u = m + 1; u < m + 4; u++) if (scale.indexOf(pc(u)) >= 0) return u;
    return m + 2;
  }

  // ===========================================================================
  // THE SCORES
  // ===========================================================================
  // Bach, BWV 846, bars 1-32: each bar is five notes, played as
  //   n1 n2 | n3 n4 n5 n3 n4 n5   twice, n1 held a half bar, n2 seven sixteenths.
  var BACH = [
    'C4 E4 G4 C5 E5', 'C4 D4 A4 D5 F5', 'B3 D4 G4 D5 F5', 'C4 E4 G4 C5 E5',
    'C4 E4 A4 E5 A5', 'C4 D4 F#4 A4 D5', 'B3 D4 G4 D5 G5', 'B3 C4 E4 G4 C5',
    'A3 C4 E4 G4 C5', 'D3 A3 D4 F#4 C5', 'G3 B3 D4 G4 B4', 'G3 Bb3 E4 G4 C#5',
    'F3 A3 D4 A4 D5', 'F3 Ab3 D4 F4 B4', 'E3 G3 C4 G4 C5', 'E3 F3 A3 C4 F4',
    'D3 F3 A3 C4 F4', 'G2 D3 G3 B3 F4', 'C3 E3 G3 C4 E4', 'C3 G3 Bb3 C4 E4',
    'F2 F3 A3 C4 E4', 'F#2 C3 A3 C4 Eb4', 'Ab2 F3 B3 C4 D4', 'G2 F3 G3 B3 D4',
    'G2 E3 G3 C4 E4', 'G2 D3 G3 C4 F4', 'G2 D3 G3 B3 F4', 'G2 Eb3 A3 C4 F#4',
    'G2 E3 G3 C4 G4', 'G2 D3 G3 C4 F4', 'G2 D3 G3 B3 F4', 'C2 C3 G3 Bb3 E4'
  ].map(ns);
  // bars 33-34: the figure opens out over the tonic pedal (bass, tenor, then
  // fourteen sixteenths), and bar 35 is the final chord.
  var BACH_RUN = [
    { lo: ns('C2 C3'), fig: ns('F4 A4 C5 F5 C5 A4 C5 A4 F4 A4 F4 D4 F4 D4'), pcs: [0, 5, 9] },
    { lo: ns('C2 B2'), fig: ns('G4 B4 D5 F5 D5 B4 D5 B4 G4 B4 D4 F4 E4 D4'), pcs: [0, 7, 11, 2, 5] }
  ];
  var BACH_END = ns('C2 C3 E4 G4 C5');
  // the long arc: quiet start, the diminished chords of bars 21-23 at the top,
  // a swell over the dominant pedal, then home.
  var BACH_DYN = [.46,.48,.50,.48, .50,.52,.53,.50, .52,.55,.53,.56, .55,.57,.54,.52,
                  .53,.56,.54,.55, .58,.62,.64,.60, .56,.58,.60,.63, .60,.58,.57,.56,
                  .55,.52,.48];
  var FIG_W = [.80, .86, .94, .74, .80, .88];   // the figure leans to its top note

  // Pachelbel: the ground, its chords, and the canon's first six variations.
  // Durations are in sixteenths; every variation spans the ground's 32.
  var GROUND = ns('D3 A2 B2 F#2 G2 D2 G2 A2');
  var GROUND_CH = [[2,6,9], [9,1,4], [11,2,6], [6,9,1], [7,11,2], [2,6,9], [7,11,2], [9,1,4]];
  var CANON = [
    ['F#5 E5 D5 C#5 B4 A4 B4 C#5', 4],
    ['D5 C#5 B4 A4 G4 F#4 G4 E4', 4],
    ['D4 F#4 A4 G4 F#4 D4 F#4 E4 D4 B3 D4 A4 G4 B4 A4 G4', 2],
    ['F#4 D4 E4 C#5 D5 F#5 A5 A4 B4 G4 A4 F#4 D4 D5 D5 C#5', [2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,1]],
    ['D5 C#5 D5 D4 C#4 A4 E4 F#4 D4 D5 C#5 B4 C#5 F#5 A5 B5 G5 F#5 E5 G5 F#5 E5 D5 C#5 B4 A4 G4 F#4 E4 G4 F#4 E4', 1],
    ['D4 E4 F#4 G4 A4 E4 A4 G4 F#4 B4 A4 G4 A4 G4 F#4 E4 D4 B3 B4 C#5 D5 C#5 B4 A4 G4 F#4 E4 B4 A4 B4 A4 G4', 1]
  ].map(function(v){
    var n = ns(v[0]), s = new Array(32), p = 0;
    for (var i = 0; i < n.length; i++){
      var len = typeof v[1] === 'number' ? v[1] : v[1][i];
      s[p] = { m: n[i], len: len }; p += len;
    }
    s.total = p;
    return s;
  });
  var CANON_ALL = [0, 1, 2, 3, 4, 5], CANON_CALM = [0, 1, 2, 3];
  var CANON_END = ns('D3 A3 D4 F#4 A4 D5');
  var C_MAJOR = [0, 2, 4, 5, 7, 9, 11], D_MAJOR = [2, 4, 6, 7, 9, 11, 1];

  // What the piano may be asked for. Chapter one is asked bar by bar: the
  // bar's notes, its glassy octave, and every gesture the bar can carry (the
  // five voices, an appoggiatura, a page-turn chord, a held chord). Chapter
  // two's whole set is small, so it is held whole.
  function gestureTones(pcs, scale, vFrom, gFrom){
    var v = chordTones(pcs, vFrom, 5);
    return v.concat(chordTones(pcs, gFrom, 3), [stepAbove(v[1], scale), stepAbove(v[2], scale)]);
  }
  function wantBar(b){
    b = ((b % 35) + 35) % 35;
    if (b < 32){
      var B = BACH[b];
      return uniq(B.concat([B[4] + 12], gestureTones(uniq(B.map(pc)), C_MAJOR, 67, 76)));
    }
    if (b < 34){
      var R = BACH_RUN[b - 32], H = R.lo.concat(chordTones(R.pcs, 64, 3));
      return uniq(R.lo.concat(R.fig, H, [H[H.length - 1] + 12], gestureTones(R.pcs, C_MAJOR, 67, 76)));
    }
    return uniq(BACH_END.concat([BACH_END[4] + 12], gestureTones([0, 4, 7], C_MAJOR, 67, 76)));
  }
  var VEIL_SET = (function(){
    var L = GROUND.map(function(m){ return m + 12; });
    GROUND_CH.forEach(function(c){ L = L.concat(gestureTones(c, D_MAJOR, 69, 78), chordTones(c, 62, 4)); });
    return uniq(L.concat(CANON_END));
  })();
  function wantAround(chap, bar){
    return chap === 'veil' ? VEIL_SET : uniq(wantBar(bar).concat(wantBar(bar + 1)));
  }

  // ===========================================================================
  // THE PIANO — synthesized, never sampled. Partials are stretched by string
  // stiffness (inharmonicity), struck an eighth of the way along the string
  // (so the 8th partial nearly vanishes), rounded by felt, and weakly radiated
  // in the bass. Each partial is two or three unison strings a cent apart (the
  // shimmer) and decays in two stages, fast then slow, the higher the faster.
  // A felt knock and a soundboard thud make the onset. Velocity is a level and
  // a brightness at play time, so each pitch exists once.
  //
  // Memory. A note is kept as a HEAD: its first 2.6 s, mono, at 24 kHz (every
  // partial is under 10.5 kHz, so that rate loses nothing). Only a note held
  // past the head gets a TAIL, rendered on demand at 12 kHz from the same
  // partials and phases; by then everything left is under 5 kHz. Head and
  // tail are the same waveform inside a 60 ms overlap, so the cross-fade is
  // exact. Heads live in a byte budget, pinned around the bars being played,
  // and the rest are let go. (The first version kept every note whole at
  // 48 kHz, plus a copy per context: ~84 MB for chapter one.)
  // ===========================================================================
  var STORE_RATE = 24000, HEAD = 2.6, XF = 0.06, TAIL_RATE = 12000;
  var DESC = {}, useClock = 0, fallbackCtx = null;      // fallbackCtx: set by init()

  function mkBuf(secs, rate){
    try { return new AudioBuffer({ length: Math.max(1, Math.floor(secs*rate)), sampleRate: rate, numberOfChannels: 1 }); } catch(e){}
    if (!fallbackCtx) return null;
    try { return fallbackCtx.createBuffer(1, Math.max(1, Math.floor(secs*rate)), rate); } catch(e){}
    var r = fallbackCtx.sampleRate;                       // old WebKit: nothing under 22050
    return fallbackCtx.createBuffer(1, Math.max(1, Math.floor(secs*r)), r);
  }

  // a note's partials: frequencies, phases, amplitudes, decays. Tiny, kept.
  function pianoDesc(m){
    if (DESC[m]) return DESC[m];
    var f0 = hz(m), r = prng(9001 + m*131), P = [];
    var B = 0.00038*Math.pow(2, (m - 60)/19), unison = m < 40 ? 1 : (m < 52 ? 2 : 3);
    for (var n = 1; n <= 14; n++){
      var fn = n*f0*Math.sqrt(1 + B*n*n);
      if (fn > 10500) break;
      var A = (0.35 + 0.65*Math.abs(Math.sin(n*Math.PI*0.119)))/n
            / (1 + (fn/3800)*(fn/3800))
            * fn/Math.sqrt(fn*fn + 14400);
      var t2 = clamp(6*Math.pow(220/fn, 0.7), 0.12, 14);
      var strings = n <= 6 ? unison : 1, amp = A/strings, spread = 0.8 + 0.7*r();
      for (var s = 0; s < strings; s++){
        var cents = strings === 1 ? 0 : (s - (strings - 1)/2)*spread;
        P.push({ f: fn*Math.pow(2, cents/1200), ph: r()*2*Math.PI, a1: amp*0.68, a2: amp*0.32, t1: 0.2*t2, t2: t2, floor: amp*2e-5 });
      }
    }
    return (DESC[m] = { f0: f0, P: P, knock: 80 + 50*r(), gain: 0 });
  }
  // add the partials as they sound from time t0 on
  function addPartials(d, rate, D, t0, fmax){
    for (var k = 0; k < D.P.length; k++){
      var p = D.P[k];
      if (p.f > fmax) continue;
      var a1 = p.a1*Math.exp(-t0/p.t1), a2 = p.a2*Math.exp(-t0/p.t2);
      if (a2 < p.floor) continue;
      var w = 2*Math.PI*p.f/rate, c = Math.cos(w), sn = Math.sin(w);
      var ph = p.ph + 2*Math.PI*p.f*t0, re = Math.cos(ph), im = Math.sin(ph);
      var d1 = Math.exp(-1/(p.t1*rate)), d2 = Math.exp(-1/(p.t2*rate));
      for (var i = 0; i < d.length; i++){
        d[i] += im*(a1 + a2);
        var x = re*c - im*sn; im = re*sn + im*c; re = x;
        a1 *= d1; a2 *= d2;
        if (a2 < p.floor) break;
      }
    }
  }

  // a store of heads and tails under a byte budget
  function Store(rate, headSecs, headBudget, tailBudget){
    var heads = {}, tails = {}, pins = {};
    var S = { headSecs: headSecs, headBytes: 0, tailBytes: 0 };
    function pinned(k){ for (var id in pins) if (pins[id][k]) return true; return false; }
    function evict(cache, key, budget, usePins){
      if (S[key] <= budget) return;
      var ks = Object.keys(cache).filter(function(k){ return !(usePins && pinned(k)); })
        .sort(function(a, b){ return cache[a].used - cache[b].used; });
      while (S[key] > budget && ks.length){ var k = ks.shift(); S[key] -= cache[k].bytes; delete cache[k]; }
    }
    S.pin = function(id, list){
      if (!list){ delete pins[id]; return; }
      var o = {}; list.forEach(function(m){ o[m] = true; }); pins[id] = o;
      evict(heads, 'headBytes', headBudget, true);
    };
    S.has = function(m){ return !!heads[m]; };
    S.holds = function(b){
      for (var k in heads) if (heads[k].buf === b) return true;
      for (k in tails) if (tails[k].buf === b) return true;
      return false;
    };
    S.head = function(m){
      var e = heads[m];
      if (e){ e.used = ++useClock; return e.buf; }
      var D = pianoDesc(m), buf = mkBuf(headSecs, rate);
      if (!buf) return null;
      var sr = buf.sampleRate, d = buf.getChannelData(0), len = d.length, i;
      addPartials(d, sr, D, 0, Math.min(10500, sr*0.45));
      // the felt knock and the board's thud, from their own noise, so the
      // partials are identical at any storage rate
      var r = prng(4242 + m), hl = Math.min(len, Math.floor(sr*0.04));
      var ka = 1 - Math.exp(-2*Math.PI*clamp(D.f0*5, 700, 3800)/sr), l1 = 0, l2 = 0, kw = 2*Math.PI*D.knock/sr;
      for (i = 0; i < hl; i++){
        l1 += ka*((r()*2 - 1) - l1); l2 += ka*(l1 - l2);
        d[i] += l2*0.35*Math.exp(-i/(sr*0.005)) + Math.sin(kw*i)*0.02*Math.exp(-i/(sr*0.02));
      }
      var at = Math.floor(sr*(m < 48 ? 0.004 : 0.0022));
      for (i = 0; i < at; i++) d[i] *= 0.5 - 0.5*Math.cos(Math.PI*i/at);
      if (!D.gain){       // the first head rendered sets the note's level; its tail shares it
        var pk = 0, pl = Math.min(len, Math.floor(sr*0.25));
        for (i = 0; i < pl; i++){ var v = d[i] < 0 ? -d[i] : d[i]; if (v > pk) pk = v; }
        D.gain = 0.5/(pk || 1);
      }
      var xf = Math.floor(sr*XF);
      for (i = 0; i < len; i++) d[i] *= D.gain;
      for (i = 0; i < xf; i++) d[len - 1 - i] *= i/xf;       // hands over to the tail
      heads[m] = { buf: buf, bytes: len*4, used: ++useClock };
      S.headBytes += len*4;
      evict(heads, 'headBytes', headBudget, true);
      return buf;
    };
    S.tail = function(m, need){
      var secs = clamp(Math.ceil(need*2)/2, 1, 7), e = tails[m];
      if (e && e.secs >= secs){ e.used = ++useClock; return e.buf; }
      if (e){ S.tailBytes -= e.bytes; delete tails[m]; }
      var D = pianoDesc(m);
      if (!D.gain) S.head(m);
      var buf = mkBuf(secs, TAIL_RATE);
      if (!buf) return null;
      var sr = buf.sampleRate, d = buf.getChannelData(0), len = d.length, i, xf = Math.floor(sr*XF);
      addPartials(d, sr, D, headSecs - XF, sr*0.45);
      for (i = 0; i < len; i++) d[i] *= D.gain;
      for (i = 0; i < xf; i++) d[i] *= i/xf;                  // takes over from the head
      var fl = Math.min(len, Math.floor(sr*0.4));
      for (i = 0; i < fl; i++) d[len - 1 - i] *= i/fl;
      tails[m] = { buf: buf, secs: secs, bytes: len*4, used: ++useClock };
      S.tailBytes += len*4;
      evict(tails, 'tailBytes', tailBudget, false);
      return buf;
    };
    return S;
  }
  // chapter one pins the bar in play and the next (at most 22 heads, 5.5 MB)
  // and renders the one after; chapter two holds its 21 (5.2 MB)
  var STORE = Store(STORE_RATE, HEAD, 6e6, 1.5e6);

  // render heads in idle moments, one note per slice, so Begin never waits
  var warmQ = [], warmBusy = false;
  function prewarm(list){
    warmQ = list.slice();
    if (warmBusy) return;
    warmBusy = true;
    var later = W.requestIdleCallback
      ? function(f){ W.requestIdleCallback(f, { timeout: 400 }); }
      : function(f){ setTimeout(f, 24); };
    (function next(){
      while (warmQ.length && STORE.has(warmQ[0])) warmQ.shift();
      if (!warmQ.length || !STORE.head(warmQ.shift())){ warmBusy = false; return; }
      later(next);
    })();
  }

  // a hall, synthesized: early reflections, then a tail that darkens as it dies
  function makeIR(ctx, secs, seed){
    var sr = ctx.sampleRate, len = Math.floor(sr*secs), r = prng(seed);
    var buf = ctx.createBuffer(2, len, sr), pre = Math.floor(sr*0.014);
    for (var ch = 0; ch < 2; ch++){
      var d = buf.getChannelData(ch), lp = 0, k, i;
      for (k = 0; k < 9; k++){
        var p = pre + Math.floor(sr*(0.003 + 0.007*k + 0.004*r()));
        if (p < len) d[p] += (r() < 0.5 ? -1 : 1)*0.55*Math.pow(0.82, k);
      }
      for (i = pre; i < len; i++){
        var t = (i - pre)/sr;
        var env = Math.exp(-6.9*t/secs)*Math.min(1, t/0.035);
        var a = 0.2 + 0.7*Math.exp(-t/0.6);
        lp += a*((r()*2 - 1) - lp);
        d[i] += lp*env*0.5;
      }
    }
    return buf;
  }

  // ===========================================================================
  // THE ENGINE — one per AudioContext (live) or OfflineAudioContext (checks).
  // A conductor walks the score a sixteenth at a time, scheduling ahead of the
  // clock; everything else (mood, hover, impact, voices) nudges the conductor.
  // ===========================================================================
  var PIANO = 0.5, STRINGS = 0.2;          // instrument levels into the hall

  function makeEngine(ctx, chapter, o){
    o = o || {};
    var E = { ctx: ctx, chapter: chapter }, sr = ctx.sampleRate, rnd = prng(o.seed || 20261204);

    var master = ctx.createGain(); master.gain.value = o.level != null ? o.level : 1;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 2.2;
    comp.attack.value = 0.02; comp.release.value = 0.35;
    var tone = ctx.createBiquadFilter(); tone.type = 'highshelf'; tone.frequency.value = 3200; tone.gain.value = 0;
    var music = ctx.createGain(); music.gain.value = 1;
    music.connect(tone); tone.connect(comp); comp.connect(master); master.connect(ctx.destination);
    var ir = makeIR(ctx, 2.3, 99), hall = ctx.createConvolver(); hall.buffer = ir; hall.connect(music);
    var send = ctx.createGain(); send.connect(hall);
    function bus(amount){
      var g = ctx.createGain(); g.connect(music);
      var s = ctx.createGain(); s.gain.value = amount; g.connect(s); s.connect(send);
      return g;
    }
    var BUS = { close: bus(0.16), mid: bus(0.3), far: bus(0.55) };
    function panner(p){
      if (!ctx.createStereoPanner) return ctx.createGain();
      var n = ctx.createStereoPanner(); n.pan.value = p; return n;
    }
    function biquad(type, f, q, g){
      var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f;
      if (q != null) b.Q.value = q; if (g != null) b.gain.value = g;
      return b;
    }
    var _noise = null;
    function noise(){
      if (_noise) return _noise;
      var r = prng(5), b = ctx.createBuffer(1, sr, sr), d = b.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = r()*2 - 1;
      return (_noise = b);
    }

    // ---- piano voices --------------------------------------------------------
    var live = [], store = o.store || STORE, id = 'e' + (++useClock);
    function stopVoice(v, when){
      try { v.src.stop(when); } catch(e){}
      if (v.src2){ try { v.src2.stop(when); } catch(e){} }
    }
    function piano(t, m, vel, hold, op){
      op = op || {};
      var hb = store.head(m);
      if (!hb) return null;
      var tau = 0.06 + 0.22*clamp((60 - m)/28, 0, 1);       // bass dampers are slower
      var join = store.headSecs - XF;
      var span = hold == null ? 99 : hold + 6*tau;          // how long it must be heard
      var tb = span > join ? store.tail(m, span - join) : null;
      var src = ctx.createBufferSource(); src.buffer = hb;
      var src2 = null;
      if (tb){ src2 = ctx.createBufferSource(); src2.buffer = tb; }
      var br = op.bright == null ? 1 : op.bright;
      // brightness opens with velocity from a floor, not from the fundamental:
      // keyed to the fundamental, a soft G2 was filtered to 550 Hz and turned to wool
      var lp = biquad('lowpass', clamp(900 + 9000*vel*br + 4*hz(m), 900, 16000), 0.5);
      var g = ctx.createGain();
      var tilt = 1 - 0.42*clamp((60 - m)/24, 0, 1) - 0.12*clamp((m - 84)/12, 0, 1);
      g.gain.setValueAtTime((0.06 + 0.94*Math.pow(clamp(vel, 0, 1), 1.5))*tilt*PIANO, t);
      var end = t + (tb ? join + tb.duration : hb.duration);
      if (hold != null){
        g.gain.setTargetAtTime(0, t + hold, tau);
        end = Math.min(end, t + hold + tau*8);
      }
      var p = panner(clamp((m - 62)/40, -0.4, 0.4));
      src.connect(lp); if (src2) src2.connect(lp);
      lp.connect(g); g.connect(p); p.connect(BUS[op.bus || 'close']);
      // a hammer striking a string that still sounds stops it first
      for (var i = 0; i < live.length; i++){
        var u = live[i];
        if (u.m === m && u.t < t && u.end > t){
          u.g.gain.setTargetAtTime(0, t, 0.03); u.end = t + 0.25;
          stopVoice(u, u.end);
        }
      }
      src.start(t);
      if (src2) src2.start(t + join);
      var v = { src: src, src2: src2, hb: hb, tb: tb, g: g, m: m, t: t, end: end + 0.05, gesture: !!op.gesture };
      stopVoice(v, end + 0.05);
      (src2 || src).onended = function(){ try { src.disconnect(); if (src2) src2.disconnect(); lp.disconnect(); g.disconnect(); p.disconnect(); } catch(e){} };
      live.push(v);
      if (live.length > 64){
        var old = live.shift();
        old.g.gain.setTargetAtTime(0, t, 0.05);
        stopVoice(old, t + 0.4);
      }
      return v;
    }
    function prune(now){ for (var i = live.length - 1; i >= 0; i--) if (live[i].end < now) live.splice(i, 1); }
    function cancelFrom(t){    // notes the conductor queued past t never sound
      for (var i = live.length - 1; i >= 0; i--){
        var v = live[i];
        if (!v.gesture && v.t >= t){ stopVoice(v, 0); live.splice(i, 1); }
      }
    }

    // ---- a string section: persistent bowed voices ---------------------------
    // Three desks of band-limited sawtooth (the Helmholtz motion of a bowed
    // string), each with its own vibrato, through a body of fixed resonances:
    // as vibrato sweeps the partials across them, they shimmer the way wood
    // does. A little bow-hair noise rides the same envelope. Notes are legato:
    // a new note is a bow change (a short dip), not a new instrument.
    var VLN_BODY = [[280,2.5,2],[460,4,3],[720,5,1.5],[1300,3,-3],[2000,5,2],[2800,2.5,4],[3600,4,2],[5000,3,-3]];
    var VC_BODY  = [[250,3,2],[420,4,2.5],[800,3,-1.5],[1400,4,2],[2400,3,1.5]];
    function StringPart(kind, pan, level){
      var vln = kind === 'vln', t0 = ctx.currentTime, k;
      var out = ctx.createGain(); out.gain.value = level*STRINGS;
      var pn = panner(pan); out.connect(pn); pn.connect(BUS.mid);
      // the cello is thinned below its open strings: the ground should
      // walk, not weigh. (A full-bodied D2 put half the energy under 150 Hz.)
      var chain = vln ? [biquad('highpass', 200, 0.7)] : [biquad('highpass', 110, 0.7), biquad('highpass', 110, 0.7)];
      (vln ? VLN_BODY : VC_BODY).forEach(function(b){ chain.push(biquad('peaking', b[0], b[1], b[2])); });
      var lp = biquad('lowpass', vln ? 6200 : 2600, 0.6); chain.push(lp);
      for (k = 0; k < chain.length - 1; k++) chain[k].connect(chain[k + 1]);
      lp.connect(out);
      var bow = ctx.createGain(); bow.gain.value = 0; bow.connect(chain[0]);
      var desks = [], dets = vln ? [-8, 0, 7] : [-5, 5], rates = vln ? [5.4, 5.9, 6.3] : [5.0, 5.5];
      for (k = 0; k < dets.length; k++){
        var osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 220; osc.detune.value = dets[k];
        var lfo = ctx.createOscillator(); lfo.frequency.value = rates[k]*(0.97 + 0.06*rnd());
        var depth = ctx.createGain(); depth.gain.value = 0;
        lfo.connect(depth); depth.connect(osc.detune);
        var dg = ctx.createGain(); dg.gain.value = 1/dets.length;
        osc.connect(dg); dg.connect(bow);
        osc.start(t0); lfo.start(t0 + 0.05*k);
        desks.push({ osc: osc, lfo: lfo, depth: depth });
      }
      var hair = ctx.createBufferSource(); hair.buffer = noise(); hair.loop = true;
      var hb = biquad('bandpass', vln ? 3400 : 1700, 0.8), hg = ctx.createGain(); hg.gain.value = vln ? 0.06 : 0.05;
      hair.connect(hb); hb.connect(hg); hg.connect(bow); hair.start(t0);
      var released = true, vib = vln ? 13 : 9, atk = 0.06, lvl = 1;
      return {
        note: function(t, m, dur, vel){
          var f = hz(m), L = vel*lvl, leg = !released;
          desks.forEach(function(d){
            if (leg) d.osc.frequency.setTargetAtTime(f, t, 0.012);
            else d.osc.frequency.setValueAtTime(f, t);
            d.depth.gain.setTargetAtTime(vib*0.15, t, 0.03);
            d.depth.gain.setTargetAtTime(vib, t + 0.18, 0.3);
          });
          if (leg){ bow.gain.setTargetAtTime(L*0.6, t, 0.007); bow.gain.setTargetAtTime(L, t + 0.03, atk*0.7); }
          else bow.gain.setTargetAtTime(L, t, atk);
          if (dur > 0.9){   // a long note breathes: swell, then ease
            bow.gain.setTargetAtTime(L*1.13, t + 0.16, dur*0.3);
            bow.gain.setTargetAtTime(L*0.93, t + dur*0.62, dur*0.22);
          }
          released = false;
        },
        release: function(t, tau){
          bow.gain.setTargetAtTime(0, t, tau || 0.15);
          desks.forEach(function(d){ d.depth.gain.setTargetAtTime(vib*0.5, t, 0.2); });
          released = true;
        },
        colour: function(cool, t, snap){
          var f = vln ? lerp(6200, 2300, cool) : lerp(2600, 1500, cool);
          if (snap) lp.frequency.setValueAtTime(f, t); else lp.frequency.setTargetAtTime(f, t, 1.0);
          vib = vln ? lerp(13, 7, cool) : lerp(9, 6, cool);
          atk = lerp(0.05, 0.09, cool);
          lvl = lerp(1, 0.82, cool);
        }
      };
    }

    // ---- the conductor ---------------------------------------------------------
    var C = { t: 0, cool: 0, coolT: 0, lean: 1, leanT: 1, endReq: false, after: false };
    function glide(dt){
      C.cool += (C.coolT - C.cool)*(1 - Math.exp(-dt/1.6));
      C.lean += (C.leanT - C.lean)*(1 - Math.exp(-dt/0.35));
    }

    // ---- chapter one: Bach -----------------------------------------------------
    function Prelude(from){
      var self = { scale: C_MAJOR }, bar = clamp(from | 0, 0, 34), pos = 0, cur = bar, routing = false;
      function pcsOf(b){
        if (b < 32) return uniq(BACH[b].map(pc));
        if (b < 34) return BACH_RUN[b - 32].pcs;
        return [0, 4, 7];
      }
      function harmony(b){
        if (b < 32) return BACH[b];
        if (b < 34){ var R = BACH_RUN[b - 32]; return R.lo.concat(chordTones(R.pcs, 64, 3)); }
        return BACH_END;
      }
      // keep this bar and the next in memory, render the one after, let the rest go
      function hold2(b){
        var L = wantAround('moment', b);
        store.pin(id, L);
        if (store === STORE) prewarm(L.concat(wantBar(b + 2)));
      }
      function nextBar(){
        bar++;
        // the ending turns for home at the next barline: bar 31 is the dominant
        // seventh, and from there the last four bars resolve on their own.
        if (C.endReq && !routing){ routing = true; if (bar < 30) bar = 30; }
        if (bar > 34) bar = 0;
      }
      self.voiceTones = function(){ return chordTones(pcsOf(cur), 67, 5); };
      self.glintTones = function(){ return chordTones(pcsOf(cur), 76, 3); };
      self.step = function(t){
        cur = bar;
        var cool = C.cool, aft = C.after;
        var s16 = 60/(lerp(66, 57, cool)*(aft ? 0.9 : 1)*4);
        var br = lerp(1, 0.62, cool)*(aft ? 0.85 : 1);
        var dyn = BACH_DYN[bar]*lerp(1, 0.8, cool)*C.lean*(aft ? 0.72 : 1);
        var j = (rnd() - 0.5)*0.008, hv = 0.96 + 0.08*rnd(), m, v, hold, k;
        if (bar === 34){                       // bar 35, the final chord
          var ending = routing || C.endReq;
          BACH_END.forEach(function(n, i){
            piano(t + i*0.02, n, dyn*(i < 2 ? 0.95 : 1.05), ending ? 9 : s16*19, { bright: br, bus: 'mid' });
          });
          // one bar of ring, and bar 1 enters while the chord still sounds: the
          // loop is a da capo, not a gap. After the ending, a breath first.
          var d = ending ? 9 : s16*17;
          if (ending){ C.after = true; C.endReq = false; routing = false; }
          bar = 0; pos = 0;
          return d;
        }
        if (routing && bar >= 31) s16 *= 1.06 + 0.04*(bar - 31);
        if (pos === 0){ s16 *= 1.03; hold2(bar); }
        if (bar < 32){
          var B = BACH[bar], q = pos & 7, hf = pos < 8 ? 1 : 0.95;
          // cool dries the pedal, so the held bass would outweigh the figure: lighten it too
          if (q === 0){ m = B[0]; v = 0.92*lerp(1, 0.82, cool); hold = 8.2; }
          else if (q === 1){ m = B[1]; v = 0.72*lerp(1, 0.82, cool); hold = 7.2; }
          else {
            k = q - 2; m = B[2 + k % 3]; v = FIG_W[k];
            hold = lerp(8 - q + 0.3, 1.6, cool);          // pedal to the half bar, or dry
            if (k === 2 && cool > 0.35)                     // cool: a glassy octave above
              piano(t + j + 0.004, m + 12, dyn*0.3*cool*hf, hold*s16, { bright: 0.8, bus: 'far' });
          }
          piano(t + j, m, dyn*v*hf*hv, hold*s16, { bright: br });
        } else {
          var R = BACH_RUN[bar - 32];
          if (bar === 33) s16 *= 1 + 0.16*pos/15;          // the last run broadens
          if (pos === 0){ m = R.lo[0]; v = 0.92*lerp(1, 0.82, cool); hold = 16.2; }
          else if (pos === 1){ m = R.lo[1]; v = 0.72*lerp(1, 0.82, cool); hold = 15.2; }
          else { k = pos - 2; m = R.fig[k]; v = 0.76 + 0.16*Math.sin(Math.PI*k/13); hold = lerp((pos < 8 ? 8 : 16) - pos + 0.3, 1.6, cool); }
          piano(t + j, m, dyn*v*hv, hold*s16, { bright: br });
        }
        pos++;
        if (pos === 16){ pos = 0; nextBar(); }
        return s16;
      };
      self.impact = function(lingers, t){
        cancelFrom(t);
        var H = harmony(cur), ferm = lingers ? 2.8 : 2.1;
        var vel = (lingers ? 0.4 : 0.52)*lerp(1, 0.85, C.cool);
        var br = (lingers ? 0.65 : 1)*lerp(1, 0.75, C.cool);
        H.forEach(function(n, i){ piano(t + i*0.016, n, vel*(i ? 1 : 0.9), ferm + 0.6, { bright: br, bus: 'mid', gesture: true }); });
        if (!lingers) piano(t + 0.09, H[H.length - 1] + 12, vel*0.5, ferm + 0.6, { bright: 0.9, bus: 'far', gesture: true });
        C.t = Math.max(C.t, t + ferm);
        if (bar !== 34){ pos = 0; nextBar(); }
      };
      self.colour = function(){};
      self.dispose = function(){};
      return self;
    }

    // ---- chapter two: Pachelbel -------------------------------------------------
    function Canon(from){
      var self = { scale: D_MAJOR }, cyc = 0, pos = 0, beat = 0, last = -1, hist = {}, c;
      var P = {
        vc: StringPart('vc', 0.14, 0.3),
        v1: StringPart('vln', -0.36, 0.66),
        v2: StringPart('vln', 0.32, 0.66),
        v3: StringPart('vln', -0.04, 0.62)
      };
      var VOX = [P.v1, P.v2, P.v3];
      store.pin(id, VEIL_SET);
      if (store === STORE) prewarm(VEIL_SET);
      function nextVar(list){ var i = list.indexOf(last); return list[(i + 1) % list.length]; }
      for (c = 0; c < (from | 0); c++){ last = nextVar(CANON_ALL); hist[c] = last; }
      cyc = from | 0;
      self.voiceTones = function(){ return chordTones(GROUND_CH[beat], 69, 5); };
      self.glintTones = function(){ return chordTones(GROUND_CH[beat], 78, 3); };
      self.colour = function(cool, t, snap){ for (var k in P) P[k].colour(cool, t, snap); };
      self.step = function(t){
        var cool = C.cool, aft = C.after;
        var s16 = 60/(lerp(56, 50, cool)*(aft ? 0.92 : 1)*4);
        if (C.endReq && pos >= 16) s16 *= 1 + 0.4*(pos - 16)/16;   // ritardando into the cadence
        var vs = lerp(1, 0.78, cool)*C.lean*(aft ? 0.75 : 1);
        if (pos === 0){
          if (C.endReq) return cadence(t, vs);
          // the leader chooses; the others play what it played one and two
          // grounds ago. That is the canon, and it survives a change of mood.
          last = nextVar(cool > 0.5 ? CANON_CALM : CANON_ALL);
          hist[cyc] = last; delete hist[cyc - 3];
        }
        if ((pos & 3) === 0){
          beat = pos >> 2;
          P.vc.note(t, GROUND[beat], 4*s16, 0.6*vs*(beat ? 0.94 : 1));
          piano(t + 0.006, GROUND[beat] + 12, 0.24*vs, 3.4*s16, { bright: lerp(0.9, 0.6, cool), bus: 'mid' });
        }
        for (var k = 0; k < 3; k++){
          var h = hist[cyc - k]; if (h == null) continue;
          var sl = CANON[h][pos]; if (!sl) continue;
          VOX[k].note(t + (rnd() - 0.5)*0.006, sl.m, sl.len*s16, 0.55*vs*((pos & 3) === 0 ? 1 : 0.86)*(0.95 + 0.1*rnd()));
        }
        pos++;
        if (pos === 32){ pos = 0; cyc++; }
        return s16;
      };
      function cadence(t, vs){
        // the ground's A falls to D, and every voice lands on the chord
        P.vc.note(t, nm('D3'), 7, 0.5*vs);
        P.v3.note(t, nm('A4'), 7, 0.42*vs);
        P.v2.note(t, nm('D5'), 7, 0.42*vs);
        P.v1.note(t, nm('F#5'), 7, 0.45*vs);
        for (var k in P) P[k].release(t + 6.2, 1.2);
        CANON_END.forEach(function(n, i){ piano(t + i*0.035, n, 0.36*vs, 8, { bright: 0.85, bus: 'mid', gesture: true }); });
        C.endReq = false; C.after = true;
        cyc = 0; pos = 0; hist = {}; last = -1; beat = 0;
        return 11.5;
      }
      self.impact = function(lingers, t){
        var ferm = lingers ? 2.6 : 2.0, vel = lingers ? 0.38 : 0.48;
        piano(t, GROUND[beat] + 12, vel*0.9, ferm + 0.6, { bus: 'mid', gesture: true });
        chordTones(GROUND_CH[beat], 62, 4).forEach(function(n, i){
          piano(t + 0.016*(i + 1), n, vel, ferm + 0.6, { bus: 'mid', gesture: true, bright: lingers ? 0.65 : 1 });
        });
        C.t = Math.max(C.t, t + ferm);
      };
      self.dispose = function(t){ for (var k in P) P[k].release(t, 0.4); };
      return self;
    }

    function makePiece(name, from){ return name === 'veil' ? Canon(from) : Prelude(from); }
    var piece = null, pending = null;

    E.master = master;
    E.t0 = 0;
    // the master's level is tracked, never read back: AudioParam.value is stale
    // mid-automation (and frozen when nothing pulls the graph), and Firefox has
    // no cancelAndHoldAtTime. Every fade starts exactly where the last one is.
    var fade = { v0: master.gain.value, to: master.gain.value, t0: 0, tau: 1 };
    E.fadeTo = function(to, t, tau){
      var v = fade.to + (fade.v0 - fade.to)*Math.exp(-Math.max(0, t - fade.t0)/fade.tau);
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(v, t);
      master.gain.setTargetAtTime(to, t, tau);
      fade = { v0: v, to: to, t0: t, tau: tau };
    };
    var peak = 0, fixed = (ir.length*ir.numberOfChannels + ctx.sampleRate)*4;   // hall + bow noise
    // bytes of audio this engine holds: the store, plus anything let go of
    // that a sounding note still plays from, plus the hall and the bow noise
    E.stats = function(){
      var inflight = 0, seen = [];
      live.forEach(function(v){
        [v.hb, v.tb].forEach(function(b){
          if (b && seen.indexOf(b) < 0){ seen.push(b); if (!store.holds(b)) inflight += b.length*4; }
        });
      });
      var total = store.headBytes + store.tailBytes + inflight + fixed;
      if (total > peak) peak = total;
      return { heads: store.headBytes, tails: store.tailBytes, inflight: inflight, fixed: fixed, total: total, peak: peak };
    };
    E.unpin = function(){ store.pin(id, null); };
    E.start = function(t0, mood){
      E.t0 = C.t = t0;
      C.coolT = C.cool = mood === 'cool' ? 1 : 0;
      tone.gain.value = C.cool ? -2 : 0;
      piece = makePiece(chapter, o.from);
      piece.colour(C.cool, t0, true);
    };
    E.pump = function(until, now){
      if (now == null) now = ctx.currentTime;
      prune(now);
      // A throttled tab can miss several bars while the audio clock keeps
      // running. Continue at the next note instead of striking the backlog.
      if (o.live && C.t < now) C.t = now + 0.02;
      var guard = 0;
      while (C.t < until && guard++ < 400){
        if (pending && C.t >= pending.t){
          piece.dispose(C.t);
          chapter = E.chapter = pending.name; pending = null;
          C.after = false; C.endReq = false;
          piece = makePiece(chapter, 0); piece.colour(C.cool, C.t, true);
          music.gain.setTargetAtTime(1, C.t, 0.3);
        }
        var dt = piece.step(C.t);
        glide(dt);
        C.t += dt;
      }
      E.stats();
    };
    E.setMood = function(mood, t, snap){
      C.coolT = mood === 'cool' ? 1 : 0;
      if (snap) C.cool = C.coolT;
      tone.gain.setTargetAtTime(C.coolT ? -2 : 0, t, snap ? 0.01 : 1.0);
      if (piece) piece.colour(C.coolT, t, snap);
    };
    // Let the score continue under the fade. A missed gesture must never
    // ring out later, when the reader or the audio clock comes back.
    function canCue(){
      return !E.muted && (!o.live || (ctx.state === 'running' && !document.hidden));
    }
    E.hover = function(on){ C.leanT = on && canCue() ? 1.07 : 1; };
    E.impact = function(lingers, t){ if (piece && canCue()) piece.impact(lingers, t); };
    E.voice = function(i, op, t){
      if (!piece || !canCue()) return;
      var tones = piece.voiceTones(), idx = clamp(i | 0, 0, 4), m = tones[idx];
      var vel = (op.ending ? 0.3 : 0.42)*(C.after ? 0.9 : 1), br = lerp(0.95, 0.75, C.cool);
      if (op.means && (idx === 1 || idx === 2) && !op.ending){
        // the voice that carries the weight arrives a step high and sighs down into the chord
        piano(t, stepAbove(m, piece.scale), vel, 0.46, { bus: 'far', bright: br, gesture: true });
        piano(t + 0.42, m, vel*0.85, 2.6, { bus: 'far', bright: br, gesture: true });
      } else {
        piano(t, m, vel, op.ending ? 4 : 2.6, { bus: 'far', bright: br, gesture: true });
      }
      if (op.ending && !C.after) C.endReq = true;
    };
    E.whoosh = function(t){
      if (!piece || !canCue()) return;
      piece.glintTones().forEach(function(m, i){
        piano(t + i*0.075, m, 0.2*(C.after ? 0.8 : 1), 2.2, { bus: 'far', bright: 0.8, gesture: true });
      });
    };
    E.ending = function(){ if (!C.after) C.endReq = true; };
    E.switchTo = function(name, t){
      if (name === chapter || (pending && pending.name === name)) return;
      music.gain.setTargetAtTime(0, t, 0.35);
      pending = { name: name, t: t + 1.6 };
    };
    return E;
  }

  // ===========================================================================
  // THE PUBLIC FACE — the same API the pages already call.
  // ===========================================================================
  var ctx = null, E = null, started = false, muted = false, mood = 'warm', timer = null;
  var requested = false, atEnding = false, notify = function(){};
  var TARGET = 1.0;              // master level, un-muted
  var chap = opts.chapter || ((W.location && /veil/i.test(W.location.pathname)) ? 'veil' : 'moment');

  function fadeMute(e, on, t){
    e.muted = on;
    if (on) e.hover(false);
    e.fadeTo(on ? 0.0001 : TARGET, t, on ? 0.2 : 0.3);   // ~1 s out, ~1.4 s back
  }

  function unavailable(){
    AUDIO = false;
    warmQ = [];
    clearInterval(timer);
    if (E) E.unpin();
    E = null;
    if (ctx){
      ctx.onstatechange = null;
      if (ctx.state !== 'closed'){
        try { ctx.close().catch(function(){}); } catch(e){}
      }
      ctx = fallbackCtx = null;
    }
    notify();
  }

  function tick(){
    if (!E || ctx.state !== 'running') return;
    var ahead = (typeof document !== 'undefined' && document.hidden) ? 1.6 : 0.2;   // hidden tabs tick slowly
    try { E.pump(ctx.currentTime + ahead); }
    catch(e){ unavailable(); if (W.console) console.warn('switchyard audio stopped:', e); }
  }

  function syncSound(){
    if (!ctx) return;
    if (ctx.state === 'closed'){ unavailable(); return; }
    if (ctx.state !== 'running'){
      if (E) E.hover(false);
    } else if (!started && !muted){
      try {
        started = true;
        fallbackCtx = ctx;
        E = makeEngine(ctx, chap, { level: 0.0001, live: true });
        var now = ctx.currentTime;
        E.fadeTo(TARGET, now, 0.08);
        E.start(now + 0.3, mood);
        if (atEnding) E.ending();
        timer = setInterval(tick, 40);
        tick();
      } catch(e){ unavailable(); return; }
    }
    notify();
  }

  function init(){
    // A silent read should not build a synthesizer. Keep the chapter, mood
    // and ending ready in case the reader brings the music in later.
    requested = true;
    if (!AUDIO || muted) return;
    try {
      if (!ctx){
        ctx = new AC();
        ctx.onstatechange = syncSound;
      }
      // Resume inside the gesture, including after an OS interruption.
      if (ctx.state === 'suspended' || ctx.state === 'interrupted'){
        var resumed = ctx.resume();
        if (resumed) resumed.then(syncSound, unavailable);
      }
      syncSound();
    } catch(e){ unavailable(); }
  }

  function setMood(m){
    mood = m === 'cool' ? 'cool' : 'warm';
    if (!E) return;
    var now = ctx.currentTime;
    E.setMood(mood, now, now < E.t0 + 0.3);     // set during Begin: no glide
  }

  function impact(lingers){ if (E) E.impact(!!lingers, ctx.currentTime + 0.005); }
  function voice(i, o){ if (E) E.voice(i, o || {}, ctx.currentTime + 0.005); }
  function whoosh(){ if (E) E.whoosh(ctx.currentTime + 0.005); }
  function choiceHover(on){ if (E) E.hover(!!on); }
  function heartbeat(){}
  function ending(){ atEnding = true; if (E) E.ending(); }

  function chapter(name){
    name = name === 'veil' ? 'veil' : 'moment';
    if (!E){ chap = name; return; }
    chap = name;
    E.switchTo(name, ctx.currentTime);
  }

  function toggleMute(){
    muted = !muted;
    if (E) fadeMute(E, muted, ctx.currentTime);
    else if (muted) warmQ = [];
    if (!muted && requested) init();
    return muted;
  }

  function renderOffline(seconds, o){
    o = o || {};
    if (!OAC) return Promise.reject(new Error('no OfflineAudioContext'));
    var rate = o.sampleRate || 48000;
    var oc = new OAC(2, Math.ceil(rate*seconds), rate);
    // o.reference: whole notes with no budget, the way the first version stored
    // them (true = 48 kHz, or a rate); render both and subtract to measure what
    // storage costs
    var rr = o.reference === true ? 48000 : o.reference;
    var st = rr ? Store(rr, 11, Infinity, Infinity) : STORE;
    var e = makeEngine(oc, o.chapter || chap, { level: TARGET, from: o.from, store: st });
    e.start(0.05, o.mood || (o.chapter === 'veil' ? 'cool' : 'warm'));
    var ev = (o.events || []).slice().sort(function(a, b){ return a.t - b.t; });
    for (var T = 0; T < seconds; T += 0.05){
      while (ev.length && ev[0].t <= T){
        var x = ev.shift();
        if (x.type === 'mood') e.setMood(x.v, x.t, false);
        else if (x.type === 'impact') e.impact(!!x.lingers, x.t);
        else if (x.type === 'voice') e.voice(x.i, x, x.t);
        else if (x.type === 'whoosh') e.whoosh(x.t);
        else if (x.type === 'hover') e.hover(!!x.on);
        else if (x.type === 'ending') e.ending();
        else if (x.type === 'mute') fadeMute(e, !!x.on, x.t);
      }
      e.pump(T + 0.2, T);           // notes that would have finished by T are let go, as live
    }
    var mem = e.stats();
    e.unpin();
    return oc.startRendering().then(function(b){ b.switchyard = mem; return b; });
  }

  // the first bars' notes are built while the reader is still on the Begin page
  if (AUDIO) setTimeout(function(){ if (AUDIO && !started && !muted) prewarm(wantAround(chap, 0)); }, 900);

  function stats(){ return E ? E.stats() : null; }

  return {
    init: init,
    setMood: setMood,
    heartbeat: heartbeat,
    impact: impact,
    voice: voice,
    whoosh: whoosh,
    choiceHover: choiceHover,
    toggleMute: toggleMute,
    chapter: chapter,
    ending: ending,
    renderOffline: renderOffline,
    stats: stats,
    onStateChange: function(fn){ notify = fn; },
    get available(){ return AUDIO; },
    get enabled(){ return AUDIO && !muted && (!ctx || ctx.state === 'running'); },
    get muted(){ return muted; }
  };
}
