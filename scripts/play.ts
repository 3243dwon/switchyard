/**
 * INSIDE THE MOMENT — chapter one, drawn as a switchyard.
 *   node scripts/play.ts   then open out/play.html (also written as out/index.html)
 *
 * A switchyard is a set of junctions, and so is this chapter: six moments, two
 * ways through each, sixty-four routes. The cover is the first junction drawn
 * large, the trolley idling far back on its run-up, with the yard as a route map
 * under it. Holding the pointer on Begin or on the drawing lets the trolley
 * creep; pressing either steps into the picture: the title leaves, the drawing
 * stays, and the first moment starts from where the trolley stopped.
 *
 * Each moment is one junction. The strip on the bottom rail is the route so far,
 * and choosing throws that junction there as the trolley takes the line on the
 * plate. After the outcome come two things the reader may take or leave: a card
 * naming what this junction tests, and a row of five voices, each heard on
 * request in one shared place.
 *
 * The ending is the whole yard with a switch at every junction. Throwing one
 * sends the trolley down another route: the plate for that junction turns over
 * to the other outcome and the three paragraphs rewrite themselves.
 *
 * Every word the reader sees comes from _prose.json (each moment’s fiction) or
 * _story.json (the frame; see STORY.md). Nothing reader-facing is written here.
 */

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { C, EASE, MOTION, SITE, STORY, icon, shell, railTop, railBottom, endColophon, yard, yardPaths, learnBox, voiceRow } from "./_design.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
mkdirSync(out, { recursive: true });

const prose = JSON.parse(readFileSync(join(root, "scripts", "_prose.json"), "utf8")) as any[];
const mod = (n: string) => readFileSync(join(root, "scripts", "_modules", n + ".js"), "utf8");
const AUDIO = mod("audio");
const TRANS = mod("transitions");
const SCENE = mod("scene");
const STORYJS = mod("story");
const PROGRESSJS = mod("progress");

const ONE = STORY.one;

/* _prose.json's array order is play order, and _story.json names the same
   order so the ending's pairs can be reasoned about. Two lists that must agree
   are checked here, at build time, so they cannot drift apart unnoticed. */
const ids = prose.map((d) => d.id);
if (JSON.stringify(ids) !== JSON.stringify(ONE.order)) {
  throw new Error(`play.ts: _prose.json order [${ids}] does not match _story.json one.order [${ONE.order}]`);
}
for (const id of ids) {
  if (!ONE.moments[id]) throw new Error(`play.ts: _story.json one.moments has no entry for "${id}"`);
}

const COUNTS: Record<string, { many: number; few: number }> = {
  switch: { many: 5, few: 1 },
  footbridge: { many: 5, few: 1 },
  loop: { many: 5, few: 1 },
  beloved: { many: 5, few: 1 },
  ward: { many: 5, few: 1 },
  passenger: { many: 5, few: 1 },   // five against one: only who the one is changes
};

const DATA = prose.map((d) => {
  const m = ONE.moments[d.id];
  return {
    id: d.id,
    title: m.title,
    change: m.change,
    signpost: m.signpost || null,
    kind: d.kind,
    mood: d.mood,
    counts: COUNTS[d.id] || { many: 5, few: 1 },
    situationLines: d.situationLines,
    stakes: d.stakes,
    choices: d.choices.map((c: any, i: number) => ({
      id: c.id,
      label: c.label,
      consequence: c.consequence,
      lingers: c.lingers,
      diesMany: i === 0,
      voices: c.voices,
    })),
  };
});

/* The fiction's frame, straight from _story.json: nothing reader-facing is
   written in this file. */
const COPY = {
  you: STORY.ui.you,
  voices: { order: STORY.voices.order, label: STORY.voices.label, short: STORY.voices.short,
            school: STORY.voices.school, close: STORY.voices.close.one },
  play: ONE.play,
  yardLabel: ONE.begin.yardLabel,
  ending: ONE.ending,
  moments: ONE.moments,
  ret: STORY.two.return,
  home: STORY.two.ending.home,
};

const UI = { ...SITE.ui };

/* The cover is the first junction itself: the switch drawn large with the
   trolley idling far back, the title over it, and under it the yard as a
   route map, the hook and Begin. Pressing Begin (or the drawing) steps into
   that picture: the title leaves, the drawing stays, the trolley moves. */
const LEDE = `<p class="b-what line">${ONE.begin.kicker}</p><p class="b-title line" aria-hidden="true">${ONE.begin.title}</p>`;
const BEGIN = `
<div class="cover">
  <div class="b-yard line">${yard({ cls: "map dream", nums: true, label: ONE.begin.yardLabel })}</div>
  <p class="b-hook line">${ONE.begin.hook.replace(/(\w+-\w+)/g, `<span class="nw">$1</span>`)}</p>
  <div class="b-go line"><button class="advance show" type="button" id="beginBtn">${SITE.ui.begin} ${icon("chevron")}</button></div>
  <p class="b-meta line">${ONE.begin.meta}</p>
  <div class="b-more line"><p class="b-sub">${ONE.begin.sub}</p><p class="b-note">${ONE.begin.note}</p></div>
</div>`;

/* the motion that belongs to the yard, not the interface */
const YM = {
  dream: 1700,    /* one imagined switch thrown on the route map, this often */
  creep: 3200,    /* Begin or the drawing under the pointer: the trolley inching to its limit */
  creepMax: 0.45, /* how much of the run-up still ahead of it the trolley may creep before Begin */
} as const;

const APP = `
(function(){
  var V=COPY.voices, ORDER=V.order, E=COPY.ending, P=COPY.play, YP=YARDP;
  function $(id){return document.getElementById(id);}
  var stage=$('stage'),room=$('room'),sceneEl=$('scene'),textEl=$('text'),soundEl=$('sound'),
      stepEl=$('stepn'),liveEl=$('live'),hintEl=$('hint'),ledeEl=$('lede'),stripSvg=document.querySelector('#progress .yard');
  var A=createAudio({chapter:'moment'}), T=createTransitions(stage);
  var i=0, log=[], started=false, timers=[], troAnim=null, trailAnim=null, phase='', skip=null, turning=null;
  var crept0=0, creep=null, dream=null;
  /* Progress (_modules/progress.js): the route so far, one digit per junction,
     the choice's index (0 stays, 1 acts). A link to an ending (#route=…, plus
     #try=… for switches thrown since) wins over a run saved in this tab. */
  var PROG=createProgress('switchyard.one'), LIM=DATA.map(function(d){return d.choices.length;}),
      HASH=readHash(), RES=readDigits(HASH.route,LIM,LIM.length), TRY=RES&&readDigits(HASH['try'],LIM,LIM.length);
  if(!RES) RES=readDigits(PROG.load(),LIM,1);
  /* The return: chapter two's last step comes back to the first junction with
     #return=1. FIRST is what the reader answered there the first time; without
     it there is nothing to come back to, and the page opens on its cover.
     &now= is this time's answer, so a reload keeps it instead of asking again. */
  var FIRST=HASH['return']?firstAnswer(PROG.load(),LIM):null, RET=FIRST!=null, R=COPY.ret;
  function code(r){ return r.map(function(x){return x?'1':'0';}).join(''); }
  function entry(d,c){ return {id:d.id,kind:d.kind,diesMany:c.diesMany,lingers:c.lingers,label:c.label,
                               means:d.kind==='means'&&!c.diesMany}; }
  var SVGNS='http://www.w3.org/2000/svg', CHEV=${JSON.stringify(icon("chevron"))}, BACK=${JSON.stringify(icon("back"))};
  var BEAR='${EASE.bear}', COMMIT='${EASE.commit}', ROLL='${EASE.roll}';
  var OFFSET_OK=(function(){try{return !!(window.CSS&&CSS.supports&&(CSS.supports('offset-path','path("M0 0 L1 1")')||CSS.supports('motion-path','path("M0 0 L1 1")')));}catch(e){return false;}})();

  function fmt(s,o){return String(s).replace(/\\{(\\w+)\\}/g,function(m,k){return o&&o[k]!=null?o[k]:m;});}
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');}
  function clearTimers(){timers.forEach(clearTimeout);timers=[];}
  /* On one column, something that arrives below the fold is scrolled into
     view, clear of the way on when that rides the bottom edge. */
  function follow(el){ T.follow(el,room,sceneEl); }
  function later(ms,fn){timers.push(setTimeout(fn,ms));}
  function say(s){ if(liveEl) liveEl.textContent=s; }
  function setPhase(p,n){
    phase=p; stage.setAttribute('data-phase',p);
    var h=UI.hints[p]; hintEl.innerHTML=h?fmt(h,{n:n||2}):'';
  }
  function vname(k){ return V.label[k]+'<span class="vs">\\u00a0· '+V.school[k]+'</span>'; }
  function focusQuiet(el){ if(el&&(!document.activeElement||document.activeElement===document.body||!document.contains(document.activeElement)||textEl.contains(document.activeElement))) el.focus({preventScroll:true}); }

  /* ---- the yard. One geometry everywhere; a route is one boolean per
     junction (true: the loop, the act). ---------------------------------- */
  function leg(k,act){ return 'M'+YP.x0[k]+' '+YP.M+(act?YP.act[k]:YP.stay[k]); }
  function routeD(r){ var d=YP.entry; for(var k=0;k<r.length;k++) d+=r[k]?YP.act[k]:YP.stay[k]; return d+YP.exitC; }
  function setSegs(svg,r,upto){
    if(!svg) return; var g=svg.querySelectorAll('.yseg');
    for(var k=0;k<g.length;k++) g[k].setAttribute('data-s',k<upto&&r[k]!=null?(r[k]?'act':'stay'):'');
  }
  /* The yard's trolley is parked by its style and moved by an animation
     that leaves nothing behind, so a cancelled run never strands it. */
  function roll(svg,d,from,to,dur,easing){
    var t=svg&&svg.querySelector('.ytro'); if(!t||!OFFSET_OK) return null;
    if(t._a){ try{t._a.cancel();}catch(e){} t._a=null; }
    t.style.offsetPath="path('"+d+"')"; t.style.offsetDistance=to;
    if(!dur||T.reduced||!t.animate) return null;
    t._a=t.animate([{offsetDistance:from},{offsetDistance:to}],{duration:dur,easing:easing||ROLL});
    return t._a;
  }
  /* the strip on the rail: the route so far, and the junction you are at */
  function paintStrip(){
    if(stripSvg){
      var r=log.map(function(e){return !e.diesMany;}), g=stripSvg.querySelectorAll('.yseg');
      setSegs(stripSvg,r,r.length);
      for(var k=0;k<g.length;k++) g[k].classList.toggle('now',k===i&&!log[k]&&started&&phase!=='end');
      if(log.length) stripSvg.classList.add('go');
      stripSvg.classList.toggle('done',log.length>=DATA.length);
    }
    stepEl.textContent=RET?R.place:fmt(P.junction,{n:Math.min(i+1,DATA.length)});
  }

  /* ---- the drawing's geometry, read from the scene contract ------------ */
  function sc(){ return sceneEl.querySelector('#sy-scene'); }
  function geo(s){
    s=s||sc(); if(!s) return {};
    return {ap:s.getAttribute('data-approach'),stay:s.getAttribute('data-stay'),act:s.getAttribute('data-act'),
            ts:(s.getAttribute('data-tscale')||'0.34 1').split(' ').map(parseFloat),
            still:s.hasAttribute('data-still')};
  }
  function ends(d){ var n=(d||'').match(/-?[\\d.]+/g)||[]; return {x0:n[0],y0:n[1],x1:n[n.length-2],y1:n[n.length-1]}; }
  /* place the trolley on a path without moving it there; at is true (the
     end), false (the start) or a fraction of the way */
  function park(tro,d,at,s){
    if(!tro||!d)return;
    if(OFFSET_OK){
      tro.style.offsetRotate='0deg'; tro.style.offsetPath="path('"+d+"')";
      tro.style.offsetDistance=at===true?'100%':at?(at*100)+'%':'0%'; tro.style.transform='scale('+s+')';
    } else {
      var e=ends(d); tro.setAttribute('transform','translate('+(at===true?e.x1:e.x0)+' '+(at===true?e.y1:e.y0)+') scale('+s+')');
    }
  }
  function drive(el,d,dur,easing,from,to,f0){
    if(!(el&&OFFSET_OK&&el.animate)) return null;
    el.style.offsetRotate='0deg'; el.style.offsetPath="path('"+d+"')";
    return el.animate([{offsetDistance:((f0||0)*100)+'%',transform:'scale('+from+')'},{offsetDistance:'100%',transform:'scale('+to+')'}],
      {duration:dur,easing:easing,fill:'forwards'});
  }
  function drawTrail(el,dur,easing,start){
    if(!(el&&el.animate)) return null;
    return el.animate([{strokeDashoffset:start==null?1:start},{strokeDashoffset:0}],{duration:dur,easing:easing,fill:'forwards'});
  }
  function stopAnims(){
    [troAnim,trailAnim].forEach(function(a){if(a){try{a.cancel();}catch(e){}}});
    troAnim=trailAnim=null;
  }

  function renderScene(d,f){
    stopAnims();
    sceneEl.innerHTML=buildScene(d.id,d.mood,d.counts);
    sceneEl.setAttribute('data-id',d.id);
    var s=sc(); if(!s) return;
    s.setAttribute('data-mood',d.mood);
    // the aim: the line a choice would set, drawn in dashes while you consider it
    var tr=s.querySelector('#sy-trail'), aimEl=document.createElementNS(SVGNS,'path');
    aimEl.setAttribute('id','sy-aim');
    if(tr&&tr.parentNode) tr.parentNode.insertBefore(aimEl,tr);
    else (s.querySelector('#sy-world')||s).appendChild(aimEl);
    var g=geo(s);
    if(g.ap) park(s.querySelector('#sy-trolley'),g.ap,f||false,g.ts[0]+(g.ts[1]-g.ts[0])*(f||0));
    if(tr&&f) tr.style.strokeDashoffset=String(1-f);
  }

  /* The run-up. f is how far the trolley already crept on the cover; the
     moment starts from there. Where there is no line (the ward), or no
     motion wanted, the hazard is simply drawn where it ends. */
  function approach(f){
    f=f||0;
    if(i===0){ if(stripSvg) stripSvg.classList.add('go'); roll(stripSvg,YP.entry,'0%','100%',${MOTION.approach},BEAR); }
    var s=sc(); if(!s) return;
    var g=geo(s), tro=s.querySelector('#sy-trolley'), tr=s.querySelector('#sy-trail');
    if(!g.ap) return;
    if(g.still||T.reduced||!OFFSET_OK){ park(tro,g.ap,true,g.ts[1]); if(tr) tr.style.strokeDashoffset='0'; return; }
    var dur=Math.max(${MOTION.slow},Math.round(${MOTION.approach}*(1-f)));
    troAnim=drive(tro,g.ap,dur,BEAR,g.ts[0]+(g.ts[1]-g.ts[0])*f,g.ts[1],f);
    trailAnim=drawTrail(tr,dur,BEAR,1-f);
    if(!troAnim) park(tro,g.ap,true,g.ts[1]);
  }

  function aim(c){
    var s=sc(), a=s&&s.querySelector('#sy-aim'); if(!a) return;
    if(!c){ a.classList.remove('on'); s.removeAttribute('data-aim'); return; }
    var g=geo(s); a.setAttribute('d',(c.diesMany?g.stay:g.act)||'');
    a.classList.add('on'); s.setAttribute('data-aim',c.diesMany?'stay':'act');
  }

  /* ---- the cover ------------------------------------------------------- */
  function cover(){
    setPhase('begin');
    ledeEl.hidden=false; ledeEl.innerHTML=LEDE;
    renderScene(DATA[RES&&RES.length<DATA.length?RES.length:0]);
    textEl.className='solo'; textEl.innerHTML=BEGIN;
    var map=textEl.querySelector('.yard'), b=$('beginBtn'), r=[];
    if(RES){
      b.innerHTML=(RES.length<DATA.length?fmt(${JSON.stringify(ONE.begin.resume)},{n:RES.length+1}):${JSON.stringify(SITE.ui.toEnding)})+' '+CHEV;
      var fr=document.createElement('button'); fr.type='button'; fr.id='freshBtn'; fr.className='advance quiet show';
      fr.textContent=${JSON.stringify(SITE.ui.fresh)}; b.parentNode.appendChild(fr);
      fr.onclick=function(){ RES=TRY=null; PROG.clear(); writeHash({}); fr.parentNode.removeChild(fr);
        b.innerHTML=${JSON.stringify(SITE.ui.begin)}+' '+CHEV; b.focus({preventScroll:true}); };
    }
    T.revealLines(room,{selector:'.line',stagger:${MOTION.stagger},start:120});
    for(var k=0;k<DATA.length;k++) r.push(Math.random()<.5);
    setSegs(map,r,r.length);
    roll(map,YP.entry,'0%','0%',0);
    // the map idles: in an imagined route, one switch at a time is thrown.
    // It rests after a few throws and wakes under the pointer or the keyboard.
    dream=T.idle(function(){
      if(phase!=='begin'){ if(dream){ dream.stop(); dream=null; } return; }
      var k=Math.floor(Math.random()*r.length); r[k]=!r[k]; setSegs(map,r,r.length);
    },${YM.dream});
    dream.wake();
    [b,sceneEl].forEach(function(el){ el.addEventListener('pointerenter',function(){ if(dream) dream.wake(); }); });
    b.addEventListener('focus',function(){ if(dream) dream.wake(); });
    b.onclick=begin;
    sceneEl.onclick=function(){ if(phase==='begin') begin(); };
    // The run-up starts out of frame, so the trolley idles at the furthest
    // point back where it can be seen. Begin, or the drawing, held under the
    // pointer: it inches up the line from there.
    var s=sc(), g=geo(s), tro=s&&s.querySelector('#sy-trolley'), tr=s&&s.querySelector('#sy-trail');
    var f0=tro&&g.ap&&!g.still&&OFFSET_OK?inView(tro,g):0, sc0=g.ts?g.ts[0]+(g.ts[1]-g.ts[0])*f0:1;
    if(tro&&g.ap) park(tro,g.ap,f0,sc0);
    if(tr) tr.style.strokeDashoffset=String(1-f0);
    if(tro&&tro.animate&&OFFSET_OK&&!T.reduced&&g.ap&&!g.still){
      var o={duration:${YM.creep},easing:'${EASE.creep}',fill:'forwards'}, f1=f0+(1-f0)*${YM.creepMax};
      creep=[tro.animate([{offsetDistance:(f0*100)+'%',transform:'scale('+sc0+')'},
                          {offsetDistance:(f1*100)+'%',transform:'scale('+(g.ts[0]+(g.ts[1]-g.ts[0])*f1)+')'}],o)];
      if(tr) creep.push(tr.animate([{strokeDashoffset:1-f0},{strokeDashoffset:1-f1}],o));
      creep.forEach(function(a){a.pause();});
      // begin() clears creep while phase is still 'begin', and the leaving button fires pointerleave
      var go=function(){ if(!creep||phase!=='begin')return; creep.forEach(function(a){ if(a.playState!=='finished') a.play(); }); },
          hold=function(){ if(!creep||phase!=='begin')return; creep.forEach(function(a){ if(a.playState==='running') a.pause(); }); };
      [b,sceneEl].forEach(function(el){ el.addEventListener('pointerenter',go); el.addEventListener('pointerleave',hold); });
      b.addEventListener('focus',go); b.addEventListener('blur',hold);
    }
    paintStrip();
  }
  /* the fraction of the run-up at which the trolley's front is a fifth of the
     way into the drawing: as far back as it can idle and still be seen */
  function inView(tro,g){
    var box=sceneEl.getBoundingClientRect(), want=box.left+box.width*.2, lo=0, hi=1;
    if(!box.width) return 0;
    for(var k=0;k<12;k++){ var m=(lo+hi)/2; park(tro,g.ap,m,g.ts[0]); if(tro.getBoundingClientRect().right<want) lo=m; else hi=m; }
    return Math.round(lo*1000)/1000;
  }
  /* how far the trolley crept, as a fraction of its run-up; it is parked
     there, so the first moment starts from where it stands */
  function crept(){
    var s=sc(), g=geo(s), tro=s&&s.querySelector('#sy-trolley'), tr=s&&s.querySelector('#sy-trail');
    if(!tro||!g.ap) return 0;
    var v=parseFloat(getComputedStyle(tro).offsetDistance), f=isFinite(v)?Math.max(0,Math.min(.95,v/100)):0;
    if(creep){ creep.forEach(function(a){ try{a.cancel();}catch(e){} }); creep=null; }
    park(tro,g.ap,f,g.ts[0]+(g.ts[1]-g.ts[0])*f);
    if(tr) tr.style.strokeDashoffset=String(1-f);
    return f;
  }
  function begin(){
    if(started)return; started=true;
    A.init();
    if(dream){ dream.stop(); dream=null; }
    crept0=crept();
    sceneEl.onclick=null;
    T.stepIn(ledeEl);   // the title leaves; the same drawing rises to take its place
    if(RES){            // back into a saved run, or a linked ending
      RES.forEach(function(x,k){ log.push(entry(DATA[k],DATA[k].choices[x])); }); i=RES.length; RES=null;
      if(i>=DATA.length){ T.swap(function(){ ending(); if(TRY){ ROUTE=TRY.map(Boolean); TRY=null; paintYard(); recomposeParas(); } revealEnding(); },{out:${MOTION.base - 20}}); return; }
    }
    T.swap(arrive,{out:${MOTION.base - 20}});
  }

  /* ---- a moment -------------------------------------------------------- */
  function arrive(){
    clearTimers(); skip=null; room.onclick=null;
    var d=DATA[i], f=crept0; crept0=0;      // the creep belongs to whichever junction the cover showed
    setPhase('choose',d.choices.length);
    textEl.className='';
    if(sceneEl.getAttribute('data-id')!==d.id) renderScene(d,f);
    A.setMood(d.mood);
    paintStrip();
    // the drawing finishes rising before anything on it moves
    if(!RET) later(T.reduced?0:(i===0?${MOTION.base}:${MOTION.slow}),function(){approach(f);});

    var h='<div class="ca">';
    if(d.signpost) h+='<p class="line change">'+d.signpost+'</p>';
    h+='<p class="line change">'+(RET?R.change:d.change)+'</p><h2 class="title line" id="mtitle" tabindex="-1">'+d.title+'</h2>';
    d.situationLines.forEach(function(l,k){h+='<p class="line sit'+(k?'':' lede')+'">'+l+'</p>';});
    h+='</div><div class="cb low"><p class="line stakes">'+d.stakes+'</p>'+
       '<div class="line choices" id="choices" role="group" aria-label="'+esc(UI.choices)+'"></div></div>';
    textEl.innerHTML=h;
    T.revealLines(textEl,{selector:'.line',stagger:${MOTION.stagger},start:${MOTION.base}});

    var cw=$('choices');
    d.choices.forEach(function(c,n){
      var b=document.createElement('button');
      b.className='choice'; b.type='button';
      b.innerHTML='<span class="dot" aria-hidden="true"></span><span class="lbl">'+c.label+'</span>'+
        '<kbd class="key" aria-hidden="true">'+(n+1)+'</kbd><span class="chev" aria-hidden="true">'+CHEV+'</span>';
      function on(){ if(phase!=='choose')return; A.choiceHover(true,c.lingers); aim(c); }
      function off(){ if(phase!=='choose')return; A.choiceHover(false,c.lingers); aim(null); }
      b.addEventListener('pointerenter',on); b.addEventListener('pointerleave',off);
      b.addEventListener('focus',on); b.addEventListener('blur',off);
      b.onclick=function(){choose(c,b);};
      cw.appendChild(b);
    });
    focusQuiet($('mtitle'));
    say((RET?R.change+' ':'')+d.title+'. '+d.situationLines.join(' ')+' '+d.stakes);
  }

  /* The five voices, on request (voiceRow in _design.ts, shared with chapter
     two): hearing another replaces the one speaking; every one heard stays marked. */
  function hear(b,c){
    var k=b.getAttribute('data-k'), idx=+b.getAttribute('data-i'), heavy=c.lingers&&(k==='line'||k==='tend');
    A.voice(idx,{means:heavy});
    Array.prototype.forEach.call(textEl.querySelectorAll('.tok'),function(t){ t.setAttribute('aria-pressed',t===b?'true':'false'); });
    b.classList.add('heard');
    var sp=$('speech');
    T.recompose(sp,'<p class="sn'+(heavy?' linger':'')+'">'+vname(k)+'</p><p class="sl">'+c.voices[k]+'</p>',{wash:false});
    later(${MOTION.base},function(){ follow(sp); });
  }

  function choose(c,btn){
    if(phase!=='choose')return;
    clearTimers(); setPhase('voices');
    var d=DATA[i], m=COPY.moments[d.id];
    // "lingers" is emotional weight, not doctrine: the rail records the
    // doctrine (you acted, and the act needed the body), derived, never stored.
    if(RET){ A.init(); hintEl.innerHTML=''; writeHash({'return':1,now:c.diesMany?0:1}); }
    else { log.push(entry(d,c)); PROG.save(code(log.map(function(e){return !e.diesMany;}))); }
    A.choiceHover(false,c.lingers);

    // the hand: the row you chose holds, the other leaves the sheet
    var cw=$('choices');
    if(cw){ cw.classList.add('decided');
      Array.prototype.forEach.call(cw.children,function(b){b.classList.add(b===btn?'chosen':'declined');b.setAttribute('aria-disabled','true');}); }

    // the junction is thrown on the rail as the trolley takes the line on the plate
    paintStrip();
    if(!RET) roll(stripSvg,leg(i,!c.diesMany),'0%','100%',${MOTION.travel + 150},COMMIT);

    var s=sc(), tro=s&&s.querySelector('#sy-trolley'), tr=s&&s.querySelector('#sy-trail');
    var g=geo(s), outp=c.diesMany?g.stay:g.act, still=g.still||!outp;
    var travel=(T.reduced||still)?0:${MOTION.travel};
    aim(c);
    if(troAnim){try{troAnim.finish();}catch(e){}}
    if(trailAnim){try{trailAnim.finish();}catch(e){}}
    if(tr) tr.style.strokeDashoffset='0';     // the approach stays drawn
    stopAnims();
    if(outp&&s){
      var tr2=null;
      if(tr&&!still){ tr2=tr.cloneNode(false); tr2.removeAttribute('id'); tr2.setAttribute('d',outp);
        tr2.style.strokeDashoffset='1'; tr.parentNode.insertBefore(tr2,tr.nextSibling); }
      if(travel){ troAnim=drive(tro,outp,travel,COMMIT,g.ts[1],g.ts[1]); trailAnim=tr2?drawTrail(tr2,travel,COMMIT):null; }
      if(!troAnim) park(tro,outp,true,g.ts[1]);
      if(tr2&&!trailAnim) tr2.style.strokeDashoffset='0';
    }

    var arrived=false, rendered=false, landed=false, spoken=false;
    function land(){
      if(landed||!arrived||!rendered)return; landed=true;
      A.impact(c.lingers); T.flashImpact();
      if(s){ s.classList.add(c.diesMany?'dead-many':'dead-few'); aim(null); }
      var cons=$('cons'); if(cons) cons.classList.add('show');
      say(c.consequence);
      later(${MOTION.hush},speak);
    }
    /* First the picture and one line, and nothing else to do. Then the voices,
       the question under them, and the way on. */
    function speak(){
      if(spoken)return; spoken=true;
      if(RET){ answers(c); return; }
      T.revealLines(textEl,{selector:'.rise',stagger:${MOTION.stagger},start:0});
      var w=$('next'); if(w){ w.classList.add('show'); w.onclick=advance; }
    }
    later(travel,function(){arrived=true;land();});
    later(T.reduced?0:${MOTION.hold},function(){
      T.swap(function(){
        textEl.innerHTML=RET?after(c):
          '<div class="ca"><p class="did line" id="did" tabindex="-1">'+fmt(COPY.you,{label:c.label})+'</p>'+
          '<p class="consequence" id="cons">'+c.consequence+'</p>'+
          LEARN.replace('{body}',function(){ return '<p class="fterm">'+m.term+'</p><p class="flearn">'+m.learn+'</p>'; })+'</div>'+
          '<div class="cb">'+${JSON.stringify(voiceRow(ONE.play.voicesPrompt))}+'</div>'+
          '<div class="cc"><button class="advance" type="button" id="next">'+UI.next+' '+CHEV+'</button></div>';
        Array.prototype.forEach.call(textEl.querySelectorAll('.tok'),function(b){ b.onclick=function(){hear(b,c);}; });
        if(!RET){ T.recompose($('speech'),''); T.disclose($('ask'),follow); }
        T.revealLines(textEl,{selector:'.line',stagger:0,start:0});
        focusQuiet($('did'));
        rendered=true; land();
      });
    });

    // Impatience, for the keyboard as well as the mouse, and in one press.
    skip=function(){
      if(troAnim){try{troAnim.finish();}catch(e){}}
      if(trailAnim){try{trailAnim.finish();}catch(e){}}
      arrived=true;
      if(!rendered) return;     // the words are still changing; the next press lands
      land(); clearTimers(); speak();
      Array.prototype.forEach.call(textEl.querySelectorAll('.rise'),function(p){p.classList.add('show');});
    };
    room.onclick=function(e){ if(e.target.closest&&e.target.closest('button,a'))return; if(skip)skip(); };
  }

  /* ---- the return --------------------------------------------------------
     The first junction once more, after chapter two, with nothing different
     about it. It is outside the sixty-four routes: nothing here is logged,
     saved over the first answer, or drawn on the yard. The drawing comes back
     by itself, the trolley closes on the junction in silence, and only then
     do the words. After the choice there are no voices and no name for it:
     the picture holds, the first answer arrives beside this one, and the
     piece is over. */
  function returnTo(){
    started=true; stage.setAttribute('data-return','');
    setPhase('pause'); textEl.className=''; textEl.innerHTML='';
    renderScene(DATA[0]); A.setMood(DATA[0].mood); paintStrip();
    // a new page has had no gesture yet, so the piece starts on the first one
    ['pointerdown','keydown'].forEach(function(n){ document.addEventListener(n,function(){ A.init(); },{once:true}); });
    var now=readDigits(HASH.now,LIM.slice(0,1),1);
    if(now){ settled(DATA[0].choices[now[0]]); return; }
    later(T.reduced?0:${MOTION.slow},function(){ approach(0); });
    later(T.reduced?0:${MOTION.hush},arrive);
  }
  function after(c){
    return '<div class="ca"><p class="when rise">'+R.now+'</p><p class="did line" id="did" tabindex="-1">'+fmt(COPY.you,{label:c.label})+'</p>'+
      '<p class="consequence" id="cons">'+c.consequence+'</p></div>'+
      '<div class="cb"><p class="when rise">'+R.first+'</p><p class="did" id="first">'+fmt(COPY.you,{label:COPY.moments[DATA[0].id].past[FIRST]})+'</p></div>'+
      '<div class="cc"><a class="advance quiet" id="home" href="./">'+COPY.home+'</a></div>';
  }
  function answers(c){
    T.revealLines(textEl,{selector:'.rise',stagger:0,start:0});
    var f=$('first'); f.classList.add('show'); follow(f);
    say(R.first+': '+f.textContent+' '+R.now+': '+$('did').textContent);
    later(T.reduced?0:${MOTION.hush},function(){ $('home').classList.add('show'); });
  }
  /* reloaded after answering: the junction as it was left, at once */
  function settled(c){
    var s=sc(), g=geo(s), outp=c.diesMany?g.stay:g.act, tr=s.querySelector('#sy-trail');
    park(s.querySelector('#sy-trolley'),outp,true,g.ts[1]);
    if(tr){ tr.setAttribute('d',(g.ap||'')+' '+(outp||'')); tr.style.strokeDashoffset='0'; }
    s.classList.add(c.diesMany?'dead-many':'dead-few');
    setPhase('voices'); hintEl.innerHTML=''; textEl.innerHTML=after(c);
    Array.prototype.forEach.call(textEl.querySelectorAll('.line,.consequence'),function(p){p.classList.add('show');});
    answers(c);
  }

  function advance(){
    if(phase!=='voices')return;
    clearTimers(); room.onclick=null; skip=null; setPhase('turn'); A.whoosh();
    var n=i+1;
    if(n<DATA.length){
      var d=DATA[n];
      turning=T.turn({
        card:{n:fmt(P.junction,{n:n+1}),t:d.title},
        hold:${MOTION.card},
        swap:function(){ i=n; renderScene(d); textEl.innerHTML=''; paintStrip(); },
        done:function(){ turning=null; arrive(); }
      });
    } else {
      turning=T.turn({ swap:function(){ i=n; ending(); }, done:function(){ turning=null; revealEnding(); } });
    }
  }
  // the turn can always be hurried: a click anywhere that is not a control
  stage.addEventListener('click',function(e){
    if(phase!=='turn'||!turning)return;
    if(e.target.closest&&e.target.closest('a,button'))return;
    turning.hurry();
  });

  /* ---- after ------------------------------------------------------------
     STORY.md §6, verbatim: each paragraph compares two moments that differ by
     one variable, so a different answer names the variable that moved you.
     Checked by the story agent against all 64 paths, which is what lets the
     ending yard drive any of them. */
  /* composeEnding(log, E) lives in _modules/story.js, so test/story.test.ts runs the same copy. */

  var ORIG=[], ROUTE=[], SEEN={}, SEL=0, ySvg=null, LEN=null;
  function rkey(r){ return r.map(function(x){return x?'1':'0';}).join(''); }
  function routeLog(r){ return DATA.map(function(d,k){ return {id:d.id,diesMany:!r[k]}; }); }
  /* lengths of the yard's pieces, so a run can start at any junction */
  function lens(){
    if(LEN) return LEN;
    try{
      var p=document.createElementNS(SVGNS,'path'); p.setAttribute('fill','none'); ySvg.appendChild(p);
      var L=function(d){ p.setAttribute('d',d); return p.getTotalLength(); };
      LEN={entry:L(YP.entry),stay:L(leg(0,false)),act:L(leg(0,true)),exit:L(YP.exit)};
      p.parentNode.removeChild(p);
    }catch(e){ LEN={entry:56,stay:112,act:250,exit:52}; }
    return LEN;
  }
  /* Send the trolley down the current route: from the entry, or lifted onto
     junction k (a quick fade, so the jump reads as a placing, not a glitch). */
  function runRoute(k,fromEntry){
    if(!ySvg) return;
    var L=lens(), before=fromEntry?0:L.entry, total, j, t=ySvg.querySelector('.ytro');
    for(j=0;j<k;j++) before+=ROUTE[j]?L.act:L.stay;
    total=before; for(j=k;j<ROUTE.length;j++) total+=ROUTE[j]?L.act:L.stay; total+=L.exit;
    roll(ySvg,routeD(ROUTE),(before/total*100)+'%','100%',Math.round(Math.min(1600,Math.max(560,(total-before)*1.5))),ROLL);
    if(!fromEntry&&t&&t.animate&&!T.reduced) t.animate([{opacity:0},{opacity:1}],{duration:${MOTION.fast},easing:'${EASE.out}'});
  }
  function paintYard(){
    setSegs(ySvg,ROUTE,ROUTE.length);
    var g=ySvg.querySelectorAll('.yseg'), bs=textEl.querySelectorAll('.yb'), n=0;
    for(var k=0;k<g.length;k++){
      var off=ROUTE[k]!==ORIG[k]; if(off) n++;
      g[k].classList.toggle('thrown',off); g[k].classList.toggle('sel',k===SEL);
      if(bs[k]) bs[k].setAttribute('aria-pressed',off?'true':'false');
    }
    // while the route is not the one driven, say so: the paragraphs still say "You"
    $('walk').classList.toggle('on',n>0);
    $('wtext').textContent=fmt(E.walking,{n:n});
    $('routes').textContent=fmt(E.routes,{n:Object.keys(SEEN).length});
    // the address holds this ending: the route driven, and the one on the yard now
    writeHash({route:code(ORIG),'try':n?code(ROUTE):null});
  }
  /* the plate for junction k, at rest as the current route leaves it */
  function paintCard(k){
    var d=DATA[k], act=ROUTE[k], m=COPY.moments[d.id], card=$('jcard'), plate=card.querySelector('.plate');
    var w=plate.clientWidth, h=plate.clientHeight;
    plate.innerHTML=buildScene(d.id,d.mood,d.counts,w&&h?w/h:3.2);
    var s=plate.querySelector('#sy-scene');
    if(s){
      var g=geo(s), outp=act?g.act:g.stay, tr=s.querySelector('#sy-trail');
      if(act) s.setAttribute('data-thrown','1');
      park(s.querySelector('#sy-trolley'),outp,true,g.ts[1]);
      if(tr){ tr.setAttribute('d',(g.ap||'')+' '+(outp||'')); tr.style.strokeDashoffset='0'; }
      s.classList.add(act?'dead-few':'dead-many');
    }
    card.querySelector('.cap').innerHTML='<span class="rt">'+fmt(P.junction,{n:k+1})+' · '+d.title+'</span>'+
      '<span class="rc">'+fmt(COPY.you,{label:m.past[act?1:0]})+'</span><span class="rterm">'+m.term+'</span>';
    card.classList.toggle('off',act!==ORIG[k]);
    $('jlearn').innerHTML=m.learn;
  }
  function recomposeParas(){
    composeEnding(routeLog(ROUTE),E).forEach(function(p,k){ T.recompose($('ep'+k),p); });
  }
  function throwJ(k){
    if(phase!=='end')return;
    ROUTE[k]=!ROUTE[k]; SEEN[rkey(ROUTE)]=1; SEL=k;
    paintYard(); runRoute(k); A.whoosh();
    var card=$('jcard');
    T.flip(card.querySelector('.face'),function(){ paintCard(SEL); card.classList.add('learned'); });
    recomposeParas();
  }
  function goBack(){
    if(phase!=='end')return;
    var first=-1; for(var k=0;k<ROUTE.length;k++) if(first<0&&ROUTE[k]!==ORIG[k]) first=k;
    if(first<0) return;
    ROUTE=ORIG.slice(); paintYard(); runRoute(first); A.whoosh();
    T.flip($('jcard').querySelector('.face'),function(){ paintCard(SEL); });
    recomposeParas();
    var b=textEl.querySelectorAll('.yb')[SEL]; if(b) b.focus({preventScroll:true});
  }

  function ending(){
    clearTimers(); stopAnims(); setPhase('end'); room.onclick=null;
    sceneEl.innerHTML=''; sceneEl.removeAttribute('data-id');
    textEl.className='ending';
    A.setMood('warm');
    ORIG=log.map(function(e){return !e.diesMany;}); ROUTE=ORIG.slice(); SEEN={}; SEEN[rkey(ROUTE)]=1; SEL=0; LEN=null;
    var paras=composeEnding(log,E), btns='';
    DATA.forEach(function(d,k){
      btns+='<button type="button" class="yb" style="grid-column:'+(k+2)+'" aria-pressed="false" aria-label="'+esc(fmt(E.turnLabel,{title:d.title}))+'"></button>';
    });
    var h='<div class="end"><section class="play-end" aria-labelledby="etitle">'+
      '<h2 class="end-title" id="etitle" tabindex="-1">'+E.title+'</h2>'+
      '<p class="endline explore">'+E.explore+'</p>'+
      '<div class="bay rise"><div class="ybox">'+YARD_END+'<div class="yj" role="group" aria-label="'+esc(COPY.yardLabel)+'">'+btns+'</div></div>'+
      '<div class="ystat"><div class="walk" id="walk"><span class="wtext" id="wtext"></span>'+
      '<button class="back" type="button" id="back">'+BACK+'<span>'+E.back+'</span></button></div>'+
      '<p class="routes" id="routes"></p></div></div>'+
      '<div class="jbench rise"><figure class="jcard" id="jcard"><div class="face"><div class="plate" aria-hidden="true"></div>'+
      '<figcaption class="cap"></figcaption></div><p class="learn" id="jlearn"></p></figure>'+
      '<div class="r-paras" id="paras" aria-live="polite">';
    paras.forEach(function(s,k){ h+='<p class="endline" id="ep'+k+'"></p>'; });
    h+='</div></div></section>'+
      '<div class="end-grid"><div class="ca"><p class="clead">'+E.councilLead+'</p></div><div class="cb"><div class="council">';
    ORDER.forEach(function(k){h+='<div class="cvoice"><div class="clabel">'+vname(k)+'</div><div class="cline">'+V.close[k]+'</div></div>';});
    h+='</div><p class="endline last">'+E.last+'</p></div></div>'+
      '<div class="end-grid"><div class="ca"><p class="endline">'+E.bridge[0]+'</p><p class="endline quiet">'+E.bridge[1]+'</p></div>'+
      '<div class="cb low"><div class="navrow"><a class="advance show" href="veil.html">'+E.next+' '+CHEV+'</a>'+
      '<button class="advance quiet show" type="button" id="again">'+E.again+'</button></div></div></div>'+
      ENDCOLOPHON+'</div>';
    textEl.innerHTML=h;
    ySvg=textEl.querySelector('.bay .yard');
    paras.forEach(function(s,k){ T.recompose($('ep'+k),s); });
    Array.prototype.forEach.call(textEl.querySelectorAll('.yb'),function(b,k){
      var seg=ySvg.querySelectorAll('.yseg')[k], hl=function(on){ return function(){ seg.classList.toggle('hl',on); }; };
      b.onclick=function(){ throwJ(k); };
      b.addEventListener('pointerenter',hl(true)); b.addEventListener('pointerleave',hl(false));
      b.addEventListener('focus',hl(true)); b.addEventListener('blur',hl(false));
    });
    $('back').onclick=goBack;
    $('again').onclick=function(){ PROG.clear(); writeHash({}); location.reload(); };
    // nothing is saved here: a run driven in this tab already is, and a route that
    // came in on a link is someone else's, not this reader's first answer
    paintYard(); paintCard(SEL);
    roll(ySvg,routeD(ROUTE),'0%','0%',0);     // waiting at the entry for the reveal
    paintStrip();
    say(E.title+'. '+paras.join(' '));
  }

  function revealEnding(){
    if(A.ending) A.ending();
    T.revealLines(textEl,{selector:'.endline,.rise,.clead,.cvoice',stagger:70,start:T.reduced?0:200});
    focusQuiet($('etitle'));
    // the route you drove, driven once more from the entry
    later(T.reduced?0:520,function(){ runRoute(0,true); });
    ORDER.forEach(function(k,idx){later(600+idx*${MOTION.voice},function(){A.voice(idx,{ending:true});});});
  }

  /* ---- chrome ----------------------------------------------------------- */
  soundEl.onclick=function(){
    A.toggleMute();
    soundEl.setAttribute('aria-pressed',A.muted?'false':'true');
    soundEl.querySelector('.slabel').textContent=A.muted?soundEl.getAttribute('data-off'):soundEl.getAttribute('data-on');
  };

  /* ---- keyboard. Enter and Space are left alone whenever a control has
     focus, so the chapter links and the sound toggle still do what they say. */
  document.addEventListener('keydown',function(e){
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    var k=e.key, onCtl=!!(e.target&&e.target.closest&&e.target.closest('a,button'));
    if(k==='m'||k==='M'){ e.preventDefault(); soundEl.click(); return; }
    if(phase==='begin'){ if((k==='Enter'||k===' ')&&!onCtl){e.preventDefault();begin();} return; }
    if(phase==='turn'){
      if(k==='ArrowRight'||k==='Escape'||((k==='Enter'||k===' ')&&!onCtl)){ e.preventDefault(); if(turning)turning.hurry(); }
      return;
    }
    if(phase==='choose'){
      var cs=document.querySelectorAll('.choice'), n=parseInt(k,10);
      if(n>=1&&n<=cs.length){e.preventDefault();cs[n-1].click();}
    } else if(phase==='voices'){
      var w=$('next');
      if(k==='Escape'){ e.preventDefault(); if(skip)skip(); }
      else if(k==='ArrowRight'){ e.preventDefault(); if(w&&w.classList.contains('show'))advance(); else if(skip)skip(); }
    } else if(phase==='end'&&k==='Escape'){ goBack(); }
  });

  if(stripSvg) roll(stripSvg,YP.entry,'0%','0%',0);
  if(RET) returnTo(); else cover();
})();
`;

const BODY = `
<div id="stage" data-phase="begin">
  <div class="frame">
    ${railTop(1)}
    <main id="room" tabindex="-1">
      <h1 class="vh">${ONE.begin.title}</h1>
      <div id="lede" hidden></div>
      <div id="scene"></div>
      <div id="text"></div>
    </main>
    <div id="card" aria-hidden="true"><p class="card-n"></p><p class="card-t"></p></div>
    ${railBottom(ONE.progressLabel, `<span class="ystrip">${yard()}</span>`)}
  </div>
  <p class="vh" id="live" aria-live="polite" role="status"></p>
</div>`;

/* The aim: the line a choice would set, and the count it would spend. Signal,
   because it is the hazard's path; dashed, because it has not happened. The
   strip leaves the rail on the cover and the ending, where the yard is drawn
   large instead. */
const PAGE_CSS = `
#sy-aim{fill:none;stroke:${C.signal};stroke-width:4;stroke-linecap:round;stroke-dasharray:2 12;
  opacity:0;transition:opacity var(--d-1) var(--e-out)}
#sy-aim.on{opacity:.85}
#sy-scene[data-aim="stay"] #sy-many .call text,
#sy-scene[data-aim="act"] #sy-few .call text{fill:${C.signalInk}}

/* The return: the strip would show the route the reader drove, and with it the
   answer they gave here, so it leaves the rail. Two answers, set alike. */
#stage[data-return] #progress .ystrip{display:none}
@media (max-width:899px){#stage[data-return] #text .cb:not(.low){margin-top:var(--s4)}}
.when{font:400 var(--t-caption)/1.4 var(--sans);color:var(--ink-3);margin-bottom:var(--s2)}
`;

const html = shell({
  title: ONE.pageTitle,
  description: ONE.pageDescription,
  path: SITE.chapters[0].path,
  css: PAGE_CSS,
  body: BODY,
  scripts: [
    `const C=${JSON.stringify(C)};`,
    AUDIO,
    TRANS,
    SCENE,
    STORYJS,
    PROGRESSJS,
    `const DATA=${JSON.stringify(DATA)};`,
    `const COPY=${JSON.stringify(COPY)};`,
    `const UI=${JSON.stringify(UI)};`,
    `const LEARN=${JSON.stringify(learnBox(ONE.play.learnLead))};`,
    `const YARDP=${JSON.stringify(yardPaths())};`,
    `const LEDE=${JSON.stringify(LEDE)};`,
    `const BEGIN=${JSON.stringify(BEGIN)};`,
    `const YARD_END=${JSON.stringify(yard({ cls: "big all go done", nums: true }))};`,
    `const ENDCOLOPHON=${JSON.stringify(endColophon())};`,
    APP,
  ],
});

const p = join(out, "play.html");
writeFileSync(p, html);
// the deployed site serves chapter one as its index; mirror that locally so
// "./" links resolve the same way in out/ as they do on Pages
writeFileSync(join(out, "index.html"), html);
console.log(`wrote ${p} (+ index.html) — ${DATA.length} junctions (${Math.round(html.length / 1024)}kb)`);
