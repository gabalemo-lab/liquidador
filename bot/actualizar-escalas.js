/* Bot de novedades de escalas — Liquidador AR
 *
 * Qué hace, una vez por día:
 *   1. Abre la página de cada convenio (fuente oficial / de referencia).
 *   2. Lee la tabla de tramos: "vigente desde / sueldo básico / variación".
 *   3. Compara con la última escala conocida (bot/estado.json).
 *   4. Si hay un tramo nuevo, o si el importe de un tramo existente cambió,
 *      lo informa y actualiza el índice que lee el liquidador (escalas/_index.json).
 *   5. Si no hay novedades, no publica nada.
 *
 * Regla de oro: NUNCA publica un importe que no haya podido validar.
 * Si la página cambia de formato, avisa "no pude leer" en lugar de inventar números.
 *
 * Uso:  node bot/actualizar-escalas.js          (informa por consola)
 *       node bot/actualizar-escalas.js --json   (salida JSON, para el robot de GitHub)
 */

const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const FUENTES = path.join(__dirname, 'escalas.json');
const FUENTE_APORTES = path.join(__dirname, 'aportes.json');
const ESTADO = path.join(__dirname, 'estado.json');
const INDICE = path.join(RAIZ, 'escalas', '_index.json');

const MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
                julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10,
                noviembre: 11, diciembre: 12 };


/* ---------------------------------------------------------------------------
   Aportes de ARCA para casas particulares (se actualizan en febrero y agosto).
   Se leen de una página de referencia que publica la tabla del PDF de ARCA:
     "Menos de 12 | $ 10.953,66 | $ 2.084,85 | $ 729,90 | $ 8.138,91"
   = horas | total | obra social | jubilación | ART
   La obra social del tramo de 16 hs o más es también el valor POR ADHERENTE.
--------------------------------------------------------------------------- */
function leerAportesCasas(html){
  const plano = aTextoPlano(html);
  const filas = [];
  const rx = /(Menos de 12|Desde 12 a menos de 16|12 a menos de 16|16 o más|16 horas o más)[^$]{0,40}\$\s*([\d][\d.,]*)[^$]{0,20}\$\s*([\d][\d.,]*)[^$]{0,20}\$\s*([\d][\d.,]*)[^$]{0,20}\$\s*([\d][\d.,]*)/gi;
  let m;
  while ((m = rx.exec(plano)) !== null) {
    const tramo = /menos de 12/i.test(m[1]) ? 'a' : (/12/.test(m[1]) ? 'b' : 'c');
    const v = { total:aNumero(m[2]), os:aNumero(m[3]), sipa:aNumero(m[4]), art:aNumero(m[5]) };
    if (v.total > 1000) filas.push(Object.assign({tramo}, v));
  }
  // Solo sirven las filas del trabajador activo: ART + obra social + jubilación tienen que cerrar
  const valida = f => f.os>1000 && f.sipa>100 && f.sipa<6000 && f.art>1000 && Math.abs(f.total-(f.art+f.os+f.sipa))<=2;
  const buenas = filas.filter(valida);
  // el período: "noviembre de 2026" en el texto, o el que informe la página
  const mm = plano.match(/(?:para|de)\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de\s+(20\d{2})/i);
  const periodo = mm ? fechaAIso('1 de ' + mm[1] + ' de ' + mm[2]) : null;
  // primera aparición de cada tramo = tabla del trabajador activo (después vienen 16/17 años y jubilados)
  const porTramo = {};
  buenas.forEach(f => { if (!porTramo[f.tramo]) porTramo[f.tramo] = f; });
  if (!porTramo.a || !porTramo.b || !porTramo.c) return null;
  const c = porTramo.c;
  if (c.os < 1000 || c.art < 1000) return null;
  return {
    desde: periodo || null,
    os: c.os,
    sipa: c.sipa,
    art: { a:porTramo.a.art, b:porTramo.b.art, c:porTramo.c.art },
    osTramo: { a:porTramo.a.os, b:porTramo.b.os, c:porTramo.c.os },
    sipaTramo: { a:porTramo.a.sipa, b:porTramo.b.sipa, c:porTramo.c.sipa },
    fuente: { tipo:'ARCA — tabla de aportes casas particulares', url:null, homologada:true }
  };
}

/* ------------------------------ utilidades ------------------------------ */

function aNumero(txt) {
  // "$ 2.001.233,00" | "2,001,233.00" | "2001233"
  let t = String(txt || '').replace(/[^\d.,]/g, '');
  if (!t) return 0;
  if (t.includes(',') && t.includes('.')) {
    t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.');
  } else if ((t.match(/\./g) || []).length > 1) {
    t = t.replace(/\./g, '');
  }
  const n = parseFloat(t);
  return isNaN(n) ? 0 : n;
}

function aTextoPlano(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, '|')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\|{2,}/g, '|')
    .replace(/[ \t]+/g, ' ');
}

function fechaAIso(txt) {
  const m = String(txt).match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})/i);
  if (!m) return null;
  const mes = MESES[m[2].toLowerCase()];
  if (!mes) return null;
  return `${m[3]}-${String(mes).padStart(2, '0')}`;
}

/* ------------------------- lectura de la página ------------------------- */

function leerTramos(html) {
  const plano = aTextoPlano(html);
  // bloques "1 de noviembre de 2026|$ 2.001.233|+7,4%"
  // Se exige el "$" o un importe de al menos 1000 pesos: así no se cuelan porcentajes
  // ni cifras sueltas del texto que rodea la tabla.
  const rx = /(\d{1,2}\s+de\s+[a-záéíóú]+\s+de\s+20\d{2})\s*\|\s*(\$\s*[\d.,]+|[\d.]{4,})\s*(?:\|\s*([+\-]?[\d.,]+\s*%|[—\-–]))?/gi;
  const tramos = [];
  let m;
  while ((m = rx.exec(plano)) !== null) {
    const periodo = fechaAIso(m[1]);
    const importe = aNumero(m[2]);
    if (periodo && importe >= 1000) tramos.push({ periodo, importe, variacion: (m[3] || '').trim() });
  }
  // si el mismo período aparece varias veces (maquetado repetido), se toma el mayor
  const porPeriodo = new Map();
  tramos.forEach(t => {
    const prev = porPeriodo.get(t.periodo);
    if (!prev || t.importe > prev.importe) porPeriodo.set(t.periodo, t);
  });
  return [...porPeriodo.values()].sort((a, b) => a.periodo.localeCompare(b.periodo));
}

function leerCategoria(html) {
  const plano = aTextoPlano(html);
  const m = plano.match(/\|\s*B.sico de\s*\|([^|]{3,90})\|/i);
  if (m) return m[1].trim();
  const m2 = plano.match(/B.sico de\s*([^|]{3,90}?)\s*(?:en|:|\|)/i);
  return m2 ? m2[1].trim() : null;
}

function leerReferenciaCasas(html) {
  /* Las casas particulares vienen en un bloque JSON-LD "Dataset" con 9 métricas:
     { "name": "Supervisor/a — con retiro", "value": 624013.75, "unitCode": "ARS" }
     Son los mínimos MENSUALES de la jornada de 48 hs (el valor hora va aparte en el anexo CNTCP). */
  const bloques = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)];
  const out = [];
  for (const b of bloques) {
    let data = null;
    try { data = JSON.parse(b[1].replace(/\\"/g, '"')); } catch (e) { continue; }
    const graf = data['@graph'] || [data];
    for (const g of graf) {
      if (!g || !Array.isArray(g.variableMeasured)) continue;
      g.variableMeasured.forEach(v => {
        const imp = aNumero(v.value);
        if (imp > 10000 && v.name) out.push({ categoria: String(v.name).trim(), mensual: imp, periodo: null });
      });
    }
  }
  // el período sale del texto "en <mes> de <año>" del propio JSON-LD o de la página
  const mPer = html.match(/en\s+([a-záéíóú]+)\s+de\s+(20\d{2})/i);
  const per = mPer ? fechaAIso('1 de ' + mPer[1] + ' de ' + mPer[2]) : null;
  return out.map(o => Object.assign({}, o, { periodo: per }));
}
/* ---------------------------- estado guardado ---------------------------- */

function leerJson(ruta, porDefecto) {
  try { return JSON.parse(fs.readFileSync(ruta, 'utf8')); } catch (e) { return porDefecto; }
}

/* --------------------------------- main --------------------------------- */

async function main() {
  const cfg = leerJson(FUENTES, { fuentes: [] });
  const estado = leerJson(ESTADO, {});
  const indice = leerJson(INDICE, { escalas: [] });
  const novedades = [];
  const problemas = [];

  for (const f of cfg.fuentes) {
    let html;
    try {
      const r = await fetch(f.url, { headers: { 'User-Agent': 'LiquidadorAR-bot/1.0 (+contacto del estudio)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      html = await r.text();
    } catch (e) {
      problemas.push({ convenio: f.convenio, error: 'No pude abrir la página: ' + e.message });
      continue;
    }

    const esCasas = f.convenio === 'casas particulares';
    const tramos = esCasas ? [] : leerTramos(html);
    const catsCasas = esCasas ? leerReferenciaCasas(html) : [];
    const categoria = esCasas ? null : leerCategoria(html);

    if (!esCasas && !tramos.length) {
      problemas.push({ convenio: f.convenio, error: 'La página no tiene una tabla de tramos reconocible (¿cambió el formato?).' });
      continue;
    }
    if (esCasas && !catsCasas.length) {
      problemas.push({ convenio: f.convenio, error: 'No pude leer los valores por categoría (¿cambió el formato?).' });
      continue;
    }

    let ultimo, periodoCasas = null;
    if (esCasas) {
      // período más nuevo publicado y todas las categorías de ese período
      periodoCasas = catsCasas.map(c => c.periodo).filter(Boolean).sort().pop();
      const delPeriodo = catsCasas.filter(c => c.periodo === periodoCasas);
      const ref = delPeriodo.find(c => /supervisor/i.test(c.categoria)) || delPeriodo[0];
      ultimo = { periodo: periodoCasas, importe: ref ? ref.mensual : 0, categorias: delPeriodo };
    } else {
      ultimo = tramos[tramos.length - 1];
    }
    const previo = estado[f.convenio] || {};

    // validación: el importe no puede caer ni saltar más del 30 %
    const importeRef = esCasas ? ultimo.importe : ultimo.importe;
    const importeAnt = esCasas ? (previo.importe || 0) : (tramos.length > 1 ? tramos[tramos.length - 2].importe : 0);
    if (importeAnt > 0) {
      const v = importeRef / importeAnt - 1;
      if (v > 0.30 || v < -0.02) {
        problemas.push({ convenio: f.convenio,
          error: `Variación de ${(v * 100).toFixed(1)} % entre tramos. No lo publico: puede ser un error de lectura. Revisar a mano.` });
        continue;
      }
    }

    const claveNueva = esCasas ? String(periodoCasas || importeRef) : ultimo.periodo;
    const claveVieja = esCasas ? String(previo.periodo || '') : (previo.periodo || '');

    if (!previo.periodo) {
      // primera corrida: toma la foto del estado actual, sin avisar nada
      estado[f.convenio] = { periodo: claveNueva, importe: importeRef, categoria: categoria || 'referencia',
                             leido: new Date().toISOString() };
      continue;
    }

    if (claveNueva !== claveVieja) {
      novedades.push({
        convenio: f.convenio,
        nombre: f.nombre,
        periodo: ultimo.periodo,
        categoria: esCasas ? 'Supervisor/a — con retiro (mensual 48 hs)' : categoria,
        importe: importeRef,
        anterior: previo.importe,
        variacion: importeAnt > 0 ? +(importeRef / importeAnt - 1) : null,
        categorias: esCasas ? ultimo.categorias.map(c => ({ categoria: c.categoria, mensual: c.mensual })) : null,
        url: f.url,
        referencia: 'La escala publicada en el sitio de referencia cambió. Verificar contra la homologación oficial antes de liquidar.'
      });
      estado[f.convenio] = { periodo: claveNueva, importe: importeRef, categoria: categoria || 'referencia',
                             leido: new Date().toISOString() };
    } else {
      estado[f.convenio].leido = new Date().toISOString();
    }
  }

  /* ---------- Aportes de ARCA para casas particulares (febrero y agosto) ---------- */
  let aportesNuevos = null;
  try {
    if (fs.existsSync(FUENTE_APORTES)) {
      const cfgA = JSON.parse(fs.readFileSync(FUENTE_APORTES, 'utf8'));
      const urlA = cfgA.urlReferencia || cfgA.url;
      if (urlA) {
        const rA = await fetch(urlA, { headers: { 'User-Agent': 'LiquidadorAR-bot/1.0 (+contacto del estudio)' } });
        if (!rA.ok) throw new Error('HTTP ' + rA.status);
        const htmlA = await rA.text();
        const tabla = leerAportesCasas(htmlA);
        if (!tabla || !tabla.desde) {
          problemas.push({ convenio: 'aportes casas particulares', error: 'no pude leer la tabla de aportes (¿cambió el formato de la página?)' });
        } else {
          tabla.fuente.url = urlA;
          const clave = 'aportes casas particulares';
          if (!estado[clave] || !estado[clave].periodo) {
            estado[clave] = { periodo: tabla.desde, importe: tabla.os, categoria: 'obra social 16 hs', leido: new Date().toISOString() };
          } else if (tabla.desde > estado[clave].periodo) {
            aportesNuevos = tabla;
            estado[clave] = { periodo: tabla.desde, importe: tabla.os, categoria: 'obra social 16 hs', leido: new Date().toISOString() };
            novedades.push({
              convenio: 'casas particulares', nombre: 'Aportes ARCA — casas particulares',
              periodo: tabla.desde, categoria: 'obra social por titular y por adherente',
              importe: tabla.os, anterior: null, variacion: null,
              aportesCasas: tabla, url: urlA,
              referencia: 'ARCA publicó la tabla de aportes del semestre. Verificar contra el PDF oficial.'
            });
          } else {
            estado[clave].leido = new Date().toISOString();
          }
        }
      }
    }
  } catch (e) {
    problemas.push({ convenio: 'aportes casas particulares', error: e.message });
  }

  fs.writeFileSync(ESTADO, JSON.stringify(estado, null, 2));

  // publicar en el índice solo cuando hay novedad y el importe pasó las validaciones
  if (novedades.length) {
    indice.escalas = indice.escalas || [];
    novedades.forEach(n => {
      if (!n.periodo) return;
      if (n.aportesCasas) return;   // los aportes de ARCA van aparte, en indice.aportesCasas
      const ya = indice.escalas.some(e => e.convenio === n.convenio && e.periodo === n.periodo);
      if (ya) return;
      const esCasas = n.convenio === 'casas particulares';
      indice.escalas.push({
        id: `${n.convenio.replace(/\s+/g, '-')}-${n.periodo}`,
        convenio: n.convenio,
        periodo: n.periodo,
        detectado: new Date().toISOString(),
        fuente: { tipo: 'detección automática (verificar)', url: n.url, publicado: n.periodo, homologada: false },
        notas: esCasas
          ? 'El bot detectó los mínimos MENSUALES nuevos. Falta cargar el valor hora del anexo CNTCP (no se puede derivar del mensual).'
          : `Detectado por el bot: ${n.categoria} pasó a $ ${n.importe.toLocaleString('es-AR')}. Solo trae la categoría de referencia: completar el resto antes de aplicar.`,
        categorias: esCasas
          ? n.categorias.map(c => ({ categoria: c.categoria, mensual: c.mensual }))
          : [{ categoria: n.categoria, basico: n.importe }]
      });
    });
    const conAportes = novedades.filter(n => n.aportesCasas).pop();
    if (conAportes) indice.aportesCasas = conAportes.aportesCasas;
    indice.actualizado = new Date().toISOString().slice(0, 10);
    fs.mkdirSync(path.dirname(INDICE), { recursive: true });
    fs.writeFileSync(INDICE, JSON.stringify(indice, null, 2));
  } else if (indice.escalas && indice.escalas.some(e => !e.fuente || e.fuente.homologada === false)) {
    // no hay novedades nuevas, pero queda pendiente de verificación lo detectado antes:
    // se republica tal cual para que la app lo siga mostrando como "revisar"
    fs.mkdirSync(path.dirname(INDICE), { recursive: true });
    fs.writeFileSync(INDICE, JSON.stringify(indice, null, 2));
  }

  const salida = { fecha: new Date().toISOString(), novedades, problemas };
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(salida, null, 2));
  } else {
    console.log('Bot de escalas — ' + new Date().toLocaleString('es-AR'));
    if (!novedades.length) console.log('  Sin novedades.');
    novedades.forEach(n => {
      console.log(`  NOVEDAD  ${n.nombre}: ${n.categoria} → $ ${n.importe.toLocaleString('es-AR')}` +
        (n.periodo ? ` (vigente desde ${n.periodo})` : '') +
        (n.variacion ? ` · +${(n.variacion * 100).toFixed(1)} %` : ''));
    });
    problemas.forEach(p => console.log(`  ATENCIÓN ${p.convenio}: ${p.error}`));
  }
  process.exit(novedades.length ? 0 : 0);
}

if (require.main === module) main();
module.exports = { leerAportesCasas, leerTramos, aTextoPlano, aNumero };
