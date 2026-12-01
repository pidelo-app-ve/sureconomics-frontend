/**
 * La guía del «Estudio de Instagram» (`features/estudio/admin/EstudioInstagram.jsx`).
 * Anclajes: `[data-tour-estudio="…"]`. Sus pasos viven con la página, en
 * `features/estudio/guia.js`; aquí se arma la guía con ellos.
 */
import { crearRecorrido } from "../recorridoVista.js";
import { PASOS_ESTUDIO } from "../../features/estudio/guia.js";

export { PASOS_ESTUDIO };

export const recorridoEstudio = crearRecorrido("estudio", PASOS_ESTUDIO);
