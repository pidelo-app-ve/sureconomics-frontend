/**
 * Lo que la página del termómetro hace sin pintar: escribir números y fechas en español,
 * elegir el color y la banda del semáforo, decir en llano los pesos de la tasa y de las capas,
 * y preparar las series de las curvas. Sin React ni red: lo prueba `utils.test.mjs` en node.
 *
 * Ningún número del método va escrito aquí: los umbrales, ventanas y pesos llegan del
 * servidor (`/metodologia`, `pesos_efectivos`, `mezcla_efectiva`). Si no llegan, el texto
 * se dice sin ellos; nunca con un valor inventado.
 *
 * Los números llegan del servidor sin redondear (`CONTRATO-FASE-1.md`): se redondean aquí,
 * al pintar, siempre a un decimal salvo que se diga otra cosa.
 */

/* ─── Números ──────────────────────────────────────────────────────────────── */

const MENOS = "−";
const FINO = " "; // el espacio que no se parte: «25,1 pp» no se separa en dos líneas

const formatos = new Map();
const formato = (dec) => {
  if (!formatos.has(dec)) {
    formatos.set(dec, new Intl.NumberFormat("es-ES", { minimumFractionDigits: dec, maximumFractionDigits: dec }));
  }
  return formatos.get(dec);
};

export const esNumero = (x) => typeof x === "number" && Number.isFinite(x);

/** 43.54 → «43,5»; −0.2 → «−0,2» (con el signo menos de verdad); sin dato → «—». */
export const numero = (x, dec = 1) => {
  if (!esNumero(x)) return "—";
  const texto = formato(dec).format(x);
  // −0,04 redondeado es «-0,0»: un cero no lleva signo.
  if (/^-0(,0+)?$/.test(texto)) return texto.slice(1);
  return texto.replace("-", MENOS);
};

/** Con el signo delante también cuando sube: «+0,4», «−0,2», «0,0». */
export const conSigno = (x, dec = 1) => {
  const texto = numero(x, dec);
  if (texto === "—" || texto.startsWith(MENOS) || /^0(,0+)?$/.test(texto)) return texto;
  return `+${texto}`;
};

/** Puntos porcentuales, la unidad de la tasa: «25,1 pp». */
export const pp = (x, dec = 1) => (esNumero(x) ? `${numero(x, dec)}${FINO}pp` : "—");

export const ppConSigno = (x, dec = 1) => (esNumero(x) ? `${conSigno(x, dec)}${FINO}pp` : "—");

/** Un porcentaje que ya viene en por ciento: 34.26 → «34,3 %». */
export const porcentaje = (x, dec = 1) => (esNumero(x) ? `${numero(x, dec)}${FINO}%` : "—");

/** Un peso que viene en tanto por uno: 0.25 → «25 %»; 0.125 → «12,5 %». */
export const peso = (fraccion) => {
  if (!esNumero(fraccion)) return "—";
  const p = fraccion * 100;
  return `${numero(p, Math.abs(p - Math.round(p)) < 0.05 ? 0 : 1)}${FINO}%`;
};

/** Un rendimiento anual: «34,3 % al año»; sin dato, `sinDato` (el de bolívares falta los días sin inflación publicada). */
export const alAnio = (x, sinDato = "Sin dato para ese día", dec = 1) => (esNumero(x) ? `${porcentaje(x, dec)} al año` : sinDato);

/** Lo que se lee cuando un día no tiene tasa (`tasa: null` en el resumen, 404 en `/tasa`). */
export const SIN_TASA = "Ese día no hay datos suficientes para calcular la tasa.";

/**
 * Qué es el número de un asunto (el `aporte` del servidor): la fuerza de sus hechos, no lo
 * que sube el termómetro. Se dice igual en el área y en la ficha.
 */
export const IMPULSO_EXPLICA =
  "Impulso: la fuerza de sus hechos, en puntos del catálogo de hechos (ya contados su estado, su certeza y el " +
  "tiempo que pasó). Empuja el área hacia arriba o hacia abajo, pero no es lo que sube el número: antes pasa por " +
  "la curva, la mezcla de capas y los pesos.";

/** Los puntos de un tipo de hecho, enteros y con signo: 7.0 → «+7». */
export const puntosDeTipo = (x) => (esNumero(x) ? conSigno(x, Number.isInteger(x) ? 0 : 1) : null);

/* ─── Fechas ───────────────────────────────────────────────────────────────── */

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIA_MS = 86400000;

const partes = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  return m ? { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) } : null;
};

/** «30 de noviembre de 2026». */
export const fechaLarga = (iso) => {
  const p = partes(iso);
  return p ? `${p.dia} de ${MESES[p.mes - 1]} de ${p.anio}` : "—";
};

/** «30 nov», o «30 nov 2026» con el año. */
export const fechaCorta = (iso, conAnio = false) => {
  const p = partes(iso);
  return p ? `${p.dia} ${MESES_CORTOS[p.mes - 1]}${conAnio ? ` ${p.anio}` : ""}` : "—";
};

/** Cuándo se calculó (`actualizado`, con hora): «2 de diciembre de 2026, 10:00», en la hora de quien mira. */
export const momento = (iso) => {
  const d = new Date(iso ?? "");
  if (Number.isNaN(d.getTime())) return "—";
  const dia = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(d);
  const hora = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" }).format(d);
  return `${dia}, ${hora}`;
};

export const sumarDias = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);

/** Si `iso` es un día del periodo calculado (`{ desde, hasta }`). */
export const dentroDelPeriodo = (iso, periodo) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso ?? "") && Boolean(periodo) && iso >= periodo.desde && iso <= periodo.hasta;

/** Todos los días del periodo, del primero al último. */
export const diasDelPeriodo = (periodo) => {
  if (!dentroDelPeriodo(periodo?.desde, periodo) || !dentroDelPeriodo(periodo?.hasta, periodo)) return [];
  const dias = [];
  for (let f = periodo.desde; f <= periodo.hasta && dias.length < 4000; f = sumarDias(f, 1)) dias.push(f);
  return dias;
};

/** El día anterior (`paso` −1) o siguiente (+1) dentro del periodo; `null` si se sale. */
export const fechaVecina = (iso, paso, periodo) => {
  if (!dentroDelPeriodo(iso, periodo)) return null;
  const otra = sumarDias(iso, paso);
  return dentroDelPeriodo(otra, periodo) ? otra : null;
};

/* ─── Semáforo, tendencia e incertidumbre ─────────────────────────────────── */

export const COLORES = ["rojo", "naranja", "amarillo", "verde_claro", "verde"];

/** La clase con el color del semáforo (`termometro.css`); uno desconocido va en gris. */
export const claseDeColor = (color) => `se-ent-color--${COLORES.includes(color) ? color : "sin"}`;

/** La banda de un valor según el semáforo del método (`/metodologia`), como la redondea el motor. */
export const bandaDe = (valor, semaforo) => {
  if (!esNumero(valor) || !Array.isArray(semaforo)) return null;
  const v = Math.round(valor);
  return semaforo.find((b) => v >= b.desde && v <= b.hasta) ?? null;
};

const FLECHAS = { sube: "↑", baja: "↓", estable: "→" };

/**
 * La tendencia, para leer: `{ simbolo, texto, detalle, clase }`. `dias` es la ventana del
 * método (`tendencia.dias` de `/metodologia`); sin ella no se dice cuántos días son.
 */
export const tendenciaLegible = (tendencia, dias = null) => {
  const ventana = esNumero(dias) ? `${numero(dias, 0)} días` : null;
  if (!tendencia) {
    return { simbolo: "", texto: "sin tendencia", detalle: ventana ? `hacen falta ${ventana} de historia` : "todavía no hay historia suficiente", clase: "sin" };
  }
  const texto = FLECHAS[tendencia.flecha] ? tendencia.flecha : "estable";
  const cambio = conSigno(tendencia.cambio_7d);
  return { simbolo: FLECHAS[texto], texto, detalle: ventana ? `${cambio} en ${ventana}` : cambio, clase: texto };
};

/**
 * La incertidumbre (0-100) en palabras, con los umbrales del método
 * (`incertidumbre_niveles` de `/metodologia`: `media_desde`, `alta_desde`). Sin ellos, `null`.
 */
export const nivelDeIncertidumbre = (v, niveles) => {
  if (!esNumero(v) || !esNumero(niveles?.media_desde) || !esNumero(niveles?.alta_desde)) return null;
  if (v < niveles.media_desde) return "baja";
  return v < niveles.alta_desde ? "media" : "alta";
};

/**
 * Cuánto dura el efecto de un tipo de hecho, en llano, con las `duraciones` del método:
 * «larga: pierde la mitad de su fuerza en 180 días y nunca baja del 50 %». Sin el dato, `null`.
 */
export const duracionLegible = (clave, duraciones) => {
  const d = duraciones?.[clave];
  if (!d || !esNumero(d.vida_media_dias)) return null;
  const piso = esNumero(d.minimo) && d.minimo > 0 ? ` y nunca baja del ${peso(d.minimo)}` : "";
  return `${clave}: pierde la mitad de su fuerza en ${numero(d.vida_media_dias, 0)} días${piso}`;
};

/** El nombre de un tipo de hecho por su código, del catálogo del método; sin catálogo, `null`. */
export const nombreDeTipo = (codigo, catalogo) => (Array.isArray(catalogo) ? catalogo.find((t) => t.codigo === codigo)?.nombre ?? null : null);

/* ─── Palabras del método ─────────────────────────────────────────────────── */

export const ESTADOS = {
  anunciado: "Anunciado",
  en_discusion: "En discusión",
  vigente: "Vigente",
  suspendido: "Suspendido",
  derogado: "Derogado",
  reportado: "Reportado",
  en_curso: "En curso",
  resuelto: "Resuelto",
  desmentido: "Desmentido",
};
export const CERTEZAS = { oficial: "Oficial", medio_confiable: "Medio confiable", fuente_unica: "Fuente única", rumor: "Rumor", desmentido: "Desmentido" };
export const RELACIONES = { abre: "Abre", confirma: "Confirma", amplia: "Amplía", continua: "Continúa", modifica: "Modifica", revierte: "Revierte", desmiente: "Desmiente" };
/** Qué quiere decir cada paso de una historia, para la leyenda y el globo del ratón. */
export const RELACIONES_EXPLICA = {
  abre: "empieza la historia",
  confirma: "otra fuente dice lo mismo: gana certeza",
  amplia: "se suma un detalle nuevo",
  continua: "la historia sigue y recobra fuerza",
  modifica: "cambia su estado o su alcance",
  revierte: "se echa atrás",
  desmiente: "se desmiente: deja de contar",
};
export const ALCANCES = { nacional: "Nacional", sectorial: "Sectorial", regional: "Regional" };
export const CONFIANZAS = { alta: "Alta", media: "Media", baja: "Baja" };
export const INCERTIDUMBRES_DEL_TIPO = { bajo: "baja", medio: "media", alto: "alta" };
export const SENALES = {
  volatilidad: "Volatilidad",
  reversiones: "Cambios bruscos y hechos inciertos",
  atencion: "Atención de la prensa",
  divergencia: "Divergencia",
  eventos_proximos: "Fechas grandes próximas",
};

/** La palabra de una clave del método; una que no se conoce sale tal cual, sin guiones bajos. */
export const etiqueta = (mapa, clave) => {
  if (!clave) return "—";
  return mapa[clave] ?? String(clave).replaceAll("_", " ");
};

/* ─── Capas de un componente y lecturas de la tasa ─────────────────────────── */

export const CAPAS = [
  { clave: "estructural", nombre: "Estructural" },
  { clave: "coyuntural", nombre: "Coyuntural" },
  { clave: "hechos", nombre: "Hechos" },
];

/**
 * Las tres capas de un componente: su valor (`null`, sin datos), su peso en la mezcla del
 * método (`peso`) y el que le toca ese día tras repartir el de las capas vacías
 * (`efectivo`, de `mezcla_efectiva`; `null` si el servidor no lo manda).
 */
export const capasDe = (componente) =>
  CAPAS.map(({ clave, nombre }) => {
    const valor = componente?.capas?.[clave];
    const efectivo = componente?.mezcla_efectiva?.[clave];
    return {
      clave,
      nombre,
      valor: esNumero(valor) ? valor : null,
      sinDato: !esNumero(valor),
      peso: componente?.mezcla?.[clave] ?? 0,
      efectivo: esNumero(efectivo) ? efectivo : null,
    };
  });

/** Lo que cuenta una capa, en llano: «cuenta 100 % (le tocaba 90 %)», «sin datos: su 10 % pasa a las otras». */
export const pesoDeCapa = (capa) => {
  if (capa.sinDato) return capa.peso > 0 ? `su ${peso(capa.peso)} pasa a las otras` : "no entra";
  if (capa.efectivo === null || Math.abs(capa.efectivo - capa.peso) < 0.0005) return `cuenta ${peso(capa.peso)}`;
  return `cuenta ${peso(capa.efectivo)} (le tocaba ${peso(capa.peso)})`;
};

export const LECTURAS = [
  { clave: "fundamentos", nombre: "Calificadoras", explica: "la prima país que publica Damodaran, tal cual" },
  { clave: "mercado", nombre: "Mercado", explica: "el riesgo país (EMBI) que pagan los bonos, tal cual" },
  { clave: "financiamiento_local", nombre: "Financiamiento local", explica: "lo que cuesta pedir prestado dentro del país" },
  { clave: "inversores", nombre: "Inversores", explica: "la prima que piden quienes invierten" },
];

/**
 * Las cuatro lecturas de la tasa: su valor (`null`, sin dato), su peso en el método y el
 * que le toca ese día (`efectivo`, de `pesos_efectivos`; `null` si el servidor no lo manda).
 */
export const lecturasDeLaTasa = (tasa) =>
  LECTURAS.map((l) => {
    const valor = tasa?.lecturas?.[l.clave];
    const efectivo = tasa?.pesos_efectivos?.[l.clave];
    return {
      ...l,
      valor: esNumero(valor) ? valor : null,
      sinDato: !esNumero(valor),
      peso: tasa?.pesos?.[l.clave] ?? 0,
      efectivo: esNumero(efectivo) ? efectivo : null,
    };
  });

/** «1 día», «28 días». */
const dias = (n) => `${numero(n, 0)}${FINO}${n === 1 ? "día" : "días"}`;

/**
 * Lo que hay que saber del último riesgo país (EMBI) según lo viejo que es
 * (`tasa.embi`: su antigüedad y los plazos del método): `null` si está al día o no hay.
 *
 * - Pasó del plazo de aviso: conviene cargar el que publica la prensa.
 * - Pasó de su validez: grave, su peso en la tasa ya está bajando.
 * - Pasó también del desvanecimiento: grave, ya no cuenta.
 */
export const avisoDelEmbi = (tasa) => {
  const e = tasa?.embi;
  if (!esNumero(e?.antiguedad_dias)) return null;
  const tiene = `El último riesgo país (EMBI) tiene ${dias(e.antiguedad_dias)}`;
  const donde = "Cárguelo en Termómetro → Datos.";
  if (esNumero(e.validez_dias) && e.antiguedad_dias > e.validez_dias) {
    const fin = e.validez_dias + (e.desvanecimiento_dias ?? 0);
    const efectivo = tasa?.pesos_efectivos?.mercado;
    const texto =
      e.antiguedad_dias >= fin
        ? `${tiene} y ya no cuenta en la tasa. ${donde}`
        : `${tiene}: pasó de los ${numero(e.validez_dias, 0)} y su peso está bajando${
            esNumero(efectivo) ? ` (hoy cuenta ${peso(efectivo)})` : ""
          }. ${donde}`;
    return { grave: true, texto };
  }
  if (esNumero(e.aviso_dias) && e.antiguedad_dias > e.aviso_dias) {
    return { grave: false, texto: `${tiene}. Conviene cargar el que publica la prensa. ${donde}` };
  }
  return null;
};

/** Los datos de entrada de la tasa, en palabras y con su unidad. */
export const insumosDeLaTasa = (insumos) => {
  const i = insumos ?? {};
  const sinDato = (x, f) => (esNumero(x) ? f(x) : "sin dato");
  return [
    ["Prima país de Damodaran", sinDato(i.prima_pais_damodaran_pp, (x) => pp(x, 2))],
    ["Diferencial por calificación", sinDato(i.diferencial_calificacion_pp, (x) => pp(x, 2))],
    ["Multiplicador de volatilidad", sinDato(i.multiplicador_volatilidad, (x) => numero(x, 4))],
    ["Prima de un mercado estable", sinDato(i.prima_mercado_estable_pct, (x) => porcentaje(x, 2))],
    ["Riesgo país (EMBI)", sinDato(i.embi_pb, (x) => `${numero(x, 0)}${FINO}pb`)],
    ["Antigüedad del último EMBI", sinDato(i.embi_antiguedad_dias, dias)],
    ["Costo del financiamiento local", sinDato(i.costo_local_pct, (x) => porcentaje(x, 2))],
    ["Tasa sin riesgo (bono de EE. UU.)", sinDato(i.tasa_sin_riesgo_pct, (x) => porcentaje(x, 2))],
    ["Prima que piden los inversores", sinDato(i.prima_inversores_pct, (x) => porcentaje(x, 1))],
    ["Lectura propia del día", sinDato(i.lectura_propia, (x) => numero(x, 1))],
    ["Lectura propia, promedio de 12 meses", sinDato(i.lectura_propia_promedio_12m, (x) => numero(x, 1))],
    ["Brecha cambiaria", sinDato(i.brecha_pct, (x) => porcentaje(x, 1))],
    ["Brecha cambiaria, mediana de 12 meses", sinDato(i.brecha_mediana_12m, (x) => porcentaje(x, 1))],
  ];
};

/* ─── Curvas ───────────────────────────────────────────────────────────────── */

/** Un paso redondo para el eje (1, 2, 2,5 o 5 por una potencia de diez). */
const pasoRedondo = (rango, cuantas) => {
  const bruto = rango / cuantas;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const n = bruto / mag;
  if (n <= 1) return mag;
  if (n <= 2) return 2 * mag;
  if (n <= 2.5) return 2.5 * mag;
  return n <= 5 ? 5 * mag : 10 * mag;
};

/** El eje de unos valores: `{ min, max, marcas }` con topes y marcas redondos. Los `null` no cuentan. */
export const ejeDe = (valores, { cuantas = 4, incluirCero = false } = {}) => {
  const vs = valores.filter(esNumero);
  if (!vs.length) return { min: 0, max: 1, marcas: [0, 1] };
  let bajo = Math.min(...vs);
  let alto = Math.max(...vs);
  if (incluirCero) {
    bajo = Math.min(bajo, 0);
    alto = Math.max(alto, 0);
  }
  if (alto - bajo < 1e-9) {
    bajo -= 1;
    alto += 1;
  }
  const paso = pasoRedondo(alto - bajo, cuantas);
  const min = Math.floor(bajo / paso) * paso;
  const max = Math.ceil(alto / paso) * paso;
  const marcas = [];
  for (let k = 0; min + k * paso <= max + paso / 1e6; k += 1) marcas.push(Number((min + k * paso).toPrecision(12)));
  return { min, max, marcas };
};

/**
 * Qué fechas se rotulan bajo la curva: el 1 y el 15 de cada mes; si son demasiadas
 * (más de `tope`), solo el 1, y si aún sobran, un mes de cada tantos.
 */
export const marcasDeFecha = (fechas, tope = 7) => {
  const quince = fechas.map((f, i) => ({ f, i })).filter(({ f }) => f.endsWith("-01") || f.endsWith("-15"));
  if (quince.length <= tope) return quince.map(({ f, i }) => ({ i, texto: fechaCorta(f) }));
  const primeros = quince.filter(({ f }) => f.endsWith("-01"));
  // Saltando meses, cada fecha lleva el año y ocupa más: caben dos tercios (en el teléfono,
  // «1 jun 2026» y «1 ago 2026» se pisaban).
  let salto = Math.ceil(primeros.length / tope);
  if (salto > 1) salto = Math.ceil(primeros.length / Math.max(2, Math.floor((tope * 2) / 3)));
  return primeros.filter((_, k) => k % salto === 0).map(({ f, i }) => ({ i, texto: fechaCorta(f, salto > 1) }));
};

const r1 = (v) => Math.round(v * 10) / 10;

/** Los tramos seguidos con dato de una serie (un `null` corta la línea). */
const tramos = (valores) => {
  const out = [];
  let actual = [];
  valores.forEach((v, i) => {
    if (esNumero(v)) actual.push(i);
    else if (actual.length) {
      out.push(actual);
      actual = [];
    }
  });
  if (actual.length) out.push(actual);
  return out;
};

export const MARGEN_DE_CURVA = { arriba: 12, derecha: 12, abajo: 26, izquierda: 40 };

/**
 * Todo lo que hace falta para dibujar una curva en `ancho` × `alto` píxeles:
 * - `series`: `[{ clave, valores }]`, alineadas con `fechas`;
 * - `banda`: `{ bajo, alto }` (dos listas), un relleno entre dos líneas (el rango de la tasa).
 * Devuelve las escalas (`x`, `y`), el eje, los trazos SVG de cada serie, el relleno de la
 * banda y qué índice queda bajo un punto (`indiceEn`).
 */
export const prepararCurva = ({ fechas, series, banda = null, ancho, alto, margen = MARGEN_DE_CURVA, incluirCero = false }) => {
  const todos = [...series.flatMap((s) => s.valores), ...(banda ? [...banda.bajo, ...banda.alto] : [])];
  const eje = ejeDe(todos, { incluirCero });
  const util = { ancho: Math.max(1, ancho - margen.izquierda - margen.derecha), alto: Math.max(1, alto - margen.arriba - margen.abajo) };
  const n = fechas.length;
  const x = (i) => margen.izquierda + (n > 1 ? (i / (n - 1)) * util.ancho : util.ancho / 2);
  const y = (v) => margen.arriba + util.alto - ((v - eje.min) / (eje.max - eje.min)) * util.alto;
  const punto = (i, v) => `${r1(x(i))},${r1(y(v))}`;
  const trazo = (valores) => tramos(valores).map((t) => t.map((i, k) => `${k ? "L" : "M"}${punto(i, valores[i])}`).join("")).join("");
  const relleno = banda
    ? tramos(banda.bajo.map((v, i) => (esNumero(v) && esNumero(banda.alto[i]) ? v : null)))
        .map((t) => `M${t.map((i) => punto(i, banda.alto[i])).join("L")}L${[...t].reverse().map((i) => punto(i, banda.bajo[i])).join("L")}Z`)
        .join("")
    : null;
  const indiceEn = (px) => (n > 1 ? Math.min(n - 1, Math.max(0, Math.round(((px - margen.izquierda) / util.ancho) * (n - 1)))) : 0);
  return { eje, x, y, util, margen, trazos: series.map((s) => ({ clave: s.clave, d: trazo(s.valores) })), relleno, indiceEn };
};

/**
 * Los tramos del semáforo, seguidos y sin huecos: cada uno va de su `desde` al `desde` del
 * siguiente (el último, hasta su `hasta`). No supone que los límites sean enteros.
 */
export const tramosDelSemaforo = (semaforo) => {
  const orden = (Array.isArray(semaforo) ? semaforo : []).filter((b) => esNumero(b.desde)).sort((a, b) => a.desde - b.desde);
  return orden
    .map((b, k) => ({ color: b.color, banda: b.banda, desde: b.desde, hasta: k + 1 < orden.length ? orden[k + 1].desde : b.hasta }))
    .filter((t) => esNumero(t.hasta) && t.hasta > t.desde);
};

/** Las franjas del semáforo que caen dentro del eje, para el fondo de una curva de 0 a 100. */
export const franjasDelSemaforo = (semaforo, eje) =>
  tramosDelSemaforo(semaforo)
    .map((t) => ({ ...t, desde: Math.max(eje.min, t.desde), hasta: Math.min(eje.max, t.hasta) }))
    .filter((f) => f.hasta > f.desde);

/** Los hitos sobre la curva: dónde cae cada uno (un rombo por día aunque haya varios). */
export const hitosEnCurva = (hitos, fechas, valores) => {
  const porFecha = new Map();
  for (const h of hitos ?? []) {
    const i = fechas.indexOf(h.fecha);
    if (i < 0 || !esNumero(valores[i])) continue;
    if (!porFecha.has(h.fecha)) porFecha.set(h.fecha, { i, fecha: h.fecha, valor: valores[i], hitos: [] });
    porFecha.get(h.fecha).hitos.push(h);
  }
  return [...porFecha.values()];
};

/** La curva de `/historia`: el número general con su lectura propia, o la de un área. */
export const curvaDeHistoria = (historia) => {
  const serie = historia?.serie ?? [];
  const fechas = serie.map((p) => p.fecha);
  const valores = serie.map((p) => (esNumero(p.valor) ? p.valor : null));
  const series = [{ clave: "valor", valores }];
  if (!historia?.area && serie.some((p) => esNumero(p.lectura_propia))) {
    series.unshift({ clave: "propia", valores: serie.map((p) => (esNumero(p.lectura_propia) ? p.lectura_propia : null)) });
  }
  return { fechas, series, hitos: hitosEnCurva(historia?.hitos, fechas, valores) };
};

/**
 * La historia de un área sacada de la del número general con `areas=1`: su valor de cada
 * día y sus hitos (cada hito trae su área). Sin datos, `null`.
 */
export const historiaDeUnArea = (historia, id) =>
  historia
    ? {
        area: id,
        serie: (historia.serie ?? []).map((p) => ({ fecha: p.fecha, valor: esNumero(p.areas?.[id]) ? p.areas[id] : null })),
        hitos: (historia.hitos ?? []).filter((h) => h.area === id),
      }
    : null;

/** La curva de `/tasa/historia`: la tasa, su base y el rango como banda. */
export const curvaDeTasa = (historia) => {
  const serie = historia?.serie ?? [];
  const lista = (k) => serie.map((p) => (esNumero(p[k]) ? p[k] : null));
  return {
    fechas: serie.map((p) => p.fecha),
    series: [{ clave: "base", valores: lista("base") }, { clave: "tasa", valores: lista("tasa") }],
    banda: { bajo: lista("minimo"), alto: lista("maximo") },
  };
};

/** La curva de lo que aporta un asunto, día a día (`/asuntos/{slug}`). */
export const curvaDeContribucion = (contribucion) => ({
  fechas: (contribucion ?? []).map((p) => p.fecha),
  series: [{ clave: "aporte", valores: (contribucion ?? []).map((p) => (esNumero(p.valor) ? p.valor : null)) }],
});
