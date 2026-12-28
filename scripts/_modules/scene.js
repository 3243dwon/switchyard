/* ============================================================================
   SCENE — each moment as a technical drawing you could build.

   THE PROJECTION. An axonometric, not a perspective and not a flat elevation.
   The old plate was an elevation with a perspective track, and the track was the
   one thing nobody could read: a junction seen end-on is two converging lines.
   The argument of every one of these moments is a topology — which line goes
   where, what is above what, who stands where the wheels arrive — and a plan
   seen from 30° above is the drawing that shows topology and volume at once.
   The camera turns only 16° off the long axis, so the line still runs left to
   right across the plate the way the 1967 diagram did. Every scene shares the
   camera, and on the wide plate the scale: a person is the same size in all six.

   Orthographic on purpose. Perspective would make the far end of the line small
   and the near end large; that is the camera telling you what matters. Here a
   person forty metres away is drawn exactly as large as one at your feet.

   WHAT CARRIES OVER from the white room, unchanged in meaning:
     · ink greys for everything, and one signal colour that belongs only to the
       hazard: the thing that will arrive, or in the ward the means that waits;
     · death is drawn, never faded: the figure's fill drops out and leaves its
       outline, present and empty and exactly where it stood, and one line is
       struck through the group's footing;
     · the bracket: in a means dilemma the one is drawn inside a drafting
       bracket — this body is a component of the mechanism;
     · the count, set beside each party in the interface face.

   WHAT IS NEW, per moment:
     switch      a ground-frame lever on the near side, tied to the points by a
                 throw rod; the spur leaves behind the main line. You stand at the
                 lever; it throws when you act.
     footbridge  a steel footbridge over the line, cut with a break line where
                 it runs toward you; the heavy man leans on the rail above the
                 track, you beside him. When you act he lies across the line at
                 the foot of the bridge, in front of the wheels.
     loop        the side line leaves at the points and comes back onto the main
                 line just before the five. A phantom line — the drafting
                 convention for the path a part would take — shows where it goes
                 if nothing stops it: round, and on into them. Here the loop
                 swings toward you and the lever stands behind the line, so the
                 man on the loop is always in front of the tram: wherever it
                 stops, he can be seen.
     ward        a ward in cutaway, at night: five beds, each with a monitor, a
                 stand and a chart, and someone in it lying in their own way; a
                 stranger asleep in a chair in the corridor. Nothing moves: the
                 signal colour is the instrument cart waiting at the door, your
                 hand on it. When the five die, the monitors go flat.
     beloved     the switch again, but the one is not a worker: no hard hat, a
                 long coat, an arm raised — the only person in the drawing who is
                 looking at you.
     passenger   a road, five people on the crossing, a pillar in the median.
                 The car is the hazard and you are in it, at the wheel. Traffic
                 keeps left: the car runs in the far lane with the median on its
                 right, and you sit on the right, so when it cuts right your
                 side of it is the side that meets the pillar.

   CONTRACT WITH THE ORCHESTRATOR (load-bearing; play.ts reads these):
     buildScene(id, mood, counts, aspect?)  aspect is the width/height of the
                    box the drawing goes into. Without it the drawing frames
                    itself to #scene, which is wrong for any other box (the
                    ending's plates): pass it whenever the box is not #scene.
     #sy-scene      data-approach  far -> decision point, played while you decide
                    data-stay      decision point -> the many
                    data-act       decision point -> the one
                    data-tscale    "from to" scale; 1 1 here — an orthographic
                                   drawing has no near and far
     #sy-trolley    the moving hazard, drawn about its own (0,0) contact point;
                    moved by CSS offset-path along the paths above
     #sy-trail      the covered line, pathLength=1
     data-still     set when the three paths are one point (the ward): there
                    is no line to cover, so the trail and the aim are not drawn
     #sy-world      the group play.ts may append into
     #sy-many, #sy-few, .call text   the parties and their counts
   and the states it sets: .dead-many / .dead-few on #sy-scene, data-aim on
   #sy-scene, and data-phase on #stage. The mechanism moves at the moment you
   choose ([data-phase=voices][data-aim=act]) and stays moved once the outcome
   lands (.dead-few), so the lever is thrown before the wheels take the spur.
     data-thrown="1" on #sy-scene throws it in any phase, with or without an
                    outcome class: the lever over, the man off the bridge, the
                    wheel turned. Remove it and the mechanism follows the
                    phase and the outcome class again. The ward has no
                    mechanism to throw; its act reads only from .dead-few.
   The endpoint of `approach` equals the start of `stay` and `act` exactly — the
   same rounded string — or the hazard visibly jumps at the moment of decision.

   FRAMING. The drawing fills whatever box #scene is. Each moment declares a
   stage (about 18 × 6.6 m of screen) that must always be visible: every party
   and its count, clear of the edge fade, and at least the front of the parked
   hazard. The viewBox is that stage widened or deepened to the plate's own
   aspect, so a wide plate (3.2:1) is bound by the stage's height and shows more
   line running off into the margins, and a tall one (16:10, 4:3) is bound by
   its width and shows more ground and paper above and below.
   ============================================================================ */
function buildScene(id, mood, counts, aspect){
  counts = counts || {};
  var MEANS = (mood === 'cool');            // the victim's body is the mechanism
  var N = Math.max(1, Math.min(7, counts.many != null ? +counts.many : 5));
  buildScene.n = (buildScene.n || 0) + 1;
  var UID = 'sy' + buildScene.n;            // url(#…) ids must be unique: the
                                            // ending draws all six at once

  /* Palette. Injected by the builder as C so CSS, this file and the library's
     editorial renderer all read the same values; the fallback keeps the module
     runnable on its own. */
  var K0 = (typeof C !== 'undefined') ? C : {};
  var K = {
    ink: K0.ink || '#1D1D1F', ink2: K0.ink2 || '#6E6E73', ink3: K0.ink3 || '#86868B',
    ink4: K0.ink4 || '#AEAEB2', paper: K0.paper || '#FFFFFF', paper3: K0.paper3 || '#F5F5F7',
    rule: K0.rule || '#D2D2D7', ruleSoft: K0.ruleSoft || '#E8E8ED',
    signal: K0.signal || '#D85A30', signalInk: K0.signalInk || '#993C1D'
  };

  /* =====================================================================
     CAMERA
     ===================================================================== */
  var DEG = Math.PI / 180;
  var AZ = 16 * DEG, EL = 30 * DEG;
  var CA = Math.cos(AZ), SA = Math.sin(AZ), SE = Math.sin(EL), CE = Math.cos(EL);
  var VX = SA * CE, VY = CA * CE, VZ = SE;  // unit vector toward the viewer
  var U = 54;                               // drawing units per metre. Chosen so
                                            // one unit is still ~0.8px on the
                                            // desktop plate, as it was before:
                                            // play.ts styles #sy-aim in units.
  var STW = 19, STH = 7.4;                  // the stage, in metres of screen

  function q(v){ return Math.round(v * 10) / 10; }
  function q3(v){ return Math.round(v * 1000) / 1000; }
  function P(x, y, z){ return [(x * CA - y * SA) * U, ((x * SA + y * CA) * SE - (z || 0) * CE) * U]; }
  function dep(x, y, z){ return x * VX + y * VY + (z || 0) * VZ; }
  function D(pts, open){
    var s = '';
    for (var i = 0; i < pts.length; i++) s += (i ? 'L' : 'M') + q(pts[i][0]) + ' ' + q(pts[i][1]);
    return open ? s : s + 'Z';
  }
  function pa(d, c){ return '<path' + (c ? ' class="' + c + '"' : '') + ' d="' + d + '"/>'; }
  function poly(pts, c){ return pa(D(pts), c); }
  function wline(pts3, c){
    return pa(D(pts3.map(function(p){ return P(p[0], p[1], p[2]); }), true), c);
  }
  function dots(pts3){
    var s = '';
    pts3.forEach(function(p){ var a = P(p[0], p[1], p[2]); s += 'M' + q(a[0]) + ' ' + q(a[1]) + 'h0'; });
    return s;
  }

  /* deterministic per scene, so a moment is drawn the same way every time */
  var seed = 7;
  for (var si = 0; si < String(id).length; si++) seed = (seed * 31 + String(id).charCodeAt(si)) | 0;
  function rnd(){
    seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /* =====================================================================
     SOLIDS. Filled in paper tones and painted back to front, so the nearer
     part hides the farther one. No see-through edges.
     ===================================================================== */
  function box(x0, y0, z0, x1, y1, z1, c){
    return '<g class="' + (c || 'bx') + '">' +
      poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], 'fy') +
      poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], 'fx') +
      poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], 'tp') + '</g>';
  }
  /* a box turned in plan: long axis u, half-length hl, half-width hw */
  function obox(cx, cy, ux, uy, hl, hw, z0, z1, c){
    var vx = -uy, vy = ux, k = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = [], s = '', i;
    for (i = 0; i < 4; i++) p.push([cx + ux * hl * k[i][0] + vx * hw * k[i][1], cy + uy * hl * k[i][0] + vy * hw * k[i][1]]);
    for (i = 0; i < 4; i++){
      var a = p[i], b = p[(i + 1) % 4], nx = b[1] - a[1], ny = a[0] - b[0], L = Math.sqrt(nx * nx + ny * ny) || 1;
      if ((nx * VX + ny * VY) / L > 0.001)
        s += poly([P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1)], (ny / L) > 0.6 ? 'fy' : 'fx');
    }
    s += poly(p.map(function(a){ return P(a[0], a[1], z1); }), 'tp');
    return '<g class="' + (c || 'bx') + '">' + s + '</g>';
  }
  /* a convex profile in (x,z), extruded along y from y0 to y1 */
  function prismY(prof, y0, y1, c){
    var s = '', n = prof.length, cx = 0, cz = 0, i;
    for (i = 0; i < n; i++){ cx += prof[i][0] / n; cz += prof[i][1] / n; }
    for (i = 0; i < n; i++){
      var a = prof[i], b = prof[(i + 1) % n], nx = b[1] - a[1], nz = a[0] - b[0];
      if (nx * ((a[0] + b[0]) / 2 - cx) + nz * ((a[1] + b[1]) / 2 - cz) < 0){ nx = -nx; nz = -nz; }
      var L = Math.sqrt(nx * nx + nz * nz) || 1; nx /= L; nz /= L;
      if (nx * VX + nz * VZ > 0.001)
        s += poly([P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y1, b[1]), P(a[0], y1, a[1])], nz > 0.55 ? 'tp' : 'fx');
    }
    s += poly(prof.map(function(p){ return P(p[0], y1, p[1]); }), 'fy');
    return '<g class="' + (c || 'bx') + '">' + s + '</g>';
  }
  /* a vertical cylinder */
  function cyl(cx, cy, r, z0, z1, c, ns){
    ns = ns || 14;
    var a0 = Math.atan2(-SA, CA), s = [], t = [], i, a;
    for (i = 0; i <= ns; i++){ a = a0 + Math.PI * i / ns; s.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a), z0)); }
    for (i = ns; i >= 0; i--){ a = a0 + Math.PI * i / ns; s.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a), z1)); }
    for (i = 0; i < 2 * ns; i++){ a = a0 + Math.PI * i / ns; t.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a), z1)); }
    return '<g class="' + (c || 'bx') + '">' + poly(s, 'fy') + poly(t, 'tp') + '</g>';
  }
  function ringOn(cx, cy, z, rx, ry, c, ns){
    ns = ns || 22; var p = [];
    for (var i = 0; i < ns; i++){ var a = i / ns * 2 * Math.PI; p.push(P(cx + rx * Math.cos(a), cy + ry * Math.sin(a), z)); }
    return poly(p, c);
  }
  /* discs standing in the x–z plane (wheels seen side-on) and y–z plane */
  function discXZ(cx, y, cz, r, c){
    var p = []; for (var i = 0; i < 22; i++){ var a = i / 22 * 2 * Math.PI; p.push(P(cx + r * Math.cos(a), y, cz + r * Math.sin(a))); }
    return poly(p, c);
  }
  /* a wheel standing in the x–z plane, steered th radians about the upright */
  function discSteer(cx, y, cz, r, th, c){
    var p = [], ct = Math.cos(th), st = Math.sin(th);
    for (var i = 0; i < 22; i++){ var a = i / 22 * 2 * Math.PI; p.push(P(cx + r * Math.cos(a) * ct, y + r * Math.cos(a) * st, cz + r * Math.sin(a))); }
    return poly(p, c);
  }
  function discYZ(x, cy, cz, r, c){
    var p = []; for (var i = 0; i < 22; i++){ var a = i / 22 * 2 * Math.PI; p.push(P(x, cy + r * Math.cos(a), cz + r * Math.sin(a))); }
    return poly(p, c);
  }
  /* local drawing planes: (u,v) in metres with v pointing down */
  function mXZ(x, y, z){ var o = P(x, y, z); return 'matrix(' + q3(CA * U) + ' ' + q3(SA * SE * U) + ' 0 ' + q3(CE * U) + ' ' + q(o[0]) + ' ' + q(o[1]) + ')'; }

  /* =====================================================================
     PEOPLE. The library's rule holds — head and shoulders, never a face — but
     a person is now a figure with a posture, built from capsules in a local
     frame 100 units tall and set upright in the drawing. Every figure is
     painted twice: an outer pass a hair larger and an inner pass on top. Alive,
     both are ink and read as one silhouette; dead, the outer turns grey and the
     inner turns paper, and what is left is the outline of the whole figure —
     empty, and exactly where it stood.
     ===================================================================== */
  var FS = 1.78 * CE * U / 100;             // local unit -> drawing units
  function up(a){ return [Math.sin(a * DEG), -Math.cos(a * DEG)]; }
  function dn(a){ return [Math.sin(a * DEG), Math.cos(a * DEG)]; }
  function mv(p, v, l){ return [p[0] + v[0] * l, p[1] + v[1] * l]; }
  function qp(p){ return q(p[0]) + ' ' + q(p[1]); }
  function cap(a, b, ra, rb){
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1e-6, nx = -dy / l, ny = dx / l;
    return 'M' + qp([a[0] + nx * ra, a[1] + ny * ra]) + 'L' + qp([b[0] + nx * rb, b[1] + ny * rb]) +
      'A' + q(rb) + ' ' + q(rb) + ' 0 0 0 ' + qp([b[0] - nx * rb, b[1] - ny * rb]) +
      'L' + qp([a[0] - nx * ra, a[1] - ny * ra]) +
      'A' + q(ra) + ' ' + q(ra) + ' 0 0 0 ' + qp([a[0] + nx * ra, a[1] + ny * ra]) + 'Z';
  }
  /* the edge of a sleeve or a trouser leg: down one side, round the end and up
     the other, open where it joins the body and with no line across the joint */
  function limb(a, b, c, ra, rb, rc){
    function nrm(p, t){ var x = t[0] - p[0], y = t[1] - p[1], l = Math.sqrt(x * x + y * y) || 1; return [-y / l, x / l]; }
    var n1 = nrm(a, b), n2 = nrm(b, c), m = [n1[0] + n2[0], n1[1] + n2[1]], ml = Math.sqrt(m[0] * m[0] + m[1] * m[1]) || 1;
    var k = Math.min(1.5, 2 / ml); m = [m[0] / ml * k, m[1] / ml * k];
    function side(g){ return [[a[0] + n1[0] * ra * g, a[1] + n1[1] * ra * g], [b[0] + m[0] * rb * g, b[1] + m[1] * rb * g], [c[0] + n2[0] * rc * g, c[1] + n2[1] * rc * g]]; }
    var A = side(1), B = side(-1);
    function run(q0, q1, q2){ var u = [q1[0] + (q0[0] - q1[0]) * 0.2, q1[1] + (q0[1] - q1[1]) * 0.2], v = [q1[0] + (q2[0] - q1[0]) * 0.2, q1[1] + (q2[1] - q1[1]) * 0.2]; return 'L' + qp(u) + 'Q' + qp(q1) + ' ' + qp(v) + 'L' + qp(q2); }
    return 'M' + qp(A[0]) + run(A[0], A[1], A[2]) + 'A' + q(rc) + ' ' + q(rc) + ' 0 0 0 ' + qp(B[2]) + run(B[2], B[1], B[0]);
  }
  function circ(c, r){
    return 'M' + qp([c[0] - r, c[1]]) + 'A' + q(r) + ' ' + q(r) + ' 0 1 0 ' + qp([c[0] + r, c[1]]) +
      'A' + q(r) + ' ' + q(r) + ' 0 1 0 ' + qp([c[0] - r, c[1]]) + 'Z';
  }
  function ik(S, T, l1, l2, bend){
    var dx = T[0] - S[0], dy = T[1] - S[1], d = Math.sqrt(dx * dx + dy * dy);
    d = Math.max(0.5, Math.min(d, l1 + l2 - 0.2));
    var a = Math.atan2(dy, dx), A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    var e = [S[0] + l1 * Math.cos(a + bend * A), S[1] + l1 * Math.sin(a + bend * A)];
    return { e: e, w: [S[0] + d * Math.cos(a), S[1] + d * Math.sin(a)] };
  }

  /* A figure in profile, facing +x. Angles in degrees: limbs measured from
     straight down, torso and head from straight up; positive leans forward.
     Arms may instead give a target {to:[x,y]} in the grounded local frame. */
  function profile(o){
    var lean = o.lean || 0;
    var legs = (o.legs || [[-3, -1], [4, 1]]).map(function(g){
      var k = mv([0, 0], dn(g[0]), 24), a = mv(k, dn(g[1]), 23), fa = (g[2] || 0) * DEG;
      return { k: k, a: a, t: [a[0] + 7 * Math.cos(fa), a[1] + 7 * Math.sin(fa)] };
    });
    var lo = -1e9;
    legs.forEach(function(l){ lo = Math.max(lo, l.a[1] + 2.6, l.t[1] + 2.2, o.kneel ? l.k[1] + 4.2 : -1e9); });
    var dy = -lo;
    legs.forEach(function(l){ l.k[1] += dy; l.a[1] += dy; l.t[1] += dy; });
    var H = [0, dy], u = up(lean), f = [Math.cos(lean * DEG), Math.sin(lean * DEG)];
    var th = lean + (o.head || 0), hu = up(th), hf = [Math.cos(th * DEG), Math.sin(th * DEG)];
    var S = mv(H, u, 26.5), N0 = mv(H, u, 28.5), Hc = mv(N0, hu, 12.5);
    var R = o.heavy ? 1.18 : 1;
    var arms = (o.arms || [[-6, -2], [5, 8]]).map(function(g){
      if (g.to) return ik(S, g.to, 16 * R, 14.5 * R, g.bend || 1);
      var e = mv(S, dn(g[0]), 16), w = mv(e, dn(g[1]), 14.5);
      return { e: e, w: w };
    });
    return { H: H, S: S, N0: N0, Hc: Hc, u: u, f: f, hu: hu, hf: hf, legs: legs, arms: arms };
  }
  function profileParts(k, o){
    var out = [], R = o.heavy ? 1.18 : 1, T = o.heavy ? 1.45 : 1;
    function add(d, det){ out.push({ d: d, det: !!det }); }
    function seam(d){ out.push({ d: d, det: true, c: 'fs' }); }
    function arm(a){ add(cap(k.S, a.e, 3.3 * R, 2.8 * R)); add(cap(a.e, a.w, 2.8 * R, 2.1 * R)); add(circ(a.w, 2.5 * R)); }
    function leg(l){ add(cap(k.H, l.k, 5.5 * R, 4.2 * R)); add(cap(l.k, l.a, 4.1 * R, 2.8 * R)); add(cap([l.a[0] - 1.2, l.a[1]], l.t, 2.7, 2.2)); }
    arm(k.arms[0]); leg(k.legs[0]);
    if (o.coat){
      var hem = mv(k.H, k.u, -21);
      add(D([mv(k.S, k.f, -7.6), mv(k.S, k.f, 7.0), mv(hem, k.f, 9.4), mv(hem, k.f, -10.6)]));
    }
    add(cap(k.H, mv(k.H, k.u, 20), 6.4 * T, 7.6 * (o.heavy ? 1.25 : 1)));
    add(cap(mv(k.S, k.u, -3), mv(k.N0, k.u, 2.4), 6.8 * R, 3.2 * R));       // the slope of the shoulders
    if (o.heavy) add(circ(mv(mv(k.H, k.u, 10), k.f, 5.5), 10.8));
    if (o.vest){
      [8.5, 15.5].forEach(function(t){
        var p = mv(k.H, k.u, t);
        add('M' + qp(mv(p, k.f, -6.5 * T)) + 'L' + qp(mv(p, k.f, 7.0 * T)), true);
      });
    }
    if (o.tool) toolParts(k, o.tool).forEach(function(d){ add(d); });
    add(cap(k.N0, mv(k.N0, k.hu, 7), 3.0 * R, 2.7 * R));
    add(circ(k.Hc, 6.7));
    var bc = mv(k.Hc, k.hu, 1.2);
    if (o.hat === 'hard'){
      add('M' + qp(mv(bc, k.hf, -7.6)) + 'A7.6 7.6 0 0 1 ' + qp(mv(bc, k.hf, 7.6)) + 'Z');
      add(cap(mv(bc, k.hf, -8.8), mv(bc, k.hf, 11.2), 1.3, 1.1));
    } else if (o.hat === 'cap'){
      add('M' + qp(mv(bc, k.hf, -7.2)) + 'A7.6 6.2 0 0 1 ' + qp(mv(bc, k.hf, 7.0)) + 'Z');
      add(cap(mv(bc, k.hf, -5), mv(bc, k.hf, 10.6), 1.5, 1.0));
    } else if (o.hat === 'hair'){
      add(circ(mv(k.Hc, k.hf, -0.9), 7.3));
      add(cap(mv(k.Hc, k.hf, -3.4), mv(mv(k.Hc, k.hf, -4.6), k.hu, -13.5), 5.4, 4.4));
    }
    var L = k.legs[1], A = k.arms[1];
    leg(L);
    if (o.coat){
      seam('M' + qp(mv(mv(k.S, k.u, 0), k.f, 5.2)) + 'L' + qp(mv(mv(k.H, k.u, -20.6), k.f, 6)));                       // where it closes
      seam('M' + qp(mv(mv(k.H, k.u, 0), k.f, 1)) + 'L' + qp(mv(mv(k.H, k.u, -1), k.f, -5)));                            // a pocket
      seam('M' + qp(mv(mv(k.N0, k.u, 1), k.f, 3)) + 'L' + qp(mv(mv(k.S, k.u, -6), k.f, 5.4)));                          // a lapel
      seam('M' + qp(mv(mv(k.H, k.u, -20.6), k.f, 9)) + 'L' + qp(mv(mv(k.H, k.u, -20.6), k.f, -10)));                      // the hem
    } else seam(limb(mv(k.H, [0, 1], 6), L.k, L.a, 4.9 * R, 3.7 * R, 2.3 * R));
    arm(A); seam(limb(k.S, A.e, A.w, 2.8 * R, 2.4 * R, 1.7 * R));
    return out;
  }
  function toolParts(k, kind){
    var w0 = k.arms[0].w, w1 = k.arms[1].w, out = [];
    var vx = w1[0] - w0[0], vy = w1[1] - w0[1], vl = Math.sqrt(vx * vx + vy * vy) || 1;
    vx /= vl; vy /= vl;
    var nx = -vy, ny = vx;
    if (kind === 'shovel' || kind === 'sledge'){
      var gy = kind === 'shovel' ? -3 : -4.6;
      var t = vy > 0.05 ? (gy - w1[1]) / vy : 30;
      var e = [w1[0] + vx * t, w1[1] + vy * t], top = [w0[0] - vx * 6, w0[1] - vy * 6];
      out.push(cap(top, e, 1.15, 1.15));
      if (kind === 'shovel'){
        out.push(D([[e[0] + nx * 3.4, e[1] + ny * 3.4], [e[0] + vx * 9 + nx * 2.6, e[1] + vy * 9 + ny * 2.6],
                    [e[0] + vx * 9.6 - nx * 2.6, e[1] + vy * 9.6 - ny * 2.6], [e[0] - nx * 3.4, e[1] - ny * 3.4]]));
        out.push(cap([top[0] - nx * 2.6, top[1] - ny * 2.6], [top[0] + nx * 2.6, top[1] + ny * 2.6], 1.1, 1.1));
      } else {
        out.push(cap([e[0] - nx * 5.2, e[1] - ny * 5.2], [e[0] + nx * 5.2, e[1] + ny * 5.2], 2.8, 2.8));
      }
    } else if (kind === 'bar'){
      out.push(cap([w1[0] - 0.6, w1[1] - 9], [w1[0] + 1.8, -1.2], 1.0, 1.0));
    } else if (kind === 'wrench'){
      var e2 = mv(w1, [0.55, 0.83], 10);
      out.push(cap(w1, e2, 1.2, 1.1));
      out.push(circ(e2, 2.4));
    } else if (kind === 'gauge'){
      out.push(cap([w0[0] - 4, w0[1] + 1.5], [w1[0] + 6, w1[1] + 1.5], 1.0, 1.0));
    }
    return out;
  }

  /* A figure seen from the front (or the back — a silhouette cannot tell). */
  function frontParts(o){
    var out = [];
    function add(d){ out.push({ d: d, det: false }); }
    function seam(d){ out.push({ d: d, det: true, c: 'fs' }); }
    if (o.sit){
      // asleep in a chair: legs out, ankles crossed, arms folded, the head gone over
      add('M-9.6 -30L-11.6 -12.5L-5.6 -11.6L-3 -24L3.4 -24L6.6 -11.4L12.6 -12.6L10.4 -30Z');                       // the coat, fallen open over the seat
      add(cap([-5, -27], [-6.4, -21], 5.6, 4.9)); add(cap([5, -27], [6.4, -21], 5.6, 4.9));
      add(cap([-6.4, -21], [2.6, -3.4], 4.1, 2.7)); add(cap([2.6, -3.6], [5.4, -1], 2.7, 2.3));
      add(cap([6.4, -21], [-3.2, -2.2], 4.1, 2.7)); add(cap([-3.2, -2.4], [-6.4, 0.4], 2.7, 2.3));
      seam('M10 -19.4L0 -1.6M3 -23L-3.4 -10.4');
      add('M-9 -25C-9.6 -36 -11.6 -45 -11 -50.4C-10.2 -54 -5.6 -56.4 0.8 -56.6C7.4 -56.6 11.4 -53.6 12.4 -50.2C13 -45 10.8 -36 9.8 -25C9 -22.4 -8.2 -22.4 -9 -25Z');
      add(cap([-9.8, -49.6], [-12.4, -38], 3.7, 3.3)); add(cap([11, -49.6], [13, -38], 3.7, 3.3));
      add(cap([-12, -37.4], [6.6, -41], 3.3, 2.8)); add(cap([12.6, -37.4], [-6, -36.4], 3.3, 2.8));
      seam('M12.8 -40.6L-5.8 -38.9M-8.6 -36.2C-8.4 -34 -7 -33.6 -6 -33.8L11 -34.4'); seam('M-10.6 -41.4L5.8 -44.2'); seam('M-7.4 -47L-9.4 -40.6M8.6 -47L10 -41');
      seam('M-3.4 -55.4L1.4 -46.6L6 -55.2M1.4 -46.6L1.4 -44');
      add(cap([1.8, -55], [4, -59.6], 3.3, 2.9));
      add(circ([6, -62.6], 6.7)); add(cap([3.6, -66.6], [9.6, -66], 3.7, 3.4));                                     // hair, seen from above
      seam('M-0.6 -64.6C2.4 -61.8 8 -61.6 12.6 -63.4');
      return out;
    }
    var st = o.step || 0;           // which leg is lifted: -1, 0, 1
    [-1, 1].forEach(function(s){
      var lift = (s === st) ? 1 : 0;
      add(cap([s * 4.6, -51], [s * 5.4, -27.5 - lift * 1.5], 5.5, 4.2));
      add(cap([s * 5.4, -27.5 - lift * 1.5], [s * 5.9, -4 - lift * 4.5], 4.1, 2.8));
      add(cap([s * 5.9, -4.2 - lift * 4.5], [s * 6.6, -1.9 - lift * 4.2], 2.7, 2.3));
    });
    add('M-3 -83.6C-7 -81.6 -11 -81 -11.8 -76.4C-12 -75 -11.9 -74.4 -11.8 -74L-9 -52C-8.8 -47.6 -7.2 -45.6 -4 -45.6L4 -45.6C7.2 -45.6 8.8 -47.6 9 -52L11.8 -74C11.9 -74.4 12 -75 11.8 -76.4C11 -81 7 -81.6 3 -83.6Z');
    if (o.skirt){ add('M-8.8 -56L-12.4 -27.5C-6 -25.6 6 -25.6 12.4 -27.5L8.8 -56Z'); seam('M-3 -46L-4.4 -27.4M3.4 -46L5 -27.4'); }
    else seam('M-8.6 -49.4C-4 -48 4 -48 8.6 -49.4');
    seam('M-3.4 -82.4L0 -74.6L3.4 -82.4M0 -74.6L0 -49.4');
    if (o.bag){ add(D([[8.6, -47], [18, -47], [18, -34], [8.6, -34]])); seam('M9.6 -43.6L17 -43.6'); }
    if (o.pack) add('M-9.4 -79L-12.6 -76L-12.6 -58L-9 -56Z'), add('M9.4 -79L12.6 -76L12.6 -58L9 -56Z'), seam('M-6 -80L-6.4 -60M6 -80L6.4 -60');
    var armL = o.arms === 'phone' ? [[-10.6, -76], [-12.8, -61], [-3.8, -63.5]] : [[-10.6, -76], [-12.6, -61], [-13, -46]];
    var armR = o.arms === 'phone' ? [[10.6, -76], [12.8, -61], [3.8, -63.8]] : [[10.6, -76], [12.6, -61], [12.8, -46.5]];
    if (o.armL) armL = o.armL;
    if (o.armR) armR = o.armR;
    [armL, armR].forEach(function(a){
      add(cap(a[0], a[1], 3.4, 2.9)); add(cap(a[1], a[2], 2.9, 2.1)); add(circ(a[2], 2.5));
      seam(limb(a[0], a[1], a[2], 2.9, 2.5, 1.8));
    });
    if (o.arms === 'phone') out.push({ d: D([[-2.6, -69.4], [2.6, -69.4], [2.6, -61], [-2.6, -61]]), det: true, c: 'fl' });
    var bow = o.bow || 0, hr = o.child ? 8.8 : 6.7, hx = bow * 0.15, hy = -92.5 + bow;
    add(cap([0, -80], [0, -85 + bow * 0.4], 3.2, 2.8));
    add(circ([hx, hy], hr));
    if (o.hair){ add(cap([hx, hy - 1], [hx, hy + 5], 8.2, 7)); seam('M' + q(hx - 5.4) + ' ' + q(hy + 1) + 'C' + q(hx - 3) + ' ' + q(hy - 3.6) + ' ' + q(hx + 3) + ' ' + q(hy - 3.6) + ' ' + q(hx + 5.4) + ' ' + q(hy + 1)); }
    if (o.hat){ add(cap([hx - 10, hy - 1.6], [hx + 10, hy - 1.6], 1.5, 1.5)); add('M' + q(hx - 6.8) + ' ' + q(hy - 2) + 'L' + q(hx - 6) + ' ' + q(hy - 10) + 'L' + q(hx + 6) + ' ' + q(hy - 10) + 'L' + q(hx + 6.8) + ' ' + q(hy - 2) + 'Z'); seam('M' + q(hx - 6.6) + ' ' + q(hy - 4) + 'L' + q(hx + 6.6) + ' ' + q(hy - 4)); }
    return out;
  }

  function sprite(parts, tx, ty, sx, sy, cls, rot){
    var o = '', i = '';
    parts.forEach(function(p){
      if (!p.det) o += '<path d="' + p.d + '"/>';
      i += p.det ? '<path class="fd' + (p.c ? ' ' + p.c : '') + '" d="' + p.d + '"/>' : '<path d="' + p.d + '"/>';
    });
    return '<g class="fig' + (cls ? ' ' + cls : '') + '" transform="translate(' + q(tx) + ' ' + q(ty) + ')' +
      (rot ? ' rotate(' + rot + ')' : '') + ' scale(' + q3(sx) + ' ' + q3(sy) + ')">' +
      '<g class="fo">' + o + '</g><g class="fi">' + i + '</g></g>';
  }
  /* a person standing at world (x,y,z); o.face −1 faces −x; o.h scales */
  function person(x, y, z, parts, o){
    o = o || {};
    var p = P(x, y, z), s = FS * (o.h || 1);
    return (o.shadow === false ? '' : ringOn(x, y, z, 0.36 * (o.wide || 1), 0.22, 'shd')) +
      sprite(parts, p[0], p[1], s * (o.face || 1), s, o.cls, o.rot);
  }
  /* a target in a figure's grounded local frame, from world coordinates */
  function local(fx, fy, fz, tx, ty, tz, face, h){
    var a = P(fx, fy, fz), b = P(tx, ty, tz), s = FS * (h || 1);
    return [(b[0] - a[0]) / s * (face || 1), (b[1] - a[1]) / s];
  }
  /* the screen box a standing figure occupies, for brackets and strikes */
  function figBox(x, y, z, h, w){
    var p = P(x, y, z), s = FS * (h || 1);
    return [p[0] - (w || 15) * s, p[1] - 101 * s, p[0] + (w || 15) * s, p[1] + 2];
  }

  /* =====================================================================
     NOTATION
     ===================================================================== */
  function strike(a, b){
    return '<path class="strike" pathLength="1" d="M' + qp(a) + 'L' + qp(b) + '"/>';
  }
  function bracket(b, pad){
    pad = pad || 8;
    var x0 = b[0] - pad, y0 = b[1] - pad, x1 = b[2] + pad, y1 = b[3] + pad * 0.6, a = 9;
    return '<g class="brk"><path d="M' + q(x0 + a) + ' ' + q(y0) + 'H' + q(x0) + 'V' + q(y1) + 'H' + q(x0 + a) + '"/>' +
      '<path d="M' + q(x1 - a) + ' ' + q(y0) + 'H' + q(x1) + 'V' + q(y1) + 'H' + q(x1 - a) + '"/></g>';
  }
  /* the count, set beside the party in the interface face */
  function count(p, n, anchor){
    return '<g class="call"><text x="' + q(p[0]) + '" y="' + q(p[1]) + '" text-anchor="' + (anchor || 'start') + '">' + n + '</text></g>';
  }

  /* =====================================================================
     TRACK. Ballast bed with a stippled top, timber sleepers, rails with a lit
     head and a shaded web, a fastening at every crossing.
     ===================================================================== */
  var BT = 1.45, BB = 2.15, BZ = 0.24, TZ = 0.38, RZ = 0.54, G = 0.72;
  var TL = 2.3, TF = TL + 0.12, GAP = 0.5;   // tram half-length, centre->buffer, stop short by
  function fnPts(f, x0, x1, step){ var p = []; for (var x = x0; x <= x1 + 1e-9; x += step) p.push([x, f(x)]); return p; }
  function frames(pts){
    var acc = 0;
    return pts.map(function(p, i){
      if (i) acc += Math.sqrt(Math.pow(p[0] - pts[i - 1][0], 2) + Math.pow(p[1] - pts[i - 1][1], 2));
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var tx = b[0] - a[0], ty = b[1] - a[1], l = Math.sqrt(tx * tx + ty * ty) || 1;
      return { x: p[0], y: p[1], s: acc, tx: tx / l, ty: ty / l, nx: -ty / l, ny: tx / l };
    });
  }
  function off(T, o, z){ return T.map(function(f){ return P(f.x + f.nx * o, f.y + f.ny * o, z); }); }
  function bedOf(T){
    var top = off(T, -BT, BZ).concat(off(T, BT, BZ).reverse());
    var slope = off(T, BT, BZ).concat(off(T, BB, 0).reverse());
    var st = '';
    for (var i = 0; i < T.length; i++){
      if (rnd() < 0.62){
        var o = (rnd() * 2 - 1) * (BT - 0.12), f = T[i], p = P(f.x + f.nx * o + (rnd() - 0.5) * 0.2, f.y + f.ny * o, BZ);
        st += 'M' + q(p[0]) + ' ' + q(p[1]) + 'h0';
      }
    }
    return poly(slope, 'bed-s') + poly(top, 'bed-t') + (st ? pa(st, 'grv') : '');
  }
  function tiesOf(T, ext, skip){
    var s = '', cl = [], next = (T[0].s || 0) + 0.25;
    for (var i = 0; i < T.length; i++){
      var f = T[i];
      if (f.s < next) continue;
      next = f.s + 0.6;
      if (skip && skip(f)) continue;
      var e = ext ? ext(f) : [-1.3, 1.3], c = (e[0] + e[1]) / 2;
      s += obox(f.x + f.nx * c, f.y + f.ny * c, f.nx, f.ny, (e[1] - e[0]) / 2, 0.12, BZ, TZ, 'tie');
      cl.push([f.x - f.nx * (G + 0.1), f.y - f.ny * (G + 0.1), TZ], [f.x + f.nx * (G + 0.1), f.y + f.ny * (G + 0.1), TZ],
              [f.x - f.nx * (G - 0.1), f.y - f.ny * (G - 0.1), TZ], [f.x + f.nx * (G - 0.1), f.y + f.ny * (G - 0.1), TZ]);
    }
    return s + pa(dots(cl), 'clip');
  }
  function railsOf(T){
    var s = '';
    [-G, G].forEach(function(o){
      s += poly(off(T, o + 0.036, RZ).concat(off(T, o + 0.036, TZ).reverse()), 'rail-s') +
        pa(D(off(T, o, RZ), true), 'rail-t');
    });
    return s;
  }
  function pathOf(pts, z){ return D(pts.map(function(p){ return P(p[0], p[1], z); }), true); }

  /* =====================================================================
     THE HAZARDS. The only coloured things in the system. Each is drawn about
     its own (0,0) contact point with no transform of its own: the
     orchestrator owns its position.
     ===================================================================== */
  /* the tram: 4.6 m over the body, two bogies, a cab window at the leading
     end. TF is the distance from its centre to the face of the buffer beam,
     which every stopping point is measured from. */
  function tram(){
    var L = TL, W = 1.1, s = '', rv = [], i;
    [-1.45, 1.45].forEach(function(b){
      s += discXZ(b - 0.45, -G, 0.34, 0.34, 'whl') + discXZ(b + 0.45, -G, 0.34, 0.34, 'whl');
    });
    s += box(-L + 0.3, -0.55, 0.24, L - 0.3, 0.55, 0.64, 'tro-u');
    [-1.45, 1.45].forEach(function(b){
      s += box(b - 0.72, G - 0.04, 0.3, b + 0.72, G + 0.06, 0.5, 'tro-u');
      s += discXZ(b - 0.45, G + 0.06, 0.34, 0.34, 'whl') + discXZ(b + 0.45, G + 0.06, 0.34, 0.34, 'whl');
      s += discXZ(b - 0.45, G + 0.06, 0.34, 0.085, 'hub') + discXZ(b + 0.45, G + 0.06, 0.34, 0.085, 'hub');
    });
    s += box(-L, -W, 0.62, L, W, 2.42, 'tro');
    s += box(-L + 0.12, -W + 0.12, 2.42, L - 0.12, W - 0.12, 2.56, 'tro-r');
    // the roof: boards along it, vents, and the pole that takes the current
    [-0.62, 0.62].forEach(function(y){ s += wline([[-L + 0.2, y, 2.56], [L - 0.2, y, 2.56]], 'trim'); });
    [-1.72, 1.52].forEach(function(x){ s += box(x - 0.16, -0.2, 2.56, x + 0.16, 0.2, 2.64, 'tro-r'); });
    s += box(-0.7, -0.3, 2.56, 0.7, 0.3, 2.66, 'tro-r');
    for (i = -2; i < 3; i++) s += wline([[i * 0.24, -0.22, 2.66], [i * 0.24, 0.22, 2.66]], 'trim');
    s += box(-0.12, -0.12, 2.66, 0.12, 0.12, 2.76, 'tro-u') + wline([[0, 0, 2.76], [-2.0, 0, 3.12]], 'pole') + box(-2.08, -0.04, 3.08, -1.96, 0.04, 3.18, 'tro-u');
    for (i = 0; i < 5; i++){
      var x0 = -L + 0.2 + i * 0.64;
      s += poly([P(x0, W, 1.5), P(x0 + 0.52, W, 1.5), P(x0 + 0.52, W, 2.18), P(x0, W, 2.18)], 'win');
      // a top light, and past the glass the back of an empty seat
      s += wline([[x0, W, 2.0], [x0 + 0.52, W, 2.0]], 'trim');
      s += poly([P(x0 + 0.1, W, 1.5), P(x0 + 0.42, W, 1.5), P(x0 + 0.42, W, 1.66), P(x0 + 0.38, W, 1.7), P(x0 + 0.14, W, 1.7), P(x0 + 0.1, W, 1.66)], 'seat');
      s += poly([P(x0 + 0.04, W, 0.86), P(x0 + 0.48, W, 0.86), P(x0 + 0.48, W, 1.24), P(x0 + 0.04, W, 1.24)], 'trim');
    }
    s += poly([P(L - 0.86, W, 0.72), P(L - 0.2, W, 0.72), P(L - 0.2, W, 2.18), P(L - 0.86, W, 2.18)], 'trim');
    s += wline([[L - 0.53, W, 0.72], [L - 0.53, W, 2.18]], 'trim');
    [[-0.8, -0.58], [-0.48, -0.26]].forEach(function(d){ s += poly([P(L + d[0], W, 1.42), P(L + d[1], W, 1.42), P(L + d[1], W, 2.08), P(L + d[0], W, 2.08)], 'win'); });
    s += wline([[L - 0.93, W, 1.0], [L - 0.93, W, 1.7]], 'grab') + wline([[L - 0.12, W, 1.0], [L - 0.12, W, 1.7]], 'grab');
    s += box(L - 0.86, W, 0.44, L - 0.2, W + 0.16, 0.5, 'tro-u');                                  // the step
    s += wline([[-L, W, 1.34], [L, W, 1.34], [L, -W, 1.34]], 'trim');
    s += wline([[-L, W, 2.3], [L, W, 2.3]], 'trim');
    s += poly([P(L, -0.82, 1.5), P(L, 0.82, 1.5), P(L, 0.82, 2.24), P(L, -0.82, 2.24)], 'win');
    s += wline([[L, 0, 1.5], [L, 0, 2.24]], 'trim');
    s += wline([[L + 0.01, 0.42, 1.5], [L + 0.01, 0.2, 1.92]], 'grab') + wline([[L + 0.01, -0.4, 1.5], [L + 0.01, -0.62, 1.92]], 'grab');
    s += poly([P(L, -0.5, 1.08), P(L, 0.5, 1.08), P(L, 0.5, 1.3), P(L, -0.5, 1.3)], 'trim');
    s += discYZ(L, 0.66, 0.98, 0.12, 'lamp') + discYZ(L, -0.66, 0.98, 0.12, 'lamp');
    s += box(L, -0.98, 0.62, L + 0.12, 0.98, 0.84, 'tro-u');
    s += box(L + 0.12, -0.09, 0.66, L + 0.24, 0.09, 0.8, 'tro-u');                                  // the coupling
    [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7].forEach(function(y){ s += wline([[L + 0.1, y, 0.62], [L + 0.04, y, 0.36]], 'grab'); });
    s += wline([[L + 0.04, -0.78, 0.36], [L + 0.04, 0.78, 0.36]], 'grab');
    for (i = 0; i < 18; i++) rv.push([-L + 0.15 + i * 0.25, W, 0.74]);
    s += pa(dots(rv), 'rivet');
    return '<g id="sy-trolley" class="hz">' + s + '</g>';
  }
  /* the ward's instruments: a two-shelf cart on casters. Laid out on top, on a
     folded cloth, what is needed; below, the box that keeps things cold */
  function cartArt(){
    var s = '', X = 0.5, Y = 0.3;
    function castor(c){ return discXZ(c[0], c[1], 0.07, 0.07, 'whl') + discXZ(c[0], c[1] + 0.005, 0.07, 0.028, 'hub'); }
    [[-X + 0.06, -Y + 0.05], [X - 0.06, -Y + 0.05]].forEach(function(c){ s += castor(c); });
    [[-X, -Y], [X - 0.04, -Y]].forEach(function(c){ s += box(c[0], c[1], 0.12, c[0] + 0.04, c[1] + 0.04, 0.9, 'tro-u'); });
    s += box(-X, -Y, 0.18, X, Y, 0.22, 'tro');
    // the cold box: a lid, a seam, a handle
    s += box(-0.34, -0.2, 0.22, 0.3, 0.2, 0.5, 'tro-r') + box(-0.36, -0.22, 0.5, 0.32, 0.22, 0.57, 'tro');
    s += wline([[-0.16, 0.2, 0.42], [-0.16, 0.2, 0.34], [0.12, 0.2, 0.34], [0.12, 0.2, 0.42]], 'trim');
    [[-X + 0.06, Y - 0.05], [X - 0.06, Y - 0.05]].forEach(function(c){ s += castor(c); });
    s += box(-X, -Y, 0.86, X, Y, 0.9, 'tro');
    // the cloth hangs over the near edge
    s += poly([P(-0.42, -0.24, 0.905), P(0.34, -0.24, 0.905), P(0.34, Y, 0.905), P(-0.42, Y, 0.905)], 'win');
    s += poly([P(-0.42, Y + 0.005, 0.905), P(0.34, Y + 0.005, 0.905), P(0.34, Y + 0.005, 0.74), P(-0.42, Y + 0.005, 0.74)], 'win');
    [-0.3, -0.2, -0.1, 0.0].forEach(function(x, k){
      s += wline([[x, -0.12, 0.91], [x + 0.02, 0.2 - (k % 2) * 0.05, 0.91]], 'tl');
      s += k % 2 ? wline([[x - 0.025, -0.15, 0.91], [x, -0.1, 0.91], [x + 0.025, -0.15, 0.91]], 'tl') : pa(dots([[x, -0.14, 0.91]]), 'rivet');
    });
    s += ringOn(0.2, 0.06, 0.93, 0.1, 0.15, 'dish') + ringOn(0.2, 0.06, 0.93, 0.065, 0.11, 'dish');
    s += cyl(0.42, -0.16, 0.05, 0.9, 1.1, 'tro-r', 8) + cyl(0.42, -0.16, 0.025, 1.1, 1.15, 'tro-u', 6);
    [[-X, Y - 0.04], [X - 0.04, Y - 0.04]].forEach(function(c){ s += box(c[0], c[1], 0.12, c[0] + 0.04, c[1] + 0.04, 0.86, 'tro-u'); });
    s += box(-X - 0.05, -0.24, 0.9, -X, -0.2, 1.08, 'tro-u') + box(-X - 0.05, 0.2, 0.9, -X, 0.24, 1.08, 'tro-u');
    s += box(-X - 0.07, -0.26, 1.06, -X - 0.01, 0.26, 1.11, 'tro');
    return '<g id="sy-trolley" class="hz">' + ringOn(0, 0, 0, 0.66, 0.36, 'shd') + s + '</g>';
  }
  /* the car, and you in it */
  function carArt(driver, rider){
    var s = '', clipId = UID + '-glass';
    var W = 0.88, lower = [[-2.12, 0.3], [2.12, 0.3], [2.18, 0.6], [2.04, 0.84], [1.0, 0.96], [-1.96, 0.98], [-2.14, 0.8]];
    var cab = [[-1.78, 0.96], [1.0, 0.96], [0.36, 1.43], [-1.42, 1.45]];
    s += discXZ(-1.35, -W + 0.02, 0.32, 0.32, 'whl') + discXZ(1.35, -W + 0.02, 0.32, 0.32, 'whl');
    s += prismY(lower, -W, W, 'tro');
    s += prismY(cab, -W + 0.08, W - 0.08, 'tro-r');
    // side glass, split by the B-pillar, and the driver seen through it
    var yW = W - 0.08;
    var g1 = [P(-0.3, yW, 0.99), P(0.88, yW, 0.99), P(0.33, yW, 1.39), P(-0.3, yW, 1.4)];
    var g2 = [P(-1.62, yW, 0.99), P(-0.44, yW, 0.99), P(-0.44, yW, 1.4), P(-1.34, yW, 1.4)];
    var ws = [P(1.0, -W + 0.16, 0.98), P(1.0, W - 0.16, 0.98), P(0.38, W - 0.16, 1.4), P(0.38, -W + 0.16, 1.4)];
    s += poly(g1, 'win') + poly(g2, 'win') + poly(ws, 'win');
    s += '<clipPath id="' + clipId + '"><path d="' + D(g1) + D(g2) + D(ws) + '"/></clipPath>';
    s += '<g clip-path="url(#' + clipId + ')">' + driver + '</g>';
    s += poly(g1, 'glass') + poly(g2, 'glass') + poly(ws, 'glass');
    s += discXZ(-1.35, W, 0.32, 0.32, 'whl') + discXZ(-1.35, W, 0.32, 0.12, 'hub');
    // the near front wheel: straight ahead, or turned right toward the pillar
    // once you have chosen to take it (the mechanism, like the lever)
    var steer = 24 * DEG;
    s += '<g class="until-act">' + discXZ(1.35, W, 0.32, 0.32, 'whl') + discXZ(1.35, W, 0.32, 0.12, 'hub') + '</g>' +
      '<g class="when-act">' + discSteer(1.35, W, 0.32, 0.32, steer, 'whl') + discSteer(1.35, W + 0.01, 0.32, 0.12, steer, 'hub') + '</g>';
    s += wline([[-0.36, W, 0.36], [-0.36, W, 0.95]], 'trim') + wline([[0.96, W, 0.4], [0.96, W, 0.93]], 'trim');
    s += wline([[-2.12, W, 0.62], [2.16, W, 0.62]], 'trim');
    s += wline([[0.5, W, 0.84], [0.68, W, 0.84]], 'grab') + wline([[-0.72, W, 0.84], [-0.54, W, 0.84]], 'grab');
    s += wline([[-2.0, W, 0.4], [-1.72, W, 0.4]], 'grab') + wline([[-0.98, W, 0.38], [0.96, W, 0.38]], 'grab');
    // the bonnet's two creases, the wipers, the grille, a plate with nothing on it
    s += wline([[1.06, -0.46, 0.96], [2.02, -0.5, 0.85]], 'trim') + wline([[1.06, 0.46, 0.96], [2.02, 0.5, 0.85]], 'trim');
    s += wline([[0.97, 0.52, 1.0], [0.7, 0.12, 1.19]], 'grab') + wline([[0.97, -0.08, 1.0], [0.7, -0.48, 1.19]], 'grab');
    [0.62, 0.68, 0.74].forEach(function(z){ s += wline([[2.17, -0.38, z], [2.17, 0.38, z]], 'trim'); });
    s += poly([P(2.15, -0.24, 0.42), P(2.15, 0.24, 0.42), P(2.17, 0.24, 0.54), P(2.17, -0.24, 0.54)], 'win');
    s += wline([[2.13, -0.86, 0.38], [2.13, 0.86, 0.38]], 'grab');
    s += wline([[-1.36, 0.62, 1.455], [0.32, 0.62, 1.435]], 'trim') + wline([[-1.36, -0.62, 1.455], [0.32, -0.62, 1.435]], 'trim');
    for (var hs = 0; hs < 5; hs++){ var ha = hs / 5 * 2 * Math.PI + 0.3; [-1.35].forEach(function(cx){ s += wline([[cx + 0.12 * Math.cos(ha), W + 0.01, 0.32 + 0.12 * Math.sin(ha)], [cx + 0.2 * Math.cos(ha), W + 0.01, 0.32 + 0.2 * Math.sin(ha)]], 'spoke'); }); }
    s += discYZ(2.14, 0.56, 0.68, 0.11, 'lamp') + discYZ(2.14, -0.56, 0.68, 0.11, 'lamp');
    s += box(0.62, W, 0.98, 0.78, W + 0.16, 1.1, 'tro');
    return '<g id="sy-trolley" class="hz">' + s + (rider || '') + '</g>';
  }
  function trail(d){ return '<path id="sy-trail" class="trail" d="' + d + '" pathLength="1"/>'; }

  /* =====================================================================
     PARTS OF THE WORLD
     ===================================================================== */
  /* a ground frame: one lever on a cast base, moving in a plane parallel to
     the line, tied to the points by a throw rod */
  function groundFrame(x, y){
    var s = '';
    s += box(x - 0.6, y - 0.42, 0, x + 0.6, y - 0.22, 0.13, 'tie') + box(x - 0.6, y + 0.22, 0, x + 0.6, y + 0.42, 0.13, 'tie');
    s += box(x - 0.34, y - 0.24, 0.13, x + 0.34, y + 0.24, 0.42, 'cast');
    s += pa(dots([[x - 0.25, y + 0.24, 0.36], [x + 0.25, y + 0.24, 0.36]]), 'rivet');
    s += '<g transform="' + mXZ(x, y, 0.42) + '">' +
      '<path class="quad" d="M-0.46 -0.12A0.48 0.48 0 0 1 0.46 -0.12"/>' +
      '<path class="quad-t" d="M-0.42 -0.2L-0.5 -0.24M0.42 -0.2L0.5 -0.24"/>' +
      '<g class="lev"><path class="lev-b" d="M-0.035 0.02L0.035 0.02L0.026 -1.0L-0.026 -1.0Z"/>' +
      '<path class="lev-b" d="M-0.07 -0.98L0.07 -0.98L0.07 -1.16L-0.07 -1.16Z"/>' +
      '<path class="lev-c" d="M0.05 -0.5L0.05 -0.92"/></g>' +
      '<circle class="pivot" cx="0" cy="0" r="0.045"/></g>';
    return s;
  }
  /* THE SURROUNDINGS. Everything here is quieter than the people: pale, thin,
     never in the signal colour, and never between the reader and a party. It
     says that this is a place, and that it was an ordinary day in it. */
  function tuft(x, y){
    var p = P(x, y, 0), d = '';
    [[-5, -5], [-2, -9], [1.5, -7], [5, -5.5]].forEach(function(b){ d += 'M' + q(p[0] + b[0] * 0.3) + ' ' + q(p[1]) + 'Q' + q(p[0] + b[0] * 0.4) + ' ' + q(p[1] + b[1] * 0.6) + ' ' + q(p[0] + b[0]) + ' ' + q(p[1] + b[1]); });
    return pa(d, 'gr');
  }
  function tufts(list){ return list.map(function(c){ return tuft(c[0], c[1]); }).join(''); }
  function fence(y, x0, x1){
    var s = '', a = Math.ceil(x0 / 1.9) * 1.9;
    for (var x = a; x < x1; x += 1.9) s += box(x - 0.045, y - 0.045, 0, x + 0.045, y + 0.045, 0.98, 'lt');
    [0.34, 0.62, 0.9].forEach(function(z){ s += wline([[x0, y + 0.05, z], [x1, y + 0.05, z]], 'wire'); });
    return s;
  }
  /* the gang's hut: boards, a felt roof, a stove pipe, a door on the latch */
  function hut(x, y){
    var s = poly([P(x - 1.05, y - 0.6, 0), P(x + 1.5, y - 0.6, 0), P(x + 1.5, y + 0.95, 0), P(x - 1.05, y + 0.95, 0)], 'under');
    s += box(x - 1, y - 0.7, 0, x + 1, y + 0.7, 1.75, 'bx');
    for (var b = -0.8; b < 0.99; b += 0.2) s += wline([[x + b, y + 0.7, 0.02], [x + b, y + 0.7, 1.72]], 'lnf');
    s += poly([P(x + 0.12, y + 0.71, 0), P(x + 0.72, y + 0.71, 0), P(x + 0.72, y + 0.71, 1.5), P(x + 0.12, y + 0.71, 1.5)], 'door') + pa(dots([[x + 0.22, y + 0.72, 0.75]]), 'rivet');
    s += poly([P(x - 0.72, y + 0.71, 0.85), P(x - 0.2, y + 0.71, 0.85), P(x - 0.2, y + 0.71, 1.35), P(x - 0.72, y + 0.71, 1.35)], 'night') +
      wline([[x - 0.46, y + 0.72, 0.85], [x - 0.46, y + 0.72, 1.35]], 'night-r') + wline([[x - 0.72, y + 0.72, 1.1], [x - 0.2, y + 0.72, 1.1]], 'night-r');
    s += cyl(x - 0.55, y - 0.3, 0.07, 1.7, 2.5, 'dk', 8) + cyl(x - 0.55, y - 0.3, 0.12, 2.5, 2.56, 'dk', 8);
    s += box(x - 1.12, y - 0.82, 1.75, x + 1.12, y + 0.84, 1.86, 'dk');
    return s;
  }
  /* sleepers waiting to be laid, two lengths of rail beside them */
  function stack(x, y){
    var s = poly([P(x - 1.1, y - 0.5, 0), P(x + 1.5, y - 0.5, 0), P(x + 1.5, y + 0.75, 0), P(x - 1.1, y + 0.75, 0)], 'under');
    [[0, 3], [1, 2]].forEach(function(l){ for (var k = 0; k < l[1]; k++){ var yy = y - 0.42 + k * 0.32 + l[0] * 0.14; s += box(x - 1.05 + l[0] * 0.12, yy, l[0] * 0.17, x + 1.2 - l[0] * 0.06, yy + 0.26, l[0] * 0.17 + 0.16, 'tie'); } });
    return s + box(x - 1.3, y + 0.66, 0, x + 1.5, y + 0.73, 0.1, 'cast');
  }
  /* their tools, a coat over the box, and a flask: they mean to stop for lunch */
  function kit(x, y){
    var s = poly([P(x - 0.36, y - 0.18, 0), P(x + 0.8, y - 0.18, 0), P(x + 0.8, y + 0.3, 0), P(x - 0.36, y + 0.3, 0)], 'under');
    s += box(x - 0.36, y - 0.17, 0, x + 0.3, y + 0.17, 0.28, 'cast') + wline([[x - 0.18, y, 0.28], [x - 0.14, y, 0.42], [x + 0.08, y, 0.42], [x + 0.12, y, 0.28]], 'cut');
    s += cyl(x + 0.52, y, 0.06, 0, 0.3, 'dk', 8) + cyl(x + 0.52, y, 0.045, 0.3, 0.36, 'cast', 8);
    return s;
  }
  function tree(x, y, h){
    var b = P(x, y, 0), t = P(x, y, h), R = 0.62 * U, s = ringOn(x + 0.3, y + 0.05, 0, 0.8, 0.42, 'under') + box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, 0.06, 'dk') + cyl(x, y, 0.07, 0, h * 0.62, 'dk', 8);
    s += '<path class="leaf-b" d="' + [[0, -0.5, 1.05], [-0.72, 0.1, 0.8], [0.74, 0.02, 0.84], [0.05, 0.42, 0.9]].map(function(c){ return circ([t[0] + c[0] * R, t[1] + c[1] * R + 10], c[2] * R); }).join('') + '"/>';
    s += '<path class="leaf-f" d="' + [[0, -0.5, 1.02], [-0.72, 0.1, 0.77], [0.74, 0.02, 0.81], [0.05, 0.42, 0.87]].map(function(c){ return circ([t[0] + c[0] * R, t[1] + c[1] * R + 10], c[2] * R); }).join('') + '"/>';
    return s + pa('M' + q(t[0] - 20) + ' ' + q(t[1] - 6) + 'q7 -9 16 -6M' + q(t[0] + 8) + ' ' + q(t[1] + 14) + 'q8 -8 17 -4M' + q(t[0] - 8) + ' ' + q(t[1] + 26) + 'q6 -7 13 -4', 'gr');
  }
  /* the pole at a crossing: banded, with a globe */
  function beacon(x, y){
    var s = ringOn(x, y, 0.14, 0.16, 0.1, 'shd');
    for (var k = 0; k < 7; k++) s += cyl(x, y, 0.05, 0.14 + k * 0.33, 0.14 + (k + 1) * 0.33, k % 2 ? 'lt' : 'cast', 8);
    var g = P(x, y, 2.6); return s + '<path class="screen" d="' + circ(g, 0.15 * U) + '"/>';
  }
  function env(s){ return '<g class="env">' + s + '</g>'; }
  function throwRod(x, y0, y1){ return box(x - 0.03, y0, 0.3, x + 0.03, y1, 0.36, 'cast'); }
  /* the lever's handle, for the hand that holds it: back (normal) or thrown */
  function leverHandle(x, y, thrown){
    var a = (thrown ? 24 : -24) * DEG;
    return [x + 1.06 * Math.sin(a), y, 0.42 + 1.06 * Math.cos(a)];
  }

  /* =====================================================================
     HOW IT READS ALIVE, AND HOW IT READS DEAD
     ===================================================================== */
  // thrown: the outcome landed as act, or you are choosing act, or the page
  // asks for it outright (data-thrown="1", whatever the phase: the ending's
  // switchyard throws a plate's mechanism before it re-parks the hazard)
  var THROWN = '#sy-scene.dead-few X,#sy-scene[data-thrown="1"] X,[data-phase="voices"] #sy-scene[data-aim="act"] X';
  function thrown(sel){ return THROWN.replace(/X/g, sel); }
  var css =
  '<style>' +
    '#sy-scene path,#sy-scene circle{vector-effect:non-scaling-stroke}' +
    '#sy-scene .trail,#sy-scene .strike,#sy-scene .grv,#sy-scene .clip,#sy-scene .rivet,' +
      '#sy-scene #sy-aim{vector-effect:none}' +

    /* the solids: four paper tones by facing, hairline edges */
    '#sy-scene .bx .tp{fill:#FFFFFF}#sy-scene .bx .fy{fill:#F3F3F5}#sy-scene .bx .fx{fill:#E6E6EA}' +
    '#sy-scene .bx path{stroke:' + K.ink4 + ';stroke-width:.75;stroke-linejoin:round}' +
    '#sy-scene .lt .tp{fill:#FFFFFF}#sy-scene .lt .fy{fill:#F7F7F9}#sy-scene .lt .fx{fill:#EDEDF0}' +
    '#sy-scene .lt path{stroke:' + K.rule + ';stroke-width:.75;stroke-linejoin:round}' +
    '#sy-scene .dk .tp{fill:#E9E9EC}#sy-scene .dk .fy{fill:#DCDCE0}#sy-scene .dk .fx{fill:#CFCFD4}' +
    '#sy-scene .dk path{stroke:' + K.ink4 + ';stroke-width:.75;stroke-linejoin:round}' +
    '#sy-scene .cast .tp{fill:#D5D5DA}#sy-scene .cast .fy{fill:#BDBDC3}#sy-scene .cast .fx{fill:#A9A9B0}' +
    '#sy-scene .cast path{stroke:' + K.ink3 + ';stroke-width:.75;stroke-linejoin:round}' +
    '#sy-scene .tie .tp{fill:#F8F8F9}#sy-scene .tie .fy{fill:#E8E8EB}#sy-scene .tie .fx{fill:#DDDDE1}' +
    '#sy-scene .tie path{stroke:#C2C2C7;stroke-width:.6;stroke-linejoin:round}' +
    '#sy-scene .bed-t{fill:#F2F2F4}#sy-scene .bed-s{fill:#E7E7EA;stroke:' + K.rule + ';stroke-width:.6}' +
    '#sy-scene .grv{fill:none;stroke:#C9C9CE;stroke-width:2.2;stroke-linecap:round}' +
    '#sy-scene .clip{fill:none;stroke:#A4A4AA;stroke-width:3;stroke-linecap:round}' +
    '#sy-scene .rivet{fill:none;stroke:' + K.ink3 + ';stroke-width:2.2;stroke-linecap:round}' +
    '#sy-scene .rail-s{fill:#D3D3D8}#sy-scene .rail-t{fill:none;stroke:' + K.ink3 + ';stroke-width:1.1;stroke-linecap:round}' +
    '#sy-scene .night{fill:#8E8E99;stroke:' + K.ink3 + ';stroke-width:.75}#sy-scene .night-r{fill:none;stroke:#FFFFFF;stroke-width:1.6}#sy-scene .moon{fill:#F6F6F8}' +
    '#sy-scene .pool{fill:#FFFFFF;opacity:.75}#sy-scene .under{fill:' + K.ink + ';opacity:.08}' +
    '#sy-scene .cv .tp{fill:#D9D9E0}#sy-scene .cv .fy{fill:#C6C6CF}#sy-scene .cv .fx{fill:#B9B9C3}#sy-scene .cv path{stroke:#A2A2AC;stroke-width:.7;stroke-linejoin:round}' +
    '#sy-scene .cv-l{fill:none;stroke:#A9A9B4;stroke-width:.8;stroke-linecap:round}' +
    '#sy-scene .cur{fill:#EEEEF2;stroke:' + K.ink4 + ';stroke-width:.7;stroke-linejoin:round}#sy-scene .cur-l{fill:none;stroke:#C4C4CC;stroke-width:.8}' +
    '#sy-scene .gr{fill:none;stroke:#C6C6CD;stroke-width:.9;stroke-linecap:round}#sy-scene .wire{fill:none;stroke:#CFCFD6;stroke-width:.7}' +
    '#sy-scene .door{fill:#DCDCE2;stroke:' + K.ink4 + ';stroke-width:.7}#sy-scene .cover{fill:#E3E3E8;stroke:' + K.ink4 + ';stroke-width:.7}' +
    '#sy-scene .leaf-b{fill:#EDEDF1;stroke:' + K.ink4 + ';stroke-width:1.8;stroke-linejoin:round}#sy-scene .leaf-f{fill:#EDEDF1;stroke:none}' +
    '#sy-scene .hz .grab,#sy-scene .hz .pole{fill:none;stroke:' + K.signalInk + ';stroke-width:1.3;stroke-linecap:round}#sy-scene .hz .pole{stroke-width:1.8}' +
    '#sy-scene .hz .seat{fill:#F3C9B8;stroke:none}#sy-scene .hz .spoke{fill:none;stroke:' + K.ink3 + ';stroke-width:1.4}' +
    '#sy-scene.dead-many .hz .grab,#sy-scene.dead-few .hz .grab,#sy-scene.dead-many .hz .pole,#sy-scene.dead-few .hz .pole{stroke:' + K.ink4 + '}' +
    '#sy-scene.dead-many .hz .seat,#sy-scene.dead-few .hz .seat{fill:#E9E9ED}' +
    '#sy-scene .friend path,#sy-scene .friend circle{stroke:' + K.ink2 + ';stroke-width:1.1;stroke-linejoin:round;stroke-linecap:round}' +
    '#sy-scene .friend .fw{fill:#FFFFFF}#sy-scene .friend .fa{fill:#F1F1F4}#sy-scene .friend .fb{fill:#D9D9DF}#sy-scene .friend .fc{fill:#B9B9C2}#sy-scene .friend .fd{fill:#85858F}' +
    '#sy-scene .friend .fk{fill:#4A4A52;stroke:#4A4A52}#sy-scene .friend .fn{fill:none;stroke-width:.9}#sy-scene .friend .fe{fill:' + K.ink + ';stroke:none}#sy-scene .friend .fs2{fill:none;stroke:' + K.ink + ';stroke-width:1.1}' +
    // on a phone the people are drawn at half the size: a finer pen, or a small smile fills in as an open mouth
    '@media(max-width:760px){#sy-scene .friend path,#sy-scene .friend circle{stroke-width:.65}#sy-scene .friend .fn{stroke-width:.5}#sy-scene .friend .fs2{stroke-width:.6}}' +
    '#sy-scene .lead{fill:none;stroke:' + K.ink4 + ';stroke-width:.75;stroke-dasharray:1 4;stroke-linecap:round}' +
    '#sy-scene.nobody #sy-many,#sy-scene.nobody #sy-few,#sy-scene.nobody .until-act,#sy-scene.nobody .you-a,#sy-scene.nobody .you-b,#sy-scene.nobody #sy-trolley,#sy-scene.nobody .trail{display:none}' +
    '#sy-scene .leafy{fill:#A9A9B4;stroke:none}' +
    '#sy-scene .ln{fill:none;stroke:' + K.ink4 + ';stroke-width:.75;stroke-linecap:round}' +
    '#sy-scene .lnf{fill:none;stroke:' + K.rule + ';stroke-width:.6;stroke-linecap:round}' +
    '#sy-scene .shd{fill:' + K.ink + ';opacity:.07}' +
    '#sy-scene .paint{fill:#FFFFFF;stroke:none}' +
    '#sy-scene .road{fill:#EDEDF0;stroke:none}' +
    '#sy-scene .floor{fill:#F6F6F8;stroke:' + K.rule + ';stroke-width:.6}' +
    '#sy-scene .floor2{fill:#EFEFF2;stroke:' + K.rule + ';stroke-width:.6}' +
    '#sy-scene .screen{fill:#FBFBFD;stroke:' + K.ink3 + ';stroke-width:.75}' +
    '#sy-scene .ecg{fill:none;stroke:' + K.ink + ';stroke-width:1;stroke-linejoin:round;stroke-linecap:round}' +
    '#sy-scene .flat{fill:none;stroke:' + K.ink + ';stroke-width:1;stroke-linecap:round;opacity:0}' +
    '#sy-scene .phantom{fill:none;stroke:' + K.ink3 + ';stroke-width:1;stroke-dasharray:9 3 2 3;stroke-linecap:round}' +
    '#sy-scene .phantom-a{fill:' + K.ink3 + ';stroke:none}' +
    '#sy-scene .cut{fill:none;stroke:' + K.ink3 + ';stroke-width:1;stroke-linejoin:round}' +

    /* the lever */
    '#sy-scene .quad{fill:none;stroke:' + K.ink3 + ';stroke-width:1.2}' +
    '#sy-scene .quad-t{fill:none;stroke:' + K.ink3 + ';stroke-width:1}' +
    '#sy-scene .lev{transform:rotate(-24deg);transform-origin:0 0;transition:transform 260ms cubic-bezier(.22,.61,.36,1)}' +
    '#sy-scene .lev-b{fill:' + K.ink2 + ';stroke:' + K.ink + ';stroke-width:.75}' +
    '#sy-scene .lev-c{fill:none;stroke:' + K.ink + ';stroke-width:1}' +
    '#sy-scene .pivot{fill:' + K.paper + ';stroke:' + K.ink + ';stroke-width:1}' +
    thrown('.lev') + '{transform:rotate(24deg)}' +
    /* considered, not done: the lever gives a little, and you with it */
    '[data-phase="choose"] #sy-scene[data-aim="act"] .lev{transform:rotate(-15deg)}' +
    '#sy-scene .you-a{transform-box:fill-box;transform-origin:50% 100%;transition:transform 260ms cubic-bezier(.22,.61,.36,1),visibility 0s linear 120ms}' +
    '[data-phase="choose"] #sy-scene[data-aim="act"] .you-a{transform:rotate(4deg)}' +
    '#sy-scene .you-b{visibility:hidden}' +
    '#sy-scene .you-b{transition:visibility 0s linear 120ms}' +
    thrown('.you-a') + '{visibility:hidden}' + thrown('.you-b') + '{visibility:visible}' +

    /* people */
    '#sy-scene .fig .fo path{fill:' + K.ink + ';stroke:' + K.ink + ';stroke-width:1.5;stroke-linejoin:round;' +
      'transition:fill 240ms cubic-bezier(.22,.61,.36,1),stroke 240ms cubic-bezier(.22,.61,.36,1)}' +
    '#sy-scene .fig .fi path{fill:' + K.ink + ';transition:fill 240ms cubic-bezier(.22,.61,.36,1)}' +
    '#sy-scene .fig .fi .fd{fill:none;stroke:#F2F2F4;stroke-width:1;stroke-linecap:round}' +
    /* seams: where a sleeve lies on a body. Close to the ink, so that from
       across the room it is still one silhouette */
    '#sy-scene .fig .fi .fs{stroke:#5E5E64;stroke-width:.8}#sy-scene .fig.you .fi .fs{stroke:#A9A9AF}' +
    '#sy-scene .fig .fi .fl{fill:#F2F2F4;stroke:none}' +
    '#sy-scene .fig.you .fi .fd{fill:none}' +
    '#sy-scene .fig.you .fo path{fill:' + K.ink2 + ';stroke:' + K.ink2 + '}#sy-scene .fig.you .fi path{fill:' + K.ink2 + '}' +

    /* the hazard: signal, and nothing else is */
    '#sy-scene .hz path{transition:fill 240ms cubic-bezier(.22,.61,.36,1),stroke 240ms cubic-bezier(.22,.61,.36,1)}' +
    '#sy-scene .tro .fy{fill:' + K.signal + '}#sy-scene .tro .fx{fill:#B84A28}#sy-scene .tro .tp{fill:#E3784F}' +
    '#sy-scene .tro path,#sy-scene .tro-r path,#sy-scene .tro-u path{stroke:' + K.signalInk + ';stroke-width:.75;stroke-linejoin:round}' +
    '#sy-scene .tro-r .fy{fill:#E06B42}#sy-scene .tro-r .fx{fill:#C4522E}#sy-scene .tro-r .tp{fill:#EC8E69}' +
    '#sy-scene .tro-u .fy,#sy-scene .tro-u .tp{fill:' + K.signalInk + '}#sy-scene .tro-u .fx{fill:#7E3117}' +
    '#sy-scene .whl{fill:' + K.ink + '}#sy-scene .hub{fill:' + K.ink3 + '}' +
    '#sy-scene .win{fill:#FFFFFF;stroke:' + K.signalInk + ';stroke-width:.75}' +
    '#sy-scene .glass{fill:none;stroke:' + K.signalInk + ';stroke-width:.75}' +
    '#sy-scene .lamp{fill:#FFFFFF;stroke:' + K.signalInk + ';stroke-width:.75}' +
    '#sy-scene .hz .trim{fill:none;stroke:' + K.signalInk + ';stroke-width:.75}' +
    '#sy-scene .hz .tl{fill:none;stroke:' + K.signalInk + ';stroke-width:1.5;stroke-linecap:round}#sy-scene .hz .dish{fill:#EC8E69;stroke:' + K.signalInk + ';stroke-width:.75}' +
    '#sy-scene.dead-many .hz .tl,#sy-scene.dead-few .hz .tl{stroke:' + K.ink3 + '}#sy-scene.dead-many .hz .dish,#sy-scene.dead-few .hz .dish{fill:#E4E4E8;stroke:' + K.ink4 + '}' +
    '#sy-scene .hz .rivet{stroke:' + K.signalInk + '}' +

    /* the covered line */
    '#sy-scene .trail{fill:none;stroke:' + K.signal + ';stroke-width:7;stroke-linecap:round;' +
      'stroke-dasharray:1;stroke-dashoffset:1}' +
    // a path of no length still strokes its round cap: a dot of signal
    '#sy-scene[data-still] .trail,#sy-scene[data-still] #sy-aim{display:none}' +

    /* notation */
    '#sy-scene .brk path{fill:none;stroke:' + K.ink3 + ';stroke-width:1;stroke-linejoin:round}' +
    '#sy-scene .call text{font:500 19px/1 var(--sans,-apple-system,system-ui,sans-serif);' +
      'fill:' + K.ink2 + ';font-variant-numeric:tabular-nums;transition:fill 240ms ease;paint-order:stroke;stroke:#FBFBFD;stroke-width:5;stroke-linejoin:round}' +
    '#sy-scene .strike{fill:none;stroke:' + K.signalInk + ';stroke-width:6;stroke-linecap:round;' +
      'stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 400ms cubic-bezier(.22,.61,.36,1)}' +

    /* considered: the same line, faint, under whoever the choice would reach */
    '#sy-scene[data-aim="stay"] #sy-many .strike,#sy-scene[data-aim="act"] #sy-few .strike{stroke-dashoffset:0;opacity:.3}' +
    /* the strike: one line, drawn left to right, and that is the whole death */
    '#sy-scene.dead-many #sy-many .strike,#sy-scene.dead-few #sy-few .strike{stroke-dashoffset:0;opacity:1}' +
    /* present, empty, and exactly where they were */
    '#sy-scene.dead-many #sy-many .fig .fo path,#sy-scene.dead-few #sy-few .fig .fo path,' +
    '#sy-scene.dead-few #sy-trolley .fig .fo path{fill:' + K.ink + ';stroke:' + K.ink + ';stroke-width:3.2}' +
    '#sy-scene.dead-many #sy-many .fig .fi path,#sy-scene.dead-few #sy-few .fig .fi path,' +
    '#sy-scene.dead-few #sy-trolley .fig .fi path{fill:' + K.paper + '}' +
    '#sy-scene.dead-many #sy-many .fig .fi .fd,#sy-scene.dead-few #sy-few .fig .fi .fd,#sy-scene.dead-few #sy-trolley .fig .fi .fd{fill:none;stroke:none}' +
    '#sy-scene.dead-many #sy-many .call text,#sy-scene.dead-few #sy-few .call text{fill:' + K.signalInk + '}' +
    /* the monitors go flat */
    '#sy-scene.dead-many #sy-many .ecg{opacity:0}#sy-scene.dead-many #sy-many .flat{opacity:1}' +

    /* the signal is spent the moment it lands, and the hazard goes back to
       paper: from here on the outline it left is the darkest line near it */
    '#sy-scene.dead-many .hz .fy,#sy-scene.dead-few .hz .fy{fill:#E4E4E8}' +
    '#sy-scene.dead-many .hz .fx,#sy-scene.dead-few .hz .fx{fill:#D3D3D8}' +
    '#sy-scene.dead-many .hz .tp,#sy-scene.dead-few .hz .tp{fill:#F1F1F3}' +
    '#sy-scene.dead-many .hz .whl,#sy-scene.dead-few .hz .whl{fill:' + K.ink4 + '}' +
    '#sy-scene.dead-many .hz .hub,#sy-scene.dead-few .hz .hub{fill:#E4E4E8}' +
    '#sy-scene.dead-many .hz [class^=tro] path,#sy-scene.dead-few .hz [class^=tro] path,' +
      '#sy-scene.dead-many .hz .trim,#sy-scene.dead-few .hz .trim,#sy-scene.dead-many .hz .win,' +
      '#sy-scene.dead-few .hz .win,#sy-scene.dead-many .hz .lamp,#sy-scene.dead-few .hz .lamp{stroke:' + K.ink4 + '}' +
    '#sy-scene.dead-many .hz .win,#sy-scene.dead-few .hz .win,#sy-scene.dead-many .hz .lamp,' +
      '#sy-scene.dead-few .hz .lamp{fill:#FFFFFF}' +
    '#sy-scene.dead-many .hz .rivet,#sy-scene.dead-few .hz .rivet,#sy-scene.dead-many .hz .glass,' +
      '#sy-scene.dead-few .hz .glass{stroke:' + K.ink4 + '}' +

    /* states that exist only once you have acted */
    '#sy-scene .when-act{visibility:hidden}' + thrown('.when-act') + '{visibility:visible}' +
    thrown('.until-act') + '{visibility:hidden}' +

    '@media (max-width:700px){#sy-scene .call text{font-size:34px}}' +
    '@media (prefers-reduced-motion:reduce){' +
      '#sy-scene .strike,#sy-scene .fig path,#sy-scene .hz path,#sy-scene .lev,#sy-scene .call text,' +
      '#sy-scene .you-a,#sy-scene .you-b{transition:none}}' +
  '</style>';

  /* =====================================================================
     FRAMING
     ===================================================================== */
  function plateAspect(){
    if (aspect > 0) return aspect;          // the caller knows the box it will go in
    try {
      var el = document.getElementById('scene');
      if (el){
        var r = el.getBoundingClientRect();
        var pt = parseFloat(getComputedStyle(el).paddingTop) || 0;   // headroom under the header is not drawing
        if (r.width > 60 && r.height - pt > 30) return r.width / (r.height - pt);
      }
    } catch (e) {}
    return 1280 / 400;
  }
  var VB;
  function frameAt(cx, cy, sw, sh){  // centre and size of the stage, in metres of screen
    var A = Math.max(1.15, Math.min(5, plateAspect())), w = sw || STW, h = sh || STH;
    if (w / h < A) w = h * A; else h = w / A;
    VB = [(cx - w / 2) * U, (cy - h / 2) * U, w * U, h * U];
    return VB;
  }
  /* world x-range a line along y=y0 needs to cross the whole plate */
  function spanX(y0){
    var a = (VB[0] / U + y0 * SA) / CA, b = ((VB[0] + VB[2]) / U + y0 * SA) / CA;
    return [a - 3, b + 3];
  }
  function screenM(x, y, z){ var p = P(x, y, z); return [p[0] / U, p[1] / U]; }

  /* =====================================================================
     THE SIX
     ===================================================================== */
  var GEO = { approach: '', stay: '', act: '', tscale: '1 1', still: false };

  /* the five at work, backs to the line: a shovel, a bar, a spanner, a hammer,
     a track gauge. Each is a pose a platelayer actually holds. */
  var CREW = [
    { lean: 34, head: 14, legs: [[-16, -6], [22, 6]], arms: [[36, 70], [62, 18]], tool: 'shovel' },
    { lean: 4, head: 8, legs: [[-5, -2], [6, 2]], arms: [[-6, 6], [34, 96]], tool: 'bar' },
    { lean: 28, head: 22, kneel: true, legs: [[-2, -88, -160], [86, 4]], arms: [[24, 12], [52, 22]], tool: 'wrench' },
    { lean: 22, head: 18, legs: [[-9, -3], [14, 3]], arms: [[42, 30], [58, 38]], tool: 'sledge' },
    { lean: 40, head: 10, legs: [[-12, -4], [16, 4]], arms: [[58, 22], [66, 14]], tool: 'gauge' }
  ];
  function crew(xs, order){
    var many = [];
    xs.forEach(function(x, n){
      var o = CREW[(order ? order[n % order.length] : n) % CREW.length];
      o = { lean: o.lean, head: o.head, legs: o.legs, arms: o.arms, tool: o.tool, kneel: o.kneel, vest: true, hat: 'hard' };
      many.push({ d: dep(x, 0), s: person(x, 0.08 * ((n % 2) ? 1 : -1), TZ, profileParts(profile(o), o), { h: 1 + ((n * 37) % 5 - 2) * 0.012 }) });
    });
    many.sort(function(a, b){ return a.d - b.d; });
    var s0 = P(xs[0] - 0.55, 0.2, TZ), s1 = P(xs[xs.length - 1] + 0.55, 0.2, TZ);
    return '<g id="sy-many">' + many.map(function(m){ return m.s; }).join('') +
      strike(s0, s1) + count([s1[0] + 8, s1[1] - 8], xs.length) + '</g>';
  }
  function rodBetween(a, b, z0, z1){
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy);
    return obox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / l, dy / l, l / 2, 0.022, z0, z1, 'cast');
  }

  /* the switch, the one you love, and the loop share one junction */
  function railScene(kind){
    var LOOP = kind === 'loop', LOVED = kind === 'beloved';
    var xJ = 0, Ys = LOOP ? 3.5 : 3.9, Lc = LOOP ? 3.5 : 5.6;
    // the loop leaves at the points and comes home onto the main line just
    // before the five, so whatever goes round it runs on into them
    var x2a = LOOP ? 9.0 : 1e9, x2b = LOOP ? 12.1 : 1e9;
    // The spur leaves behind the main line and the lever stands in front of
    // it; the loop is the other way about. Its man stands where the tram stops
    // if nothing is done, and from behind the line the tram would hide him.
    var SIDE = LOOP ? 1 : -1, LS = -SIDE;
    function sm(t){ t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
    function sideY(x){
      if (x <= xJ) return 0;
      if (!LOOP) return SIDE * Ys * sm((x - xJ) / Lc);
      if (x < x2a) return SIDE * Ys * sm((x - xJ) / Lc);
      return SIDE * Ys * (1 - sm((x - x2a) / (x2b - x2a)));
    }
    var fx0 = LOOP ? x2b + 1.0 : 4.4, gap = LOOP ? Math.min(0.85, 3.4 / Math.max(1, N - 1)) : 1.3;
    var five = []; for (var i = 0; i < N; i++) five.push(fx0 + i * gap);
    // on the loop he stands as near the points as the tram can stop on straight
    // rail, so that stopped short of the five it stands clear of him
    var xOne = LOOP ? 8.4 : 10.2, yOne = sideY(xOne);
    var xPark = xJ - 0.5 - TF, xStart = xPark - 14;
    var leverX = xJ + 1.55, leverY = LS * 2.2, youX = leverX - 0.82, youY = leverY + LS * 0.05;

    if (LOOP) frameAt(7.2, -0.45, 21.6, 6.6); else frameAt(4.05, -1.1, 17.9, 6.6);
    var sp = spanX(0);

    // the ground
    var main = frames(fnPts(function(){ return 0; }, sp[0], sp[1], 0.2));
    var sideEnd = LOOP ? x2b : sp[1] + 2;
    var side = frames(fnPts(sideY, xJ, sideEnd, 0.2));
    var far = LOOP ? -4.7 : -6.7;
    var g = env(fence(far, sp[0], sp[1]) + (LOOP ? hut(8.2, -4.0) : hut(7.3, -5.75)) + tufts(LOOP
      ? [[-1.5, -3.9], [2.6, -4.1], [4.4, -3.2], [6.2, -4.3], [10.4, -3.6], [12.6, -2.9], [15, -3.8], [17.4, -2.8], [19.6, -3.9], [-3.2, 3.2], [15.6, 2.9]]
      : [[-3.6, -3.4], [-0.6, -4.6], [1.4, -3.1], [2.8, -5.4], [5.0, -6.0], [9.2, -5.2], [11.6, -6.2], [13.4, -5.9], [-4.6, 3.6], [-0.8, 3.3], [0.2, 2.6]]));
    g += bedOf(side) + bedOf(main);
    g += tiesOf(side, null, function(f){ return Math.abs(f.y) < 2.7; });
    g += tiesOf(main, function(f){
      var sy = Math.abs(sideY(f.x));
      if (!(f.x > xJ - 0.3 && sy > 0 && sy < 2.7)) return [-1.3, 1.3];
      return SIDE < 0 ? [-1.3 - sy, 1.3] : [-1.3, 1.3 + sy];
    });
    g += railsOf(side) + railsOf(main);
    g += env(LOOP ? kit(11.4, -2.6) + stack(4.6, -3.0) : stack(-3.4, 3.1) + kit(3.5, 2.55));
    // the rodding: from the lever's crank to the stretcher at the toe of the points
    g += rodBetween([leverX - 0.12, leverY - LS * 0.26], [xJ + 0.45, LS * (G + 0.12)], 0.4, 0.47);
    g += LS > 0 ? box(xJ + 0.36, -G - 0.06, 0.4, xJ + 0.54, G + 0.14, 0.47, 'cast')
                : box(xJ + 0.36, -G - 0.14, 0.4, xJ + 0.54, G + 0.06, 0.47, 'cast');

    // the paths: one decision point, two ways out
    GEO.approach = pathOf([[xStart, 0], [xPark, 0]], RZ);
    GEO.stay = pathOf([[xPark, 0], [five[0] - GAP - TF, 0]], RZ);
    GEO.act = pathOf([[xPark, 0]].concat(fnPts(sideY, xJ, xOne - GAP - TF, 0.25)), RZ);

    // the loop: where it goes if nothing stops it
    var ph = '';
    if (LOOP){
      var back = fnPts(sideY, xOne + 0.6, x2b, 0.2).concat([[five[0] - 0.75, 0]]);
      ph += '<path class="phantom" d="' + pathOf(back, RZ + 0.02) + '"/>';
      var tip = P(five[0] - 0.6, 0, RZ + 0.02), tail = P(five[0] - 1.0, 0, RZ + 0.02);
      var ax = tip[0] - tail[0], ay = tip[1] - tail[1], al = Math.sqrt(ax * ax + ay * ay); ax /= al; ay /= al;
      ph += '<path class="phantom-a" d="M' + qp(tip) + 'L' + qp([tip[0] - ax * 13 - ay * 5, tip[1] - ay * 13 + ax * 5]) +
        'L' + qp([tip[0] - ax * 13 + ay * 5, tip[1] - ay * 13 - ax * 5]) + 'Z"/>';
    }

    var manyG = crew(five);

    // the one
    var oneO;
    if (LOVED) oneO = { lean: -3, head: -6, legs: [[-5, -1], [6, 2]], arms: [[-10, 6], [128, 166]], coat: true, hat: 'hair' };
    else if (LOOP) oneO = { lean: 3, head: 6, legs: [[-4, -1], [4, 1]], arms: [[8, 104], [14, 96]], vest: true, hat: 'hard' };
    else oneO = { lean: 3, head: 9, legs: [[-4, -1], [4, 1]], arms: [[-10, 12], [6, -14]], vest: true, hat: 'hard' };
    var oneFace = LOVED ? -1 : 1, oneH = LOVED ? 0.95 : 1;
    var ob = figBox(xOne, yOne, TZ, oneH, LOVED ? 17 : 15);
    var o0 = P(xOne - 0.55, yOne + 0.2, TZ), o1 = P(xOne + 0.55, yOne + 0.2, TZ);
    // On the spur he stands on the far line, so the tram passes in front of him
    // if it stays on the main and stops behind him if it takes his line: he is
    // drawn on both sides of it, and the state shows the one that is true. On
    // the loop he stands on the near line, in front of the tram either way.
    var oneFig = person(xOne, yOne, TZ, profileParts(profile(oneO), oneO), { face: oneFace, h: oneH }) + (MEANS ? bracket(ob) : '');
    var behind = LOOP ? '' : '<g class="until-act">' + oneFig + '</g>';
    var fewG = '<g id="sy-few">' + (LOOP ? oneFig : '<g class="when-act">' + oneFig + '</g>') +
      strike(o0, o1) + count([o1[0] + 8, o1[1] - 8], 1) + '</g>';

    // you, at the lever: one hand on it, drawn as held and as thrown
    var youO = function(th){
      var hd = leverHandle(leverX, leverY, th), t = local(youX, youY, 0, hd[0], hd[1], hd[2], 1, 1);
      return { lean: th ? 8 : 2, head: 6, legs: th ? [[-12, -4], [10, 2]] : [[-4, -1], [5, 1]],
               arms: [[-4, 6], { to: t, bend: 1 }] };
    };
    var ya = youO(false), yb = youO(true);
    var you = '<g class="you-a">' + person(youX, youY, 0, profileParts(profile(ya), ya), { cls: 'you' }) + '</g>' +
      '<g class="you-b">' + person(youX, youY, 0, profileParts(profile(yb), yb), { cls: 'you', shadow: false }) + '</g>';

    // you stand on the far side of the lever from the line: behind it when the
    // lever is behind the line
    var lever = LOOP ? you + groundFrame(leverX, leverY) : groundFrame(leverX, leverY) + you;
    if (LOOP) return g + ph + lever + trail(GEO.approach) + tram() + fewG + manyG;
    return g + ph + behind + trail(GEO.approach) + tram() + fewG + manyG + lever;
  }

  function scene_footbridge(){
    var xB = 2.6, DZ = 3.6, GZ = 3.3, Y0 = -12, Y1 = 3.4;
    var five = []; for (var i = 0; i < N; i++) five.push(xB + 2.9 + i * 1.1);
    var xMan = xB - 0.62, yMan = 0.15, xYou = xB - 0.6, yYou = -1.05;
    // where he lands: at the foot of the bridge, across the line, before the wheels
    var xFall = xB - 2.6, YP = 2.45;
    var xPark = xB - 5.6 - TF, xStart = xPark - 14;
    frameAt(2.5, -1.8, 18.6, 7.8);
    var sp = spanX(0);

    var main = frames(fnPts(function(){ return 0; }, sp[0], sp[1], 0.2));
    var g = env(fence(-5.6, sp[0], sp[1]) + hut(8.6, -4.7) + tufts([[-4.4, -4.6], [-1.8, -3.4], [0.2, -4.8], [5.2, -3.2], [6.4, -4.9], [11.2, -4.4], [12.8, -3.3], [-5, 3.2], [-1.6, 3.4]]) + kit(11.9, -2.9)) +
      bedOf(main) + tiesOf(main) + railsOf(main) + env(stack(-2.6, 3.0));

    GEO.approach = pathOf([[xStart, 0], [xPark, 0]], RZ);
    GEO.stay = pathOf([[xPark, 0], [five[0] - GAP - TF, 0]], RZ);
    GEO.act = pathOf([[xPark, 0], [xFall - 1.0 - 0.3 - TF, 0]], RZ);

    // the far pier: two steel columns on footings, braced, under a crosshead
    function pier(y){
      var s = '';
      [xB - 0.72, xB + 0.72].forEach(function(x){
        s += box(x - 0.3, y - 0.3, 0, x + 0.3, y + 0.3, 0.18, 'lt');
        s += box(x - 0.12, y - 0.12, 0.18, x + 0.12, y + 0.12, GZ - 0.28, 'bx');
      });
      s += wline([[xB - 0.6, y + 0.12, 0.5], [xB + 0.6, y + 0.12, GZ - 0.5]], 'ln') +
        wline([[xB - 0.6, y + 0.12, GZ - 0.5], [xB + 0.6, y + 0.12, 0.5]], 'ln');
      s += box(xB - 0.98, y - 0.2, GZ - 0.28, xB + 0.98, y + 0.2, GZ, 'dk');
      return s;
    }
    function railing(x){
      var s = '';
      for (var y = Y1 - 0.08; y > Y0; y -= 0.9) s += box(x - 0.03, y - 0.03, DZ, x + 0.03, y + 0.03, DZ + 1.06, 'bx');
      s += box(x - 0.045, Y0, DZ + 1.04, x + 0.045, Y1 - 0.02, DZ + 1.1, 'bx');
      s += wline([[x, Y0, DZ + 0.72], [x, Y1 - 0.08, DZ + 0.72]], 'ln') + wline([[x, Y0, DZ + 0.4], [x, Y1 - 0.08, DZ + 0.4]], 'ln');
      s += box(x - 0.02, Y0, DZ, x + 0.02, Y1 - 0.08, DZ + 0.12, 'dk');                             // the kick board
      return s;
    }
    // the deck: a box girder with a walkway on it, cut where it leaves the drawing
    // toward you. The break line is the draughtsman's mark for "it goes on".
    var deck = box(xB - 1.02, Y0, GZ, xB + 1.02, Y1, DZ, 'bx');
    var planks = '';
    for (var yp = Y1 - 0.45; yp > Y0; yp -= 0.45) planks += wline([[xB - 1.02, yp, DZ], [xB + 1.02, yp, DZ]], 'lnf');
    // where the deck is, on the ground: the band it covers, straight below it
    var shade = poly([P(xB - 1.02, -YP, 0), P(xB + 1.02, -YP, 0), P(xB + 1.02, Y1, 0), P(xB - 1.02, Y1, 0)], 'shd');
    var zm = (GZ + DZ) / 2, yc = Y1 + 0.01;
    var cut = '<path class="cut" d="' + D([P(xB - 1.2, yc, zm), P(xB - 0.16, yc, zm), P(xB - 0.04, yc, zm + 0.34),
      P(xB + 0.1, yc, zm - 0.34), P(xB + 0.22, yc, zm), P(xB + 1.2, yc, zm)], true) + '"/>';

    // the man, and you beside him: both at the rail, looking up the line
    var man = { lean: 14, head: 6, legs: [[-6, -2], [8, 2]], heavy: true, hat: 'cap',
      arms: [{ to: local(xMan, yMan, DZ, xB - 0.98, yMan + 0.25, DZ + 1.08, -1, 1.04), bend: 1 },
             { to: local(xMan, yMan, DZ, xB - 0.98, yMan - 0.1, DZ + 1.08, -1, 1.04), bend: 1 }] };
    var manFig = person(xMan, yMan, DZ, profileParts(profile(man), man), { face: -1, h: 1.04, wide: 1.5 });
    var mb = figBox(xMan, yMan, DZ, 1.04, 21);
    var youO = { lean: 4, head: 6, legs: [[-3, -1], [4, 1]],
      arms: [[-4, 4], { to: local(xYou, yYou, DZ, xB - 0.98, yYou + 0.1, DZ + 1.08, -1, 1), bend: 1 }] };
    var youFig = person(xYou, yYou, DZ, profileParts(profile(youO), youO), { face: -1, cls: 'you' });

    // where he is once you have acted: on the line, across the wheels' path
    var fallen = { lean: 0, head: 8, legs: [[-4, -2], [10, 6]], arms: [[-16, -8], [30, 20]], heavy: true, hat: 'cap' };
    var fp = P(xFall, 0.05, TZ);
    var fb0 = P(xFall - 1.0, 0.3, TZ), fb1 = P(xFall + 0.95, 0.3, TZ);
    var fewG = '<g id="sy-few"><g class="when-act">' +
      sprite(profileParts(profile(fallen), fallen), fp[0] + 50 * FS, fp[1] - 9 * FS, FS * 1.04, FS * 1.04, '', -90) +
      (MEANS ? bracket([fb0[0], fp[1] - 30 * FS, fb1[0], fp[1] + 2], 7) : '') +
      strike(fb0, fb1) + count([fp[0], fp[1] - 36 * FS], 1, 'middle') + '</g>' +
      '<g class="until-act">' + count([mb[2] + 16, mb[3] - 4], 1) + '</g></g>';

    var manyG = crew(five, [0, 3, 1, 2, 4]);
    var onDeck = '<g class="until-act">' + manFig + (MEANS ? bracket(mb) : '') + '</g>';

    return g + shade + pier(-YP) + trail(GEO.approach) + tram() + fewG + manyG + pier(YP) +
      deck + planks + railing(xB - 0.98) + youFig + onDeck + railing(xB + 0.98) + cut;
  }

  /* Night, in a ward cut open so it can be seen into. The corridor is this
     drawing's line: it runs from one edge of the plate to the other, as the
     track does in the scenes before it, and the instruments stand on it. */
  function scene_ward(){
    var RD = 3.5, WH = 2.15, CY0 = RD + 0.2, CY1 = RD + 1.95, n = Math.min(N, 6);
    var step = 9.2 / Math.max(1, n - 1), RW = 12.0;
    var bx = []; for (var i = 0; i < n; i++) bx.push(1.35 + i * step);
    var doorA = 6.75, doorB = 8.25, xCart = 7.0, yCorr = CY0 + 0.95;
    var chairs = [9.35, 10.0, 10.65], xS = chairs[2];
    frameAt(5.0, 0.98, 17.2, 6.75);
    var cs = spanX(CY1), cx0 = cs[0], cx1 = cs[1];

    var s = '';
    // the floor of the corridor, and the building standing on it
    s += box(-0.3, -0.3, -0.14, RW + 0.3, CY0, 0, 'lt') + box(cx0, CY0, -0.14, cx1, CY1, 0, 'lt');
    s += poly([P(0, 0, 0), P(RW, 0, 0), P(RW, RD, 0), P(0, RD, 0)], 'floor2');
    s += poly([P(cx0, CY0, 0), P(cx1, CY0, 0), P(cx1, CY1, 0), P(cx0, CY1, 0)], 'floor2');
    for (var tx = 1.2; tx < RW; tx += 1.2) s += wline([[tx, 0, 0], [tx, RD, 0]], 'lnf');
    for (var ty = 1.2; ty < RD; ty += 1.2) s += wline([[0, ty, 0], [RW, ty, 0]], 'lnf');
    s += wline([[cx0, CY1 - 0.22, 0], [cx1, CY1 - 0.22, 0]], 'ln') + wline([[cx0, CY1 - 0.3, 0], [cx1, CY1 - 0.3, 0]], 'ln');
    for (var qx = Math.ceil(cx0 / 1.2) * 1.2; qx < cx1; qx += 1.2) s += wline([[qx, CY0, 0], [qx, CY1 - 0.3, 0]], 'lnf');
    // back wall and the end wall, full height; the near walls cut at the sill
    s += box(-0.3, -0.3, 0, 0, RD, WH, 'bx');
    s += box(0, -0.3, 0, RW + 0.3, 0, WH, 'bx');
    // a rail at bed height, and the skirting
    s += box(0, 0, 0.92, RW, 0.03, 1.0, 'dk') + wline([[0, 0, 0.12], [RW, 0, 0.12]], 'lnf');
    // the windows: it is night outside, and the moon has got as far as the second
    for (var wk = 0; wk < n - 1; wk++){
      var wx = bx[wk] + step / 2 + 0.06, w0 = wx - 0.4, w1 = wx + 0.4;
      s += poly([P(w0 - 0.07, 0, 1.05), P(w1 + 0.07, 0, 1.05), P(w1 + 0.07, 0, 2.0), P(w0 - 0.07, 0, 2.0)], 'screen');
      s += poly([P(w0, 0, 1.12), P(w1, 0, 1.12), P(w1, 0, 1.94), P(w0, 0, 1.94)], 'night');
      if (wk === 1){ var mo = P(wx + 0.17, 0, 1.75); s += '<path class="moon" d="' + circ(mo, 0.075 * U) + '"/>'; }
      s += wline([[w0, 0, 1.52], [w1, 0, 1.52]], 'night-r') + wline([[wx, 0, 1.12], [wx, 0, 1.94]], 'night-r');
      s += box(w0 - 0.12, 0, 1.0, w1 + 0.12, 0.09, 1.05, 'bx');
    }

    // five beds, five people: each lies in their own way
    var many = '';
    bx.forEach(function(x, k){
      var b = '', y0 = 0.14, y1 = 2.2;
      b += ringOn(x - 0.05, 1.2, 0, 1.0, 1.35, 'pool');                              // the bed lamp, on the floor
      b += poly([P(x - 0.5, 0.2, 0), P(x + 0.62, 0.2, 0), P(x + 0.62, 2.34, 0), P(x - 0.5, 2.34, 0)], 'under');
      // the wall over the bed: a lamp, and the monitor
      var mx = x - 0.06, mz = 1.34;
      b += box(mx - 0.3, 0, mz, mx + 0.3, 0.12, mz + 0.42, 'cast');
      b += poly([P(mx - 0.25, 0.12, mz + 0.06), P(mx + 0.25, 0.12, mz + 0.06), P(mx + 0.25, 0.12, mz + 0.36), P(mx - 0.25, 0.12, mz + 0.36)], 'screen');
      var tr = [], base = mz + 0.2, xs = [-0.22, -0.13, -0.1, -0.08, -0.055, -0.03, 0.05, 0.08, 0.1, 0.125, 0.15, 0.22],
          zs = [0, 0, 0.025, -0.035, 0.11, -0.05, 0, 0.025, -0.035, 0.11, -0.05, 0];
      for (var j = 0; j < xs.length; j++) tr.push([mx + xs[j], 0.12, base + zs[j]]);
      b += wline(tr, 'ecg') + wline([[mx - 0.22, 0.12, base], [mx + 0.22, 0.12, base]], 'flat');
      // the locker, with something on it: flowers, a glass, a book, a glass, nothing
      b += box(x - 1.0, 0.04, 0, x - 0.6, 0.46, 0.66, 'bx');
      b += wline([[x - 0.95, 0.46, 0.42], [x - 0.65, 0.46, 0.42]], 'ln') + pa(dots([[x - 0.8, 0.46, 0.53], [x - 0.8, 0.46, 0.3]]), 'rivet');
      if (k === 0){
        b += cyl(x - 0.8, 0.24, 0.055, 0.66, 0.84, 'dk', 8);
        [[-0.1, 1.08], [0.0, 1.16], [0.1, 1.06]].forEach(function(f){
          b += wline([[x - 0.8, 0.24, 0.84], [x - 0.8 + f[0], 0.24, f[1]]], 'ln') + '<path class="leafy" d="' + circ(P(x - 0.8 + f[0], 0.24, f[1]), 3.4) + '"/>';
        });
      } else if (k === 2) b += box(x - 0.94, 0.14, 0.66, x - 0.68, 0.34, 0.71, 'cast') + box(x - 0.92, 0.15, 0.71, x - 0.69, 0.33, 0.75, 'dk');
      else if (k !== 4) b += cyl(x - 0.8, 0.26, 0.045, 0.66, 0.8, 'lt', 8);
      // the bed: legs on castors, a frame, a mattress, two pillows
      b += box(x - 0.52, 0.03, 0.2, x + 0.52, 0.12, 1.06, 'bx') + wline([[x - 0.42, 0.12, 0.96], [x + 0.42, 0.12, 0.96]], 'ln');
      [[x - 0.47, 0.22], [x + 0.43, 0.22], [x - 0.47, 2.1], [x + 0.43, 2.1]].forEach(function(c){
        b += box(c[0], c[1], 0.08, c[0] + 0.04, c[1] + 0.04, 0.4, 'cast') + discXZ(c[0] + 0.02, c[1] + 0.04, 0.05, 0.05, 'hub');
      });
      b += box(x - 0.5, y0, 0.36, x + 0.5, y1, 0.45, 'cast') + box(x - 0.48, y0, 0.45, x + 0.48, y1, 0.62, 'lt');
      b += box(x - 0.38, 0.16, 0.62, x + 0.38, 0.6, 0.74, 'bx');
      // who is in it. Head on the pillow, shoulders, then the blanket over them
      var side = k === 1 ? 1 : k === 3 ? -1 : 0, hx = x + side * 0.05, hp = P(hx, 0.42, 0.84), u = U / 54;
      var body = [], sL = P(x - 0.21, 0.8, 0.74), sR = P(x + 0.21, 0.8, 0.74);
      body.push({ d: circ(hp, 6.4 * u) });
      if (k === 0 || k === 3) body.push({ d: cap([hp[0] - 5, hp[1] - 0.5], [hp[0] - 5.4 + side, hp[1] + 6.5], 4.6, 3.4) }, { d: cap([hp[0] + 5, hp[1] - 0.5], [hp[0] + 5.6 + side, hp[1] + 6.5], 4.6, 3.4) });
      if (k === 2) body.push({ d: cap([hp[0] - 3.4, hp[1] - 4.6], [hp[0] + 3.4, hp[1] - 4.6], 3.4, 3.4) });
      body.push({ d: cap([hp[0], hp[1] + 4], P(x, 0.78, 0.76), 3.2, 4.6) });
      body.push({ d: cap(sL, sR, 5.4 * u, 5.4 * u) }, { d: cap(P(x - 0.15, 0.95, 0.74), P(x + 0.15, 0.95, 0.74), 7 * u, 7 * u) });
      body.push({ d: 'M' + qp([sL[0] + 9, sL[1] - 5]) + 'L' + qp([(sL[0] + sR[0]) / 2, sL[1] + 5]) + 'L' + qp([sR[0] - 9, sR[1] - 5]), det: true, c: 'fs' });
      b += sprite(body, 0, 0, 1, 1, '');
      // the blanket: turned down at the chest, a body and two feet under it
      var yb = 1.02;
      b += prismY([[x - 0.52, 0.46], [x + 0.52, 0.46], [x + 0.51, 0.66], [x + 0.3, 0.86], [x - 0.27, 0.87], [x - 0.5, 0.66]], yb, y1 - 0.02, 'cv');
      b += box(x - 0.51, yb - 0.02, 0.64, x + 0.51, yb + 0.16, 0.68, 'lt');
      b += poly([P(x - 0.51, yb, 0.68), P(x - 0.28, yb, 0.885), P(x + 0.31, yb, 0.875), P(x + 0.52, yb, 0.68), P(x + 0.52, yb + 0.2, 0.68), P(x + 0.31, yb + 0.2, 0.875), P(x - 0.28, yb + 0.2, 0.885), P(x - 0.51, yb + 0.2, 0.68)], 'cur');
      var kn = 0.12 + side * 0.06;
      b += wline([[x - 0.06 + side * 0.08, 1.34, 0.87], [x + side * 0.12, 1.62, 0.865], [x + 0.02, y1 - 0.05, 0.865]], 'cv-l') +
        wline([[x + kn, 1.42, 0.87], [x + 0.3, 1.6, 0.86], [x + 0.42, 1.82, 0.75]], 'cv-l') + wline([[x - 0.2, 1.7, 0.87], [x - 0.36, 1.86, 0.77]], 'cv-l');
      // an arm outside the blanket
      var arms = k === 2 ? [[[-0.25, 0.86], [-0.3, 1.2], [0.02, 1.32]], [[0.25, 0.86], [0.32, 1.18], [0.06, 1.36]]]
        : k === 1 ? [[[0.25, 0.86], [0.36, 1.2], [0.1, 1.46]]] : k === 3 ? [[[-0.25, 0.86], [-0.36, 1.2], [-0.12, 1.5]]]
        : k === 4 ? [[[-0.25, 0.86], [-0.37, 1.22], [-0.4, 1.56]]] : [[[0.25, 0.86], [0.38, 1.22], [0.42, 1.54]], [[-0.25, 0.86], [-0.34, 1.2], [-0.05, 1.4]]];
      var ap = [];
      arms.forEach(function(a){
        var p = a.map(function(c){ return P(x + c[0], c[1], Math.abs(c[0]) > 0.34 ? 0.84 : 0.91); });
        ap.push({ d: cap(p[0], p[1], 3.4, 2.9) }, { d: cap(p[1], p[2], 2.9, 2.2) }, { d: circ(p[2], 2.7) }, { d: limb(p[0], p[1], p[2], 2.8, 2.4, 1.8), det: true, c: 'fs' });
      });
      b += sprite(ap, 0, 0, 1, 1, '');
      // the footboard, and the chart that hangs on it
      b += box(x - 0.54, y1, 0.2, x + 0.54, y1 + 0.07, 0.86, 'bx') + wline([[x - 0.44, y1 + 0.07, 0.76], [x + 0.44, y1 + 0.07, 0.76]], 'ln');
      b += poly([P(x - 0.13, y1 + 0.08, 0.36), P(x + 0.13, y1 + 0.08, 0.36), P(x + 0.13, y1 + 0.08, 0.7), P(x - 0.13, y1 + 0.08, 0.7)], 'screen');
      b += box(x - 0.05, y1 + 0.07, 0.67, x + 0.05, y1 + 0.1, 0.73, 'cast');
      [0.6, 0.54, 0.48].forEach(function(z, m){ b += wline([[x - 0.08, y1 + 0.08, z], [x + (m === 2 ? 0.0 : 0.08), y1 + 0.08, z]], 'ln'); });
      // the stand: five feet, a pole, a bag, and the line down to an arm
      var px = x + 0.8, py = 0.62;
      for (var f = 0; f < 5; f++) b += wline([[px, py, 0.08], [px + 0.24 * Math.cos(f * 1.257 + 0.3), py + 0.24 * Math.sin(f * 1.257 + 0.3), 0.02]], 'cut');
      b += cyl(px, py, 0.02, 0.06, 1.86, 'cast', 6) + wline([[px - 0.13, py, 1.8], [px - 0.13, py, 1.86], [px + 0.13, py, 1.86], [px + 0.13, py, 1.8]], 'cut');
      b += poly([P(px - 0.21, py, 1.8), P(px - 0.05, py, 1.8), P(px - 0.05, py, 1.5), P(px - 0.13, py, 1.44), P(px - 0.21, py, 1.5)], 'screen');
      b += poly([P(px - 0.21, py, 1.66), P(px - 0.05, py, 1.66), P(px - 0.05, py, 1.5), P(px - 0.13, py, 1.44), P(px - 0.21, py, 1.5)], 'leafy');
      var t0 = P(px - 0.13, py, 1.44), t1 = P(px - 0.2, py + 0.2, 0.7), t2 = P(x + 0.34, 1.1, 0.88);
      b += '<path class="cut" d="M' + qp(t0) + 'C' + qp([t0[0], t0[1] + 34]) + ' ' + qp([t1[0], t1[1] + 8]) + ' ' + qp(t2) + '"/>';
      many += b;
      // a curtain between this bed and the next, drawn back to the wall
      if (k < n - 1){
        var qx2 = x + step - 1.2, z1 = 1.98, top = [], bot = [], c = '';
        many += box(qx2 - 0.015, 0, z1, qx2 + 0.015, 2.1, z1 + 0.03, 'cast');
        for (var fy = 0; fy <= 8; fy++){ var yy = 0.06 + fy * 0.085, wob = (fy % 2 ? 0.05 : -0.05); top.push(P(qx2 + wob * 0.5, yy, z1)); bot.push(P(qx2 + wob, yy, 0.22)); if (fy && fy < 8) c += pa(D([top[fy], bot[fy]], true), 'cur-l'); }
        many += poly(top.concat(bot.reverse()), 'cur') + c;
      }
    });
    // the strike runs along the foot of the beds
    var s0 = P(bx[0] - 0.6, 2.62, 0.02), s1 = P(bx[n - 1] + 0.6, 2.62, 0.02);
    var manyG = '<g id="sy-many">' + many + strike(s0, s1) + count([s1[0] + 6, s1[1] - 10], n) + '</g>';

    // the near walls, cut at the sill so the room can be seen into
    var CUT = 0.62, walls = '';
    walls += box(-0.3, RD, 0, doorA, RD + 0.2, CUT, 'bx') + box(doorB, RD, 0, RW + 0.3, RD + 0.2, CUT, 'bx');
    walls += box(RW, 0, 0, RW + 0.3, RD, CUT, 'bx');
    walls += wline([[-0.3, RD + 0.2, 0.1], [doorA, RD + 0.2, 0.1]], 'lnf') + wline([[doorB, RD + 0.2, 0.1], [RW + 0.3, RD + 0.2, 0.1]], 'lnf');
    walls += box(doorA - 0.08, RD - 0.02, 0, doorA, RD + 0.22, 0.9, 'cast') + box(doorB, RD - 0.02, 0, doorB + 0.08, RD + 0.22, 0.9, 'cast');

    // the corridor: three chairs on a rail, a bag under one of them, and the
    // stranger asleep in the last
    var corr = '';
    corr += poly([P(chairs[0] - 0.3, CY0 + 0.04, 0), P(chairs[2] + 0.36, CY0 + 0.04, 0), P(chairs[2] + 0.36, CY0 + 0.66, 0), P(chairs[0] - 0.3, CY0 + 0.66, 0)], 'under');
    chairs.forEach(function(cx, k){
      corr += box(cx - 0.02, CY0 + 0.12, 0.0, cx + 0.02, CY0 + 0.5, 0.4, 'cast');
      if (k === 1) corr += box(cx + 0.1, CY0 + 0.14, 0, cx + 0.5, CY0 + 0.4, 0.26, 'cv') + wline([[cx + 0.2, CY0 + 0.4, 0.26], [cx + 0.24, CY0 + 0.4, 0.34], [cx + 0.36, CY0 + 0.4, 0.34], [cx + 0.4, CY0 + 0.4, 0.26]], 'cut');
      corr += box(cx - 0.28, CY0 + 0.05, 0.5, cx + 0.28, CY0 + 0.1, 0.96, 'dk');
      corr += box(cx - 0.28, CY0 + 0.1, 0.4, cx + 0.28, CY0 + 0.56, 0.46, 'bx');
    });
    corr += box(chairs[0] - 0.3, CY0 + 0.28, 0.34, chairs[2] + 0.3, CY0 + 0.34, 0.4, 'cast');
    var sp = P(xS, CY0 + 0.66, 0), sb = [sp[0] - 15 * FS, sp[1] - 71 * FS, sp[0] + 15 * FS, sp[1] + 3];
    var f0 = P(xS - 0.5, CY0 + 0.86, 0.02), f1 = P(xS + 0.5, CY0 + 0.86, 0.02);
    var fewG = '<g id="sy-few">' + ringOn(xS, CY0 + 0.62, 0, 0.42, 0.24, 'shd') + sprite(frontParts({ sit: true }), sp[0], sp[1], FS, FS, '') +
      (MEANS ? bracket(sb) : '') + strike(f0, f1) + count([sb[2] + 16, sb[3] - 4], 1) + '</g>';

    // you, in the corridor, a hand on the cart
    var yx = xCart - 1.12, yy2 = CY0 + 0.9;
    var youO = { lean: 3, head: 8, legs: [[-5, -2], [6, 2]], arms: [{ to: local(yx, yy2, 0, xCart - 0.54, yCorr - 0.12, 1.1, 1, 1), bend: 1 }, { to: local(yx, yy2, 0, xCart - 0.54, yCorr + 0.14, 1.1, 1, 1), bend: 1 }], coat: true };
    var you = person(yx, yy2, 0, profileParts(profile(youO), youO), { cls: 'you' });

    // Nothing moves in this room. The instruments wait by the door, already
    // laid out; the three paths are one point, so the orchestrator's motion
    // is a stillness here and the trail it draws has no length.
    var here = P(xCart, yCorr, 0), still = 'M' + qp(here) + 'L' + qp(here);
    GEO.approach = still; GEO.stay = still; GEO.act = still; GEO.still = true;

    return s + manyG + walls + corr + fewG + you + trail(GEO.approach) + cartArt();
  }

  function scene_passenger(){
    // LN is the car's lane, the far one: it keeps left, heading +x. The crossing
    // stands far enough past the pillar that a car stopped at it is clear of it.
    var LN = -2.05, xp = 1.0, xC = 8.4, CF = 2.2;
    var xPark = xp - 3.6 - CF, xStart = xPark - 14;
    frameAt(2.6, -1.7, 18.3, 6.6);
    var sp = spanX(0), x0 = sp[0] - 2, x1 = sp[1] + 2;
    var s = '';
    // the road: two carriageways either side of a kerbed median, footways, a crossing
    s += poly([P(x0, -3.6, 0), P(x1, -3.6, 0), P(x1, 3.6, 0), P(x0, 3.6, 0)], 'road');
    s += box(x0, -5.6, 0, x1, -3.6, 0.14, 'lt') + box(x0, 3.6, 0, x1, 5.8, 0.14, 'lt');
    for (var kx = Math.ceil(x0 / 1.2) * 1.2; kx < x1; kx += 1.2){
      s += wline([[kx, 3.6, 0.14], [kx, 5.8, 0.14]], 'lnf') + wline([[kx, -5.6, 0.14], [kx, -3.6, 0.14]], 'lnf');
    }
    function band(xa, xb, ya, yb){ return poly([P(xa, ya, 0), P(xb, ya, 0), P(xb, yb, 0), P(xa, yb, 0)], 'paint'); }
    s += band(x0, x1, 3.32, 3.44) + band(x0, x1, -3.44, -3.32);                // edge lines
    s += band(xC - 2.25, xC - 1.95, -3.32, -0.62);                               // the stop line
    for (var zy = -3.25; zy < 3.3; zy += 0.9){
      if (Math.abs(zy + 0.22) < 0.62) continue;
      s += band(xC - 1.5, xC + 1.5, zy, zy + 0.45);
    }
    // along the far footway: a garden wall, trees, somewhere to sit; in the road, its covers
    var jj = '', wy = -5.6;
    s += box(x0, wy - 0.22, 0.14, x1, wy, 0.78, 'bx') + box(x0, wy - 0.28, 0.78, x1, wy + 0.05, 0.86, 'dk');
    [0.3, 0.46, 0.62].forEach(function(z){ jj += D([P(x0, wy, z), P(x1, wy, z)], true); });
    for (var jx = Math.ceil(x0 / 0.6) * 0.6; jx < x1; jx += 0.6) jj += D([P(jx, wy, 0.3), P(jx, wy, 0.46)], true) + D([P(jx + 0.3, wy, 0.46), P(jx + 0.3, wy, 0.62)], true);
    s += pa(jj, 'lnf') + env(tree(3.7, -4.75, 2.1) + tree(12.9, -4.75, 2.1) + tree(-9.6, -4.75, 2.1) +
      box(5.0, -5.2, 0.14, 5.06, -4.8, 0.54, 'cast') + box(6.5, -5.2, 0.14, 6.56, -4.8, 0.54, 'cast') + box(4.85, -5.24, 0.54, 6.7, -4.78, 0.6, 'bx') + box(4.85, -5.28, 0.72, 6.7, -5.24, 1.02, 'bx') +
      cyl(7.5, -4.95, 0.2, 0.14, 0.86, 'cast', 12) + cyl(7.5, -4.95, 0.22, 0.86, 0.92, 'dk', 12) +
      beacon(xC - 1.95, -3.85) + beacon(xC + 1.95, -3.85));
    s += ringOn(-2.4, 2.2, 0.005, 0.34, 0.34, 'cover') + ringOn(-2.4, 2.2, 0.005, 0.24, 0.24, 'cover') + ringOn(4.7, -2.5, 0.005, 0.34, 0.34, 'cover') + ringOn(4.7, -2.5, 0.005, 0.24, 0.24, 'cover');
    [-5.2, 3.2, 11.6].forEach(function(dx){ s += poly([P(dx, -3.3, 0.005), P(dx + 0.6, -3.3, 0.005), P(dx + 0.6, -3.05, 0.005), P(dx, -3.05, 0.005)], 'cover'); for (var g = 0.12; g < 0.6; g += 0.12) s += wline([[dx + g, -3.28, 0.005], [dx + g, -3.07, 0.005]], 'cut'); });
    // the median, broken for a refuge where the crossing meets it
    s += box(x0, -0.55, 0, xC - 1.6, 0.55, 0.15, 'lt') + box(xC + 1.6, -0.55, 0, x1, 0.55, 0.15, 'lt');

    // the pillar: a round concrete column on a footing, poured in lifts, going up
    // out of the drawing to whatever it carries
    function pillar(){
      var c = box(xp - 0.78, -0.55, 0.15, xp + 0.78, 0.55, 0.32, 'lt') + cyl(xp, 0, 0.52, 0.32, 16, 'bx', 18);
      for (var lz = 1.5; lz < 16; lz += 1.2){
        var pts = [];
        for (var k = 0; k <= 18; k++){
          var t = Math.atan2(-SA, CA) + Math.PI * k / 18;
          pts.push([xp + 0.52 * Math.cos(t), 0.52 * Math.sin(t), lz]);
        }
        c += wline(pts, 'ln');
      }
      // a plate on the side the traffic sees, and the bolts that hold the footing
      c += pa(dots([[xp - 0.62, 0.42, 0.32], [xp + 0.62, 0.42, 0.32], [xp - 0.62, -0.42, 0.32], [xp + 0.62, -0.42, 0.32]]), 'rivet');
      return '<g class="pil">' + c + '</g>';
    }

    // the five on the crossing: spaced evenly on the page, staggered across the lane
    var rows = [-2.6, -1.4, -2.3, -1.25, -2.8, -1.7, -2.05];
    var looks = [{ arms: 'phone', bow: 5, step: 1 }, { arms: 'down', bow: 3, step: -1, bag: true }, { arms: 'phone', bow: 6, step: -1, hair: true, skirt: true },
                 { arms: 'down', bow: 2, step: 1, child: true, pack: true }, { arms: 'phone', bow: 4, step: 0, hat: true }, { arms: 'down', bow: 3, step: 1 },
                 { arms: 'phone', bow: 4, step: -1 }];
    var ped = [], lo = 1e9, hi = -1e9, k;
    for (k = 0; k < N; k++){
      var sx = -0.27 * (N - 1) + 0.54 * k, yy = rows[k % rows.length];
      ped.push([(sx + yy * SA) / CA, yy]);
    }
    ped.forEach(function(p){ lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); });
    ped.forEach(function(p){ p[0] += xC - (lo + hi) / 2; });
    lo = xC - (hi - lo) / 2;
    var many = [];
    ped.forEach(function(p, k){
      var lk = looks[k % looks.length];
      many.push({ d: dep(p[0], p[1]), s: person(p[0], p[1], 0, frontParts(lk), { h: lk.child ? 0.66 : 1 + ((k * 37) % 5 - 2) * 0.014 }) });
    });
    many.sort(function(a, b){ return a.d - b.d; });
    var xr = xC + (xC - lo);
    var sm0 = P(lo - 0.45, LN, 0.01), sm1 = P(xr + 0.45, LN, 0.01);
    var manyG = '<g id="sy-many">' + many.map(function(m){ return m.s; }).join('') +
      strike(sm0, sm1) + count([sm1[0] + 8, sm1[1] - 8], N) + '</g>';

    // you, at the wheel on the right (+y, the near side), seen through the
    // glass; and your count rides with you
    var dO = { lean: -14, head: 10, legs: [[86, 22], [80, 18]],
      arms: [{ to: local(0.05, 0.6, 0.0, 0.6, 0.6, 0.96, 1, 0.98), bend: 1 }, { to: local(0.05, 0.6, 0.0, 0.64, 0.6, 1.02, 1, 0.98), bend: 1 }] };
    var dp = P(0.05, 0.6, 0.0);
    var driver = sprite(profileParts(profile(dO), dO), dp[0], dp[1], FS * 0.98, FS * 0.98, '');
    var wc = P(0.66, 0.6, 0.99);
    driver += '<path class="lev-c" d="M' + q(wc[0] - 3) + ' ' + q(wc[1] - 11) + 'L' + q(wc[0] + 2) + ' ' + q(wc[1] + 11) + '"/>';
    // the count rides over the roof: beside the car it would meet the pillar
    // when the car stops by it, or leave the plate when the car is parked
    var c0 = P(-2.0, 1.0, 0.01), c1 = P(2.0, 1.0, 0.01), cr = P(-0.6, 0, 1.47);
    var mine = '<g id="sy-few">' + strike(c0, c1) + count([cr[0], cr[1] - 22], 1, 'middle') + '</g>';

    GEO.approach = pathOf([[xStart, LN], [xPark, LN]], 0);
    GEO.stay = pathOf([[xPark, LN], [lo - 0.45 - CF, LN]], 0);
    // it cuts right, toward you, and stops with your corner of it at the pillar
    var swerve = [], endX = xp - 0.78 - 0.05 - CF, endY = -0.6;
    for (var t = 0; t <= 1.0001; t += 0.05){
      var e = t * t * (3 - 2 * t);
      swerve.push([xPark + (endX - xPark) * t, LN + (endY - LN) * e]);
    }
    GEO.act = pathOf(swerve, 0);

    // the pillar stands nearer than the far lane: the car passes behind it
    return s + trail(GEO.approach) + carArt(driver, mine) + pillar() + manyG;
  }

  /* Chapter two's chamber: four lives on one ground, in chapter one's world,
     drawn by the same hand. Everything a rule can change is here at once and
     hidden; veil.ts sets data-floor / data-door on the plate and .on on the
     sacks from chamberState() in story.js, and its CSS shows what is so.
       .heap[data-for]   sacks beside a life, or the year's one pile
       .fl-*, #sy-fall   what is under the weakest, and how far down they are
       .dr-*, #sy-guest  the door, and where the stranger stands to it       */
  /* The five again, close to. At the junctions people are silhouettes, because
     there you do not know them; these came the whole way with you, so they have
     faces, clothes of their own and something in their hands. Drawn facing you,
     at ease, feet at 0 and the crown near -100, in the paper's own greys. */
  var FRIENDS = {
    // counting on paper: a notebook and a pencil
    count: { top: 'b', leg: 'd', hair: 'crop', specs: true, tilt: 4,
      L: [[-11, -75], [-15, -61], [-5, -57]], R: [[11, -75], [16, -62], [7, -61]],
      hold: '<path class="fw" d="M-9 -66L3 -68.5L5 -54L-7 -51.5Z"/><path class="fn" d="M-6 -62.4L1 -63.8M-5.4 -59L1.6 -60.4M-4.8 -55.6L-0.6 -56.4"/><path class="fk" d="M3.4 -58.6L10 -66.4"/>' },
    // holding the line: hands in pockets, not to be hurried
    line: { top: 'd', leg: 'b', hair: 'bun', scarf: true, tilt: -2,
      L: [[-11, -75], [-16, -60], [-9.6, -47]], R: [[11, -75], [16, -60], [9.6, -47]], pockets: true },
    // looking after people: a mug of something hot, held out
    tend: { top: 'a', leg: 'd', hair: 'bob', apron: true, tilt: 5,
      L: [[-11, -75], [-14.6, -61], [-3, -58]], R: [[11, -75], [16.5, -63], [9, -59]],
      hold: '<path class="fw" d="M-0.6 -65.6L8 -65.6L7.4 -55.6L0 -55.6Z"/><path class="fn" d="M8 -63.4C12 -63.6 11.6 -57.4 7.6 -57.8"/><path class="fn" d="M2 -69C0.6 -71 3.4 -72.4 2 -74.6M5.4 -69C4 -71 6.8 -72.4 5.4 -74.6"/>' },
    // what would we agree to: an open hand
    agree: { top: 'c', leg: 'a', hair: 'curl', skirt: true, tilt: -4,
      L: [[-11, -75], [-15.4, -60], [-13.6, -46]], R: [[11, -75], [17, -63], [27, -68]] },
    // who you become: a book, with a finger keeping the place
    virtue: { top: 'a', leg: 'c', hair: 'grey', coat: true, tilt: 3,
      L: [[-11, -75], [-15.4, -60], [-13, -46]], R: [[11, -75], [16, -61], [6, -56]],
      hold: '<path class="fc" d="M-3.4 -66.6L7 -68L9 -52.6L-1.4 -51.2Z"/><path class="fn" d="M-1 -66.4L1 -51.8"/>' },

    /* chapter two's four, the lives you might be given. The same hand drew
       them: whoever you turn out to be is somebody. */
    // too sick to work: in a chair, a blanket over the knees, a cup in both hands
    weakest: { sit: true, top: 'a', leg: 'c', hair: 'bob', scarf: true, tilt: 5,
      L: [[-11, -75], [-14.6, -62], [-3.4, -57.6]], R: [[11, -75], [14.6, -62], [6.4, -57.8]],
      hold: '<path class="fw" d="M-3 -64L4.6 -64L4 -54.6L-2.4 -54.6Z"/>' },
    // the stranger: a travelling coat, and both hands open, with nothing in them
    stranger: { top: 'c', leg: 'd', hair: 'swept', coat: true, scarf: true, tilt: -3,
      L: [[-11, -75], [-15.6, -61], [-20, -49]], R: [[11, -75], [15.6, -61], [20, -49]] },
    // the wide middle: an apron, a broom, a day like most days
    average: { top: 'b', leg: 'd', hair: 'crop', apron: true, tilt: 3,
      L: [[-11, -75], [-15.4, -60], [-13, -46]], R: [[11, -75], [17, -64], [17.6, -55]],
      hold: '<path class="fw" d="M17.4 -84L19.6 -84L20.4 -13L18.2 -13Z"/><path class="fc" d="M14.6 -13L24 -13L26 -0.6L12.6 -0.6Z"/><path class="fn" d="M17 -9L16.4 -1M21.4 -9L22 -1"/>' },
    // strong and able: a full basket, carried easily
    fortunate: { top: 'd', leg: 'b', hair: 'bun', tilt: -3,
      L: [[-11, -75], [-17.4, -62], [-11, -54]], R: [[11, -75], [17.4, -62], [11, -54]],
      hold: '<path class="fw" d="M-7.4 -60C-7.4 -65.4 -1.4 -65.4 -1.4 -60ZM-2.6 -60.4C-2.6 -67 4 -67 4 -60.4ZM2.6 -60C2.6 -65 8.4 -65 8.4 -60Z"/><path class="fb" d="M-11.6 -60.4L11.6 -60.4L9 -47L-9 -47Z"/><path class="fn" d="M-10.8 -56L10.8 -56M-9.8 -51.6L9.8 -51.6"/>' }
  };
  function friend(k, f){
    var o = FRIENDS[k], s = '';
    function p(c, d){ return '<path class="' + c + '" d="' + d + '"/>'; }
    var top = 'f' + o.top, leg = 'f' + o.leg;
    if (o.sit){
      s += p('fk', 'M-8.6 0.6C-9 -3 -4 -4 -1.6 -3.4L-1 0.6Z') + p('fk', 'M8.6 0.6C9 -3 4 -4 1.6 -3.4L1 0.6Z');
      s += p(leg, 'M-8 -20L-6.8 -2.8L-1.6 -2.8L-1 -20ZM8 -20L6.8 -2.8L1.6 -2.8L1 -20Z') + '<g transform="translate(0 27)">';
    } else {
    // shoes, legs
    s += p('fk', 'M-10.6 -0.4C-10.8 -4 -6 -5 -3 -4.4L-2.2 -0.4Z') + p('fk', 'M10.6 -0.4C10.8 -4 6 -5 3 -4.4L2.2 -0.4Z');
    if (o.skirt){
      s += p('fw', 'M-6.4 -30L-6 -4L-2.6 -4L-2 -30Z') + p('fw', 'M6.4 -30L6 -4L2.6 -4L2 -30Z');
      s += p(leg, 'M-8.4 -52L-13.4 -23C-6 -20.6 6 -20.6 13.4 -23L8.4 -52Z') + p('fn', 'M-4 -42L-6 -23.4M4 -42L6 -23.4');
    } else s += p(leg, 'M-9.4 -52L-8.4 -3.6L-2 -3.6L0 -40L2 -3.6L8.4 -3.6L9.4 -52Z');
    }
    // body
    s += p(top, o.coat ? 'M-4 -82C-9 -80.6 -12.6 -79.4 -13 -74L-13.6 -27C-5 -25 5 -25 13.6 -27L13 -74C12.6 -79.4 9 -80.6 4 -82Z'
                       : 'M-4 -82C-9 -80.6 -12.4 -79.4 -12.8 -74L-10.6 -47.6C-4 -45.8 4 -45.8 10.6 -47.6L12.8 -74C12.4 -79.4 9 -80.6 4 -82Z');
    if (o.coat) s += p('fn', 'M0 -73L0.4 -26M-4 -82L0 -73L4 -82M-9.4 -45L-4.4 -45M4.4 -45L9.4 -45');
    else if (o.apron) s += p('fw', 'M-6 -73L6 -73L7.6 -61L9.4 -34C3 -32.4 -3 -32.4 -9.4 -34L-7.6 -61Z') + p('fn', 'M-6 -73L-5 -81M6 -73L5 -81');
    else s += p('fn', 'M-3.8 -82C-2.4 -78.4 2.4 -78.4 3.8 -82');
    // the blanket, over the lap and down to the shins
    if (o.sit) s += p('fb', 'M-11.6 -55C-13.4 -50 -13.6 -40 -12.4 -34.4C-5 -32.6 5 -32.6 12.4 -34.4C13.6 -40 13.4 -50 11.6 -55C5 -57 -5 -57 -11.6 -55Z') + p('fn', 'M-12.8 -38.6C-5 -36.8 5 -36.8 12.8 -38.6M-5 -54L-5.6 -37.4M5 -54L5.6 -37.4');
    // arms: a sleeve, then a hand
    [o.L, o.R].forEach(function(a, i){
      var far = Math.atan2(a[2][1] - a[1][1], a[2][0] - a[1][0]);
      if (!(o.pockets)) s += p('fw', circ([a[2][0] + Math.cos(far) * 1.8, a[2][1] + Math.sin(far) * 1.8], 2.7));
      if (i === 1 && o.hold) s += o.hold + p('fw', circ([a[2][0] + Math.cos(far) * 1.4, a[2][1] + Math.sin(far) * 1.4], 2.5));
      s += p(top, limb(a[0], a[1], a[2], 3.7, 3.3, 2.7));
    });
    if (o.pockets) s += p('fn', 'M-12 -48L-7 -46.4M12 -48L7 -46.4');
    // neck, head, and a face: two eyes and only the start of a smile, since nothing here is cheerful
    s += p('fw', 'M-2.8 -86L-2.8 -80.6C-1.4 -79 1.4 -79 2.8 -80.6L2.8 -86Z');
    if (o.scarf) s += p('fb', 'M-5.4 -83.4C-2 -80.6 2 -80.6 5.4 -83.4L6 -79.4C2 -76.4 -2 -76.4 -6 -79.4Z') + p('fb', 'M2 -78L6 -78.6L7 -66L3 -65.6Z');
    var h = '';
    if (o.hair === 'bob') h += p('fk', 'M-9 -92C-9.6 -103 9.6 -103 9 -92L9.4 -84.6C7 -83.4 -7 -83.4 -9.4 -84.6Z');
    if (o.hair === 'bun') h += p('fk', circ([0, -104.6], 3.8));
    if (o.hair === 'curl') h += p('fk', [[-7.6, -90], [-8, -95.4], [-4.6, -100], [0, -101.4], [4.6, -100], [8, -95.4], [7.6, -90]].map(function(c){ return circ(c, 4); }).join(''));
    h += p('fw', 'M-7 -94C-7 -101.6 7 -101.6 7 -94C7 -88.4 4 -84.4 0 -84.4C-4 -84.4 -7 -88.4 -7 -94Z');
    if (o.hair === 'crop') h += p('fk', 'M-7.4 -93.6C-8.6 -103.6 8.6 -103.6 7.4 -93.6C6.6 -96.6 4 -97.8 0 -97.8C-4 -97.8 -6.6 -96.6 -7.4 -93.6Z');
    if (o.hair === 'bun' || o.hair === 'bob' || o.hair === 'curl') h += p('fk', 'M-7.4 -93C-8 -103 8 -103 7.4 -93C6.4 -96.4 3 -98.4 -1.6 -98.2C-4.4 -97.6 -6.6 -96 -7.4 -93Z');
    if (o.hair === 'swept') h += p('fk', 'M-7.6 -90.6C-9.6 -103.6 6.6 -106.4 8.4 -96.4C8.6 -94 8.2 -92 7.6 -90.6C7.4 -93.6 6.6 -95.6 5 -97C1 -95 -4 -95 -6.4 -96C-7.2 -94.4 -7.4 -92.6 -7.6 -90.6Z');
    if (o.hair === 'grey') h += p('fc', 'M-7.4 -92.6C-9.4 -104 9 -105 7.4 -92.6C7 -96 5 -98 2 -97.4C-1 -99 -6.4 -97.4 -7.4 -92.6Z');
    h += '<circle class="fe" cx="-2.7" cy="-92.4" r=".95"/><circle class="fe" cx="2.7" cy="-92.4" r=".95"/>' + p('fs2', 'M-1.7 -88.5C-0.8 -87.9 0.8 -87.9 1.7 -88.5');
    if (o.specs) h += '<circle class="fn" cx="-2.8" cy="-92.4" r="2.3"/><circle class="fn" cx="2.8" cy="-92.4" r="2.3"/>';
    s += '<g transform="rotate(' + (o.tilt || 0) + ' 0 -84)">' + h + '</g>' + (o.sit ? '</g>' : '');
    var z = FS * 1.14;
    return '<g class="friend" transform="translate(' + q(f[0]) + ' ' + q(f[1]) + ') scale(' + q3(z) + ')">' + s + '</g>';
  }

  /* The five who rode along, off the trolley now and standing by it; in chapter
     two, at the table where the rules were written. counts.from and
     counts.pitch say where their columns of words are set, as shares of the
     window, so each one stands over what they say. */
  function scene_council(){
    var TABLE = counts.at === 'table', order = ['count', 'line', 'tend', 'agree', 'virtue'];
    if (TABLE) frameAt(0, 0.1, 17, 5.4); else frameAt(0, -0.55, 18, 6.5);
    var sp = spanX(0), s = '', w = VB[2] / U, pitch = (counts.pitch || 0.145) * w, y = 1.75;
    var left = VB[0] / U + (counts.from || 0.2) * w, last = (VB[1] + VB[3]);
    if (TABLE){
      s += box(sp[0] - 4, -2.6, -0.3, sp[1] + 4, 3.0, 0, 'lt');
      [-5.2, 0, 5.2].forEach(function(x){ s += box(x - 0.1, -0.75, 0, x + 0.1, -0.6, 0.8, 'dk') + box(x - 0.1, 0.3, 0, x + 0.1, 0.45, 0.8, 'dk'); });
      s += box(-6.2, -0.9, 0.8, 6.2, 0.6, 0.92, 'bx');
      // the three rules, on three sheets, and the pen put down
      [-3.6, 0.1, 3.8].forEach(function(x){
        s += poly([P(x - 0.42, -0.5, 0.925), P(x + 0.42, -0.5, 0.925), P(x + 0.42, 0.22, 0.925), P(x - 0.42, 0.22, 0.925)], 'screen');
        [-0.32, -0.16, 0, 0.12].forEach(function(l, k){ s += wline([[x - 0.3, l, 0.93], [x + (k === 3 ? 0.02 : 0.3), l, 0.93]], 'ln'); });
      });
      s += wline([[4.5, 0.2, 0.94], [4.95, -0.12, 0.94]], 'ecg');
    } else {
      s += env(fence(-5.2, sp[0], sp[1]) + tufts([[-7.4, -4.1], [-3.2, -3.7], [0.4, -4.3], [9.8, -3.6], [-6, 3.5], [1.6, 3.6], [6.6, 3.4]]));
      var line = frames(fnPts(function(){ return -1.5; }, sp[0], sp[1], 0.2));
      s += bedOf(line) + tiesOf(line) + railsOf(line);
      var o = P(5.6, -1.5, RZ);
      s += '<g transform="translate(' + q(o[0]) + ' ' + q(o[1]) + ')">' + tram() + '</g>';
    }
    order.forEach(function(k, i){
      var x = (left + i * pitch + y * SA) / CA, f = P(x, y, 0);
      s += '<g class="cv5" data-k="' + k + '">' +
        '<path class="lead" d="M' + q(f[0]) + ' ' + q(f[1] + 15) + 'V' + q(last) + '"/>' +
        ringOn(x, y, 0, 0.42, 0.24, 'shd') + friend(k, f) + '</g>';
    });
    return s;
  }

  function scene_lives(){
    var X = { weakest: -5.3, stranger: -1.9, average: 1.7, fortunate: 5.3 }, EDGE = -3.7, DEEP = -1.5;
    frameAt(0.35, -0.35, 14.6, 4.5);
    var sp = spanX(0), xa = sp[0] - 4, xb = sp[1] + 4, s = '';
    function ground(x0, x1, z, c){ return box(x0, -1.3, DEEP - 0.5, x1, 1.15, z, c); }
    // under the weakest: not yet written, a floor, a lower step, or a drop
    s += '<g class="fl fl-none">' + pa(D([P(xa, -1.3, 0), P(EDGE, -1.3, 0), P(EDGE, 1.15, 0), P(xa, 1.15, 0)]), 'phantom') + '</g>';
    s += '<g class="fl fl-worstoff">' + ground(xa, EDGE, 0, 'dk') + '</g>';
    s += '<g class="fl fl-sum">' + ground(xa, EDGE, -0.75, 'dk') + '</g>';
    s += '<g class="fl fl-desert">' + ground(xa, EDGE, DEEP, 'dk') + '</g>';
    s += ground(EDGE, xb, 0, 'dk');

    function sacks(who, cx, cy, n, wide){
      var o = '';
      for (var k = 0; k < n; k++){
        var c = k % wide, r = Math.floor(k / wide), x = cx + c * 0.56, z = r * 0.3;
        o += '<g class="sack">' + box(x - 0.26, cy - 0.2, z, x + 0.26, cy + 0.2, z + 0.28, 'sk') +
          wline([[x - 0.05, cy + 0.2, z + 0.02], [x - 0.05, cy + 0.2, z + 0.26]], 'tie-l') + '</g>';
      }
      return '<g class="heap" data-for="' + who + '">' + o + '</g>';
    }
    function life(id, art, b){ return '<g id="life-' + id + '" class="life">' + art + bracket(b, 11) + '</g>'; }

    // too sick to work: in a chair, which goes down with them
    var w = P(X.weakest, 0, 0);
    s += '<g id="sy-fall">' + life('weakest',
      ringOn(X.weakest, 0, 0, 0.5, 0.28, 'shd') +
      box(X.weakest - 0.36, -0.5, 0.42, X.weakest + 0.36, -0.42, 1.12, 'bx') + box(X.weakest - 0.36, -0.42, 0, X.weakest + 0.36, 0.02, 0.44, 'bx') +
      friend('weakest', [w[0], w[1] + 5]),
      [w[0] - 18 * FS, w[1] - 88 * FS, w[0] + 18 * FS, w[1] + 8]) +
      sacks('weakest', X.weakest + 0.95, 0.1, 4, 2) + '</g>';

    // the stranger: a wall with one door in it
    var dx = X.stranger + 0.35, wy = -0.75;
    s += box(dx - 1.45, wy - 0.12, 0, dx - 0.52, wy, 2.35, 'bx');
    s += poly([P(dx - 0.52, wy, 0), P(dx + 0.52, wy, 0), P(dx + 0.52, wy, 2.02), P(dx - 0.52, wy, 2.02)], 'inside');
    s += '<g class="dr dr-shut">' + box(dx - 0.52, wy - 0.08, 0, dx + 0.52, wy - 0.02, 2.02, 'cast') +
      pa(dots([[dx + 0.38, wy, 1.0]]), 'rivet') + '</g>';
    s += box(dx + 0.52, wy - 0.12, 0, dx + 1.3, wy, 2.35, 'bx') + box(dx - 0.52, wy - 0.12, 2.02, dx + 0.52, wy, 2.35, 'bx');
    s += '<g class="dr dr-open">' + poly([P(dx - 0.52, wy, 0), P(dx - 0.9, wy + 0.85, 0), P(dx - 0.9, wy + 0.85, 2.02), P(dx - 0.52, wy, 2.02)], 'leaf') + '</g>';
    s += '<g class="dr dr-ajar">' + poly([P(dx - 0.52, wy, 0), P(dx + 0.3, wy + 0.5, 0), P(dx + 0.3, wy + 0.5, 2.02), P(dx - 0.52, wy, 2.02)], 'leaf') +
      // the work that is asked first: a spade against the wall
      box(dx + 0.86, wy + 0.1, 0.3, dx + 0.91, wy + 0.15, 1.35, 'sk') + box(dx + 0.76, wy + 0.1, 0, dx + 1.01, wy + 0.14, 0.34, 'sk') + '</g>';
    // what they need to stand: a made bed, along the wall
    s += '<g class="dr dr-bed">' + box(dx + 0.65, -0.35, 0.18, dx + 2.1, 0.3, 0.42, 'bx') + box(dx + 0.95, -0.36, 0.42, dx + 2.1, 0.31, 0.5, 'sk') +
      box(dx + 0.68, -0.28, 0.42, dx + 0.92, 0.22, 0.54, 'bx') + '</g>';
    var g = P(dx, -0.1, 0);
    s += '<g id="sy-guest">' + life('stranger', ringOn(dx, -0.1, 0, 0.36, 0.22, 'shd') +
      friend('stranger', g), figBox(dx, -0.1, 0, 1.19, 18)) + '</g>';
    s += sacks('stranger', dx + 0.9, 0.1, 3, 2);

    // an ordinary life, at work
    s += life('average', ringOn(X.average, 0, 0, 0.36, 0.22, 'shd') + friend('average', P(X.average, 0, 0)), figBox(X.average, 0, 0, 1.19, 19));
    s += sacks('average', X.average + 0.85, 0.1, 3, 2);

    // strong, and born higher off the ground
    s += box(X.fortunate - 0.95, -0.75, 0, X.fortunate + 0.75, 0.6, 0.2, 'bx') + box(X.fortunate - 0.75, -0.55, 0.2, X.fortunate + 0.55, 0.4, 0.4, 'bx');
    s += life('fortunate', ringOn(X.fortunate, 0, 0.4, 0.36, 0.22, 'shd') + friend('fortunate', P(X.fortunate, 0, 0.4)), figBox(X.fortunate, 0, 0.4, 1.19, 17));
    s += sacks('fortunate', X.fortunate + 1.1, 0.1, 6, 2);

    // the year's whole work, before anyone has divided it
    s += sacks('pile', 3.0, 0.45, 9, 3);
    return s;
  }

  /* ---- dispatch ------------------------------------------------------- */
  var body;
  switch (id){
    case 'footbridge': body = scene_footbridge(); break;
    case 'loop':       body = railScene('loop'); break;
    case 'beloved':    body = railScene('beloved'); break;
    case 'ward':       body = scene_ward(); break;
    case 'passenger':  body = scene_passenger(); break;
    case 'council':    body = scene_council(); break;
    case 'lives':      body = scene_lives(); break;
    case 'switch':
    default:           body = railScene('switch'); break;
  }

  /* the plate's own edges: the line fades out at the sides rather than being
     cut, and nothing is drawn outside the box the plate gives us */
  var fx = VB[0], fy = VB[1], fw = VB[2], fh = VB[3], fade = Math.min(0.08, 1.1 * U / fw);
  var defs = '<defs>' +
    '<linearGradient id="' + UID + '-f" gradientUnits="userSpaceOnUse" x1="' + q(fx) + '" y1="0" x2="' + q(fx + fw) + '" y2="0">' +
      '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="' + q3(fade) + '" stop-color="#fff"/>' +
      '<stop offset="' + q3(1 - fade) + '" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<mask id="' + UID + '-m" maskUnits="userSpaceOnUse" x="' + q(fx) + '" y="' + q(fy) + '" width="' + q(fw) + '" height="' + q(fh) + '">' +
      '<rect x="' + q(fx) + '" y="' + q(fy) + '" width="' + q(fw) + '" height="' + q(fh) + '" fill="url(#' + UID + '-f)"/></mask>' +
    '</defs>';

  return '<svg id="sy-scene" viewBox="' + q(fx) + ' ' + q(fy) + ' ' + q(fw) + ' ' + q(fh) + '" ' +
    'preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" data-scene="' + id + '"' +
    ' data-approach="' + GEO.approach + '"' +
    ' data-stay="' + GEO.stay + '"' +
    ' data-act="' + GEO.act + '"' +
    ' data-tscale="' + GEO.tscale + '"' + (GEO.still ? ' data-still=""' : '') + '>' +
    defs + css +
    '<g id="sy-world" mask="url(#' + UID + '-m)">' + body + '</g>' +
  '</svg>';
}
