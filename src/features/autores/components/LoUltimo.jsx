import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { piezasFromApi, rutaDePieza } from "../../../lib/pieza";
import { TituloDePieza } from "../../../ui/TituloDePieza";
import "../autores.css";

/** Lo más reciente de quien firma: el titular y su fecha. Es lo que dice de qué sabe. */
export const LoUltimo = ({ rotulo, filas }) => {
  const piezas = piezasFromApi(filas);
  if (!piezas.length) return null;
  return (
    <div className="se-ultimo">
      <p className="se-ultimo__rotulo">{rotulo}</p>
      <ul className="se-ultimo__lista">
        {piezas.map((p) => (
          <li key={p.slug}>
            <Enlace className="se-ultimo__titular" to={rutaDePieza(p)}>
              <TituloDePieza pieza={p} />
            </Enlace>
            <time className="se-ultimo__fecha" dateTime={p.fechaIso ?? undefined}>
              {p.fecha}
            </time>
          </li>
        ))}
      </ul>
    </div>
  );
};

LoUltimo.propTypes = {
  rotulo: PropTypes.string.isRequired,
  /** Como las da el servidor (`ultimas` de una firma, `ultima` del equipo). */
  filas: PropTypes.arrayOf(PropTypes.object).isRequired,
};
