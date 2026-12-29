import { useState } from "react";
import PropTypes from "prop-types";
import { BRAND } from "../../../brand/publicBrandLogos";
import { LA_CASA, inicialesDe } from "../../../lib/autores";
import { fotoDeRetrato } from "../../../lib/fotoDePieza";
import "../autores.css";

/**
 * La cara de una ficha: su foto o, si es la casa, el isotipo. Sin foto no se pinta nada: el
 * nombre vale solo, y un hueco con iniciales pesaba más que él. Sí van las iniciales
 * (`conIniciales`) en el árbol del equipo, donde cada persona cuelga de su foto, y en el panel,
 * que es donde se ve a quién le falta.
 *
 * Siempre sin texto alternativo: el nombre va escrito al lado.
 */
export const RetratoDeAutor = ({ autor, ancho, alto, className, conIniciales }) => {
  // Lo que falló: primero una talla (se pide la original) y luego la original.
  const [falla, setFalla] = useState({ foto: null, original: false });
  const clase = `se-cara ${className}`.trim();
  const medida = { width: ancho, height: alto ?? ancho };
  const suFalla = falla.foto === autor.foto ? falla : null;
  if (autor.foto && !suFalla?.original) {
    const { src, srcSet, sizes } = suFalla ? { src: autor.foto } : fotoDeRetrato(autor.foto, autor.foto_ancho, medida.height);
    return (
      <img
        className={clase}
        src={src}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFalla({ foto: autor.foto, original: src === autor.foto })}
        {...medida}
      />
    );
  }
  if (autor.slug === LA_CASA) {
    return <img className={`${clase} se-cara--marca`} src={BRAND.isotipo} alt="" {...medida} />;
  }
  return conIniciales ? (
    <span className={`${clase} se-cara--iniciales`} aria-hidden="true">
      {inicialesDe(autor.nombre)}
    </span>
  ) : null;
};

RetratoDeAutor.propTypes = {
  autor: PropTypes.shape({
    slug: PropTypes.string,
    nombre: PropTypes.string,
    foto: PropTypes.string,
    foto_ancho: PropTypes.number,
  }).isRequired,
  ancho: PropTypes.number.isRequired,
  /** Sin él, cuadrada. */
  alto: PropTypes.number,
  className: PropTypes.string,
  conIniciales: PropTypes.bool,
};

RetratoDeAutor.defaultProps = { alto: null, className: "", conIniciales: false };
