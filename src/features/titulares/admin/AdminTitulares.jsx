import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { EditarTitular } from "./components/EditarTitular";
import { FiltrosDeTitulares } from "./components/FiltrosDeTitulares";
import { FuentesDeTitulares } from "./components/FuentesDeTitulares";
import { HistorialTitular } from "./components/HistorialTitular";
import { EmptyState, ErrorState, LoadingState, Pagination } from "../../../ui";
import { PaginasDeLaLista } from "../../../ui/admin/PaginasDeLaLista";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useAdminToast } from "../../../context/AdminToastContext";
import { useAuth } from "../../../context/AuthContext";
import { useAdminConfirm } from "../../../ui/admin/useAdminConfirm";
import { useBuscadorConEspera } from "../../../hooks/useBuscadorConEspera";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { nombreDePais } from "../../../lib/avisos";
import {
  FILTROS_INICIALES,
  MODOS_DEL_JUEZ,
  consultaDeTitulares,
  hayFiltros,
  nombreDeCategoria,
  nombreDelProblema,
} from "./utils";
import {
  borrarTitular,
  cambiarAjusteDeTitulares,
  desfijarTitular,
  fijarTitular,
  getAjustesDeTitulares,
  getFuentesDeTitulares,
  getResumenDeTitulares,
  getTitularesDelPanel,
  restaurarTitular,
} from "./api";
import { recorridoTitulares } from "../../../lib/guias/guiaTitulares";
import { applyPageMeta } from "../../../lib/seo";
import { unwrapEntity } from "../../../services/adminResponseUtils";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";

/**
 * «Titulares» en el panel: lo que hace la redacción con los titulares en caliente.
 *
 * Salen solos cada 10 minutos (ver `app/domains/titulares` en el backend). Aquí se
 * ven y se corrigen: **borrar** pide un motivo y el evento no vuelve aunque lleguen más
 * fuentes; **editar** corrige el texto en los dos idiomas y deja el titular bloqueado
 * para el sistema; **fijar** lo pone el primero durante un rato; el **historial** dice
 * quién hizo qué. Abajo, los medios que lee el sistema, para silenciar el que no sirva.
 * Un admin puede además parar la publicación automática u ocultar la sección entera (la
 * emergencia), y elegir qué hace **el juez**: la IA que lee cada titular antes de
 * publicarlo y frena el que afirma algo que las notas no dicen. Lo que frenó en el último
 * ciclo se ve en «Titulares que el juez frenó». El botón «Guía» lo explica sobre la
 * propia página.
 *
 * La lista va por páginas de 20 y con filtros (`FiltrosDeTitulares`), pedidos al servidor:
 * cambiar de página, de pestaña o de filtro pide solo la lista, y cambiar de pestaña o de
 * filtro vuelve a la página 1. El buscador espera a que se deje de escribir, como en
 * Archivos. Lo de arriba (interruptores, último ciclo, medios) se carga aparte; cada
 * minuto se refresca todo sin parpadeo.
 */

const VISTAS = [
  { clave: "publicados", texto: "Publicados" },
  { clave: "borrados", texto: "Borrados" },
];

/** Cuánto espera el buscador a que se deje de escribir antes de pedir (la prueba lo lee de aquí). */
export { ESPERA_DEL_BUSCADOR_MS } from "../../../lib/listasDelPanel";

const FIJAR = [
  { minutos: 30, texto: "media hora" },
  { minutos: 60, texto: "una hora" },
  { minutos: 120, texto: "dos horas" },
];

const zona = { timeZone: "America/Caracas" };
const cuando = (iso) => (iso ? new Date(iso).toLocaleString("es-VE", { ...zona, dateStyle: "short", timeStyle: "short" }) : "—");
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString("es-VE", { ...zona, hour: "2-digit", minute: "2-digit" }) : "—");
const usd = (n) => (typeof n === "number" ? `${n.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD` : "—");
const { ancla } = recorridoTitulares;

/** Los nombres de las etapas del ciclo, para el aviso de «falló». */
const ETAPAS = { recuperar: "recuperar notas", notas: "agrupar notas", grupos: "redactar y publicar",
  caducar: "caducar", purgar: "limpiar" };

/**
 * Lo que hizo la última vuelta, en una línea. Sin esto, «no sale nada» no tenía
 * explicación a la vista: si era el presupuesto, si no había noticias que pasaran el
 * mínimo o si algo falló (revisión del 22-oct-2026).
 */
const resumenDelCiclo = (c) => {
  if (!c) return null;
  const n = (k) => Number(c[k] || 0);
  const partes = [
    [n("sumadas") + n("grupos_nuevos") + n("absorbidas"), "notas agrupadas"],
    [n("descartadas"), "descartadas por el filtro"],
    // Las que llegaron con más de 3 horas: «todo en caliente» (11-nov-2026).
    [n("viejas"), "viejas, fuera"],
    [n("redactados"), "redactados"],
    // Los dos que explican un «0 redactados»: sin ellos, el 27-oct la sección pasó un día
    // vacía y el panel solo decía «notas agrupadas… caducados».
    [n("redacciones_fallidas"), "redacciones fallidas (el motivo, en el registro de Render: «sin redactar»)"],
    [n("errores_ia"), "consultas a la IA con error"],
    // La IA no contestó: no cuenta como intento, y tras un ciclo entero así se descansa.
    [n("redacciones_sin_ia"), "sin redactar porque la IA no respondió"],
    [n("redaccion_en_pausa"), "esperando a que vuelva la IA"],
    [n("publicados"), "publicados"],
    [n("sin_cupo"), "sin presupuesto"],
    [n("zona_gris_sin_saldo"), "dudosas sin consultar (día gastado)"],
    [n("fuera_del_tope"), "fuera del tope por ciclo"],
    // Un mismo medio no encabeza más de dos en tres horas: esperan su turno.
    [n("tope_por_medio"), "en espera por el tope por medio"],
    // Los que no se redactan porque después no podrían salir (1-ene-2027).
    [n("sin_turno_por_medio"), "sin redactar: su medio ya salió bastante"],
    [n("sin_turno_por_fuentes"), "sucesos que esperan un segundo medio"],
    // Otro titular ya contó lo mismo, y lo que llega de una red social (2-ene-2027).
    [n("repetidos"), "repetidos: otro titular ya lo contó"],
    [n("no_son_medios"), "de redes sociales, fuera"],
    [n("caducados"), "caducados"],
  ].filter(([v]) => v > 0).map(([v, t]) => `${v} ${t}`);
  // El juez, si actuó: `{modo, aprobados, rechazados, fallos, sin_saldo}`.
  const j = c.juez;
  if (j && typeof j === "object") {
    const sinRevisar = Number(j.fallos || 0) + Number(j.sin_saldo || 0);
    const del = [
      [Number(j.aprobados || 0), "aprobados"],
      [Number(j.rechazados || 0), j.modo === "observar" ? "que habría frenado" : "frenados"],
      [sinRevisar, "sin revisar"],
    ].filter(([v]) => v > 0).map(([v, t]) => `${v} ${t}`);
    if (del.length) partes.push(`juez (${MODOS_DEL_JUEZ[j.modo]?.nombre.toLowerCase() ?? j.modo}): ${del.join(", ")}`);
  }
  const fallos = Object.keys(c).filter((k) => k.startsWith("fallo_")).map((k) => ETAPAS[k.slice(6)] || k.slice(6));
  return { texto: partes.length ? partes.join(" · ") : "sin nada nuevo", fallos };
};

/**
 * Lo que el juez no pudo revisar en el último ciclo (la IA no respondió o no quedaba
 * saldo). En «bloquear» eso no sale; en «observar», sí.
 */
const avisoDelJuez = (j) => {
  if (!j || typeof j !== "object") return null;
  const n = Number(j.fallos || 0) + Number(j.sin_saldo || 0);
  if (!n) return null;
  const titulares = `${n} titular${n === 1 ? "" : "es"}`;
  const saldo = Number(j.sin_saldo || 0) ? ` A ${j.sin_saldo} no les alcanzó el saldo del día.` : "";
  return j.modo === "observar"
    ? `El juez no pudo revisar ${titulares}; en modo observar salieron igual.${saldo}`
    : `El juez no pudo revisar ${titulares}: no salieron.${saldo}`;
};

/**
 * Los últimos titulares que el juez rechazó (`ultimo_ciclo.juez_rechazos`, hasta 10),
 * cada uno con sus problemas. Plegado: se abre para ver por qué no salió algo.
 */
const FrenadosPorElJuez = ({ rechazos, modo, anclaje }) => (
  <details className="se-admin-table-wrap se-tit-frenados" {...anclaje}>
    <summary className="se-tit-fuentes__resumen">
      <span className="se-heading-card">
        {modo === "observar" ? "Titulares que el juez habría frenado" : "Titulares que el juez frenó"}
      </span>
      <span className="se-admin-meta-hint">
        {rechazos.length} en el último ciclo{modo === "observar" ? " · salieron igual (modo observar)" : ""}
      </span>
    </summary>
    <ul className="se-tit-historial__lista se-tit-frenados__lista">
      {rechazos.map((r, k) => (
        <li key={`${r.grupo}-${k}`}>
          <strong>{r.titulo || "Sin título"}</strong>
          <ul className="se-tit-frenados__problemas">
            {(r.problemas ?? []).map((p, i) => (
              <li key={i}>
                <span className="se-tit-marca">{nombreDelProblema(p.tipo)}</span> {p.explicacion}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  </details>
);

FrenadosPorElJuez.propTypes = {
  rechazos: PropTypes.arrayOf(
    PropTypes.shape({
      grupo: PropTypes.number,
      titulo: PropTypes.string,
      problemas: PropTypes.arrayOf(PropTypes.shape({ tipo: PropTypes.string, explicacion: PropTypes.string })),
    }),
  ).isRequired,
  modo: PropTypes.string,
  anclaje: PropTypes.object,
};

/**
 * Cuánto descansa la redacción tras un ciclo entero sin respuesta de la IA: 2 ciclos de
 * 10 minutos (`CICLOS_DE_PAUSA_TRAS_CAIDA * CICLO_MINUTOS` en `titulares_ajustes`). Solo
 * para calcular la hora si el backend no la manda.
 */
const PAUSA_TRAS_CAIDA_MS = 20 * 60 * 1000;

/**
 * Si la redacción está en pausa porque la IA no respondió (el cortacircuitos, D-06), y
 * hasta cuándo. La hora sale de `redaccion_en_pausa_hasta` si el resumen la trae; si no,
 * del ciclo que puso la pausa (`redaccion_pausada`) más su duración. Un ciclo que solo
 * se la encontró (`redaccion_en_pausa`) sin hora conocida da `hasta: null`.
 */
const pausaDeLaIa = (resumen, c, ahora) => {
  const hasta = resumen?.redaccion_en_pausa_hasta ?? c?.redaccion_en_pausa_hasta
    ?? (c?.redaccion_pausada && c?.empezo ? new Date(Date.parse(c.empezo) + PAUSA_TRAS_CAIDA_MS).toISOString() : null);
  const ms = Date.parse(hasta || "");
  if (ms) return ms > ahora ? { hasta } : null;
  return c?.redaccion_en_pausa ? { hasta: null } : null;
};

/** Las notas de medios nuevos, sin activar, que el último ciclo tiró: `{source_id: n}`. */
const descartadasDeNuevos = (c) =>
  Object.values(c?.notas_de_fuentes_nuevas ?? {}).reduce((total, n) => total + (Number(n) || 0), 0);

const FormularioBorrar = ({ motivos, ocupado, onBorrar, onCancelar }) => {
  const [motivo, setMotivo] = useState("");
  const [nota, setNota] = useState("");
  return (
    <form
      className="se-admin-filters"
      style={{ marginTop: "0.75rem", alignItems: "flex-end" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (motivo) onBorrar(motivo, nota);
      }}
    >
      <label className="se-admin-filters__field">
        <span className="se-form-label">Motivo</span>
        <select className="se-form-control" value={motivo} onChange={(e) => setMotivo(e.target.value)} required>
          <option value="">Elija uno…</option>
          {Object.entries(motivos).map(([clave, texto]) => (
            <option key={clave} value={clave}>
              {texto}
            </option>
          ))}
        </select>
      </label>
      <label className="se-admin-filters__field se-admin-filters__field--grow">
        <span className="se-form-label">Nota (opcional)</span>
        <input className="se-form-control" value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500}
               placeholder="Qué estaba mal, para ajustar fuentes e instrucciones" />
      </label>
      <button type="submit" className="se-btn se-btn--primary" disabled={!motivo || ocupado}>
        Borrar de la web
      </button>
      <button type="button" className="se-btn se-btn--secondary" onClick={onCancelar} disabled={ocupado}>
        Cancelar
      </button>
    </form>
  );
};

FormularioBorrar.propTypes = {
  motivos: PropTypes.objectOf(PropTypes.string).isRequired,
  ocupado: PropTypes.bool,
  onBorrar: PropTypes.func.isRequired,
  onCancelar: PropTypes.func.isRequired,
};

/** «Fijar arriba» con su duración, o «Quitar de arriba» si ya está fijado. */
const FijarArriba = ({ grupo, ocupado, onFijar, onQuitar }) => {
  const [minutos, setMinutos] = useState(60);
  if (grupo.fijado_hasta) {
    return (
      <button type="button" className="se-btn se-btn--secondary" onClick={() => onQuitar(grupo)} disabled={ocupado}>
        Quitar de arriba
      </button>
    );
  }
  return (
    <span className="se-tit-fijar">
      <button type="button" className="se-btn se-btn--secondary" onClick={() => onFijar(grupo, minutos)} disabled={ocupado}>
        Fijar arriba
      </button>
      <label className="se-tit-fijar__durante">
        <span className="se-sr-only">Durante cuánto</span>
        <select className="se-form-control" value={minutos} onChange={(e) => setMinutos(Number(e.target.value))} disabled={ocupado}>
          {FIJAR.map((f) => (
            <option key={f.minutos} value={f.minutos}>
              {f.texto}
            </option>
          ))}
        </select>
      </label>
    </span>
  );
};

FijarArriba.propTypes = {
  grupo: PropTypes.shape({ fijado_hasta: PropTypes.string }).isRequired,
  ocupado: PropTypes.bool,
  onFijar: PropTypes.func.isRequired,
  onQuitar: PropTypes.func.isRequired,
};

export const AdminTitulares = () => {
  const { role } = useAuth();
  const esAdmin = role === "publicador" || role === "admin";
  // El modo del juez solo lo cambia un admin (el backend contesta 403 a los demás).
  const puedeJuez = role === "admin";
  const { toastSuccess, toastError } = useAdminToast();
  const { confirm, ConfirmDialog } = useAdminConfirm();
  const [vista, setVista] = useState("publicados");
  const [state, setState] = useState({ status: "loading", resumen: null, ajustes: null, fuentes: [], error: null });
  // La lista, aparte: cambiar de página o de filtro no vuelve a pedir lo de arriba.
  const [lista, setLista] = useState({ status: "loading", grupos: [], total: 0, pagina: 1, paginas: 0, opciones: null, error: null });
  const [pagina, setPagina] = useState(1);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  // `texto` es lo que se está escribiendo y `filtros.buscar` lo que de verdad se pide.
  const [texto, setTexto] = useBuscadorConEspera(filtros.buscar, (buscar) => {
    setPagina(1);
    setFiltros((f) => ({ ...f, buscar }));
  });
  // Cada petición de la lista lleva su turno: si llega tarde una vieja (se cambió de
  // filtro mientras tanto), no pisa a la nueva.
  const turnoDeLista = useRef(0);
  const arribaDeLaLista = useRef(null);
  const [borrando, setBorrando] = useState(null);
  const [editando, setEditando] = useState(null);
  const [historial, setHistorial] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [verNuevas, setVerNuevas] = useState(0);

  useEffect(() => {
    applyPageMeta({ title: "Admin — Titulares", description: "Los titulares en caliente: corregir, fijar, borrar y silenciar medios." });
  }, []);

  const cargarPanel = useCallback(async () => {
    try {
      const [resumen, ajustes, fuentes] = await Promise.all([
        getResumenDeTitulares(),
        getAjustesDeTitulares(),
        // Los medios son un extra: si fallan, el resto del panel tiene que seguir sirviendo.
        getFuentesDeTitulares().catch(() => null),
      ]);
      setState({
        status: "success",
        resumen: unwrapEntity(resumen),
        ajustes: unwrapEntity(ajustes),
        fuentes: unwrapEntity(fuentes)?.fuentes ?? [],
        error: null,
      });
    } catch (err) {
      setState((s) => (s.resumen ? s : { ...s, status: "error", error: err }));
    }
  }, []);

  /** La página de titulares que toca. `callado`: sin «Cargando…» (la recarga de cada minuto, o tras una acción). */
  const cargarLista = useCallback(async ({ callado = false } = {}) => {
    const turno = ++turnoDeLista.current;
    if (!callado) setLista((l) => ({ ...l, status: "loading", error: null }));
    try {
      const datos = unwrapEntity(await getTitularesDelPanel(consultaDeTitulares({ vista, pagina, filtros })));
      if (turno !== turnoDeLista.current) return;
      const grupos = datos?.grupos ?? [];
      setLista({
        status: "success",
        grupos,
        total: datos?.total ?? grupos.length,
        // El servidor ajusta una página que ya no existe (se borró lo último de la última).
        pagina: datos?.pagina ?? pagina,
        paginas: datos?.paginas ?? 1,
        opciones: datos?.opciones ?? null,
        error: null,
      });
      // Y la página que se pide pasa a ser esa: si no, la recarga de cada minuto seguiría
      // pidiendo la vieja y saltaría a ella en cuanto volviera a existir.
      if (datos?.pagina && datos.pagina !== pagina) setPagina(datos.pagina);
    } catch (err) {
      if (turno !== turnoDeLista.current) return;
      // Una recarga callada que falla no borra lo que se está viendo.
      setLista((l) => (callado && l.status === "success" ? l : { ...l, status: "error", error: err }));
    }
  }, [vista, pagina, filtros]);

  const cargar = useCallback(
    () => Promise.all([cargarPanel(), cargarLista({ callado: true })]),
    [cargarPanel, cargarLista],
  );
  // La recarga tras una acción sale de aquí y no del `cargar` del clic: si mientras tanto
  // se cambió de pestaña, de página o de filtro, aquel pediría la lista vieja y, al ser
  // la petición más reciente, pisaría a la buena.
  const cargarAhora = useRef(cargar);
  cargarAhora.current = cargar;
  const recargar = useCallback(() => cargarAhora.current(), []);

  useEffect(() => {
    cargarPanel();
  }, [cargarPanel]);

  useEffect(() => {
    cargarLista();
  }, [cargarLista]);

  useEffect(() => {
    const id = setInterval(cargar, 60_000);
    return () => clearInterval(id);
  }, [cargar]);

  const cambiarFiltro = (clave, valor) => {
    setPagina(1);
    setBorrando(null);
    setFiltros((f) => ({ ...f, [clave]: valor }));
  };

  const limpiarFiltros = () => {
    setTexto("");
    setPagina(1);
    setFiltros(FILTROS_INICIALES);
  };

  /** Otra página, y arriba de la lista: la paginación de abajo se pulsa tras veinte titulares. */
  const irAPagina = (p) => {
    setPagina(p);
    setBorrando(null);
    arribaDeLaLista.current?.scrollIntoView?.({ block: "start" });
  };

  /** Una acción del panel: la petición, el aviso y volver a cargar. */
  const hacer = async (peticion, exito, fallo) => {
    setOcupado(true);
    try {
      await peticion();
      toastSuccess(exito, "Titulares");
      await recargar();
      return true;
    } catch (err) {
      toastError(adminErrorMessage(err, fallo), "Titulares");
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const borrar = async (grupo, motivo, nota) => {
    const ok = await hacer(
      () => borrarTitular(grupo.id, { motivo, nota }),
      "Borrado. Deja de verse en la web en menos de dos minutos.",
      "No se pudo borrar.",
    );
    if (ok) setBorrando(null);
  };

  const restaurar = async (grupo) => {
    const ok = await confirm({ title: "Restaurar el titular", description: `«${grupo.titulo}» vuelve a la web.`, confirmLabel: "Restaurar" });
    if (!ok) return;
    await hacer(() => restaurarTitular(grupo.id), "Restaurado.", "No se pudo restaurar.");
  };

  const fijar = (grupo, minutos) =>
    hacer(
      () => fijarTitular(grupo.id, minutos),
      "Fijado arriba. La web lo enseña el primero en menos de dos minutos.",
      "No se pudo fijar.",
    );

  const quitar = (grupo) =>
    hacer(() => desfijarTitular(grupo.id), "Quitado de arriba.", "No se pudo quitar.");

  const cambiar = async (clave, valor, pregunta) => {
    const ok = await confirm({ title: pregunta.titulo, description: pregunta.texto, confirmLabel: pregunta.boton });
    if (!ok) return;
    await hacer(() => cambiarAjusteDeTitulares(clave, valor), "Hecho.", "No se pudo cambiar.");
  };

  if (state.status === "loading") return <LoadingState title="Cargando titulares…" />;
  if (state.status === "error") return <ErrorState title="No se pudo cargar." error={state.error} onRetry={cargar} />;

  const { resumen, ajustes, fuentes } = state;
  const { grupos } = lista;
  const publica = ajustes?.autopublish_enabled;
  const visible = ajustes?.section_visible;
  const motivos = ajustes?.motivos ?? {};
  const ciclo = resumen?.ultimo_ciclo;
  const vuelta = resumenDelCiclo(ciclo);
  const pausa = pausaDeLaIa(resumen, ciclo, Date.now());
  const descartadas = descartadasDeNuevos(ciclo);
  const juez = ajustes?.juez_modo;
  // Un servidor sin el juez no manda `juez_modo`: el selector no aparenta ningún modo.
  const hayJuez = typeof juez === "string" && juez !== "";
  const sinJuez = avisoDelJuez(ciclo?.juez);
  const rechazos = Array.isArray(ciclo?.juez_rechazos) ? ciclo.juez_rechazos : [];

  return (
    <main role="main">
      <CabeceraDePagina
        titulo="Titulares en caliente"
        explica={
          <>
            Salen solos cada 10 minutos, redactados a partir de lo que publican otros medios, en español e inglés.
            Si uno tiene un error, corríjalo o bórrelo aquí: la web lo cambia en menos de dos minutos.
          </>
        }
        guia={recorridoTitulares}
      />
      <RecorridoVista recorrido={recorridoTitulares} />

      <section className="se-admin-table-wrap" style={{ marginBottom: "1rem", padding: "1rem" }}>
        <div className="se-admin-filters" style={{ alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div className="se-tit-interruptores" {...ancla("interruptores")}>
            <div className="se-admin-filters__field">
              <span className="se-form-label">Publicación automática</span>
              <span className="se-admin-meta-hint">
                {publica ? "Encendida" : "Apagada: no sale nada nuevo"}
                {esAdmin ? (
                  <button type="button" className="se-btn se-btn--secondary" style={{ marginLeft: "0.75rem" }} disabled={ocupado}
                    onClick={() => cambiar("autopublish_enabled", !publica, publica
                      ? { titulo: "Pausar la publicación", texto: "No saldrá ningún titular nuevo hasta que la vuelva a encender. Lo publicado sigue en la web.", boton: "Pausar" }
                      : { titulo: "Encender la publicación", texto: "Los titulares que cumplan las reglas saldrán solos en cada ciclo.", boton: "Encender" })}>
                    {publica ? "Pausar" : "Encender"}
                  </button>
                ) : null}
              </span>
            </div>
            <div className="se-admin-filters__field">
              <span className="se-form-label">Sección en la web</span>
              <span className="se-admin-meta-hint">
                {visible ? "Visible" : "Oculta: la web no enseña ningún titular"}
                {esAdmin ? (
                  <button type="button" className="se-btn se-btn--secondary" style={{ marginLeft: "0.75rem" }} disabled={ocupado}
                    onClick={() => cambiar("section_visible", !visible, visible
                      ? { titulo: "Ocultar la sección", texto: "La sección y la tarjeta de la portada dejan de enseñar titulares en menos de dos minutos. Para emergencias.", boton: "Ocultar" }
                      : { titulo: "Volver a enseñar la sección", texto: "Los titulares publicados vuelven a verse.", boton: "Enseñar" })}>
                    {visible ? "Ocultar" : "Enseñar"}
                  </button>
                ) : null}
              </span>
            </div>
            <div className="se-admin-filters__field se-tit-juez" {...ancla("juez")}>
              <label className="se-form-label" htmlFor="tit-juez">Juez de los titulares</label>
              <select id="tit-juez" className="se-form-control" value={hayJuez ? juez : ""}
                disabled={!hayJuez || !puedeJuez || ocupado}
                onChange={(e) => {
                  const modo = e.target.value;
                  if (!hayJuez || !MODOS_DEL_JUEZ[modo]) return;
                  cambiar("juez_modo", modo, {
                    titulo: `Juez: ${MODOS_DEL_JUEZ[modo].nombre.toLowerCase()}`,
                    texto: `${MODOS_DEL_JUEZ[modo].texto} Cuenta desde el próximo ciclo.`,
                    boton: "Cambiar",
                  });
                }}>
                {!hayJuez ? <option value="">No disponible en este servidor</option> : null}
                {hayJuez && !MODOS_DEL_JUEZ[juez] ? <option value={juez}>{juez}</option> : null}
                {hayJuez
                  ? Object.entries(MODOS_DEL_JUEZ).map(([clave, m]) => (
                    <option key={clave} value={clave}>
                      {m.nombre}
                    </option>
                  ))
                  : null}
              </select>
              <span className="se-admin-meta-hint">
                {hayJuez
                  ? `${MODOS_DEL_JUEZ[juez]?.texto ?? ""}${puedeJuez ? "" : " Solo un administrador lo cambia."}`
                  : "Este servidor todavía no tiene el juez."}
              </span>
            </div>
          </div>
          <div className="se-admin-filters__field se-admin-filters__field--grow" {...ancla("gasto")}>
            <span className="se-form-label">IA este mes</span>
            <span className="se-admin-meta-hint">
              {usd(resumen?.gasto_usd?.mes)} de {usd(resumen?.gasto_usd?.presupuesto_mes)} · hoy {usd(resumen?.gasto_usd?.hoy)}
            </span>
          </div>
          {vuelta ? (
            <div className="se-admin-filters__field se-tit-ciclo" {...ancla("ciclo")}>
              <span className="se-form-label">Último ciclo{ciclo?.empezo ? `, a las ${hora(ciclo.empezo)}` : ""}</span>
              <span className="se-admin-meta-hint">{vuelta.texto}</span>
              {vuelta.fallos.length ? (
                <span className="se-tit-aviso" role="status">
                  Falló: {vuelta.fallos.join(", ")}. El resto del ciclo siguió; si se repite, avise.
                </span>
              ) : null}
              {pausa ? (
                <span className="se-tit-aviso" role="status">
                  {pausa.hasta
                    ? `La IA no respondió en el último ciclo; la redacción se retoma sola a las ${hora(pausa.hasta)}.`
                    : "La IA no respondió hace poco; la redacción está en pausa y se retoma sola en unos minutos."}
                </span>
              ) : null}
              {sinJuez ? (
                <span className="se-tit-aviso" role="status">{sinJuez}</span>
              ) : null}
              {descartadas ? (
                <span className="se-tit-aviso" role="status">
                  {descartadas} nota{descartadas === 1 ? "" : "s"} de medios nuevos sin activar se
                  {descartadas === 1 ? " descartó" : " descartaron"} en el último ciclo.{" "}
                  <button type="button" className="se-tit-enlace" onClick={() => setVerNuevas((n) => n + 1)}>
                    Ver esos medios
                  </button>
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {rechazos.length ? (
        <FrenadosPorElJuez rechazos={rechazos} modo={ciclo?.juez?.modo} anclaje={ancla("frenados")} />
      ) : null}

      <div ref={arribaDeLaLista} className="se-admin-filters" role="tablist" aria-label="Qué titulares ver" style={{ marginBottom: "0.75rem" }} {...ancla("vistas")}>
        {VISTAS.map((v) => (
          <button key={v.clave} type="button" role="tab" aria-selected={vista === v.clave}
            className={`se-btn ${vista === v.clave ? "se-btn--primary" : "se-btn--secondary"}`}
            onClick={() => { setVista(v.clave); setPagina(1); setBorrando(null); }}>
            {v.texto}
          </button>
        ))}
      </div>

      <FiltrosDeTitulares filtros={filtros} texto={texto} onTexto={setTexto} onCambio={cambiarFiltro}
        opciones={lista.opciones} anclaje={ancla("filtros")} />

      {lista.status === "loading" ? <LoadingState title="Cargando titulares…" /> : null}
      {lista.status === "error" ? (
        <ErrorState title="No se pudo cargar la lista de titulares." error={lista.error} onRetry={() => cargarLista()} />
      ) : null}

      {lista.status === "success" && !grupos.length ? (
        hayFiltros(filtros) ? (
          <EmptyState
            title="Ningún titular con estos filtros"
            description={`No hay titulares ${vista === "publicados" ? "publicados" : "borrados"} que cumplan todo lo elegido. Pruebe con menos filtros o con más horas.`}
            action={
              <button type="button" className="se-btn se-btn--secondary" onClick={limpiarFiltros}>
                Limpiar filtros
              </button>
            }
          />
        ) : (
          <p className="se-admin-meta-hint">
            {vista === "publicados" ? "No hay titulares publicados" : "No hay titulares borrados"} en las últimas {filtros.horas} horas.
          </p>
        )
      ) : null}

      {lista.status === "success" && grupos.length ? (
        <>
        <PaginasDeLaLista pagina={lista.pagina} paginas={lista.paginas} total={lista.total} onPagina={irAPagina} anclaje={ancla("paginas")} />
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.75rem" }}>
          {grupos.map((g, k) => (
            <li key={g.id} className="se-admin-table-wrap" style={{ padding: "1rem" }} {...(k === 0 ? ancla("titular") : {})}>
              <p className="se-admin-meta-hint" style={{ margin: 0 }}>
                {g.pais ? nombreDePais(g.pais) : "—"} · {nombreDeCategoria(g.categoria)} · puntaje {g.calor} · {g.fuentes} fuente{g.fuentes === 1 ? "" : "s"}
                {vista === "publicados" ? ` · publicado ${cuando(g.publicado)}` : ` · borrado ${cuando(g.borrado)} (${motivos[g.motivo_borrado] || g.motivo_borrado || "—"})`}
              </p>
              {g.fijado_hasta || g.editado ? (
                <p className="se-tit-marcas">
                  {g.fijado_hasta ? <span className="se-tit-marca se-tit-marca--fijado">Fijado arriba hasta las {hora(g.fijado_hasta)}</span> : null}
                  {g.editado ? <span className="se-tit-marca">Editado a mano</span> : null}
                </p>
              ) : null}
              <h2 className="se-heading-card" style={{ margin: "0.35rem 0" }}>{g.titulo}</h2>
              <p style={{ margin: 0 }}>{g.resumen}</p>
              <details style={{ marginTop: "0.5rem" }}>
                <summary className="se-admin-meta-hint">En inglés y fuentes</summary>
                <p style={{ margin: "0.5rem 0 0", fontWeight: 600 }}>{g.titulo_en}</p>
                <p style={{ margin: "0.25rem 0 0" }}>{g.resumen_en}</p>
                <ul className="se-admin-meta-hint">
                  {g.notas.map((n, j) => (
                    <li key={`${g.id}-${j}`}>
                      {n.medio} (nivel {n.nivel}, {n.idioma}): {n.titulo}
                    </li>
                  ))}
                </ul>
              </details>
              {vista === "publicados" && borrando === g.id ? (
                <FormularioBorrar motivos={motivos} ocupado={ocupado} onCancelar={() => setBorrando(null)}
                  onBorrar={(motivo, nota) => borrar(g, motivo, nota)} />
              ) : (
                <div className="se-tit-acciones" {...(k === 0 ? ancla("acciones") : {})}>
                  {vista === "publicados" ? (
                    <>
                      <button type="button" className="se-btn se-btn--secondary" onClick={() => setEditando(g)} disabled={ocupado}>
                        Editar
                      </button>
                      <FijarArriba grupo={g} ocupado={ocupado} onFijar={fijar} onQuitar={quitar} />
                      <button type="button" className="se-btn se-btn--secondary" onClick={() => setHistorial(g)}>
                        Historial
                      </button>
                      <button type="button" className="se-btn se-btn--secondary" onClick={() => setBorrando(g.id)} disabled={ocupado}>
                        Borrar
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="se-btn se-btn--secondary" onClick={() => restaurar(g)} disabled={ocupado}>
                        Restaurar
                      </button>
                      <button type="button" className="se-btn se-btn--secondary" onClick={() => setHistorial(g)}>
                        Historial
                      </button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        <Pagination page={lista.pagina} totalPages={lista.paginas} onPageChange={irAPagina} />
        </>
      ) : null}

      <FuentesDeTitulares fuentes={fuentes} onCambio={recargar} anclaje={ancla("fuentes")} verNuevas={verNuevas} />

      <EditarTitular grupo={editando} onCerrar={() => setEditando(null)}
        onGuardado={() => { setEditando(null); recargar(); }} />
      <HistorialTitular grupo={historial} motivos={motivos} onCerrar={() => setHistorial(null)} />
      <ConfirmDialog />
    </main>
  );
};
