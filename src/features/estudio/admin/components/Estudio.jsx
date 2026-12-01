import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { ErrorState, LoadingState } from "../../../../ui";
import { cargarFuentes, hayPoppins } from "../dibujo";
import { useEstudio } from "../useEstudio";
import { usePlantilla } from "../usePlantilla";
import { useSalida } from "../useSalida";
import { PasoImagen } from "./PasoImagen";
import { PasoTexto, PasoTitular } from "./PasoTitular";
import { PlantillaDelEquipo, Salida } from "./Salida";
import { Vista } from "./Vista";

/**
 * El estudio de una pieza, en dos zonas: a la izquierda los pasos (1 pieza, 2 titular,
 * 3 imagen, 4 texto); a la derecha, fija mientras se baja, la vista previa, la salida y,
 * plegada, la plantilla del equipo. En el teléfono, una columna: pieza → titular → vista
 * previa → imagen → texto → salida (el orden lo pone la hoja de estilos).
 *
 * `pasoPieza(pieza)`: el paso 1, que pinta la página (lleva la lista de piezas).
 */
export const Estudio = ({ piezaId, pasoPieza, onHecho }) => {
  const e = useEstudio(piezaId);
  const p = usePlantilla();
  const lienzoRef = useRef(null);
  const [fuentes, setFuentes] = useState("cargando");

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
      fuentes,
    }),
    [e.fotoIm, p.logoIm, e.textos.etiqueta, e.textos.titular, e.textos.bajada, p.plantilla, e.ajustesDeFoto, fuentes],
  );
  const s = useSalida({ piezaId, datos, estudio: e, onHecho });

  if (e.carga.status !== "success" || !e.ficha) {
    return (
      <div className="se-estudio-mesa se-estudio-mesa--sola">
        {pasoPieza(null)}
        {e.carga.status === "error" ? <ErrorState title="No se pudo abrir la pieza" error={e.carga.error} /> : <LoadingState title="Abriendo la pieza…" />}
      </div>
    );
  }
  const { ficha } = e;

  return (
    <div className="se-estudio-mesa">
      {pasoPieza(ficha.pieza)}
      <PasoTitular
        textos={e.textos}
        iaDisponible={Boolean(ficha.ia?.disponible)}
        motivoSinIa={ficha.ia?.motivo}
        proponiendo={e.proponiendo}
        onProponer={s.proponer}
        onElegir={e.elegirOpcion}
        onCambiar={e.cambiarTexto}
      />
      <PasoImagen
        foto={e.foto}
        ajustes={e.ajustesDeFoto}
        onAjustes={e.setAjustesDeFoto}
        onArchivo={e.usarArchivo}
        onFotoDeLaPieza={e.usarFotoDeLaPieza}
        hayFotoDePieza={Boolean(ficha.foto)}
        error={e.errorDeFoto}
        ia={{
          piezaId,
          pedidosIniciales: ficha.pedidos,
          imagenes: e.imagenes,
          versiones: e.versiones,
          onVersion: e.agregarVersion,
          onUsarVersion: e.usarVersion,
          onImagenes: e.setImagenes,
          onCopiar: s.copiar,
        }}
      />
      <PasoTexto copy={e.textos.copy} copyFinal={e.copyFinal} nota={e.textos.nota} onCambiar={e.cambiarTexto} />
      <aside className="se-estudio-derecha" aria-label="Vista previa y salida">
        {fuentes === "sin-poppins" ? <p className="se-estudio-aviso">No se pudo cargar la letra Poppins: el post se ve con otra letra. Recargue la página.</p> : null}
        <Vista
          datos={datos}
          lienzoRef={lienzoRef}
          onMover={p.moverElemento}
          onSoltarArchivo={e.usarArchivo}
          copy={e.copyFinal}
          avatarUrl={p.equipo?.logo?.url ?? null}
        />
        <Salida
          hecho={ficha.hecho}
          publicar={ficha.publicar}
          onDescargar={s.descargar}
          onCopiarTexto={() => s.copiar(e.copyFinal, "Texto copiado: péguelo en Instagram.")}
          onCopiarImagen={s.copiarImagen}
          onMarcar={s.marcar}
        />
        <PlantillaDelEquipo
          plantilla={p.plantilla}
          equipo={p.equipo}
          ocupada={p.ocupada}
          onCambiar={p.cambiar}
          onGuardar={s.conAviso(p.guardar, "Plantilla guardada para todo el equipo.")}
          onVolver={p.volverALaDelEquipo}
          onSubirLogo={s.conAviso(p.subirLogo, "Logo del equipo guardado.")}
          onQuitarLogo={s.conAviso(p.quitarLogo, "Logo quitado.")}
        />
      </aside>
    </div>
  );
};

Estudio.propTypes = {
  piezaId: PropTypes.number.isRequired,
  pasoPieza: PropTypes.func.isRequired,
  onHecho: PropTypes.func.isRequired,
};
