/**
 * La guía de la «Vista previa» del Termómetro (`features/entorno/admin/Termometro.jsx`).
 * Anclajes: `[data-tour-entorno="…"]`. Sus pasos viven con la página, en
 * `features/entorno/guia.js`; aquí se arma la guía con ellos.
 */
import { crearRecorrido } from "../recorridoVista.js";
import { PASOS_ENTORNO } from "../../features/entorno/guia.js";

export { PASOS_ENTORNO };

export const recorridoEntorno = crearRecorrido("entorno", PASOS_ENTORNO);

/** El atributo que marca un elemento como parada de la guía: `{...ancla("areas")}`. */
export const ancla = (clave) => recorridoEntorno.ancla(clave);
