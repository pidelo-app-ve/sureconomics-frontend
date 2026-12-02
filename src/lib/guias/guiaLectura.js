/**
 * La guía de «Lectura de noticias» del Termómetro (`features/entorno/admin/Lectura.jsx`).
 * Anclajes: `[data-tour-lectura="…"]`. Sus pasos viven con la página, en
 * `features/entorno/guia.js`; aquí se arma la guía con ellos.
 */
import { crearRecorrido } from "../recorridoVista.js";
import { PASOS_LECTURA } from "../../features/entorno/guia.js";

export { PASOS_LECTURA };

export const recorridoLectura = crearRecorrido("lectura", PASOS_LECTURA);

/** El atributo que marca un elemento como parada de la guía: `{...ancla("estado")}`. */
export const ancla = (clave) => recorridoLectura.ancla(clave);
