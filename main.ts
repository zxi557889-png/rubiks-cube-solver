import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const FACES = 'URFDLB';
const [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];
const [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const f = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CF = [
  [f('U', 9), f('R', 1), f('F', 3)], [f('U', 7), f('F', 1), f('L', 3)],
  [f('U', 1), f('L', 1), f('B', 3)], [f('U', 3), f('B', 1), f('R', 3)],
  [f('D', 3), f('F', 9), f('R', 7)], [f('D', 1), f('L', 9), f('F', 7)],
  [f('D', 7), f('B', 9), f('L', 7)], [f('D', 9), f('R', 9), f('B', 7)],
];
const EF = [
  [f('U', 6), f('R', 2)], [f('U', 8), f('F', 2)], [f('U', 4), f('L', 2)], [f('U', 2), f('B', 2)],
  [f('D', 6), f('R', 8)], [f('D', 2), f('F', 8)], [f('D', 4), f('L', 8)], [f('D', 8), f('B', 8)],
  [f('F', 6), f('R', 4)], [f('F', 4), f('L', 6)], [f('B', 6), f('L', 4)], [f('B', 4), f('R', 6)],
];
const CC = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EC = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const BASIC = Object.freeze([
  { cp: [UBR, URF, UFL, ULB, DFR, DLF, DBL, DRB], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UB, UR, UF, UL, DR, DF, DL, DB, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [DFR, UFL, ULB, URF, DRB, DLF, DBL, UBR], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [FR, UF, UL, UB, BR, DF, DL, DB, DR, FL, BL, UR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [UFL, DLF, ULB, UBR, URF, DFR, DBL, DRB], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [UR, FL, UL, UB, DR, FR, DL, DB, UF, DF, BL, BR], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [URF, UFL, ULB, UBR, DLF, DBL, DRB, DFR], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UR, UF, UL, UB, DF, DL, DB, DR, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, ULB, DBL, UBR, DFR, UFL, DLF, DRB], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [UR, UF, BL, UB, DR, DF, FL, DB, FR, UL, DL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, UFL, UBR, DRB, DFR, DLF, ULB, DBL], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [UR, UF, UL, BR, DR, DF, DL, BL, FR, FL, UB, DB], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
]);
class Cube {
  constructor(o) {
    this.cp = o ? o.cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = o ? o.co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = o ? o.ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = o ? o.eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  clone() { return new Cube(this); }
  cMul(m) {
    const cp = new Array(8), co = new Array(8);
    for (let to = 0; to < 8; to++) { const from = m.cp[to]; cp[to] = this.cp[from]; co[to] = (this.co[from] + m.co[to]) % 3; }
    this.cp = cp; this.co = co; return this;
  }
  eMul(m) {
    const ep = new Array(12), eo = new Array(12);
    for (let to = 0; to < 12; to++) { const from = m.ep[to]; ep[to] = this.ep[from]; eo[to] = (this.eo[from] + m.eo[to]) % 2; }
    this.ep = ep; this.eo = eo; return this;
  }
  turn(m) {
    const face = BASIC[(m / 3) | 0];
    for (let k = 0; k <= m % 3; k++) this.cMul(face).eMul(face);
    return this;
  }
  apply(moves) { for (const m of moves) this.turn(m); return this; }
  solved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
  toFl() {
    const out = new Array(54);
    for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
    for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CF[i][(n + this.co[i]) % 3]] = CC[this.cp[i]][n];
    for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EF[i][(n + this.eo[i]) % 2]] = EC[this.ep[i]][n];
    return out.join('');
  }
  static fromFl(s) {
    if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
    for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
    const c = new Cube();
    const seenC = new Set();
    for (let i = 0; i < 8; i++) {
      let ori = 0;
      while (ori < 3 && s[CF[i][ori]] !== 'U' && s[CF[i][ori]] !== 'D') ori++;
      if (ori === 3) return null;
      const col1 = s[CF[i][(ori + 1) % 3]];
      const col2 = s[CF[i][(ori + 2) % 3]];
      const j = CC.findIndex((cc) => cc[0] === s[CF[i][ori]] && cc[1] === col1 && cc[2] === col2);
      if (j < 0 || seenC.has(j)) return null;
      seenC.add(j);
      c.cp[i] = j; c.co[i] = ori;
    }
    const seenE = new Set();
    for (let i = 0; i < 12; i++) {
      const a = s[EF[i][0]], b = s[EF[i][1]];
      let j = EC.findIndex((ec) => ec[0] === a && ec[1] === b);
      let o = 0;
      if (j < 0) { j = EC.findIndex((ec) => ec[0] === b && ec[1] === a); o = 1; }
      if (j < 0 || seenE.has(j)) return null;
      seenE.add(j);
      c.ep[i] = j; c.eo[i] = o;
    }
    if (c.toFl() !== s) return null;
    return c;
  }
}
const mName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
const Cnk = (n, k) => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) { s *= i; s /= j; }
  return s;
};
const fac = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const rotL = (a, l, r) => { const t = a[l]; for (let i = l; i < r; i++) a[i] = a[i + 1]; a[r] = t; };
const rotR = (a, l, r) => { const t = a[r]; for (let i = r; i > l; i--) a[i] = a[i - 1]; a[l] = t; };
function permIdx(corners, start, end, fromEnd = false) {
  const maxOur = end - start;
  const maxB = fac(maxOur + 1);
  const maxAll = corners ? 7 : 11;
  const name = corners ? 'cp' : 'ep';
  const our = new Array(maxOur + 1).fill(0);
  return {
    set(cube, index) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = index % maxB;
      let a = (index / maxB) | 0;
      const perm = cube[name];
      for (let i = 0; i <= maxAll; i++) perm[i] = -1;
      for (let j = 1; j <= maxOur; j++) {
        let k = b % (j + 1);
        b = (b / (j + 1)) | 0;
        while (k > 0) { rotR(our, 0, j); k--; }
      }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) {
          const c = Cnk(maxAll - j, x + 1);
          if (a - c >= 0) { perm[j] = our[maxOur - x]; a -= c; x--; }
        }
      } else {
        for (let j = maxAll; j >= 0; j--) {
          const c = Cnk(j, x + 1);
          if (a - c >= 0) { perm[j] = our[x]; a -= c; x--; }
        }
      }
      return cube;
    },
    get(cube) {
      const perm = cube[name];
      for (let i = 0; i <= maxOur; i++) our[i] = -1;
      let a = 0, b = 0, x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) {
          if (start <= perm[j] && perm[j] <= end) { a += Cnk(maxAll - j, x + 1); our[maxOur - x] = perm[j]; x++; }
        }
      } else {
        for (let j = 0; j <= maxAll; j++) {
          if (start <= perm[j] && perm[j] <= end) { a += Cnk(j, x + 1); our[x] = perm[j]; x++; }
        }
      }
      for (let j = maxOur; j >= 0; j--) {
        let k = 0;
        while (our[j] !== start + j) { rotL(our, 0, j); k++; }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    },
  };
}
const COORD = {
  twist: {
    set(cube, twist) {
      let parity = 0;
      for (let i = 6; i >= 0; i--) { const ori = twist % 3; twist = (twist / 3) | 0; cube.co[i] = ori; parity += ori; }
      cube.co[7] = (3 - (parity % 3)) % 3;
      return cube;
    },
    get(cube) { let v = 0; for (let i = 0; i <= 6; i++) v = 3 * v + cube.co[i]; return v; },
  },
  flip: {
    set(cube, flip) {
      let parity = 0;
      for (let i = 10; i >= 0; i--) { const ori = flip % 2; flip = (flip / 2) | 0; cube.eo[i] = ori; parity += ori; }
      cube.eo[11] = (2 - (parity % 2)) % 2;
      return cube;
    },
    get(cube) { let v = 0; for (let i = 0; i <= 10; i++) v = 2 * v + cube.eo[i]; return v; },
  },
  UDLF: permIdx(true, 0, 5),
  URUL: permIdx(false, 0, 2),
  UBDF: permIdx(false, 3, 5),
  URDF: permIdx(false, 0, 5),
  FRBR: permIdx(false, 8, 11, true),
};
const cPar = (cube) => {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (cube.cp[j] > cube.cp[i]) s++;
  return s % 2;
};
const coords = (cube) => {
  const frtobr = COORD.FRBR.get(cube);
  return {
    flip: COORD.flip.get(cube), twist: COORD.twist.get(cube), frtobr,
    slice: (frtobr / 24) | 0, parity: cPar(cube),
    urftodlf: COORD.UDLF.get(cube), urtoul: COORD.URUL.get(cube),
    ubtodf: COORD.UBDF.get(cube),
  };
};
const NT = 2187, NF = 2048, NFR = 11880, NS1 = 495, NS2 = 24;
const NUD = 20160, NRD = 20160, NRU = 1320, NBD = 1320, NP = 2;
const PM = [
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
];
const M2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN2 = new Uint8Array(18);
for (const m of M2) IN2[m] = 1;
const N1 = Array.from({ length: 7 }, (_, last) => {
  const out = [];
  for (let face = 0; face < 6; face++) if (last === 6 || (face !== last && face !== last - 3)) for (let p = 0; p < 3; p++) out.push(face * 3 + p);
  return Int8Array.from(out);
});
const N2 = Array.from({ length: 7 }, (_, last) => Int8Array.from(M2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3))));
const T = {};
function movTab(corners, coord, size) {
  const table = new Int32Array(size * 18);
  const cube = new Cube();
  const apply = corners ? 'cMul' : 'eMul';
  for (let i = 0; i < size; i++) {
    COORD[coord].set(cube, i);
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 3; k++) { cube[apply](BASIC[j]); table[i * 18 + j * 3 + k] = COORD[coord].get(cube); }
      cube[apply](BASIC[j]);
    }
  }
  return table;
}
function prunTab(size, moves, next) {
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  let done = 1;
  for (let depth = 0; done < size; depth++) {
    for (let i = 0; i < size; i++) {
      if (table[i] !== depth) continue;
      for (const m of moves) {
        const j = next(i, m);
        if (table[j] === 255) { table[j] = depth + 1; done++; }
      }
    }
  }
  return table;
}
function initT() {
  if (T.ready) return;
  T.twist = movTab(true, 'twist', NT);
  T.flip = movTab(false, 'flip', NF);
  T.FRBR = movTab(false, 'FRBR', NFR);
  T.UDLF = movTab(true, 'UDLF', NUD);
  T.URDF = movTab(false, 'URDF', NRD);
  T.URUL = movTab(false, 'URUL', NRU);
  T.UBDF = movTab(false, 'UBDF', NBD);
  T.merge = new Int32Array(336 * 336);
  const a = new Cube(), b = new Cube();
  for (let x = 0; x < 336; x++) {
    for (let y = 0; y < 336; y++) {
      COORD.URUL.set(a, x);
      COORD.UBDF.set(b, y);
      let v = 0;
      for (let i = 0; i < 8; i++) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) { v = -1; break; }
          b.ep[i] = a.ep[i];
        }
      }
      T.merge[x * 336 + y] = v === -1 ? -1 : COORD.URDF.get(b);
    }
  }
  const all = Array.from({ length: 18 }, (_, m) => m);
  T.sliceTwist = prunTab(NS1 * NT, all, (i, m) => {
    const slice = i % NS1, twist = (i / NS1) | 0;
    return T.twist[twist * 18 + m] * NS1 + ((T.FRBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceFlip = prunTab(NS1 * NF, all, (i, m) => {
    const slice = i % NS1, flip = (i / NS1) | 0;
    return T.flip[flip * 18 + m] * NS1 + ((T.FRBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceURFtoDLFParity = prunTab(NS2 * NUD * NP, M2, (i, m) => {
    const parity = i % 2, slice = ((i / 2) | 0) % NS2, c = ((i / 2 / NS2) | 0);
    return (T.UDLF[c * 18 + m] * NS2 + T.FRBR[slice * 18 + m]) * 2 + PM[parity][m];
  });
  T.sliceURtoDFParity = prunTab(NS2 * NRD * NP, M2, (i, m) => {
    const parity = i % 2, slice = ((i / 2) | 0) % NS2, c = ((i / 2 / NS2) | 0);
    return (T.URDF[c * 18 + m] * NS2 + T.FRBR[slice * 18 + m]) * 2 + PM[parity][m];
  });
  T.ready = true;
}
function mkSol(cube) {
  const c0 = coords(cube);
  const dist1 = (flip, twist, slice) => Math.max(T.sliceFlip[NS1 * flip + slice], T.sliceTwist[NS1 * twist + slice]);
  const dist2 = (urtodf, urftodlf, frtobr, parity) =>
    Math.max(T.sliceURtoDFParity[(NS2 * urtodf + frtobr) * 2 + parity], T.sliceURFtoDLFParity[(NS2 * urftodlf + frtobr) * 2 + parity]);
  const path = new Int8Array(64);
  let spent = 0, stop = false, budget = Infinity, p2used = 0;
  function phase2(depth, togo, urtodf, urftodlf, frtobr, parity, last) {
    if (++spent > budget) { stop = true; return false; }
    if (dist2(urtodf, urftodlf, frtobr, parity) === 0) { p2used = depth; return true; }
    if (togo === 0) return false;
    if (dist2(urtodf, urftodlf, frtobr, parity) > togo) return false;
    const next = N2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, T.URDF[urtodf * 18 + m], T.UDLF[urftodlf * 18 + m], T.FRBR[frtobr * 18 + m], PM[parity][m], (m / 3) | 0)) return true;
      if (stop) return false;
    }
    return false;
  }
  function trySplit(d1, d2max) {
    let found = null;
    const startPhase2 = (depth) => {
      let urftodlf = c0.urftodlf, frtobr = c0.frtobr, parity = c0.parity, urtoul = c0.urtoul, ubtodf = c0.ubtodf;
      for (let i = 0; i < depth; i++) {
        const m = path[i];
        urftodlf = T.UDLF[urftodlf * 18 + m];
        frtobr = T.FRBR[frtobr * 18 + m];
        parity = PM[parity][m];
        urtoul = T.URUL[urtoul * 18 + m];
        ubtodf = T.UBDF[ubtodf * 18 + m];
      }
      const urtodf = T.merge[urtoul * 336 + ubtodf];
      if (urtodf < 0) return;
      const d2min = dist2(urtodf, urftodlf, frtobr, parity);
      if (d2min > d2max) return;
      const last = depth === 0 ? 6 : (path[depth - 1] / 3) | 0;
      for (let d2 = d2min; d2 <= d2max; d2++) {
        if (phase2(depth, d2, urtodf, urftodlf, frtobr, parity, last)) { found = Array.from(path.subarray(0, p2used)); return; }
        if (stop) return;
      }
    };
    const phase1 = (depth, togo, flip, twist, slice, last) => {
      if (++spent > budget) { stop = true; return; }
      if (togo === 0) {
        if (dist1(flip, twist, slice) === 0 && (depth === 0 || !IN2[path[depth - 1]])) startPhase2(depth);
        return;
      }
      if (dist1(flip, twist, slice) > togo) return;
      const next = N1[last];
      for (let k = 0; k < next.length; k++) {
        const m = next[k];
        path[depth] = m;
        phase1(depth + 1, togo - 1, T.flip[flip * 18 + m], T.twist[twist * 18 + m], (T.FRBR[slice * 24 * 18 + m] / 24) | 0, (m / 3) | 0);
        if (stop || found) return;
      }
    };
    phase1(0, d1, c0.flip, c0.twist, c0.slice, 6);
    return found;
  }
  function tryTotal(Tt, b) {
    budget = b; stop = false;
    const before = spent;
    const d1min = dist1(c0.flip, c0.twist, c0.slice);
    for (let d1 = d1min; d1 <= Math.min(12, Tt); d1++) {
      const mv = trySplit(d1, Tt - d1);
      if (mv) return { moves: mv, spent: spent - before, stopped: false };
      if (stop) break;
    }
    return { moves: null, spent: spent - before, stopped: stop };
  }
  return { tryTotal };
}
const RN = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const RU = [[0, 0, -1], [0, 1, 0], [0, 1, 0], [0, 0, 1], [0, 1, 0], [0, 1, 0]];
const RV = [[1, 0, 0], [0, 0, -1], [1, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
const rpos = (f, r, c) => {
  const n = RN[f], u = RU[f], v = RV[f];
  return [3 * n[0] + (1 - r) * u[0] + (c - 1) * v[0], 3 * n[1] + (1 - r) * u[1] + (c - 1) * v[1], 3 * n[2] + (1 - r) * u[2] + (c - 1) * v[2]];
};
const rkey = (p) => p.join(',');
const rlookup = new Map();
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
  rlookup.set(rkey(rpos(f, r, c)) + '|' + rkey(RN[f]), 9 * f + 3 * r + c);
function mkRot(rot) {
  const perm = new Array(54), faceMap = new Array(6);
  for (let f = 0; f < 6; f++) {
    const n2 = rot(RN[f]);
    faceMap[f] = RN.findIndex((n) => n[0] === n2[0] && n[1] === n2[1] && n[2] === n2[2]);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const j = 9 * f + 3 * r + c;
      perm[j] = rlookup.get(rkey(rot(rpos(f, r, c))) + '|' + rkey(n2));
    }
  }
  return { perm, faceMap };
}
const ROTS = [
  mkRot(([x, y, z]) => [x, y, z]),
  mkRot(([x, y, z]) => [x, -z, y]),
  mkRot(([x, y, z]) => [-y, x, z]),
];
function rotF(s, rot) {
  const out = new Array(54);
  for (let j = 0; j < 54; j++) out[rot.perm[j]] = s[j];
  let res = '';
  for (let i = 0; i < 54; i++) res += FACES[rot.faceMap[FACES.indexOf(out[i])]];
  return res;
}
function relab(m, rot) {
  const f = (m / 3) | 0, p = m % 3;
  const inv = new Array(6);
  for (let i = 0; i < 6; i++) inv[rot.faceMap[i]] = i;
  return inv[f] * 3 + p;
}
function simp(moves) {
  const out = [];
  for (const m of moves) {
    const f = (m / 3) | 0, p = m % 3;
    if (out.length) {
      const l = out[out.length - 1], lf = (l / 3) | 0, lp = l % 3;
      if (lf === f) {
        const tot = ((lp + 1) + (p + 1)) % 4;
        out.pop();
        if (tot === 1) out.push(f * 3 + 0);
        else if (tot === 2) out.push(f * 3 + 1);
        else if (tot === 3) out.push(f * 3 + 2);
        continue;
      }
    }
    out.push(m);
  }
  return out;
}
const CB = 16000000;
const AC = 6000000;
const IC = 2000000;
function solve(cube) {
  let spentTotal = 0;
  let best = null, bestLen = 99, bestAxis = -1;
  const solvers = ROTS.map((rot) => {
    const rc = Cube.fromFl(rotF(cube.toFl(), rot));
    return { rot, S: mkSol(rc) };
  });
  for (let a = 0; a < solvers.length; a++) {
    const { rot, S } = solvers[a];
    for (const Tm of [22, 24, 26]) {
      if (spentTotal >= CB) break;
      const r = S.tryTotal(Tm, Math.min(IC, CB - spentTotal));
      spentTotal += r.spent;
      if (r.moves) {
        const back = simp(r.moves.map((m) => relab(m, rot)));
        if (cube.clone().apply(back).solved() && back.length < bestLen) { best = back; bestLen = back.length; bestAxis = a; }
        break;
      }
      if (r.stopped) break;
    }
  }
  if (!best) return null;
  const order = [bestAxis, 0, 1, 2].filter((v, i, arr) => arr.indexOf(v) === i);
  for (const a of order) {
    if (spentTotal >= CB) break;
    const { rot, S } = solvers[a];
    for (let Tm = bestLen - 1; Tm >= 15; Tm--) {
      if (spentTotal >= CB) break;
      const r = S.tryTotal(Tm, Math.min(AC, CB - spentTotal));
      spentTotal += r.spent;
      if (r.moves) {
        const back = simp(r.moves.map((m) => relab(m, rot)));
        if (cube.clone().apply(back).solved() && back.length < bestLen) { best = back; bestLen = back.length; }
      }
      if (r.stopped) break;
    }
  }
  return best;
}
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initT();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFl(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solve(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(mName).join(' ') + '\n');
}