import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { RANGOS } from "../utils";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

/**
 * La barra de salida, bajo la vista previa: «Descargar post (PNG)» (lo principal), copiar el
 * texto o la imagen, la marca «Post hecho» y, en una línea discreta, lo que falta para
 * publicar directo (el permiso de Meta).
 */
export const Salida = ({ hecho, publicar, onDescargar, onCopiarTexto, onCopiarImagen, onMarcar }) => {
  const [ocupado, setOcupado] = useState(null);
  const puedeCopiarImagen = typeof window !== "undefined" && "ClipboardItem" in window && Boolean(navigator.clipboard?.write);

  const con = (que, accion) => async () => {
    setOcupado(que);
    try {
      await accion();
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="se-estudio-salida" {...ancla("exportar")}>
      <button type="button" className="se-btn se-btn--primary se-estudio-salida__principal" disabled={Boolean(ocupado)} onClick={con("png", onDescargar)}>
        {ocupado === "png" ? "Preparando…" : "Descargar post (PNG)"}
      </button>
      <div className="se-estudio-botones">
        <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={onCopiarTexto}>
          Copiar texto
        </button>
        <button
          type="button"
          className="se-btn se-btn--secondary se-btn--small"
          disabled={!puedeCopiarImagen || Boolean(ocupado)}
          title={puedeCopiarImagen ? undefined : "Este navegador no deja copiar imágenes: use «Descargar post»."}
          onClick={con("copiar", onCopiarImagen)}
        >
          Copiar imagen
        </button>
        <label className="se-estudio-marca">
          <input type="checkbox" checked={Boolean(hecho)} onChange={(e) => onMarcar(e.target.checked)} /> Post hecho
          {hecho ? <span className="se-estudio-nota-chica"> · {hecho.por}</span> : null}
        </label>
      </div>
      <p className="se-estudio-nota-chica">{publicar?.motivo ?? "Publicar directo desde aquí llegará cuando Meta dé el permiso a nuestra cuenta."}</p>
    </div>
  );
};

Salida.propTypes = {
  hecho: PropTypes.shape({ por: PropTypes.string, en: PropTypes.string }),
  publicar: PropTypes.shape({ activo: PropTypes.bool, motivo: PropTypes.string }),
  onDescargar: PropTypes.func.isRequired,
  onCopiarTexto: PropTypes.func.isRequired,
  onCopiarImagen: PropTypes.func.isRequired,
  onMarcar: PropTypes.func.isRequired,
};

Salida.defaultProps = { hecho: null, publicar: null };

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
 * «Ajustes de la plantilla del equipo», plegados al final: los tamaños, guardar lo movido
 * como plantilla de todos (o volver a ella) y el logo, que se sube una vez. Es de uso raro y
 * cambia los posts de todo el equipo: por eso va cerrado y lo dice.
 */
export const PlantillaDelEquipo = ({ plantilla, equipo, ocupada, onCambiar, onGuardar, onVolver, onSubirLogo, onQuitarLogo }) => {
  const archivo = useRef(null);
  const guardada = equipo?.guardada_por
    ? `Guardada por ${equipo.guardada_por} el ${new Date(equipo.guardada_en).toLocaleString("es-VE", { timeZone: "America/Caracas" })}.`
    : "El equipo aún no ha guardado la suya: se usa la de diseño.";
  return (
    <details className="se-estudio-pliegue se-estudio-plantilla" {...ancla("plantilla")}>
      <summary>Ajustes de la plantilla del equipo</summary>
      <p className="se-estudio-nota-chica">
        Los tamaños y lo que mueva en el post cambian este post. «Guardar como plantilla del equipo» lo deja así para todo el equipo. {guardada}
      </p>
      <Deslizador etiqueta="Tamaño del titular" valor={plantilla.tamTitular} rango={RANGOS.tamTitular} onCambiar={(v) => onCambiar("tamTitular", v)} />
      <Deslizador etiqueta="Ancho del titular" valor={plantilla.anchoTitular} rango={RANGOS.anchoTitular} onCambiar={(v) => onCambiar("anchoTitular", v)} />
      <Deslizador etiqueta="Ancho de la bajada" valor={plantilla.anchoBajada} rango={RANGOS.anchoBajada} onCambiar={(v) => onCambiar("anchoBajada", v)} />
      <div className="se-estudio-botones">
        <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupada} onClick={onGuardar}>
          Guardar como plantilla del equipo
        </button>
        <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={ocupada} onClick={onVolver}>
          Volver a la del equipo
        </button>
      </div>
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
      <p className="se-estudio-nota-chica">
        {equipo?.logo ? "El logo del equipo sale en todos los posts." : "Sin logo, el post dice «SurE» con la letra de la marca. Mejor un PNG blanco con fondo transparente."}
      </p>
    </details>
  );
};

PlantillaDelEquipo.propTypes = {
  plantilla: PropTypes.shape({ tamTitular: PropTypes.number, anchoTitular: PropTypes.number, anchoBajada: PropTypes.number }).isRequired,
  equipo: PropTypes.object,
  ocupada: PropTypes.bool.isRequired,
  onCambiar: PropTypes.func.isRequired,
  onGuardar: PropTypes.func.isRequired,
  onVolver: PropTypes.func.isRequired,
  onSubirLogo: PropTypes.func.isRequired,
  onQuitarLogo: PropTypes.func.isRequired,
};

PlantillaDelEquipo.defaultProps = { equipo: null };
