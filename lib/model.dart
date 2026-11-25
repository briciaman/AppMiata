// Data model: axle setups, full setups and presets.

class Field {
  final String key, label, unit;
  final double min, max, step;
  final bool frontOnly;
  const Field(this.key, this.label, this.min, this.max, this.step, this.unit, [this.frontOnly = false]);
  int get decimals => step >= 1 ? 0 : (step >= 0.1 ? 1 : 2);
}

const axleFields = <Field>[
  Field('camber', 'Caída', -6, 3, 0.05, '°'),
  Field('caster', 'Avance', 2, 9, 0.05, '°', true),
  Field('toe', 'Convergencia por rueda (+ cierra)', -1, 1, 0.01, '°'),
  Field('kpi', 'Inclinación del pivote', 8, 15, 0.1, '°', true),
  Field('height', 'Altura centro rueda a aleta', 240, 380, 1, 'mm'),
  Field('rim', 'Diámetro llanta', 13, 18, 1, 'in'),
  Field('rimW', 'Ancho llanta', 5, 10, 0.5, 'in'),
  Field('et', 'Bombeo ET', -25, 50, 1, 'mm'),
  Field('spacer', 'Separador', 0, 50, 1, 'mm'),
  Field('tw', 'Ancho neumático', 165, 265, 5, 'mm'),
  Field('asp', 'Perfil neumático', 30, 70, 5, '%'),
  Field('press', 'Presión en frío', 0.8, 3, 0.05, 'bar'),
];
const lockFields = <Field>[
  Field('lockI', 'Giro máx. rueda interior', 25, 70, 0.1, '°'),
  Field('lockO', 'Giro máx. rueda exterior', 20, 65, 0.1, '°'),
];

class Axle {
  final Map<String, double> v;
  Axle(Map<String, double> m) : v = Map.of(m);
  double operator [](String k) => v[k] ?? 0;
  void operator []=(String k, double x) => v[k] = x;
  double get camber => this['camber'];
  double get caster => this['caster'];
  double get toe => this['toe'];
  double get kpi => this['kpi'];
  double get height => this['height'];
  double get rim => this['rim'];
  double get rimW => this['rimW'];
  double get et => this['et'];
  double get spacer => this['spacer'];
  double get tw => this['tw'];
  double get asp => this['asp'];
  double get press => this['press'];
  Axle copy() => Axle(v);
  Map<String, dynamic> toJson() => Map.of(v);
  static Axle fromJson(Map m) => Axle({for (final e in m.entries) e.key.toString(): (e.value as num).toDouble()});
}

class Setup {
  String id, name;
  Axle f, r;
  double lockI, lockO;
  bool preset;
  Setup({required this.id, required this.name, required this.f, required this.r, this.lockI = 37.3, this.lockO = 32.5, this.preset = false});
  Setup copy({String? id, String? name, bool? preset}) =>
      Setup(id: id ?? this.id, name: name ?? this.name, f: f.copy(), r: r.copy(), lockI: lockI, lockO: lockO, preset: preset ?? this.preset);
  double get(String key) => key == 'lockI' ? lockI : lockO;
  void setLock(String key, double x) => key == 'lockI' ? lockI = x : lockO = x;
  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'f': f.toJson(), 'r': r.toJson(), 'lockI': lockI, 'lockO': lockO};
  static Setup? fromJson(dynamic m) {
    try {
      if (m is! Map || m['f'] is! Map || m['r'] is! Map || m['f']['camber'] is! num) return null;
      final s = Setup(
        id: (m['id'] ?? '').toString(),
        name: (m['name'] ?? 'Importado').toString(),
        f: Axle.fromJson(m['f']),
        r: Axle.fromJson(m['r']),
        lockI: (m['lockI'] as num?)?.toDouble() ?? 37.3,
        lockO: (m['lockO'] as num?)?.toDouble() ?? 32.5,
      );
      // Fill any missing field with the stock value.
      for (final fl in axleFields) {
        s.f.v.putIfAbsent(fl.key, () => stockSetup.f[fl.key]);
        if (!fl.frontOnly) s.r.v.putIfAbsent(fl.key, () => stockSetup.r[fl.key]);
      }
      return s;
    } catch (_) {
      return null;
    }
  }
}

const _w0 = {'rim': 15.0, 'rimW': 6.0, 'et': 40.0, 'spacer': 0.0, 'tw': 195.0, 'asp': 50.0, 'press': 2.0};

Setup _p(String id, String name, Map<String, double> f, Map<String, double> r) =>
    Setup(id: id, name: name, f: Axle({...f, ..._w0}), r: Axle({...r, ..._w0}), preset: true);

final stockSetup = _p('p0', 'Serie NB1 (aprox.)', {'camber': 0.4, 'caster': 4.4, 'toe': 0.08, 'kpi': 11.3, 'height': 345},
    {'camber': -0.7, 'toe': 0.08, 'height': 345});
final presets = <Setup>[
  stockSetup,
  _p('p1', "Calle (Flyin' Miata)", {'camber': -1, 'caster': 5, 'toe': 0.075, 'kpi': 11.3, 'height': 330},
      {'camber': -1.5, 'toe': 0.075, 'height': 330}),
  _p('p2', 'Ejemplo drift, brazos de serie', {'camber': -3, 'caster': 6, 'toe': -0.05, 'kpi': 11.3, 'height': 305},
      {'camber': -1.5, 'toe': 0.1, 'height': 310}),
];

String fmt(double v, [int d = 1]) {
  final lim = 0.5 * _pow10(-d);
  if (v.abs() < lim) v = 0;
  return v.toStringAsFixed(d).replaceAll('.', ',').replaceAll('-', '−');
}

String sgn(double v, [int d = 1]) => (v > 0.5 * _pow10(-d) ? '+' : '') + fmt(v, d);
double _pow10(int e) {
  double r = 1;
  for (var i = 0; i < e.abs(); i++) {
    r *= 10;
  }
  return e < 0 ? 1 / r : r;
}

String summary(Setup c) =>
    'Caída ${fmt(c.f.camber)}° / ${fmt(c.r.camber)}°, avance ${fmt(c.f.caster)}°, '
    '${_n(c.f.rimW)}x${_n(c.f.rim)} ET${_n(c.f.et)} ${_n(c.f.tw)}/${_n(c.f.asp)}';
String _n(double v) => v == v.roundToDouble() ? v.toInt().toString() : fmt(v, 1);
String wheelSize(Axle a) => '${_n(a.rimW)}x${_n(a.rim)} ${_n(a.tw)}/${_n(a.asp)}';
