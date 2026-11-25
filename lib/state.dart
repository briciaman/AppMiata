// App state: current setup, saved setups, comparison, steering and photo overlays.
import 'dart:convert';
import 'dart:ui' as ui;
import 'package:flutter/foundation.dart';
import 'package:flutter/painting.dart' show decodeImageFromList;
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'geo.dart';
import 'model.dart';
import 'painters.dart';

class OvData {
  String data; // base64 PNG
  double w, x, y, op;
  bool flip;
  ui.Image? image;
  OvData(this.data, this.w, this.x, this.y, {this.op = .6, this.flip = false, this.image});
  Map<String, dynamic> toJson() => {'data': data, 'w': w, 'x': x, 'y': y, 'op': op, 'flip': flip};
  Overlay? get overlay => image == null ? null : Overlay(image!, w, x, y, op, flip);
}

class AppState extends ChangeNotifier {
  Setup cur = presets[2].copy(preset: false);
  String loadedId = 'p2';
  List<Setup> saved = [];
  String compareId = '';
  double steer = 0; // -1..1, + = left turn
  final Map<CarView, OvData> ov = {};
  SharedPreferences? _prefs;

  List<Setup> get all => [...presets, ...saved];
  Setup? get compare => compareId.isEmpty ? null : all.where((s) => s.id == compareId).firstOrNull;
  Calc get calcA => calc(cur, steer);
  Calc? get calcB => compare == null ? null : calc(compare!, steer);

  Future<void> load() async {
    try {
      _prefs = await SharedPreferences.getInstance();
      final raw = _prefs!.getString('state');
      if (raw != null) {
        final d = jsonDecode(raw);
        cur = Setup.fromJson(d['cur']) ?? cur;
        saved = [for (final s in (d['saved'] as List? ?? [])) ?Setup.fromJson(s)];
        compareId = (d['cmp'] ?? '').toString();
        loadedId = (d['loaded'] ?? '').toString();
      }
      final rawOv = _prefs!.getString('ov');
      if (rawOv != null) {
        final d = jsonDecode(rawOv) as Map;
        for (final v in CarView.values) {
          final o = d[v.name];
          if (o == null || o['data'] == null) continue;
          final img = await decodeImageFromList(base64Decode(o['data']));
          ov[v] = OvData(o['data'], (o['w'] as num).toDouble(), (o['x'] as num).toDouble(), (o['y'] as num).toDouble(),
              op: (o['op'] as num).toDouble(), flip: o['flip'] == true, image: img);
        }
      }
    } catch (_) {}
    notifyListeners();
  }

  void _save() {
    _prefs?.setString('state',
        jsonEncode({'cur': cur.toJson(), 'saved': saved.map((s) => s.toJson()).toList(), 'cmp': compareId, 'loaded': loadedId}));
  }

  void _saveOv() => _prefs?.setString('ov', jsonEncode({for (final e in ov.entries) e.key.name: e.value.toJson()}));

  void changed({bool persist = true}) {
    if (persist) _save();
    notifyListeners();
  }

  void setAxle(bool front, String key, double v) {
    (front ? cur.f : cur.r)[key] = v;
    loadedId = '';
    changed();
  }

  void setLock(String key, double v) {
    cur.setLock(key, v);
    loadedId = '';
    changed();
  }

  void resetTab(int tab) {
    if (tab == 0) cur.f = stockSetup.f.copy();
    if (tab == 1) cur.r = stockSetup.r.copy();
    if (tab == 2) {
      cur.lockI = stockSetup.lockI;
      cur.lockO = stockSetup.lockO;
    }
    loadedId = '';
    changed();
  }

  void setSteer(double v) {
    final before = steer;
    steer = v.clamp(-1.0, 1.0);
    if ((steer.abs() == 1 && before.abs() != 1) || (steer == 0 && before != 0)) HapticFeedback.selectionClick();
    notifyListeners();
  }

  void saveCurrent(String name) {
    final n = name.trim().isEmpty ? 'Reglaje ${saved.length + 1}' : name.trim();
    final s = cur.copy(id: 's${DateTime.now().microsecondsSinceEpoch}', name: n.length > 60 ? n.substring(0, 60) : n, preset: false);
    saved.add(s);
    loadedId = s.id;
    changed();
  }

  void loadSetup(Setup s) {
    cur = s.copy(preset: false);
    loadedId = s.id;
    changed();
  }

  void delete(Setup s) {
    saved.removeWhere((x) => x.id == s.id);
    if (compareId == s.id) compareId = '';
    changed();
  }

  void setCompare(String id) {
    compareId = id;
    changed();
  }

  String exportJson() => jsonEncode(saved.map((s) => s.toJson()).toList());

  /// Returns the number of setups imported, or -1 if the text is not valid.
  int importJson(String text) {
    try {
      final d = jsonDecode(text);
      final list = d is List ? d : [d];
      var n = 0;
      for (final (i, e) in list.indexed) {
        final s = Setup.fromJson(e);
        if (s == null) continue;
        s.id = 's${DateTime.now().microsecondsSinceEpoch}$i';
        if (s.name.length > 60) s.name = s.name.substring(0, 60);
        saved.add(s);
        n++;
      }
      changed();
      return n;
    } catch (_) {
      return -1;
    }
  }

  Future<void> setPhoto(CarView v, Uint8List bytes) async {
    // Downscale to max 1600 px wide and store as PNG so it survives restarts.
    final probe = await decodeImageFromList(bytes);
    final codec = await ui.instantiateImageCodec(bytes, targetWidth: probe.width > 1600 ? 1600 : null);
    final img = (await codec.getNextFrame()).image;
    final png = await img.toByteData(format: ui.ImageByteFormat.png);
    final vb = viewBox[v]!;
    final h = vb.width * img.height / img.width;
    ov[v] = OvData(base64Encode(png!.buffer.asUint8List()), vb.width, vb.left, vb.top + (vb.height - h) / 2, image: img);
    _saveOv();
    notifyListeners();
  }

  void updateOv(CarView v, void Function(OvData) fn) {
    final o = ov[v];
    if (o == null) return;
    fn(o);
    _saveOv();
    notifyListeners();
  }

  void removeOv(CarView v) {
    ov.remove(v);
    _saveOv();
    notifyListeners();
  }
}
