/**
 * El resumen del día fuera de `/termometro`: lo usan la cabecera del sitio, la franja de la
 * portada y su módulo, y se lee una sola vez.
 *
 * En la portada llega dentro del HTML (`api/portada.js`), y la franja lo toma ya al montar:
 * va encima de la foto que Google mide, así que o está desde el primer pintado o no se pone
 * (llegando después, empujaría la página). En las demás páginas se pide.
 */
import { ID_DEL_TERMOMETRO_EN_PORTADA, RESUMEN_DEL_TERMOMETRO, leerDelHtml } from "../../api/quiosco";
import { getResumen } from "./api";

/** Lo que el resumen vale sin volver a pedirlo: se calcula una vez al día. */
const VIGENCIA_MS = 10 * 60_000;

let guardado = null; // { resumen, cuando }; `resumen` nulo: no está publicado
let enVuelo = null;

/** El resumen si ya se tiene, sin esperar; si no, nulo. */
export const resumenYa = () => {
  if (!guardado) {
    const bloque = leerDelHtml(ID_DEL_TERMOMETRO_EN_PORTADA, RESUMEN_DEL_TERMOMETRO);
    const resumen = bloque?.respuesta?.data;
    // Uno viejo se enseña igual (el HTML ya pintó esa franja), pero no evita pedir el de ahora.
    if (resumen?.general) guardado = { resumen, cuando: bloque.vieja ? 0 : Date.now() };
  }
  return guardado?.resumen ?? null;
};

/** El resumen, o nulo si no está publicado. */
export const pedirResumen = () => {
  resumenYa();
  if (guardado && Date.now() - guardado.cuando < VIGENCIA_MS) return Promise.resolve(guardado.resumen);
  enVuelo ??= getResumen()
    .then((resumen) => {
      guardado = { resumen, cuando: Date.now() };
      return resumen;
    })
    .finally(() => {
      enVuelo = null;
    });
  return enVuelo;
};

/** Para las pruebas: cada una empieza sin nada leído. */
export const olvidarResumen = () => {
  guardado = null;
  enVuelo = null;
};
