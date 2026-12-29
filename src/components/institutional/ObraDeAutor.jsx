import PropTypes from "prop-types";
import { CargarMas } from "../comun/CargarMas";
import { Enlace } from "../Enlace";
import { usePiezasDeAutor } from "../../hooks/usePiezasDeAutor";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { fotoDePortada } from "../../lib/fotoDePieza";
import { piezasFromApi, rutaDePieza } from "../../lib/pieza";
import { TituloDePieza } from "../../ui/TituloDePieza";

/** La fecha y el lugar, delante del titular: es una hoja de servicio, se lee por fechas. */
const Fila = ({ pieza, principal }) => (
  <li className={`se-obra__fila${principal ? " se-obra__fila--principal" : ""}`}>
    <p className="se-obra__meta">
      <time dateTime={pieza.fechaIso ?? undefined}>{pieza.fecha}</time>
      {pieza.geos[0] ? <span>{pieza.geos[0]}</span> : null}
    </p>
    <div className="se-obra__texto">
      <h3 className="se-obra__titular">
        <Enlace to={rutaDePieza(pieza)}>
          <TituloDePieza pieza={pieza} />
        </Enlace>
      </h3>
      {principal && pieza.resumen ? <p className="se-obra__resumen">{pieza.resumen}</p> : null}
    </div>
    {principal && pieza.imagenUrl ? (
      // Sin enlace ni texto alternativo: el titular de al lado ya lleva a la pieza.
      <img
        className="se-obra__foto"
        {...fotoDePortada(pieza.imagenUrl, pieza.imagenAnchoOriginal, pieza.imagenAltoOriginal)}
        style={pieza.imagenFoco ? { objectPosition: pieza.imagenFoco } : undefined}
        alt=""
      />
    ) : null}
  </li>
);

Fila.propTypes = { pieza: PropTypes.object.isRequired, principal: PropTypes.bool };
Fila.defaultProps = { principal: false };

/** Lo que ha publicado: lo último, con su foto y su resumen, y el resto por fecha. */
export const ObraDeAutor = ({ autor }) => {
  const { t } = useIdioma();
  const { filas, hayMas, cargarMas } = usePiezasDeAutor(autor.slug, autor.piezas);
  const piezas = filas ? piezasFromApi(filas) : null;
  return (
    <section className="se-obra" aria-labelledby="autor-piezas">
      <h2 id="autor-piezas" className="se-obra__rotulo">
        {t("paginas.autor.piezas")}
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
