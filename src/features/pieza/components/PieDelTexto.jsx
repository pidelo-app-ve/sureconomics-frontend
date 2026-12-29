import PropTypes from "prop-types";
import { RecuadroDeAutores } from "../../autores";
import { PieceTags } from "./PieceTags";

/** Lo que cierra la noticia, justo al acabar el texto: quién la firma y de qué trata. */
export const PieDelTexto = ({ pieza }) => (
  <>
    <RecuadroDeAutores autores={pieza.autores} />
    {pieza.temas.length || pieza.geos.length ? (
      <PieceTags temas={pieza.temas} geos={pieza.geos} temaSlugs={pieza.temaSlugs} />
    ) : null}
  </>
);

PieDelTexto.propTypes = {
  pieza: PropTypes.shape({
    autores: PropTypes.array.isRequired,
    temas: PropTypes.array,
    geos: PropTypes.array,
    temaSlugs: PropTypes.array,
  }).isRequired,
};
