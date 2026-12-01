import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { getFiltros, getPiezas } from "../api";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

const FECHAS = [
  ["", "Cualquier fecha"],
  ["hoy", "Hoy"],
  ["ayer", "Ayer"],
  ["7d", "Últimos 7 días"],
];

const cuando = (iso) =>
  iso ? new Date(iso).toLocaleString("es-VE", { timeZone: "America/Caracas", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

const Selector = ({ etiqueta, valor, opciones, todas, onCambiar }) => (
  <label className="se-admin-filters__field">
    <span className="se-form-label">{etiqueta}</span>
    <select className="se-form-control" value={valor} onChange={(e) => onCambiar(e.target.value)}>
      <option value="">{todas}</option>
      {opciones.map((o) => (
        <option key={o.valor} value={o.valor}>
          {o.nombre}
        </option>
      ))}
    </select>
  </label>
);

Selector.propTypes = {
  etiqueta: PropTypes.string.isRequired,
  valor: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  opciones: PropTypes.arrayOf(PropTypes.shape({ valor: PropTypes.oneOfType([PropTypes.string, PropTypes.number]), nombre: PropTypes.string })).isRequired,
  todas: PropTypes.string.isRequired,
  onCambiar: PropTypes.func.isRequired,
};

/**
 * La lista de piezas publicadas, con buscador y filtros (fecha, formato, tema, lugar). La
 * marca «Post hecho» dice qué piezas ya tienen el suyo. Al elegir una, se abre el estudio.
 */
export const SelectorDePieza = ({ elegida, onElegir, recarga }) => {
  const [filtros, setFiltros] = useState({ q: "", fecha: "", formato: "", tema: "", lugar: "" });
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [datos, setDatos] = useState({ items: [], total: 0, por_pagina: 20 });
  const [estado, setEstado] = useState({ cargando: true, error: null });
  const [opciones, setOpciones] = useState({ formatos: [], temas: [], lugares: [] });

  useEffect(() => {
    getFiltros().then(setOpciones).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setFiltros((f) => (f.q === buscar.trim() ? f : { ...f, q: buscar.trim() }));
      setPagina(1);
    }, 300);
    return () => clearTimeout(t);
  }, [buscar]);

  useEffect(() => {
    let vigente = true;
    setEstado({ cargando: true, error: null });
    getPiezas({ ...filtros, pagina })
      .then((d) => {
        if (!vigente) return;
        setDatos((antes) => (pagina > 1 ? { ...d, items: [...antes.items, ...d.items] } : d));
        setEstado({ cargando: false, error: null });
      })
      .catch((err) => vigente && setEstado({ cargando: false, error: adminErrorMessage(err, "No se pudo cargar la lista.") }));
    return () => {
      vigente = false;
    };
  }, [filtros, pagina, recarga]);

  const filtrar = (campo) => (valor) => {
    setFiltros((f) => ({ ...f, [campo]: valor }));
    setPagina(1);
  };

  return (
    <section className="se-estudio-piezas" aria-labelledby="estudio-piezas-titulo" {...ancla("piezas")}>
      <h2 id="estudio-piezas-titulo" className="se-heading-card">
        1. Elija la pieza
      </h2>
      <div className="se-admin-filters">
        <label className="se-admin-filters__field se-admin-filters__field--grow">
          <span className="se-form-label">Buscar por título</span>
          <input type="search" className="se-form-control" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Ej.: Repsol, BCV, dólar…" />
        </label>
        <Selector etiqueta="Fecha" valor={filtros.fecha} opciones={FECHAS.slice(1).map(([valor, nombre]) => ({ valor, nombre }))} todas={FECHAS[0][1]} onCambiar={filtrar("fecha")} />
        <Selector etiqueta="Formato" valor={filtros.formato} opciones={opciones.formatos} todas="Todos" onCambiar={filtrar("formato")} />
        <Selector etiqueta="Tema" valor={filtros.tema} opciones={opciones.temas} todas="Todos" onCambiar={filtrar("tema")} />
        <Selector etiqueta="Lugar" valor={filtros.lugar} opciones={opciones.lugares} todas="Todos" onCambiar={filtrar("lugar")} />
      </div>
      {estado.error ? (
        <p className="se-admin-form-feedback" role="alert">
          {estado.error}
        </p>
      ) : null}
      <p className="se-admin-meta-hint" aria-live="polite">
        {estado.cargando && pagina === 1 ? "Cargando…" : `${datos.total} ${datos.total === 1 ? "pieza publicada" : "piezas publicadas"}`}
      </p>
      <ul className="se-estudio-piezas__lista">
        {datos.items.map((p) => (
          <li key={p.id}>
            <button type="button" className={`se-estudio-pieza${p.id === elegida ? " is-elegida" : ""}`} aria-pressed={p.id === elegida} onClick={() => onElegir(p.id)}>
              {p.foto ? <img src={p.foto} alt="" loading="lazy" width="64" height="64" /> : <span className="se-estudio-pieza__sin-foto" aria-hidden="true" />}
              <span className="se-estudio-pieza__texto">
                <span className="se-estudio-pieza__titulo">{p.titulo}</span>
                <span className="se-admin-meta-hint">
                  {cuando(p.publicada_en)}
                  {p.lugares?.length ? ` · ${p.lugares.join(", ")}` : ""}
                </span>
              </span>
              {p.hecho ? (
                <span className="se-estudio-hecho" title={`Post hecho por ${p.hecho.por} el ${cuando(p.hecho.en)}`}>
                  Post hecho
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      {datos.items.length < datos.total ? (
        <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={estado.cargando} onClick={() => setPagina((n) => n + 1)}>
          {estado.cargando ? "Cargando…" : "Ver más piezas"}
        </button>
      ) : null}
    </section>
  );
};

SelectorDePieza.propTypes = {
  elegida: PropTypes.number,
  onElegir: PropTypes.func.isRequired,
  recarga: PropTypes.number,
};

SelectorDePieza.defaultProps = { elegida: null, recarga: 0 };
