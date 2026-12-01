import PropTypes from "prop-types";
import { ETIQUETAS, contarPalabras } from "../utils";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

const Contador = ({ n, min, max }) => {
  const fuera = n < min || n > max;
  return (
    <span className={`se-estudio-contador${fuera ? " is-fuera" : ""}`}>
      {n} {n === 1 ? "palabra" : "palabras"} (de {min} a {max})
    </span>
  );
};

Contador.propTypes = { n: PropTypes.number.isRequired, min: PropTypes.number.isRequired, max: PropTypes.number.isRequired };

/**
 * Los titulares: las opciones (de la IA o la de la pieza), el titular y la bajada que van
 * al post (editables), la etiqueta y el texto de la publicación con su nota editorial.
 */
export const Textos = ({ textos, iaDisponible, motivoSinIa, proponiendo, onProponer, onElegir, onCambiar, copyFinal }) => (
  <>
    <section className="se-estudio-bloque" aria-labelledby="estudio-textos-titulo" {...ancla("textos")}>
      <div className="se-estudio-bloque__cabeza">
        <h2 id="estudio-textos-titulo" className="se-heading-card">
          2. Titular y bajada
        </h2>
        <button type="button" className="se-btn se-btn--primary se-btn--small" disabled={!iaDisponible || proponiendo} onClick={onProponer}>
          {proponiendo ? "Pensando…" : textos.conIa ? "Otras opciones" : "Proponer con IA"}
        </button>
      </div>
      {!iaDisponible && motivoSinIa ? <p className="se-admin-meta-hint">{motivoSinIa}</p> : null}
      {textos.avisos.map((a) => (
        <p key={a} className="se-estudio-aviso" role="status">
          {a}
        </p>
      ))}
      <fieldset className="se-estudio-opciones">
        <legend className="se-form-label">{textos.conIa ? "Opciones de la IA (revisadas)" : "Opción de la pieza"}</legend>
        {textos.opciones.map((o, i) => (
          <label key={`${i}-${o.titular}`} className={`se-estudio-opcion${textos.elegida === i ? " is-elegida" : ""}`}>
            <input type="radio" name="estudio-opcion" checked={textos.elegida === i} onChange={() => onElegir(i)} />
            <span>
              <strong>{o.titular}</strong>
              <span className="se-admin-meta-hint">{o.bajada}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="se-form-field">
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
    </section>
    <section className="se-estudio-bloque" aria-labelledby="estudio-copy-titulo" {...ancla("copy")}>
      <h2 id="estudio-copy-titulo" className="se-heading-card">
        3. Texto de la publicación
      </h2>
      <label className="se-form-field">
        <span className="se-form-label">Copy (se puede editar)</span>
        <textarea className="se-form-control se-estudio-copy" rows={10} value={textos.copy} onChange={(e) => onCambiar("copy", e.target.value)} />
      </label>
      {copyFinal !== textos.copy ? (
        <p className="se-admin-meta-hint">Como la imagen es de la IA, al copiar se añade al final «Imagen generada con IA.».</p>
      ) : null}
      {textos.nota ? (
        <aside className="se-estudio-nota" aria-label="Nota editorial">
          <strong>Nota editorial (no se copia):</strong> {textos.nota}
        </aside>
      ) : null}
    </section>
  </>
);

Textos.propTypes = {
  textos: PropTypes.shape({
    opciones: PropTypes.arrayOf(PropTypes.shape({ titular: PropTypes.string, bajada: PropTypes.string })).isRequired,
    elegida: PropTypes.number.isRequired,
    titular: PropTypes.string.isRequired,
    bajada: PropTypes.string.isRequired,
    etiqueta: PropTypes.string.isRequired,
    copy: PropTypes.string.isRequired,
    nota: PropTypes.string.isRequired,
    avisos: PropTypes.arrayOf(PropTypes.string).isRequired,
    conIa: PropTypes.bool.isRequired,
  }).isRequired,
  iaDisponible: PropTypes.bool.isRequired,
  motivoSinIa: PropTypes.string,
  proponiendo: PropTypes.bool.isRequired,
  onProponer: PropTypes.func.isRequired,
  onElegir: PropTypes.func.isRequired,
  onCambiar: PropTypes.func.isRequired,
  copyFinal: PropTypes.string.isRequired,
};

Textos.defaultProps = { motivoSinIa: null };
