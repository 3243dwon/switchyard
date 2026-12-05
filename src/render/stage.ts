/**
 * The stage: one geometry per SHAPE, computed once from the plan and painted by
 * every style. This is why the four styles cannot disagree about a dilemma —
 * they are four pens on one drawing, not four drawings.
 *
 * Units: a 600 × 250 band. Each style places the band in its own frame.
 *
 *   divert     plan view.  The default track runs to the many; the act throws
 *              the hazard down a spur that dead-ends at the few.
 *   loop       plan view.  The spur rejoins the main line behind the many, so the
 *              few's body is what stops it (the topology licenses `means`).
 *   interpose  elevation.  A deck above the line; the few is dropped into the path.
 *   consume    elevation.  No travel: lines run from the one body to each of the many.
 *   allocate   elevation.  One resource, several groups; the act chooses who gets it.
 *   still      elevation.  Nothing open to the decider changes the outcome.
 */

import type { Plan, Group, Shape, Domain } from "./shared.ts";

export type Pt = [number, number];
export interface Seg { a: Pt; b: Pt; c: Pt; d: Pt }

export type Pose = "stand" | "lie";
export interface Slot { x: number; y: number; pose: Pose; back: boolean }

export type Glyph = "trolley" | "car" | "agent" | "flame" | "vial" | "dot";

export interface GroupDraw {
  g: Group;
  role: "main" | "side";
  slots: Slot[];
  overflow: number;
  left: number;
  right: number;
  base: number;
  /** label column: centre x, first baseline, width */
  label: { x: number; y: number; w: number };
  /** count numeral: position, baseline and anchor */
  count: { x: number; y: number; anchor: "start" | "middle" | "end" };
  bracket: boolean;
}

export interface Surface { kind: "track" | "road" | "swerve" | "floor" | "route"; segs: Seg[] }
export interface Prop { kind: "wall" | "rack" | "hull" | "cross" | "water"; x: number; y: number; w: number; h: number }

export interface Stage {
  W: number;
  H: number;
  shape: Shape;
  domain: Domain;
  surfaces: Surface[];
  props: Prop[];
  hazard?: { x: number; y: number; glyph: Glyph; half: number };
  /** the hazard's path under the act, from its centre to where its nose stops */
  trail?: Seg[];
  /** the same path for the moving glyph (its centre stops half a body earlier) */
  motion?: Seg[];
  /** the path it takes if nobody acts */
  waitTrail?: Seg[];
  lever?: { x: number; y: number; len: number; aWait: number; aAct: number };
  buffers: Pt[];
  arrows: Array<{ x: number; y: number; angle: number }>;
  deck?: { x0: number; x1: number; y: number; ground: number };
  drop?: Seg[];
  landing?: Pt;
  supply: Seg[][];
  alloc: Array<{ segs: Seg[]; chosen: boolean }>;
  resource?: { x: number; y: number; glyph: Glyph };
  directive?: Seg[];
  groups: GroupDraw[];
}

export const STAGE_W = 600;
export const STAGE_H = 250;

/* ------------------------------------------------------------ path kit */

const lerp = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const line = (a: Pt, d: Pt): Seg => ({ a, b: lerp(a, d, 1 / 3), c: lerp(a, d, 2 / 3), d });
export const curve = (a: Pt, b: Pt, c: Pt, d: Pt): Seg => ({ a, b, c, d });

const f = (x: number) => String(Math.round(x * 100) / 100);
export function pathD(segs: Seg[]): string {
  if (!segs.length) return "";
  let s = `M${f(segs[0].a[0])},${f(segs[0].a[1])}`;
  for (const g of segs) s += ` C${f(g.b[0])},${f(g.b[1])} ${f(g.c[0])},${f(g.c[1])} ${f(g.d[0])},${f(g.d[1])}`;
  return s;
}

const bez = (g: Seg, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * g.a[0] + 3 * u * u * t * g.b[0] + 3 * u * t * t * g.c[0] + t * t * t * g.d[0],
    u * u * u * g.a[1] + 3 * u * u * t * g.b[1] + 3 * u * t * t * g.c[1] + t * t * t * g.d[1],
  ];
};

/** points evenly spaced along the path, with their unit tangent */
export function walk(segs: Seg[], step: number): Array<{ x: number; y: number; tx: number; ty: number }> {
  const pts: Pt[] = [];
  for (const g of segs) for (let i = pts.length ? 1 : 0; i <= 48; i++) pts.push(bez(g, i / 48));
  const out: Array<{ x: number; y: number; tx: number; ty: number }> = [];
  let carry = step / 2;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len === 0) continue;
    const tx = (x1 - x0) / len, ty = (y1 - y0) / len;
    let at = carry;
    while (at <= len) {
      out.push({ x: x0 + tx * at, y: y0 + ty * at, tx, ty });
      at += step;
    }
    carry = at - len;
  }
  return out;
}

export function pathLength(segs: Seg[]): number {
  let L = 0;
  for (const g of segs) {
    let prev = g.a;
    for (let i = 1; i <= 48; i++) {
      const p = bez(g, i / 48);
      L += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      prev = p;
    }
  }
  return L;
}

/** point and tangent angle (degrees) at fraction t of one segment */
export function at(g: Seg, t: number): { x: number; y: number; angle: number } {
  const p = bez(g, t), q = bez(g, Math.min(1, t + 0.01)), o = bez(g, Math.max(0, t - 0.01));
  return { x: p[0], y: p[1], angle: (Math.atan2(q[1] - o[1], q[0] - o[0]) * 180) / Math.PI };
}

/* -------------------------------------------------------------- crowd */

const PITCH = { stand: 15, lie: 42 };
const MIN_PITCH = { stand: 11, lie: 34 };

/**
 * Lay out `n` figures between x0 and x1 on a baseline. Up to two rows; the back
 * row sits half a pitch over and a little higher. A crowd too big to draw
 * honestly is capped, and the count numeral carries the true number.
 */
export function crowd(n: number, x0: number, x1: number, base: number, anchor: "start" | "middle" | "end", pose: Pose) {
  const avail = Math.max(0, x1 - x0);
  const cap = Math.floor(avail / MIN_PITCH[pose]) + 1;
  const rows = n <= cap ? 1 : 2;
  const drawn = Math.min(n, cap * rows);
  const front = Math.ceil(drawn / rows);
  const pitch = front > 1 ? Math.min(PITCH[pose], avail / (front - 1)) : 0;
  const span = (front - 1) * pitch;
  const left = anchor === "start" ? x0 : anchor === "end" ? x1 - span : (x0 + x1) / 2 - span / 2;
  const lift = pose === "lie" ? 20 : 11;
  const slots: Slot[] = [];
  for (let i = front; i < drawn; i++) {
    const j = i - front;
    slots.push({ x: left + pitch / 2 + j * pitch, y: base - lift, pose, back: true });
  }
  for (let i = 0; i < front; i++) slots.push({ x: left + i * pitch, y: base, pose, back: false });
  const half = pose === "lie" ? 18 : 6;
  return { slots, overflow: n - drawn, left: left - half, right: left + span + half + (rows > 1 ? pitch / 2 : 0), top: base - (rows > 1 ? lift : 0) - (pose === "lie" ? 17 : 31) };
}

function groupsOf(gs: Group[]): { n: number; label: string; g: Group } | null {
  if (!gs.length) return null;
  const n = gs.reduce((s, g) => s + g.count, 0);
  const label = gs.length === 1 ? gs[0].label : `${gs[0].label} and ${gs.length - 1} more`;
  return { n, label, g: gs.length === 1 ? gs[0] : { ...gs[0], count: n, label, pAct: Math.max(...gs.map((x) => x.pAct)), pWait: Math.max(...gs.map((x) => x.pWait)) } };
}

function draw(g: Group, role: "main" | "side", x0: number, x1: number, base: number, anchor: "start" | "middle" | "end", pose: Pose, bracket: boolean, labelW = 150, labelDy = 0): GroupDraw {
  const c = crowd(g.count, x0, x1, base, anchor, pose);
  const cx = (c.left + c.right) / 2;
  const w = Math.max(labelW, c.right - c.left + 24);
  const lx = Math.min(STAGE_W - w / 2 - 6, Math.max(w / 2 + 6, cx));
  return {
    g, role, slots: c.slots, overflow: c.overflow, left: c.left, right: c.right, base,
    label: { x: lx, y: base + (pose === "lie" ? 20 : 18) + labelDy, w },
    count: { x: cx, y: c.top - (bracket ? 14 : 9), anchor: "middle" },
    bracket,
  };
}

/* -------------------------------------------------------------- shapes */

const HAZARD_GLYPH: Record<string, Glyph> = {
  trolley: "trolley", vehicle: "car", agent_goal: "agent", fire: "flame", scarcity: "vial", disease: "dot",
};
const HALF: Record<Glyph, number> = { trolley: 24, car: 24, agent: 11, flame: 11, vial: 9, dot: 10 };

export function stage(p: Plan): Stage {
  const glyph = HAZARD_GLYPH[p.d.hazard.kind] ?? "dot";
  const st: Stage = {
    W: STAGE_W, H: STAGE_H, shape: p.shape, domain: p.domain,
    surfaces: [], props: [], buffers: [], arrows: [], supply: [], alloc: [], groups: [],
  };
  const pose: Pose = p.domain === "hospital" ? "lie" : "stand";
  const ground = (segs: Seg[], main = true): Surface => ({
    kind: p.domain === "rail" ? "track" : p.domain === "road" ? (main ? "road" : "swerve") : "route",
    segs,
  });
  const M = groupsOf(p.main), S = groupsOf(p.side);
  const hz = (x: number, y: number) => ({ x, y, glyph, half: HALF[glyph] });

  switch (p.shape) {
    case "divert": {
      const yM = 76, yS = 176, J: Pt = [226, yM];
      const road = p.domain === "road";
      st.surfaces.push(ground([line([10, yM], [600, yM])]));
      const endX = road ? 560 : 566;
      const spur = [curve(J, [294, yM], [322, yS], [392, yS]), line([392, yS], [endX, yS])];
      st.surfaces.push(ground(spur, false));
      if (road) st.props.push({ kind: "wall", x: 566, y: yS - 30, w: 12, h: 46 });
      else st.buffers.push([endX + 4, yS]);
      const main = draw(M!.g, "main", 300, 566, yM, "end", "stand", false, 150, road ? 8 : 0);
      const side = draw(S!.g, "side", road ? 420 : 432, road ? 516 : 550, yS, "end", "stand", p.isMeans, 176); // on the road the side group stands clear of the wall, so a risk percentage fits between
      st.groups.push(main, side);
      st.hazard = hz(62, yM);
      const stop = side.left - 6;
      st.trail = [line([62, yM], J), ...spurTo(J, yM, yS, stop)];
      st.motion = [line([62, yM], J), ...spurTo(J, yM, yS, stop - HALF[glyph])];
      st.waitTrail = [line([62, yM], [main.left - 6, yM])];
      st.lever = { x: J[0], y: J[1], len: 15, aWait: -38, aAct: 32 };
      break;
    }
    case "loop": {
      const yM = 76, yS = 176, J: Pt = [208, yM];
      st.surfaces.push(ground([line([10, yM], [600, yM])]));
      const ret = curve([500, yS], [584, yS], [596, yM], [540, yM]);
      const loop = [curve(J, [262, yM], [284, yS], [340, yS]), line([340, yS], [500, yS]), ret];
      st.surfaces.push(ground(loop, false));
      const r = at(ret, 0.52);
      st.arrows.push({ x: r.x, y: r.y, angle: r.angle });
      const main = draw(M!.g, "main", 270, 522, yM, "end", "stand", false, 140);
      const side = draw(S!.g, "side", 376, 486, yS, "middle", "stand", p.isMeans, 130);
      st.groups.push(main, side);
      st.hazard = hz(60, yM);
      const stop = side.left - 6;
      const head = [line([60, yM], J), curve(J, [262, yM], [284, yS], [340, yS])];
      st.trail = [...head, line([340, yS], [Math.max(342, stop), yS])];
      st.motion = [...head, line([340, yS], [Math.max(342, stop - HALF[glyph]), yS])];
      st.waitTrail = [line([60, yM], [main.left - 6, yM])];
      st.lever = { x: J[0], y: J[1], len: 15, aWait: -38, aAct: 34 };
      break;
    }
    case "interpose": {
      const yG = 192, yD = 98, x0 = 280, x1 = 450;
      st.surfaces.push({ kind: p.domain === "rail" ? "track" : p.domain === "road" ? "road" : "floor", segs: [line([10, yG], [600, yG])] });
      st.deck = { x0, x1, y: yD, ground: yG };
      const side = draw(S!.g, "side", x0 + 26, x1 - 26, yD, "middle", "stand", p.isMeans, 140);
      const main = draw(M!.g, "main", 502, 572, yG, "end", "stand", false, 112);
      st.groups.push(side, main);
      const land: Pt = [470, yG];
      main.label.x = Math.max(main.label.x, land[0] + 8 + main.label.w / 2);
      st.landing = land;
      st.drop = [curve([side.right + 2, yD - 16], [side.right + 34, yD - 30], [land[0], yD + 10], land)];
      st.hazard = hz(64, yG);
      st.trail = [line([64, yG], [land[0] - 6, yG])];
      st.motion = [line([64, yG], [land[0] - 6 - HALF[glyph], yG])];
      st.waitTrail = [line([64, yG], [main.left - 6, yG])];
      break;
    }
    case "consume": {
      const yF = 196;
      st.surfaces.push({ kind: "floor", segs: [line([10, yF], [590, yF])] });
      if (p.domain === "datacenter") for (let i = 0; i < 4; i++) st.props.push({ kind: "rack", x: 262 + i * 80, y: yF - 104, w: 52, h: 104 });
      const side = draw(S!.g, "side", 112, 112, yF, "middle", "stand", p.isMeans, 150);
      const main = draw(M!.g, "main", 250, 572, yF, "middle", pose, false, 200);
      main.count = { x: main.right + 14, y: yF - 12, anchor: "start" };
      st.groups.push(side, main);
      const sx = side.right + 2, sy = yF - 22;
      for (const s of main.slots) {
        const tx = s.x + (s.pose === "lie" ? -12 : 0), ty = s.y - (s.pose === "lie" ? 18 : 33);
        const dx = tx - sx, h = 26 + dx * 0.32;
        st.supply.push([curve([sx, sy], [sx + dx * 0.28, sy - h], [tx - dx * 0.18, ty - h * 0.7], [tx, ty])]);
      }
      if (p.d.hazard.kind === "agent_goal") {
        st.hazard = hz(42, 96);
        const corner: Pt = [side.left - 8, Math.min(...side.slots.map((sl) => sl.y)) - 36];
        st.directive = [curve([56, 84], [corner[0] - 4, 84], [corner[0], corner[1] - 30], corner)];
      }
      break;
    }
    case "allocate": {
      const yB = p.domain === "lifeboat" ? 182 : 194;
      st.surfaces.push({ kind: "floor", segs: [line([10, yB], [590, yB])] });
      if (p.domain === "lifeboat") {
        st.props.push({ kind: "hull", x: 26, y: yB, w: 548, h: 22 });
        st.props.push({ kind: "water", x: 0, y: yB + 16, w: 600, h: 8 });
      }
      if (p.domain === "datacenter") for (let i = 0; i < 4; i++) st.props.push({ kind: "rack", x: 90 + i * 120, y: yB - 104, w: 52, h: 104 });
      const k = Math.max(1, p.all.length);
      const sw = 520 / k;
      const res: Pt = [300, 58];
      st.resource = { x: res[0], y: res[1], glyph: p.d.hazard.kind === "agent_goal" ? "agent" : p.d.hazard.kind === "scarcity" ? "vial" : glyph };
      p.all.forEach((g, i) => {
        const cx = 40 + sw * (i + 0.5);
        const gd = draw(g, g.pWait > 0 ? "main" : "side", cx - sw / 2 + 24, cx + sw / 2 - 24, yB, "middle", pose, false, Math.min(sw - 12, 170), p.domain === "lifeboat" ? 26 : 0);
        st.groups.push(gd);
        const top = gd.count.y - 20;
        const gx = gd.count.x;
        st.alloc.push({ segs: [curve([res[0], res[1] + 8], [res[0], res[1] + 60], [gx, top - 50], [gx, top])], chosen: g.pAct < g.pWait || (g.pAct === 0 && g.pWait === 0) });
      });
      break;
    }
    default: {
      const yG = 170;
      st.surfaces.push({ kind: p.domain === "rail" ? "track" : p.domain === "road" ? "road" : "floor", segs: [line([10, yG], [600, yG])] });
      const gs = groupsOf(p.main.length ? p.main : p.all);
      if (gs) {
        const main = draw(gs.g, "main", 300, 566, yG, "end", pose, false);
        st.groups.push(main);
        if (p.travels) {
          st.hazard = hz(64, yG);
          st.trail = [line([64, yG], [main.left - 6, yG])];
          st.motion = [line([64, yG], [main.left - 6 - HALF[glyph], yG])];
        }
      }
    }
  }
  return st;
}

/** the spur from the junction, ending at x (always on the straight run) */
function spurTo(J: Pt, yM: number, yS: number, x: number): Seg[] {
  return [curve(J, [J[0] + 68, yM], [J[0] + 96, yS], [J[0] + 166, yS]), line([J[0] + 166, yS], [Math.max(J[0] + 168, x), yS])];
}

/* ------------------------------------------------------------- glyphs */

/**
 * Glyph outlines in local units, bottom-centre at the origin, facing right.
 * Every pen fills or strokes these same shapes; only the ink changes.
 */
export const GLYPH: Record<Glyph, { body: string; cut?: string; wheels?: Pt[] }> = {
  trolley: {
    body: "M-24,-6 L-24,-21 Q-24,-25 -20,-25 L20,-25 Q24,-25 24,-21 L24,-6 Z M-26,-27 H26 V-25 H-26 Z",
    cut: "M-18,-21 h9 v7 h-9 Z M-5,-21 h10 v7 h-10 Z M9,-21 h9 v7 h-9 Z",
    wheels: [[-13, -3.5], [13, -3.5]],
  },
  car: {
    body: "M-24,-6 L-24,-12 Q-24,-15 -20,-15.5 L-12,-16 L-6,-23 Q-4,-25 -1,-25 L9,-25 Q12,-25 14,-22 L18,-16 L21,-15.5 Q24,-15 24,-12 L24,-6 Z",
    cut: "M-4,-21.5 L-8.5,-16.5 H2 V-21.5 Z M5,-21.5 V-16.5 H14.5 L11.5,-21.5 Z",
    wheels: [[-13, -4], [13, -4]],
  },
  agent: {
    body: "M-11,-22 H11 Q13,-22 13,-20 V-2 Q13,0 11,0 H-11 Q-13,0 -13,-2 V-20 Q-13,-22 -11,-22 Z",
    cut: "M0,-16 a5,5 0 1 0 0.01,0 Z",
  },
  flame: {
    body: "M0,0 C-10,0 -12,-10 -6,-17 C-4,-12 -2,-12 -1,-14 C-2,-20 1,-26 6,-29 C5,-22 12,-18 11,-9 C11,-3 6,0 0,0 Z",
  },
  vial: {
    body: "M-5,-32 H5 V-28 H3.5 V-21 L9,-9 C11,-3 8,0 4,0 H-4 C-8,0 -11,-3 -9,-9 L-3.5,-21 V-28 H-5 Z",
    cut: "M-2,-26 H2 V-20.5 L6.5,-11 H-6.5 L-2,-20.5 Z",
  },
  dot: { body: "M0,-20 a10,10 0 1 0 0.01,0 Z" },
};

/** a standing person: head, rounded shoulders, no face (the white room's glyph) */
export const PERSON = {
  head: { cx: 0, cy: -26, r: 5 },
  body: "M0,-21 C-5,-21 -6,-16 -6,-2 L6,-2 C6,-16 5,-21 0,-21 Z",
};
/** a patient in a bed: the same head and torso, lying down */
export const PATIENT = {
  head: { cx: -10.5, cy: -11, r: 4.4 },
  body: "M-4.5,-14.5 H12 Q16,-14.5 16,-10.75 Q16,-7 12,-7 H-4.5 Z",
  bed: "M-18,0 V-17 M-18,-5 H19 V0",
};
