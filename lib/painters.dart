// CustomPainters for the front, side and top views, the tyre section and the footprint.
// Everything is drawn in millimetres and scaled uniformly to fit the widget.
import 'dart:math' as m;
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'geo.dart';
import 'model.dart';

class Pal {
  final Color bg, body, ink, mute, tyre, rim, glass, red, cmp, dk, amber;
  const Pal(
      {required this.bg,
      required this.body,
      required this.ink,
      required this.mute,
      required this.tyre,
      required this.rim,
      required this.glass,
      required this.red,
      required this.cmp,
      this.dk = const Color(0xFF3B3F44),
      this.amber = const Color(0xFFE8A33A)});
  static Pal of(BuildContext c) {
    final dark = Theme.of(c).brightness == Brightness.dark;
    return dark
        ? const Pal(
            bg: Color(0xFF1A1D20),
            body: Color(0xFF2A2F35),
            ink: Color(0xFFE9E7E2),
            mute: Color(0xFF9AA0A6),
            tyre: Color(0xFF07080A),
            rim: Color(0xFF8B939B),
            glass: Color(0xFF3A4A58),
            red: Color(0xFFFF4D63),
            cmp: Color(0xFF5EA4FF))
        : const Pal(
            bg: Color(0xFFF6F5F2),
            body: Color(0xFFD4D1CA),
            ink: Color(0xFF16191C),
            mute: Color(0xFF5D6166),
            tyre: Color(0xFF202326),
            rim: Color(0xFFA9AFB6),
            glass: Color(0xFFB9C9D6),
            red: Color(0xFFCF1F36),
            cmp: Color(0xFF1B5FD1));
  }
}

/// Photo placed behind a view (mm coordinates of the view).
class Overlay {
  final ui.Image image;
  final double w, x, y, op;
  final bool flip;
  Overlay(this.image, this.w, this.x, this.y, this.op, this.flip);
}

enum CarView { front, side, top }

const viewBox = {
  CarView.front: Rect.fromLTWH(-1150, -1250, 2300, 1420),
  CarView.side: Rect.fromLTWH(-1000, -1250, 4300, 1420),
  CarView.top: Rect.fromLTWH(-1000, -1150, 4300, 2300),
};
const viewDir = {CarView.front: V3(1, 0, 0), CarView.side: V3(0, 1, 0), CarView.top: V3(0, 0, 1)};

Offset proj(CarView v, V3 p) => switch (v) {
      CarView.front => Offset(p.y, -p.z),
      CarView.side => Offset(-p.x, -p.z),
      CarView.top => Offset(-p.x, p.y),
    };

Path poly(List<Offset> p, {bool close = true}) {
  final path = Path()..moveTo(p[0].dx, p[0].dy);
  for (final q in p.skip(1)) {
    path.lineTo(q.dx, q.dy);
  }
  if (close) path.close();
  return path;
}

/// Closed Catmull-Rom spline through the points.
Path smooth(List<Offset> p) {
  final n = p.length, path = Path()..moveTo(p[0].dx, p[0].dy);
  for (var i = 0; i < n; i++) {
    final p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    final c1 = p1 + (p2 - p0) / 6, c2 = p2 - (p3 - p1) / 6;
    path.cubicTo(c1.dx, c1.dy, c2.dx, c2.dy, p2.dx, p2.dy);
  }
  return path..close();
}

List<Offset> pts(List<List<num>> l) => [for (final q in l) Offset(q[0].toDouble(), q[1].toDouble())];
List<Offset> mirY(List<Offset> p) => [...p, ...p.reversed.where((q) => q.dy != 0).map((q) => Offset(q.dx, -q.dy))];
List<Offset> mirX(List<Offset> p) => [...p, ...p.reversed.where((q) => q.dx != 0).map((q) => Offset(-q.dx, q.dy))];

// ---- Car shapes (mm) ----
final frontHalf = pts([[0, 662], [300, 666], [520, 692], [690, 708], [790, 672], [836, 590], [842, 470], [826, 330], [792, 228], [700, 172], [0, 166]]);
final topHalf = pts([[800, 0], [792, 250], [745, 510], [630, 712], [420, 812], [100, 840], [-300, 832], [-700, 812], [-1100, 798], [-1600, 804], [-2000, 824], [-2300, 842], [-2600, 832], [-2850, 782], [-3020, 650], [-3100, 400], [-3112, 0]]);
// Side profile traced from a stock NB1 photo (x forward from the front axle, z up).
final sideBody = pts([[863, 373], [844, 526], [774, 594], [633, 655], [437, 695], [213, 756], [-67, 802], [-348, 832], [-544, 857], [-768, 826], [-1329, 826], [-1777, 826], [-1889, 857], [-2254, 875], [-2450, 838], [-2674, 796], [-2842, 725], [-2904, 664], [-2932, 557], [-2982, 465], [-2988, 373], [-2954, 266], [-2870, 205], [-2590, 190], [-1973, 129], [-376, 129], [353, 144], [662, 144], [774, 190], [844, 282]]);
final sd = {
  'ws': pts([[-544, 857], [-1076, 1200], [-1194, 1178], [-1202, 1123], [-964, 838]]),
  'gl': pts([[-628, 869], [-1065, 1163], [-1149, 1144], [-947, 857]]),
  'seat1': pts([[-1502, 826], [-1511, 949], [-1567, 970], [-1623, 949], [-1637, 826]]),
  'seat2': pts([[-1693, 826], [-1707, 985], [-1771, 1001], [-1828, 970], [-1839, 826]]),
  'hl': pts([[704, 588], [633, 649], [493, 679], [432, 643], [451, 572], [633, 542]]),
  'tl': pts([[-2800, 725], [-2884, 741], [-2921, 679], [-2912, 572], [-2870, 563], [-2814, 633]]),
  'mir': pts([[-1034, 924], [-1217, 949], [-1259, 878], [-1217, 826], [-1048, 817]]),
  'stalk': pts([[-1020, 848], [-1090, 878]]),
  'door': pts([[-642, 802], [-642, 312], [-678, 263], [-740, 245], [-1693, 245], [-1755, 297], [-1791, 435], [-1800, 802]]),
  'handle': pts([[-1511, 695], [-1671, 695]]),
  'sill': pts([[-376, 184], [-1973, 184]]),
  'top': pts([[-1889, 857], [-2085, 887], [-2268, 869]]),
  'mf': pts([[544, 465], [404, 465], [404, 425], [544, 425]]),
  'mr': pts([[-2674, 465], [-2800, 465], [-2800, 425], [-2674, 425]]),
  'ex': pts([[-2814, 205], [-2940, 214]]),
};

Paint fill(Color c, [double op = 1]) => Paint()..color = c.withValues(alpha: c.a * op);
Paint stroke(Color c, double w, [double op = 1]) => Paint()
  ..color = c.withValues(alpha: c.a * op)
  ..style = PaintingStyle.stroke
  ..strokeWidth = w
  ..strokeCap = StrokeCap.round
  ..strokeJoin = StrokeJoin.round;

void dashed(Canvas c, Offset a, Offset b, Paint p, {double on = 30, double off = 20}) {
  final d = b - a, len = d.distance;
  if (len == 0) return;
  final u = d / len;
  for (var t = 0.0; t < len; t += on + off) {
    c.drawLine(a + u * t, a + u * m.min(t + on, len), p);
  }
}

void dashedPath(Canvas c, Path path, Paint p, {double on = 40, double off = 26}) {
  for (final mt in path.computeMetrics()) {
    for (var t = 0.0; t < mt.length; t += on + off) {
      c.drawPath(mt.extractPath(t, m.min(t + on, mt.length)), p);
    }
  }
}

void label(Canvas c, String s, Offset at, Color col, double size, {TextAlign align = TextAlign.center, bool bold = false}) {
  final tp = TextPainter(
      text: TextSpan(text: s, style: TextStyle(color: col, fontSize: size, fontWeight: bold ? FontWeight.w600 : FontWeight.w500)),
      textDirection: TextDirection.ltr)
    ..layout();
  final double dx = align == TextAlign.center ? -tp.width / 2 : (align == TextAlign.right ? -tp.width : 0.0);
  tp.paint(c, at + Offset(dx, -tp.height / 2));
}

class CarPainter extends CustomPainter {
  final CarView view;
  final Calc a;
  final Calc? b;
  final Pal pal;
  final Overlay? ov;
  CarPainter(this.view, this.a, this.b, this.pal, this.ov);

  @override
  void paint(Canvas canvas, Size size) {
    final vb = viewBox[view]!;
    final k = m.min(size.width / vb.width, size.height / vb.height);
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.translate((size.width - vb.width * k) / 2, (size.height - vb.height * k) / 2);
    canvas.scale(k);
    canvas.translate(-vb.left, -vb.top);
    final bodyOp = ov != null ? 0.12 : 1.0;
    if (ov != null) _overlay(canvas, ov!);
    switch (view) {
      case CarView.front:
        _front(canvas, bodyOp);
      case CarView.side:
        _side(canvas, bodyOp);
      case CarView.top:
        _top(canvas, bodyOp);
    }
    canvas.restore();
  }

  void _overlay(Canvas c, Overlay o) {
    final img = o.image, h = o.w * img.height / img.width;
    final dst = Rect.fromLTWH(o.x, o.y, o.w, h);
    c.save();
    if (o.flip) {
      c.translate(2 * o.x + o.w, 0);
      c.scale(-1, 1);
    }
    c.drawImageRect(img, Rect.fromLTWH(0, 0, img.width.toDouble(), img.height.toDouble()), dst,
        Paint()..color = Color.fromRGBO(0, 0, 0, o.op)..filterQuality = FilterQuality.medium);
    c.restore();
  }

  void _wheel(Canvas c, Wheel w, {bool dim = false}) {
    final pj = (V3 p) => proj(view, p);
    c.drawPath(poly(hull(w.tyre.map(pj).toList())), fill(pal.tyre, dim ? .55 : 1));
    if (w.ax.dot(viewDir[view]!) > 0.03) {
      c.drawPath(poly(hull(w.rim.map(pj).toList())), fill(pal.rim, dim ? .5 : 1));
      c.drawPath(poly(hull(w.hub.map(pj).toList())), fill(pal.tyre, .7));
    }
  }

  void _ghost(Canvas c, Wheel w) =>
      dashedPath(c, poly(hull(w.tyre.map((p) => proj(view, p)).toList())), stroke(pal.cmp, 12));

  Paint _bodyFill(double op, [double extra = 1]) => fill(pal.body, op * extra);

  void _front(Canvas c, double bop) {
    final dz = a.dzf;
    Offset f2(Offset p) => Offset(p.dx, -(p.dy + dz));
    List<Offset> mp(List<Offset> l) => l.map(f2).toList();
    List<Offset> neg(List<Offset> l) => l.map((p) => Offset(-p.dx, p.dy)).toList();
    c.drawLine(const Offset(-1150, 0), const Offset(1150, 0), stroke(pal.ink, 8));
    _wheel(c, a.rl, dim: true);
    _wheel(c, a.rr, dim: true);
    final head = pts([[220, 880], [222, 1030], [262, 1062], [398, 1062], [428, 1030], [430, 880]]);
    for (final p in [head, neg(head)]) {
      c.drawPath(smooth(mp(p)), fill(pal.dk));
    }
    c.drawPath(poly(mp(pts([[-662, 770], [662, 770], [592, 1112], [-592, 1112]]))), fill(pal.ink, .85));
    c.drawPath(poly(mp(pts([[-622, 792], [622, 792], [560, 1086], [-560, 1086]]))), fill(pal.glass, .7));
    final mirror = pts([[720, 862], [880, 868], [884, 936], [728, 934]]);
    for (final q in [1.0, -1.0]) {
      c.drawLine(f2(Offset(q * 640, 820)), f2(Offset(q * 730, 880)), stroke(pal.ink, 14));
      final path = smooth(mp(q > 0 ? mirror : neg(mirror)));
      c.drawPath(path, _bodyFill(bop));
      c.drawPath(path, stroke(pal.ink, 7));
    }
    final body = smooth(mp(mirX(frontHalf)));
    c.drawPath(body, _bodyFill(bop, .92));
    c.drawPath(body, stroke(pal.ink, 7));
    c.drawPath(
        Path()
          ..moveTo(f2(const Offset(-480, 698)).dx, f2(const Offset(-480, 698)).dy)
          ..quadraticBezierTo(f2(const Offset(0, 664)).dx, f2(const Offset(0, 664)).dy, f2(const Offset(480, 698)).dx,
              f2(const Offset(480, 698)).dy),
        stroke(pal.ink, 4, .5));
    for (final sd in [1.0, -1.0]) {
      final h = f2(Offset(sd * 612, 652)), ind = f2(Offset(sd * 612, 430));
      c.save();
      c.translate(h.dx, h.dy);
      c.rotate(sd * 7 * d2r);
      final r = Rect.fromCenter(center: Offset.zero, width: 276, height: 92);
      c.drawOval(r, fill(pal.glass));
      c.drawOval(r, stroke(pal.ink, 6));
      c.restore();
      final ri = Rect.fromCenter(center: ind, width: 144, height: 44);
      c.drawOval(ri, fill(pal.rim));
      c.drawOval(ri, stroke(pal.ink, 4));
    }
    c.drawOval(Rect.fromCenter(center: f2(const Offset(0, 330)), width: 600, height: 176), fill(pal.tyre, .85));
    _wheel(c, a.fl);
    _wheel(c, a.fr);
    for (final w in [a.fl, a.fr]) {
      final lx = w.side * lipF, ly = -(w.cz + w.a.height);
      c.drawLine(Offset(lx, ly - 60), Offset(lx, ly + 40), stroke(pal.red, 10));
      final ctr = Offset(w.side * w.cy, -w.cz), ang = w.camb * d2r * w.side;
      dashed(c, ctr + Offset(-m.sin(ang) * 420, m.cos(ang) * 420), ctr + Offset(m.sin(ang) * 420, -m.cos(ang) * 420),
          stroke(pal.red, 7), on: 26, off: 18);
      label(c, '${fmt(w.camb, 2)}°', Offset(ctr.dx, 110), pal.ink, 95, bold: true);
    }
    if (b != null) {
      _ghost(c, b!.fl);
      _ghost(c, b!.fr);
    }
  }

  void _side(Canvas c, double bop) {
    Offset s2(Offset p) => Offset(-p.dx, -(p.dy + a.dz(p.dx)));
    List<Offset> mp(List<Offset> l) => l.map(s2).toList();
    c.drawLine(const Offset(-1000, 0), const Offset(3300, 0), stroke(pal.ink, 8));
    _wheel(c, a.fr, dim: true);
    _wheel(c, a.rr, dim: true);
    c.drawPath(smooth(mp(sd['seat1']!)), fill(pal.dk));
    c.drawPath(smooth(mp(sd['seat2']!)), fill(pal.dk));
    // Body with wheel arches cut out.
    final arches = Path()
      ..addOval(Rect.fromCircle(center: Offset(0, -(280 + a.dzf)), radius: hStock))
      ..addOval(Rect.fromCircle(center: Offset(wb, -(280 + a.dzr)), radius: hStock));
    final body = Path.combine(PathOperation.difference, smooth(mp(sideBody)), arches);
    c.drawPath(body, _bodyFill(bop));
    c.drawPath(body, stroke(pal.ink, 7));
    c.drawPath(poly(mp(sd['ws']!)), fill(pal.ink));
    c.drawPath(poly(mp(sd['gl']!)), fill(pal.glass, .8));
    c.drawPath(poly(mp(sd['door']!), close: false), stroke(pal.ink, 5, .6));
    c.drawPath(poly(mp(sd['sill']!), close: false), stroke(pal.ink, 5, .45));
    c.drawPath(poly(mp(sd['top']!), close: false), stroke(pal.dk, 14));
    c.drawPath(poly(mp(sd['handle']!), close: false), stroke(pal.ink, 14));
    c.drawPath(poly(mp(sd['stalk']!), close: false), stroke(pal.ink, 16));
    c.drawPath(poly(mp(sd['ex']!), close: false), stroke(pal.rim, 16));
    final mir = smooth(mp(sd['mir']!));
    c.drawPath(mir, _bodyFill(bop));
    c.drawPath(mir, stroke(pal.ink, 7));
    c.drawPath(smooth(mp(sd['hl']!)), fill(pal.glass));
    c.drawPath(smooth(mp(sd['hl']!)), stroke(pal.ink, 5));
    c.drawPath(smooth(mp(sd['tl']!)), fill(pal.red));
    c.drawPath(smooth(mp(sd['tl']!)), stroke(pal.ink, 4));
    c.drawPath(poly(mp(sd['mf']!)), fill(pal.amber));
    c.drawPath(poly(mp(sd['mr']!)), fill(pal.amber));
    final rp = s2(const Offset(-454, 572));
    c.drawCircle(rp, 28, fill(pal.amber));
    c.drawCircle(rp, 28, stroke(pal.ink, 4));
    for (final (x, d) in [(0.0, a.dzf), (wb, a.dzr)]) {
      c.drawArc(Rect.fromCircle(center: Offset(x, -(280 + d)), radius: hStock), m.pi, m.pi, false, stroke(pal.ink, 7));
    }
    _wheel(c, a.fl);
    _wheel(c, a.rl);
    final cs = a.fl.a.caster * d2r, cz = a.fl.cz;
    dashed(c, Offset(-m.sin(cs) * 560, -cz + m.cos(cs) * 560), Offset(m.sin(cs) * 560, -cz - m.cos(cs) * 560),
        stroke(pal.red, 9));
    label(c, 'avance ${fmt(a.fl.a.caster, 1)}°', const Offset(0, 110), pal.ink, 95, bold: true);
    label(c, 'hueco ${fmt(a.fl.gap, 0)} / ${fmt(a.rl.gap, 0)} mm', const Offset(wb, 110), pal.ink, 95, bold: true);
    if (b != null) {
      _ghost(c, b!.fl);
      _ghost(c, b!.rl);
    }
  }

  void _top(Canvas c, double bop) {
    Offset t2(Offset p) => Offset(-p.dx, p.dy);
    List<Offset> mp(List<Offset> l) => l.map(t2).toList();
    List<List<Offset>> sym(List<Offset> l) => [l, l.map((p) => Offset(p.dx, -p.dy)).toList()];
    final body = smooth(mp(mirY(topHalf)));
    c.drawPath(body, _bodyFill(bop, .85));
    c.drawPath(body, stroke(pal.ink, 7));
    for (final p in sym(pts([[-905, 830], [-915, 960], [-1010, 968], [-1030, 830]]))) {
      c.drawPath(smooth(mp(p)), _bodyFill(bop));
      c.drawPath(smooth(mp(p)), stroke(pal.ink, 7));
    }
    for (final p in sym(pts([[700, 560], [640, 722], [420, 772], [480, 610]]))) {
      c.drawPath(smooth(mp(p)), fill(pal.glass));
      c.drawPath(smooth(mp(p)), stroke(pal.ink, 5));
    }
    for (final p in sym(pts([[-3050, 520], [-3085, 690], [-2990, 745], [-2985, 560]]))) {
      c.drawPath(smooth(mp(p)), fill(pal.red));
    }
    for (final s in [1.0, -1.0]) {
      final a0 = t2(Offset(560, s * 330)), a1 = t2(Offset(0, s * 300)), a2 = t2(Offset(-800, s * 330));
      c.drawPath(Path()..moveTo(a0.dx, a0.dy)..quadraticBezierTo(a1.dx, a1.dy, a2.dx, a2.dy), stroke(pal.ink, 5, .45));
    }
    c.drawPath(smooth(mp(pts([[-2420, 0], [-2420, 610], [-2960, 560], [-3010, 0], [-2960, -560], [-2420, -610]]))),
        stroke(pal.ink, 5, .5));
    c.drawPath(smooth(mp(pts([[-2060, 0], [-2060, 640], [-2250, 622], [-2250, 0], [-2250, -622], [-2060, -640]]))),
        fill(pal.dk, .45));
    final cockpit =
        smooth(mp(pts([[-1195, 0], [-1205, 600], [-1600, 628], [-2050, 615], [-2085, 0], [-2050, -615], [-1600, -628], [-1205, -600]])));
    c.drawPath(cockpit, fill(pal.bg));
    c.drawPath(cockpit, stroke(pal.ink, 6));
    for (final p in sym(pts([[-1470, 130], [-1470, 470], [-1960, 460], [-1960, 140]]))) {
      c.drawPath(smooth(mp(p)), fill(pal.dk, .55));
    }
    c.drawPath(poly(mp(pts([[-1260, -70], [-1260, 70], [-1900, 70], [-1900, -70]]))), fill(pal.dk, .35));
    c.drawOval(Rect.fromCenter(center: const Offset(1330, 300), width: 76, height: 370), stroke(pal.ink, 16));
    final ws = poly(mp(pts([[-830, -722], [-790, 0], [-830, 722], [-1192, 662], [-1160, 0], [-1192, -662]])));
    c.drawPath(ws, fill(pal.glass, .8));
    c.drawPath(ws, stroke(pal.ink, 10));
    if (a.ack != null) {
      final p = stroke(pal.red, 6, .7);
      dashed(c, const Offset(wb, -9000), const Offset(wb, 9000), p, on: 24, off: 18);
      for (final w in [a.fl, a.fr]) {
        final n = m.sqrt(w.ax.x * w.ax.x + w.ax.y * w.ax.y), ux = w.ax.x / n, uy = w.ax.y / n, cy = w.side * w.cy;
        dashed(c, Offset(ux * 9000, cy - uy * 9000), Offset(-ux * 9000, cy + uy * 9000), p, on: 24, off: 18);
      }
    }
    for (final w in [a.fl, a.fr, a.rl, a.rr]) {
      _wheel(c, w);
    }
    for (final w in [a.fl, a.fr]) {
      final s = Offset(0, w.side * w.cy), e = Offset(-w.fw.x * 650, w.side * w.cy + w.fw.y * 650);
      c.drawLine(s, e, stroke(pal.red, 12));
      final dir = (e - s) / (e - s).distance, nrm = Offset(-dir.dy, dir.dx);
      c.drawPath(poly([e + dir * 40, e - dir * 30 + nrm * 35, e - dir * 30 - nrm * 35]), fill(pal.red));
    }
    label(c, 'vía delantera ${fmt(2 * a.fl.cy, 0)} mm', const Offset(0, 1100), pal.ink, 90, bold: true);
    label(c, 'vía trasera ${fmt(2 * a.rl.cy, 0)} mm', const Offset(wb, 1100), pal.ink, 90, bold: true);
    if (b != null) {
      for (final w in [b!.fl, b!.fr, b!.rl, b!.rr]) {
        _ghost(c, w);
      }
    }
  }

  @override
  bool shouldRepaint(covariant CarPainter o) => true;
}

Color heat(double v) => HSLColor.fromAHSL(1, 354, (55 + 35 * v) / 100, (88 - 48 * v) / 100).toColor();

/// Tyre cross-section seen from the front, with the pressure bars under the ground.
class SectionPainter extends CustomPainter {
  final Wheel w;
  final Patch p;
  final Patch? bp;
  final Pal pal;
  SectionPainter(this.w, this.p, this.bp, this.pal);
  @override
  void paint(Canvas c, Size size) {
    const vb = Rect.fromLTWH(-200, -250, 400, 330);
    final k = m.min(size.width / vb.width, size.height / vb.height);
    c.save();
    c.translate((size.width - vb.width * k) / 2, (size.height - vb.height * k) / 2);
    c.scale(k);
    c.translate(-vb.left, -vb.top);
    final a = w.a, sd = w.side, hs = a.tw * a.asp / 100, rw = a.rimW * 25.4, tw = a.tw, wt = p.wt;
    c.drawRect(const Rect.fromLTWH(-200, 0, 400, 80), fill(pal.mute, .18));
    c.save();
    c.rotate(sd * w.camb * d2r);
    final sec = pts([[-rw / 2, hs], [-tw / 2, hs * .55], [-tw / 2, 26], [-wt / 2, 0], [wt / 2, 0], [tw / 2, 26], [tw / 2, hs * .55], [rw / 2, hs]])
        .map((q) => Offset(q.dx, -q.dy))
        .toList();
    c.drawPath(poly(sec), fill(pal.tyre));
    c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(-rw / 2 - 6, -hs - 60, rw + 12, 74), const Radius.circular(6)), fill(pal.rim));
    dashed(c, const Offset(0, 20), const Offset(0, -245), stroke(pal.red, 3), on: 10, off: 7);
    c.restore();
    c.drawLine(Offset.zero, const Offset(0, -245), stroke(pal.mute, 1.5));
    c.drawLine(const Offset(-200, 0), const Offset(200, 0), stroke(pal.ink, 3));
    final cw = wt / p.n;
    for (var i = 0; i < p.n; i++) {
      if (p.p[i] <= 0) continue;
      c.drawRect(Rect.fromLTWH(sd * p.s[i] - cw / 2, 4, cw - 1, p.p[i] * 26), fill(heat(p.p[i] / p.pmax)));
    }
    if (bp != null) {
      final q = bp!;
      final path = Path();
      for (var i = 0; i < q.n; i++) {
        final pt = Offset(sd * q.s[i], 4 + q.p[i] * 26);
        i == 0 ? path.moveTo(pt.dx, pt.dy) : path.lineTo(pt.dx, pt.dy);
      }
      dashedPath(c, path, stroke(pal.cmp, 3), on: 8, off: 5);
    }
    label(c, 'interior', Offset(-sd * 190, -225), pal.mute, 22, align: sd > 0 ? TextAlign.left : TextAlign.right);
    label(c, 'exterior', Offset(sd * 190, -225), pal.mute, 22, align: sd > 0 ? TextAlign.right : TextAlign.left);
    c.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter o) => true;
}

/// Footprint seen from below the ground, front up, rotated by the wheel yaw.
class FootprintPainter extends CustomPainter {
  final Wheel w;
  final Patch p;
  final Pal pal;
  FootprintPainter(this.w, this.p, this.pal);
  @override
  void paint(Canvas c, Size size) {
    const vb = Rect.fromLTWH(-140, -120, 280, 240);
    final k = m.min(size.width / vb.width, size.height / vb.height);
    c.save();
    c.translate((size.width - vb.width * k) / 2, (size.height - vb.height * k) / 2);
    c.scale(k);
    c.translate(-vb.left, -vb.top);
    c.drawLine(const Offset(0, 110), const Offset(0, -110), stroke(pal.mute, 2, .5));
    c.rotate(w.yaw * d2r);
    final cw = p.wt / p.n, sd = w.side;
    for (var i = 0; i < p.n; i++) {
      if (p.p[i] <= 0) continue;
      final l = p.l0 * m.sqrt(p.p[i]);
      c.drawRect(Rect.fromLTWH(sd * p.s[i] - cw / 2, -l / 2, cw + .3, l), fill(heat(p.p[i] / p.pmax)));
    }
    c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(-w.a.tw / 2, -100, w.a.tw, 200), const Radius.circular(14)),
        stroke(pal.ink, 2, .5));
    c.drawPath(poly(pts([[0, -114], [-9, -96], [9, -96]])), fill(pal.red));
    c.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter o) => true;
}
