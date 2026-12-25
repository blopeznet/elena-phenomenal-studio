<p align="center">
  <img src="public/logo.svg" alt="" width="160" />
</p>

<h1 align="center">Elena Phenomenal Studio</h1>

> **Uso personal y no comercial.** Este proyecto existe para aprender a manejar dispositivos desde el navegador (impresora térmica por Bluetooth y cámara). No se vende ni se ofrece como producto.
>
> *Personal, non-commercial project, made to learn how to work with devices from the browser.*

App web para que niñas y niños de 8 a 10 años dibujen y creen etiquetas, y las impriman en una impresora térmica Phomemo.

## Qué hace

- Dibujar con pinceles, colores y pegatinas que se pueden mover.
- Colorear plantillas.
- Hacer fotos o importar imágenes.
- Crear etiquetas con nombre y código QR, y listas para tachar.
- Imprimir, o guardar como PNG o PDF (58 mm o A4).
- Español e inglés.

## Dispositivos

| Dispositivo | Uso | Requisitos |
| --- | --- | --- |
| Impresora Phomemo | Web Bluetooth, comandos ESC/POS | Chrome o Edge. No funciona en Safari de iPhone/iPad. |
| Cámara | `getUserMedia` (linterna si el equipo la tiene) | HTTPS o `localhost`, y permiso del usuario. |

## Instalar en el teléfono

Abre <https://blopeznet.github.io/elena-phenomenal-studio/> y:

- **Android (Chrome):** menú ⋮ › «Instalar aplicación».
- **iPhone/iPad (Safari):** Compartir › «Añadir a pantalla de inicio». Sin impresión Bluetooth.

Tras la primera visita también abre sin conexión.

## Puesta en marcha

Requiere Node.js 20.19 o superior, o 22.12 o superior.

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/
npm run preview  # sirve dist/
```

La app se sirve bajo `/elena-phenomenal-studio/` (ver `vite.config.js`).

Cada push a `main` despliega en GitHub Pages (`.github/workflows/deploy.yml`):
<https://blopeznet.github.io/elena-phenomenal-studio/>

## Privacidad

No hay servidor propio, cuentas ni analítica. Dibujos, listas y fotos se guardan en el navegador del dispositivo. Al importar una imagen por URL, el navegador la descarga de esa dirección.

## Créditos

El nombre y el ambiente son propios. El estilo pastel se inspira en los cuentos de ponis, sin usar personajes ni logotipos de terceros. Fuente [Fredoka](https://fonts.google.com/specimen/Fredoka) (SIL Open Font License).

Phomemo es una marca de su propietario. Este proyecto no está afiliado a ella.
