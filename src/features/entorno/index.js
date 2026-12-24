/**
 * **La puerta del sitio** del Termómetro de Venezuela: el módulo de la portada.
 *
 * Las páginas (`pages/`) no salen por aquí: `routes.jsx` las carga aparte, con su `lazy`, y
 * lo mismo las del panel (`admin/`). Quien no las abre no las descarga.
 *
 * Lo que hay dentro: `frases.js` (lo que dice y sus direcciones; lo usa también
 * `api/termometro.js`), `curva.js` (la geometría de las curvas, compartida con el panel),
 * `api.js` y `usePagina.js` (los datos), `components/`, `pages/` y `admin/`.
 */
export { TermometroEnPortada } from "./components/TermometroEnPortada";
