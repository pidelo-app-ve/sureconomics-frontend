import { useRef } from "react";
import PropTypes from "prop-types";
import { RANGOS } from "../utils";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

const Deslizador = ({ etiqueta, valor, rango, onCambiar }) => (
  <label className="se-estudio-deslizador">
    <span className="se-form-label">
      {etiqueta}: <output>{valor}</output> px
    </span>
    <input type="range" min={rango[0]} max={rango[1]} step={1} value={valor} onChange={(e) => onCambiar(Number(e.target.value))} />
  </label>
);

Deslizador.propTypes = {
  etiqueta: PropTypes.string.isRequired,
  valor: PropTypes.number.isRequired,
  rango: PropTypes.arrayOf(PropTypes.number).isRequired,
  onCambiar: PropTypes.func.isRequired,
};

/**
 * Los tamaños del post (titular y bajada), la plantilla del equipo (guardar lo movido para
 * todos, o volver a ella) y el logo del equipo, que se sube una vez.
 */
export const AjustesDePlantilla = ({ plantilla, equipo, ocupada, onCambiar, onGuardar, onVolver, onSubirLogo, onQuitarLogo }) => {
  const archivo = useRef(null);
  const guardada = equipo?.guardada_por
    ? `Plantilla del equipo guardada por ${equipo.guardada_por} el ${new Date(equipo.guardada_en).toLocaleString("es-VE", { timeZone: "America/Caracas" })}.`
    : "El equipo aún no ha guardado su plantilla: se usa la de diseño.";
  return (
    <section className="se-estudio-bloque" aria-labelledby="estudio-ajustes-titulo" {...ancla("ajustes")}>
      <h2 id="estudio-ajustes-titulo" className="se-heading-card">
        Tamaños y plantilla
      </h2>
      <Deslizador etiqueta="Tamaño del titular" valor={plantilla.tamTitular} rango={RANGOS.tamTitular} onCambiar={(v) => onCambiar("tamTitular", v)} />
      <Deslizador etiqueta="Ancho del titular" valor={plantilla.anchoTitular} rango={RANGOS.anchoTitular} onCambiar={(v) => onCambiar("anchoTitular", v)} />
      <Deslizador etiqueta="Ancho de la bajada" valor={plantilla.anchoBajada} rango={RANGOS.anchoBajada} onCambiar={(v) => onCambiar("anchoBajada", v)} />
      <div className="se-estudio-botones">
        <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupada} onClick={onGuardar}>
          Guardar posición como plantilla
        </button>
        <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupada} onClick={onVolver}>
          Volver a la del equipo
        </button>
      </div>
      <p className="se-admin-meta-hint">{guardada} Al guardar, todo el equipo la usa en sus posts.</p>
      <div className="se-estudio-botones">
        <input
          ref={archivo}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) onSubirLogo(f);
          }}
        />
        <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupada} onClick={() => archivo.current?.click()}>
          {equipo?.logo ? "Cambiar el logo del equipo" : "Subir el logo del equipo"}
        </button>
        {equipo?.logo ? (
          <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupada} onClick={onQuitarLogo}>
            Quitar el logo
          </button>
        ) : null}
      </div>
      <p className="se-admin-meta-hint">
        {equipo?.logo ? "El logo del equipo sale en todos los posts." : "Sin logo subido, el post dice «SurE» con la letra de la marca. Mejor un PNG blanco con fondo transparente."}
      </p>
    </section>
  );
};

AjustesDePlantilla.propTypes = {
  plantilla: PropTypes.shape({ tamTitular: PropTypes.number, anchoTitular: PropTypes.number, anchoBajada: PropTypes.number }).isRequired,
  equipo: PropTypes.object,
  ocupada: PropTypes.bool.isRequired,
  onCambiar: PropTypes.func.isRequired,
  onGuardar: PropTypes.func.isRequired,
  onVolver: PropTypes.func.isRequired,
  onSubirLogo: PropTypes.func.isRequired,
  onQuitarLogo: PropTypes.func.isRequired,
};

AjustesDePlantilla.defaultProps = { equipo: null };
