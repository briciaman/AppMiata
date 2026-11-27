# Alineado NB1 para Android

Esta es la última versión completa de la app web del MX-5 NB1 (alineado, vistas, huellas, roces, Ghost Mode, setup completo, Simulación y Optimizador con bloqueos), empaquetada como app Android con Flutter.

- La app web va dentro de `assets/web/` (index.html, styles.css, js/, fonts/, icons/), con las fuentes incluidas, así que funciona **sin conexión**.
- `lib/main.dart` solo abre ese archivo en un WebView. El botón atrás de Android cierra primero la simulación o la ventana abierta.
- Los reglajes se guardan en el propio móvil (almacenamiento del WebView).

## Compilar en Android Studio
1. Instala Flutter (3.38 o más reciente) y el plugin Flutter en Android Studio.
2. Descomprime el zip y abre la carpeta `alineado_nb1` con *File > Open*.
3. En una terminal dentro de la carpeta: `flutter pub get`
4. Conecta el móvil con depuración USB y pulsa Run, o genera el APK con `flutter build apk --release` (sale en `build/app/outputs/flutter-apk/app-release.apk`).

## Actualizar la app más adelante
Sustituye el contenido de `assets/web/` por la carpeta de la nueva versión web (sin `sw.js`, que en la app no hace falta) y vuelve a compilar. Si añades carpetas nuevas, decláralas en `pubspec.yaml` bajo `assets:`.
