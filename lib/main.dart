import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// Alineado NB1: la app web completa (motor, vistas, simulación y optimizador)
/// va empaquetada en assets/web/index.html y se carga sin conexión en un WebView.
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(statusBarColor: Color(0xFF121416)));
  runApp(const AlineadoApp());
}

class AlineadoApp extends StatelessWidget {
  const AlineadoApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Alineado NB1',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(colorSchemeSeed: const Color(0xFFD63A2F), useMaterial3: true),
        home: const WebShell(),
      );
}

class WebShell extends StatefulWidget {
  const WebShell({super.key});
  @override
  State<WebShell> createState() => _WebShellState();
}

class _WebShellState extends State<WebShell> {
  late final WebViewController _c;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _c = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onPageFinished: (_) => setState(() => _loading = false),
        // Todo es local: no se abre ninguna web externa dentro de la app.
        onNavigationRequest: (r) => r.url.startsWith('file:') || r.url.startsWith('data:') || r.url.startsWith('blob:') || r.url == 'about:blank'
            ? NavigationDecision.navigate
            : NavigationDecision.prevent,
      ))
      ..loadFlutterAsset('assets/web/index.html');
  }

  Future<bool> _back() async {
    // Botón atrás de Android: primero cierra la simulación o los diálogos abiertos.
    final r = await _c.runJavaScriptReturningResult(
        "(function(){var d=[...document.querySelectorAll('dialog[open]')];if(d.length){d[d.length-1].close();return 1}var s=document.getElementById('sim');if(s&&s.classList.contains('on')){document.getElementById('sclose').click();return 1}return 0})()");
    return r.toString() == '1';
  }

  @override
  Widget build(BuildContext context) => PopScope(
        canPop: false,
        onPopInvokedWithResult: (didPop, _) async {
          if (didPop) return;
          if (!await _back()) SystemNavigator.pop();
        },
        child: Scaffold(
          backgroundColor: const Color(0xFF121416),
          body: SafeArea(
            child: Stack(children: [
              WebViewWidget(controller: _c),
              if (_loading) const Center(child: CircularProgressIndicator()),
            ]),
          ),
        ),
      );
}
