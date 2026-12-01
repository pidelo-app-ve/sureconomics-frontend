import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";
import { CrearConIa } from "./CrearConIa";
import { Paso, Segmentado } from "./Paso";

const { ancla } = recorridoEstudio;

const MODOS = [
  ["recorte", "Recorte"],
  ["desenfoque", "Foto completa con fondo desenfocado"],
];

const Deslizador = ({ etiqueta, valor, min, max, paso, onCambiar, mostrar }) => (
  <label className="se-estudio-deslizador">
    <span className="se-form-label">
      {etiqueta}
      {mostrar ? <output>: {mostrar}</output> : null}
    </span>
    <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => onCambiar(Number(e.target.value))} />
  </label>
);

Deslizador.propTypes = {
  etiqueta: PropTypes.string.isRequired,
  valor: PropTypes.number.isRequired,
  min: PropTypes.number.isRequired,
  max: PropTypes.number.isRequired,
  paso: PropTypes.number.isRequired,
  onCambiar: PropTypes.func.isRequired,
  mostrar: PropTypes.string,
};

Deslizador.defaultProps = { mostrar: null };

/**
 * Paso 3: la imagen de fondo. Una sola decisión con tres caminos: la foto de la pieza, otra
 * que se sube (o se arrastra o se pega con Ctrl+V) o una que se crea con IA. Debajo, el modo
 * (recorte o foto completa con fondo desenfocado) y, plegado, el encuadre (zoom y posición).
 */
export const PasoImagen = ({ foto, ajustes, onAjustes, onArchivo, onFotoDeLaPieza, hayFotoDePieza, error, ia }) => {
  const [fuente, setFuente] = useState(foto?.origen ?? (hayFotoDePieza ? "pieza" : "archivo"));
  const [encima, setEncima] = useState(false);
  const archivo = useRef(null);

  // Pegar una imagen en cualquier parte de la página (menos mientras se escribe en un campo).
  useEffect(() => {
    const pegar = (e) => {
      if (e.target?.closest?.("input, textarea, [contenteditable='true']")) return;
      const imagen = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (imagen) {
        e.preventDefault();
        setFuente("archivo");
        onArchivo(imagen);
      }
    };
    window.addEventListener("paste", pegar);
    return () => window.removeEventListener("paste", pegar);
  }, [onArchivo]);

  const elegir = (clave) => {
    setFuente(clave);
    if (clave === "pieza") onFotoDeLaPieza();
  };

  const cambiar = (campo) => (valor) => onAjustes((a) => ({ ...a, [campo]: valor }));

  return (
    <Paso n={3} id="estudio-paso-imagen" titulo="Imagen" {...ancla("imagen")}>
      <Segmentado
        etiqueta="De dónde sale la imagen"
        opciones={[
          ["pieza", "Foto de la pieza", !hayFotoDePieza],
          ["archivo", "Subir otra"],
          ["ia", "Crear con IA"],
        ]}
        valor={fuente}
        onCambiar={elegir}
      />
      {fuente === "pieza" ? <p className="se-estudio-nota-chica">La foto de la pieza, en su tamaño grande.</p> : null}
      {fuente === "archivo" ? (
        <div
          className={`se-estudio-soltar${encima ? " is-encima" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setEncima(true);
          }}
          onDragLeave={() => setEncima(false)}
          onDrop={(e) => {
            e.preventDefault();
            setEncima(false);
            const f = e.dataTransfer?.files?.[0];
            if (f) onArchivo(f);
          }}
        >
          <input
            ref={archivo}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) onArchivo(f);
            }}
          />
          <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => archivo.current?.click()}>
            Elegir una foto
          </button>
          <span className="se-estudio-nota-chica">o arrástrela aquí o sobre el post, o péguela con Ctrl+V.</span>
        </div>
      ) : null}
      <CrearConIa activo={fuente === "ia"} hayFotoDePieza={hayFotoDePieza} fotoActual={foto} {...ia} />
      {error ? (
        <p className="se-admin-form-feedback" role="alert">
          {error}
        </p>
      ) : null}
      <div className="se-estudio-modo">
        <span className="se-form-label">Cómo entra la foto</span>
        <Segmentado etiqueta="Cómo entra la foto" pequeno opciones={MODOS} valor={ajustes.modo} onCambiar={cambiar("modo")} />
      </div>
      {ajustes.modo === "recorte" ? (
        <label className="se-estudio-suavizar">
          <input type="checkbox" checked={ajustes.suavizar === true} onChange={(e) => cambiar("suavizar")(e.target.checked)} />
          <span>
            Suavizar la foto (desenfoque ligero)
            <small className="se-estudio-nota-chica">Útil si la foto tiene poca resolución.</small>
          </span>
        </label>
      ) : null}
      <details className="se-estudio-pliegue">
        <summary>Ajustar encuadre</summary>
        <Deslizador etiqueta="Zoom" valor={ajustes.zoom} min={1} max={3} paso={0.01} onCambiar={cambiar("zoom")} mostrar={Number(ajustes.zoom).toFixed(2)} />
        {ajustes.modo === "recorte" ? <Deslizador etiqueta="Posición horizontal" valor={ajustes.posX} min={0} max={100} paso={1} onCambiar={cambiar("posX")} /> : null}
        <Deslizador etiqueta="Posición vertical" valor={ajustes.posY} min={0} max={100} paso={1} onCambiar={cambiar("posY")} />
      </details>
    </Paso>
  );
};

PasoImagen.propTypes = {
  foto: PropTypes.shape({ origen: PropTypes.string, id: PropTypes.number }),
  ajustes: PropTypes.shape({ modo: PropTypes.string, zoom: PropTypes.number, posX: PropTypes.number, posY: PropTypes.number, suavizar: PropTypes.bool }).isRequired,
  onAjustes: PropTypes.func.isRequired,
  onArchivo: PropTypes.func.isRequired,
  onFotoDeLaPieza: PropTypes.func.isRequired,
  hayFotoDePieza: PropTypes.bool.isRequired,
  error: PropTypes.string,
  ia: PropTypes.object.isRequired,
};

PasoImagen.defaultProps = { foto: null, error: null };
