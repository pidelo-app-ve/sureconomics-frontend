import PropTypes from "prop-types";
import { Enlace } from "../Enlace";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { CardMedia } from "./CardMedia";
import { MediaDeTarjeta } from "../../features/video";
import { geoPrincipal, temaPrincipal } from "../../lib/contentFilter";
import { rutaDePieza } from "../../lib/pieza";
import { listaDePiezas } from "./piezaShape";
import { TituloDePieza } from "../../ui/TituloDePieza";
import { Recorte, Recortes } from "../comun/Recorte";

/**
 * Informes: presented as documents, with the producing unit credited.
 *
 * The card says the download asks for registration, but the report's own page is
 * public and complete -- what's gated is the file, not the page.
 *
 * The image area was added when the site moved to cards everywhere. It keeps this
 * card's own footer, which carries the unit: a report is credited to a desk of the
 * group rather than to a person, and that is the one thing its card must say.
 */
export const ReportGrid = ({ items }) => {
  const { t } = useIdioma();
  return (
  <Recortes className="se-docgrid">
    {items.map((r, i) => (
      // La previsualización siempre: la portada del informe o, si no tiene, el color
      // de su tema. La redacción la quiere aunque no haya foto.
      <Recorte key={r.id} indice={i}>
      <article className="se-doccard">
        <MediaDeTarjeta pieza={r} className="se-doccard__media" enlace={{ "aria-label": r.titulo }}>
          <CardMedia pieza={r} />
        </MediaDeTarjeta>
        <div className="se-doccard__body">
          {/* Las insignias dicen lo que el lector se lleva: el PDF (con sus páginas) y si
              pide registro. Solo lo que es verdad de esa pieza. */}
          <p className="se-doccard__insignias">
            {r.tieneDocumento ? (
              <span className="se-insignia se-insignia--pdf">
                {r.paginas ? t("portada.informes.pdfPaginas", { n: r.paginas }) : t("portada.informes.pdf")}
              </span>
            ) : null}
            {r.tieneDocumento && !r.documentoAbierto ? (
              <span className="se-insignia">{t("portada.informes.exclusivo")}</span>
            ) : null}
          </p>
          <h3 className="se-doccard__title">
            <Enlace to={rutaDePieza(r)}><TituloDePieza pieza={r} /></Enlace>
          </h3>
          <p className="se-doccard__summary">{r.resumen}</p>
          <div className="se-doccard__foot">
            <span className="se-tagpill">{temaPrincipal(r)}</span>
            <span className="se-tagpill">{geoPrincipal(r)}</span>
            <span className="se-doccard__unit">{t("portada.informes.investigacionDe", { unidad: r.unidad })}</span>
          </div>
        </div>
      </article>
      </Recorte>
    ))}
  </Recortes>
  );
};

ReportGrid.propTypes = {
  items: listaDePiezas({
    unidad: PropTypes.string.isRequired,
    resumen: PropTypes.string,
    tieneDocumento: PropTypes.bool,
    documentoAbierto: PropTypes.bool,
    paginas: PropTypes.number,
    imagenUrl: PropTypes.string,
  }),
};
