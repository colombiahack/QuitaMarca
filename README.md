# QuitaMarca

Editor de **imágenes y videos** que corre 100 % en el navegador: sin servidor, sin instalar nada y sin subir tus archivos.

**Úsalo aquí:** https://colombiahack.github.io/QuitaMarca/

## Funciones
- **Recortar y girar:** recorte libre o por proporción (1:1, 9:16, 16:9, 4:5), girar 90° y voltear. En video, elegir inicio y fin.
- **Ajustes:** brillo, contraste, saturación y blanco y negro.
- **Texto y logo propio:** se arrastran a cualquier posición.
- **Ocultar zonas** (caras, placas, datos): desenfocar, pixelar o tapar. Para datos sensibles usa **Tapar**.
- **Quitar marca / logo:** rellena una zona rectangular a partir de sus bordes.
- **Deshacer y rehacer** (también con Ctrl+Z y Ctrl+Y).
- **Abrir** con el botón, arrastrando o pegando el archivo.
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
- Exportar un video dura lo mismo que el video. Si cambias de pestaña o de app, se pausa y sigue al volver.
- El formato del video y del audio depende del navegador. Si no puede grabar MP4, se guarda en WebM.
- Un video muy grande puede ir lento: exporta en 720p.
- Quitar marca usa zonas rectangulares y fijas, y rinde mejor sobre fondos simples.

## Licencia
[MIT](LICENSE).
