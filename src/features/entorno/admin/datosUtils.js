/**
 * Lo puro de «Datos» (`Datos.jsx`): en qué grupo va cada indicador, cómo se dice su último
 * dato y su estado, y lo que se manda al cargar uno a mano. Sin React: lo prueba node.
 */
import { esNumero, numero } from "./utils.js";

/** Los grupos de la página, en su orden: a dónde va el dato. */
export const GRUPOS = [
  {
    clave: "estructural",
    nombre: "Capa estructural",
    explica: "Índices que cambian despacio, casi siempre un dato al año. Dan el piso de cada componente.",
  },
  {
    clave: "coyuntural",
    nombre: "Capa coyuntural",
    explica: "Cifras del mes: inflación, brecha cambiaria, producción petrolera, presos políticos. Mueven el componente con cada dato nuevo.",
  },
  {
    clave: "tasa",
    nombre: "Solo para la Tasa de Riesgo",
    explica:
      "Insumos de la tasa que no entran a ninguna área del termómetro. El riesgo país (EMBI) está aquí: solo cuenta por la tasa y, a través de ella, por el ancla; conviene cargar el que publica la prensa cada dos semanas. Los cuatro valores de Damodaran (prima país, diferencial, multiplicador y prima de un mercado estable) salen del mismo archivo y se cargan juntos cuando publica uno nuevo, en enero y, si lo hace, en julio.",
  },
];

/** Los indicadores repartidos en sus grupos (un grupo sin indicadores no sale). */
export const agruparDatos = (indicadores) => {
  const lista = Array.isArray(indicadores) ? indicadores : [];
  const grupoDe = (i) => (i.componente ? i.capa : "tasa");
  return GRUPOS.map((g) => ({ ...g, indicadores: lista.filter((i) => grupoDe(i) === g.clave) })).filter((g) => g.indicadores.length > 0);
};

/** El estado del último dato de un indicador: `{ clave: "sin" | "vencido" | "vigente", texto }`. */
export const estadoDelDato = (i) => {
  if (!i?.ultima) return { clave: "sin", texto: "Sin dato" };
  if (i.vencida) return { clave: "vencido", texto: `Vencido: pasó de ${i.max_dias} días` };
  return { clave: "vigente", texto: "Vigente" };
};

/**
 * «25,66 puntos», «4262 pb», «8,40 %», «1,5234 veces»: el valor con su unidad, con los
 * decimales que hacen falta. Por debajo de 10 se enseñan los que tiene, hasta cuatro: el
 * multiplicador de Damodaran (1,5234) no se redondea a 1,52.
 */
export const valorConUnidad = (valor, unidad) => {
  if (!esNumero(valor)) return "—";
  const suyos = Math.min(4, (String(valor).split(".")[1] ?? "").length);
  const abs = Math.abs(valor);
  const decimales = Number.isInteger(valor) || abs >= 1000 ? 0 : abs >= 100 ? 1 : abs < 10 ? Math.max(2, suyos) : 2;
  return `${numero(valor, decimales)} ${unidad ?? ""}`.trim();
};

/** Cómo se lee cada bloque del catálogo (su clave va sin tildes). */
const NOMBRES_DE_BLOQUE = { corrupcion: "corrupción", estado_de_derecho: "estado de derecho" };

/** A dónde va un indicador, en una línea: «Político · Estabilidad del gobierno» o el insumo de la tasa. */
export const destinoDe = (i) => {
  const partes = [];
  if (i?.componente) partes.push(`${i.area?.nombre ?? "Área"} · ${i.componente.nombre ?? i.componente.id}`);
  // Los del mismo bloque miden lo mismo: se promedian entre sí antes de entrar al componente.
  if (i?.bloque) partes.push(`bloque «${NOMBRES_DE_BLOQUE[i.bloque] ?? i.bloque.replaceAll("_", " ")}»`);
  if (i?.insumo_tasa) partes.push(i.componente ? "también insumo de la Tasa de Riesgo" : "Insumo de la Tasa de Riesgo");
  if (i?.mercado) partes.push("dato de mercado: solo cuenta por el ancla");
  return partes.join(" · ");
};

/** Cómo se llama en el panel cada serie que lleva una cuenta detrás; las demás salen con su código. */
const NOMBRES_DE_SERIE = {
  "brecha:paralelo": "Brecha con el dólar paralelo",
  "inflacion_ve:mensual": "Inflación mensual de Venezuela",
  "inflacion_ve:12m": "Inflación de Venezuela en 12 meses",
  "eia_vs_12m:copr_ve": "Producción petrolera",
  "fred_12m:CPIAUCNS": "Inflación de EE. UU. en 12 meses",
};

/** Cuántas series fallaron la última vez, con su nombre y lo que contestó la fuente. */
export const seriesCaidas = (estado) =>
  Object.entries(estado?.series ?? {})
    .filter(([, s]) => s && s.ok === false)
    .map(([serie, s]) => ({ serie: NOMBRES_DE_SERIE[serie] ?? serie, error: s.error || "no contestó" }));

/** El formulario de cargar un dato a mano, vacío: el día en que se supo, hoy. */
export const formularioDeDato = (hoy) => ({ valor: "", fecha_dato: "", fecha_publicacion: hoy, url: "", nota: "" });

/** Qué le falta al formulario para poder mandarse; `null` si está completo. */
export const faltaEnElDato = (f, hoy) => {
  const valor = Number(String(f.valor).trim().replace(",", "."));
  if (String(f.valor).trim() === "" || !Number.isFinite(valor)) return "Escriba el valor como un número (por ejemplo 8,4).";
  if (!f.fecha_dato) return "Indique a qué fecha corresponde el dato.";
  if (f.fecha_dato > hoy || (f.fecha_publicacion && f.fecha_publicacion > hoy)) return "Las fechas no pueden ser futuras.";
  if (f.fecha_publicacion && f.fecha_publicacion < f.fecha_dato) return "Un dato no se publica antes de su fecha.";
  if (f.url && !/^https?:\/\//i.test(f.url.trim())) return "El enlace tiene que empezar por https://";
  return null;
};

/** Lo que viaja al servidor: solo lo escrito. */
export const cuerpoDelDato = (f) => {
  const cuerpo = { valor: String(f.valor).trim().replace(",", "."), fecha_dato: f.fecha_dato };
  if (f.fecha_publicacion) cuerpo.fecha_publicacion = f.fecha_publicacion;
  if (f.url?.trim()) cuerpo.url = f.url.trim();
  if (f.nota?.trim()) cuerpo.nota = f.nota.trim();
  return cuerpo;
};
