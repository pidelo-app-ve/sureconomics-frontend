import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { generarImagen, proponerPedido, subirFoto } from "../api";
import { sinCuotaAhora, textoDeImagenes } from "../utils";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { FotoParaVertical } from "./FotoParaVertical";
import { Segmentado } from "./Paso";
import { VisorDeVersiones } from "./VisorDeVersiones";

const MODOS = { nueva: "Imagen nueva", vertical: "Pasar una foto a vertical" };

/**
 * La pestaña «Crear con IA» del paso de la imagen (FLUX, en Cloudflare).
 * - «Imagen nueva»: la IA de texto lee la pieza y escribe el pedido («Ver o corregir el
 *   pedido»), y «Generar» hace la imagen.
 * - «Pasar una foto a vertical»: rehace en vertical, sin texto, la foto de la pieza, una que
 *   se sube o la que está en el post (`FotoParaVertical`).
 * La versión que se mira sale en grande (4:5); al tocarla se abre a pantalla completa. Debajo,
 * la tira de versiones y «¿Qué cambiarías?», que corrige el pedido como en un chat y hace otra
 * (partiendo de la anterior). Cada imagen cuenta para el tope del mes. La pestaña se queda
 * montada al cambiar a otra: no se pierde nada.
 */
export const CrearConIa = ({ activo, piezaId, pedidosIniciales, imagenes, fotoActual, versiones, hayFotoDePieza, onVersion, onUsarVersion, onImagenes, onCopiar }) => {
  const [modo, setModo] = useState("nueva");
  const [pedidos, setPedidos] = useState({ nueva: "", vertical: pedidosIniciales?.vertical ?? "" });
  const [correccion, setCorreccion] = useState("");
  const [ocupado, setOcupado] = useState(null); // "pedido" | "imagen"
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [pedido1, setPedido1] = useState(false);
  const [vistaId, setVistaId] = useState(null);
  const [visor, setVisor] = useState(false);
  const [fuente, setFuente] = useState(hayFotoDePieza ? "pieza" : "subir");
  const [propia, setPropia] = useState(null);
  const [delPost, setDelPost] = useState(null); // { url, id }: la del post, ya subida

  const pedido = pedidos[modo];
  const sinCuota = sinCuotaAhora(imagenes);
  const quedan = imagenes?.configurada && (imagenes.quedan ?? 0) > 0 && !sinCuota;
  const deEsteModo = versiones.filter((v) => v.modo === modo);
  const enUso = fotoActual?.origen === "ia" ? fotoActual.id : null;
  const hayEnElPost = Boolean(enUso || (fotoActual?.origen === "archivo" && fotoActual.archivo));
  const faltaFoto = modo === "vertical" && ((fuente === "subir" && !propia) || (fuente === "post" && !hayEnElPost));
  // La que se mira: la elegida en la tira o el visor; si no, la del post; si no, la última.
  const buscada = versiones.findIndex((v) => v.id === (vistaId ?? enUso));
  const iVista = buscada >= 0 ? buscada : versiones.length - 1;
  const vista = versiones[iVista] ?? null;

  const conEspera = async (que, accion) => {
    setOcupado(que);
    setError(null);
    try {
      return await accion();
    } catch (err) {
      const mensaje = adminErrorMessage(err, "No se pudo hacer.");
      // Sin cuota gratis de Cloudflare: el aviso se queda y «Generar» se apaga hasta la medianoche UTC.
      if (err?.details?.tipo === "cuota_gratis") onImagenes({ ...imagenes, sin_cuota_hasta: err.details.hasta, aviso: mensaje });
      else setError(mensaje);
      return null;
    } finally {
      setOcupado(null);
    }
  };

  // La primera vez que se abre «Imagen nueva», la IA escribe el pedido: nadie tiene que escribir nada.
  useEffect(() => {
    if (!activo || modo !== "nueva" || pedido1) return;
    setPedido1(true);
    setOcupado("pedido");
    setError(null);
    proponerPedido(piezaId, { modo: "nueva" })
      .then((r) => {
        setPedidos((p) => ({ ...p, nueva: p.nueva || r.pedido }));
        setAviso(r.aviso);
      })
      .catch((err) => setError(adminErrorMessage(err, "La IA no pudo escribir el pedido.")))
      .finally(() => setOcupado(null));
  }, [activo, modo, pedido1, piezaId]);

  // El id de la foto que se pasa a vertical (null: la de la pieza). La del post se sube aquí
  // si es la de «Subir otra»: la IA solo usa fotos del servidor.
  const idDeLaFoto = async () => {
    if (modo !== "vertical" || fuente === "pieza") return null;
    if (fuente === "subir") return propia?.id ?? null;
    if (enUso) return enUso;
    if (delPost?.url === fotoActual?.url) return delPost.id;
    const subida = await subirFoto(fotoActual.archivo);
    setDelPost({ url: fotoActual.url, id: subida.id });
    return subida.id;
  };

  const generar = async (texto, partirDe = null) => {
    const r = await conEspera("imagen", async () => generarImagen(piezaId, { modo, pedido: texto, partirDe, foto: await idDeLaFoto() }));
    if (r) {
      onImagenes(r.imagenes);
      onVersion({ id: r.imagen.id, url: r.imagen.url, pedido: r.pedido, modo });
      setVistaId(r.imagen.id);
    }
  };

  const corregir = async (e) => {
    e.preventDefault();
    const nuevo = await conEspera("pedido", () => proponerPedido(piezaId, { modo, anterior: pedido, correccion }));
    if (!nuevo) return;
    setPedidos((p) => ({ ...p, [modo]: nuevo.pedido }));
    setAviso(nuevo.aviso);
    setCorreccion("");
    await generar(nuevo.pedido, modo === "nueva" && enUso ? enUso : null);
  };

  const usar = (v) => {
    setVistaId(v.id);
    onUsarVersion(v);
  };

  return (
    <div className="se-estudio-ia" hidden={!activo}>
      <Segmentado
        etiqueta="Qué hacer con la IA"
        pequeno
        opciones={Object.entries(MODOS)}
        valor={modo}
        onCambiar={setModo}
      />
      {modo === "vertical" ? (
        <FotoParaVertical fuente={fuente} onFuente={setFuente} propia={propia} onPropia={setPropia} hayFotoDePieza={hayFotoDePieza} hayEnElPost={hayEnElPost} />
      ) : null}
      <p className={sinCuota ? "se-estudio-aviso" : "se-estudio-nota-chica"} role={sinCuota ? "status" : undefined}>
        {textoDeImagenes(imagenes)}
      </p>
      {vista ? (
        <div className="se-estudio-grande">
          <button type="button" className="se-estudio-grande__imagen" onClick={() => setVisor(true)} aria-label="Ver la imagen a pantalla completa">
            <img src={vista.url} alt={`Versión ${iVista + 1} (${MODOS[vista.modo] ?? "IA"})`} />
            {ocupado === "imagen" ? <span className="se-estudio-grande__espera">Generando… (unos segundos)</span> : null}
          </button>
          <div className="se-estudio-grande__pie">
            <span className="se-estudio-nota-chica">
              Versión {iVista + 1} de {versiones.length} · tóquela para verla en grande
            </span>
            {enUso === vista.id ? (
              <span className="se-estudio-hecho">En el post</span>
            ) : (
              <button type="button" className="se-btn se-btn--primary se-btn--small" onClick={() => usar(vista)}>
                Usar esta
              </button>
            )}
          </div>
          {versiones.length > 1 ? (
            <div className="se-estudio-versiones" role="group" aria-label="Versiones de esta sesión">
              {versiones.map((v, i) => (
                <button key={v.id} type="button" className={`se-estudio-version${vista.id === v.id ? " is-elegida" : ""}`} aria-pressed={vista.id === v.id} title={v.pedido} onClick={() => usar(v)}>
                  <img src={v.url} alt={`Versión ${i + 1}`} width="44" height="55" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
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
      <details key={deEsteModo.length ? "plegado" : "abierto"} className="se-estudio-pliegue" open={!deEsteModo.length}>
        <summary>Ver o corregir el pedido</summary>
        <label className="se-form-field">
          <span className="se-form-label">{modo === "nueva" ? "Pedido (lo escribió la IA leyendo la pieza)" : "Pedido (las reglas para pasar la foto a vertical)"}</span>
          <textarea className="se-form-control se-estudio-pedido" rows={6} value={ocupado === "pedido" ? "Escribiendo el pedido…" : pedido} disabled={ocupado === "pedido"} onChange={(e) => setPedidos((p) => ({ ...p, [modo]: e.target.value }))} />
        </label>
        {aviso ? <p className="se-estudio-aviso">{aviso}</p> : null}
        <div className="se-estudio-botones">
          <button type="button" className="se-btn se-btn--primary se-btn--small" disabled={!quedan || Boolean(ocupado) || !pedido.trim() || faltaFoto} onClick={() => generar(pedido)}>
            {ocupado === "imagen" ? "Generando…" : modo === "nueva" ? "Generar" : "Pasar a vertical"}
          </button>
          <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={!pedido.trim()} onClick={() => onCopiar(pedido, "Pedido copiado: péguelo en ChatGPT.")}>
            Copiar pedido
          </button>
        </div>
      </details>
      {error ? (
        <p className="se-admin-form-feedback" role="alert">
          {error}
        </p>
      ) : null}
      {visor && vista ? <VisorDeVersiones versiones={versiones} indice={iVista} enUso={enUso} onCambiar={(i) => setVistaId(versiones[i].id)} onUsar={usar} onCerrar={() => setVisor(false)} /> : null}
    </div>
  );
};

CrearConIa.propTypes = {
  activo: PropTypes.bool.isRequired,
  piezaId: PropTypes.number.isRequired,
  pedidosIniciales: PropTypes.shape({ nueva: PropTypes.string, vertical: PropTypes.string }),
  imagenes: PropTypes.object,
  fotoActual: PropTypes.shape({ id: PropTypes.number, origen: PropTypes.string, url: PropTypes.string, archivo: PropTypes.object }),
  versiones: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.number, url: PropTypes.string, pedido: PropTypes.string, modo: PropTypes.string })).isRequired,
  hayFotoDePieza: PropTypes.bool.isRequired,
  onVersion: PropTypes.func.isRequired,
  onUsarVersion: PropTypes.func.isRequired,
  onImagenes: PropTypes.func.isRequired,
  onCopiar: PropTypes.func.isRequired,
};

CrearConIa.defaultProps = { pedidosIniciales: null, imagenes: null, fotoActual: null };
