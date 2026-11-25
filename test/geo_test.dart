import 'package:flutter_test/flutter_test.dart';
import 'package:alineado_nb1/geo.dart';
import 'package:alineado_nb1/model.dart';

void main() {
  test('stock straight: track and wheel diameter', () {
    final c = calc(presets[0], 0);
    expect(2 * c.fl.cy, closeTo(1410, 0.01));
    expect(c.fl.d, closeTo(576, 0.01));
    expect(c.ack, isNull);
  });
  test('drift example at 60% left lock matches the web app', () {
    final c = calc(presets[2], 0.6);
    expect(c.fl.yaw.abs(), closeTo(22.0, 0.05));
    expect(c.fr.yaw.abs(), closeTo(20.1, 0.05));
    expect(c.ack!, closeTo(47, 1));
    expect(c.fr.camb, lessThan(c.fl.camb)); // outside wheel gains negative camber
  });
  test('patch conserves load and biases the inner edge with negative camber', () {
    final c = calc(presets[2], 0);
    final p = patch(c.fl, presets[2].f, loadF);
    expect(p.p.reduce((a, b) => a + b), closeTo(p.n.toDouble(), 0.01));
    expect(p.inner, greaterThan(50));
  });
  test('json round trip', () {
    final s = Setup.fromJson(presets[1].toJson())!;
    expect(s.f.camber, -1);
    expect(s.r.toe, 0.075);
  });
}
