/* ============================================================================
   TRANSITIONS — what a sheet of paper can honestly do.

   This module used to be 534 lines: a gold bloom flash, a canvas of perspective
   speed-streaks, chromatic aberration, a vignette punch, and a "hold under
   black" that queried a #fade element neither page ever contained. None of it
   survives the white room. A bloom on white is invisible, a dark flash on white
   is a jump-scare, chromatic aberration is a lens artifact and there is no lens,
   and a vignette is the frame telling you what to feel.

   What a sheet can do is bring words onto itself, change its words while the
   drawing stays, and turn over. Pacing is the whole of the craft here: the
   words leave before the drawing, the white holds for a breath, the next
   drawing rises into place, and only then does anything start to move.

   The states live in CSS (data-turn / data-card / data-keep on #stage, see
   CHROME in _design.ts); this file only decides when each one begins. Every
   step can be hurried — a click or a key collapses the rest of the sequence.
   ============================================================================ */
function createTransitions(stageEl){
  var doc = stageEl.ownerDocument;
  var reduce = false;
  try {
    var mq = (doc.defaultView || window).matchMedia('(prefers-reduced-motion: reduce)');
    reduce = mq.matches;
    if (mq.addEventListener) mq.addEventListener('change', function(e){ reduce = e.matches; });
    else if (mq.addListener) mq.addListener(function(e){ reduce = e.matches; });
  } catch (e) {}

  var room  = stageEl.querySelector('#room'),
      scene = stageEl.querySelector('#scene'),
      text  = stageEl.querySelector('#text'),
      card  = stageEl.querySelector('#card');

  function safe(fn){ try { fn && fn(); } catch (e) { if (window.console) console.error(e); } }

  // The fragment carries the reader's route and any comparison. Keep the
  // ordinary anchor as a fallback, but skip by focus when the story is live.
  stageEl.querySelector('.skip').addEventListener('click',function(e){
    e.preventDefault();
    room.focus({preventScroll:true});
  });

  /* ---- keep what has focus in sight ---------------------------------
     During a moment the drawing is pinned to the top of the room, on the
     ending the yard is, and on a wide screen the way on is pinned to the
     bottom. A control the keyboard reaches can land under any of them, where
     the browser counts it as in view. After the browser's own scroll, move
     the room just enough to clear them. */
  if (room) room.addEventListener('focusin', function(e){
    var el = e.target;
    if (!text.contains(el) || el.closest('.lives-head .walk')) return;
    var later = window.requestAnimationFrame ? function(f){ window.requestAnimationFrame(f); } : function(f){ setTimeout(f, 16); };
    function adjust(recheck){
      if (doc.activeElement !== el) return;
      var r = room.getBoundingClientRect(), top = r.top, bottom = r.bottom, pad = 12;
      // beside the words (a phone held sideways) the drawing covers nothing
      var over = function(p){ var a = p.getBoundingClientRect(), b = el.getBoundingClientRect(); return a.left < b.right && b.left < a.right; };
      var pinned = function(p){ return p && !p.contains(el) && getComputedStyle(p).position === 'sticky' && over(p); };
      [scene, text.querySelector('.bay'), text.querySelector('.chamber')].forEach(function(p){ if (pinned(p)) top = Math.max(top, p.getBoundingClientRect().bottom); });
      [text.querySelector('.cc'), text.querySelector('.cb.low')].forEach(function(p){ if (pinned(p)) bottom = Math.min(bottom, p.getBoundingClientRect().top); });
      var b = el.getBoundingClientRect();
      if (b.top < top + pad) room.scrollTop -= top + pad - b.top;
      else if (b.bottom > bottom - pad) room.scrollTop += b.bottom - (bottom - pad);
      else return;
      // Undo at the foot can bring a previously offscreen sticky plate
      // back over the selected rule. Measure it once after the scroll.
      if (recheck) later(function(){ adjust(false); });
    }
    later(function(){ adjust(true); });
  });

  // A reader tabbing through the pause is asking for the next control.
  function tabToReply(e, skip){
    if (e.key !== 'Tab' || e.shiftKey || !skip || text.querySelector('#next.show') ||
        (e.target !== doc.body && !room.contains(e.target))) return;
    e.preventDefault();
    skip(true);
  }

  /* The answers come in last. Until they can be read, neither a tap on
     the drawing nor a keyboard shortcut should be able to choose one. */
  function waitForChoices(group){
    group.setAttribute('inert','');
    function check(){
      if (!group.isConnected || !group.hasAttribute('inert')) return;
      if (parseFloat(getComputedStyle(group).opacity) >= .85) group.removeAttribute('inert');
      else requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  }
  function showQuestion(){
    var pending = text.querySelector('#choices[inert]');
    if (!pending) return false;
    text.querySelectorAll('.line').forEach(function(el){
      el.style.transition = 'none';
      el.classList.add('show');
    });
    pending.removeAttribute('inert');
    return true;
  }
  var began = null;
  room.addEventListener('click', function(e){
    if (e.target.closest('#beginBtn') && e.detail){
      began = {time:e.timeStamp, x:e.clientX, y:e.clientY};
      return;
    }
    if (stageEl.dataset.phase !== 'choose') return;
    // Reduced motion can put an answer in the exact spot Begin occupied.
    var repeat = began && e.detail && e.timeStamp - began.time < 500 &&
      Math.hypot(e.clientX - began.x, e.clientY - began.y) < 16;
    began = null;
    if (showQuestion() || repeat){
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  doc.addEventListener('keydown', function(e){
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || stageEl.dataset.phase !== 'choose') return;
    var shortcut = /^[123]$/.test(e.key);
    if (!shortcut && (e.key !== 'Tab' || !room.contains(e.target))) return;
    if ((shortcut && e.repeat) || showQuestion()){
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  /* ---- bring lines onto the sheet -----------------------------------
     One class, one stagger. The elements already carry their own transition
     from the stylesheet; this only decides when each one is allowed to land. */
  function revealLines(scope, o){
    o = o || {};
    var sel     = o.selector || '.line',
        stagger = o.stagger  != null ? o.stagger : 60,
        start   = o.start    != null ? o.start   : 0,
        els     = scope.querySelectorAll(sel);

    if (reduce){
      for (var i = 0; i < els.length; i++) els[i].classList.add('show');
      return;
    }
    Array.prototype.forEach.call(els, function(el, k){
      if (el.id === 'choices') waitForChoices(el);
      el.style.transitionDelay = (start + k*stagger) + 'ms';
      // two frames: the first commits the initial state, the second animates
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){ el.classList.add('show'); });
      });
      // the delay is for arriving only; a later state change should be prompt
      setTimeout(function(){ el.style.transitionDelay = ''; }, start + k*stagger + 700);
    });
  }

  /* ---- change the words, keep the drawing ---------------------------
     Used when the reader acts: the sentence they were reading leaves, the
     answer to it arrives in the same place, and the plate never blinks. */
  function swap(cb, o){
    o = o || {};
    if (reduce || !text){ safe(cb); return; }
    var OUT = o.out || 180;
    text.style.transition = 'opacity ' + OUT + 'ms cubic-bezier(.22,.61,.36,1)';
    text.style.opacity = '0';
    setTimeout(function(){
      text.style.transition = 'none';
      safe(cb);
      text.style.opacity = '';
      void text.offsetWidth;
      text.style.transition = '';
    }, OUT);
  }

  /* ---- turn the page ------------------------------------------------
     o.swap   — runs while everything is invisible: build the next state here
     o.done   — runs as the next state starts to rise: start motion here
     o.card   — {n, t, b?}: b is a sentence under the title. Hold a title card in the white between the two
     o.keep   — the drawing stays; only the words turn (chapter two's rounds)
     Returns { hurry } — collapse whatever is left of the sequence. */
  function turn(o){
    o = o || {};
    var timers = [], phase = 'out', swapped = false, finished = false;
    function at(ms, fn){ timers.push(setTimeout(fn, ms)); }
    function clear(){ timers.forEach(clearTimeout); timers = []; }
    function doSwap(){ if (swapped) return; swapped = true; if (room) room.scrollTop = 0; safe(o.swap); }
    function rise(){
      if (finished) return; finished = true; clear();
      doSwap();
      stageEl.removeAttribute('data-card');
      stageEl.setAttribute('data-turn', 'pre');
      void stageEl.offsetWidth;                       // commit the pre-position
      requestAnimationFrame(function(){
        stageEl.removeAttribute('data-turn');
        stageEl.removeAttribute('data-keep');
        safe(o.done);
      });
    }

    // a card that carries a sentence is read, not glimpsed: with motion reduced
    // it still stands, it just does not move
    if (reduce && o.card && o.card.b && card){
      card.querySelector('.card-n').textContent = o.card.n || '';
      card.querySelector('.card-t').textContent = o.card.t || '';
      card.querySelector('.card-b').textContent = o.card.b;
      doSwap();
      stageEl.setAttribute('data-turn', 'pre'); stageEl.setAttribute('data-card', '');
      var go = function(){
        if (finished) return; finished = true; clear();
        stageEl.removeAttribute('data-turn'); stageEl.removeAttribute('data-card');
        safe(o.done);
      };
      at(o.hold || 760, go);
      return { hurry: go };
    }
    if (reduce){
      doSwap(); finished = true;
      stageEl.removeAttribute('data-turn'); stageEl.removeAttribute('data-card');
      safe(o.done);
      return { hurry: function(){} };
    }

    if (o.keep) stageEl.setAttribute('data-keep', '');
    stageEl.setAttribute('data-turn', 'out');
    var OUT = o.keep ? 220 : 380;

    if (o.card && card){
      var n = card.querySelector('.card-n'), t = card.querySelector('.card-t'), b = card.querySelector('.card-b');
      if (n) n.textContent = o.card.n || '';
      if (t) t.textContent = o.card.t || '';
      if (b) b.textContent = o.card.b || '';
      at(OUT, function(){
        doSwap();
        stageEl.setAttribute('data-turn', 'pre');
        stageEl.setAttribute('data-card', '');
        phase = 'card';
        // the card lets go a moment before the drawing arrives under it
        at(480 + (o.hold || 760), function(){
          stageEl.removeAttribute('data-card');
          at(160, rise);
        });
      });
    } else {
      at(OUT, rise);
    }
    return { hurry: rise, get phase(){ return phase; } };
  }

  /* Backward-compatible: the old white cross-dissolve, now a turn without a card. */
  function between(cb){ turn({ swap: cb }); }

  /* ---- the strike landed --------------------------------------------
     The single acknowledgement that something happened: the drawing dips
     once and comes straight back. It reads as a blink, not a flash. */
  function flashImpact(){
    if (reduce) return;
    var el = scene || room;
    if (!el || !el.animate) return;
    el.animate(
      [{ opacity: 1 }, { opacity: .9, offset: .25 }, { opacity: 1 }],
      { duration: 320, easing: 'cubic-bezier(.22,.61,.36,1)' }
    );
  }

  /* ---- turn a card over ---------------------------------------------
     The face turns to its edge, the other side is set while the card has no
     face at all, and it turns back with a little give at the end. Two
     animations rather than one, so the swap lands at the edge whatever the
     main thread is doing. The first half gathers speed and the second sheds
     it: a turn is one in-out gesture, split at its middle.
     mid()  — set the other side here (nothing can be seen)
     done() — the card is flat again
     Called again while a turn is under way, it never restarts from flat: in
     the first half the turn already running takes the newest mid(); in the
     second half the card turns back to its nearer edge from the angle it is
     at, and over again from there.
     Reduced motion: no rotation, a short dip in opacity. */
  function flip(el, mid, done){
    if (!el || !el.animate){ safe(mid); safe(done); return; }
    var s = el._flip;
    if (s && s.phase === 'away'){ s.mid = mid; s.done = done; return; }
    var P = 'perspective(1400px) ', from = P + 'rotateY(0deg) scale(1)', edge = 90, dur = 210;
    if (s && s.b){
      from = getComputedStyle(el).transform;
      var m = /matrix3d\(([^)]+)\)/.exec(from), sin = m ? -parseFloat(m[1].split(',')[2]) : 0;
      if (sin < 0) edge = -90;
      if (from === 'none') from = P + 'rotateY(0deg) scale(1)';
      dur = 160;
      try { s.b.cancel(); } catch (e) {}
    }
    s = el._flip = { phase: 'away', mid: mid, done: done, b: null };
    function settle(b){ b.onfinish = function(){ if (el._flip === s) el._flip = null; safe(s.done); }; }
    if (reduce){
      var d0 = el.animate([{ opacity: +getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 90, fill: 'forwards' });
      d0.onfinish = function(){
        if (el._flip !== s) return;
        safe(s.mid); s.phase = 'back';
        var d1 = s.b = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
        d0.cancel(); settle(d1);
      };
      return;
    }
    var a = el.animate([{ transform: from }, { transform: P + 'rotateY(' + edge + 'deg) scale(1.04)' }],
      { duration: dur, easing: 'cubic-bezier(.6,.04,.98,.34)', fill: 'forwards' });
    a.onfinish = function(){
      if (el._flip !== s) return;
      safe(s.mid); s.phase = 'back';
      var b = s.b = el.animate(
        [{ transform: P + 'rotateY(' + (-edge) + 'deg) scale(1.04)' },
         { transform: P + 'rotateY(' + (edge > 0 ? 5 : -5) + 'deg) scale(1)', offset: .72 },
         { transform: P + 'rotateY(0deg) scale(1)' }],
        { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
      a.cancel(); settle(b);
    };
  }

  /* ---- step into the picture ----------------------------------------
     On a cover the title sits over the drawing. Begin takes the title away
     and the drawing rises into the place it will keep (a FLIP: measured
     before and after, then moved from the old place to the new), so the
     picture the reader pressed is the one they are now standing in. */
  function stepIn(lede){
    if (!lede || lede.hidden) return;
    var go = function(){
      var y0 = scene ? scene.getBoundingClientRect().top : 0;
      lede.hidden = true; lede.innerHTML = ''; if (room) room.scrollTop = 0;
      var dy = scene ? y0 - scene.getBoundingClientRect().top : 0;
      if (dy && scene.animate && !reduce) scene.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }],
        { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    if (reduce || !lede.animate){ go(); return; }
    var a = lede.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards' });
    a.onfinish = function(){ go(); a.cancel(); };
  }

  /* ---- a cover that idles -------------------------------------------
     A loop that moves beside other content stops by itself within five
     seconds, and at once while the tab is hidden (WCAG 2.2.2: nothing moves
     on its own for longer unless the reader can stop it). wake() gives it
     another five seconds, so the drawing comes alive again under the pointer
     or the keyboard. o.limit 0: no limit, for a loop the reader is holding
     (pointer on it); o.now: take the first step at once. Still under
     reduced motion. */
  function idle(step, ms, o){
    var limit = o && o.limit != null ? o.limit : 5000, t = null, until = 0;
    function halt(){ if (t){ clearInterval(t); t = null; } }
    function tick(){ if (doc.hidden || (limit && Date.now() > until)){ halt(); return; } safe(step); }
    function wake(){
      if (reduce) return;
      until = Date.now() + limit;
      if (!t){ if (o && o.now) safe(step); t = setInterval(tick, ms); }
    }
    return { wake: wake, stop: halt };
  }

  /* ---- rewrite a passage in place -----------------------------------
     The old words leave, the new ones arrive in the same place, and the
     passage is washed (.fresh) so the eye finds what changed. Returns false
     when nothing changed: an unchanged sentence is left completely still.
     Rewritten again while the words are leaving, the leaving carries on and
     lands the newest words; while they are arriving, they leave from the
     opacity they have reached, so nothing ever flashes back to full.
     o.wash === false — no wash: for a place whose whole content is replaced,
     where there is no single changed sentence to point at. */
  function mark(el){ el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh'); }
  function recompose(el, html, o){
    var wash = !(o && o.wash === false);
    if (!el || el._sy === html) return false;
    var first = el._sy == null;
    el._sy = html;
    if (first){ el.innerHTML = html; return false; }
    if (reduce || !el.animate){ el.innerHTML = html; if (wash) mark(el); return true; }
    if (el._out) return true;
    var o0 = el._in ? +getComputedStyle(el).opacity : 1;
    if (el._in){ try { el._in.cancel(); } catch (e) {} el._in = null; }
    var out = el._out = el.animate([{ opacity: o0 }, { opacity: 0 }],
      { duration: Math.max(1, Math.round(140 * o0)), easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards' });
    out.onfinish = function(){
      el._out = null;
      el.innerHTML = el._sy;
      var inn = el._in = el.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
      inn.onfinish = function(){ if (el._in === inn) el._in = null; };
      out.cancel();
      if (wash) mark(el);
    };
    return true;
  }

  /* ---- ask, and only then be told -------------------------------------
     The name philosophers use waits folded under a question. The button opens
     and closes its panel; onOpen runs once the panel has its place. */
  function disclose(btn, onOpen){
    var panel = btn && doc.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.onclick = function(){
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.hidden = !open;
      if (!open) return;
      if (panel.animate && !reduce) panel.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
      if (onOpen) safe(function(){ onOpen(panel); });
    };
  }

  /* ---- follow what was called -----------------------------------------
     On one column, something the reader asked for can arrive below the fold.
     The room scrolls until it is clear of the way on, which is pinned to the
     bottom edge, but never so far that its first line goes under the plate. */
  var NARROW = window.matchMedia ? window.matchMedia('(max-width:899px)') : { matches: false };
  function pinned(el){ return !!el && getComputedStyle(el).position === 'sticky'; }
  function follow(el, room, plate){
    if (!el || !room || !NARROW.matches) return;
    var r = room.getBoundingClientRect(), b = el.getBoundingClientRect(), top = r.top, foot = room.querySelector('.cc');
    var p = plate && plate.getBoundingClientRect();
    if (p && pinned(plate) && p.left < b.right && p.right > b.left) top += p.height;
    var over = b.bottom - (r.bottom - 16 - (foot && !foot.contains(el) && pinned(foot) ? foot.offsetHeight : 0));
    over = Math.min(over, b.top - top - 16);
    if (over > 0) room.scrollBy({ top: over, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---- arrive when seen -----------------------------------------------
     For a page long enough to scroll: each element lands as it comes into
     the room, not all at once somewhere below the fold. onShow runs as it
     lands. Reduced motion, or no observer: everything is simply there. */
  function revealOnView(els, onShow){
    els = Array.prototype.slice.call(els || []);
    if (reduce || !('IntersectionObserver' in window)){
      els.forEach(function(el){ el.classList.add('show'); if (onShow) safe(function(){ onShow(el); }); });
      return;
    }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('show');
        if (onShow) safe(function(){ onShow(e.target); });
      });
    }, { root: room, rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
    els.forEach(function(el){ io.observe(el); });
  }

  return {
    tabToReply: tabToReply,
    revealLines: revealLines,
    swap: swap,
    turn: turn,
    between: between,
    flashImpact: flashImpact,
    flip: flip,
    recompose: recompose,
    disclose: disclose, follow: follow,
    stepIn: stepIn,
    idle: idle,
    revealOnView: revealOnView,
    get reduced(){ return reduce; }
  };
}
