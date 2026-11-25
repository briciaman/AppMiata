import 'dart:math' as m;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'geo.dart';
import 'model.dart';
import 'painters.dart';
import 'state.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final st = AppState()..load();
  runApp(App(st));
}

const red = Color(0xFFCF1F36);

class App extends StatelessWidget {
  final AppState st;
  const App(this.st, {super.key});
  ThemeData _theme(Brightness b) {
    final dark = b == Brightness.dark;
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(seedColor: red, brightness: b, primary: dark ? const Color(0xFFFF4D63) : red),
      scaffoldBackgroundColor: dark ? const Color(0xFF121416) : const Color(0xFFE9E8E4),
      cardTheme: CardThemeData(
          color: dark ? const Color(0xFF1A1D20) : const Color(0xFFF6F5F2),
          elevation: 0,
          margin: EdgeInsets.zero,
          shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10),
              side: BorderSide(color: dark ? const Color(0xFF30353A) : const Color(0xFFCBC8C1)))),
    );
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Alineado NB1',
        debugShowCheckedModeBanner: false,
        theme: _theme(Brightness.light),
        darkTheme: _theme(Brightness.dark),
        home: ListenableBuilder(listenable: st, builder: (_, _) => Home(st)),
      );
}

class Home extends StatefulWidget {
  final AppState st;
  const Home(this.st, {super.key});
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  int page = 0;
  @override
  Widget build(BuildContext context) {
    final st = widget.st;
    return Scaffold(
      appBar: AppBar(title: const Text('Alineado NB1', style: TextStyle(fontWeight: FontWeight.w700)), backgroundColor: Colors.transparent),
      body: SafeArea(child: [BenchPage(st), SetupsPage(st), const InfoPage()][page]),
      floatingActionButton: page == 0
          ? FloatingActionButton.extended(
              onPressed: () => showSettings(context, st), icon: const Icon(Icons.tune), label: const Text('Ajustes'))
          : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: page,
        onDestinationSelected: (i) => setState(() => page = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.directions_car_outlined), selectedIcon: Icon(Icons.directions_car), label: 'Banco'),
          NavigationDestination(icon: Icon(Icons.bookmarks_outlined), selectedIcon: Icon(Icons.bookmarks), label: 'Reglajes'),
          NavigationDestination(icon: Icon(Icons.info_outline), selectedIcon: Icon(Icons.info), label: 'Datos'),
        ],
      ),
    );
  }
}

// ---------------- Bench ----------------

class BenchPage extends StatefulWidget {
  final AppState st;
  const BenchPage(this.st, {super.key});
  @override
  State<BenchPage> createState() => _BenchPageState();
}

class _BenchPageState extends State<BenchPage> {
  int view = 0;
  static const names = ['Alzado', 'Perfil', 'Planta', 'Huella'];
  static const subs = ['visto de frente', 'lado izquierdo, morro a la izquierda', 'vista superior, morro a la izquierda', 'ruedas delanteras ampliadas'];

  @override
  Widget build(BuildContext context) {
    final st = widget.st, a = st.calcA, b = st.calcB, pal = Pal.of(context);
    final wide = MediaQuery.sizeOf(context).width > 900;
    Widget panel(int i) => ViewCard(title: names[i], sub: subs[i], child: _view(i, a, b, pal), ov: i < 3 ? CarView.values[i] : null, st: st);
    return Column(children: [
      SteerBar(st, a),
      Expanded(
        child: ListView(padding: const EdgeInsets.fromLTRB(12, 4, 12, 96), children: [
          if (wide)
            GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                childAspectRatio: 1.15,
                children: [panel(0), panel(1), panel(3), panel(2)])
          else ...[
            SegmentedButton<int>(
              segments: [for (var i = 0; i < 4; i++) ButtonSegment(value: i, label: Text(names[i]))],
              selected: {view},
              showSelectedIcon: false,
              onSelectionChanged: (s) => setState(() => view = s.first),
            ),
            const SizedBox(height: 10),
            panel(view),
          ],
          const SizedBox(height: 12),
          Results(a, b),
        ]),
      ),
    ]);
  }

  Widget _view(int i, Calc a, Calc? b, Pal pal) {
    final st = widget.st;
    if (i == 3) return PatchView(a, b, st, pal);
    final v = CarView.values[i], vb = viewBox[v]!;
    return AspectRatio(
      aspectRatio: vb.width / vb.height,
      child: ZoomBox(child: CustomPaint(painter: CarPainter(v, a, b, pal, st.ov[v]?.overlay), size: Size.infinite)),
    );
  }
}

class ZoomBox extends StatefulWidget {
  final Widget child;
  const ZoomBox({super.key, required this.child});
  @override
  State<ZoomBox> createState() => _ZoomBoxState();
}

class _ZoomBoxState extends State<ZoomBox> {
  final ctl = TransformationController();
  @override
  Widget build(BuildContext context) => GestureDetector(
        onDoubleTap: () => ctl.value = Matrix4.identity(),
        child: ClipRect(child: InteractiveViewer(transformationController: ctl, maxScale: 8, child: widget.child)),
      );
}

class ViewCard extends StatelessWidget {
  final String title, sub;
  final Widget child;
  final CarView? ov;
  final AppState st;
  const ViewCard({super.key, required this.title, required this.sub, required this.child, this.ov, required this.st});
  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme, mute = Pal.of(context).mute;
    return Card(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 10, 12, 6),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
          Row(children: [
            Text(title, style: t.titleMedium!.copyWith(fontWeight: FontWeight.w700)),
            const Spacer(),
            Flexible(child: Text(sub, style: t.bodySmall!.copyWith(color: mute), textAlign: TextAlign.right)),
          ]),
          const SizedBox(height: 4),
          child,
          if (ov != null) OverlayControls(st, ov!),
          if (ov == CarView.top)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Wrap(spacing: 14, children: [
                _leg(context, Pal.of(context).ink, 'Reglaje actual'),
                _leg(context, Pal.of(context).cmp, 'Reglaje comparado'),
                _leg(context, Pal.of(context).red, 'Ejes de giro y avance'),
              ]),
            ),
        ]),
      ),
    );
  }

  Widget _leg(BuildContext c, Color col, String s) => Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 18, height: 3, color: col),
        const SizedBox(width: 5),
        Text(s, style: Theme.of(c).textTheme.bodySmall),
      ]);
}

class SteerBar extends StatelessWidget {
  final AppState st;
  final Calc a;
  const SteerBar(this.st, this.a, {super.key});
  @override
  Widget build(BuildContext context) {
    final pal = Pal.of(context);
    return Card(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 8),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Row(children: [
            Transform.rotate(angle: -st.steer * m.pi, child: CustomPaint(size: const Size(34, 34), painter: _WheelIcon(pal.ink, pal.red))),
            const SizedBox(width: 8),
            const Text('Dirección', style: TextStyle(fontWeight: FontWeight.w700)),
            const Spacer(),
            Text('Izq ${fmt(a.fl.yaw.abs())}° · Dcha ${fmt(a.fr.yaw.abs())}°',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600, fontFeatures: [FontFeature.tabularFigures()])),
          ]),
          Semantics(
            label: 'Dirección, de tope izquierda a tope derecha',
            child: Slider(value: -st.steer, min: -1, max: 1, divisions: 200, onChanged: (v) => st.setSteer(-v)),
          ),
          Row(children: [
            Expanded(child: OutlinedButton.icon(onPressed: () => st.setSteer(1), icon: const Icon(Icons.chevron_left), label: const Text('Tope'))),
            const SizedBox(width: 6),
            Expanded(child: OutlinedButton(onPressed: () => st.setSteer(0), child: const Text('Recta'))),
            const SizedBox(width: 6),
            Expanded(child: OutlinedButton.icon(onPressed: () => st.setSteer(-1), icon: const Icon(Icons.chevron_right), iconAlignment: IconAlignment.end, label: const Text('Tope'))),
          ]),
        ]),
      ),
    );
  }
}

class _WheelIcon extends CustomPainter {
  final Color ink, mark;
  _WheelIcon(this.ink, this.mark);
  @override
  void paint(Canvas c, Size s) {
    final r = s.width / 2, o = Offset(r, r), p = stroke(ink, 4);
    c.drawCircle(o, r - 2, p);
    c.drawLine(o + Offset(-r + 3, 2), o + Offset(r - 3, 2), p);
    c.drawLine(o + const Offset(0, 2), o + Offset(0, r - 3), p);
    c.drawCircle(o, 4, fill(ink));
    c.drawLine(o + Offset(0, -r), o + Offset(0, -r + 6), stroke(mark, 4));
  }

  @override
  bool shouldRepaint(covariant _WheelIcon o) => false;
}

class PatchView extends StatelessWidget {
  final Calc a;
  final Calc? b;
  final AppState st;
  final Pal pal;
  const PatchView(this.a, this.b, this.st, this.pal, {super.key});
  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    Widget one(String name, Wheel w, Wheel? bw) {
      final p = patch(w, st.cur.f, loadF);
      final bp = bw == null ? null : patch(bw, st.compare!.f, loadF);
      return Expanded(
        child: Column(children: [
          Text(name, style: t.bodySmall!.copyWith(color: pal.mute)),
          AspectRatio(aspectRatio: 400 / 330, child: CustomPaint(painter: SectionPainter(w, p, bp, pal))),
          AspectRatio(aspectRatio: 280 / 240, child: CustomPaint(painter: FootprintPainter(w, p, pal))),
          Text('${fmt(w.camb, 2)}°', style: t.headlineSmall!.copyWith(fontWeight: FontWeight.w700)),
          Text('caída real${bw != null ? ' · comparado ${fmt(bw.camb, 2)}°' : ''}',
              style: t.bodySmall!.copyWith(color: pal.mute), textAlign: TextAlign.center),
          Text('contacto ${fmt(p.frac * 100, 0)}% del ancho · interior ${fmt(p.inner, 0)}% de la carga',
              style: t.bodySmall!.copyWith(color: pal.mute), textAlign: TextAlign.center),
        ]),
      );
    }

    return Column(children: [
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        one('Rueda derecha', a.fr, b?.fr),
        const SizedBox(width: 10),
        one('Rueda izquierda', a.fl, b?.fl),
      ]),
      Padding(
        padding: const EdgeInsets.only(top: 6),
        child: Text(
            'Arriba, sección vista de frente. Abajo, huella vista desde debajo del suelo, con el frente hacia arriba. Más rojo significa más presión.',
            style: t.bodySmall!.copyWith(color: pal.mute)),
      ),
    ]);
  }
}

class Results extends StatelessWidget {
  final Calc a;
  final Calc? b;
  const Results(this.a, this.b, {super.key});
  @override
  Widget build(BuildContext context) {
    final pal = Pal.of(context), t = Theme.of(context).textTheme;
    final items = <(String, double?, double?, int, String)>[
      ('Caída real izq.', a.fl.camb, b?.fl.camb, 2, '°'),
      ('Caída real dcha.', a.fr.camb, b?.fr.camb, 2, '°'),
      ('Giro rueda izq.', a.fl.yaw.abs(), b?.fl.yaw.abs(), 1, '°'),
      ('Giro rueda dcha.', a.fr.yaw.abs(), b?.fr.yaw.abs(), 1, '°'),
      ('Ackermann', a.ack, b?.ack, 0, '%'),
      ('Radio de giro', a.rad, b?.rad, 2, ' m'),
      ('Vía delantera', 2 * a.fl.cy, b == null ? null : 2 * b!.fl.cy, 0, ' mm'),
      ('Vía trasera', 2 * a.rl.cy, b == null ? null : 2 * b!.rl.cy, 0, ' mm'),
      ('Ø rueda delantera', a.fl.d, b?.fl.d, 0, ' mm'),
      ('Ø rueda trasera', a.rl.d, b?.rl.d, 0, ' mm'),
      ('Hueco aleta del.', a.fl.gap, b?.fl.gap, 0, ' mm'),
      ('Hueco aleta tras.', a.rl.gap, b?.rl.gap, 0, ' mm'),
      ('Sale de aleta del. (recto)', a.fl.poke, b?.fl.poke, 0, ' mm'),
      ('Sale de aleta tras.', a.rl.poke, b?.rl.poke, 0, ' mm'),
    ];
    return LayoutBuilder(builder: (c, box) {
      final cols = m.max(2, (box.maxWidth / 170).floor());
      final w = box.maxWidth / cols;
      return Wrap(children: [
        for (final it in items)
          Container(
            width: w,
            padding: const EdgeInsets.symmetric(vertical: 8),
            decoration: BoxDecoration(border: Border(bottom: BorderSide(color: pal.mute.withValues(alpha: .3)))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(it.$1, style: t.bodySmall!.copyWith(color: pal.mute)),
              Text.rich(TextSpan(children: [
                TextSpan(text: it.$2 == null ? '—' : '${fmt(it.$2!, it.$4)}${it.$5}', style: t.titleLarge!.copyWith(fontWeight: FontWeight.w600)),
                if (it.$3 != null && it.$2 != null)
                  TextSpan(text: '  ${fmt(it.$3!, it.$4)}${it.$5}', style: t.bodyMedium!.copyWith(color: pal.cmp, fontWeight: FontWeight.w600)),
              ])),
            ]),
          ),
      ]);
    });
  }
}

class OverlayControls extends StatelessWidget {
  final AppState st;
  final CarView v;
  const OverlayControls(this.st, this.v, {super.key});
  @override
  Widget build(BuildContext context) {
    final o = st.ov[v], vb = viewBox[v]!, mute = Pal.of(context).mute;
    Widget sl(String l, double val, double mn, double mx, void Function(OvData, double) set) => Row(children: [
          SizedBox(width: 86, child: Text(l, style: const TextStyle(fontSize: 14))),
          Expanded(
              child: Slider(
                  value: val.clamp(mn, mx), min: mn, max: mx, onChanged: (x) => st.updateOv(v, (d) => set(d, x)))),
        ]);
    return Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        tilePadding: EdgeInsets.zero,
        initiallyExpanded: o != null,
        title: Text('Superponer foto de tu coche', style: TextStyle(fontSize: 14, color: mute)),
        children: [
          Wrap(spacing: 8, runSpacing: 6, children: [
            OutlinedButton.icon(
                onPressed: () => _pick(context, ImageSource.gallery), icon: const Icon(Icons.photo), label: const Text('Galería')),
            OutlinedButton.icon(
                onPressed: () => _pick(context, ImageSource.camera), icon: const Icon(Icons.photo_camera), label: const Text('Cámara')),
            if (o != null) TextButton(onPressed: () => st.removeOv(v), child: const Text('Quitar foto')),
          ]),
          if (o != null) ...[
            sl('Tamaño', o.w, 300, vb.width * 3, (d, x) => d.w = x),
            sl('Horizontal', o.x, vb.left - vb.width, vb.left + vb.width, (d, x) => d.x = x),
            sl('Vertical', o.y, vb.top - vb.height, vb.top + vb.height, (d, x) => d.y = x),
            sl('Opacidad', o.op, .1, 1, (d, x) => d.op = x),
            SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Voltear horizontal', style: TextStyle(fontSize: 14)),
                value: o.flip,
                onChanged: (x) => st.updateOv(v, (d) => d.flip = x)),
          ],
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Text(
                'Mueve y escala la foto hasta que suelo y centros de rueda coincidan con el dibujo. Luego compara la aleta real con la línea roja.',
                style: TextStyle(fontSize: 13, color: mute)),
          ),
        ],
      ),
    );
  }

  Future<void> _pick(BuildContext context, ImageSource src) async {
    try {
      final f = await ImagePicker().pickImage(source: src);
      if (f == null) return;
      await st.setPhoto(v, await f.readAsBytes());
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('No se pudo cargar la foto.')));
      }
    }
  }
}

// ---------------- Settings sheet ----------------

void showSettings(BuildContext context, AppState st) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    useSafeArea: true,
    builder: (_) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: .6,
      minChildSize: .3,
      maxChildSize: .95,
      builder: (c, scroll) => ListenableBuilder(listenable: st, builder: (_, _) => SettingsSheet(st, scroll)),
    ),
  );
}

class SettingsSheet extends StatefulWidget {
  final AppState st;
  final ScrollController scroll;
  const SettingsSheet(this.st, this.scroll, {super.key});
  @override
  State<SettingsSheet> createState() => _SettingsSheetState();
}

class _SettingsSheetState extends State<SettingsSheet> {
  int tab = 0;
  @override
  Widget build(BuildContext context) {
    final st = widget.st, mute = Pal.of(context).mute;
    final rows = <Widget>[];
    if (tab == 2) {
      for (final f in lockFields) {
        rows.add(FieldRow(key: ValueKey('g${f.key}'), f: f, value: st.cur.get(f.key), onChanged: (x) => st.setLock(f.key, x)));
      }
      rows.add(Padding(
          padding: const EdgeInsets.only(top: 8),
          child: Text(
              'Valores de serie con brazos de serie: 37,3° y 32,5°. Si montas kit de ángulo, cámbialos aquí. Entre medias, el giro de la rueda exterior se reparte con un Ackermann aproximado.',
              style: TextStyle(fontSize: 13, color: mute))));
    } else {
      final front = tab == 0, ax = front ? st.cur.f : st.cur.r;
      for (final f in axleFields.where((f) => front || !f.frontOnly)) {
        rows.add(FieldRow(key: ValueKey('$tab${f.key}'), f: f, value: ax[f.key], onChanged: (x) => st.setAxle(front, f.key, x)));
      }
      rows.add(Padding(
          padding: const EdgeInsets.only(top: 8),
          child: Text(
              'Caída negativa: la parte de arriba de la rueda va hacia dentro. Convergencia positiva cierra (punta hacia dentro), negativa abre.',
              style: TextStyle(fontSize: 13, color: mute))));
    }
    rows.add(Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: OutlinedButton(
          onPressed: () => st.resetTab(tab), child: Text(tab == 2 ? 'Volver a giro de serie' : 'Volver a cotas de serie')),
    ));
    return Column(children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: SegmentedButton<int>(
          segments: const [
            ButtonSegment(value: 0, label: Text('Delante')),
            ButtonSegment(value: 1, label: Text('Detrás')),
            ButtonSegment(value: 2, label: Text('Dirección')),
          ],
          selected: {tab},
          showSelectedIcon: false,
          onSelectionChanged: (s) => setState(() => tab = s.first),
        ),
      ),
      Expanded(child: ListView(controller: widget.scroll, padding: const EdgeInsets.fromLTRB(16, 8, 16, 24), children: rows)),
    ]);
  }
}

class FieldRow extends StatefulWidget {
  final Field f;
  final double value;
  final ValueChanged<double> onChanged;
  const FieldRow({super.key, required this.f, required this.value, required this.onChanged});
  @override
  State<FieldRow> createState() => _FieldRowState();
}

class _FieldRowState extends State<FieldRow> {
  late final TextEditingController ctl = TextEditingController(text: _txt(widget.value));
  final focus = FocusNode();
  String _txt(double v) => v.toStringAsFixed(widget.f.decimals).replaceAll('.', ',');

  @override
  void didUpdateWidget(FieldRow old) {
    super.didUpdateWidget(old);
    if (!focus.hasFocus && old.value != widget.value) ctl.text = _txt(widget.value);
  }

  void _set(double v) {
    final f = widget.f;
    v = (v.clamp(f.min, f.max) / f.step).roundToDouble() * f.step;
    v = double.parse(v.toStringAsFixed(f.decimals));
    widget.onChanged(v);
  }

  @override
  void dispose() {
    ctl.dispose();
    focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final f = widget.f, mute = Pal.of(context).mute;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 6),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: mute.withValues(alpha: .25)))),
      child: Column(children: [
        Row(children: [
          Expanded(child: Text(f.label, style: const TextStyle(fontSize: 15))),
          IconButton(
              tooltip: 'Bajar',
              onPressed: () => _set(widget.value - f.step),
              icon: const Icon(Icons.remove_circle_outline)),
          SizedBox(
            width: 84,
            child: TextField(
              controller: ctl,
              focusNode: focus,
              textAlign: TextAlign.right,
              style: const TextStyle(fontSize: 16),
              keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true),
              inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9,.\-]'))],
              decoration: InputDecoration(
                  isDense: true, suffixText: f.unit, border: const OutlineInputBorder(), contentPadding: const EdgeInsets.all(8)),
              onChanged: (s) {
                final v = double.tryParse(s.replaceAll(',', '.'));
                if (v != null && v >= f.min && v <= f.max) widget.onChanged(v);
              },
              onSubmitted: (s) {
                final v = double.tryParse(s.replaceAll(',', '.'));
                if (v != null) _set(v);
                ctl.text = _txt(widget.value);
              },
              onTapOutside: (_) {
                focus.unfocus();
                ctl.text = _txt(widget.value);
              },
            ),
          ),
          IconButton(
              tooltip: 'Subir', onPressed: () => _set(widget.value + f.step), icon: const Icon(Icons.add_circle_outline)),
        ]),
        Semantics(
          label: f.label,
          child: Slider(
            value: widget.value.clamp(f.min, f.max),
            min: f.min,
            max: f.max,
            divisions: ((f.max - f.min) / f.step).round(),
            onChanged: _set,
          ),
        ),
      ]),
    );
  }
}

// ---------------- Setups ----------------

class SetupsPage extends StatefulWidget {
  final AppState st;
  const SetupsPage(this.st, {super.key});
  @override
  State<SetupsPage> createState() => _SetupsPageState();
}

class _SetupsPageState extends State<SetupsPage> {
  final name = TextEditingController();
  @override
  void dispose() {
    name.dispose();
    super.dispose();
  }

  void _snack(String s) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(s)));

  @override
  Widget build(BuildContext context) {
    final st = widget.st, t = Theme.of(context).textTheme, pal = Pal.of(context);
    return ListView(padding: const EdgeInsets.all(16), children: [
      Text('Reglajes guardados', style: t.titleLarge!.copyWith(fontWeight: FontWeight.w700)),
      const SizedBox(height: 10),
      Row(children: [
        Expanded(
            child: TextField(
                controller: name,
                maxLength: 60,
                decoration: const InputDecoration(labelText: 'Nombre del reglaje', hintText: 'Por ejemplo Drift Jarama', counterText: '', border: OutlineInputBorder()))),
        const SizedBox(width: 8),
        FilledButton(
            onPressed: () {
              st.saveCurrent(name.text);
              name.clear();
              _snack('Reglaje guardado.');
            },
            child: const Text('Guardar actual')),
      ]),
      const SizedBox(height: 8),
      for (final s in st.all)
        Card(
          margin: const EdgeInsets.only(top: 8),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 8, 6),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(s.name,
                  style: t.titleSmall!.copyWith(fontWeight: FontWeight.w700, color: s.id == st.loadedId ? pal.red : null)),
              Text(summary(s), style: t.bodySmall!.copyWith(color: pal.mute)),
              Wrap(spacing: 4, children: [
                TextButton(onPressed: () {
                  st.loadSetup(s);
                  _snack('Cargado: ${s.name}');
                }, child: const Text('Cargar')),
                TextButton(onPressed: () => st.setCompare(s.id), child: Text(st.compareId == s.id ? 'Comparando' : 'Comparar')),
                if (!s.preset)
                  TextButton(
                      onPressed: () async {
                        final ok = await showDialog<bool>(
                            context: context,
                            builder: (c) => AlertDialog(
                                  title: const Text('¿Borrar reglaje?'),
                                  content: Text(s.name),
                                  actions: [
                                    TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancelar')),
                                    FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Borrar')),
                                  ],
                                ));
                        if (ok == true) st.delete(s);
                      },
                      child: const Text('Borrar')),
              ]),
            ]),
          ),
        ),
      const SizedBox(height: 20),
      Text('Comparar el reglaje actual con', style: t.titleMedium!.copyWith(fontWeight: FontWeight.w700)),
      const SizedBox(height: 6),
      DropdownButtonFormField<String>(
        initialValue: st.all.any((s) => s.id == st.compareId) ? st.compareId : '',
        isExpanded: true,
        decoration: const InputDecoration(border: OutlineInputBorder()),
        items: [
          const DropdownMenuItem(value: '', child: Text('Nada')),
          for (final s in st.all) DropdownMenuItem(value: s.id, child: Text(s.name, overflow: TextOverflow.ellipsis)),
        ],
        onChanged: (v) => st.setCompare(v ?? ''),
      ),
      const SizedBox(height: 10),
      CompareTable(st),
      const SizedBox(height: 20),
      Text('Copiar o pegar reglajes', style: t.titleMedium!.copyWith(fontWeight: FontWeight.w700)),
      Text('Los reglajes se guardan en este móvil. Para pasarlos a otro, cópialos y pégalos allí.',
          style: t.bodySmall!.copyWith(color: pal.mute)),
      const SizedBox(height: 8),
      Wrap(spacing: 8, children: [
        OutlinedButton.icon(
            icon: const Icon(Icons.copy),
            onPressed: () async {
              await Clipboard.setData(ClipboardData(text: st.exportJson()));
              _snack('Reglajes copiados al portapapeles.');
            },
            label: const Text('Copiar todos')),
        OutlinedButton.icon(icon: const Icon(Icons.paste), onPressed: () => _import(context), label: const Text('Importar')),
      ]),
    ]);
  }

  Future<void> _import(BuildContext context) async {
    final ctl = TextEditingController(text: (await Clipboard.getData('text/plain'))?.text ?? '');
    if (!context.mounted) return;
    final txt = await showDialog<String>(
        context: context,
        builder: (c) => AlertDialog(
              title: const Text('Importar reglajes'),
              content: TextField(
                  controller: ctl, maxLines: 6, decoration: const InputDecoration(hintText: 'Pega aquí los reglajes copiados', border: OutlineInputBorder())),
              actions: [
                TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancelar')),
                FilledButton(onPressed: () => Navigator.pop(c, ctl.text), child: const Text('Importar')),
              ],
            ));
    ctl.dispose();
    if (txt == null) return;
    final n = widget.st.importJson(txt);
    _snack(n < 0 ? 'El texto pegado no es un reglaje válido.' : '$n importados.');
  }
}

class CompareTable extends StatelessWidget {
  final AppState st;
  const CompareTable(this.st, {super.key});
  @override
  Widget build(BuildContext context) {
    final bc = st.compare, pal = Pal.of(context);
    if (bc == null) {
      return Text('Elige un reglaje para verlo en azul discontinuo en las vistas y con sus diferencias aquí.',
          style: TextStyle(color: pal.mute));
    }
    final s = st.cur, a = st.calcA, b = st.calcB!;
    final rows = <(String, double, double, int, String)>[
      ('Caída delantera', s.f.camber, bc.f.camber, 2, '°'),
      ('Avance', s.f.caster, bc.f.caster, 2, '°'),
      ('Convergencia del. por rueda', s.f.toe, bc.f.toe, 2, '°'),
      ('Caída trasera', s.r.camber, bc.r.camber, 2, '°'),
      ('Convergencia tras. por rueda', s.r.toe, bc.r.toe, 2, '°'),
      ('Altura del. (centro a aleta)', s.f.height, bc.f.height, 0, ' mm'),
      ('Altura tras.', s.r.height, bc.r.height, 0, ' mm'),
      ('ET − separador del.', s.f.et - s.f.spacer, bc.f.et - bc.f.spacer, 0, ' mm'),
      ('ET − separador tras.', s.r.et - s.r.spacer, bc.r.et - bc.r.spacer, 0, ' mm'),
      ('Vía delantera', 2 * a.fl.cy, 2 * b.fl.cy, 0, ' mm'),
      ('Vía trasera', 2 * a.rl.cy, 2 * b.rl.cy, 0, ' mm'),
      ('Caída real izq. (giro actual)', a.fl.camb, b.fl.camb, 2, '°'),
      ('Caída real dcha. (giro actual)', a.fr.camb, b.fr.camb, 2, '°'),
      ('Contacto izq.', patch(a.fl, s.f, loadF).frac * 100, patch(b.fl, bc.f, loadF).frac * 100, 0, '%'),
      ('Contacto dcha.', patch(a.fr, s.f, loadF).frac * 100, patch(b.fr, bc.f, loadF).frac * 100, 0, '%'),
    ];
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: DataTable(
          columnSpacing: 18,
          horizontalMargin: 4,
          columns: [
            const DataColumn(label: Text('Cota')),
            const DataColumn(label: Text('Actual'), numeric: true),
            DataColumn(label: Text(bc.name.length > 18 ? '${bc.name.substring(0, 18)}…' : bc.name), numeric: true),
            const DataColumn(label: Text('Diferencia'), numeric: true),
          ],
          rows: [
            for (final r in rows)
              DataRow(cells: [
                DataCell(Text(r.$1)),
                DataCell(Text('${fmt(r.$2, r.$4)}${r.$5}')),
                DataCell(Text('${fmt(r.$3, r.$4)}${r.$5}')),
                DataCell(Text('${sgn(r.$2 - r.$3, r.$4)}${r.$5}', style: TextStyle(color: pal.cmp, fontWeight: FontWeight.w600))),
              ]),
          ],
        ),
      ),
      const SizedBox(height: 6),
      Text('Llantas actuales: del. ${wheelSize(s.f)}, tras. ${wheelSize(s.r)}. Comparado: del. ${wheelSize(bc.f)}, tras. ${wheelSize(bc.r)}.',
          style: TextStyle(fontSize: 13, color: pal.mute)),
    ]);
  }
}

// ---------------- Info ----------------

class InfoPage extends StatelessWidget {
  const InfoPage({super.key});
  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme, mute = Pal.of(context).mute;
    const data = [
      ('Avance de fábrica', '4,4° ±0,75°'),
      ('Caída delantera de fábrica', '+0,4° ±0,75°'),
      ('Caída trasera de fábrica', '−0,7° ±0,5°'),
      ('Inclinación del pivote', '11,3°'),
      ('Giro máximo (brazos de serie)', '37,3° interior / 32,5° exterior'),
      ('Batalla', '2265 mm'),
      ('Vía delantera', '1410 mm'),
      ('Vía trasera', '1430 mm (aprox.)'),
      ('Llanta y neumático de serie', '15x6 ET40, 195/50R15 (o 14x6 ET45, 185/60R14)'),
      ('Anclaje', '4x100, buje 54,1 mm'),
    ];
    return ListView(padding: const EdgeInsets.all(16), children: [
      Text('Datos de serie NB1 1.8', style: t.titleLarge!.copyWith(fontWeight: FontWeight.w700)),
      const SizedBox(height: 8),
      for (final d in data)
        ListTile(contentPadding: EdgeInsets.zero, dense: true, title: Text(d.$1), trailing: Text(d.$2, textAlign: TextAlign.right)),
      const SizedBox(height: 10),
      Text(
          'Fuentes: manual de taller, miata.net y auto-data. Son aproximados la vía trasera, la posición del labio de aleta, el Ackermann de serie y el modelo de huella, que es simplificado y sirve para comparar, no para medir. Las cotas que metes se toman como medidas a la altura que indicas. El perfil está calcado de una foto lateral de un NB1 de serie. Coche dibujado genérico, sin marcas.',
          style: t.bodySmall!.copyWith(color: mute)),
    ]);
  }
}
