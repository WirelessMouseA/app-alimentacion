// Base de alimentos de supermercados de Nueva Zelanda (Pak'nSave, Woolworths, New World).
//
// Precio: referencia de la tienda online de Pak'nSave (diciembre 2026), en NZD.
//   estimado = 1 → precio aproximado, no verificado en tienda. Se puede editar en la app.
// Nutrición: por 100 g / 100 ml, o por unidad si unidad = 'u'. Valores aproximados de
//   tablas de composición (USDA / NZ FOODfiles) y etiquetas. Revisa siempre la etiqueta.
// fodmapMax: porción baja en FODMAP de referencia (aprox. Monash), en g/ml/unidades.
//   null = sin límite práctico · 0 = alto en FODMAP en porciones normales.
// cambio: reemplazo automático cuando se activa "sin gluten" o "bajo FODMAP".
//   [idReemplazo, factorDeCantidad]; idReemplazo '' = se omite el ingrediente.

const CATEGORIAS = {
  pv: 'Proteínas vegetales',
  pa: 'Carnes y pescado',
  lh: 'Lácteos y huevos',
  gr: 'Granos, panes y tubérculos',
  fr: 'Frutas',
  ve: 'Verduras',
  se: 'Semillas y frutos secos',
  de: 'Despensa',
};

// Orden de los valores nutricionales en cada alimento:
const NUTRIENTES = ['kcal', 'prot', 'carb', 'grasa', 'fibra', 'hierro', 'calcio', 'zinc', 'magnesio', 'vitC', 'b12', 'omega3'];

// F(id, nombre, categoría, envase, cantidad por envase, unidad, precio, estimado,
//   vegetariano, sinGluten, fodmapMax, [nutrientes], cambio)
function F(id, nombre, categoria, envase, cantidad, unidad, precio, estimado, vegetariano, sinGluten, fodmapMax, n, cambio) {
  const nutri = {};
  NUTRIENTES.forEach((k, i) => { nutri[k] = n[i]; });
  return { id, nombre, categoria, envase, cantidad, unidad, precio, estimado: !!estimado, vegetariano: !!vegetariano, sinGluten: !!sinGluten, fodmapMax, nutri, cambio: cambio || {} };
}

const ALIMENTOS = [
  // Lácteos y huevos
  F('huevo', 'Huevos', 'lh', 'Docena', 12, 'u', 8.85, 0, 1, 1, null, [72, 6.3, 0.4, 4.8, 0, 0.9, 28, 0.65, 6, 0, 0.45, 0.04]),
  F('claras', 'Claras de huevo líquidas (Zeagold)', 'lh', '980 ml', 980, 'ml', 13.49, 0, 1, 1, null, [48, 10.5, 0.7, 0.2, 0, 0.1, 7, 0.03, 11, 0, 0.09, 0]),
  F('yog_prot', 'Yogur griego alto en proteína (tipo Kalo)', 'lh', '800 g', 800, 'g', 7.89, 0, 1, 1, 0, [74, 9.5, 2.7, 2.8, 0, 0.1, 110, 0.5, 11, 0, 0.4, 0.02], { fodmap: ['yog_sl', 1] }),
  F('yog_nat', 'Yogur natural bajo en grasa', 'lh', '750 g', 750, 'g', 3.29, 0, 1, 1, 0, [56, 5.5, 7, 0.4, 0, 0.1, 180, 0.9, 17, 0.8, 0.5, 0], { fodmap: ['yog_sl', 1] }),
  F('yog_sl', 'Yogur natural sin lactosa', 'lh', '500 g', 500, 'g', 5.49, 1, 1, 1, null, [62, 5, 5, 2.5, 0, 0.1, 150, 0.6, 14, 0.5, 0.4, 0]),
  F('cottage', 'Queso cottage (Anchor)', 'lh', '500 g', 500, 'g', 7.79, 0, 1, 1, 0, [100, 12.4, 2.3, 4.7, 0, 0.1, 85, 0.4, 8, 0, 0.45, 0]),
  F('queso', 'Queso Edam (Pams)', 'lh', '500 g', 500, 'g', 7.99, 0, 1, 1, null, [350, 25, 1.4, 27, 0, 0.4, 730, 3.8, 30, 0, 1.5, 0.2]),
  F('leche', 'Leche entera (Pams Value)', 'lh', '3 L', 3000, 'ml', 6.97, 0, 1, 1, 0, [65, 3.4, 4.8, 3.3, 0, 0, 120, 0.4, 11, 0, 0.4, 0.02], { fodmap: ['leche_sl', 1] }),
  F('leche_sl', 'Leche sin lactosa', 'lh', '2 L', 2000, 'ml', 5.99, 1, 1, 1, null, [62, 3.3, 4.8, 3.2, 0, 0, 120, 0.4, 11, 0, 0.4, 0.02]),

  // Proteínas vegetales
  F('leche_soya', 'Leche de soya Pams (hecha de proteína de soya)', 'pv', '1 L', 1000, 'ml', 2.49, 0, 1, 1, 250, [52, 3, 5, 2.2, 0.3, 0.4, 120, 0.3, 15, 0, 0.4, 0.15]),
  F('tofu', 'Tofu firme (Pams)', 'pv', '450 g', 450, 'g', 6.99, 0, 1, 1, 170, [130, 13, 2, 7.5, 1, 2.5, 200, 1.3, 55, 0, 0, 0.4]),
  F('tempeh', 'Tempeh', 'pv', '250 g', 250, 'g', 6.79, 0, 1, 1, 100, [192, 20, 7.6, 10.8, 5, 2.7, 111, 1.1, 81, 0, 0.1, 0.2]),
  F('edamame', 'Edamame congelado, sin vaina', 'pv', '500 g', 500, 'g', 4.99, 1, 1, 1, 90, [121, 11, 9, 5, 5, 2.3, 63, 1.4, 64, 6, 0, 0.3]),
  F('lent_lata', 'Lentejas en lata (Pams), escurridas', 'pv', 'Lata 400 g (~240 g escurridas)', 240, 'g', 0.99, 0, 1, 1, 46, [100, 7.5, 15, 0.5, 4.5, 2.2, 20, 1, 30, 1, 0, 0.05]),
  F('garbanzos', 'Garbanzos en lata (Pams), escurridos', 'pv', 'Lata 400 g (~240 g escurridos)', 240, 'g', 0.99, 0, 1, 1, 42, [125, 7, 17, 2.5, 5.5, 1.3, 40, 0.9, 25, 0.5, 0, 0.05]),
  F('porotos_negros', 'Porotos negros en lata (Pams), escurridos', 'pv', 'Lata 410 g (~240 g escurridos)', 240, 'g', 0.99, 0, 1, 1, 40, [110, 7, 16, 0.5, 7, 1.8, 35, 0.7, 40, 0, 0, 0.1]),
  F('lent_secas', 'Lentejas rojas secas (Pams)', 'pv', '500 g', 500, 'g', 2.29, 0, 1, 1, 0, [350, 23.5, 50, 1.3, 11, 7, 50, 3.6, 100, 1.5, 0, 0.1]),
  F('prot_soya', 'Proteína de soya en polvo', 'pv', '1 kg', 1000, 'g', 39.99, 1, 1, 1, null, [380, 85, 3, 2, 0.5, 14, 180, 4, 40, 0, 0, 0]),

  // Carnes y pescado
  F('pollo', 'Pechuga de pollo sin piel', 'pa', 'Por kg', 1000, 'g', 13.99, 0, 0, 1, null, [110, 23, 0, 1.5, 0, 0.4, 5, 0.8, 28, 0, 0.3, 0.03]),
  F('trutro', 'Trutro de pollo deshuesado (thigh fillet)', 'pa', 'Por kg', 1000, 'g', 14.89, 0, 0, 1, null, [145, 19, 0, 7.5, 0, 0.8, 8, 1.6, 23, 0, 0.5, 0.05]),
  F('carne', 'Carne molida de vacuno (prime mince)', 'pa', 'Por kg', 1000, 'g', 22.99, 0, 0, 1, null, [200, 20, 0, 13, 0, 2.2, 15, 4.5, 20, 0, 2.2, 0.05]),
  F('atun', 'Atún en agua (Pams)', 'pa', 'Lata 185 g', 185, 'g', 2.39, 0, 0, 1, null, [115, 26, 0, 1, 0, 1, 15, 0.6, 30, 0, 2.5, 0.25]),

  // Granos, panes y tubérculos
  F('arroz', 'Arroz jazmín (Pams), crudo', 'gr', '1 kg', 1000, 'g', 3.19, 0, 1, 1, null, [354, 7.1, 78, 0.7, 1.3, 0.8, 10, 1.1, 25, 0, 0, 0.01]),
  F('avena', 'Avena (Pams rolled oats)', 'gr', '1,5 kg', 1500, 'g', 4.49, 0, 1, 0, 52, [361, 14, 54, 6.8, 10, 4.5, 50, 3.6, 140, 0, 0, 0.1]),
  F('quinoa', 'Quinoa, cruda', 'gr', '500 g', 500, 'g', 6.49, 1, 1, 1, null, [368, 14, 64, 6, 7, 4.6, 47, 3.1, 197, 0, 0, 0.26]),
  F('pasta', 'Fideos de trigo (Diamond), crudos', 'gr', '500 g', 500, 'g', 2.69, 0, 1, 0, 0, [355, 12, 72, 1.5, 3, 1.3, 20, 1.3, 50, 0, 0, 0.03], { sinGluten: ['fideos_arroz', 0.8], fodmap: ['fideos_arroz', 0.8] }),
  F('fideos_arroz', 'Fideos de arroz, crudos', 'gr', '400 g', 400, 'g', 2.99, 1, 1, 1, null, [360, 6, 80, 0.6, 1.6, 0.7, 18, 0.7, 12, 0, 0, 0]),
  F('tortilla', 'Tortillas de maíz', 'gr', '12 unidades', 12, 'u', 4.99, 1, 1, 1, null, [55, 1.4, 11, 0.7, 1.5, 0.3, 20, 0.3, 18, 0, 0, 0.01]),
  F('wrap', 'Wraps de trigo', 'gr', '8 unidades', 8, 'u', 3.99, 1, 1, 0, 0, [180, 5, 30, 4, 1.8, 1.5, 60, 0.4, 15, 0, 0, 0.05], { sinGluten: ['tortilla', 2], fodmap: ['tortilla', 2] }),
  F('pan_freya', "Pan Freya's Lower Carb Soy & Linseed", 'gr', '750 g (~18 rebanadas)', 750, 'g', 4.51, 0, 1, 0, 0, [253, 16.1, 24.8, 7.9, 9, 2.5, 80, 1.5, 60, 0, 0, 1.5], { sinGluten: ['pan_sg', 1], fodmap: ['pan_sg', 1] }),
  F('pan_sg', 'Pan sin gluten', 'gr', '500 g', 500, 'g', 6.99, 1, 1, 1, null, [250, 4, 45, 6, 6, 1, 40, 0.5, 20, 0, 0, 0.2]),
  F('papa', 'Papas', 'gr', '2,5 kg', 2500, 'g', 9.99, 0, 1, 1, null, [75, 2.5, 15.1, 0.2, 2, 0.5, 8, 0.3, 22, 15, 0, 0.01]),
  F('kumara', 'Kumara (camote)', 'gr', 'Por kg', 1000, 'g', 5.99, 0, 1, 1, 75, [86, 1.6, 20, 0.1, 3, 0.6, 30, 0.3, 25, 2.4, 0, 0]),

  // Frutas
  F('platano', 'Plátano', 'fr', 'Por kg', 1000, 'g', 3.49, 0, 1, 1, 50, [89, 1.1, 23, 0.3, 2.6, 0.3, 5, 0.2, 27, 8.7, 0, 0.03]),
  F('frutillas', 'Frutillas congeladas (Pams)', 'fr', '500 g', 500, 'g', 7.29, 0, 1, 1, 150, [32, 0.7, 7.7, 0.3, 2, 0.4, 16, 0.1, 13, 59, 0, 0.07]),
  F('arandanos', 'Arándanos congelados (Pams)', 'fr', '1 kg', 1000, 'g', 11.69, 0, 1, 1, 125, [57, 0.7, 14, 0.3, 2.4, 0.3, 6, 0.2, 6, 10, 0, 0.06]),
  F('kiwi', 'Kiwi verde', 'fr', 'Por kg (~13 unidades)', 1000, 'g', 4.49, 0, 1, 1, 150, [61, 1.1, 15, 0.5, 3, 0.3, 34, 0.1, 17, 93, 0, 0.04]),
  F('manzana', 'Manzana Royal Gala', 'fr', 'Por kg', 1000, 'g', 3.99, 0, 1, 1, 0, [52, 0.3, 14, 0.2, 2.4, 0.1, 6, 0, 5, 4.6, 0, 0.01]),
  F('naranja', 'Naranja', 'fr', 'Por kg', 1000, 'g', 3.99, 0, 1, 1, 130, [47, 0.9, 12, 0.1, 2.4, 0.1, 40, 0.1, 10, 53, 0, 0.01]),
  F('palta', 'Palta', 'fr', '1 unidad (~150 g)', 150, 'g', 1.29, 0, 1, 1, 30, [160, 2, 9, 15, 7, 0.6, 12, 0.6, 29, 10, 0, 0.11]),

  // Verduras
  F('zanahoria', 'Zanahoria', 've', 'Por kg', 1000, 'g', 1.49, 0, 1, 1, null, [41, 0.9, 10, 0.2, 2.8, 0.3, 33, 0.2, 12, 6, 0, 0]),
  F('brocoli', 'Brócoli', 've', '1 unidad (~350 g)', 350, 'g', 1.79, 0, 1, 1, 75, [34, 2.8, 7, 0.4, 2.6, 0.7, 47, 0.4, 21, 89, 0, 0.02]),
  F('espinaca', 'Espinaca baby (Pams)', 've', '120 g', 120, 'g', 2.49, 0, 1, 1, null, [23, 2.9, 3.6, 0.4, 2.2, 2.7, 99, 0.5, 79, 28, 0, 0.14]),
  F('tomate', 'Tomate', 've', 'Por kg', 1000, 'g', 7.99, 0, 1, 1, 120, [18, 0.9, 3.9, 0.2, 1.2, 0.3, 10, 0.2, 11, 14, 0, 0]),
  F('tom_lata', 'Tomate picado en lata (Pams Value)', 've', '400 g', 400, 'g', 0.83, 0, 1, 1, 100, [22, 1, 4, 0.1, 1, 0.9, 30, 0.2, 12, 9, 0, 0]),
  F('pepino', 'Pepino', 've', '1 unidad (~400 g)', 400, 'g', 1.79, 0, 1, 1, null, [15, 0.7, 3.6, 0.1, 0.5, 0.3, 16, 0.2, 13, 3, 0, 0]),
  F('lechuga', 'Lechuga', 've', '1 unidad (~400 g)', 400, 'g', 2.49, 1, 1, 1, null, [15, 1.4, 2.9, 0.2, 1.3, 0.9, 36, 0.2, 13, 9, 0, 0.06]),
  F('cebolla', 'Cebolla', 've', 'Por kg', 1000, 'g', 3.49, 0, 1, 1, 0, [40, 1.1, 9, 0.1, 1.7, 0.2, 23, 0.2, 10, 7, 0, 0], { fodmap: ['', 0] }),
  F('zapallo', 'Zapallo (crown pumpkin)', 've', '1 unidad (~3 kg)', 3000, 'g', 3.99, 1, 1, 1, 75, [40, 1, 9, 0.1, 2, 0.6, 30, 0.2, 20, 9, 0, 0.03]),
  F('zap_italiano', 'Zapallo italiano (courgette)', 've', 'Por kg', 1000, 'g', 7.99, 1, 1, 1, 65, [17, 1.2, 3.1, 0.3, 1, 0.4, 16, 0.3, 18, 18, 0, 0]),
  F('pimenton', 'Pimentón rojo', 've', '1 unidad (~180 g)', 180, 'g', 1.99, 1, 1, 1, 45, [31, 1, 6, 0.3, 2.1, 0.4, 7, 0.3, 12, 128, 0, 0]),
  F('repollo', 'Repollo verde', 've', '1 unidad (~1,5 kg)', 1500, 'g', 3.49, 0, 1, 1, 75, [25, 1.3, 6, 0.1, 2.5, 0.5, 40, 0.2, 12, 36, 0, 0.02]),
  F('champinones', 'Champiñones', 've', 'Por kg', 1000, 'g', 10.99, 0, 1, 1, 0, [22, 3.1, 3.3, 0.3, 1, 0.5, 3, 0.5, 9, 2, 0.04, 0]),
  F('mix_verduras', 'Verduras congeladas Pams Chunky (zanahoria, porotos verdes, papa, brócoli)', 've', '1 kg', 1000, 'g', 4.39, 0, 1, 1, 150, [50, 1.8, 8, 0.4, 3, 0.6, 30, 0.3, 18, 15, 0, 0.02]),
  F('porotos_verdes', 'Porotos verdes congelados (Pams)', 've', '750 g', 750, 'g', 3.29, 0, 1, 1, 75, [31, 1.8, 7, 0.2, 2.7, 1, 37, 0.2, 25, 12, 0, 0.03]),
  F('arvejas', 'Arvejas congeladas (Pams)', 've', '1 kg', 1000, 'g', 3.09, 0, 1, 1, 0, [81, 5.4, 14, 0.4, 5.7, 1.5, 25, 1.2, 33, 40, 0, 0.03]),

  // Semillas y frutos secos
  F('sem_zapallo', 'Semillas de zapallo', 'se', '500 g', 500, 'g', 11.29, 0, 1, 1, 23, [560, 30, 11, 49, 6, 8.8, 46, 7.8, 550, 2, 0, 0.12]),
  F('chia', 'Semillas de chía', 'se', '500 g', 500, 'g', 7.99, 1, 1, 1, 24, [486, 16.5, 8, 31, 34, 7.7, 630, 4.6, 335, 1.6, 0, 17.8]),
  F('linaza', 'Linaza molida', 'se', '500 g', 500, 'g', 4.99, 1, 1, 1, 15, [534, 18, 2, 42, 27, 5.7, 255, 4.3, 392, 0.6, 0, 22.8]),
  F('maravilla', 'Semillas de maravilla (girasol)', 'se', '500 g', 500, 'g', 6.49, 0, 1, 1, 23, [584, 21, 11, 51, 8.6, 5.2, 78, 5, 325, 1.4, 0, 0.07]),
  F('mani', 'Maní tostado sin sal (granel)', 'se', 'Por kg', 1000, 'g', 13.9, 0, 1, 1, 32, [585, 25, 13, 50, 8, 2, 54, 3.3, 176, 0, 0, 0]),
  F('mani_mant', 'Mantequilla de maní natural', 'se', '375 g', 375, 'g', 3.99, 1, 1, 1, 32, [590, 25, 16, 50, 6, 1.9, 45, 2.9, 168, 0, 0, 0]),
  F('almendras', 'Almendras (granel)', 'se', 'Por kg', 1000, 'g', 29.9, 0, 1, 1, 12, [579, 21, 9, 50, 12.5, 3.7, 269, 3.1, 270, 0, 0, 0]),

  // Despensa
  F('aceite', 'Aceite de oliva extra virgen (Pams)', 'de', '1 L', 1000, 'ml', 15.99, 0, 1, 1, null, [820, 0, 0, 92, 0, 0.5, 1, 0, 0, 0, 0, 0.7]),
];

// Palabras en inglés para el botón "Ver precio": se buscan en la web del supermercado.
// Si un alimento no está aquí, se busca por su nombre en español.
const BUSQUEDA = {
  huevo: 'eggs 12pk', claras: 'zeagold egg whites', yog_prot: 'high protein greek yoghurt',
  yog_nat: 'natural yoghurt low fat', yog_sl: 'lactose free yoghurt', cottage: 'cottage cheese',
  queso: 'pams edam cheese', leche: 'pams value milk', leche_sl: 'lactose free milk',
  leche_soya: 'pams soy milk', tofu: 'firm tofu', tempeh: 'tempeh', edamame: 'frozen edamame',
  lent_lata: 'pams lentils', garbanzos: 'pams chickpeas', porotos_negros: 'pams black beans',
  lent_secas: 'red lentils', prot_soya: 'soy protein powder',
  pollo: 'chicken breast', trutro: 'chicken thigh fillets', carne: 'prime beef mince', atun: 'pams tuna in springwater',
  arroz: 'pams jasmine rice', avena: 'pams rolled oats', quinoa: 'quinoa', pasta: 'diamond pasta',
  fideos_arroz: 'rice noodles', tortilla: 'corn tortillas', wrap: 'wraps', pan_sg: 'gluten free bread',
  pan_freya: "freya's soy linseed",
  papa: 'potatoes', kumara: 'kumara',
  platano: 'bananas', frutillas: 'pams frozen strawberries', arandanos: 'pams frozen blueberries',
  kiwi: 'green kiwifruit', manzana: 'royal gala apples', naranja: 'oranges', palta: 'avocado',
  zanahoria: 'carrots', brocoli: 'broccoli', espinaca: 'pams baby spinach', tomate: 'tomatoes',
  tom_lata: 'pams diced tomatoes', pepino: 'telegraph cucumber', lechuga: 'iceberg lettuce', cebolla: 'brown onions',
  zapallo: 'crown pumpkin', zap_italiano: 'courgettes', pimenton: 'red capsicum', repollo: 'green cabbage',
  champinones: 'mushrooms', mix_verduras: 'pams chunky mixed vegetables', porotos_verdes: 'pams frozen green beans',
  arvejas: 'pams frozen peas',
  sem_zapallo: 'pumpkin seeds', chia: 'chia seeds', linaza: 'ground linseed', maravilla: 'sunflower seeds',
  mani: 'roasted peanuts unsalted', mani_mant: 'natural peanut butter', almendras: 'almonds',
  aceite: 'pams extra virgin olive oil',
};
