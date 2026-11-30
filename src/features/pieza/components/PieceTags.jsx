import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { conAncestros } from "../../../lib/contentFilter";
import { useTaxonomy } from "../../../hooks/useTaxonomy";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { BotonDeSeguirTema } from "../../../components/content/BotonDeSeguirTema";

/**
 * The piece's own topic and place tags, as links into the explorer.
 *
 * The brief calls these the reader's side doors, and the reasoning is worth
 * keeping in view: most readers arrive from a search or a shared link onto a
 * single note, never passing through the homepage. Without these the piece is a
 * dead end.
 *
 * Every tag is shown here — a listing card only has room for the principal one.
 *
 * Places are shown with their ancestors: a piece tagged Venezuela reads
 * "Venezuela · Andina · Las Américas". Those are derived from the tree, not stored
 * on the piece — the filter already treats them as included, so writing them in
 * would be the same fact twice and would spend the piece's limited tag slots.
 *
 * Cada tema lleva al lado su «Seguir» (`BotonDeSeguirTema`): con cuenta, lo nuevo de
 * ese tema entra en «Mis temas». `temaSlugs` va en el mismo orden que `temas`.
 */
export const PieceTags = ({ temas, geos, temaSlugs = [] }) => {
  const { t } = useIdioma();
  const { geoTop, ancestros } = useTaxonomy();
  const lugares = conAncestros(geos, { geoTop, ancestros });

  return (
    <div className="se-piece__tags">
      <span className="se-piece__tags-label">{t("piezas.etiquetas.seguirLeyendo")}</span>
      <div className="se-piece__tags-list">
        {temas.map((tema, i) => (
          <span key={`t-${tema}`} className="se-piece__tag-con-seguir">
            <Enlace to={`/explorar?tema=${encodeURIComponent(tema)}`} className="se-piece__tag">
              {tema}
            </Enlace>
            {temaSlugs[i] ? <BotonDeSeguirTema slug={temaSlugs[i]} nombre={tema} /> : null}
          </span>
        ))}
        {lugares.map(({ nombre, propio }) => (
          <Enlace
            key={`g-${nombre}`}
            to={`/explorar?donde=${encodeURIComponent(nombre)}`}
            className={`se-piece__tag se-piece__tag--geo${
              propio ? "" : " se-piece__tag--heredado"
            }`}
            title={propio ? undefined : t("piezas.etiquetas.incluyeTodo", { nombre })}
          >
            {nombre}
          </Enlace>
        ))}
      </div>
    </div>
  );
};

PieceTags.propTypes = {
  temas: PropTypes.arrayOf(PropTypes.string).isRequired,
  geos: PropTypes.arrayOf(PropTypes.string).isRequired,
  /** Los slugs de `temas`, en el mismo orden: son lo que se sigue. */
  temaSlugs: PropTypes.arrayOf(PropTypes.string),
};
