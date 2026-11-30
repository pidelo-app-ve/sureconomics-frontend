/**
 * La portada (`/` y `/en`): la primera plana, las secciones de cada formato con su
 * «Cargar más», el buscador que abre la lupa y los bloques de abajo (el boletín, la
 * pausa, el contacto comercial y las aliadas).
 *
 * **Esta es la puerta del sitio.** Lo que el resto del sitio usa de la portada se importa
 * de aquí (`import { Home } from "./features/portada"`), nunca de los archivos de dentro:
 * así lo de dentro puede cambiar de sitio sin tocar a nadie. Lo vigila
 * `src/arquitectura.test.mjs`. Sale solo lo que alguien usa:
 * - `Home`: la página. `routes.jsx` la importa sin `lazy`, a propósito: es la página que
 *   más se abre y la que pinta el LCP, y esperar a un segundo archivo lo retrasaría.
 * - `elegirApertura` y `precargarApertura`: `hooks/usePieces.js` (compartido con los
 *   listados) elige la apertura y pide su foto en cuanto llega la primera página.
 *
 * Lo que hay dentro:
 * - `Home.jsx`: la página. Lo que decide sin pintar (qué pieza va en cada sitio y en qué
 *   tanda) está en `utils.js`, con su prueba al lado.
 * - `useFondoQueCambia.js`: el papel de la página, que cambia de tono según la sección que
 *   cruza el centro de la pantalla.
 * - `components/`: la primera plana (`PrimeraPlana.jsx`, con su hoja, y su lugar y fecha,
 *   `LugarYFecha.jsx`), las noticias densas con su carril, la pausa (`PausaPortada.jsx`),
 *   el contacto comercial (con su hoja) y las aliadas (`PartnersLogoCloud.jsx`).
 *
 * Lo que **no** está aquí, a propósito:
 * - Las tarjetas y rejillas de cada formato, el buscador (`ContentExplorer`) y la cinta de
 *   mercado siguen en `components/home`: los usan también los listados y la cabecera.
 *   Ese índice reexporta además la primera plana, la pausa y las noticias densas: es una
 *   fachada (ver `FACHADAS` en `src/arquitectura.test.mjs`), porque `pages/Layout.jsx`
 *   trae la cinta por él y así entran sus hojas en su sitio del CSS de entrada.
 * - `lib/apertura.js`: qué pieza abre la portada y qué foto se precarga. Lo comparten la
 *   página y `api/portada.js` (el HTML de `/`), que corre en Node sin Vite.
 * - La caché de la primera página (un minuto, en el módulo) vive en `hooks/usePieces.js`.
 * - «Lo más leído» (`ui/MasLeido.jsx`): lo usan también la pieza y «Última hora».
 */

export { Home } from "./Home";
export { elegirApertura, precargarApertura } from "./components/PrimeraPlana";
