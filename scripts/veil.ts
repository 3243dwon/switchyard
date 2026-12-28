/**
 * THE VEIL OF IGNORANCE — chapter two.
 *   node scripts/veil.ts   then open out/veil.html
 *
 * You write the rules of a society without knowing which life you will be handed,
 * then the veil lifts and you live under your own rules. At the end the rules
 * are switches again: change one and watch whose life changes with it.
 *
 * The veil is real frosted glass — a backdrop-filter, the one place in the whole
 * project where Apple's material language means what it says. You cannot see who
 * you will be because the glass is frosted, not because the room is dark. When it
 * parts, the blur resolves to zero: the world does not get uncovered, it comes
 * into focus. That is a truer picture of the original position than a black
 * chamber, and it is the only honest reason to reach for the material.
 *
 * The glass is there from the first screen. The cover is the chamber behind the
 * veil with the title over it, and pressing Begin (or the chamber) steps into
 * that picture: the title leaves, the chamber stays, and the veil stays in place
 * — the same plate, the same frame — through every rule you write, so the reader
 * never leaves the room until it opens. Reaching for Begin, the glass parts a
 * little and a bracket moves from life to life behind it: one of them is yours.
 *
 * The four lives stand in chapter one's world, drawn by the same module
 * (scene_lives in _modules/scene.js), all to one scale. What differs is what is
 * around them, and that is what the rules change: the year's sacks are divided,
 * the ground under the weakest holds or drops, the door opens or does not.
 * Reaching for a rule shows it through the glass before it is written, as
 * chapter one's aim does. The old build encoded the
 * fortunate as *brighter* (bright: 1.15 against 0.7), which says they are more of
 * a person, and that is the opposite of the chapter's argument.
 *
 * Which life a rule decides is not decided here: _modules/story.js holds it
 * (protects, governingPick, lifeUnder), tested over all 27 rule sets × 4 lives.
 */

import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { C, MOTION, SITE, STAGE, STORY, icon, shell, railTop, railBottom, endColophon, yard, voiceRow, learnBox } from "./_design.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
mkdirSync(out, { recursive: true });

const DATA = JSON.parse(readFileSync(join(root, "scripts", "_veil.json"), "utf8"));
const mod = (n: string) => readFileSync(join(root, "scripts", "_modules", n + ".js"), "utf8");
const AUDIO = mod("audio");
const TRANS = mod("transitions");
const STORYJS = mod("story");
const PROGRESSJS = mod("progress");

/* ---- the chamber ---------------------------------------------------------
   Built here once, wider than any plate; the page crops the viewBox to the
   box it is in (fitChamber). The module's own edge fade is measured for one
   fixed box, so it is left off and the page fades the edges in CSS.         */
const buildScene = new Function("C", `${mod("scene")}\nreturn buildScene;`)(C) as (id: string, mood: string, counts: object, aspect: number) => string;
const CHAMBER = buildScene("lives", "warm", {}, 5).replace(/(<g id="sy-world") mask="[^"]*"/, "$1").replace(/<defs>.*?<\/defs>/s, "");

/* The glass: two panes over the plate, meeting at a hairline seam. Over the
   glass, on the cover only, a bracket that moves from life to life: one of
   the four is yours, and the glass will not say which. */
const VEIL = `<div id="veil" aria-hidden="true"><div class="vpane"></div><div class="vpane"></div></div>`;
const PICK = `<div id="vpick" aria-hidden="true"></div>`;

/* The fiction's frame, straight from _story.json; each round's and each life's
   words stay in _veil.json. Nothing reader-facing is written in this file. */
const TWO = STORY.two;
const COPY = {
  voices: { order: STORY.voices.order, label: STORY.voices.label, short: STORY.voices.short,
            school: STORY.voices.school, close: STORY.voices.close.two },
  two: TWO,
};

const UI = { ...SITE.ui };

/* The cover, as chapter one's: the title over the chamber, and under it the
   hook, Begin, and the small print. */
const LEDE = `<p class="b-what line">${TWO.begin.kicker}</p><p class="b-title line" aria-hidden="true">${TWO.begin.title}</p>`;
const BEGIN = `
<div class="cover">
  <p class="b-hook line">${TWO.begin.hook.replace(/(\w+-\w+)/g, `<span class="nw">$1</span>`)}</p>
  <div class="b-go line"><button class="advance show" type="button" id="beginBtn">${SITE.ui.begin} ${icon("chevron")}</button></div>
  <p class="b-meta line">${TWO.begin.meta}</p>
  <div class="b-more line"><p class="b-sub">${TWO.begin.sub}</p><p class="b-note">${TWO.begin.note}</p></div>
</div>`;

/* the five voices after each rule, built as chapter one builds them */
const VROW = voiceRow(TWO.play.voicesPrompt);

/* the motion that belongs to the chamber, not the interface */
const VM = {
  idle: 1700, /* the cover at rest: the bracket moves to another life this often */
  hop: 560,   /* reaching for Begin: how long it rests on one life before the next */
} as const;

const APP = `
(function(){
  var V=COPY.voices, ORDER=V.order, W=COPY.two, P=W.play, E=W.ending;
  function $(id){return document.getElementById(id);}
  var stage=$('stage'),room=$('room'),sceneEl=$('scene'),textEl=$('text'),soundEl=$('sound'),
      stepEl=$('stepn'),liveEl=$('live'),hintEl=$('hint'),ledeEl=$('lede'),
      stripSvg=document.querySelector('#progress .yard'),veilEl=null;
  var A=createAudio({chapter:'veil'}), T=createTransitions(stage);
  var CHEV=${JSON.stringify(icon("chevron"))}, BACK=${JSON.stringify(icon("back"))};
  var ri=0, picks=[], started=false, timers=[], phase='', skip=null, turning=null, drawn=null;
  var hop=null, peek=-1, pickEl=null, WROTE={}, SEL={};
  /* Progress (_modules/progress.js): the rules so far, one digit per rule, the
     choice's index, and once the veil lifts the life drawn ("021:stranger").
     A link to an ending (#rules=…&life=…, plus #try=… for rules switched
     since) wins over a run saved in this tab. */
  var PROG=createProgress('switchyard.two'), LIM=DATA.rounds.map(function(r){return r.choices.length;}),
      HASH=readHash(), RES=null, LIFE=null, TRY=null;
  /* The piece ends where it began: a reader who has answered the first junction
     is taken back to it. One who came straight here has no first answer. */
  var BEEN=firstAnswer(createProgress('switchyard.one').load(),${JSON.stringify(STORY.one.order.map(() => 2))})!=null;
  function lifeOf(id){ for(var k=0;k<DATA.positions.length;k++) if(DATA.positions[k].id===id) return DATA.positions[k]; return null; }
  (function(){
    var h=readDigits(HASH.rules,LIM,LIM.length), l=lifeOf(HASH.life);
    if(h&&l){ RES=h; LIFE=l; TRY=readDigits(HASH['try'],LIM,LIM.length); return; }
    var s=String(PROG.load()||'').split(':'), r=readDigits(s[0],LIM,1);
    if(r){ RES=r; LIFE=r.length===LIM.length?lifeOf(s[1]):null; }
  })();
  function digits(sel){ return DATA.rounds.map(function(r){ return String(sel[r.id]); }).join(''); }
  function savePicks(){ PROG.save(picks.map(function(p){return p.i;}).join('')+(drawn?':'+drawn.pos.id:'')); }

  function fmt(s,o){return String(s).replace(/\\{(\\w+)\\}/g,function(m,k){return o&&o[k]!=null?o[k]:m;});}
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');}
  function clearTimers(){timers.forEach(clearTimeout);timers=[];}
  /* On one column the voices and the way on arrive below the fold. The room
     follows what the reader called, so nothing they asked for lands unseen. */
  function follow(el){ T.follow(el,room,sceneEl); }
  function later(ms,fn){timers.push(setTimeout(fn,ms));}
  function say(s){ if(liveEl) liveEl.textContent=s; }
  function qs(s){return sceneEl.querySelector(s);}
  function setPhase(p,n){ phase=p; stage.setAttribute('data-phase',p); var h=UI.hints[p]; hintEl.innerHTML=h?fmt(h,{n:n||3}):''; }
  function vname(k){ return V.label[k]+'<span class="vs">\\u00a0· '+V.school[k]+'</span>'; }
  function focusQuiet(el){ if(el&&(!document.activeElement||document.activeElement===document.body||!document.contains(document.activeElement)||textEl.contains(document.activeElement))) el.focus({preventScroll:true}); }
  function reveal(start){ T.revealLines(textEl,{selector:'.line',stagger:${MOTION.stagger},start:start==null?${MOTION.base}:start}); }
  /* a selection, {round id: choice index}, as the picks story.js reads */
  function picksOf(sel){ return DATA.rounds.map(function(r){ return {round:r.id,lean:r.choices[sel[r.id]].lean}; }); }

  /* ---- the picture under the rules: chamberState (story.js) says what is
     so, and the plate shows it, behind the glass or in front of it. trying is
     one rule not yet written, {round id: lean}. --------------------------- */
  function leansOf(sel){ var o={}; DATA.rounds.forEach(function(r){ o[r.id]=sel[r.id]==null?null:r.choices[sel[r.id]].lean; }); return o; }
  function written(){ var o={}; picks.forEach(function(p){ o[p.round]=p.i; }); return leansOf(o); }
  function paintChamber(leans){
    var s=$('sy-scene'); if(!s) return;
    var S=chamberState(leans||written());
    s.setAttribute('data-floor',S.floor); s.setAttribute('data-door',S.door);
    Array.prototype.forEach.call(s.querySelectorAll('.heap'),function(h){
      var n=S.sacks[h.getAttribute('data-for')]||0;
      Array.prototype.forEach.call(h.children,function(k,i){ k.classList.toggle('on',i<n); });
    });
  }
  function tryRule(r,c){ var L=written(); L[r.id]=c.lean; paintChamber(L); }
  /* all four lives always in frame; a wider plate shows more ground */
  var VB0=null;
  function fitChamber(){
    var s=$('sy-scene'); if(!s||!s.parentNode) return;
    if(!VB0) VB0=s.getAttribute('viewBox').split(' ').map(parseFloat);
    var w=s.parentNode.clientWidth, h=s.parentNode.clientHeight; if(!w||!h) return;
    var A=Math.max(1,Math.min(5,w/h)), H=VB0[3]*1.12, W=H*A, need=H*3.2;
    if(W<need){ W=need; H=W/A; }
    s.setAttribute('viewBox',[VB0[0]+(VB0[2]-W)/2,VB0[1]-(H-VB0[3])*.7,W,H].map(function(x){return Math.round(x*10)/10;}).join(' '));
  }
  window.addEventListener('resize',function(){ fitChamber(); });

  /* ---- the rail: the three rules as three junctions of the yard -------- */
  function paintStrip(){
    if(stripSvg){
      var g=stripSvg.querySelectorAll('.yseg');
      for(var k=0;k<g.length;k++){
        g[k].setAttribute('data-s',picks[k]?'stay':'');
        g[k].classList.toggle('now',k===ri&&!picks[k]&&started&&phase!=='end');
      }
      stripSvg.classList.toggle('go',picks.length>0);
      stripSvg.classList.toggle('done',picks.length>=DATA.rounds.length);
    }
    stepEl.textContent=fmt(P.round,{n:Math.min(ri+1,DATA.rounds.length)});
  }

  /* ---- an advance button, shown when what it answers has arrived. It takes
     focus only where it is the next thing to read; after a rule the voices
     come first, so there it waits in its place. ----------------------------- */
  var nextFn=null;
  function nextBtn(label){ return '<div class="cc"><button class="advance" type="button" id="next">'+label+' '+CHEV+'</button></div>'; }
  function showNext(fn,take){
    nextFn=fn; var w=$('next'); if(!w)return; w.classList.add('show');
    w.onclick=function(){ if(nextFn){var f=nextFn;nextFn=null;f();} };
    if(take){ w.focus({preventScroll:true}); follow(w); }
  }

  /* the reveal's voices: all five, one breath apart, lingering. The page does
     not follow them: on a phone that would carry off the line that says who
     you are. The way on is pinned, and the rest is there to scroll to. */
  function voicesInto(vbox,lines,t,opts){
    ORDER.forEach(function(k,idx){
      if(!lines[k])return;
      var p=document.createElement('div'); p.className='voice'+(opts.linger?' linger':'');
      p.innerHTML='<span class="vn">'+V.label[k]+'</span><span class="vl">'+lines[k]+'</span>';
      vbox.appendChild(p);
      later(t,function(){p.classList.add('show');A.voice(idx,opts.linger?{means:true}:{});});
      t+=${MOTION.voice};
    });
    return t;
  }

  /* ---- the cover: the chamber, already behind glass, and a bracket that
     wanders from life to life over it. Reaching for Begin (or the chamber)
     parts the glass a little and quickens the bracket; pressing either steps
     into the picture. --------------------------------------------------- */
  function cover(){
    setPhase('begin');
    ledeEl.hidden=false; ledeEl.innerHTML=LEDE;
    sceneEl.innerHTML=VEIL_SVG+VEIL+PICK; veilEl=$('veil'); pickEl=$('vpick'); fitChamber(); paintChamber();
    textEl.className='solo'; textEl.innerHTML=BEGIN;
    T.revealLines(room,{selector:'.line',stagger:${MOTION.stagger},start:120});
    var b=$('beginBtn');
    if(RES){
      b.innerHTML=(RES.length<LIM.length?fmt(${JSON.stringify(TWO.begin.resume)},{n:RES.length+1}):${JSON.stringify(SITE.ui.toEnding)})+' '+CHEV;
      var fr=document.createElement('button'); fr.type='button'; fr.id='freshBtn'; fr.className='advance quiet show';
      fr.textContent=${JSON.stringify(SITE.ui.fresh)}; b.parentNode.appendChild(fr);
      fr.onclick=function(){ RES=LIFE=TRY=null; PROG.clear(); writeHash({}); fr.parentNode.removeChild(fr);
        b.innerHTML=${JSON.stringify(SITE.ui.begin)}+' '+CHEV; b.focus({preventScroll:true}); };
    }
    b.onclick=begin;
    sceneEl.onclick=function(){ if(phase==='begin') begin(); };
    var on=function(){reach(true);}, off=function(){reach(false);};
    [b,sceneEl].forEach(function(el){ el.addEventListener('pointerenter',on); el.addEventListener('pointerleave',off); });
    b.addEventListener('focus',on); b.addEventListener('blur',off);
    wander(${VM.idle});
    paintStrip();
  }
  function reach(on){
    if(phase!=='begin'||started) return;
    on=!!on&&!T.reduced;
    if(on) stage.setAttribute('data-reach',''); else stage.removeAttribute('data-reach');
    wander(on?${VM.hop}:${VM.idle},on);
  }
  /* the bracket moves every ms, or rests (0); still under reduced motion.
     On its own it rests after a few hops (T.idle); held under the pointer
     or the keyboard it keeps moving. */
  function wander(ms,held){
    if(hop){ hop.stop(); hop=null; }
    if(!ms||T.reduced){ placePick(null); return; }
    hop=T.idle(hopTo,ms,{now:true,limit:held?0:5000}); hop.wake();
  }
  /* to a life it is not already on */
  function hopTo(){
    var L=DATA.positions, n;
    if(peek<0) n=Math.floor(Math.random()*L.length);
    else { n=Math.floor(Math.random()*(L.length-1)); if(n>=peek) n++; }
    peek=n; placePick(L[n].id);
  }
  /* The bracket is drawn over the glass, crisp, where the life's own bracket
     sits under it; measured each time, so it follows the plate's size. */
  function placePick(id){
    if(!pickEl) return;
    if(id==null){ pickEl.classList.remove('on'); return; }
    var brk=qs('#life-'+id+' .brk'); if(!brk) return;
    var r=brk.getBoundingClientRect(), s=sceneEl.getBoundingClientRect();
    if(!r.width) return;
    var first=!pickEl.classList.contains('on');
    if(first) pickEl.style.transition='none';
    pickEl.style.transform='translate('+Math.round(r.left-s.left)+'px,'+Math.round(r.top-s.top)+'px)';
    pickEl.style.width=Math.round(r.width)+'px'; pickEl.style.height=Math.round(r.height)+'px';
    if(first){ void pickEl.offsetWidth; pickEl.style.transition=''; pickEl.classList.add('on'); }
  }

  function begin(){
    if(started)return;
    reach(false); wander(0); started=true; sceneEl.onclick=null;
    A.init(); A.setMood('cool');
    T.stepIn(ledeEl);
    textEl.className='';  // a resumed rule skips the introduction, too
    if(RES){            // back into a saved run, or a linked ending
      RES.forEach(function(x,k){ var r=DATA.rounds[k], c=r.choices[x];
        picks.push({round:r.id,title:r.title,label:c.label,lean:c.lean,i:x}); });
      var n=RES.length, life=LIFE; RES=LIFE=null;
      if(n<LIM.length){ T.swap(function(){ round(n); },{out:${MOTION.base - 20}}); return; }
      if(!life){ lift(); return; }
      drawn={pos:life,round:lifeUnder(picks,life,DATA).round}; paintChamber();
      picks.forEach(function(p){ WROTE[p.round]=p.i; });
      settle(life); A.setMood('warm'); paintStrip();
      T.swap(function(){ ending(); revealEnding(); },{out:${MOTION.base - 20}});
      return;
    }
    T.swap(intro,{out:${MOTION.base - 20}});
  }

  function intro(){
    clearTimers(); setPhase('intro');
    var L=DATA.intro;
    var h='<div class="ca"><h2 class="title line" id="mtitle" tabindex="-1">'+W.introTitle+'</h2>'+
      '<p class="line sit lede">'+L[0]+'</p></div><div class="cb">';
    for(var k=1;k<L.length;k++) h+='<p class="line sit">'+L[k]+'</p>';
    h+='</div>'+nextBtn(W.introButton);
    textEl.innerHTML=h; reveal(); paintStrip(); focusQuiet($('mtitle'));
    later(${MOTION.base}+L.length*${MOTION.stagger}+${MOTION.slow},function(){
      showNext(function(){ A.whoosh(); turnTo(function(){round(0);}); });
    });
    say(L.join(' '));
  }

  /* between rules the chamber stays put: only the words turn */
  function turnTo(fn){
    clearTimers(); skip=null; setPhase('turn');
    turning=T.turn({keep:true, swap:function(){textEl.innerHTML='';}, done:function(){turning=null;fn();}});
  }

  function round(n){
    clearTimers(); ri=n;
    var r=DATA.rounds[n];
    setPhase('choose',r.choices.length);
    var h='<div class="ch line"><h2 class="title" id="mtitle" tabindex="-1">'+r.title+'</h2>'+(r.lede?'<p class="change">'+r.lede+'</p>':'')+'</div>'+
      '<div class="ca"><p class="line sit lede">'+r.question+'</p></div>'+
      '<div class="cb low"><div class="line choices" id="choices" role="group" aria-label="'+UI.choices+'"></div></div>';
    textEl.innerHTML=h; reveal(); paintStrip(); paintChamber();
    var cw=$('choices');
    r.choices.forEach(function(c,idx){
      var b=document.createElement('button'); b.className='choice'; b.type='button';
      b.innerHTML='<span class="dot" aria-hidden="true"></span><span class="lbl">'+c.label+'</span>'+
        '<kbd class="key" aria-hidden="true">'+(idx+1)+'</kbd><span class="chev" aria-hidden="true">'+CHEV+'</span>';
      b.addEventListener('pointerenter',function(){ if(phase==='choose'){A.choiceHover(true);tryRule(r,c);}});
      b.addEventListener('pointerleave',function(){ if(phase==='choose'){A.choiceHover(false);paintChamber();}});
      b.addEventListener('focus',function(){ if(phase==='choose'){A.choiceHover(true);tryRule(r,c);}});
      b.addEventListener('blur',function(){ if(phase==='choose'){A.choiceHover(false);paintChamber();}});
      b.onclick=function(){choose(c,idx,b,r);};
      cw.appendChild(b);
    });
    focusQuiet($('mtitle'));
    say(r.title+'. '+r.question);
  }

  /* After a rule: what you wrote, while the lives behind the glass change;
     then the five voices, its name if you ask for it, and the way on. */
  function hear(b,c){
    var k=b.getAttribute('data-k'), idx=+b.getAttribute('data-i');
    A.voice(idx,{});
    Array.prototype.forEach.call(textEl.querySelectorAll('.tok'),function(t){ t.setAttribute('aria-pressed',t===b?'true':'false'); });
    b.classList.add('heard');
    var sp=$('speech');
    T.recompose(sp,'<p class="sn">'+vname(k)+'</p><p class="sl">'+c.voices[k]+'</p>',{wash:false});
    later(${MOTION.base},function(){ follow(sp); });
  }

  function choose(c,i,btn,r){
    if(phase!=='choose')return;
    clearTimers(); setPhase('voices');
    picks.push({round:r.id,title:r.title,label:c.label,lean:c.lean,i:i}); savePicks();
    A.choiceHover(false); A.voice(0,{});
    paintStrip(); paintChamber();
    var cw=$('choices');
    if(cw){ cw.classList.add('decided');
      Array.prototype.forEach.call(cw.children,function(b){b.classList.add(b===btn?'chosen':'declined');b.setAttribute('aria-disabled','true');}); }
    var last=ri===DATA.rounds.length-1;
    var go=function(){ A.whoosh(); if(last) lift(); else turnTo(function(){round(ri+1);}); };
    var rendered=false, spoken=false, hurried=false;
    function speak(){ if(spoken)return; spoken=true;
      T.revealLines(textEl,{selector:'.rise',stagger:${MOTION.stagger},start:0}); showNext(go,false); }
    later(T.reduced?0:${MOTION.hold},function(){
      T.swap(function(){
        var L=DATA.leans[c.lean]||{};
        textEl.innerHTML='<div class="ca"><p class="title line">'+r.title+'</p>'+
          '<p class="did line" id="did" tabindex="-1">'+c.label+'</p>'+
          LEARN.replace('{body}',function(){ return '<p class="fterm">'+L.name+'</p>'+(L.who?'<p class="fwho">'+L.who+'</p>':'')+
          '<p class="flearn">'+L.line+'</p><p class="connection">'+esc(c.connection)+'</p>'; })+'</div>'+
          '<div class="cb">'+VROW+'</div>'+nextBtn(last?W.lastRoundButton:UI.next);
        Array.prototype.forEach.call(textEl.querySelectorAll('.tok'),function(b){ b.onclick=function(){hear(b,c);}; });
        T.recompose($('speech'),''); T.disclose($('ask'),follow);
        T.revealLines(textEl,{selector:'.line',stagger:0,start:0});
        focusQuiet($('did')); rendered=true;
        if(hurried) skip(); else later(${MOTION.settle},speak);
        say(r.title+'. '+c.label);
      });
    });
    var tabbing=false;
    skip=function(toReply){
      if(toReply) tabbing=true;
      if(!rendered){ hurried=true; return; } clearTimers(); speak();
      Array.prototype.forEach.call(textEl.querySelectorAll('.rise'),function(p){p.classList.add('show');});
      if(tabbing){ tabbing=false; focusQuiet($('ask')); }
    };
    room.onclick=function(e){if(e.target.closest&&e.target.closest('button,a'))return;if(skip)skip();};
  }

  /* the drawn life lit on the plate, the others gone */
  function markLives(pos){
    DATA.positions.forEach(function(p){var el=qs('#life-'+p.id);
      if(el) el.classList.add(p.id===pos.id?'lit':'gone');});
  }
  /* the plate as the reveal leaves it, at once: for a run resumed at its end */
  function settle(pos){
    if(veilEl){ veilEl.classList.add('open');
      Array.prototype.forEach.call(veilEl.querySelectorAll('.vpane'),function(p){ p.style.display='none'; }); }
    markLives(pos);
  }

  function lift(){
    clearTimers(); room.onclick=null; skip=null; setPhase('voices');
    A.setMood('warm');                      // the veil parts, and so does the sound
    var pos=DATA.positions[Math.floor(Math.random()*DATA.positions.length)];
    var life=lifeUnder(picks,pos,DATA);
    drawn={pos:pos,round:life.round}; savePicks();
    picks.forEach(function(p){ WROTE[p.round]=p.i; });
    paintStrip();

    // The glass slides apart AND clarifies: it resolves, it is not removed.
    // This is chapter two's one slow reveal, so it uses the whole of its time:
    // an in-out curve, and the glass stays glass until the last fifth.
    var panes=veilEl?veilEl.querySelectorAll('.vpane'):[];
    var dur=T.reduced?1:${MOTION.veil}, EASE='cubic-bezier(.77,0,.175,1)',
        BLUR=(veilEl&&getComputedStyle(veilEl).getPropertyValue('--blur').trim())||'16px';
    if(veilEl) veilEl.classList.add('open');
    Array.prototype.forEach.call(panes,function(p,k){
      if(p.animate){
        p.animate([{transform:'translateX(0)'},{transform:'translateX('+(k?104:-104)+'%)'}],
          {duration:dur,easing:EASE,fill:'forwards'});
        p.animate([{backdropFilter:'blur('+BLUR+') saturate(140%)',webkitBackdropFilter:'blur('+BLUR+') saturate(140%)',opacity:1},
                   {backdropFilter:'blur(0px) saturate(100%)',webkitBackdropFilter:'blur(0px) saturate(100%)',opacity:1,offset:.8},
                   {backdropFilter:'blur(0px) saturate(100%)',webkitBackdropFilter:'blur(0px) saturate(100%)',opacity:0}],
          {duration:dur,easing:EASE,fill:'forwards'});
      } else { p.style.display='none'; }
    });
    markLives(pos);

    var rv=DATA.revealVoices[pos.id]||{};
    T.swap(function(){
      textEl.innerHTML='<div class="ca"><h2 class="title line" id="mtitle" tabindex="-1">'+W.revealTitle+'</h2>'+
        '<p class="born" id="born">'+fmt(W.born,{label:pos.label})+'</p>'+
        '<p class="fate" id="fate">'+life.fate+'</p></div>'+
        '<div class="cb"><div class="voices" id="voices"></div></div>'+nextBtn(W.seeButton);
      reveal(0); focusQuiet($('mtitle'));
      var w=dur*0.7;
      later(w,function(){$('born').classList.add('show');A.voice(2,{means:true});});
      later(w+${MOTION.slow},function(){$('fate').classList.add('show');});
      var t=voicesInto($('voices'),rv,w+${MOTION.slow}*2,{linger:true});
      var go=function(){ A.whoosh(); setPhase('turn'); turning=T.turn({swap:ending,done:function(){turning=null;revealEnding();}}); };
      later(t+160,function(){showNext(go);});
      skip=function(){ clearTimers();
        Array.prototype.forEach.call(textEl.querySelectorAll('.voice,.born,.fate'),function(p){p.classList.add('show');});
        showNext(go,true); };
      room.onclick=function(e){if(e.target.closest&&e.target.closest('button,a'))return;if(skip)skip();};
    },{out:dur*0.3});
    say(W.revealTitle+'. '+fmt(W.born,{label:pos.label})+' '+life.fate);
  }

  /* ---- the ending: the three rules are switches again. Each column is one
     rule: its three choices, the lives it decides, and the name for the
     choice now set. Switching rewrites only what that rule decides. ------- */
  // The personal paragraph speaks in the past tense. Keep it for the rule
  // the reader wrote. An experiment compares the same life under both rules,
  // even when the two choices happen to share an ending paragraph.
  function readingOfLife(pk){
    var id=drawn.round, pos=drawn.pos, trial=lifeUnder(pk,pos,DATA);
    if(SEL[id]===WROTE[id]) return trial.ending;
    var rule=DATA.rounds.find(function(r){return r.id===id;});
    function reading(heading,index,life){
      return '<span class="reading"><span class="source">'+esc(heading)+'</span> '+
        '<span class="wording">'+esc(rule.choices[index].label)+'</span> '+esc(life.fate)+'</span>';
    }
    return reading(E.asWritten,WROTE[id],lifeUnder(picksOf(WROTE),pos,DATA))+' '+
      reading(E.asTried,SEL[id],trial);
  }
  function paintLives(){
    var pk=picksOf(SEL), n=0;
    DATA.rounds.forEach(function(r,k){
      Array.prototype.forEach.call(textEl.querySelectorAll('input[name="rule'+k+'"]'),function(inp){
        var on=+inp.value===SEL[r.id]; inp.checked=on; inp.parentNode.classList.toggle('on',on); });
      var L=DATA.leans[pk[k].lean], choice=r.choices[SEL[r.id]];
      T.recompose($('ln'+k),'<p class="connection">'+esc(choice.connection)+'</p>'+
        '<details><summary class="ask">'+esc(L.name)+' '+${JSON.stringify(icon("plus"))}+'</summary>'+
        (L.who?'<p class="who">'+esc(L.who)+'</p>':'')+'<p class="nl">'+esc(L.line)+'</p></details>');
      if(SEL[r.id]!==WROTE[r.id]) n++;
    });
    DATA.positions.forEach(function(p){ T.recompose($('lf-'+p.id),lifeUnder(pk,p,DATA).fate); });
    paintChamber(leansOf(SEL));
    T.recompose($('dpara'),readingOfLife(pk),{wash:false});
    $('toLife').querySelector('span').textContent=SEL[drawn.round]===WROTE[drawn.round]?E.toLife:E.toComparison;
    // The drawing and the controls always reflect the rules on screen.
    $('walk').classList.toggle('on',n>0);
    $('wtext').textContent=fmt(E.walking,{n:n});
    // the address holds this ending: the rules written, the life drawn, and the rules on screen now
    writeHash({rules:digits(WROTE),life:drawn.pos.id,'try':n?digits(SEL):null});
  }
  function setRule(k,i){
    if(phase!=='end')return;
    var r=DATA.rounds[k]; SEL[r.id]=i; paintLives(); A.whoosh();
    // the lives this rule decides are not in a live region: read them out
    var pk=picksOf(SEL), msg=[];
    DATA.positions.forEach(function(p){ if(p.rule===r.id) msg.push(p.name+'. '+lifeUnder(pk,p,DATA).fate); });
    say(msg.join(' '));
  }
  function goBack(){
    if(phase!=='end')return;
    var first=-1;
    DATA.rounds.forEach(function(r,k){ if(first<0&&SEL[r.id]!==WROTE[r.id]) first=k; });
    if(first<0)return;
    // A reader comparing outcomes should see their own paragraph return
    // without jumping several screens up to the rule editor.
    var para=$('dpara'), b=para.getBoundingClientRect(), r=room.getBoundingClientRect();
    var comparing=para.querySelector('.reading')&&b.top<r.bottom&&b.bottom>r.top;
    for(var id in WROTE) SEL[id]=WROTE[id];
    paintLives(); A.whoosh();
    var target=comparing?para:textEl.querySelector('input[name="rule'+first+'"]:checked');
    if(target) target.focus({preventScroll:true});
  }

  function ending(){
    clearTimers(); setPhase('end'); room.onclick=null; skip=null;
    // Draw and announce the linked rules together, without changing WROTE.
    DATA.rounds.forEach(function(r,k){ SEL[r.id]=TRY?TRY[k]:WROTE[r.id]; });
    // the plate as it was left: your life bracketed, the others empty
    var s=qs('#sy-scene'), plate=s?s.outerHTML:'';
    sceneEl.innerHTML=''; textEl.className='ending';
    var h='<div class="end"><section class="lives two" aria-labelledby="etitle"><div class="lives-head"><h2 class="end-title" id="etitle" tabindex="-1">'+E.title+'</h2><div class="lh rise">'+
      '<h3 class="lives-lead" id="llead">'+E.livesLead+'</h3><p class="lives-hint">'+E.livesHint+'</p>'+
      '<button type="button" id="toLife" class="jump" aria-controls="personal"><span></span>'+CHEV+'</button></div>'+
      '<div class="walk" id="walk"><span class="wtext" id="wtext"></span>'+
      '<button class="back" type="button" id="back">'+BACK+'<span>'+E.back+'</span></button></div></div>'+
      '<div class="chamber rise" aria-hidden="true">'+plate+'</div><div class="lgrid rise">';
    DATA.rounds.forEach(function(r,k){
      h+='<div class="lcol"><p class="lt">'+r.title+(r.id===drawn.round?'<span class="rg">'+E.governs+'</span>':'')+'</p>'+
        '<fieldset class="opts"><legend class="vh">'+r.title+'</legend>';
      r.choices.forEach(function(c,i){
        var w=WROTE[r.id]===i;
        h+='<label class="opt'+(w?' wrote':'')+'"><input type="radio" name="rule'+k+'" value="'+i+'"'+(w?' aria-describedby="wrote"':'')+'>'+
          '<span class="dot" aria-hidden="true"></span><span class="ol">'+c.label+
          (w?' <span class="ow" aria-hidden="true">'+E.wrote+'</span>':'')+'</span></label>';
      });
      h+='</fieldset><ul class="llives">';
      DATA.positions.forEach(function(p){
        if(p.rule!==r.id)return;
        var d=p.id===drawn.pos.id;
        h+='<li class="life'+(d?' drawn':'')+'"><p class="ln">'+p.name+(d?'<span class="ld">'+E.drawn+'</span>':'')+'</p>'+
          '<p class="lf" id="lf-'+p.id+'"></p></li>';
      });
      h+='</ul><p class="nlead-m">'+E.namesLead+'</p><div class="lname" id="ln'+k+'"></div></div>';
    });
    h+='<p class="nlead">'+E.namesLead+'</p></div><p class="vh" id="wrote">'+E.wrote+'</p></section>'+
      '<div class="end-grid rise" id="personal"><div class="ca"><p class="did show" id="lifeHeading" tabindex="-1">'+fmt(W.born,{label:drawn.pos.label})+'</p></div>'+
      '<div class="cb r-paras"><p class="endline" id="dpara" tabindex="-1" aria-live="polite"></p><p class="endline quiet">'+DATA.ending.close+'</p>'+
      '<button type="button" id="toTracks" class="jump" aria-controls="lastScene">'+E.toTracks+' '+CHEV+'</button></div></div>'+
      councilHTML(E.councilLead,V,'')+
      '<section class="onward" id="lastScene"><div class="shot" id="onward" aria-hidden="true"></div>'+
      '<div class="end-grid"><div class="ca"><p class="endline big" id="atLever" tabindex="-1">'+E.final[0]+'</p></div>'+
      '<div class="cb"><p class="endline big quiet">'+E.final[1]+'</p><div class="navrow"><a class="advance show" href="'+(BEEN?'./#return=1':'./')+'">'+(BEEN?E.toReturn:E.home)+' '+CHEV+'</a>'+
      '<button class="advance quiet show" type="button" id="again">'+E.again+'</button></div></div></div></section>'+
      ENDCOLOPHON+'</div>';
    textEl.innerHTML=h;
    Array.prototype.forEach.call(textEl.querySelectorAll('.opts input'),function(inp){
      var k=+inp.name.slice(4);
      inp.addEventListener('change',function(){ if(inp.checked) setRule(k,+inp.value); });
    });
    fitChamber();
    // The URL belongs to the rules. A shortcut moves the reading position
    // and keyboard focus together, without replacing the linked ending.
    function jump(button,heading){
      button.onclick=function(){
        $(button.getAttribute('aria-controls')).scrollIntoView({block:'start'});
        heading.focus({preventScroll:true});
      };
    }
    jump($('toLife'),$('lifeHeading'));
    jump($('toTracks'),$('atLever'));
    $('back').onclick=goBack;
    $('again').onclick=function(){ PROG.clear(); writeHash({}); location.reload(); };
    paintLives(); paintStrip(); drawEnd();
    say(E.title+'. '+$('dpara').textContent);
  }

  /* the last picture: the first junction, with nobody at it */
  function drawEnd(){
    drawCouncil(textEl,'table');
    var o=$('onward'); o.innerHTML=buildScene('switch','warm',{many:5},o.clientWidth/Math.max(1,o.clientHeight)); o.firstChild.classList.add('nobody');
  }
  var fitT=0, fitW=window.innerWidth;
  window.addEventListener('resize',function(){
    if(phase!=='end'||window.innerWidth===fitW) return;
    clearTimeout(fitT); fitT=setTimeout(function(){ fitW=window.innerWidth; drawEnd(); },120);
  });
  function revealEnding(){
    if(A.ending) A.ending();
    T.revealLines(textEl,{selector:'.lives .rise,.lives+.end-grid,.lives+.end-grid .endline',stagger:70,start:T.reduced?0:200});
    focusQuiet($('etitle'));
    revealCouncil(textEl,T,function(idx){ A.voice(idx,{ending:true}); });
    T.revealOnView(textEl.querySelectorAll('.onward .endline,.onward .shot'));
  }

  bindSound(soundEl,A);

  /* Enter and Space are left alone whenever a control has focus, so the
     chapter links, the sound toggle and the rule switches still do what they say. */
  document.addEventListener('keydown',function(e){
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    var k=e.key, onCtl=!!(e.target&&e.target.closest&&e.target.closest('a,button,input'));
    if(k==='m'||k==='M'){ if(e.target&&e.target.closest&&e.target.closest('input'))return; e.preventDefault();soundEl.click();return;}
    if(phase==='begin'){ if((k==='Enter'||k===' ')&&!onCtl){e.preventDefault();begin();} return; }
    if(phase==='turn'){
      if(k==='ArrowRight'||k==='Escape'||((k==='Enter'||k===' ')&&!onCtl)){ e.preventDefault(); if(turning)turning.hurry(); }
      return;
    }
    if(phase==='choose'){
      var cs=document.querySelectorAll('.choice'), n=parseInt(k,10);
      if(n>=1&&n<=cs.length){e.preventDefault();cs[n-1].click();}
    } else if(phase==='voices'||phase==='intro'){
      var w=$('next');
      T.tabToReply(e,skip);
      if(k==='Escape'){ e.preventDefault(); if(skip)skip(); }
      else if(k==='ArrowRight'){ e.preventDefault(); if(w&&w.classList.contains('show'))w.click(); else if(skip)skip(); }
    } else if(phase==='end'&&k==='Escape'){ goBack(); }
  });
  stage.addEventListener('click',function(e){
    if(phase!=='turn'||!turning)return;
    if(e.target.closest&&e.target.closest('a,button'))return;
    turning.hurry();
  });

  cover();
})();
`;

const BODY = `
<div id="stage" data-phase="begin">
  <div class="frame">
    ${railTop(2)}
    <main id="room" tabindex="-1">
      <h1 class="vh">${TWO.begin.title}</h1>
      <div id="lede" hidden></div>
      <div id="scene"></div>
      <div id="text"></div>
    </main>
    <div id="card" aria-hidden="true"><p class="card-n"></p><p class="card-t"></p></div>
    ${railBottom(TWO.progressLabel, `<span class="ystrip">${yard({ n: DATA.rounds.length })}</span>`)}
  </div>
  <p class="vh" id="live" aria-live="polite" role="status"></p>
</div>`;

/* The chamber, the glass, and the two states a life can be in. */
const PAGE_CSS = `
#sy-scene{overflow:hidden!important}
#sy-scene .sk .tp{fill:#A5A5AB}#sy-scene .sk .fy{fill:#7D7D83}#sy-scene .sk .fx{fill:#68686E}
#sy-scene .sk path{stroke:${C.ink2};stroke-width:.75;stroke-linejoin:round}
#sy-scene .tie-l{fill:none;stroke:#C9C9CE;stroke-width:1}
#sy-scene .inside{fill:#D9D9DE;stroke:${C.ink3};stroke-width:.75}
#sy-scene .leaf{fill:#BDBDC3;stroke:${C.ink3};stroke-width:.75;stroke-linejoin:round}

/* what the rules change. Nothing here fades a person: things are given, taken
   away, or moved. */
#sy-scene .sack{opacity:0;transform:translateY(-14px);transition:opacity 260ms var(--e-out),transform 520ms var(--e-enter)}
#sy-scene .sack.on{opacity:1;transform:none}
#sy-scene .fl,#sy-scene .dr{opacity:0;transition:opacity 420ms var(--e-out)}
#sy-scene[data-floor="none"] .fl-none,#sy-scene[data-floor="worstoff"] .fl-worstoff,#sy-scene[data-floor="sum"] .fl-sum,
#sy-scene[data-floor="desert"] .fl-desert,#sy-scene[data-door="shut"] .dr-shut,#sy-scene[data-door="ajar"] .dr-ajar,
#sy-scene[data-door="open"] .dr-open,#sy-scene[data-door="bed"] .dr-open,#sy-scene[data-door="bed"] .dr-bed{opacity:1}
#sy-fall,#sy-guest{transition:transform 760ms var(--e-bear)}
#sy-scene[data-floor="sum"] #sy-fall{transform:translateY(35px)}
#sy-scene[data-floor="desert"] #sy-fall{transform:translateY(70px)}
#sy-scene[data-door="shut"] #sy-guest,#sy-scene[data-door="ajar"] #sy-guest{transform:translate(-62px,6px)}

/* behind the glass they are people waiting, not shadows: a light grey, and
   enough of an outline to see how each one stands */
#sy-scene:has(~#veil:not(.open)) .friend path,#sy-scene:has(~#veil:not(.open)) .friend circle{fill:#9C9CA8;stroke:#9C9CA8}
#sy-scene:has(~#veil:not(.open)) .friend .fn,#sy-scene:has(~#veil:not(.open)) .friend .fs2{fill:none}
/* the bracket only closes around the life you actually drew */
#sy-scene .life.lit .brk path{stroke:${C.signal};stroke-width:1.75}
#sy-scene .brk{opacity:0;transition:opacity var(--d-3) var(--e-out) 300ms}
#sy-scene .life.lit .brk{opacity:1}

/* The life you drew is in its own clothes. The other three are the same people
   on plain paper: still somebody, and not you. */
#sy-scene .life .friend path{transition:fill 700ms var(--e-out),stroke 700ms var(--e-out)}
#sy-scene .life.gone .friend path:not(.fn):not(.fs2){fill:${C.paper}}
#sy-scene .life.gone .friend .fk{fill:#D3D3DA;stroke:#8E8E99}
#sy-scene .life.gone .friend path,#sy-scene .life.gone .friend circle:not(.fe){stroke:#8E8E99}
#sy-scene .life.gone .friend .fe{fill:#6E6E78}

/* the veil: real frosted glass, and the only backdrop-filter in the project.
   It sits on the plate like a pane on a drawing — a radius, a hairline edge,
   a seam where the two halves meet — so it reads as an object in the room. */
/* the blur follows the size of the drawing: enough to hide who, never what changed */
#veil{--blur:8px;position:absolute;inset:0;display:flex;pointer-events:none;overflow:hidden;border-radius:var(--r-l)}
/* the glass's edge: drawn above the panes (an inset shadow on #veil itself
   would sit under them and be blurred away), and gone with the glass, so no
   empty frame is left around the plate once the veil has lifted */
#veil::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  box-shadow:inset 0 0 0 .5px rgba(0,0,0,.08);transition:opacity var(--d-3) var(--e-out)}
#veil.open::after{opacity:0}
@media (max-width:899px){#veil{--blur:4.5px}}
.vpane{flex:1;background:rgba(251,251,253,.36);
  -webkit-backdrop-filter:blur(var(--blur)) saturate(140%);backdrop-filter:blur(var(--blur)) saturate(140%);
  transition:transform 700ms var(--e-enter)}
.vpane:first-child{box-shadow:inset -.5px 0 0 rgba(0,0,0,.08)}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.vpane{background:rgba(251,251,253,.93)}}
@media (prefers-reduced-transparency:reduce){.vpane{background:rgba(251,251,253,.96);-webkit-backdrop-filter:none;backdrop-filter:none}}

/* the glass runs the width of the window, like the line in chapter one, so its
   edges are the top and the bottom only. A phone held sideways keeps the pane. */
@media (min-width:560px) and (min-height:501px),(max-width:559px){
  #veil{border-radius:0}
  #veil::after{box-shadow:inset 0 -.5px 0 rgba(0,0,0,.1),inset 0 .5px 0 rgba(0,0,0,.06)}
}
@media (min-width:900px) and (min-height:501px){
  #stage{--band:340px}
  #stage:not([data-phase="end"]) #veil{--blur:10px}
  #stage:not([data-phase="end"]):not([data-phase="begin"]) #scene{padding-top:0}
}

/* The cover, on a desktop window, set as chapter one's is: the name on the
   left edge, the question under it, the way in at the foot, and the four lives
   behind the glass from one side of the window to the other. */
@media (min-width:900px) and (min-height:560px){
  #stage[data-phase="begin"]{--v-name:clamp(72px,8.6vw,136px)}
  #stage[data-phase="begin"] .frame{max-width:none}
  #stage[data-phase="begin"] .rail{position:relative;z-index:3}
  #stage[data-phase="begin"] #room{grid-row:2/4;gap:0;overflow:hidden;margin:0 calc(50% - 50vw);padding:0 calc(50vw - 50%) calc(var(--rail-h) + var(--s2))}
  #stage[data-phase="begin"] #scene{position:absolute;left:0;right:0;top:calc(var(--v-name) + 96px);bottom:0;width:auto;height:auto;margin:0;padding:0;aspect-ratio:auto;max-height:none}
  /* the drawing fades, never the pane: a mask round the glass would leave holes in the blur */
  #stage[data-phase="begin"] #scene>svg{-webkit-mask-image:linear-gradient(transparent,#000 12%,#000 80%,transparent);mask-image:linear-gradient(transparent,#000 12%,#000 80%,transparent)}
  #stage[data-phase="begin"] #veil::after{display:none}
  #stage[data-phase="begin"] #lede{position:relative;z-index:2;text-align:left;padding-top:var(--s3);pointer-events:none}
  #stage[data-phase="begin"] #lede .b-what{margin:0 0 var(--s4)}
  #stage[data-phase="begin"] #lede .b-title{font-size:var(--v-name);line-height:1;letter-spacing:-.035em;margin-left:-.03em}
  #stage[data-phase="begin"] #text{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;pointer-events:none}
  .cover{flex:1;align-items:flex-start;text-align:left}
  .cover button{pointer-events:auto}
  .cover .b-hook{font-size:clamp(22px,2.05vw,32px);line-height:1.28;letter-spacing:-.012em;max-width:27em;margin-top:.7em}
  .cover .b-more{order:1;display:block;border:0;padding:0;margin:var(--s4) 0 0;max-width:36rem}
  .cover .b-sub{font:400 clamp(15px,1.2vw,19px)/1.5 var(--serif);color:var(--ink-2)}
  .cover .b-note{display:none}
  .cover .b-go{order:2;margin-top:auto;display:flex;align-items:center;gap:var(--s5)}
  .cover .b-go .advance.quiet{min-height:0;padding:var(--s2) 0;box-shadow:none;font:500 var(--t-sub)/1.2 var(--sans)}
  .cover .b-meta{order:3;margin-top:var(--s4)}
}
@media (min-width:900px) and (max-height:760px){.cover .b-more{display:none}}

/* Reaching for Begin: the panes part by a finger's width and a bracket moves
   from life to life behind the glass. Which one is yours is still not shown. */
#stage[data-reach] .vpane:first-child{transform:translateX(-3%)}
#stage[data-reach] .vpane:last-child{transform:translateX(3%)}
#vpick{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;opacity:0;
  transition:transform 320ms var(--e-out),opacity var(--d-2) var(--e-out)}
#vpick.on{opacity:1}
#vpick::before,#vpick::after{content:"";position:absolute;top:0;bottom:0;width:12px;border:1.5px solid ${C.signal}}
#vpick::before{left:0;border-right:0}
#vpick::after{right:0;border-left:0}


/* the rail: the three rules as three junctions of the same yard, drawn in
   ink, because nothing on this line is a hazard */
#progress .ystrip{flex-basis:8.1rem;max-width:8.1rem}
#progress .ystrip .yr{stroke:var(--ink)}
#progress .ystrip .ytro{display:none}

.born{font:400 var(--t-lead)/1.3 var(--serif);letter-spacing:var(--tr-lead);
  color:var(--ink);margin-bottom:var(--s3);text-wrap:balance}
.fate{font:400 var(--t-body)/1.5 var(--serif);letter-spacing:var(--tr-body);
  color:var(--ink-2);text-wrap:pretty}
`;

const html = shell({
  title: TWO.pageTitle,
  description: TWO.pageDescription,
  path: SITE.chapters[1].path,
  css: STAGE + PAGE_CSS,
  body: BODY,
  scripts: [
    `const C=${JSON.stringify(C)};`,
    AUDIO,
    TRANS,
    mod("scene"),
    mod("ending"),
    STORYJS,
    PROGRESSJS,
    `const LEARN=${JSON.stringify(learnBox(TWO.play.learnLead))};`,
    `const VEIL_SVG=${JSON.stringify(CHAMBER)};`,
    `const VEIL=${JSON.stringify(VEIL)};`,
    `const PICK=${JSON.stringify(PICK)};`,
    `const DATA=${JSON.stringify(DATA)};`,
    `const COPY=${JSON.stringify(COPY)};`,
    `const UI=${JSON.stringify(UI)};`,
    `const LEDE=${JSON.stringify(LEDE)};`,
    `const BEGIN=${JSON.stringify(BEGIN)};`,
    `const VROW=${JSON.stringify(VROW)};`,
    `const ENDCOLOPHON=${JSON.stringify(endColophon())};`,
    APP,
  ],
});

const p = join(out, "veil.html");
writeFileSync(p, html);
console.log(`wrote ${p} — ${DATA.rounds.length} rounds (${Math.round(html.length / 1024)}kb)`);
