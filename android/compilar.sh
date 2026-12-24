#!/bin/bash
# Genera el APK sin Android Studio. En Ubuntu/Debian:
#   sudo apt install default-jdk aapt apksigner zipalign dalvik-exchange libandroid-23-java
# Uso: LLAVE=ruta/llave.jks CLAVE=contraseña android/compilar.sh salida.apk
# Usa siempre la misma llave: Android solo actualiza la app si la firma coincide. No la subas al repositorio.
set -euo pipefail
salida=$(realpath "${1:?falta el nombre del APK}")
: "${LLAVE:?falta LLAVE}" "${CLAVE:?falta CLAVE}"; LLAVE=$(realpath "$LLAVE"); export CLAVE
cd "$(dirname "$0")"
jar=/usr/lib/android-sdk/platforms/android-23/android.jar
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
mkdir -p "$t/assets" "$t/clases"
cp ../index.html ../mediabunny.min.js ../manifest.json ../icon-*.png ../apple-touch-icon.png "$t/assets/"
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar" -d "$t/clases" $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$t/classes.dex" "$t/clases"
aapt package -f -M AndroidManifest.xml -S res -A "$t/assets" -I "$jar" -F "$t/base.apk"
(cd "$t" && aapt add base.apk classes.dex >/dev/null)
zipalign -f 4 "$t/base.apk" "$t/alineado.apk"
apksigner sign --min-sdk-version 24 --ks "$LLAVE" --ks-pass env:CLAVE --out "$salida" "$t/alineado.apk"
rm -f "$salida.idsig"
apksigner verify "$salida" && echo "Listo: $salida"
