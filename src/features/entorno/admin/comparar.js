/**
 * Moverse por el tiempo y comparar dos fechas sin preguntar al servidor: todo sale de las
 * series que ya se pidieron una vez (`/historia?areas=1` y `/tasa/historia`) y de lo que
 * dice el método (`/metodologia`). Lógica pura: lo prueba `comparar.test.mjs` en node.
 *
 * Lo que las series no traen (la confianza y la incertidumbre de cada área) sale del resumen
 * del día cuando llega; mientras, se enseña el último conocido
 * marcado como pendiente (`pendiente: true`), nunca un número inventado.
 */
import { bandaDe, esNumero, fechaLarga, numero, sumarDias } from "./utils.js";

/* ─── El día, desde las series ─────────────────────────────────────────────── */

/**
 * La tendencia de una serie en el día `i`, con la regla del método (`tendencia` de
 * `/metodologia`: `dias` y `umbral_puntos`). Sin el método o sin historia suficiente, `null`.
 */
export const tendenciaDeSerie = (valores, i, tendencia) => {
  const dias = tendencia?.dias;
  const umbral = tendencia?.umbral_puntos;
  if (!esNumero(dias) || !esNumero(umbral)) return null;
  const j = i - dias;
  if (j < 0 || !esNumero(valores?.[i]) || !esNumero(valores?.[j])) return null;
  const cambio = valores[i] - valores[j];
  return { cambio_7d: cambio, flecha: cambio > umbral ? "sube" : cambio < -umbral ? "baja" : "estable" };
};

/** Las series por día, listas para leer al instante: índices por fecha y valores en listas. */
export const prepararSeries = (historia, tasaHistoria) => {
  const serie = historia?.serie ?? [];
  const tasas = new Map((tasaHistoria?.serie ?? []).map((p) => [p.fecha, p]));
  const lista = (f) => serie.map((p) => (esNumero(f(p)) ? f(p) : null));
  const ids = [...new Set(serie.flatMap((p) => Object.keys(p.areas ?? {})))];
  return {
    fechas: serie.map((p) => p.fecha),
    indice: new Map(serie.map((p, i) => [p.fecha, i])),
    general: lista((p) => p.valor),
    propia: lista((p) => p.lectura_propia),
    ancla: lista((p) => p.ancla),
    incertidumbre: lista((p) => p.incertidumbre),
    areas: Object.fromEntries(ids.map((id) => [id, lista((p) => p.areas?.[id])])),
    tasa: serie.map((p) => tasas.get(p.fecha) ?? null),
  };
};

const valorEn = (lista, i) => (i === undefined || i === null ? null : lista?.[i] ?? null);

/**
 * El día `fecha` sacado solo de las series, con la misma forma que el resumen del servidor
 * (`general`, `lectura_propia`, `ancla_riesgo_pais`, `areas`, `tasa`). `areas` da el orden,
 * los nombres y los pesos (la lista de `/resumen` o de `/metodologia`). `null` si no hay día.
 */
export const diaDeLasSeries = (series, fecha, { metodo = null, areas = [], pesoAncla = null } = {}) => {
  const i = series?.indice.get(fecha);
  if (i === undefined) return null;
  const banda = (v) => bandaDe(v, metodo?.semaforo);
  const general = series.general[i];
  const t = series.tasa[i];
  const tasas = series.tasa.map((p) => (esNumero(p?.tasa) ? p.tasa : null));
  return {
    fecha,
    general: {
      valor: general,
      banda: banda(general)?.banda ?? null,
      color: banda(general)?.color ?? null,
      tendencia: tendenciaDeSerie(series.general, i, metodo?.tendencia),
      incertidumbre: valorEn(series.incertidumbre, i),
    },
    lectura_propia: series.propia[i],
    ancla_riesgo_pais: { valor: series.ancla[i], peso: pesoAncla },
    areas: areas.map((a) => {
      const v = valorEn(series.areas[a.id], i);
      return {
        id: a.id,
        nombre: a.nombre,
        peso: a.peso,
        valor: v,
        banda: banda(v)?.banda ?? null,
        color: banda(v)?.color ?? null,
        tendencia: tendenciaDeSerie(series.areas[a.id], i, metodo?.tendencia),
      };
    }),
    tasa: esNumero(t?.tasa)
      ? { valor: t.tasa, base: t.base, rango: [t.minimo, t.maximo], cambio_7d: tendenciaDeSerie(tasas, i, { ...metodo?.tendencia, umbral_puntos: 0 })?.cambio_7d ?? null, rendimiento_minimo_usd: t.rendimiento_minimo_usd ?? null }
      : null,
  };
};

/**
 * El día que se enseña: el resumen del servidor si es de ese día (manda él); si no, lo de las
 * series, con lo que ellas no traen tomado del último resumen y marcado `pendiente`.
 */
export const fusionarDia = (deSeries, resumen) => {
  if (resumen && (!deSeries || resumen.fecha === deSeries.fecha)) return { ...resumen, pendiente: false };
  if (!deSeries) return null;
  const previas = new Map((resumen?.areas ?? []).map((a) => [a.id, a]));
  return {
    ...deSeries,
    pendiente: true,
    metodo_version: resumen?.metodo_version,
    actualizado: resumen?.actualizado,
    areas: deSeries.areas.map((a) => ({ ...a, incertidumbre: previas.get(a.id)?.incertidumbre ?? null, confianza: previas.get(a.id)?.confianza ?? null })),
    tasa: deSeries.tasa && { ...deSeries.tasa, rendimiento_minimo_usd: deSeries.tasa.rendimiento_minimo_usd ?? resumen?.tasa?.rendimiento_minimo_usd ?? null },
  };
};

/* ─── Comparar ─────────────────────────────────────────────────────────────── */

export const MODOS_DE_COMPARAR = [
  { clave: "", nombre: "Sin comparar" },
  { clave: "semana", nombre: "Una semana antes" },
  { clave: "mes", nombre: "Un mes antes" },
  { clave: "inicio", nombre: "El inicio del periodo" },
  { clave: "otra", nombre: "Otra fecha…" },
];

/** El mismo día del mes anterior (el 31 de marzo → el 28 o 29 de febrero). */
export const mesAntes = (iso) => {
  const [a, m, d] = iso.split("-").map(Number);
  const anio = m === 1 ? a - 1 : a;
  const mes = m === 1 ? 12 : m - 1;
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return `${anio}-${String(mes).padStart(2, "0")}-${String(Math.min(d, ultimo)).padStart(2, "0")}`;
};

/** La fecha con que se compara, dentro del periodo; `null` sin comparación. */
export const fechaDeComparacion = (modo, fecha, periodo, otra = null) => {
  if (!modo || !fecha || !periodo) return null;
  const cruda = { semana: () => sumarDias(fecha, -7), mes: () => mesAntes(fecha), inicio: () => periodo.desde, otra: () => otra }[modo]?.();
  if (!cruda || !/^\d{4}-\d{2}-\d{2}$/.test(cruda)) return null;
  if (cruda < periodo.desde) return periodo.desde;
  return cruda > periodo.hasta ? periodo.hasta : cruda;
};

/**
 * La diferencia entre hoy y antes, y si es mejora: en el termómetro subir es mejorar; en la
 * tasa y el rendimiento exigido (`menorEsMejor`), bajar. Lo que redondeado a `dec`
 * decimales es cero, es «igual». `null` si falta uno de los dos.
 */
export const diferencia = (ahora, antes, { menorEsMejor = false, dec = 1 } = {}) => {
  if (!esNumero(ahora) || !esNumero(antes)) return null;
  const d = ahora - antes;
  if (Math.abs(d) < 0.5 * 10 ** -dec) return { d, sentido: "igual" };
  return { d, sentido: d > 0 !== menorEsMejor ? "mejora" : "empeora" };
};

/**
 * Qué cambió entre dos fechas: las áreas de más a menos movidas (en valor absoluto) y los
 * hitos ocurridos en el tramo (después de la primera fecha, hasta la segunda incluida),
 * el más reciente primero.
 */
export const cambiosEntre = (series, hitos, desde, hasta, areas) => {
  const [a, b] = desde <= hasta ? [desde, hasta] : [hasta, desde];
  const i = series?.indice.get(desde);
  const j = series?.indice.get(hasta);
  const movidas = areas
    .map((ar) => ({ id: ar.id, nombre: ar.nombre, antes: valorEn(series?.areas[ar.id], i), ahora: valorEn(series?.areas[ar.id], j) }))
    .filter((x) => esNumero(x.antes) && esNumero(x.ahora))
    .map((x) => ({ ...x, d: x.ahora - x.antes }))
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  const enTramo = (hitos ?? []).filter((h) => h.fecha > a && h.fecha <= b).sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
  return { areas: movidas, hitos: enTramo };
};

/* ─── Mini curvas ──────────────────────────────────────────────────────────── */

/** Un eje común a varias series (las seis áreas), con un poco de aire arriba y abajo. */
export const dominioComun = (listas) => {
  const vs = listas.flat().filter(esNumero);
  if (!vs.length) return { min: 0, max: 1 };
  const bajo = Math.min(...vs);
  const alto = Math.max(...vs);
  const aire = Math.max(0.5, (alto - bajo) * 0.08);
  return { min: bajo - aire, max: alto + aire };
};

/**
 * Una mini curva en una caja de `ancho` × `alto` (se estira con CSS): el trazo y dónde cae
 * cada día, en porcentaje de la caja (`en(i)`), para poner marcas encima.
 */
export const miniCurva = (valores, dominio, ancho = 120, alto = 36) => {
  const n = valores.length;
  const fx = (i) => (n > 1 ? i / (n - 1) : 0.5);
  const fy = (v) => 1 - (v - dominio.min) / (dominio.max - dominio.min || 1);
  let d = "";
  let abierto = false;
  valores.forEach((v, i) => {
    if (!esNumero(v)) {
      abierto = false;
      return;
    }
    d += `${abierto ? "L" : "M"}${Math.round(fx(i) * ancho * 10) / 10},${Math.round(fy(v) * alto * 10) / 10}`;
    abierto = true;
  });
  const en = (i) => (esNumero(valores[i]) ? { x: fx(i) * 100, y: fy(valores[i]) * 100 } : null);
  return { d, en, ancho, alto };
};

/* ─── Copiar los números del día ───────────────────────────────────────────── */

/**
 * Los números del día en una tabla de texto (etiqueta y valor separados por tabulador), con
 * `dec` decimales y el signo menos de teclado, para pegarla en una hoja y comparar.
 */
export const tablaDelDia = (dia, dec = 2) => {
  if (!dia) return "";
  const n = (x) => numero(x, dec).replace("−", "-");
  const filas = [
    ["Fecha", dia.fecha],
    ["Número general", n(dia.general?.valor)],
    ["Lectura propia", n(dia.lectura_propia)],
    ["Ancla de riesgo país", n(dia.ancla_riesgo_pais?.valor)],
    ["Tasa de Riesgo (pp)", n(dia.tasa?.valor)],
    ["Rango (pp)", dia.tasa ? `${n(dia.tasa.rango?.[0])} a ${n(dia.tasa.rango?.[1])}` : "—"],
    ["Rendimiento mínimo en dólares (%)", n(dia.tasa?.rendimiento_minimo_usd)],
    ...(dia.areas ?? []).map((a) => [a.nombre, n(a.valor)]),
  ];
  return [`Termómetro de Venezuela · ${fechaLarga(dia.fecha)}`, ...filas.map((f) => f.join("\t"))].join("\n");
};
