/* ============================================================================
   ENDING — what both chapters' endings share: the five who rode along, drawn
   once more across the window, each standing over the column of what they were
   watching for. Point at one, in the drawing or in the words, and the other
   four step back.

     councilHTML(lead, V, last)       the section, as markup
     drawCouncil(scope, at)           draws it; at: 'table' in chapter two
     revealCouncil(scope, T, voice)   on being reached: one at a time, and
                                      voice(i) is called as each arrives
   Needs buildScene (scene.js). No other globals.
   ============================================================================ */
function councilHTML(lead, V, last){
  return '<section class="five" id="five"><h3 class="five-lead endline">' + lead + '</h3>' +
    '<div class="shot" id="fiveshot" aria-hidden="true"></div><div class="five-cols">' +
    V.order.map(function(k){
      return '<div class="cvoice" data-k="' + k + '"><p class="clabel">' + V.label[k] + '</p><p class="cschool">' + V.school[k] + '</p><p class="cline">' + V.close[k] + '</p></div>';
    }).join('') + '</div>' + (last ? '<p class="endline last">' + last + '</p>' : '') + '</section>';
}

function drawCouncil(scope, at){
  var box = scope.querySelector('#fiveshot'), cols = scope.querySelector('.five-cols'), five = scope.querySelector('#five');
  var w = box.clientWidth, h = box.clientHeight, cs = cols.children;
  // the distance from one column's left edge to the next, and where the first
  // figure stands: a little in from the edge its words are set on
  var step = cs.length > 1 ? cs[1].offsetLeft - cs[0].offsetLeft : 0;
  var one = getComputedStyle(cols).display !== 'grid' || step <= 0;
  var x0 = one ? 0.12 : (cs[0].getBoundingClientRect().left - box.getBoundingClientRect().left + Math.min(40, step * 0.2)) / w;
  box.innerHTML = buildScene('council', 'warm', { at: at, pitch: one ? 0.19 : step / w, from: x0 }, w && h ? w / h : 4);
  if (five.hasAttribute('data-in')) five.querySelectorAll('.cv5').forEach(function(g){ g.classList.add('in'); });
  function on(k){ if (k) five.setAttribute('data-on', k); else five.removeAttribute('data-on');
    five.querySelectorAll('[data-k]').forEach(function(e){ e.classList.toggle('on', e.getAttribute('data-k') === k); }); }
  five.onpointerover = function(e){
    if (e.pointerType === 'touch') return;
    var g = e.target.closest && e.target.closest('[data-k]');
    on(g ? g.getAttribute('data-k') : null);
  };
  five.onpointerleave = function(){ on(null); };
}

function revealCouncil(scope, T, voice){
  var five = scope.querySelector('#five'), cs = five.querySelectorAll('.cvoice');
  var shot = five.querySelector('#fiveshot'), room = scope.closest('#room');
  var instant = T.reduced || !('IntersectionObserver' in window);
  function show(c){
    var g = five.querySelector('.cv5[data-k="' + c.getAttribute('data-k') + '"]');
    c.classList.add('show'); if (g) g.classList.add('in');
  }
  function inView(){
    if (document.hidden || !shot.isConnected) return false;
    var s = shot.getBoundingClientRect(), r = room.getBoundingClientRect();
    return Math.min(s.bottom, r.bottom) - Math.max(s.top, r.top) > s.height * 0.15;
  }
  // One timer at a time, so a busy or backgrounded tab cannot bunch up
  // the entrances. A reader who has scrolled on has left the voices behind.
  function next(i){
    if (i >= cs.length) return;
    setTimeout(function(){
      if (!instant) show(cs[i]);
      if (voice && inView()) voice(i);
      next(i + 1);
    }, 260);
  }
  function listen(){
    if (!inView()) return;
    room.removeEventListener('scroll', listen);
    window.removeEventListener('resize', listen);
    document.removeEventListener('visibilitychange', listen);
    next(0);
  }
  T.revealOnView(five.querySelectorAll('.five-lead,.shot,.last'), function(el){
    if (el !== shot) return;
    five.setAttribute('data-in', '');
    if (!instant){ next(0); return; }
    // Reduced motion reveals the whole ending immediately. Keep the
    // individual musical entrances for when the drawing is reached.
    Array.prototype.forEach.call(cs, show);
    room.addEventListener('scroll', listen, { passive: true });
    window.addEventListener('resize', listen);
    document.addEventListener('visibilitychange', listen);
    listen();
  });
}
