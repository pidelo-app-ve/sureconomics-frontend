/**
 * Las tarjetas y rejillas de cada formato y la cinta de mercado: las usan la portada,
 * los listados (`/articulos`, `/explorar`) y la cabecera (`pages/Layout.jsx`, la cinta).
 *
 * **Además es una fachada** (ver `FACHADAS` en `src/arquitectura.test.mjs`): reexporta
 * la primera plana, la pausa y las noticias densas, que viven en `features/portada`.
 * Nadie las importa de aquí; están por el orden. `pages/Layout.jsx` trae la cinta por
 * este índice, antes que la portada, y con él entraban la primera plana y sus hojas
 * (`primeraPlana.css` y, por ella, las de monedas y titulares) en su sitio del CSS de
 * entrada. Sin estas tres líneas entrarían más tarde, detrás de otras de la entrada, y
 * en un empate de especificidad ganaría otra regla: el `dist/` dejaría de salir igual.
 * La quita quien traiga la cinta a `Layout` por su archivo y compruebe que el CSS de
 * entrada no cambia (o lo acepte a propósito).
 */
export { MarketTicker } from "./MarketTicker";
// `ContentExplorer` no va aquí: la portada lo baja aparte (`cargarBuscador`, en `features/portada/Home.jsx`).
export { FormatSection } from "./FormatSection";
export { CardMedia } from "./CardMedia";
export { SelloEducativo } from "./SelloEducativo";
export { NewsList } from "./NewsList";
export { ArticleCardGrid } from "./ArticleCardGrid";
export { EditorialList } from "./EditorialList";
export { InterviewGrid } from "./InterviewGrid";
export { ReportGrid } from "./ReportGrid";
export { PodcastGrid } from "./PodcastGrid";
// La fachada: lo de la portada, en el sitio de siempre del orden (ver arriba).
export { PrimeraPlana } from "../../features/portada/components/PrimeraPlana";
export { PausaPortada } from "../../features/portada/components/PausaPortada";
export { NoticiasDensas } from "../../features/portada/components/NoticiasDensas";
// «Lo más leído» vive en `ui/` (portada, pieza y «Última hora»); sigue aquí por el orden.
export { MasLeido, MINIMO_MAS_LEIDAS } from "../../ui/MasLeido";
