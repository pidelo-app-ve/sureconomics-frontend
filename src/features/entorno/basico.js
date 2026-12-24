/**
 * Lo mínimo del Termómetro, que va en todas las páginas del sitio (la cabecera y la primera
 * pantalla de la portada): su dirección, sus cifras y lo que dicen. Aparte de `frases.js`
 * (que lo vuelve a exportar) para que quien no abre `/termometro` no baje sus textos. Sin
 * React ni red: también lo usa `api/portada.js`, que pinta la franja en el HTML.
 */
import { formatearNumero } from "../../i18n/motor.js";
import { esNumero } from "./curva.js";

export const RUTA = "/termometro";

const BANDAS_EN = { Crítico: "Critical", Desfavorable: "Unfavorable", Neutral: "Neutral", Favorable: "Favorable", "Muy favorable": "Very favorable" };
export const nombreDeBanda = (banda, lang = "es") => (lang === "en" ? BANDAS_EN[banda] ?? banda : banda) ?? "";

/** El nombre de cada nivel en las hojas de estilo (`data-nivel`, con sus colores en `niveles.css`). */
const NIVELES = { Crítico: "critico", Desfavorable: "desfavorable", Neutral: "neutral", Favorable: "favorable", "Muy favorable": "muy-favorable" };
export const nivelDe = (banda) => NIVELES[banda];

/** 48.94 → «48,9»; un cero no lleva signo y el menos es el de verdad. */
export const cifra = (n, lang = "es", dec = 1) => {
  if (!esNumero(n)) return "—";
  const redondo = Number(n.toFixed(dec)) || 0;
  return formatearNumero(redondo, lang, { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace("-", "−");
};

export const conSigno = (n, lang = "es", dec = 1) => (esNumero(n) && Number(n.toFixed(dec)) > 0 ? `+${cifra(n, lang, dec)}` : cifra(n, lang, dec));

/** Cuánto ha cambiado el número en un año, o nulo si la serie no llega. */
export const cambioDelAnio = (resumen) => {
  const antes = resumen.comparacion?.anio?.valor;
  return esNumero(antes) ? resumen.general.valor - antes : null;
};

export const NOMBRE = { es: "Termómetro de Venezuela", en: "Venezuela Thermometer" };
const FRANJA = {
  es: { entrada: "Qué tan favorable está el país para invertir, de 0 a 100", anio: "en un año", tasa: "Tasa de Riesgo", puntos: "puntos", de: "de 100" },
  en: { entrada: "How favorable the country is for investment, from 0 to 100", anio: "in a year", tasa: "Risk Rate", puntos: "points", de: "out of 100" },
};

/**
 * Los números de hoy en textos ya listos: los pintan la cabecera del sitio, la franja de la
 * portada (`FranjaDelTermometro`) y el HTML del servidor (`api/portada.js`), y tienen que
 * decir lo mismo. Nulo si no hay número (sin publicar).
 */
export const datosDeFranja = (resumen, lang = "es") => {
  if (!esNumero(resumen?.general?.valor)) return null;
  const f = FRANJA[lang];
  const numero = cifra(resumen.general.valor, lang);
  const banda = nombreDeBanda(resumen.general.banda, lang);
  const delAnio = cambioDelAnio(resumen);
  return {
    nombre: NOMBRE[lang],
    entrada: f.entrada,
    valor: Number(resumen.general.valor.toFixed(1)),
    numero,
    banda,
    nivel: nivelDe(resumen.general.banda),
    leido: `${NOMBRE[lang]}: ${numero} ${f.de}, ${banda}`,
    cambio: delAnio === null ? "" : `${conSigno(delAnio, lang)} ${f.anio}`,
    tasa: esNumero(resumen.tasa?.valor) ? { nombre: f.tasa, numero: cifra(resumen.tasa.valor, lang), puntos: f.puntos } : null,
  };
};
