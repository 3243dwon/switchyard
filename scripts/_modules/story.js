/* ============================================================================
   STORY — the endings' logic, kept apart from the page so it can be tested.

   Like the other modules this file is inlined into the page as text (play.ts
   reads it), and test/story.test.ts evaluates the same text, so the page and
   the test run one copy of the logic. No DOM, no globals beyond the function.

   composeEnding: chapter one's three paragraphs for any of the 64 routes.
   STORY.md §6: each paragraph compares moments that differ by one variable,
   so a different answer names the variable that moved it.
     log  — [{id, diesMany}] in the order the moments were met
     E    — COPY.ending (one.ending in _story.json)

   lifeUnder: chapter two's reading of one life under the rules the reader
   wrote. Each life is governed by exactly one rule (its position's `rule`
   names the round); that rule's lean picks the life's fate line, its ending
   paragraph and its learn card. 27 rule sets × 4 lives, all tested.
     picks — [{round, lean}] one per round, as the reader chose them
     pos   — one of DATA.positions ({id, rule})
     D     — DATA (_veil.json)

   chamberState: what the drawing behind the glass shows under the rules
   written so far. The harvest is nine sacks however it is divided; the other
   two rules move the ground and the door. An unwritten rule reads as null.
     leans — {harvest, floor, stranger}, each a lean id or null
   ============================================================================ */
function composeEnding(log, E){
  var by={}; log.forEach(function(e){ by[e.id]=e; });
  var acted=function(id){ return by[id] ? !by[id].diesMany : null; };
  var b=function(x){ return x ? '1' : '0'; };
  var nA=log.filter(function(e){return !e.diesMany;}).length, nS=log.length-nA;
  var tally = nA===0 ? E.tally.none : nS===0 ? E.tally.all :
    E.tally.some.replace('{acted}',E.numberWords[nA]).replace('{stayed}',E.numberWords[nS]);
  var S=acted('switch'), F=acted('footbridge'), L=acted('loop'),
      W=acted('ward'), B=acted('beloved'), P=acted('passenger');
  var how=[E.how[b(S)+b(F)+b(L)], E.ward[b(F||L)+b(W)]].join(' ');
  var others=log.filter(function(e){return e.id!=='passenger';}),
      k=others.filter(function(e){return !e.diesMany;}).length;
  var who=[E.beloved[b(S)+b(B)], E.self[b(P)+(k===0?'none':k===others.length?'all':'')]].join(' ');
  return [tally,how,who];
}

/* does a lean promise the worst-placed life something? (equal and worst-off do) */
function protects(lean){ return lean==='equal' || lean==='worstoff'; }

function governingPick(picks, pos){
  for (var i=0;i<picks.length;i++) if (picks[i].round===pos.rule) return picks[i];
  return null;
}

function lifeUnder(picks, pos, D){
  var g=governingPick(picks,pos), p=protects(g.lean);
  var key={weakest:   p?'weakestFloor':'weakestNoFloor',
           stranger:  p?'strangerOpen':'strangerWaits',
           average:   p?'averageShared':'averageKeeps',
           fortunate: p?'fortunateShares':'fortunateKeeps'}[pos.id];
  return {pos:pos.id, round:g.round, lean:g.lean, protects:p,
          fate:D.fate[g.lean][pos.id], ending:D.ending[key], learn:D.leans[g.lean]};
}

function chamberState(leans){
  var h={ equal:    {weakest:3, average:3, fortunate:3},
          worstoff: {weakest:4, average:3, fortunate:2},
          desert:   {weakest:0, average:3, fortunate:6} }[leans.harvest];
  return {
    sacks:{ pile:h?0:9, weakest:h?h.weakest:0, average:h?h.average:0, fortunate:h?h.fortunate:0,
            stranger:leans.stranger==='equal'?3:0 },
    floor:leans.floor||'none',
    door:{ equal:'open', worstoff:'bed', desert:'ajar' }[leans.stranger]||'shut'
  };
}
