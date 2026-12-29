/* ============================================================================
   PROGRESS — where a reader is, kept so a reload or a stray click loses
   nothing, and the ending in the address so a link can carry it.

   Inlined into both chapters as text, like the other modules; test/progress
   evaluates readDigits from the same text.

   A chapter's state is a string of digits, one per decision, each the index
   of the choice taken ('0110' — stayed, acted, acted, stayed). It lives in
   sessionStorage under the chapter's key while the run goes on, and on the
   ending also in the address (#route=…, #rules=…), with the switches thrown
   since (#try=…) when they differ, so a copied link opens that ending.
   Anything that does not read cleanly is ignored, never half-applied.
   ============================================================================ */

/* the digits of `s` if each is below its limit and there are at least `need`
   and at most limits.length of them; otherwise null */
function readDigits(s, limits, need){
  if (typeof s !== 'string' || !/^[0-9]*$/.test(s)) return null;
  if (s.length < need || s.length > limits.length) return null;
  var out = [];
  for (var k = 0; k < s.length; k++){ var d = +s.charAt(k); if (d >= limits[k]) return null; out.push(d); }
  return out;
}

/* sessionStorage under one key; silent where storage is refused (private modes) */
function createProgress(key){
  var store = null;
  try { store = window.sessionStorage; store.setItem(key + '.t', '1'); store.removeItem(key + '.t'); } catch (e) { store = null; }
  return {
    load: function(){ try { return store ? store.getItem(key) : null; } catch (e) { return null; } },
    save: function(v){ try { if (store) store.setItem(key, v); } catch (e) {} },
    clear: function(){ try { if (store) store.removeItem(key); } catch (e) {} }
  };
}

/* What the reader answered at the first junction, from chapter one's saved run
   (`limits` are its junctions' choice counts): 0 or 1, or null if they have not
   been there. Chapter two asks before it offers the way back, and the return
   asks before it plays. */
function firstAnswer(saved, limits){
  var r = readDigits(saved, limits, 1);
  return r ? r[0] : null;
}

/* the address's #a=1&b=2, as an object */
function readHash(){
  var o = {};
  String(location.hash || '').replace(/^#/, '').split('&').forEach(function(kv){
    var i = kv.indexOf('=');
    if (i > 0) { try { o[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); } catch (e) {} }
  });
  return o;
}

/* replace the address's hash without a new history entry; {} clears it */
function writeHash(o){
  var s = Object.keys(o).filter(function(k){ return o[k] != null && o[k] !== ''; })
    .map(function(k){ return k + '=' + o[k]; }).join('&');
  var h = s ? '#' + s : '';
  if (h === (location.hash || '')) return;
  try { history.replaceState(history.state, '', location.pathname + location.search + h); } catch (e) {}
}

/* Sound belongs to the reading, across both pages, but never to a shared link. */
function bindSound(button, audio){
  var pref = createProgress('switchyard.muted');
  function paint(){
    var on = audio.enabled;
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.disabled = !audio.available;
    if (button.disabled) button.setAttribute('aria-label', 'Sound unavailable');
    button.querySelector('.slabel').textContent = button.disabled ? 'Sound unavailable' :
      button.getAttribute(on ? 'data-on' : 'data-off');
  }
  function restore(){
    var value = pref.load();
    if (value != null && (value === '1') !== audio.muted) audio.toggleMute();
    paint();
  }
  button.onclick = function(){
    // An interrupted context can be silent even though the reader wants
    // sound. Retry on that first click without changing the preference.
    if (!audio.muted && !audio.enabled) audio.init();
    else pref.save(audio.toggleMute() ? '1' : '0');
    paint();
  };
  audio.onStateChange(paint);
  restore();
  window.addEventListener('pageshow', function(e){ if (e.persisted) restore(); });
}
