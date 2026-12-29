import PropTypes from "prop-types";
import { CargarMas } from "../comun/CargarMas";
import { Enlace } from "../Enlace";
import { usePiezasDeAutor } from "../../hooks/usePiezasDeAutor";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { fotoDeObra } from "../../lib/fotoDePieza";
import { piezasFromApi, rutaDePieza } from "../../lib/pieza";
import { TituloDePieza } from "../../ui/TituloDePieza";

/** Una pieza suya: la foto y el titular, y debajo el lugar y la fecha. El enlace cubre la tarjeta. */
const Fila = ({ pieza, principal }) => (
  <li className={`se-obra__fila${principal ? " se-obra__fila--principal" : ""}`}>
    <div className="se-obra__texto">
      <h3 className="se-obra__titular">
        <Enlace to={rutaDePieza(pieza)}>
          <TituloDePieza pieza={pieza} />
        </Enlace>
      </h3>
      {principal && pieza.resumen ? <p className="se-obra__resumen">{pieza.resumen}</p> : null}
      <p className="se-obra__meta">
        {pieza.geos[0] ? <span>{pieza.geos[0]}</span> : null}
        <time dateTime={pieza.fechaIso ?? undefined}>{pieza.fecha}</time>
      </p>
    </div>
    {pieza.imagenUrl ? (
      // Sin texto alternativo: el titular de al lado ya dice qué es.
      <img
        className="se-obra__foto"
        {...fotoDeObra(pieza.imagenUrl, pieza.imagenAnchoOriginal, pieza.imagenAltoOriginal, principal)}
        loading={principal ? undefined : "lazy"}
        style={pieza.imagenFoco ? { objectPosition: pieza.imagenFoco } : undefined}
        alt=""
      />
    ) : null}
  </li>
);

Fila.propTypes = { pieza: PropTypes.object.isRequired, principal: PropTypes.bool };
Fila.defaultProps = { principal: false };

/** Lo que ha publicado: lo último en grande, con su resumen, y el resto en tarjetas. */
export const ObraDeAutor = ({ autor }) => {
  const { t } = useIdioma();
  const { filas, hayMas, cargarMas } = usePiezasDeAutor(autor.slug, autor.piezas);
  const piezas = filas ? piezasFromApi(filas) : null;
  return (
    <section className="se-obra" aria-labelledby="autor-piezas">
      <h2 id="autor-piezas" className="se-obra__rotulo">
        {t("paginas.autor.piezas")}
        {autor.piezas ? <span className="se-obra__cuantas"> {autor.piezas}</span> : null}
      </h2>
      {piezas?.length ? (
        <ul className="se-obra__lista">
          {piezas.map((p, i) => (
            <Fila key={p.slug} pieza={p} principal={i === 0} />
          ))}
        </ul>
      ) : (
        <p className="se-obra__vacio" aria-busy={piezas === null}>
          {piezas ? t("paginas.autor.sinPiezas") : null}
        </p>
      )}
      {hayMas ? <CargarMas mostradas={piezas.length} total={autor.piezas} onCargar={cargarMas} /> : null}
    </section>
  );
};

ObraDeAutor.propTypes = {
  autor: PropTypes.shape({ slug: PropTypes.string.isRequired, piezas: PropTypes.number }).isRequired,
};
