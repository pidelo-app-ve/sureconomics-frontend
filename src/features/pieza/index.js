/**
 * La página de una pieza (noticia, artículo, editorial, entrevista, informe o podcast):
 * `/<formato>/<slug>`, una sola página para los seis, y la vieja `/articulo/<slug>`, que
 * lleva a donde está ahora.
 *
 * **Esta es la puerta del sitio.** Lo que el resto del sitio usa de la pieza se importa de
 * aquí (`import { Pieza } from "./features/pieza"`), nunca de los archivos de dentro: así
 * lo de dentro puede cambiar de sitio sin tocar a nadie. Lo vigila
 * `src/arquitectura.test.mjs`. Sale solo lo que alguien usa:
 * - `Pieza`: la página. `routes.jsx` la importa sin `lazy`, a propósito: quien llega de
 *   Google o de una red social entra por aquí, y su foto es el LCP.
 * - `Media` y `PieceBody`: la cabecera y el cuerpo, que el panel reutiliza en la vista
 *   previa del editor (`components/admin/VistaPreviaDePieza.jsx`, en su propio trozo).
 *
 * Lo que hay dentro:
 * - `Pieza.jsx`: la página. Lo que decide sin pintar (de dónde sale la pieza, el estado
 *   tras pedirla, los minutos de lectura, el título y las señales para Google) está en
 *   `utils.js`, con su prueba al lado.
 * - `PiezaRedirect.jsx`: `/articulo/<slug>`, las direcciones de antes del rediseño. La
 *   carga `routes.jsx` con `import()`; no sale por aquí.
 * - `api.js`: el archivo de un informe (`fetchPieceDocument`), que el servidor da solo a
 *   quien puede. `apiDeComentarios.js`: los comentarios de la pieza. Van aparte para que
 *   el paquete de entrada no cambie de orden (cada uno entra con quien lo usa).
 * - `components/`: el cuerpo (`PieceBody.jsx`, con la imagen de reserva,
 *   `PlaceholderImage.jsx`), los temas, los comentarios (la lista y el formulario, que se
 *   descarga al abrirlo), las relacionadas, «Siguiente lectura», «Guardar»
 *   (`BotonDeMarcador.jsx`), los estados sin pieza (cargando, no existe, error) y La Clave
 *   de la pieza (con su hoja; el juego se descarga al abrirlo).
 *
 * Lo que **no** está aquí, a propósito:
 * - La firma (`ui/PieceByline.jsx`) y «Lo más leído» (`ui/MasLeido.jsx`): los usan
 *   también la portada y el panel, o «Última hora».
 * - `lib/pieza.js`: cómo llega una pieza de la API y su dirección. Lo usan casi todas las
 *   páginas y `api/pieza.js` (el HTML para buscadores y redes).
 */

export { Pieza } from "./Pieza";
export { Media, PieceBody } from "./components/PieceBody";
