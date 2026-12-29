/**
 * INSIDE THE MOMENT — chapter one, drawn as a switchyard.
 *   node scripts/play.ts   then open out/play.html (also written as out/index.html)
 *
 * A switchyard is a set of junctions, and so is this chapter: six moments, two
 * ways through each, sixty-four routes. The cover is the first junction drawn
 * large, or the next scene in a saved run. Holding the pointer on Begin or
 * on the drawing lets the trolley creep. Press either to enter the picture.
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
import { C, EASE, FRONT, MOTION, SITE, STAGE, STORY, icon, shell, railTop, railBottom, endColophon, yard, yardPaths, learnBox, voiceRow } from "./_design.ts";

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
    bridge: m.bridge || null,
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

/* The front door: the name, the question, and the first junction drawn from
   one edge of the window to the other. Pressing Begin (or the drawing) steps
   into that picture: the words leave, the same drawing settles into its plate,
   and the trolley comes on from where it stood. */
const LEDE = `<p class="f-name line" aria-hidden="true">${SITE.name}</p><p class="f-ask line">${ONE.begin.question}</p><p class="f-sub line">${ONE.begin.sub}</p>`;
const BEGIN = `
<div class="front">
  <div class="b-go line"><button class="advance show" type="button" id="beginBtn">${SITE.ui.begin} ${icon("chevron")}</button></div>
  <p class="b-meta line">${ONE.begin.meta}</p>
</div>`;

/* the motion that belongs to the yard, not the interface */
const YM = {
  creep: 4200,    /* the trolley coming into view on the cover, once, and then at rest */
  creepTo: 0.4,   /* how much of the run-up still ahead of it that takes */
  held: 2600,     /* Begin or the drawing under the pointer: it inches on from there */
  heldTo: 0.45,   /* as a share of what is then left */
  read: 900,      /* the next junction's name and its one change stand alone before the rest */
  travel: 1700,  /* on to the next junction: one window's width along the line */
  settle: 820,    /* Begin: the cover's drawing coming down into the moment's plate */
} as const;

/* the line's fall across the window: the camera's own angles (scene.js: 16° round, 30° up) */
const TAN = Math.round(Math.tan((16 * Math.PI) / 180) * 0.5 * 1e4) / 1e4;

const APP = `
(function(){
  var V=COPY.voices, ORDER=V.order, E=COPY.ending, P=COPY.play, YP=YARDP;
  function $(id){return document.getElementById(id);}
  var stage=$('stage'),room=$('room'),sceneEl=$('scene'),textEl=$('text'),soundEl=$('sound'),
      stepEl=$('stepn'),liveEl=$('live'),hintEl=$('hint'),ledeEl=$('lede'),stripSvg=document.querySelector('#progress .yard');
  var A=createAudio({chapter:'moment'}), T=createTransitions(stage);
  var i=0, log=[], started=false, timers=[], troAnim=null, trailAnim=null, phase='', skip=null, turning=null;
  var crept0=0, creep=null, wide=null, late=0;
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
  function focusQuiet(el){
    var active=document.activeElement;
    if(el&&(!active||active===document.body||active===$('cardNext')||!document.contains(active)||textEl.contains(active)))
      el.focus({preventScroll:true});
  }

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
  function coverMoment(){
    return DATA[RES&&RES.length<DATA.length?RES.length:0];
  }
  function coverWords(){
    ledeEl.innerHTML=LEDE;
    if(RES){
      var d=coverMoment(), complete=RES.length===DATA.length;
      ledeEl.querySelector('.f-ask').textContent=complete?E.cover:d.title;
      ledeEl.querySelector('.f-sub').textContent=complete?E.coverHint:d.stakes;
    }
  }
  function cover(){
    setPhase('begin'); stage.setAttribute('data-cover',RES?'back':'');
    ledeEl.hidden=false; coverWords();
    textEl.className='solo'; textEl.innerHTML=BEGIN;
    var b=$('beginBtn');
    if(RES){
      b.innerHTML=(RES.length<DATA.length?fmt(${JSON.stringify(ONE.begin.resume)},{n:RES.length+1}):${JSON.stringify(SITE.ui.toEnding)})+' '+CHEV;
      var fr=document.createElement('button'); fr.type='button'; fr.id='freshBtn'; fr.className='advance quiet show';
      fr.textContent=${JSON.stringify(SITE.ui.fresh)}; b.parentNode.appendChild(fr);
      fr.onclick=function(){ RES=TRY=null; PROG.clear(); writeHash({}); stage.setAttribute('data-cover',''); fr.parentNode.removeChild(fr);
        b.innerHTML=${JSON.stringify(SITE.ui.begin)}+' '+CHEV;
        coverWords(); T.revealLines(ledeEl); drawCover(); b.focus({preventScroll:true}); };
    }
    drawCover();
    T.revealLines(room,{selector:'.line',stagger:${MOTION.stagger},start:120});
    b.onclick=begin;
    sceneEl.onclick=function(){ if(phase==='begin') begin(); };
    [b,sceneEl].forEach(function(el){
      el.addEventListener('pointerenter',function(){ hold(true); });
      el.addEventListener('pointerleave',function(){ hold(false); });
    });
    b.addEventListener('focus',function(){ hold(true); }); b.addEventListener('blur',function(){ hold(false); });
    // the people under the pointer: the line that would reach them, in dashes
    sceneEl.addEventListener('pointermove',function(e){ if(phase==='begin'&&e.pointerType!=='touch') aim(over(e)); });
    sceneEl.addEventListener('pointerleave',function(){ if(phase==='begin') aim(null); });
    // the box changes with the window, and once when the lettering arrives
    var again=0;
    wide=function(){ clearTimeout(again); again=setTimeout(function(){
      if(!wide) return;
      var r=sceneEl.getBoundingClientRect(), v=sc()&&sc().viewBox.baseVal;
      if(v&&r.height&&Math.abs(r.width/r.height/(v.width/v.height)-1)>.03) drawCover(crept());
    },80); };
    window.addEventListener('resize',wide);
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ if(wide) wide(); });
    paintStrip();
  }
  /* The drawing, at the junction the reader has reached, and the trolley at
     the furthest point back where it can be seen. It comes on a little once by
     itself and rests; held under the pointer it inches further. at: redrawn
     for a new window, so it stands where it had got to. */
  function drawCover(at){
    creep=null;
    renderScene(coverMoment());
    var s=sc(), g=geo(s), tro=s&&s.querySelector('#sy-trolley'), tr=s&&s.querySelector('#sy-trail');
    if(!tro||!g.ap) return;
    var move=!g.still&&OFFSET_OK, f=at||(move?inView(tro,g):0);
    if(!at&&(T.reduced||!tro.animate)) f+=(1-f)*${YM.creepTo};
    park(tro,g.ap,f,scaleAt(g,f)); if(tr) tr.style.strokeDashoffset=String(1-f);
    if(!move||T.reduced||!tro.animate) return;
    creep={on:false,held:false,done:false,rate:1,anims:[]};
    var c=creep;
    function run(from,to,ms,delay,then){
      var o={duration:ms,delay:delay,easing:'${EASE.creep}',fill:'forwards'};
      c.anims.forEach(function(a){ try{a.cancel();}catch(e){} });
      park(tro,g.ap,from,scaleAt(g,from)); if(tr) tr.style.strokeDashoffset=String(1-from);
      c.anims=[tro.animate([{offsetDistance:(from*100)+'%',transform:'scale('+scaleAt(g,from)+')'},
                            {offsetDistance:(to*100)+'%',transform:'scale('+scaleAt(g,to)+')'}],o)];
      if(tr) c.anims.push(tr.animate([{strokeDashoffset:1-from},{strokeDashoffset:1-to}],o));
      if(then) c.anims[0].onfinish=then;
    }
    var f1=f+(1-f)*${YM.creepTo}, f2=f1+(1-f1)*${YM.heldTo};
    c.further=function(){ if(c.on||!c.done) return; c.on=true; run(f1,f2,${YM.held},0); };
    if(at){ f1=at; f2=at+(1-at)*${YM.heldTo}; c.done=true; }
    else run(f,f1,${YM.creep},500,function(){ c.done=true; if(c.held) c.further(); });
  }
  function scaleAt(g,f){ return g.ts[0]+(g.ts[1]-g.ts[0])*f; }
  /* held: it moves on. Let go: it slows to a stop, as a weight does. */
  function hold(yes){
    var c=creep; if(!c||phase!=='begin') return;
    c.held=yes; if(yes) c.further();
    if(!c.on) return;
    var want=yes?1:0, was=c.rate, t0=performance.now();
    c.turn=(c.turn||0)+1; var me=c.turn;
    (function step(t){
      if(c!==creep||me!==c.turn) return;
      var k=Math.min(1,Math.max(0,(t-t0)/420)); c.rate=was+(want-was)*k;
      c.anims.forEach(function(a){ if(a.playState!=='finished') a.playbackRate=Math.max(.0001,c.rate); });
      if(k<1) requestAnimationFrame(step);
    })(t0);
  }
  /* who is under the pointer, as the choice that would reach them */
  function over(e){
    var hit=null;
    [['#sy-few',false],['#sy-many',true]].forEach(function(w){
      var el=sceneEl.querySelector(w[0]), r=el&&el.getBoundingClientRect();
      if(r&&r.width&&e.clientX>r.left-12&&e.clientX<r.right+12&&e.clientY>r.top-12&&e.clientY<r.bottom+12) hit={diesMany:w[1]};
    });
    return hit;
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
    if(creep){ creep.anims.forEach(function(a){ try{a.cancel();}catch(e){} }); creep=null; }
    park(tro,g.ap,f,g.ts[0]+(g.ts[1]-g.ts[0])*f);
    if(tr) tr.style.strokeDashoffset=String(1-f);
    return f;
  }
  function begin(){
    if(started)return; started=true;
    A.init(); aim(null);
    window.removeEventListener('resize',wide); wide=null;
    crept0=crept();
    sceneEl.onclick=null;
    stage.setAttribute('data-leave','');   // the words go first; the drawing holds
    var end=false;
    if(RES){            // back into a saved run, or a linked ending
      RES.forEach(function(x,k){ log.push(entry(DATA[k],DATA[k].choices[x])); }); i=RES.length; RES=null;
      end=i>=DATA.length;
    }
    T.swap(function(){
      var was=where();
      stage.removeAttribute('data-cover'); stage.removeAttribute('data-leave');
      ledeEl.hidden=true; ledeEl.innerHTML=''; room.scrollTop=0;
      if(end){ ending(); revealEnding(); return; }
      var f=crept0; late=T.reduced?0:${YM.settle - 420}; arrive(); renderScene(DATA[i],f); settle(was);
    },{out:${MOTION.base - 20}});
  }
  /* The cover's drawing and the moment's are the same place framed twice. The
     new one starts where the old one stood, at its size, and comes down into
     the plate, so nothing on the sheet is ever replaced. */
  function where(){ var s=sc(), m=s&&s.getScreenCTM&&s.getScreenCTM(); return m?{k:m.a,x:m.e,y:m.f}:null; }
  function settle(was){
    var now=where(); if(!was||!now||T.reduced||!sceneEl.animate) return;
    var r=sceneEl.getBoundingClientRect(), k=was.k/now.k;
    var x=was.x-r.left-(now.x-r.left)*k, y=was.y-r.top-(now.y-r.top)*k;
    stage.setAttribute('data-settle','');
    var a=sceneEl.animate([{transform:'translate('+x+'px,'+y+'px) scale('+k+')'},{transform:'none'}],
      {duration:${YM.settle},easing:'${EASE.roll}'});
    a.onfinish=a.oncancel=function(){ stage.removeAttribute('data-settle'); };
  }

  /* ---- a moment -------------------------------------------------------- */
  function head(d,c){
    return '<div class="ch'+c+'"><h2 class="title" id="mtitle" tabindex="-1">'+d.title+'</h2>'+
      '<p class="change">'+(RET?R.change:(d.signpost?d.signpost+' ':'')+d.change)+'</p></div>';
  }
  function arrive(){
    clearTimers(); skip=null; room.onclick=null;
    var d=DATA[i], f=crept0; crept0=0;      // the creep belongs to whichever junction the cover showed
    setPhase('choose',d.choices.length);
    textEl.className='';
    if(sceneEl.getAttribute('data-id')!==d.id) renderScene(d,f);
    A.setMood(d.mood);
    paintStrip();
    // the drawing finishes rising before anything on it moves
    if(!RET) later(T.reduced?0:(i===0?${YM.settle - 160}:${MOTION.slow}),function(){approach(f);});

    var h=head(d,led?'':' line')+'<div class="ca">';
    d.situationLines.forEach(function(l,k){h+='<p class="line sit'+(k?'':' lede')+'">'+l+'</p>';});
    h+='</div><div class="cb low"><p class="line stakes">'+d.stakes+'</p>'+
       '<div class="line choices" id="choices" role="group" aria-label="'+esc(UI.choices)+'"></div></div>';
    textEl.innerHTML=h;
    T.revealLines(textEl,{selector:'.line',stagger:${MOTION.stagger},start:${MOTION.base}+late}); late=0;   // the drawing lands before the words

    var cw=$('choices');
    d.choices.forEach(function(c,n){
      var b=document.createElement('button');
      b.className='choice'; b.type='button';
      b.innerHTML='<span class="dot" aria-hidden="true"></span><span class="lbl">'+c.label+'</span>'+
        '<kbd class="key" aria-hidden="true">'+(n+1)+'</kbd><span class="chev" aria-hidden="true">'+CHEV+'</span>'+
        '<span class="confirm" aria-hidden="true">'+P.tapAgain+'</span>';
      function on(){ if(phase!=='choose')return; A.choiceHover(true); aim(c); }
      function off(){ if(phase!=='choose')return; A.choiceHover(false); aim(null); }
      b.addEventListener('pointerenter',on); b.addEventListener('pointerleave',off);
      b.addEventListener('focus',on); b.addEventListener('blur',off);
      b.onclick=function(){choose(c,b);};
      cw.appendChild(b);
    });
    hands(d);
    focusQuiet($('mtitle'));
    say((RET?R.change+' ':'')+d.title+'. '+d.situationLines.join(' ')+' '+d.stakes);
  }

  /* ---- the drawing answers the hand -------------------------------------
     In each drawing one thing is yours to use: the lever, the man at the rail,
     the instruments, the car. Pointing at it is considering that choice, and
     pressing it is making it. Pointing at the people shows the line that would
     reach them. Doing nothing has no handle; it is only said in words. A finger
     cannot point first, so there the first touch considers, the second acts. */
  var HANDLE={footbridge:'.until-act',ward:'#sy-trolley',passenger:'#sy-trolley'}, tagEl=null, lit=null;
  function boxOf(q,pad){
    var el=sceneEl.querySelector(q), r=el&&el.getBoundingClientRect();
    return r&&r.width?{l:r.left-pad,r:r.right+pad,t:r.top-pad,b:r.bottom+pad}:null;
  }
  function within(b,e){ return b&&e.clientX>b.l&&e.clientX<b.r&&e.clientY>b.t&&e.clientY<b.b; }
  function light(n){
    var cs=textEl.querySelectorAll('.choice'), d=DATA[i];
    if(n===lit) return; lit=n;
    for(var k=0;k<cs.length;k++) cs[k].classList.toggle('lit',k===n);
    A.choiceHover(n!=null); aim(n==null?null:d.choices[n]);
  }
  function tag(b,s){
    if(!b){ if(tagEl) tagEl.classList.remove('on'); return; }
    if(!tagEl||!sceneEl.contains(tagEl)){ tagEl=document.createElement('div'); tagEl.className='tag'; tagEl.setAttribute('aria-hidden','true'); sceneEl.appendChild(tagEl); }
    var r=sceneEl.getBoundingClientRect(); tagEl.textContent=s;
    var w=tagEl.offsetWidth, head=b.t-r.top-tagEl.offsetHeight-4<34, x=Math.max(8,Math.min(r.width-w-8,(b.l+b.r)/2-r.left-w/2)), y=Math.max(8,b.t-r.top-tagEl.offsetHeight-4);
    if(head&&b.r-r.left+w+8<r.width){ x=b.r-r.left+2; y=(b.t+b.b)/2-r.top-tagEl.offsetHeight/2; }   // no room above it: beside
    tagEl.style.left=x+'px'; tagEl.style.top=y+'px'; tagEl.classList.add('on');
  }
  function hands(d){
    var q=HANDLE[d.id]||'.lev', act=d.choices.length-1; lit=null; tagEl=null;
    var action=textEl.querySelectorAll('.choice')[act], finger=false;
    function find(e){
      var h=boxOf(q,18); if(within(h,e)) return {n:act,h:h};
      var o=over(e); return o?{n:o.diesMany?0:act}:null;
    }
    function leave(){ action.classList.remove('armed'); sceneEl.classList.remove('can'); tag(null); light(null); }
    room.onclick=function(e){ if(!sceneEl.contains(e.target)) leave(); };
    // Remember the pointer in case the browser delivers a plain MouseEvent
    // for the following click. A tap on a person is never confirmation.
    sceneEl.onpointerdown=function(e){ finger=e.pointerType==='touch'; };
    sceneEl.onpointermove=function(e){
      if(phase!=='choose'||e.pointerType==='touch') return;
      var f=find(e); sceneEl.classList.toggle('can',!!(f&&f.h));
      action.classList.remove('armed');
      tag(f&&f.h&&sceneEl.clientWidth>=600?f.h:null,d.choices[act].label); light(f?f.n:null);
    };
    sceneEl.onpointerleave=function(e){ if(phase==='choose'&&e.pointerType!=='touch') leave(); };
    sceneEl.onclick=function(e){
      if(phase!=='choose') return;
      var f=find(e), touch=finger||e.pointerType==='touch'; finger=false;
      if(!f){ leave(); return; }
      if(f.h&&(!touch||action.classList.contains('armed'))){
        e.stopPropagation();  // this press chose the action, it did not skip the consequence
        action.click(); return;
      }
      if(touch){
        tag(null);
        action.classList.toggle('armed',!!f.h);
        light(f.n);
      }
    };
    // once, where it is first possible: a ring drawn round the thing you can use
    if(i===0&&!RET&&!T.reduced&&sceneEl.animate) later(2400,function(){
      var b=boxOf(q,0), r=sceneEl.getBoundingClientRect(); if(!b||phase!=='choose') return;
      var g=document.createElement('div'); g.className='ring'; g.style.left=(b.l+b.r)/2-r.left+'px'; g.style.top=(b.t+b.b)/2-r.top+'px';
      sceneEl.appendChild(g);
      g.animate([{opacity:0,transform:'scale(.5)'},{opacity:.9,transform:'scale(1)',offset:.35},{opacity:0,transform:'scale(1.5)'}],{duration:1500,easing:'${EASE.out}'})
        .onfinish=function(){ if(g.parentNode) g.parentNode.removeChild(g); };
    });
  }
  /* What each voice looks at. The rest of the drawing goes quiet while it
     speaks: the counter sees two groups, the line sees what was done and to
     whom, the carer sees the one, the bargain sees everyone, the mirror you. */
  var LOOK={count:['#sy-many','#sy-few'],line:['.trail','.fig.you','HIT'],tend:['#sy-few'],agree:['.fig'],virtue:['.fig.you']};
  function look(k,c){
    var w=sceneEl.querySelector('#sy-world'), keep=[]; if(!w) return;
    Array.prototype.forEach.call(w.querySelectorAll('.dim'),function(e){ e.classList.remove('dim'); });
    if(!k) return;
    LOOK[k].forEach(function(q){ if(q==='HIT') q=c.diesMany?'#sy-many':'#sy-few';
      Array.prototype.forEach.call(w.querySelectorAll(q),function(e){ keep.push(e); });
      // in the car, and in the ward's cart, the one and you are inside the hazard
      if((q==='#sy-few'||q==='.fig.you')&&DATA[i].id==='passenger') keep.push(w.querySelector('#sy-trolley')); });
    if(!keep.length) return;
    (function walk(el){ Array.prototype.forEach.call(el.children,function(ch){
      if(keep.indexOf(ch)>=0||ch.id==='sy-aim') return;
      if(keep.some(function(x){ return x&&ch.contains(x); })) walk(ch); else ch.classList.add('dim');
    }); })(w);
  }

  /* The five voices, on request (voiceRow in _design.ts, shared with chapter
     two): hearing another replaces the one speaking; every one heard stays marked. */
  function hear(b,c){
    var k=b.getAttribute('data-k'), idx=+b.getAttribute('data-i'), heavy=c.lingers&&(k==='line'||k==='tend');
    A.voice(idx,{means:heavy});
    Array.prototype.forEach.call(textEl.querySelectorAll('.tok'),function(t){ t.setAttribute('aria-pressed',t===b?'true':'false'); });
    b.classList.add('heard'); look(k,c);
    var sp=$('speech');
    T.recompose(sp,'<p class="sn'+(heavy?' linger':'')+'">'+vname(k)+'</p><p class="sl">'+c.voices[k]+'</p>',{wash:false});
    later(${MOTION.base},function(){ follow(sp); });
  }

  function choose(c,btn){
    if(phase!=='choose')return;
    clearTimers(); setPhase('voices'); sceneEl.classList.remove('can'); tag(null); lit=null;
    var d=DATA[i], m=COPY.moments[d.id];
    // "lingers" is emotional weight, not doctrine: the rail records the
    // doctrine (you acted, and the act needed the body), derived, never stored.
    if(RET){ A.init(); hintEl.innerHTML=''; writeHash({'return':1,now:c.diesMany?0:1}); }
    else { log.push(entry(d,c)); PROG.save(code(log.map(function(e){return !e.diesMany;}))); }
    A.choiceHover(false);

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

    var arrived=false, rendered=false, landed=false, spoken=false, hurried=false;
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
        rendered=true; land(); if(hurried) skip();
      });
    });

    // Impatience, for the keyboard as well as the mouse, and in one press.
    var tabbing=false;
    skip=function(toReply){
      if(toReply) tabbing=true;
      if(troAnim){try{troAnim.finish();}catch(e){}}
      if(trailAnim){try{trailAnim.finish();}catch(e){}}
      arrived=true;
      if(!rendered){ hurried=true; return; }   // honour a press while the words change
      land(); clearTimers(); speak();
      Array.prototype.forEach.call(textEl.querySelectorAll('.rise'),function(p){p.classList.add('show');});
      if(tabbing && !RET){ tabbing=false; focusQuiet($('ask')); }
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

  /* On to the next junction. The drawing you are leaving and the one you are
     coming to are laid end to end on the same line, and the camera goes along
     it. Only the words are ever taken away. */
  function onLine(s,x){       // the height of the line at a place across the window
    var m=s.getScreenCTM(), p=ends(geo(s).ap), m0=${TAN};
    return p.x0==null?null:m.f+m.d*p.y0+(x-(m.e+m.a*p.x0))*m0;
  }
  var LINE={'switch':1,footbridge:1,loop:1}, led=0;     // the three that stand on one track
  function travel(n){
    var over=false, an=null, ghost=null;
    function there(){
      if(over) return; over=true; turning=null;
      if(an){ try{an.cancel();}catch(e){} } if(ghost&&ghost.parentNode) ghost.parentNode.removeChild(ghost);
      if(i!==n){ i=n; renderScene(DATA[n]); }
      stage.removeAttribute('data-pan'); room.scrollTop=0; late=${YM.read}; led=1; arrive(); led=0;
    }
    turning={hurry:there};
    if(T.reduced||!sceneEl.animate){ there(); return; }
    look(null); stage.setAttribute('data-pan','');
    later(170,function(){
      if(over) return;
      room.scrollTop=0;
      var r=sceneEl.getBoundingClientRect(), W=r.width, old=sc(), y0=onLine(old,r.right), y1;
      var pt=parseFloat(getComputedStyle(sceneEl).paddingTop)||0;
      ghost=document.createElement('div'); ghost.className='ghost'; ghost.appendChild(document.createElement('div')).appendChild(old);
      troAnim=trailAnim=null;      // what is behind stays as it was left
      i=n; renderScene(DATA[n]); paintStrip();
      textEl.className=''; textEl.innerHTML=head(DATA[n],''); stage.setAttribute('data-pan','on');      // where you are going, said on the way
      y1=onLine(sc(),r.left);
      var dy=Math.round(y0!=null&&y1!=null?y0-y1:W*${TAN});
// it runs on a little past its own edge, fading, over the start of the next
      var on=Math.round(W*.16), h=r.height-pt, fade='linear-gradient(90deg,#000 '+W+'px,transparent)';
      ghost.style.cssText='width:'+(W+on)+'px;height:'+(h+400)+'px;padding-top:200px;left:'+(-W)+'px;top:'+(pt-dy-200)+'px;-webkit-mask-image:'+fade+';mask-image:'+fade;
      old.style.width=W+'px'; old.style.height=h+'px';
      sceneEl.appendChild(ghost);
      an=sceneEl.animate([{transform:'translate('+W+'px,'+dy+'px)'},{transform:'none'}],{duration:${YM.travel},easing:'${EASE.roll}'});
      an.onfinish=there;
    });
  }

  function advance(){
    if(phase!=='voices')return;
    clearTimers(); room.onclick=null; skip=null; setPhase('turn'); A.whoosh();
    var n=i+1;
    if(n<DATA.length&&LINE[DATA[i].id]&&LINE[DATA[n].id]) travel(n);
    else if(n<DATA.length){
      // off the line and into another place: that is a page, not a journey
      var d=DATA[n];
      var hold=d.id==='passenger'?${MOTION.road}:${MOTION.bridge};
      turning=T.turn({ card:{n:fmt(P.junction,{n:n+1}),t:d.title,b:d.bridge||''}, hold:d.bridge?hold:${MOTION.card},
        swap:function(){ look(null); i=n; renderScene(d); textEl.innerHTML=''; paintStrip(); if(d.bridge) say(d.title+'. '+d.bridge); },
        done:function(){ turning=null; arrive(); } });
    } else {
      turning=T.turn({ swap:function(){ i=n; ending(); }, done:function(){ turning=null; revealEnding(); } });
    }
  }
  // The title card offers the same shortcut as pressing the sheet or →.
  $('cardNext').onclick=function(){ if(phase==='turn'&&turning)turning.hurry(); };
  stage.addEventListener('click',function(e){
    if(phase!=='turn'||!turning)return;
    if(e.target.closest&&e.target.closest('a,button'))return;
    turning.hurry();
  });

  /* ---- after ------------------------------------------------------------
     The tally and comparisons in STORY.md §6 follow the route on the yard. */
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
  function runRoute(k,ms){
    if(!ySvg) return [];
    var L=lens(), at=[], run=L.entry, before, total, j, t=ySvg.querySelector('.ytro');
    for(j=0;j<ROUTE.length;j++){ at.push(run); run+=ROUTE[j]?L.act:L.stay; }
    total=run+L.exit; before=ms?0:at[k];
    roll(ySvg,routeD(ROUTE),(before/total*100)+'%','100%',ms||Math.round(Math.min(1600,Math.max(560,(total-before)*1.5))),ms?'linear':ROLL);
    if(!ms&&t&&t.animate&&!T.reduced) t.animate([{opacity:0},{opacity:1}],{duration:${MOTION.fast},easing:'${EASE.out}'});
    return at.map(function(x){ return x/total; });
  }
  function past(k){ var d=DATA[k]; return fmt(COPY.you,{label:COPY.moments[d.id].past[ROUTE[k]?1:0]}); }
  function paintYard(){
    setSegs(ySvg,ROUTE,ROUTE.length);
    var g=ySvg.querySelectorAll('.yseg'), bs=textEl.querySelectorAll('.yb'), n=0;
    for(var k=0;k<g.length;k++){
      var off=ROUTE[k]!==ORIG[k]; if(off) n++;
      g[k].classList.toggle('thrown',off); g[k].classList.toggle('sel',k===SEL);
      if(bs[k]){
        bs[k].setAttribute('aria-pressed',off?'true':'false'); bs[k].classList.toggle('off',off); bs[k].classList.toggle('sel',k===SEL);
        bs[k].setAttribute('aria-label',(k+1)+'. '+DATA[k].title+'. '+past(k)+' '+fmt(E.turnLabel,{title:DATA[k].title}));
        T.recompose(bs[k].querySelector('.jc'),past(k),{wash:false});
      }
    }
    // while the route is not the one driven, say so: the paragraphs still say "You"
    $('walk').classList.toggle('on',n>0);
    $('wtext').textContent=fmt(E.walking,{n:n});
    $('routes').textContent=fmt(E.routes,{n:Object.keys(SEEN).length});
    // the address holds this ending: the route driven, and the one on the yard now
    writeHash({route:code(ORIG),'try':n?code(ROUTE):null});
  }
  /* The picture over the yard: junction k as the route now leaves it, across
     the whole window. Thrown (run), the trolley takes the new line in it. */
  var shotT=[], shotA=[];
  function paintShot(k,run){
    var box=$('shot'), d=DATA[k], act=ROUTE[k], w=box.clientWidth, h=box.clientHeight;
    shotT.forEach(clearTimeout); shotT=[]; shotA.forEach(function(a){ if(a) try{a.finish();}catch(e){} }); shotA=[];
    var old=Array.prototype.slice.call(box.children), lay=document.createElement('div');
    lay.className='lay'; lay.innerHTML=buildScene(d.id,d.mood,d.counts,w&&h?w/h:3.2); box.appendChild(lay);
    old.forEach(function(o){ o.classList.add('out'); setTimeout(function(){ if(o.parentNode) o.parentNode.removeChild(o); },T.reduced?0:360); });
    if(old.length&&!T.reduced&&lay.animate) lay.animate([{opacity:0},{opacity:1}],{duration:320,easing:'${EASE.out}'});
    var s=lay.querySelector('#sy-scene'), g=geo(s), outp=act?g.act:g.stay, tr=s.querySelector('#sy-trail'), tro=s.querySelector('#sy-trolley');
    function end(){ s.classList.add(act?'dead-few':'dead-many'); }
    if(act) s.setAttribute('data-thrown','1');
    if(tr){ tr.setAttribute('d',(g.ap||'')+' '+(outp||'')); tr.style.strokeDashoffset='0'; }
    if(run&&!T.reduced&&OFFSET_OK&&outp&&!g.still&&tr){
      tr.setAttribute('d',g.ap||''); var t2=tr.cloneNode(false); t2.removeAttribute('id'); t2.setAttribute('d',outp); t2.style.strokeDashoffset='1';
      tr.parentNode.insertBefore(t2,tr.nextSibling); park(tro,g.ap,true,g.ts[1]);
      shotT.push(setTimeout(function(){
        shotA=[drive(tro,outp,700,COMMIT,g.ts[1],g.ts[1]),drawTrail(t2,700,COMMIT)];
        shotT.push(setTimeout(end,700));
      },260));
    } else { park(tro,outp,true,g.ts[1]); if(run&&!T.reduced) shotT.push(setTimeout(end,360)); else end(); }
  }
  function paintNote(k){
    var m=COPY.moments[DATA[k].id];
    $('nrc').innerHTML='<b>'+DATA[k].title+'.</b> '+past(k);
    $('nterm').innerHTML=m.term; $('nlearn').innerHTML=m.learn;
  }
  function select(k,run){
    if(k===SEL&&!run) return;
    SEL=k; paintShot(k,run); paintNote(k);
    Array.prototype.forEach.call(textEl.querySelectorAll('.yb'),function(b,j){ b.classList.toggle('sel',j===k); });
    Array.prototype.forEach.call(ySvg.querySelectorAll('.yseg'),function(g,j){ g.classList.toggle('sel',j===k); });
  }
  // A phone has no hover. Looking back never throws a switch or changes the link.
  function browse(step){
    endReplay();
    select((SEL+step+DATA.length)%DATA.length);
    say($('nrc').textContent+' '+$('nterm').textContent+'. '+$('nlearn').textContent);
  }
  function recomposeParas(){
    composeEnding(routeLog(ROUTE),E).forEach(function(p,k){ T.recompose($('ep'+k),p); });
  }
  /* The route is driven once more when the page opens, and the picture goes
     with it, junction by junction. Touch anything and it is over at once. */
  var replay=null;
  function endReplay(){
    if(!replay) return; replay.forEach(clearTimeout); replay=null;
    $('after').removeAttribute('data-replay');
    Array.prototype.forEach.call(textEl.querySelectorAll('.yb'),function(b){ b.classList.add('seen'); });
    roll(ySvg,routeD(ROUTE),'100%','100%',0);
  }
  function playBack(){
    var ms=${MOTION.replay}, bs=textEl.querySelectorAll('.yb'), at=runRoute(0,ms);
    replay=at.map(function(f,k){ return setTimeout(function(){ bs[k].classList.add('seen'); select(k); },Math.round(f*ms)); });
    replay.push(setTimeout(endReplay,ms));
  }
  function throwJ(k){
    if(phase!=='end')return;
    endReplay();
    ROUTE[k]=!ROUTE[k]; SEEN[rkey(ROUTE)]=1;
    select(k,true); paintYard(); runRoute(k); A.whoosh();
    recomposeParas();
  }
  function goBack(){
    if(phase!=='end')return;
    var first=-1; for(var k=0;k<ROUTE.length;k++) if(first<0&&ROUTE[k]!==ORIG[k]) first=k;
    if(first<0) return;
    ROUTE=ORIG.slice(); select(first,true); paintYard(); runRoute(first); A.whoosh();
    recomposeParas();
    var b=textEl.querySelectorAll('.yb')[SEL]; if(b) b.focus({preventScroll:true});
  }

  function ending(){
    clearTimers(); stopAnims(); setPhase('end'); room.onclick=null;
    sceneEl.innerHTML=''; sceneEl.removeAttribute('data-id');
    textEl.className='ending';
    A.setMood('warm');
    // A shared alternative is the first frame, even without a replay. Keep
    // the actual run separate for Back, the hash and the final comparison.
    ORIG=log.map(function(e){return !e.diesMany;});
    ROUTE=TRY?TRY.map(Boolean):ORIG.slice();
    SEEN={}; SEEN[rkey(ORIG)]=SEEN[rkey(ROUTE)]=1; SEL=DATA.length-1; LEN=null;
    var paras=composeEnding(routeLog(ROUTE),E), btns='';
    DATA.forEach(function(d,k){
      btns+='<button type="button" class="yb" aria-pressed="false"><span class="jt"><i>'+(k+1)+'</i> <span>'+d.title+'</span></span><span class="jc"></span></button>';
    });
    var h='<div class="end"><section class="play-end" id="after" aria-labelledby="etitle">'+
      '<div class="aft-head"><div><h2 class="end-title" id="etitle" tabindex="-1">'+E.title+'</h2>'+
      '<p class="endline explore"><span>'+E.explore+'</span><span class="touch">'+E.exploreTouch+'</span></p>'+
      '<div class="ystat rise"><p class="routes" id="routes"></p><div class="walk" id="walk"><span class="wtext" id="wtext"></span>'+
      '<button class="back" type="button" id="back">'+BACK+'<span>'+E.back+'</span></button></div></div>'+'</div>'+
      '<div class="note rise" id="note"><div class="lookback"><p class="nrc" id="nrc"></p>'+
      '<button type="button" id="previousScene" aria-label="'+esc(E.previousScene)+'">'+CHEV+'</button>'+
      '<button type="button" id="nextScene" aria-label="'+esc(E.nextScene)+'">'+CHEV+'</button></div>'+
      '<p class="nterm" id="nterm"></p><p class="nlearn" id="nlearn"></p></div></div>'+
      '<div class="shot rise" id="shot" aria-hidden="true"></div>'+
      '<div class="bay rise"><div class="ybox">'+YARD_END+'<div class="yj" role="group" aria-label="'+esc(COPY.yardLabel)+'">'+btns+'</div></div></div>'+
      '<div class="r-paras three" id="paras" aria-live="polite">';
    paras.forEach(function(s,k){ h+='<p class="endline" id="ep'+k+'"></p>'; });
    h+='</div></section>'+councilHTML(E.councilLead,V,E.last)+
      '<section class="onward"><div class="shot veiled" id="onward" aria-hidden="true"></div>'+
      '<div class="end-grid"><div class="ca"><p class="endline big">'+E.bridge[0]+'</p></div>'+
      '<div class="cb"><p class="endline big quiet">'+E.bridge[1]+'</p><div class="navrow"><a class="advance show" id="on2" href="veil.html">'+E.next+' '+CHEV+'</a>'+
      '<button class="advance quiet show" type="button" id="again">'+E.again+'</button></div></div></div></section>'+
      ENDCOLOPHON+'</div>';
    textEl.innerHTML=h;
    ySvg=textEl.querySelector('.bay .yard');
    paras.forEach(function(s,k){ T.recompose($('ep'+k),s); });
    Array.prototype.forEach.call(textEl.querySelectorAll('.yb'),function(b,k){
      var seg=ySvg.querySelectorAll('.yseg')[k], hl=function(on){ return function(){ seg.classList.toggle('hl',on); }; };
      var wait=0;
      function cancelPreview(){ clearTimeout(wait); wait=0; }
      b.onclick=function(){ cancelPreview(); throwJ(k); };
      // The yard can appear under a stationary mouse after Begin. Only an
      // actual movement onto a switch should interrupt the replay.
      b.addEventListener('pointermove',function(e){
        if(e.pointerType!=='mouse'||wait) return;
        hl(true)();
        wait=setTimeout(function(){ endReplay(); select(k); },110);
      });
      b.addEventListener('pointerleave',function(){ hl(false)(); cancelPreview(); });
      b.addEventListener('focus',function(){ hl(true)(); if(b.matches(':focus-visible')){ endReplay(); select(k); } }); b.addEventListener('blur',hl(false));
    });
    $('previousScene').onclick=function(){ browse(-1); };
    $('nextScene').onclick=function(){ browse(1); };
    $('back').onclick=goBack;
    $('again').onclick=function(){ PROG.clear(); writeHash({}); location.reload(); };
    var on2=$('on2'), ow=$('onward');
    ['pointerenter','focus'].forEach(function(v){ on2.addEventListener(v,function(){ ow.classList.add('clear'); }); });
    ['pointerleave','blur'].forEach(function(v){ on2.addEventListener(v,function(){ ow.classList.remove('clear'); }); });
    // nothing is saved here: a run driven in this tab already is, and a route that
    // came in on a link is someone else's, not this reader's first answer
    paintYard(); drawEnd();
    roll(ySvg,routeD(ROUTE),'0%','0%',0);     // waiting at the entry for the reveal
    paintStrip();
    say(E.title+'. '+paras.join(' '));
  }
  function drawEnd(){
    paintShot(SEL); paintNote(SEL); drawCouncil(textEl);
    var ow=$('onward'); ow.innerHTML=buildScene('lives','warm',{},ow.clientWidth/Math.max(1,ow.clientHeight));
  }
  var fitT=0, fitW=0;
  window.addEventListener('resize',function(){
    if(phase!=='end'||window.innerWidth===fitW) return;
    clearTimeout(fitT); fitT=setTimeout(function(){ if(phase!=='end') return; fitW=window.innerWidth; endReplay(); drawEnd(); },120);
  });

  function revealEnding(){
    if(A.ending) A.ending();
    fitW=window.innerWidth;
    if(!T.reduced) $('after').setAttribute('data-replay','');
    T.revealLines($('after'),{selector:'.endline,.rise',stagger:70,start:T.reduced?0:120});
    focusQuiet($('etitle'));
    if(T.reduced){ replay=[]; endReplay(); }
    else replay=[setTimeout(playBack,620)];
    revealCouncil(textEl,T,function(idx){ A.voice(idx,{ending:true}); });
    T.revealOnView(textEl.querySelectorAll('.onward .endline,.onward .shot'));
  }

  /* ---- chrome ----------------------------------------------------------- */
  bindSound(soundEl,A);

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
      if(k==='Escape'){ cs[cs.length-1].classList.remove('armed'); tag(null); light(null); }
      if(n>=1&&n<=cs.length){e.preventDefault();cs[n-1].click();}
    } else if(phase==='voices'){
      var w=$('next');
      if(!RET) T.tabToReply(e,skip);
      if(k==='Escape'){ e.preventDefault(); if(skip)skip(); }
      else if(k==='ArrowRight'){ e.preventDefault(); if(w&&w.classList.contains('show'))advance(); else if(skip)skip(); }
    } else if(phase==='end'&&k==='Escape'){ goBack(); }
  });

  /* the strip remembers: point at a junction you have been to, and it says what you did there */
  if(stripSvg){
    var note=$('snote');
    stripSvg.parentNode.addEventListener('pointermove',function(e){
      var g=stripSvg.querySelectorAll('.yseg'), k, r, on=-1;
      for(k=0;k<g.length;k++){ r=g[k].getBoundingClientRect(); if(e.clientX>=r.left&&e.clientX<r.right) on=k; }
      if(on<0||!log[on]){ note.classList.remove('on'); return; }
      note.textContent=DATA[on].title+': '+fmt(COPY.you,{label:COPY.moments[DATA[on].id].past[log[on].diesMany?0:1]}).toLowerCase(); note.classList.add('on');
    });
    stripSvg.parentNode.addEventListener('pointerleave',function(){ note.classList.remove('on'); });
  }
  if(stripSvg) roll(stripSvg,YP.entry,'0%','0%',0);
  if(RET) returnTo(); else cover();
})();
`;

/* the other chapter's way in, on the cover's bottom edge: the tabs are off it */
const NEXT = `<a class="to-next" href="${SITE.chapters[1].href}">Chapter ${SITE.chapters[1].word}</a>`;

const BODY = `
<div id="stage" data-phase="begin">
  <div class="frame">
    ${railTop(1)}
    <main id="room" tabindex="-1">
      <h1 class="vh">${SITE.name}</h1>
      <div id="lede" hidden></div>
      <div id="scene"></div>
      <div id="text"></div>
    </main>
    <div id="card">
      <p class="card-n"></p><p class="card-t"></p><p class="card-b"></p>
      <button class="advance quiet" id="cardNext" type="button">${SITE.ui.next} ${icon("chevron")}</button>
    </div>
    ${railBottom(ONE.progressLabel, `<span class="ystrip">${yard()}</span><span id="snote" aria-hidden="true"></span>`, NEXT)}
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
  css: STAGE + FRONT + PAGE_CSS,
  body: BODY,
  scripts: [
    `const C=${JSON.stringify(C)};`,
    AUDIO,
    TRANS,
    SCENE,
    mod("ending"),
    STORYJS,
    PROGRESSJS,
    `const DATA=${JSON.stringify(DATA)};`,
    `const COPY=${JSON.stringify(COPY)};`,
    `const UI=${JSON.stringify(UI)};`,
    `const LEARN=${JSON.stringify(learnBox(ONE.play.learnLead))};`,
    `const YARDP=${JSON.stringify(yardPaths())};`,
    `const LEDE=${JSON.stringify(LEDE)};`,
    `const BEGIN=${JSON.stringify(BEGIN)};`,
    `const YARD_END=${JSON.stringify(yard({ cls: "big all go done" }))};`,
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
