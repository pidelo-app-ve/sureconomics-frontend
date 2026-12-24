/**
 * **La puerta del sitio** del Termómetro de Venezuela: lo que sale fuera de `/termometro`.
 *
 * - `TermometroEnCabecera`, el dibujo con el número en la cabecera de todas las páginas;
 * - `FranjaDelTermometro`, junto a la fecha de la portada, y `TermometroEnPortada`, su
 *   módulo más abajo.
 *
 * Las páginas (`pages/`) no salen por aquí: `routes.jsx` las carga aparte, con su `lazy`, y
 * lo mismo las del panel (`admin/`). Quien no las abre no las descarga. Por eso estas piezas
 * usan `basico.js` y no `frases.js`.
 *
 * Lo que hay dentro: `basico.js` (la dirección y las cifras), `frases.js` (lo que dice; lo
 * usa también `api/termometro.js`), `curva.js` (la geometría de las curvas, compartida con
 * el panel), `api.js`, `usePagina.js` y `resumenDePortada.js` (los datos), `components/`,
 * `pages/` y `admin/`.
 */
export { FranjaDelTermometro } from "./components/FranjaDelTermometro";
export { TermometroEnCabecera } from "./components/TermometroEnCabecera";
export { TermometroEnPortada } from "./components/TermometroEnPortada";
