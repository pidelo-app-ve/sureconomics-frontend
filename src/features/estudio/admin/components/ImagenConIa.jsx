import { useState } from "react";
import PropTypes from "prop-types";
import { generarImagen, proponerPedido } from "../api";
import { textoDeImagenes } from "../utils";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

const MODOS = { nueva: "Generar imagen nueva", vertical: "Pasar la foto a vertical" };

/**
 * La imagen con IA (FLUX, en Cloudflare). «Generar imagen nueva»: la IA de texto lee la
 * pieza y escribe el pedido, que se ve y se puede corregir antes de «Generar».
 * «Pasar la foto a vertical»: rehace la foto de la pieza en vertical, sin texto. Después,
 * «¿Qué cambiarías?» corrige el pedido como en un chat y hace otra versión (partiendo de la
 * anterior); las versiones quedan en miniatura. Cada imagen cuenta para el tope del mes.
 */
export const ImagenConIa = ({ piezaId, pedidosIniciales, imagenes, fotoActual, versiones, hayFotoDePieza, onVersion, onUsarVersion, onImagenes, onCopiar }) => {
  const [modo, setModo] = useState(null);
  const [pedidos, setPedidos] = useState({ nueva: "", vertical: pedidosIniciales?.vertical ?? "" });
  const [correccion, setCorreccion] = useState("");
  const [ocupado, setOcupado] = useState(null); // "pedido" | "imagen"
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const pedido = modo ? pedidos[modo] : "";
  const quedan = imagenes?.configurada && (imagenes.quedan ?? 0) > 0;
  const deEsteModo = versiones.filter((v) => v.modo === modo);

  const conEspera = async (que, accion) => {
    setOcupado(que);
    setError(null);
    try {
      return await accion();
    } catch (err) {
      setError(adminErrorMessage(err, "No se pudo hacer."));
      return null;
    } finally {
      setOcupado(null);
    }
  };

  const abrir = async (nuevo) => {
    setModo(nuevo);
    setAviso(null);
    if (nuevo === "nueva" && !pedidos.nueva) {
      const r = await conEspera("pedido", () => proponerPedido(piezaId, { modo: "nueva" }));
      if (r) {
        setPedidos((p) => ({ ...p, nueva: r.pedido }));
        setAviso(r.aviso);
      }
    }
  };

  const generar = async (texto, partirDe = null) => {
    const r = await conEspera("imagen", () => generarImagen(piezaId, { modo, pedido: texto, partirDe }));
    if (r) {
      onImagenes(r.imagenes);
      onVersion({ id: r.imagen.id, url: r.imagen.url, pedido: r.pedido, modo });
    }
  };

  const corregir = async (e) => {
    e.preventDefault();
    const pedidoNuevo = await conEspera("pedido", () => proponerPedido(piezaId, { modo, anterior: pedido, correccion }));
    if (!pedidoNuevo) return;
    setPedidos((p) => ({ ...p, [modo]: pedidoNuevo.pedido }));
    setAviso(pedidoNuevo.aviso);
    setCorreccion("");
    const partirDe = modo === "nueva" && fotoActual?.origen === "ia" ? fotoActual.id : null;
    await generar(pedidoNuevo.pedido, partirDe);
  };

  return (
    <section className="se-estudio-bloque" aria-labelledby="estudio-ia-titulo" {...ancla("imagen-ia")}>
      <h2 id="estudio-ia-titulo" className="se-heading-card">
        Imagen con IA (opcional)
      </h2>
      <p className="se-admin-meta-hint">{textoDeImagenes(imagenes)}</p>
      <div className="se-estudio-botones" role="group" aria-label="Qué hacer con la IA">
        {Object.entries(MODOS).map(([clave, nombre]) => (
          <button
            key={clave}
            type="button"
            className={`se-btn se-btn--small ${modo === clave ? "se-btn--primary" : "se-btn--secondary"}`}
            aria-pressed={modo === clave}
            disabled={clave === "vertical" && !hayFotoDePieza}
            title={clave === "vertical" && !hayFotoDePieza ? "La pieza no tiene foto" : undefined}
            onClick={() => abrir(clave)}
          >
            {nombre}
          </button>
        ))}
      </div>
      {modo ? (
        <>
          <label className="se-form-field">
            <span className="se-form-label">{modo === "nueva" ? "Pedido para la IA (lo escribió la IA leyendo la pieza; se puede corregir)" : "Pedido (las reglas de la foto en vertical)"}</span>
            <textarea className="se-form-control se-estudio-pedido" rows={7} value={ocupado === "pedido" ? "Escribiendo el pedido…" : pedido} disabled={ocupado === "pedido"} onChange={(e) => setPedidos((p) => ({ ...p, [modo]: e.target.value }))} />
          </label>
          {aviso ? <p className="se-estudio-aviso">{aviso}</p> : null}
          <div className="se-estudio-botones">
            <button type="button" className="se-btn se-btn--primary se-btn--small" disabled={!quedan || Boolean(ocupado) || !pedido.trim()} onClick={() => generar(pedido)}>
              {ocupado === "imagen" ? "Generando… (unos segundos)" : modo === "nueva" ? "Generar" : "Pasar a vertical"}
            </button>
            <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={!pedido.trim()} onClick={() => onCopiar(pedido, "Pedido copiado: péguelo en ChatGPT.")}>
              Copiar pedido
            </button>
          </div>
          {deEsteModo.length ? (
            <form className="se-estudio-chat" onSubmit={corregir}>
              <label className="se-form-field">
                <span className="se-form-label">¿Qué cambiarías?</span>
                <input className="se-form-control" value={correccion} maxLength={300} placeholder="Ej.: más luz, sin gente, que se vea la refinería" onChange={(e) => setCorreccion(e.target.value)} />
              </label>
              <button type="submit" className="se-btn se-btn--secondary se-btn--small" disabled={!quedan || Boolean(ocupado) || !correccion.trim()}>
                Enviar y hacer otra
              </button>
            </form>
          ) : null}
        </>
      ) : null}
      {error ? (
        <p className="se-admin-form-feedback" role="alert">
          {error}
        </p>
      ) : null}
      {versiones.length ? (
        <div className="se-estudio-versiones" role="group" aria-label="Versiones de esta sesión">
          {versiones.map((v, i) => (
            <button key={v.id} type="button" className={`se-estudio-version${fotoActual?.id === v.id ? " is-elegida" : ""}`} aria-pressed={fotoActual?.id === v.id} title={v.pedido} onClick={() => onUsarVersion(v)}>
              <img src={v.url} alt={`Versión ${i + 1} (${MODOS[v.modo] ?? "IA"})`} width="54" height="68" />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
};

ImagenConIa.propTypes = {
  piezaId: PropTypes.number.isRequired,
  pedidosIniciales: PropTypes.shape({ nueva: PropTypes.string, vertical: PropTypes.string }),
  imagenes: PropTypes.object,
  fotoActual: PropTypes.shape({ id: PropTypes.number, origen: PropTypes.string }),
  versiones: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.number, url: PropTypes.string, pedido: PropTypes.string, modo: PropTypes.string })).isRequired,
  hayFotoDePieza: PropTypes.bool.isRequired,
  onVersion: PropTypes.func.isRequired,
  onUsarVersion: PropTypes.func.isRequired,
  onImagenes: PropTypes.func.isRequired,
  onCopiar: PropTypes.func.isRequired,
};

ImagenConIa.defaultProps = { pedidosIniciales: null, imagenes: null, fotoActual: null };
