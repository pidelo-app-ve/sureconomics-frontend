/**
 * Las tarjetas y rejillas de cada formato y la cinta de mercado: las usan la portada,
 * los listados (`/articulos`, `/explorar`) y la cabecera (`pages/Layout.jsx`, la cinta).
 * Lo que solo usa la portada (la primera plana, la pausa, las noticias densas) vive en
 * `features/portada`, y «Lo más leído», en `ui/MasLeido.jsx`.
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
