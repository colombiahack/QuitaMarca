# QuitaMarca

Editor de **imágenes y videos** que corre 100 % en el navegador: sin servidor, sin instalar nada y sin subir tus archivos.

**Úsalo aquí:** https://colombiahack.github.io/QuitaMarca/

## Funciones
- **Recortar y girar:** recorte libre o por proporción (1:1, 9:16, 16:9, 4:5), girar 90° y voltear. En video, elegir inicio y fin.
- **Cambiar de formato** sin recortar: 9:16, 4:5, 1:1 o 16:9, con fondo desenfocado o de color.
- **Mi marca:** guarda tu usuario, logo, colores y letra, y aplícalos con un toque.
- **Ajustes:** brillo, contraste, saturación y blanco y negro.
- **Texto y logo propio:** se arrastran a cualquier posición.
- **Ocultar zonas** (caras, placas, datos): desenfocar, pixelar o tapar. Para datos sensibles usa **Tapar**. En video, la zona puede **seguir el movimiento** de una cara o placa.
- **Quitar marca / logo:** rellena una zona rectangular a partir de sus bordes.
- **Deshacer y rehacer** (también con Ctrl+Z y Ctrl+Y).
- **Abrir** con el botón, arrastrando o pegando el archivo.
- **Exportación rápida** de video en MP4, cuadro por cuadro y conservando el audio original cuando es posible.
- **Exportar:** PNG o JPG; en video, MP4 o WebM según el navegador. En el teléfono puedes compartir directamente.
- **Guardar en el teléfono:** en iPhone, desde «Guardar en Fotos»; en Android, queda en Descargas y la galería lo muestra en Download.
- **Instalable** en el teléfono, y funciona sin internet después de la primera visita.

> Úsalo solo con contenido propio o con licencia. La función de quitar marca no está pensada para material protegido de terceros.

## Privacidad
Todo se procesa en tu dispositivo. La página incluye una política de seguridad (CSP) con la que el propio navegador bloquea el envío de datos a otros servidores.

## Archivos
| Archivo | Qué hace |
|---|---|
| `index.html` | Toda la app: interfaz, relleno, efectos, render y exportación. |
| `mediabunny.min.js` | Lee y escribe archivos de video para la exportación rápida y el seguimiento. Es una versión reducida de [Mediabunny](https://github.com/Vanilagy/mediabunny) 1.66.8, licencia MPL-2.0. |
| `sw.js` | Permite abrir la app sin internet. |
| `manifest.json` e íconos | Permiten instalarla como app. |
| `pruebas.test.js` | Pruebas del procesamiento de píxeles. |

## App de Android
La carpeta `android/` empaqueta esta misma página en un APK (Android 10 o superior) que funciona sin internet y guarda directo en la galería, en el álbum QuitaMarca. Las instrucciones están en `android/compilar.sh`.

## Publicar en GitHub Pages
1. Sube estos archivos a la rama `main`.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.

Para probarlo en tu equipo:
```bash
python3 -m http.server 8000   # y abre http://localhost:8000
node pruebas.test.js          # pruebas
```

## Limitaciones
- La exportación rápida necesita un navegador con WebCodecs. Si no está disponible, el video se graba a velocidad normal.
- El seguimiento no reconoce caras: sigue la zona que marcas. Puede perderse si algo la tapa o gira mucho, así que revisa el video antes de publicar.
- El formato del video y del audio depende del navegador. Si no puede grabar MP4, se guarda en WebM.
- Un video muy grande puede ir lento: exporta en 720p.
- Quitar marca usa zonas rectangulares y fijas, y rinde mejor sobre fondos simples.

## Licencia
[MIT](LICENSE). `mediabunny.min.js` conserva su propia licencia, MPL-2.0.
