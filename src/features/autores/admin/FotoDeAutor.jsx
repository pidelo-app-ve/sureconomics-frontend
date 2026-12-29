import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { RecorteDeAvatar } from "../../../components/admin/RecorteDeAvatar";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import {
  ACCEPTED_IMAGE_MIME,
  MAX_IMAGE_BYTES,
  formatBytes,
  patchAdminMedia,
  uploadAdminMediaImage,
} from "../../../services/adminMediaService";
import { RetratoDeAutor } from "../components/RetratoDeAutor";

/** Por debajo de este lado corto, la cara se ve pixelada en una pantalla densa. */
const LADO_MINIMO = 256;

/** Lo que se ve antes de mandar el archivo. Vacío si sirve. */
const problemaDe = (archivo) => {
  if (!archivo.size) return "El archivo está vacío.";
  if (archivo.size > MAX_IMAGE_BYTES) return `La imagen pesa ${formatBytes(archivo.size)} y el máximo es ${formatBytes(MAX_IMAGE_BYTES)}.`;
  if (archivo.type && !ACCEPTED_IMAGE_MIME.split(",").includes(archivo.type)) return "Formato no admitido. Use JPG, PNG, WebP, GIF o AVIF.";
  return "";
};

/** El lado corto de la foto, o nulo si el navegador no la entiende (el servidor decide). */
const ladoCorto = async (archivo) => {
  try {
    const mapa = await createImageBitmap(archivo);
    const lado = Math.min(mapa.width, mapa.height);
    mapa.close();
    return lado;
  } catch {
    return null;
  }
};

/**
 * La foto de una ficha: la foto es el botón. Al elegir un archivo se encuadra la cara y
 * el recorte se sube a la biblioteca con el nombre de la persona; en el sitio no cambia
 * nada hasta guardar la ficha.
 */
export const FotoDeAutor = ({ nombre, foto, onCambio, onOcupado }) => {
  const entrada = useRef(null);
  const [recortando, setRecortando] = useState(null);
  const [subiendo, setSubiendo] = useState(false);
  const [aviso, setAviso] = useState("");
  const quien = nombre.trim() || "esta persona";

  const elegir = async (archivo) => {
    const problema = problemaDe(archivo);
    setAviso(problema);
    if (problema) return;
    const lado = await ladoCorto(archivo);
    if (lado && lado < LADO_MINIMO) {
      setAviso(`La foto mide ${lado} px por su lado corto: por debajo de ${LADO_MINIMO} se verá pixelada. Puede usarla igual.`);
    }
    setRecortando(archivo);
  };

  const subir = async (recorte) => {
    setRecortando(null);
    setSubiendo(true);
    onOcupado(true);
    try {
      const fila = await uploadAdminMediaImage(recorte);
      // El nombre, para encontrarla en la biblioteca. Si falla, la foto ya está subida.
      await patchAdminMedia(fila.id, { label: quien }).catch(() => {});
      onCambio({ foto_asset_id: fila.id, foto: fila.url || null });
    } catch (err) {
      setAviso(adminErrorMessage(err, "No se pudo subir la foto."));
    } finally {
      setSubiendo(false);
      onOcupado(false);
    }
  };

  return (
    <div className="aut-foto">
      <button
        type="button"
        className="aut-foto__boton"
        onClick={() => entrada.current?.click()}
        disabled={subiendo}
        aria-label={foto ? `Cambiar la foto de ${quien}` : `Subir una foto de ${quien}`}
      >
        <RetratoDeAutor autor={{ nombre, foto }} ancho={96} className="aut-foto__cara" conIniciales />
        <span className="aut-foto__capa" aria-hidden="true">
          {subiendo ? "…" : foto ? "Cambiar" : "Subir"}
        </span>
      </button>
      <div className="aut-foto__datos">
        <p className="se-form-label">Foto</p>
        <p className="se-admin-meta-hint">
          {foto ? "Pulse la foto para cambiarla." : "Pulse el recuadro para subirla. Sin foto, en el sitio sale solo el nombre."}
        </p>
        {foto ? (
          <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={subiendo} onClick={() => onCambio({ foto_asset_id: null, foto: null })}>
            Quitar la foto
          </button>
        ) : null}
        {aviso ? <p className="se-form-error" role="alert">{aviso}</p> : null}
      </div>
      <input
        ref={entrada}
        type="file"
        accept={ACCEPTED_IMAGE_MIME}
        hidden
        onChange={(e) => {
          const archivo = e.target.files?.[0];
          e.target.value = ""; // para que elegir el mismo archivo otra vez vuelva a contar
          if (archivo) elegir(archivo);
        }}
      />
      {recortando ? (
        <RecorteDeAvatar archivo={recortando} nombre={quien} onCancelar={() => setRecortando(null)} onListo={subir} />
      ) : null}
    </div>
  );
};

FotoDeAutor.propTypes = {
  nombre: PropTypes.string.isRequired,
  foto: PropTypes.string,
  /** `{ foto_asset_id, foto }`: la foto nueva, o nulos al quitarla. */
  onCambio: PropTypes.func.isRequired,
  /** Mientras sube no se puede guardar la ficha. */
  onOcupado: PropTypes.func.isRequired,
};
FotoDeAutor.defaultProps = { foto: null };
