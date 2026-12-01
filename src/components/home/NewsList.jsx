import PropTypes from "prop-types";
import { Enlace } from "../Enlace";
import { CardMedia } from "./CardMedia";
import { MediaDeTarjeta } from "../../features/video";
import { geoPrincipal, temaPrincipal } from "../../lib/contentFilter";
import { rutaDePieza } from "../../lib/pieza";
import { conAnuncio } from "./conAnuncio";
import { EspacioPublicitario, useHayAnuncio } from "../../features/publicidad";
import { listaDePiezas } from "./piezaShape";
import { TituloDePieza } from "../../ui/TituloDePieza";

/**
 * Noticias: image cards, like every other format now.
 *
 * This was a dense text list -- place, headline, date -- and that was deliberate:
 * at the stated volume of some 350 notes a month a photograph per note is real
 * work, and a wire list scans faster than a grid. Asking for cards everywhere is
 * an editorial call and it was made.
 *
 * What survives from the old reasoning is the part that still bites: most notes
 * will arrive without a picture for a while, so the card has to look finished
 * without one. That is what `CardMedia` is for.
 *
 * The grid and card classes are the ones the artículo grid already uses. Sharing
 * them rather than cloning the rules is the point; the name reads as
 * article-specific and no longer is.
 */
export const NewsList = ({ items, espacioDeAnuncio }) => {
  // Se pregunta **antes** de montar la rejilla: el anuncio le quita el sitio a
  // una pieza, así que si no hay campaña que encaje la rejilla tiene que saberlo
  // para no descontarla igual y quedarse corta.
  const hay = useHayAnuncio(espacioDeAnuncio, "tarjeta");
  const anuncio = hay ? (
    <EspacioPublicitario espacio={espacioDeAnuncio} variante="tarjeta" />
  ) : null;

  return (
  <div className="se-artgrid">
    {/* El anuncio no va al final sino intercalado en el centro de la rejilla: al
        final de tres columnas significa «pegado al borde derecho», y ahí se lee
        como algo que sobró. Ver `conAnuncio`. Si no hay campaña que encaje no
        pinta nada y la fila se cierra sola. */}
    {conAnuncio(
      items.map((n) => (
        <article key={n.id} className="se-artcard">
          <MediaDeTarjeta pieza={n} className="se-artcard__media" enlace={{ "aria-label": n.titulo }}>
            {/* The body leads with the place, so the field carries the topic --
                the one card whose copy is sparse enough to want it. */}
            <CardMedia pieza={n} etiqueta={temaPrincipal(n)} />
          </MediaDeTarjeta>
          <div className="se-artcard__body">
            {/* The place leads a note, the way the old list had it in the left
                column: for this outlet "where" is the first thing a reader sorts by. */}
            <span className="se-meta se-meta--category">{geoPrincipal(n)}</span>
            <h3 className="se-artcard__title">
              <Enlace to={rutaDePieza(n)}><TituloDePieza pieza={n} /></Enlace>
            </h3>
            {n.resumen ? <p className="se-artcard__summary">{n.resumen}</p> : null}
            <div className="se-artcard__foot">
              <span className="se-artcard__by">{n.fecha}</span>
            </div>
          </div>
        </article>
      )),
      anuncio,
    )}
    </div>
  );
};

NewsList.propTypes = {
  /** La clave del hueco. La rejilla monta el anuncio ella misma: necesita saber si
      lo habra antes de decidir cuantas piezas caben. */
  espacioDeAnuncio: PropTypes.string,
  items: listaDePiezas({
    resumen: PropTypes.string,
    imagenUrl: PropTypes.string,
  }),
};
