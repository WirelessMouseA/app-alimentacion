# Mi alimentación NZ — guía del proyecto para Claude Code

## Qué es
App web instalable (PWA) en español para planificar comidas con alimentos fáciles de encontrar en los supermercados de Nueva Zelanda (Pak'nSave, Woolworths, New World). Funciona en iPhone, Android y computador desde el navegador, y se puede instalar en la pantalla de inicio.

La usan dos personas en casa. El dueño del proyecto está aprendiendo a programar: explica los cambios en español simple, paso a paso, y pide confirmación antes de borrar archivos o cambiar mucho la estructura.

## Qué hace hoy
- **Día:** desayuno, almuerzo, snack y cena con kcal, proteína, carbohidratos, grasa, costo por porción, ingredientes y preparación. Botón "Otra idea" por comida.
- **Total del día:** calorías y proteína contra las metas de Ajustes; fibra, hierro, calcio, zinc, magnesio, vitamina C, B12 y omega 3 contra las referencias NRV de Australia y NZ (mujer u hombre de 19 a 50 años). En modo vegetariano la meta de hierro se multiplica por 1,8.
- **Semana:** plan de 7 días generado con semilla (la misma semana da el mismo plan), máximo 2 repeticiones por comida y preferencia por ingredientes compartidos para que sobre menos.
- **Compras:** lista agrupada por categoría, envases completos o por peso, total estimado contra el presupuesto semanal, "Ya tengo", marcar comprado y copiar la lista.
- **Alimentos:** ~60 alimentos con precio editable, macros y micros por 100 g/ml o por unidad, y etiquetas vegetariano / sin gluten / FODMAP. Botón "Ver precio" que abre la búsqueda en la web del supermercado elegido (palabras en inglés en `BUSQUEDA` de `data/alimentos.js`; direcciones en `TIENDAS` de `app.js`).
- **Ajustes:** supermercado, presupuesto, porciones por comida, vegetariano, sin gluten, bajo FODMAP, snack, metas y referencia de micronutrientes. Respaldo copiar/pegar para pasar datos entre teléfonos.

## Estructura
- `index.html` — estructura de la página y metadatos de PWA.
- `styles.css` — estilos (móvil primero, modo claro y oscuro).
- `app.js` — toda la lógica: estado, cálculos, generador del plan, vistas y eventos.
- `data/alimentos.js` — `ALIMENTOS`, `CATEGORIAS`, `NUTRIENTES`. Cada alimento se crea con `F(...)`; el orden de los campos está documentado al inicio del archivo.
- `data/comidas.js` — `COMIDAS`: recetas de 1 porción con ingredientes `[id, cantidad]`.
- `manifest.webmanifest`, `sw.js`, `icons/` — instalación y modo sin internet.

No hay compilación ni dependencias. Los datos van en archivos `.js` (no `.json`) para que la app también abra con doble clic.

## Reglas del proyecto
- Todo el texto visible en español (estilo chileno: palta, frutillas, porotos, zapallo, maravilla, trutro).
- Moneda NZD, unidades métricas, formato numérico `es-CL`.
- Precios: referencia de Pak'nSave; `estimado: true` cuando no está verificado. Diferencias por tienda en `TIENDAS` de `app.js` (Consumer NZ, junio 2026).
- Nutrición aproximada; FODMAP con porciones de referencia aproximadas de Monash (`fodmapMax`). No presentar nada como consejo médico.
- Los pasos de las recetas usan palabras genéricas ("pan", "fideos", "tortillas") porque los filtros cambian ingredientes (`cambio` en alimentos).
- Al cambiar archivos que guarda el service worker, sube `VERSION` en `sw.js`.
- Mantener la clave de localStorage `mi-alimentacion-nz-v1`; si cambia la forma de los datos, convierte los datos guardados en vez de perderlos.

## Cómo probar
```
python3 -m http.server 8000
```
Luego abre http://localhost:8000 en el navegador (en modo teléfono de las herramientas de desarrollador).

## Ideas para seguir (en orden sugerido)
1. Revisar precios reales en la tienda y completar los marcados como estimados.
2. Más recetas y alimentos (pescado congelado, hummus, legumbres secas, frutas de temporada).
3. Publicar gratis en GitHub Pages para abrirla desde cualquier teléfono.
4. Sincronizar el plan y la lista entre dos teléfonos (por ejemplo con Supabase o Firebase).
5. Porciones distintas por persona (una come más que la otra).
6. Registro de peso y composición corporal para ver avances.
7. Si algún día hace falta estar en App Store o Google Play, empaquetar esta misma app con Capacitor.
