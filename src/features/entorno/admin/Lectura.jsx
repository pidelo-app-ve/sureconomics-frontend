import PropTypes from "prop-types";
import { useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { EmptyState, ErrorState, LoadingState, Pagination } from "../../../ui";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { ancla, recorridoLectura } from "../../../lib/guias/guiaLectura";
import { esEditor } from "../../../lib/menuDelPanel";
import { VACIO_DE_VISTA, VISTAS, paginasDe } from "./lecturaUtils";
import { useLectura } from "./useLectura";
import { CorregirHecho } from "./components/CorregirHecho";
import { DescartarHecho } from "./components/DescartarHecho";
import { EstadoDeLectura } from "./components/EstadoDeLectura";
import { PublicacionLeida } from "./components/PublicacionLeida";
import "./termometro.css";
import "./lectura.css";

const TITULO = "Lectura de noticias";
const EXPLICA =
  "Lo que la IA lee en cada noticia para el Termómetro: qué hecho trae, de qué asunto es y si lo aplicó sola. " +
  "Lo que no tiene claro espera aquí a que alguien lo apruebe, lo corrija o lo descarte.";

/** Las pestañas, cada una con su cuenta. */
const Pestanas = ({ vista, estado, onCambiar }) => (
  <div className="se-lec-pestanas" role="tablist" aria-label="Qué se enseña" {...ancla("vistas")}>
    {VISTAS.map((v) => (
      <button key={v.clave} type="button" role="tab" aria-selected={vista === v.clave} className={`se-lec-pestana${vista === v.clave ? " se-lec-pestana--activa" : ""}`} onClick={() => onCambiar(v.clave)}>
        {v.nombre}
        <span className="se-lec-pestana__cuenta se-ent-num">{v.cuenta(estado)}</span>
      </button>
    ))}
  </div>
);

Pestanas.propTypes = { vista: PropTypes.string.isRequired, estado: PropTypes.object, onCambiar: PropTypes.func.isRequired };

const VistaDeLaLectura = ({ esAdmin }) => {
  const l = useLectura(true);
  const [corrigiendo, setCorrigiendo] = useState(null);
  const [descartando, setDescartando] = useState(null);
  const { datos, estado, error } = l.lectura;

  if (!datos) {
    return estado === "error" ? (
      <ErrorState title="No se pudo cargar la lectura." error={adminErrorMessage(error)} onRetry={l.lectura.recargar} />
    ) : (
      <LoadingState title="Cargando lo que leyó la IA…" />
    );
  }
  const areas = l.opciones.datos?.areas;
  const [vacio, vacioExplica] = VACIO_DE_VISTA[l.vista];
  const guardar = async (evidencia, cambios) => (await l.aprobar(evidencia.id, cambios)) && setCorrigiendo(null);
  const descartar = async (evidencia, motivo) => (await l.descartar(evidencia.id, motivo)) && setDescartando(null);

  return (
    <>
      <EstadoDeLectura estado={datos.estado} esAdmin={esAdmin} ocupado={l.ocupado} onEncender={l.encender} onTitulares={l.sumarTitulares} onMedios={l.sumarMedios} onReintentar={l.reintentar} />
      {l.aviso && (
        <p className={`se-lec-aviso se-lec-aviso--${l.aviso.tipo}`} role={l.aviso.tipo === "error" ? "alert" : "status"}>
          {l.aviso.texto}
          <button type="button" className="se-lec-aviso__cerrar" onClick={l.quitarAviso} aria-label="Quitar el aviso">
            ×
          </button>
        </p>
      )}
      <Pestanas vista={l.vista} estado={datos.estado} onCambiar={l.cambiarVista} />
      <div className="se-lec-lista" aria-busy={l.cargando} {...ancla("lista")}>
        {datos.publicaciones.length === 0 ? (
          <EmptyState title={vacio} description={vacioExplica} />
        ) : (
          datos.publicaciones.map((publicacion, i) => (
            <PublicacionLeida
              key={publicacion.id}
              publicacion={publicacion}
              areas={areas}
              primera={i === 0}
              ocupado={l.ocupado}
              onAprobar={(evidencia) => l.aprobar(evidencia.id)}
              onCorregir={setCorrigiendo}
              onDescartar={setDescartando}
            />
          ))
        )}
      </div>
      {datos.total > datos.por_pagina && (
        <Pagination page={datos.pagina} totalPages={paginasDe(datos.total, datos.por_pagina)} onPageChange={l.irAPagina} etiqueta="Páginas de noticias leídas" />
      )}
      <CorregirHecho evidencia={corrigiendo} opciones={l.opciones.datos} ocupado={l.ocupado === corrigiendo?.id} onGuardar={guardar} onCerrar={() => setCorrigiendo(null)} />
      <DescartarHecho evidencia={descartando} ocupado={l.ocupado === descartando?.id} onDescartar={descartar} onCerrar={() => setDescartando(null)} />
    </>
  );
};

VistaDeLaLectura.propTypes = { esAdmin: PropTypes.bool.isRequired };

/**
 * «Lectura de noticias» (grupo «Termómetro» del panel): lo que deja la fase 3 del
 * `PLAN-TERMOMETRO.md`. Arriba, si la lectura automática está encendida y lo que lleva
 * leído y gastado; después, por pestañas, cada noticia leída con lo que la IA encontró en
 * ella. Lo pendiente se aprueba, se corrige o se descarta aquí mismo.
 *
 * Solo del panel (Editor y Admin); encender o apagar la lectura es solo del Admin, porque
 * gasta. `routes.jsx` la carga aparte, con su `lazy`.
 */
export const Lectura = () => {
  const { role } = useAuth();
  return (
    <main role="main" className="se-ent se-lec">
      <CabeceraDePagina titulo={TITULO} explica={EXPLICA} guia={recorridoLectura} />
      {esEditor(role) ? (
        <VistaDeLaLectura esAdmin={role === "admin"} />
      ) : (
        <EmptyState title="Esta página es del Editor y del Admin." description="Si la necesita, pídale acceso al administrador del panel." />
      )}
      <RecorridoVista recorrido={recorridoLectura} />
    </main>
  );
};

export default Lectura;
