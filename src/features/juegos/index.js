/**
 * Los juegos del sitio: lo de SurEconomics alrededor de cada juego. Puerta del sitio: lo
 * único que el resto importa de aquí.
 *
 * Lo que sale por la puerta son las tarjetas que llevan a los juegos (`TarjetaPausa.jsx`):
 * el banner de la portada (`BannerDeJuegos`, en `PausaPortada`) y la invitación del final
 * de cada pieza (`InvitacionPausa`). Son ligeras a propósito y viajan en el paquete
 * principal; por eso la puerta no exporta nada más: lo que exportara, viajaría con ellas.
 *
 * Dentro (no sale por la puerta):
 * - las páginas `/juegos` (`Juegos.jsx`), `/pausa` (`Pausa.jsx`) y `/clave` (`Clave.jsx`),
 *   con su hoja común `pausa.css`; las carga `routes.jsx` con `import()`;
 * - `/el-analista` (`ElAnalista.jsx`, en pausa desde el 19-oct-2026: la ruta redirige a
 *   `/juegos`), con su puente con la cuenta (`puenteDelAnalista.js`), su hoja
 *   (`elAnalista.css`) y lo que pide al servidor (`api.js`);
 * - el panel, en `admin/`: el catálogo de La Clave (`AdminJuegoPalabras.jsx`, `api.js`) y
 *   el ranking de El Analista (`AdminAnalista.jsx`, `apiDelAnalista.js`). Sus guías siguen
 *   en `lib/guias/` (`guiaLaClave.js` y `guiaAnalista.js`).
 *
 * Los juegos en sí (el bucle y su pantalla) viven aparte, en `src/juegos/`: la guacamaya,
 * La Clave (con lo que pide al servidor, `juegos/clave/api.js`) y El Analista, que se
 * trae tal cual de su repositorio (`npm run traer-analista`). Ver `ESTRUCTURA.md`.
 */
export { BannerDeJuegos, InvitacionPausa, TarjetaPausa } from "./TarjetaPausa";
