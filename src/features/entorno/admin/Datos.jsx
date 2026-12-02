import PropTypes from "prop-types";
import { useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { EmptyState, ErrorState, LoadingState } from "../../../ui";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { ancla, recorridoDatos } from "../../../lib/guias/guiaDatos";
import { esEditor } from "../../../lib/menuDelPanel";
import { agruparDatos, seriesCaidas } from "./datosUtils";
import { useDatos } from "./useDatos";
import { momento } from "./utils";
import { CargarDato } from "./components/CargarDato";
import { IndicadorDeDatos } from "./components/IndicadorDeDatos";
import "./termometro.css";
import "./lectura.css";
import "./datos.css";

const TITULO = "Datos";
const EXPLICA =
  "Las cifras que mueven el Termómetro sin pasar por las noticias: índices internacionales, riesgo país, tasas e inflación. " +
  "Unas se traen solas de su fuente; las demás se cargan aquí a mano.";

/** Arriba: cuándo se trajeron por última vez, qué fuente falló y el botón de traerlos ya. */
const EstadoDeLosDatos = ({ estado, trayendo, esAdmin, ocupado, onTraer }) => {
  const caidas = seriesCaidas(estado);
  return (
    <section className="se-ent-bloque" aria-label="Estado de los datos" {...ancla("estado")}>
      <div className="se-lec-estado__arriba">
        <div>
          <p className="se-dat-titulo">{trayendo ? "Trayendo los datos…" : "Datos con fuente automática"}</p>
          <p className="se-ent-dato">
            Se traen solos dos veces al día.
            {estado.cuando ? ` Última vez: ${momento(estado.cuando)}, con ${estado.nuevas} lectura(s) nueva(s).` : " Todavía no se han traído ninguna vez."}
          </p>
        </div>
        {esAdmin && (
          <button type="button" className="se-btn se-btn--small se-btn--primary" disabled={ocupado || trayendo} onClick={onTraer}>
            {ocupado || trayendo ? "Un momento…" : "Traer ahora"}
          </button>
        )}
      </div>
      {caidas.length > 0 && (
        <div className="se-lec-alerta" role="status">
          <p>La última vez no contestó {caidas.length === 1 ? "una fuente" : `${caidas.length} fuentes`}; se vuelve a intentar sola:</p>
          <ul>
            {caidas.map((c) => (
              <li key={c.serie}>
                {c.serie}: {c.error}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="se-ent-dato se-dat-pruebas">
        Tabla de indicadores en pruebas: es la propuesta del 2 de diciembre de 2026, pendiente de que la aprueben Alex Lund y Óscar Doval.
      </p>
    </section>
  );
};

EstadoDeLosDatos.propTypes = {
  estado: PropTypes.object.isRequired,
  trayendo: PropTypes.bool.isRequired,
  esAdmin: PropTypes.bool.isRequired,
  ocupado: PropTypes.bool.isRequired,
  onTraer: PropTypes.func.isRequired,
};

const VistaDeLosDatos = ({ esAdmin }) => {
  const d = useDatos(true);
  const [cargando, setCargando] = useState(null);
  const { datos, estado, error } = d.datos;

  if (!datos) {
    return estado === "error" ? (
      <ErrorState title="No se pudieron cargar los datos." error={adminErrorMessage(error)} onRetry={d.datos.recargar} />
    ) : (
      <LoadingState title="Cargando los indicadores…" />
    );
  }
  const grupos = agruparDatos(datos.indicadores);
  const guardar = async (indicador, cuerpo) => (await d.cargar(indicador, cuerpo)) && setCargando(null);

  return (
    <>
      <EstadoDeLosDatos estado={datos.estado} trayendo={d.trayendo} esAdmin={esAdmin} ocupado={d.ocupado === "traer"} onTraer={d.traer} />
      {d.aviso && (
        <p className={`se-lec-aviso se-lec-aviso--${d.aviso.tipo}`} role={d.aviso.tipo === "error" ? "alert" : "status"}>
          {d.aviso.texto}
          <button type="button" className="se-lec-aviso__cerrar" onClick={d.quitarAviso} aria-label="Quitar el aviso">
            ×
          </button>
        </p>
      )}
      {grupos.length === 0 ? (
        <EmptyState
          title="Todavía no hay indicadores."
          description={esAdmin ? "Pulse «Traer ahora»: la primera vez carga la lista de indicadores y la historia de cada fuente." : "Aparecerán cuando un Admin los traiga por primera vez."}
        />
      ) : (
        grupos.map((grupo, n) => (
          <section key={grupo.clave} className="se-ent-bloque se-dat-grupo" aria-labelledby={`se-dat-${grupo.clave}`} {...ancla(n === 0 && "grupos")}>
            <h3 id={`se-dat-${grupo.clave}`} className="se-dat-grupo__nombre">
              {grupo.nombre}
            </h3>
            <p className="se-ent-dato">{grupo.explica}</p>
            <div className="se-dat-lista">
              {grupo.indicadores.map((indicador, i) => (
                <IndicadorDeDatos key={indicador.id} indicador={indicador} primero={n === 0 && i === 0} onCargar={setCargando} />
              ))}
            </div>
          </section>
        ))
      )}
      <CargarDato indicador={cargando} ocupado={d.ocupado === cargando?.id} onGuardar={guardar} onCerrar={() => setCargando(null)} />
    </>
  );
};

VistaDeLosDatos.propTypes = { esAdmin: PropTypes.bool.isRequired };

/**
 * «Datos» (grupo «Termómetro» del panel): lo que deja la fase 2 del `PLAN-TERMOMETRO.md`.
 * Cada indicador que no sale de las noticias, con su último dato, si sigue vigente y los
 * puntos que da; arriba, cuándo se trajeron los que tienen fuente automática. Cualquiera
 * se puede cargar o corregir a mano (el anterior se conserva).
 *
 * Solo del panel (Editor y Admin); «Traer ahora» es solo del Admin. `routes.jsx` la carga
 * aparte, con su `lazy`.
 */
export const Datos = () => {
  const { role } = useAuth();
  return (
    <main role="main" className="se-ent se-lec se-dat">
      <CabeceraDePagina titulo={TITULO} explica={EXPLICA} guia={recorridoDatos} />
      {esEditor(role) ? (
        <VistaDeLosDatos esAdmin={role === "admin"} />
      ) : (
        <EmptyState title="Esta página es del Editor y del Admin." description="Si la necesita, pídale acceso al administrador del panel." />
      )}
      <RecorridoVista recorrido={recorridoDatos} />
    </main>
  );
};

export default Datos;
