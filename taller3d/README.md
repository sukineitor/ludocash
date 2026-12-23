# Despiece, taller 3D

Aplicación web independiente del juego: explora, diagnostica y repara 7 vehículos (dos motos lineales, mototaxi, hatchback, sedán, SUV y camioneta) sobre modelos 3D generados por código.

## Abrir

Son módulos estáticos, sin compilación. Desde la raíz del repositorio:

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000/taller3d/`. three.js 0.180.0 y las fuentes van incluidas en `vendor/`: tras la primera visita funciona sin conexión.

## Desplegar

Es una web instalable (PWA) con sitio propio en Netlify. Antes de cada despliegue, regenera la lista sin conexión y sube la carpeta:

```bash
node taller3d/scripts/sw.mjs
```

```bash
npx netlify-cli deploy --prod --no-build --dir=taller3d --site=despiece-taller3d
```

## Archivos

| Archivo | Contenido |
| --- | --- |
| `js/kit.js` | Geometrías y materiales base; `Builder` agrupa piezas |
| `js/engine.js`, `js/car.js`, `js/moto.js` | Modelos de motor, autos, motos y mototaxi |
| `js/vehicles.js` | Catálogo: medidas, datos técnicos y plan de mantenimiento |
| `js/data-parts.js`, `js/data-moto.js` | Fichas, guías paso a paso y repuestos |
| `js/data-symptoms.js` | Síntomas, causas, flujos y conexiones |
| `js/data-codes.js` | Códigos de escáner OBD-II |
| `js/scene.js` | Cámara, rayos X, despiece, corte, selección y flujos |
| `js/store.js` | Notas, listas e historial (localStorage y, si existe, base de datos privada) |
| `app.webmanifest`, `scripts/sw.mjs` | Instalación y uso sin conexión |
| `js/ui.js`, `css/app.css` | Interfaz |

Para agregar un vehículo, añade una entrada en `vehicles.js` y su miniatura en `img/`. Para agregar un síntoma, una entrada en `data-symptoms.js`.

Las cifras son valores típicos por clase de vehículo. Para torques, medidas y fluidos manda el manual del fabricante.
