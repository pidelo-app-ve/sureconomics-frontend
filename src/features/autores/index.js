/**
 * El equipo y quién firma (`app/domains/autores` en el backend): el recuadro del autor en
 * cada noticia y las piezas con que se arman la mancheta de «Quiénes somos» y la página de
 * cada uno. Esas dos vistas están en `src/components/institutional`: por esta puerta pasa la
 * noticia, y lo que se exporte aquí se baja con ella.
 *
 * **Esta es la puerta del sitio.** La del panel («Equipo y autores» y la firma del editor de
 * piezas) es `admin/index.js`. Lo que se dice de una ficha (cargo, biografía, título de su
 * página) está en `src/lib/autores.js`, que cargan también las funciones de Vercel.
 */
export { LoUltimo } from "./components/LoUltimo";
export { NombreDeAutor } from "./components/NombreDeAutor";
export { RecuadroDeAutores } from "./components/RecuadroDeAutores";
export { RetratoDeAutor } from "./components/RetratoDeAutor";
export { useEquipo } from "./useEquipo";
