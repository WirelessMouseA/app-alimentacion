'use strict';
// Mi alimentación NZ — app web instalable (PWA), sin servidor ni compilación.
// Datos: data/alimentos.js (ALIMENTOS, CATEGORIAS, NUTRIENTES) y data/comidas.js (COMIDAS).
// Estado: se guarda en localStorage del navegador (cada teléfono tiene el suyo).
{
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ALI = Object.fromEntries(ALIMENTOS.map((a) => [a.id, a]));
  const COM = Object.fromEntries(COMIDAS.map((c) => [c.id, c]));

  // Diferencia promedio de precio frente a Pak'nSave (Consumer NZ, junio 2026).
  // web: nombre corto y dirección de búsqueda de cada tienda (para el botón "Ver precio").
  const TIENDAS = [
    { id: 'pns', nombre: "Pak'nSave", factor: 1, web: "Pak'nSave", buscar: 'https://www.paknsave.co.nz/shop/search?q=' },
    { id: 'ww', nombre: 'Woolworths', factor: 1.07, web: 'Woolworths', buscar: 'https://www.woolworths.co.nz/shop/searchproducts?search=' },
    { id: 'nwc', nombre: 'New World (con Clubcard)', factor: 1.06, web: 'New World', buscar: 'https://www.newworld.co.nz/shop/search?q=' },
    { id: 'nw', nombre: 'New World (sin Clubcard)', factor: 1.15, web: 'New World', buscar: 'https://www.newworld.co.nz/shop/search?q=' },
  ];
  // Valores de referencia diarios (NRV Australia y NZ), adultos de 19 a 50 años.
  const NRV = {
    mujer: { fibra: 25, hierro: 18, calcio: 1000, zinc: 8, magnesio: 320, vitC: 45, b12: 2.4, omega3: 0.8 },
    hombre: { fibra: 30, hierro: 8, calcio: 1000, zinc: 14, magnesio: 420, vitC: 45, b12: 2.4, omega3: 1.3 },
  };
  const MICROS = [['fibra', 'Fibra', 'g'], ['hierro', 'Hierro', 'mg'], ['calcio', 'Calcio', 'mg'], ['zinc', 'Zinc', 'mg'], ['magnesio', 'Magnesio', 'mg'], ['vitC', 'Vitamina C', 'mg'], ['b12', 'Vitamina B12', 'µg'], ['omega3', 'Omega 3', 'g']];
  const MOMENTOS = [['desayuno', 'Desayuno'], ['almuerzo', 'Almuerzo'], ['snack', 'Snack'], ['cena', 'Cena']];
  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const CLAVE = 'mi-alimentacion-nz-v1';
  const BASE = {
    vista: 'dia', dia: null,
    ajustes: { tienda: 'pns', presupuesto: 200, porciones: 2, vegetariano: true, sinGluten: false, fodmap: false, snack: true, referencia: 'mujer', metaKcal: 1800, metaProt: 120 },
    precios: {}, plan: null, tengo: {}, comprado: {},
  };

  // ---------- Estado ----------
  function cargar() {
    const b = JSON.parse(JSON.stringify(BASE));
    let s = null;
    try { s = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') return b;
    return { ...b, ...s, ajustes: { ...b.ajustes, ...(s.ajustes || {}) }, precios: s.precios || {}, tengo: s.tengo || {}, comprado: s.comprado || {} };
  }
  let S = cargar();
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch (e) { /* sin almacenamiento */ } }

  // ---------- Formato ----------
  const nf = (n, d = 0) => Number(n).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });
  const dinero = (n) => '$' + nf(n, 2);
  function cant(q, u) {
    if (u === 'u') return nf(q, q % 1 ? 1 : 0) + ' u';
    if (q >= 1000) return nf(q / 1000, 1) + (u === 'ml' ? ' L' : ' kg');
    return nf(Math.round(q)) + ' ' + u;
  }
  function fechaSemana(n) {
    const d = new Date(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100);
    return d.toLocaleDateString('es-CL', { day: 'numeric', month: 'long' });
  }

  // ---------- Cálculos ----------
  const factor = () => (TIENDAS.find((t) => t.id === S.ajustes.tienda) || TIENDAS[0]).factor;
  const precioBase = (a) => (S.precios[a.id] !== undefined ? S.precios[a.id] : a.precio);
  const precio = (a) => precioBase(a) * factor();
  const aGranel = (a) => a.envase.startsWith('Por kg');
  const momentosActivos = () => MOMENTOS.filter(([m]) => m !== 'snack' || S.ajustes.snack);

  // Aplica los cambios de ingredientes según filtros y calcula nutrición y costo de 1 porción.
  function resolver(c) {
    const a = S.ajustes;
    const ings = [];
    let veg = true, sg = true, fod = true;
    for (const [id, q0] of c.ingredientes) {
      let ali = ALI[id];
      let q = q0;
      if (!ali) continue;
      const cambio = (a.fodmap && ali.cambio.fodmap) || (a.sinGluten && ali.cambio.sinGluten);
      if (cambio) {
        if (!cambio[0]) continue;
        ali = ALI[cambio[0]];
        q = Math.round(q0 * cambio[1] * 10) / 10;
      }
      if (!ali.vegetariano) veg = false;
      if (!ali.sinGluten) sg = false;
      if (ali.fodmapMax !== null && q > ali.fodmapMax) fod = false;
      ings.push({ ali, q });
    }
    const n = {};
    NUTRIENTES.forEach((k) => { n[k] = 0; });
    let costo = 0;
    for (const { ali, q } of ings) {
      const m = ali.unidad === 'u' ? q : q / 100;
      for (const k of NUTRIENTES) n[k] += ali.nutri[k] * m;
      costo += (q / ali.cantidad) * precio(ali);
    }
    return { c, ings, veg, sg, fod, n, costo };
  }

  function apta(c, momento) {
    if (!c.tipo.includes(momento)) return false;
    const r = resolver(c);
    const a = S.ajustes;
    return !(a.vegetariano && !r.veg) && !(a.sinGluten && !r.sg) && !(a.fodmap && !r.fod);
  }

  // Generador aleatorio con semilla: la misma semana da el mismo plan en cualquier teléfono.
  function rng(seed) {
    let t = seed >>> 0;
    return () => {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function semanaActual() {
    const d = new Date();
    const lunes = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    return lunes.getFullYear() * 10000 + (lunes.getMonth() + 1) * 100 + lunes.getDate();
  }
  function registrar(id, cuenta, usados) {
    if (!id || !COM[id]) return;
    cuenta[id] = (cuenta[id] || 0) + 1;
    for (const i of resolver(COM[id]).ings) usados.add(i.ali.id);
  }
  // Elige una comida: evita repetir más de 2 veces por semana y prefiere ingredientes ya comprados.
  function elegir(momento, azar, cuenta, usados, dia, ayer, excluir) {
    const todas = COMIDAS.filter((c) => c.id !== excluir && apta(c, momento));
    if (!todas.length) return null;
    const enDia = Object.values(dia);
    const libres = (lim) => todas.filter((c) => (cuenta[c.id] || 0) < lim && !enDia.includes(c.id) && !(ayer && ayer[momento] === c.id));
    let cand = libres(2);
    if (!cand.length) cand = libres(3);
    if (!cand.length) cand = todas;
    const pesos = cand.map((c) => {
      const comunes = resolver(c).ings.filter((i) => i.ali.id !== 'aceite' && usados.has(i.ali.id)).length;
      return 1 + Math.min(3, comunes) * 0.5;
    });
    let x = azar() * pesos.reduce((s, p) => s + p, 0);
    for (let i = 0; i < cand.length; i++) { x -= pesos[i]; if (x <= 0) return cand[i].id; }
    return cand[cand.length - 1].id;
  }
  function generar(semilla, previo) {
    const azar = rng(semilla);
    const cuenta = {};
    const usados = new Set();
    const dias = [];
    for (let d = 0; d < 7; d++) {
      const dia = {};
      for (const [m] of MOMENTOS) {
        const p = previo && previo.dias && previo.dias[d] && previo.dias[d][m];
        if (p && COM[p] && apta(COM[p], m)) { dia[m] = p; registrar(p, cuenta, usados); continue; }
        dia[m] = elegir(m, azar, cuenta, usados, dia, dias[d - 1], null);
        registrar(dia[m], cuenta, usados);
      }
      dias.push(dia);
    }
    return { semilla, semana: previo ? previo.semana : semanaActual(), dias };
  }
  function contarPlan(sinDia, sinMomento) {
    const cuenta = {};
    const usados = new Set();
    S.plan.dias.forEach((dia, d) => {
      for (const [m] of MOMENTOS) if (!(d === sinDia && m === sinMomento)) registrar(dia[m], cuenta, usados);
    });
    return { cuenta, usados };
  }

  function totalesDia(dia) {
    const n = {};
    NUTRIENTES.forEach((k) => { n[k] = 0; });
    let costo = 0;
    for (const [m] of momentosActivos()) {
      const id = dia[m];
      if (!id || !COM[id]) continue;
      const r = resolver(COM[id]);
      for (const k of NUTRIENTES) n[k] += r.n[k];
      costo += r.costo;
    }
    return { n, costo };
  }

  function listaCompras() {
    const tot = {};
    const p = Number(S.ajustes.porciones) || 1;
    for (const dia of S.plan.dias) {
      for (const [m] of momentosActivos()) {
        const id = dia[m];
        if (!id || !COM[id]) continue;
        for (const { ali, q } of resolver(COM[id]).ings) tot[ali.id] = (tot[ali.id] || 0) + q * p;
      }
    }
    return Object.entries(tot).map(([id, q]) => {
      const ali = ALI[id];
      const usado = (q / ali.cantidad) * precio(ali);
      // Lo que se vende por peso se paga por lo que se lleva; lo envasado, por envase completo.
      if (aGranel(ali)) return { ali, q, env: 0, caja: usado, usado };
      const env = Math.max(1, Math.ceil(q / ali.cantidad - 1e-9));
      return { ali, q, env, caja: env * precio(ali), usado };
    });
  }
  function totalCaja(lista) { return lista.filter((i) => !S.tengo[i.ali.id]).reduce((s, i) => s + i.caja, 0); }

  // ---------- Plan inicial ----------
  if (!S.plan || !Array.isArray(S.plan.dias) || S.plan.dias.length !== 7 || S.plan.semana !== semanaActual()) {
    S.plan = generar(semanaActual(), null);
    S.comprado = {};
    guardar();
  }

  // ---------- Cabecera ----------
  function pintarCabecera() {
    const a = S.ajustes;
    const t = TIENDAS.find((x) => x.id === a.tienda) || TIENDAS[0];
    const filtros = [a.vegetariano ? 'vegetariano' : 'con carne', a.sinGluten ? 'sin gluten' : '', a.fodmap ? 'bajo FODMAP' : ''].filter(Boolean).join(', ');
    $('#resumen').textContent = `Semana del ${fechaSemana(S.plan.semana)} · ${t.nombre} · ${nf(a.porciones, a.porciones % 1 ? 1 : 0)} porciones · ${filtros}`;
    const lista = listaCompras();
    const caja = totalCaja(lista);
    const usado = lista.filter((i) => !S.tengo[i.ali.id]).reduce((x, i) => x + i.usado, 0);
    const pres = Number(a.presupuesto) || 0;
    const pct = pres ? Math.min(100, (caja / pres) * 100) : 0;
    const over = pres && caja > pres;
    $('#presu').innerHTML = `
      <div class="txt"><span>Compra estimada <b>${dinero(caja)}</b></span><span>Presupuesto ${dinero(pres)}${over ? ' · te pasas por ' + dinero(caja - pres) : pres ? ' · te sobran ' + dinero(pres - caja) : ''}</span></div>
      <div class="barra" aria-hidden="true"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div>
      <p class="nota">De eso, ${dinero(usado)} se come esta semana; el resto queda en la despensa.</p>`;
  }

  // ---------- Vistas ----------
  function etiquetas(r) {
    const t = [];
    t.push(r.veg ? '<span class="tag">Vegetariano</span>' : '<span class="tag">Con carne o pescado</span>');
    t.push(r.sg ? '<span class="tag ok">Sin gluten</span>' : '<span class="tag">Con gluten</span>');
    t.push(r.fod ? '<span class="tag ok">Bajo FODMAP</span>' : '<span class="tag warn">FODMAP: revisa porciones</span>');
    return t.join('');
  }

  function tarjeta(r, momento, etiqueta) {
    const p = Number(S.ajustes.porciones) || 1;
    const ings = r.ings.map(({ ali, q }) => `<li>${esc(ali.nombre)} · ${cant(q, ali.unidad)}</li>`).join('');
    const micros = MICROS.map(([k, nom, u]) => `${nom} ${nf(r.n[k], r.n[k] < 10 ? 1 : 0)} ${u}`).join(' · ');
    return `
      <article class="comida">
        <div class="momento">${etiqueta} · ${r.c.minutos} min</div>
        <h3>${esc(r.c.nombre)}</h3>
        <div class="macro"><span><b>${nf(r.n.kcal)}</b> kcal</span><span><b>${nf(r.n.prot)} g</b> proteína</span><span>${nf(r.n.carb)} g carb.</span><span>${nf(r.n.grasa)} g grasa</span></div>
        <div>${etiquetas(r)}</div>
        <details>
          <summary>Ingredientes y preparación</summary>
          <p class="small muted">Cantidades por porción${p !== 1 ? ` (multiplica por ${nf(p, p % 1 ? 1 : 0)})` : ''}.</p>
          <ul>${ings}</ul>
          <p>${esc(r.c.pasos)}</p>
          <p class="small muted">${micros}</p>
        </details>
        <div class="acc"><span class="muted small">≈ ${dinero(r.costo)} por porción</span><button class="btn" data-otra="${momento}">Otra idea</button></div>
      </article>`;
  }

  function barras(n) {
    const a = S.ajustes;
    const ref = { ...NRV[a.referencia] };
    if (a.vegetariano) ref.hierro = Math.round(ref.hierro * 1.8);
    const filas = [['kcal', 'Calorías', 'kcal', Number(a.metaKcal) || 0], ['prot', 'Proteína', 'g', Number(a.metaProt) || 0]]
      .concat(MICROS.map(([k, nom, u]) => [k, nom, u, ref[k]]));
    return filas.map(([k, nom, u, meta]) => {
      const v = n[k];
      const pct = meta ? (v / meta) * 100 : 0;
      const bajo = k !== 'kcal' && pct < 70;
      return `<span>${nom}</span><span class="b" role="img" aria-label="${Math.round(pct)}% de la referencia"><i class="${bajo ? 'bajo' : ''}" style="width:${Math.min(100, pct)}%"></i></span><span class="v">${nf(v, v < 10 ? 1 : 0)} / ${nf(meta, meta < 10 ? 1 : 0)} ${u}</span>`;
    }).join('');
  }

  function vistaDia() {
    const hoy = (new Date().getDay() + 6) % 7;
    if (S.dia === null || S.dia === undefined) S.dia = hoy;
    const dia = S.plan.dias[S.dia];
    const chips = DIAS.map((d, i) => `<button class="chip ${i === hoy ? 'hoy' : ''}" data-dia="${i}" aria-pressed="${i === S.dia}">${d.slice(0, 3)}${i === hoy ? ' · hoy' : ''}</button>`).join('');
    const cards = momentosActivos().map(([m, nom]) => {
      const id = dia[m];
      if (!id || !COM[id]) return `<div class="vacio"><b>${nom}:</b> no hay comidas que cumplan estos filtros. Prueba quitando uno en Ajustes.</div>`;
      return tarjeta(resolver(COM[id]), m, nom);
    }).join('');
    const t = totalesDia(dia);
    const p = Number(S.ajustes.porciones) || 1;
    return `
      <div class="chips" role="group" aria-label="Día de la semana">${chips}</div>
      <h2>${DIAS[S.dia]}</h2>
      ${cards}
      <section class="panel">
        <h3>Total del día por persona</h3>
        <div class="big" style="margin-top:10px">
          <div><b>${nf(t.n.kcal)}</b><span class="small muted">kcal</span></div>
          <div><b>${nf(t.n.prot)} g</b><span class="small muted">proteína</span></div>
          <div><b>${nf(t.n.carb)} g</b><span class="small muted">carbohidratos</span></div>
          <div><b>${nf(t.n.grasa)} g</b><span class="small muted">grasas</span></div>
          <div><b>${dinero(t.costo * p)}</b><span class="small muted">costo del día (${nf(p, p % 1 ? 1 : 0)} porc.)</span></div>
        </div>
        <div class="nut">${barras(t.n)}</div>
        <p class="small muted">Las metas de calorías y proteína se cambian en Ajustes. Los micronutrientes se comparan con las referencias diarias de Australia y NZ para ${S.ajustes.referencia === 'mujer' ? 'una mujer' : 'un hombre'} de 19 a 50 años${S.ajustes.vegetariano ? '; la meta de hierro está multiplicada por 1,8 porque en dieta vegetariana se absorbe menos' : ''}. La B12 viene casi solo de huevos, lácteos y alimentos fortificados.</p>
      </section>`;
  }

  function vistaSemana() {
    const p = Number(S.ajustes.porciones) || 1;
    let sk = 0, sp = 0, sc = 0;
    const dias = S.plan.dias.map((dia, i) => {
      const t = totalesDia(dia);
      sk += t.n.kcal; sp += t.n.prot; sc += t.costo * p;
      const items = momentosActivos().map(([m, nom]) => `<li><em>${nom}</em><span>${dia[m] && COM[dia[m]] ? esc(COM[dia[m]].nombre) : '—'}</span></li>`).join('');
      return `<div class="dia-sem"><h3>${DIAS[i]}<span>${nf(t.n.kcal)} kcal · ${nf(t.n.prot)} g prot. · ${dinero(t.costo * p)}</span></h3><ol>${items}</ol><button class="btn" style="margin-top:8px" data-ver-dia="${i}">Ver ${DIAS[i].toLowerCase()}</button></div>`;
    }).join('');
    return `
      <section class="panel">
        <div class="big">
          <div><b>${nf(sk / 7)}</b><span class="small muted">kcal promedio por día</span></div>
          <div><b>${nf(sp / 7)} g</b><span class="small muted">proteína promedio</span></div>
          <div><b>${dinero(sc)}</b><span class="small muted">valor de lo que se come</span></div>
        </div>
        <div class="fila" style="margin-top:12px"><button class="btn pri" data-nueva>Nueva semana al azar</button></div>
        <p class="small muted">Para cambiar una sola comida, abre el día y toca "Otra idea". El plan prefiere repetir ingredientes para que sobre menos.</p>
      </section>
      ${dias}`;
  }

  function vistaCompras() {
    const lista = listaCompras();
    const caja = totalCaja(lista);
    const usado = lista.reduce((s, i) => s + i.usado, 0);
    const grupos = Object.entries(CATEGORIAS).map(([cat, nom]) => {
      const items = lista.filter((i) => i.ali.categoria === cat).sort((x, y) => x.ali.nombre.localeCompare(y.ali.nombre, 'es'));
      if (!items.length) return '';
      return `<div class="grupo"><h3>${nom}</h3>${items.map((i) => {
        const id = i.ali.id;
        const listo = !!S.comprado[id];
        const tengo = !!S.tengo[id];
        return `<div class="item ${listo ? 'listo' : ''} ${tengo ? 'tengo' : ''}">
          <input type="checkbox" data-comprado="${id}" ${listo ? 'checked' : ''} aria-label="Comprado: ${esc(i.ali.nombre)}">
          <div><div class="nom">${esc(i.ali.nombre)}</div><div class="det">Necesitas ${cant(i.q, i.ali.unidad)} · ${i.env ? i.env + ' × ' + esc(i.ali.envase) : 'por peso'}</div></div>
          <div class="der"><span>${tengo ? 'ya lo tienes' : dinero(i.caja)}</span><button data-tengo="${id}">${tengo ? 'No lo tengo' : 'Ya tengo'}</button></div>
        </div>`;
      }).join('')}</div>`;
    }).join('');
    return `
      <section class="panel">
        <div class="big">
          <div><b>${dinero(caja)}</b><span class="small muted">compra estimada</span></div>
          <div><b>${dinero(usado)}</b><span class="small muted">lo que se usa esta semana</span></div>
        </div>
        <p class="small muted">La compra incluye envases completos; lo que sobra (aceite, arroz, semillas) queda para las semanas siguientes. Marca "Ya tengo" para sacar un producto del total.</p>
        <div class="fila"><button class="btn pri" data-copiar>Copiar lista</button><button class="btn" data-desmarcar>Desmarcar todo</button></div>
      </section>
      ${grupos || '<p class="vacio">No hay comidas en el plan.</p>'}`;
  }

  function vistaAlimentos() {
    const cats = Object.entries(CATEGORIAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    return `
      <div class="buscar">
        <input type="search" id="buscar" placeholder="Buscar alimento" aria-label="Buscar alimento">
        <select id="cat" aria-label="Categoría"><option value="">Todas</option>${cats}</select>
      </div>
      <p class="small muted">Valores por 100 g o 100 ml (o por unidad). Toca un precio para cambiarlo por el de tu tienda; los marcados con ≈ son estimados. "Ver precio" abre la búsqueda en la web del supermercado elegido en Ajustes.</p>
      <div id="lista"></div>
      <div class="fila" style="margin-top:14px"><button class="btn" data-reset-precios>Restablecer precios</button></div>`;
  }
  function pintarAlimentos() {
    const q = ($('#buscar') ? $('#buscar').value : '').trim().toLowerCase();
    const cat = $('#cat') ? $('#cat').value : '';
    const etiquetasN = [['kcal', 'Energía', 'kcal'], ['prot', 'Proteína', 'g'], ['carb', 'Carbohidratos', 'g'], ['grasa', 'Grasa', 'g']].concat(MICROS);
    const items = ALIMENTOS.filter((a) => (!cat || a.categoria === cat) && (!q || a.nombre.toLowerCase().includes(q)));
    const tienda = TIENDAS.find((t) => t.id === S.ajustes.tienda) || TIENDAS[0];
    $('#lista').innerHTML = items.map((a) => {
      const fod = a.fodmapMax === null ? '<span class="tag ok">Bajo FODMAP</span>' : a.fodmapMax === 0 ? '<span class="tag warn">Alto en FODMAP</span>' : `<span class="tag ok">Bajo FODMAP hasta ${a.fodmapMax} ${a.unidad}</span>`;
      const editado = S.precios[a.id] !== undefined;
      const dl = etiquetasN.map(([k, nom, u]) => `<div><dt>${nom}</dt><dd>${nf(a.nutri[k], a.nutri[k] < 10 && a.nutri[k] % 1 ? 1 : 0)} ${u}</dd></div>`).join('');
      return `<article class="ali">
        <div class="cab">
          <div><b>${esc(a.nombre)}</b><div class="small muted">${esc(a.envase)} · ${CATEGORIAS[a.categoria]}</div></div>
          <label class="precio">${a.estimado && !editado ? '≈' : ''}$<input type="number" inputmode="decimal" step="0.01" min="0" value="${precioBase(a)}" data-precio="${a.id}" aria-label="Precio de ${esc(a.nombre)}"></label>
        </div>
        <div>${a.vegetariano ? '<span class="tag">Vegetariano</span>' : '<span class="tag">Carne o pescado</span>'}${a.sinGluten ? '<span class="tag ok">Sin gluten</span>' : '<span class="tag">Con gluten</span>'}${fod}</div>
        <dl aria-label="${a.unidad === 'u' ? 'Por unidad' : 'Por 100 ' + a.unidad}">${dl}</dl>
        <div class="small muted">${a.unidad === 'u' ? 'Valores por unidad' : 'Valores por 100 ' + a.unidad}</div>
        <a class="btn ver-precio" href="${tienda.buscar + encodeURIComponent(BUSQUEDA[a.id] || a.nombre)}" target="_blank" rel="noopener">Ver precio en ${esc(tienda.web)} ↗</a>
      </article>`;
    }).join('') || '<p class="vacio">No hay alimentos con ese nombre.</p>';
  }

  let promptInstalar = null;
  function vistaAjustes() {
    const a = S.ajustes;
    const tiendas = TIENDAS.map((t) => `<option value="${t.id}" ${t.id === a.tienda ? 'selected' : ''}>${t.nombre}</option>`).join('');
    return `
      <form class="form" id="ajustes" onsubmit="return false">
        <label>Supermercado<select data-aj="tienda">${tiendas}</select><small>Ajusta los precios con la diferencia promedio frente a Pak'nSave.</small></label>
        <div class="dos">
          <label>Presupuesto semanal (NZD)<input type="number" inputmode="decimal" min="0" step="5" data-aj="presupuesto" value="${a.presupuesto}"></label>
          <label>Porciones por comida<input type="number" inputmode="decimal" min="0.5" step="0.5" data-aj="porciones" value="${a.porciones}"><small>Ej.: 2 para dos personas; 2,5 si una come más.</small></label>
        </div>
        <label class="check"><input type="checkbox" data-aj="vegetariano" ${a.vegetariano ? 'checked' : ''}>Solo comidas vegetarianas</label>
        <label class="check"><input type="checkbox" data-aj="sinGluten" ${a.sinGluten ? 'checked' : ''}>Sin gluten (cambia pan, fideos y wraps; saca la avena)</label>
        <label class="check"><input type="checkbox" data-aj="fodmap" ${a.fodmap ? 'checked' : ''}>Bajo FODMAP (para días con inflamación)</label>
        <label class="check"><input type="checkbox" data-aj="snack" ${a.snack ? 'checked' : ''}>Incluir un snack al día</label>
        <div class="dos">
          <label>Meta de calorías por persona<input type="number" inputmode="numeric" min="0" step="50" data-aj="metaKcal" value="${a.metaKcal}"></label>
          <label>Meta de proteína por persona (g)<input type="number" inputmode="numeric" min="0" step="5" data-aj="metaProt" value="${a.metaProt}"></label>
        </div>
        <label>Referencia de micronutrientes<select data-aj="referencia"><option value="mujer" ${a.referencia === 'mujer' ? 'selected' : ''}>Mujer de 19 a 50 años</option><option value="hombre" ${a.referencia === 'hombre' ? 'selected' : ''}>Hombre de 19 a 50 años</option></select></label>
      </form>

      <h2>Instalar en el teléfono</h2>
      ${promptInstalar ? '<p><button class="btn pri" data-instalar>Instalar app</button></p>' : ''}
      <p><b>iPhone:</b> abre la app en Safari, toca Compartir y luego "Agregar a pantalla de inicio".<br><b>Android:</b> abre la app en Chrome, toca el menú ⋮ y luego "Instalar app" o "Agregar a pantalla principal".</p>

      <h2>Respaldo</h2>
      <p class="small muted">Cada teléfono guarda sus datos. Para pasar tu plan y precios a otro teléfono, copia el respaldo aquí y pégalo allá.</p>
      <div class="fila"><button class="btn" data-copiar-respaldo>Copiar respaldo</button></div>
      <textarea id="respaldo" placeholder="Pega aquí un respaldo y toca Cargar" aria-label="Respaldo"></textarea>
      <div class="fila" style="margin-top:8px"><button class="btn" data-cargar-respaldo>Cargar respaldo</button></div>`;
  }

  // ---------- Render ----------
  function render() {
    document.querySelectorAll('[data-vista]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.vista === S.vista)));
    const v = { dia: vistaDia, semana: vistaSemana, compras: vistaCompras, alimentos: vistaAlimentos, ajustes: vistaAjustes }[S.vista] || vistaDia;
    $('#vista').innerHTML = v();
    if (S.vista === 'alimentos') pintarAlimentos();
    pintarCabecera();
  }

  let toastT = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }

  function textoLista() {
    const lista = listaCompras().filter((i) => !S.tengo[i.ali.id]);
    const lineas = [`Lista de compras · semana del ${fechaSemana(S.plan.semana)}`];
    for (const [cat, nom] of Object.entries(CATEGORIAS)) {
      const items = lista.filter((i) => i.ali.categoria === cat);
      if (!items.length) continue;
      lineas.push('', nom);
      for (const i of items) lineas.push(`- ${i.ali.nombre}: ${i.env ? i.env + ' × ' + i.ali.envase : cant(i.q, i.ali.unidad) + ' por peso'} (~${dinero(i.caja)})`);
    }
    lineas.push('', `Total estimado: ${dinero(totalCaja(listaCompras()))}`);
    return lineas.join('\n');
  }
  async function copiar(texto, ok) {
    try { await navigator.clipboard.writeText(texto); toast(ok); } catch (e) { toast('No se pudo copiar en este navegador'); }
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.vista) { S.vista = d.vista; guardar(); render(); window.scrollTo(0, 0); return; }
    if (d.dia !== undefined) { S.dia = Number(d.dia); guardar(); render(); return; }
    if (d.verDia !== undefined) { S.dia = Number(d.verDia); S.vista = 'dia'; guardar(); render(); window.scrollTo(0, 0); return; }
    if (d.otra) {
      const m = d.otra;
      const dia = { ...S.plan.dias[S.dia] };
      const actual = dia[m];
      delete dia[m];
      const { cuenta, usados } = contarPlan(S.dia, m);
      const nuevo = elegir(m, Math.random, cuenta, usados, dia, S.plan.dias[S.dia - 1], actual);
      if (nuevo) { S.plan.dias[S.dia][m] = nuevo; guardar(); render(); } else toast('No hay otra opción con estos filtros');
      return;
    }
    if (d.nueva !== undefined) { S.plan = { ...generar(Math.floor(Math.random() * 1e9), null), semana: S.plan.semana }; S.comprado = {}; guardar(); render(); toast('Nueva semana lista'); return; }
    if (d.tengo) { S.tengo[d.tengo] = !S.tengo[d.tengo]; if (!S.tengo[d.tengo]) delete S.tengo[d.tengo]; guardar(); render(); return; }
    if (d.copiar !== undefined) { copiar(textoLista(), 'Lista copiada'); return; }
    if (d.desmarcar !== undefined) { S.comprado = {}; guardar(); render(); return; }
    if (d.resetPrecios !== undefined) { S.precios = {}; guardar(); render(); toast('Precios restablecidos'); return; }
    if (d.copiarRespaldo !== undefined) { copiar(JSON.stringify(S), 'Respaldo copiado'); return; }
    if (d.cargarRespaldo !== undefined) {
      try {
        const nuevo = JSON.parse($('#respaldo').value);
        if (!nuevo || !nuevo.plan || !Array.isArray(nuevo.plan.dias)) throw new Error('formato');
        localStorage.setItem(CLAVE, JSON.stringify(nuevo));
        S = cargar();
        render();
        toast('Respaldo cargado');
      } catch (err) { toast('El respaldo no es válido'); }
      return;
    }
    if (d.instalar !== undefined && promptInstalar) { promptInstalar.prompt(); promptInstalar = null; return; }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.comprado) {
      if (el.checked) S.comprado[el.dataset.comprado] = true; else delete S.comprado[el.dataset.comprado];
      el.closest('.item').classList.toggle('listo', el.checked);
      guardar();
      return;
    }
    if (el.dataset.precio) {
      const v = parseFloat(String(el.value).replace(',', '.'));
      const a = ALI[el.dataset.precio];
      if (!isFinite(v) || v < 0) { el.value = precioBase(a); return; }
      if (Math.abs(v - a.precio) < 0.005) delete S.precios[a.id]; else S.precios[a.id] = Math.round(v * 100) / 100;
      guardar();
      pintarCabecera();
      toast('Precio guardado');
      return;
    }
    if (el.dataset.aj) {
      const k = el.dataset.aj;
      const a = S.ajustes;
      if (el.type === 'checkbox') a[k] = el.checked;
      else if (el.type === 'number') { const v = parseFloat(String(el.value).replace(',', '.')); if (isFinite(v) && v >= 0) a[k] = v; else el.value = a[k]; }
      else a[k] = el.value;
      if (['vegetariano', 'sinGluten', 'fodmap', 'snack'].includes(k)) S.plan = generar(S.plan.semilla, S.plan);
      guardar();
      pintarCabecera();
      toast('Ajuste guardado');
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'buscar' || e.target.id === 'cat') pintarAlimentos();
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptInstalar = e;
    if (S.vista === 'ajustes') render();
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* sin modo offline */ });
  }

  render();
}
