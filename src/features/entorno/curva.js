/**
 * La geometría de las curvas del Termómetro: el eje con marcas redondas y los trazos SVG.
 * La usan el panel (`admin/components/Curva.jsx`) y las páginas públicas
 * (`components/CurvaPublica.jsx`). Sin React ni red.
 */
export const esNumero = (x) => typeof x === "number" && Number.isFinite(x);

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
 * - `banda`: `{ bajo, alto }` (dos listas), un relleno entre dos líneas (el rango de la tasa);
 * - `referencias`: valores que el eje tiene que alcanzar aunque la curva no llegue a ellos.
 * Devuelve las escalas (`x`, `y`), el eje, los trazos SVG de cada serie (`d`, la línea;
 * `relleno`, lo que queda entre ella y el pie), el relleno de la banda y qué índice queda bajo un punto (`indiceEn`).
 */
export const prepararCurva = ({ fechas, series, banda = null, ancho, alto, margen = MARGEN_DE_CURVA, incluirCero = false, referencias = [] }) => {
  const todos = [...series.flatMap((s) => s.valores), ...(banda ? [...banda.bajo, ...banda.alto] : [])];
  const eje = ejeDe([...todos, ...referencias], { incluirCero });
  const util = { ancho: Math.max(1, ancho - margen.izquierda - margen.derecha), alto: Math.max(1, alto - margen.arriba - margen.abajo) };
  const n = fechas.length;
  const x = (i) => margen.izquierda + (n > 1 ? (i / (n - 1)) * util.ancho : util.ancho / 2);
  const y = (v) => margen.arriba + util.alto - ((v - eje.min) / (eje.max - eje.min)) * util.alto;
  const punto = (i, v) => `${r1(x(i))},${r1(y(v))}`;
  const trazo = (valores) => tramos(valores).map((t) => t.map((i, k) => `${k ? "L" : "M"}${punto(i, valores[i])}`).join("")).join("");
  const pie = r1(y(eje.min));
  const bajo = (valores) =>
    tramos(valores).map((t) => `M${t.map((i) => punto(i, valores[i])).join("L")}L${r1(x(t[t.length - 1]))},${pie}L${r1(x(t[0]))},${pie}Z`).join("");
  const relleno = banda
    ? tramos(banda.bajo.map((v, i) => (esNumero(v) && esNumero(banda.alto[i]) ? v : null)))
        .map((t) => `M${t.map((i) => punto(i, banda.alto[i])).join("L")}L${[...t].reverse().map((i) => punto(i, banda.bajo[i])).join("L")}Z`)
        .join("")
    : null;
  const indiceEn = (px) => (n > 1 ? Math.min(n - 1, Math.max(0, Math.round(((px - margen.izquierda) / util.ancho) * (n - 1)))) : 0);
  return { eje, x, y, util, margen, trazos: series.map((s) => ({ clave: s.clave, d: trazo(s.valores), relleno: bajo(s.valores) })), relleno, indiceEn };
};

/**
 * Qué parte del eje ocupa cada nivel, de 0 (el pie) a 1 (arriba), para pintar la curva del
 * color del nivel por el que pasa: `[{ banda, desde, hasta }]`, solo los que se ven.
 */
export const paradasDeNivel = (semaforo, eje) => {
  const parte = (v) => Math.min(1, Math.max(0, (v - eje.min) / (eje.max - eje.min)));
  return semaforo
    .map((b, k) => ({ banda: b.banda, desde: parte(b.desde), hasta: k + 1 < semaforo.length ? parte(semaforo[k + 1].desde) : 1 }))
    .filter((b) => b.hasta > b.desde);
};

/**
 * Los años bajo una curva larga: `[{ i, texto }]`, el primer punto de cada uno, saltando
 * los que no quepan. El año con que empieza la serie cuenta aunque no empiece en enero.
 */
export const marcasDeAnio = (fechas, tope = 8) => {
  const primeros = [];
  fechas.forEach((f, i) => {
    const anio = f.slice(0, 4);
    if (primeros[primeros.length - 1]?.texto !== anio) primeros.push({ i, texto: anio });
  });
  const salto = Math.max(1, Math.ceil(primeros.length / Math.max(1, tope)));
  return primeros.filter((_, k) => k % salto === 0);
};

/**
 * Cuánto sube cada marca redonda (en píxeles) para no pisar a las de antes: `puntos` son
 * `[{ x, y }]` de izquierda a derecha y `diametro`, lo que tiene que haber entre centros.
 */
export const subirMarcas = (puntos, diametro) => {
  const puestas = [];
  return puntos.map(({ x, y }) => {
    let sube = 0;
    while (puestas.some((p) => Math.hypot(p.x - x, p.y - (y - sube)) < diametro)) sube += 2;
    puestas.push({ x, y: y - sube });
    return sube;
  });
};
