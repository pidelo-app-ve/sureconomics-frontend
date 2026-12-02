import PropTypes from "prop-types";
import { useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { EmptyState, ErrorState, LoadingState } from "../../../ui";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { ancla, recorridoEntorno } from "../../../lib/guias/guiaEntorno";
import { esEditor } from "../../../lib/menuDelPanel";
import { Decimales } from "./decimales";
import { fechaLarga, momento } from "./utils";
import { useTermometro } from "./useTermometro";
import { Areas } from "./components/Areas";
import { BarraDelTiempo } from "./components/BarraDelTiempo";
import { DetalleDeArea } from "./components/DetalleDeArea";
import { FichaDeAsunto } from "./components/FichaDeAsunto";
import { Herramientas } from "./components/Herramientas";
import { Historia } from "./components/Historia";
import { Protagonistas } from "./components/Protagonistas";
import { QueCambio } from "./components/QueCambio";
import { TasaDesglosada } from "./components/TasaDesglosada";
import "./termometro.css";
import "./termometro-detalle.css";

const TITULO = "Vista previa";
const EXPLICA =
  "El Termómetro de Venezuela y la Tasa de Riesgo tal como los calcula el sistema, día a día. Solo lo ve el equipo " +
  "mientras se prepara para el público.";

/** Al pie, en todos los casos (también cargando o sin datos). */
const AvisoAlPie = () => (
  <footer className="se-ent-pie" {...ancla("aviso")}>
    <p>
      <strong>Estimación con fines informativos. No constituye una recomendación de inversión.</strong>
    </p>
    {/* Mientras la fase 1 trabaje con los hechos del kit; se quita cuando lleguen los datos de verdad. */}
    <p>Vista previa con datos de prueba del prototipo (septiembre a noviembre de 2026), todavía sin verificar.</p>
  </footer>
);

/** La primera carga: cargando, nada calculado todavía (404) o error. */
const Arranque = ({ resumen }) => {
  if (resumen.estado !== "error") return <LoadingState title="Cargando el termómetro…" />;
  if (resumen.error?.status === 404) {
    return (
      <EmptyState
        title="Todavía no hay ningún día calculado."
        description="Cuando el sistema calcule el primer día, aquí aparecerán el termómetro, las seis áreas y la Tasa de Riesgo."
      />
    );
  }
  return <ErrorState title="No se pudo cargar el termómetro." error={adminErrorMessage(resumen.error)} onRetry={resumen.recargar} />;
};

Arranque.propTypes = { resumen: PropTypes.object.isRequired };

/** El día elegido no se pudo cargar: sin cálculo (404) u otro error. */
const DiaFallido = ({ resumen, fecha, onUltimo }) => {
  const sinCalculo = resumen.error?.status === 404;
  return (
    <div className="se-ent-bloque">
      <ErrorState
        title={sinCalculo ? `No hay cálculo para el ${fechaLarga(fecha)}.` : "No se pudo cargar ese día."}
        error={sinCalculo ? "Elija otro día o vuelva al último calculado." : adminErrorMessage(resumen.error)}
        onRetry={sinCalculo ? null : resumen.recargar}
      />
      <button type="button" className="se-ent-boton" onClick={onUltimo}>
        Ir al último día
      </button>
    </div>
  );
};

DiaFallido.propTypes = { resumen: PropTypes.object.isRequired, fecha: PropTypes.string, onUltimo: PropTypes.func.isRequired };
DiaFallido.defaultProps = { fecha: null };

/**
 * El día: los dos números, lo que cambió (con la comparación) y las seis áreas. Sale de
 * las series al instante; lo que solo trae el resumen del servidor llega un poco después.
 */
const ElDia = ({ t }) => {
  const { dia, antes, metodo, tiempo } = t;
  if (!dia) return <LoadingState title="Cargando el día…" />;
  return (
    <div className="se-ent-dia" aria-busy={dia.pendiente}>
      <Protagonistas dia={dia} antes={antes?.fecha === tiempo.comparada ? antes : null} metodo={metodo} comparada={tiempo.comparada} />
      <Areas dia={dia} antes={antes} series={t.series} abierta={t.abierta} onAlternar={t.alternarArea} metodo={metodo} comparada={tiempo.comparada}>
        <DetalleDeArea pedido={t.area} metodo={metodo} onAsunto={t.abrirAsunto} />
      </Areas>
      {antes && t.cambios ? (
        <QueCambio dia={dia} antes={antes} cambios={t.cambios} comparada={tiempo.comparada} metodo={metodo} onAsunto={t.abrirAsunto} />
      ) : null}
    </div>
  );
};

ElDia.propTypes = { t: PropTypes.object.isRequired };

/** La página con datos: lo pide todo `useTermometro` y aquí solo se ordena. */
const VistaDelTermometro = () => {
  const t = useTermometro();
  const [decimales, setDecimales] = useState(1);
  const { resumen, metodo, periodo, tiempo, areas } = t;
  const nombresDeArea = Object.fromEntries(areas.map((a) => [a.id, a.nombre]));
  const dato = resumen.datos ? `Método ${resumen.datos.metodo_version} · calculado el ${momento(resumen.datos.actualizado)}` : null;
  const fallido = resumen.estado === "error" && periodo && (tiempo.pedida ?? periodo.hasta) === tiempo.vista;
  const irAlUltimo = () => tiempo.irA(periodo.hasta, { inmediato: true });

  return (
    <Decimales.Provider value={decimales}>
      <CabeceraDePagina
        titulo={TITULO}
        explica={EXPLICA}
        dato={dato}
        acciones={periodo ? <Herramientas dia={t.dia} decimales={decimales} onDecimales={setDecimales} /> : null}
        guia={recorridoEntorno}
      />
      {!periodo ? (
        <Arranque resumen={resumen} />
      ) : (
        <>
          <BarraDelTiempo tiempo={tiempo} periodo={periodo} hitos={t.historia.datos?.hitos} />
          {fallido ? <DiaFallido resumen={resumen} fecha={tiempo.vista} onUltimo={irAlUltimo} /> : <ElDia t={t} />}
          <Historia
            pedido={t.historia}
            areas={areas}
            curva={t.curva}
            onCurva={t.elegirCurva}
            metodo={metodo}
            fecha={tiempo.vista}
            comparada={tiempo.comparada}
            onFecha={(f) => tiempo.irA(f, { inmediato: true })}
            onAsunto={t.abrirAsunto}
          />
          <TasaDesglosada
            pedido={t.tasa}
            historia={t.historiaDeTasa}
            fecha={tiempo.vista}
            comparada={tiempo.comparada}
            onFecha={(f) => tiempo.irA(f, { inmediato: true })}
          />
          <FichaDeAsunto
            abierto={Boolean(t.asunto)}
            pedido={t.ficha}
            fecha={tiempo.pedida ?? periodo.hasta}
            esUltimo={(tiempo.pedida ?? periodo.hasta) === periodo.hasta}
            metodo={metodo}
            nombresDeArea={nombresDeArea}
            onCerrar={t.cerrarAsunto}
          />
        </>
      )}
    </Decimales.Provider>
  );
};

/**
 * «Vista previa» (grupo «Termómetro» del panel): el termómetro y la Tasa de Riesgo que calcula el backend
 * (`/admin/entorno/...`, fase 1 del `PLAN-TERMOMETRO.md`), para seguirlos antes de
 * hacerlos públicos. De arriba abajo: la barra del tiempo (deslizador, «Reproducir», fecha
 * y «Comparar con»), los dos números, las seis áreas con su mini curva (que se abren ahí
 * mismo), lo que cambió entre las dos fechas, la curva con sus hitos, la tasa por dentro y
 * el aviso; cada asunto abre su ficha.
 *
 * Solo del panel (Editor y Admin); `routes.jsx` la carga aparte, con su `lazy`: nada de
 * esto entra en lo que descarga un lector.
 */
export const Termometro = () => {
  const { role } = useAuth();
  return (
    <main role="main" className="se-ent">
      {esEditor(role) ? (
        <VistaDelTermometro />
      ) : (
        <>
          <CabeceraDePagina titulo={TITULO} explica={EXPLICA} guia={recorridoEntorno} />
          <EmptyState title="Esta página es del Editor y del Admin." description="Si la necesita, pídale acceso al administrador del panel." />
        </>
      )}
      <AvisoAlPie />
      <RecorridoVista recorrido={recorridoEntorno} />
    </main>
  );
};

export default Termometro;
