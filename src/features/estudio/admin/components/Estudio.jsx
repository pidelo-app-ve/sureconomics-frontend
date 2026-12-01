import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { ErrorState, LoadingState } from "../../../../ui";
import { useAdminToast } from "../../../../context/AdminToastContext";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { marcarHecho } from "../api";
import { cargarFuentes, hayPoppins, postEnPng } from "../dibujo";
import { useEstudio } from "../useEstudio";
import { usePlantilla } from "../usePlantilla";
import { nombreDelArchivo } from "../utils";
import { AjustesDePlantilla } from "./AjustesDePlantilla";
import { Exportar } from "./Exportar";
import { FotoDelPost } from "./FotoDelPost";
import { ImagenConIa } from "./ImagenConIa";
import { Lienzo } from "./Lienzo";
import { Textos } from "./Textos";
import { VistaInstagram } from "./VistaInstagram";

const TITULO = "Estudio de Instagram";
const SUCIA = "La foto viene de otro sitio y el navegador no deja sacarla del post: súbala con «Subir otra foto» y pruebe otra vez.";

/** El estudio de una pieza: textos, post, foto, imagen con IA, vista previa y exportar. */
export const Estudio = ({ piezaId, onHecho }) => {
  const e = useEstudio(piezaId);
  const p = usePlantilla();
  const lienzoRef = useRef(null);
  const [fuentes, setFuentes] = useState("cargando");
  const { toastSuccess, toastError } = useAdminToast();

  useEffect(() => {
    cargarFuentes().then(() => setFuentes(hayPoppins() ? "listas" : "sin-poppins"));
  }, []);

  const datos = useMemo(
    () => ({
      foto: e.fotoIm,
      logo: p.logoIm,
      textos: { etiqueta: e.textos.etiqueta, titular: e.textos.titular, bajada: e.textos.bajada },
      plantilla: p.plantilla,
      ajustesDeFoto: e.ajustesDeFoto,
      imagenIa: Boolean(e.foto?.imagenIa),
      fuentes,
    }),
    [e.fotoIm, p.logoIm, e.textos.etiqueta, e.textos.titular, e.textos.bajada, p.plantilla, e.ajustesDeFoto, e.foto, fuentes],
  );

  const marcar = async (hecho) => {
    try {
      const r = await marcarHecho(piezaId, hecho);
      e.setFicha((f) => ({ ...f, hecho: r.hecho }));
      onHecho();
    } catch (err) {
      toastError(adminErrorMessage(err, "No se pudo marcar."), TITULO);
    }
  };

  const descargar = async () => {
    try {
      const blob = await postEnPng(datos);
      const enlace = document.createElement("a");
      enlace.href = URL.createObjectURL(blob);
      enlace.download = nombreDelArchivo(piezaId, e.textos.titular);
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
      toastSuccess("Post descargado (1080 × 1350).", TITULO);
      if (!e.ficha?.hecho) await marcar(true);
    } catch (err) {
      toastError(err?.name === "SecurityError" ? SUCIA : "No se pudo hacer el PNG.", TITULO);
    }
  };

  const copiar = async (texto, hecho) => {
    try {
      await navigator.clipboard.writeText(texto);
      toastSuccess(hecho, TITULO);
    } catch {
      toastError("El navegador no dejó copiar: seleccione el texto y cópielo a mano.", TITULO);
    }
  };

  const copiarImagen = async () => {
    try {
      // La promesa va dentro del ClipboardItem: Safari solo deja copiar si se pide en el mismo clic.
      await navigator.clipboard.write([new window.ClipboardItem({ "image/png": postEnPng(datos) })]);
      toastSuccess("Imagen copiada: péguela donde quiera.", TITULO);
    } catch (err) {
      toastError(err?.name === "SecurityError" ? SUCIA : "El navegador no dejó copiar la imagen: use «Descargar post».", TITULO);
    }
  };

  const proponer = async () => {
    try {
      await e.proponer();
    } catch (err) {
      toastError(adminErrorMessage(err, "La IA no pudo proponer."), TITULO);
    }
  };

  const conAviso = (accion, hecho) => async (...args) => {
    try {
      await accion(...args);
      toastSuccess(hecho, TITULO);
    } catch (err) {
      toastError(adminErrorMessage(err, "No se pudo guardar."), TITULO);
    }
  };

  if (e.carga.status === "error") return <ErrorState title="No se pudo abrir la pieza" error={e.carga.error} />;
  if (e.carga.status !== "success" || !e.ficha) return <LoadingState title="Abriendo la pieza…" />;
  const { ficha } = e;

  return (
    <div className="se-estudio-mesa">
      <div className="se-estudio-col">
        <p className="se-estudio-pieza-abierta">
          <span className="se-form-label">Pieza:</span>{" "}
          <a href={ficha.pieza.url} target="_blank" rel="noreferrer">
            {ficha.pieza.titulo}
          </a>
        </p>
        <Textos
          textos={e.textos}
          iaDisponible={Boolean(ficha.ia?.disponible)}
          motivoSinIa={ficha.ia?.motivo}
          proponiendo={e.proponiendo}
          onProponer={proponer}
          onElegir={e.elegirOpcion}
          onCambiar={e.cambiarTexto}
          copyFinal={e.copyFinal}
        />
      </div>
      <div className="se-estudio-col se-estudio-col--lienzo">
        {fuentes === "sin-poppins" ? <p className="se-estudio-aviso">No se pudo cargar la letra Poppins: el post se ve con otra letra. Recargue la página.</p> : null}
        <Lienzo datos={datos} lienzoRef={lienzoRef} onMover={p.moverElemento} onSoltarArchivo={e.usarArchivo} />
        <AjustesDePlantilla
          plantilla={p.plantilla}
          equipo={p.equipo}
          ocupada={p.ocupada}
          onCambiar={p.cambiar}
          onGuardar={conAviso(p.guardar, "Plantilla guardada para todo el equipo.")}
          onVolver={p.volverALaDelEquipo}
          onSubirLogo={conAviso(p.subirLogo, "Logo del equipo guardado.")}
          onQuitarLogo={conAviso(p.quitarLogo, "Logo quitado.")}
        />
        <FotoDelPost
          foto={e.foto}
          ajustes={e.ajustesDeFoto}
          onAjustes={e.setAjustesDeFoto}
          onArchivo={e.usarArchivo}
          onFotoDeLaPieza={e.usarFotoDeLaPieza}
          hayFotoDePieza={Boolean(ficha.foto)}
          error={e.errorDeFoto}
        />
        <ImagenConIa
          piezaId={piezaId}
          pedidosIniciales={ficha.pedidos}
          imagenes={e.imagenes}
          fotoActual={e.foto}
          versiones={e.versiones}
          hayFotoDePieza={Boolean(ficha.foto)}
          onVersion={e.agregarVersion}
          onUsarVersion={e.usarVersion}
          onImagenes={e.setImagenes}
          onCopiar={copiar}
        />
      </div>
      <div className="se-estudio-col">
        <VistaInstagram datos={datos} copy={e.copyFinal} avatarUrl={p.equipo?.logo?.url ?? null} />
        <Exportar
          hecho={ficha.hecho}
          publicar={ficha.publicar}
          onDescargar={descargar}
          onCopiarTexto={() => copiar(e.copyFinal, "Texto copiado: péguelo en Instagram.")}
          onCopiarImagen={copiarImagen}
          onMarcar={marcar}
        />
      </div>
    </div>
  );
};

Estudio.propTypes = {
  piezaId: PropTypes.number.isRequired,
  onHecho: PropTypes.func.isRequired,
};
