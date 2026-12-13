# Mi alimentación NZ

App para planificar comidas con alimentos de Pak'nSave, Woolworths y New World: ideas de comidas para cada día, macros y micronutrientes, opción vegetariana o no, filtros sin gluten y bajo FODMAP, lista de compras y presupuesto semanal.

Es una **app web instalable (PWA)**: el mismo código funciona en iPhone, Android y computador, se instala en la pantalla de inicio y funciona sin internet. No necesita App Store ni Google Play.

## Abrirla en Claude Code
1. Descomprime esta carpeta donde quieras guardar tus proyectos (por ejemplo, Documentos).
2. En la app de escritorio de Claude, abre **Code** y elige esta carpeta. Desde la terminal también funciona: `cd app-alimentacion` y luego `claude`.
3. Claude Code lee `CLAUDE.md` solo y ya sabe de qué se trata el proyecto. Puedes empezar con algo como:
   > Lee el proyecto y explícame cómo está organizado. Después ayúdame a publicarlo gratis en GitHub Pages para abrirlo desde el teléfono.

## Probarla en tu computador
En la carpeta del proyecto:
```
python3 -m http.server 8000
```
y abre http://localhost:8000. También puedes abrir `index.html` con doble clic (así no funciona el modo sin internet).

## Instalarla en el teléfono
Primero hay que publicarla en internet (por ejemplo con GitHub Pages; Claude Code te guía). Después:
- **iPhone:** abre el enlace en Safari → Compartir → "Agregar a pantalla de inicio".
- **Android:** abre el enlace en Chrome → menú ⋮ → "Instalar app".

## Importante
Los precios son de referencia y algunos son estimados (≈); edítalos en la pestaña Alimentos. Los valores nutricionales y las porciones FODMAP son aproximados. La app no reemplaza la indicación de un médico o nutricionista.
