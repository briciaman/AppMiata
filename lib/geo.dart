// Geometry engine: wheel orientation from camber, toe, caster, KPI and steering,
// steering/Ackermann, and the simplified contact-patch model.
// Coordinates: x forward, y to the car's left, z up, millimetres.
import 'dart:math' as m;
import 'dart:ui' show Offset;
import 'model.dart';

const d2r = m.pi / 180;
const wb = 2265.0;
const trackF = 1410.0, trackR = 1430.0;
const lipF = 828.0, lipR = 835.0;
const hStock = 345.0, zRef = 625.0;
const loadF = 2620.0, loadR = 2420.0;

class V3 {
  final double x, y, z;
  const V3(this.x, this.y, this.z);
  V3 operator *(double k) => V3(x * k, y * k, z * k);
  V3 operator +(V3 o) => V3(x + o.x, y + o.y, z + o.z);
  double dot(V3 o) => x * o.x + y * o.y + z * o.z;
  V3 cross(V3 o) => V3(y * o.z - z * o.y, z * o.x - x * o.z, x * o.y - y * o.x);
  double get len => m.sqrt(x * x + y * y + z * z);
  V3 get unit => this * (1 / len);
}

V3 rx(V3 p, double a) {
  final c = m.cos(a), s = m.sin(a);
  return V3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
}

V3 rz(V3 p, double a) {
  final c = m.cos(a), s = m.sin(a);
  return V3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
}

/// Rodrigues rotation of p about unit axis k by angle a.
V3 rk(V3 p, V3 k, double a) {
  final c = m.cos(a), s = m.sin(a);
  return p * c + k.cross(p) * s + k * (k.dot(p) * (1 - c));
}

class Wheel {
  final List<V3> tyre, rim, hub;
  final double r, d, w, cy, cz, x0, side;
  final V3 ax, fw;
  final double camb, yaw, gap;
  double poke;
  final Axle a;
  Wheel(this.tyre, this.rim, this.hub, this.r, this.d, this.w, this.cy, this.cz, this.x0, this.side, this.ax, this.fw,
      this.camb, this.yaw, this.poke, this.gap, this.a);
}

Wheel wheel(Axle a, bool isF, double steer, double side, double x0) {
  final d = a.rim * 25.4 + 2 * a.tw * a.asp / 100, r = d / 2, w = a.tw, rr = a.rim * 12.7 + 12;
  final cy = (isF ? trackF : trackR) / 2 + (40 - a.et) + a.spacer, cz = r - 8;
  final phi = -a.camber * d2r, psi = -a.toe * d2r, st = (side > 0 ? steer : -steer) * d2r;
  final k = V3(-m.tan((isF ? a.caster : 0) * d2r), -m.tan((isF ? a.kpi : 0) * d2r), 1).unit;
  V3 rot(V3 p) {
    final q = rz(rx(p, phi), psi);
    return isF && st != 0 ? rk(q, k, st) : q;
  }

  V3 tr(V3 p) {
    final q = rot(p);
    return V3(x0 + q.x, side * (cy + q.y), cz + q.z);
  }

  final tyre = <V3>[], rim = <V3>[], hub = <V3>[];
  for (var i = 0; i < 48; i++) {
    final t = i / 48 * 2 * m.pi, c = m.cos(t), s = m.sin(t);
    tyre
      ..add(tr(V3(r * c, -w / 2, r * s)))
      ..add(tr(V3(r * c, w / 2, r * s)))
      ..add(tr(V3((r - 14) * c, -w / 2 - 6, (r - 14) * s)))
      ..add(tr(V3((r - 14) * c, w / 2 + 6, (r - 14) * s)));
    rim.add(tr(V3(rr * c, w / 2 - 4, rr * s)));
    hub.add(tr(V3(rr * .32 * c, w / 2 - 2, rr * .32 * s)));
  }
  final ax = rot(const V3(0, 1, 0)), fw = rot(const V3(1, 0, 0));
  var top = -1e9;
  for (final p in tyre) {
    if (p.z > cz + 0.6 * r) top = m.max(top, side * p.y);
  }
  return Wheel(tyre, rim, hub, r, d, w, cy, cz, x0, side, V3(ax.x, side * ax.y, ax.z), V3(fw.x, side * fw.y, fw.z),
      -m.asin(ax.z.clamp(-1.0, 1.0)) / d2r, m.atan2(side * fw.y, fw.x) / d2r, top - (isF ? lipF : lipR), a.height - r, a);
}

class Calc {
  final Wheel fl, fr, rl, rr;
  final double? ack, rad;
  final double dzf, dzr;
  Calc(this.fl, this.fr, this.rl, this.rr, this.ack, this.rad, this.dzf, this.dzr);
  double dz(double x) => dzr + (dzf - dzr) * (x + wb) / wb;
}

/// u: steering input -1..1, positive = left turn.
Calc calc(Setup c, double u) {
  final inner = u.abs() * c.lockI, kk = (c.lockI - c.lockO) / (c.lockI * c.lockI), outer = inner - kk * inner * inner;
  final dl = u >= 0 ? inner : -outer, dr = u >= 0 ? outer : -inner;
  final fl = wheel(c.f, true, dl, 1, 0), fr = wheel(c.f, true, dr, -1, 0);
  final rl = wheel(c.r, false, 0, 1, -wb), rr = wheel(c.r, false, 0, -1, -wb);
  double? ack, rad;
  if (u.abs() > 0.03) {
    final i = u > 0 ? fl : fr, o = u > 0 ? fr : fl;
    final yi = i.yaw.abs() * d2r, yo = o.yaw.abs() * d2r, t = 2 * fl.cy;
    final yoI = m.atan(1 / (1 / m.tan(yi) + t / wb));
    ack = (yi - yo) / (yi - yoI) * 100;
    final rm = wb / m.tan((yi + yo) / 2);
    rad = m.sqrt((rm + t / 2) * (rm + t / 2) + wb * wb) / 1000;
  }
  final f0 = wheel(c.f, true, 0, 1, 0);
  fl.poke = f0.poke;
  fr.poke = f0.poke;
  return Calc(fl, fr, rl, rr, ack, rad, fl.cz + c.f.height - zRef, rl.cz + c.r.height - zRef);
}

class Patch {
  final List<double> s, p;
  final double wt, l0, frac, inner, pmax;
  Patch(this.s, this.p, this.wt, this.l0, this.frac, this.inner, this.pmax);
  int get n => s.length;
}

Patch patch(Wheel w, Axle a, double load) {
  final wt = a.tw * 0.85, h = 7 * 1.8 / a.press, g = m.tan(w.camb * d2r);
  const n = 26;
  final s = List.generate(n, (i) => -wt / 2 + (i + .5) * wt / n);
  double tot(double c) => s.fold(0.0, (acc, v) => acc + m.max(0.0, c + v * g / h));
  var lo = 0.0, hi = 60.0;
  for (var i = 0; i < 40; i++) {
    final mid = (lo + hi) / 2;
    if (tot(mid) > n) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  final p = s.map((v) => m.max(0.0, lo + v * g / h)).toList();
  final l0 = load / (a.press * 1e5) * 1e6 / wt;
  var inn = 0.0;
  for (var i = 0; i < n; i++) {
    if (s[i] < 0) inn += p[i];
  }
  return Patch(s, p, wt, l0, p.where((v) => v > 0).length / n, inn / n * 100, p.reduce(m.max));
}

/// Convex hull (monotone chain).
List<Offset> hull(List<Offset> pts) {
  final p = [...pts]..sort((a, b) => a.dx != b.dx ? a.dx.compareTo(b.dx) : a.dy.compareTo(b.dy));
  double cr(Offset o, Offset a, Offset b) => (a.dx - o.dx) * (b.dy - o.dy) - (a.dy - o.dy) * (b.dx - o.dx);
  final lo = <Offset>[], up = <Offset>[];
  for (final q in p) {
    while (lo.length > 1 && cr(lo[lo.length - 2], lo.last, q) <= 0) {
      lo.removeLast();
    }
    lo.add(q);
  }
  for (final q in p.reversed) {
    while (up.length > 1 && cr(up[up.length - 2], up.last, q) <= 0) {
      up.removeLast();
    }
    up.add(q);
  }
  lo.removeLast();
  up.removeLast();
  return [...lo, ...up];
}
