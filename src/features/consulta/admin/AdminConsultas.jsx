import { useCallback, useEffect, useState } from "react";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { ErrorState, LoadingState } from "../../../ui";
import { ancla, recorridoConsultas } from "../../../lib/guias/guiaConsultas";
import { descargar, getConsultas, getResumen, setAbierta } from "./api";
import { ResumenDeConsulta } from "./ResumenDeConsulta";
import "./consultas-admin.css";

/**
 * «Consultas»: los cuestionarios privados (aparte de SurEconomics, solo con el enlace) y
 * sus respuestas anónimas. Solo para administradores: copiar el enlace, abrir o cerrar,
 * mirar el resumen y descargar todo en Excel o CSV, con filtros de fecha, de validez y
 * de versión del cuestionario (si hay respuestas de más de una).
 */
export const AdminConsultas = () => {
  const [consultas, setConsultas] = useState(null);
  const [error, setError] = useState(null);
  const [filtros, setFiltros] = useState({ desde: "", hasta: "", soloValidas: false, version: "" });
  const [resumen, setResumen] = useState(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState("");
  const actual = consultas?.[0] ?? null;
  const versiones = actual?.versiones ?? [];

  const cargar = useCallback(async () => {
    try {
      setConsultas(await getConsultas());
    } catch (err) {
      setError(err);
    }
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);
  useEffect(() => {
    if (!actual) return;
    getResumen(actual.id, filtros).then(setResumen).catch(() => setResumen(null));
  }, [actual, filtros]);

  const enlace = actual ? `${window.location.origin}${actual.ruta}` : "";
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setAviso("Enlace copiado.");
    } catch {
      setAviso("No se pudo copiar: selecciónelo y cópielo a mano.");
    }
  };
  const alternar = async () => {
    setOcupado("estado");
    try {
      const nueva = await setAbierta(actual.id, !actual.abierta);
      setConsultas((prev) => prev.map((c) => (c.id === nueva.id ? nueva : c)));
    } catch (err) {
      setAviso(err?.message || "No se pudo cambiar.");
    } finally {
      setOcupado("");
    }
  };
  const bajar = async (formato) => {
    setOcupado(formato);
    setAviso("");
    try {
      await descargar(actual, formato, filtros);
    } catch (err) {
      setAviso(err?.message || "No se pudo descargar.");
    } finally {
      setOcupado("");
    }
  };
  const filtro = (k) => (e) => setFiltros((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <main role="main">
      <CabeceraDePagina
        titulo="Consultas"
        explica="Cuestionarios privados, aparte de SurEconomics: solo con el enlace y con respuestas anónimas."
        guia={recorridoConsultas}
      />
      {error ? <ErrorState title="No se pudieron cargar las consultas" description={error.message} /> : null}
      {!consultas && !error ? <LoadingState label="Cargando consultas…" /> : null}
      {consultas && !actual ? <p className="se-text-body">No hay consultas creadas.</p> : null}
      {actual ? (
        <>
          <div className="se-admin-filters" {...ancla("filtros")}>
            <label className="se-admin-filters__field">
              <span className="se-form-label">Desde</span>
              <input type="date" className="se-form-control" value={filtros.desde} onChange={filtro("desde")} />
            </label>
            <label className="se-admin-filters__field">
              <span className="se-form-label">Hasta</span>
              <input type="date" className="se-form-control" value={filtros.hasta} onChange={filtro("hasta")} />
            </label>
            {versiones.length > 1 ? (
              <label className="se-admin-filters__field">
                <span className="se-form-label">Versión del cuestionario</span>
                <select className="se-form-control" value={filtros.version} onChange={filtro("version")}>
                  <option value="">Todas</option>
                  {versiones.map((v) => (
                    <option key={v} value={v}>
                      Versión {v}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="se-admin-filters__check">
              <input type="checkbox" checked={filtros.soloValidas} onChange={filtro("soloValidas")} />
              <span>
                Solo válidas
                <em>completas y con la pregunta de atención acertada</em>
              </span>
            </label>
          </div>

          <section className="se-admin-card" {...ancla("consulta")}>
            <h2 className="se-admin-card__title">{actual.titulo}</h2>
            <p className="se-admin-meta-hint">
              {actual.abierta ? "Abierta: el enlace funciona." : "Cerrada: el enlace dice que no existe."}
            </p>
            <div className="cpa-enlace">
              <input className="se-form-control" readOnly value={enlace} onFocus={(e) => e.target.select()} aria-label="Enlace de la consulta" />
              <button type="button" className="se-btn se-btn--secondary" onClick={copiar}>
                Copiar enlace
              </button>
              <button type="button" className="se-btn se-btn--secondary" onClick={alternar} disabled={ocupado === "estado"}>
                {actual.abierta ? "Cerrar consulta" : "Abrir consulta"}
              </button>
            </div>
            <dl className="cpa-cifras">
              <div><dt>Respuestas</dt><dd>{actual.total}</dd></div>
              <div><dt>Completas</dt><dd>{actual.completas}</dd></div>
              <div><dt>Fuera del público</dt><dd>{actual.fuera_de_marco}</dd></div>
              <div><dt>Atención fallada</dt><dd>{actual.atencion_fallida}</dd></div>
            </dl>
            <div className="cpa-descargas" {...ancla("descargas")}>
              <button type="button" className="se-btn se-btn--primary" onClick={() => bajar("xlsx")} disabled={Boolean(ocupado)}>
                {ocupado === "xlsx" ? "Preparando…" : "Descargar respuestas (Excel)"}
              </button>
              <button type="button" className="se-btn se-btn--secondary" onClick={() => bajar("csv")} disabled={Boolean(ocupado)}>
                {ocupado === "csv" ? "Preparando…" : "Descargar CSV"}
              </button>
            </div>
            {aviso ? <p className="se-admin-meta-hint" role="status">{aviso}</p> : null}
          </section>

          <ResumenDeConsulta resumen={resumen} />
        </>
      ) : null}
      <RecorridoVista recorrido={recorridoConsultas} />
    </main>
  );
};
