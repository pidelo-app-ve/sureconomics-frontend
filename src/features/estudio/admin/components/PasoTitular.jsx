import PropTypes from "prop-types";
import { ETIQUETAS, contarPalabras } from "../utils";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";
import { Paso } from "./Paso";

const { ancla } = recorridoEstudio;

const Contador = ({ n, min, max }) => (
  <span className={`se-estudio-contador${n < min || n > max ? " is-fuera" : ""}`}>
    {n} {n === 1 ? "palabra" : "palabras"} · de {min} a {max}
  </span>
);

Contador.propTypes = { n: PropTypes.number.isRequired, min: PropTypes.number.isRequired, max: PropTypes.number.isRequired };

/**
 * Paso 2: el titular. Las opciones (de la IA, ya revisadas, o la de la pieza) en una lista
 * compacta; la elegida pasa a los campos de abajo, que se pueden reescribir.
 */
export const PasoTitular = ({ textos, iaDisponible, motivoSinIa, proponiendo, onProponer, onElegir, onCambiar }) => (
  <Paso
    n={2}
    id="estudio-paso-titular"
    titulo="Titular"
    accion={
      <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={!iaDisponible || proponiendo} onClick={onProponer}>
        {proponiendo ? "Pensando…" : textos.conIa ? "Otras opciones" : "Proponer con IA"}
      </button>
    }
    {...ancla("textos")}
  >
    {!iaDisponible && motivoSinIa ? <p className="se-estudio-nota-chica">{motivoSinIa}</p> : null}
    {textos.avisos.map((a) => (
      <p key={a} className="se-estudio-aviso" role="status">
        {a}
      </p>
    ))}
    <fieldset className="se-estudio-opciones">
      <legend className="se-sr-only">{textos.conIa ? "Opciones de la IA, ya revisadas" : "Titular de la pieza"}</legend>
      {textos.opciones.map((o, i) => (
        <label key={`${i}-${o.titular}`} className={`se-estudio-opcion${textos.elegida === i ? " is-elegida" : ""}`}>
          <input type="radio" name="estudio-opcion" checked={textos.elegida === i} onChange={() => onElegir(i)} />
          <span>
            <strong>{o.titular}</strong>
            {o.bajada ? <small>{o.bajada}</small> : null}
          </span>
        </label>
      ))}
    </fieldset>
    <div className="se-estudio-campos">
      <label className="se-form-field se-estudio-campos__titular">
        <span className="se-form-label">Titular del post</span>
        <textarea className="se-form-control" rows={2} value={textos.titular} onChange={(e) => onCambiar("titular", e.target.value)} />
        <Contador n={contarPalabras(textos.titular)} min={7} max={14} />
      </label>
      <label className="se-form-field">
        <span className="se-form-label">Bajada</span>
        <textarea className="se-form-control" rows={2} value={textos.bajada} onChange={(e) => onCambiar("bajada", e.target.value)} />
        <Contador n={contarPalabras(textos.bajada)} min={0} max={12} />
      </label>
      <label className="se-form-field">
        <span className="se-form-label">Etiqueta</span>
        <select className="se-form-control" value={ETIQUETAS.includes(textos.etiqueta) ? textos.etiqueta : ""} onChange={(e) => onCambiar("etiqueta", e.target.value)}>
          <option value="">Sin etiqueta</option>
          {ETIQUETAS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </label>
    </div>
  </Paso>
);

PasoTitular.propTypes = {
  textos: PropTypes.shape({
    opciones: PropTypes.arrayOf(PropTypes.shape({ titular: PropTypes.string, bajada: PropTypes.string })).isRequired,
    elegida: PropTypes.number.isRequired,
    titular: PropTypes.string.isRequired,
    bajada: PropTypes.string.isRequired,
    etiqueta: PropTypes.string.isRequired,
    avisos: PropTypes.arrayOf(PropTypes.string).isRequired,
    conIa: PropTypes.bool.isRequired,
  }).isRequired,
  iaDisponible: PropTypes.bool.isRequired,
  motivoSinIa: PropTypes.string,
  proponiendo: PropTypes.bool.isRequired,
  onProponer: PropTypes.func.isRequired,
  onElegir: PropTypes.func.isRequired,
  onCambiar: PropTypes.func.isRequired,
};

PasoTitular.defaultProps = { motivoSinIa: null };

/** Paso 4: el texto de la publicación, editable, y debajo la nota editorial (que no se copia). */
export const PasoTexto = ({ copy, copyFinal, nota, onCambiar }) => (
  <Paso n={4} id="estudio-paso-texto" titulo="Texto de la publicación" {...ancla("copy")}>
    <label className="se-form-field">
      <span className="se-sr-only">Texto de la publicación</span>
      <textarea className="se-form-control se-estudio-copy" rows={11} value={copy} onChange={(e) => onCambiar("copy", e.target.value)} />
    </label>
    {copyFinal !== copy ? <p className="se-estudio-nota-chica">La imagen es de la IA: al copiar se añade al final «Imagen generada con IA.».</p> : null}
    {nota ? (
      <aside className="se-estudio-aviso" aria-label="Nota editorial">
        <strong>Nota editorial (no se copia):</strong> {nota}
      </aside>
    ) : null}
  </Paso>
);

PasoTexto.propTypes = {
  copy: PropTypes.string.isRequired,
  copyFinal: PropTypes.string.isRequired,
  nota: PropTypes.string.isRequired,
  onCambiar: PropTypes.func.isRequired,
};
