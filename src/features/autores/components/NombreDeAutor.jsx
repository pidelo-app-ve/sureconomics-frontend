import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { rutaDeAutor } from "../../../lib/autores";

/** El nombre de una persona, con el enlace a su página si la tiene (`.se-enlace-nombre`). */
export const NombreDeAutor = ({ autor, conPagina }) =>
  conPagina ?? autor.con_pagina ? (
    <Enlace className="se-enlace-nombre" to={rutaDeAutor(autor)} rel="author">
      {autor.nombre}
    </Enlace>
  ) : (
    autor.nombre
  );

NombreDeAutor.propTypes = {
  autor: PropTypes.shape({ slug: PropTypes.string, nombre: PropTypes.string.isRequired, con_pagina: PropTypes.bool }).isRequired,
  /** Para las fichas de una noticia, que tienen página siempre que tienen `slug`. */
  conPagina: PropTypes.bool,
};
