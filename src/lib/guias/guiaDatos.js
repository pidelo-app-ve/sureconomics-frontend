/**
 * La guía de «Datos» del Termómetro (`features/entorno/admin/Datos.jsx`).
 * Anclajes: `[data-tour-datos="…"]`. Sus pasos viven con la página, en
 * `features/entorno/guia.js`; aquí se arma la guía con ellos.
 */
import { crearRecorrido } from "../recorridoVista.js";
import { PASOS_DATOS } from "../../features/entorno/guia.js";

export { PASOS_DATOS };

export const recorridoDatos = crearRecorrido("datos", PASOS_DATOS);

/** El atributo que marca un elemento como parada de la guía: `{...ancla("estado")}`. */
export const ancla = (clave) => recorridoDatos.ancla(clave);
