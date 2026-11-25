# Alineado NB1: app Android

Simulador de alineado para el MX-5 NB1 1.8 de drift. Es la misma app que la versión web: tiene todas las cotas, las vistas en alzado, perfil y planta, la dirección, la caída real con la rueda girada, la huella, el Ackermann, el radio de giro, los reglajes guardados con comparación, la foto superpuesta y la opción de copiar y pegar reglajes.

## Cómo abrirla en Android Studio

1. Instala **Android Studio** y, dentro de él, los plugins **Flutter** y **Dart** (Settings → Plugins).
2. Instala el **SDK de Flutter estable** (versión 3.32 o posterior; se ha probado con la 3.50.1) desde https://docs.flutter.dev/get-started/install. En Android Studio, indica su ruta en Settings → Languages & Frameworks → Flutter.
3. Descomprime este zip y abre la carpeta `alineado_nb1` con **File → Open**.
4. Cuando lo pida, pulsa **Pub get**. Si no lo pide, ejecuta `flutter pub get` en el terminal.
5. Conecta el móvil con la depuración USB activada, o arranca un emulador, y pulsa **Run ▶**.

## Generar el APK para instalarlo en el móvil

En el terminal de Android Studio, dentro de la carpeta del proyecto:

```
flutter build apk --release
```

El APK queda en `build/app/outputs/flutter-apk/app-release.apk`. Pásalo al móvil e instálalo; Android te pedirá permitir instalar apps de origen desconocido. Este APK va firmado con la clave de depuración, que basta para uso personal. Para publicarlo en Google Play habría que crear una clave propia.

## Estructura

- `lib/model.dart`: campos, rangos, reglajes de ejemplo y formato de números.
- `lib/geo.dart`: motor de geometría (orientación de rueda, giro, Ackermann, huella). Es el mismo cálculo que la versión web.
- `lib/painters.dart`: dibujo de las tres vistas, la sección del neumático y la huella. El perfil está calcado de una foto de un NB1 de serie.
- `lib/state.dart`: estado de la app y guardado en el móvil.
- `lib/main.dart`: pantallas Banco, Reglajes y Datos, y el panel de Ajustes.
- `test/geo_test.dart`: pruebas del motor de cálculo (`flutter test`).
