import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { getFiltros, getPiezas } from "../api";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";
import { Paso } from "./Paso";

const { ancla } = recorridoEstudio;

const FECHAS = [
  ["hoy", "Hoy"],
  ["ayer", "Ayer"],
  ["7d", "Últimos 7 días"],
];

const cuando = (iso) =>
  iso ? new Date(iso).toLocaleString("es-VE", { timeZone: "America/Caracas", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

const Filtro = ({ etiqueta, valor, opciones, todas, onCambiar }) => (
  <label className="se-estudio-filtro">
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

Filtro.propTypes = {
  etiqueta: PropTypes.string.isRequired,
  valor: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  opciones: PropTypes.arrayOf(PropTypes.shape({ valor: PropTypes.oneOfType([PropTypes.string, PropTypes.number]), nombre: PropTypes.string })).isRequired,
  todas: PropTypes.string.isRequired,
  onCambiar: PropTypes.func.isRequired,
};

/** El buscador y los filtros en una fila, y la lista de piezas publicadas con su marca de «Post hecho». */
const ListaDePiezas = ({ elegida, onElegir, recarga }) => {
  const [filtros, setFiltros] = useState({ q: "", fecha: "", formato: "", tema: "", lugar: "" });
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [datos, setDatos] = useState({ items: [], total: 0 });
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
    <>
      <div className="se-estudio-filtros">
        <label className="se-estudio-filtro se-estudio-filtro--buscar">
          <span className="se-form-label">Buscar por título</span>
          <input type="search" className="se-form-control" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Ej.: Repsol, BCV, dólar…" />
        </label>
        <Filtro etiqueta="Fecha" valor={filtros.fecha} opciones={FECHAS.map(([valor, nombre]) => ({ valor, nombre }))} todas="Cualquiera" onCambiar={filtrar("fecha")} />
        <Filtro etiqueta="Formato" valor={filtros.formato} opciones={opciones.formatos} todas="Todos" onCambiar={filtrar("formato")} />
        <Filtro etiqueta="Tema" valor={filtros.tema} opciones={opciones.temas} todas="Todos" onCambiar={filtrar("tema")} />
        <Filtro etiqueta="Lugar" valor={filtros.lugar} opciones={opciones.lugares} todas="Todos" onCambiar={filtrar("lugar")} />
      </div>
      {estado.error ? (
        <p className="se-admin-form-feedback" role="alert">
          {estado.error}
        </p>
      ) : null}
      <p className="se-estudio-nota-chica" aria-live="polite">
        {estado.cargando && pagina === 1 ? "Cargando…" : `${datos.total} ${datos.total === 1 ? "pieza publicada" : "piezas publicadas"}`}
      </p>
      <ul className="se-estudio-piezas__lista">
        {datos.items.map((p) => (
          <li key={p.id}>
            <button type="button" className={`se-estudio-pieza${p.id === elegida ? " is-elegida" : ""}`} aria-pressed={p.id === elegida} onClick={() => onElegir(p.id, p.titulo)}>
              {p.foto ? <img src={p.foto} alt="" loading="lazy" width="56" height="56" /> : <span className="se-estudio-pieza__sin-foto" aria-hidden="true" />}
              <span className="se-estudio-pieza__texto">
                <span className="se-estudio-pieza__titulo">{p.titulo}</span>
                <span className="se-estudio-nota-chica">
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
    </>
  );
};

ListaDePiezas.propTypes = { elegida: PropTypes.number, onElegir: PropTypes.func.isRequired, recarga: PropTypes.number };
ListaDePiezas.defaultProps = { elegida: null, recarga: 0 };

/**
 * Paso 1: la pieza. Con una ya elegida, el paso se pliega en «Pieza: título · Cambiar»;
 * «Cambiar» vuelve a abrir la lista (la pieza abierta sigue hasta que se elija otra).
 */
export const PasoPieza = ({ elegida, titulo, url, abierto, onElegir, onCambiar, onCerrar, recarga }) => {
  const plegado = Boolean(elegida) && !abierto;
  return (
    <Paso
      n={1}
      id="estudio-paso-pieza"
      titulo="Pieza"
      className={plegado ? "se-estudio-paso--plegado" : ""}
      accion={
        elegida && abierto ? (
          <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={onCerrar}>
            Seguir con la elegida
          </button>
        ) : null
      }
      {...ancla("piezas")}
    >
      {plegado ? (
        <p className="se-estudio-resumen">
          {url ? (
            <a href={url} target="_blank" rel="noreferrer">
              {titulo}
            </a>
          ) : (
            <strong>{titulo}</strong>
          )}
          <span aria-hidden="true"> · </span>
          <button type="button" className="se-estudio-enlace" onClick={onCambiar}>
            Cambiar
          </button>
        </p>
      ) : (
        <ListaDePiezas elegida={elegida} onElegir={onElegir} recarga={recarga} />
      )}
    </Paso>
  );
};

PasoPieza.propTypes = {
  elegida: PropTypes.number,
  titulo: PropTypes.string,
  url: PropTypes.string,
  abierto: PropTypes.bool.isRequired,
  onElegir: PropTypes.func.isRequired,
  onCambiar: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
  recarga: PropTypes.number,
};

PasoPieza.defaultProps = { elegida: null, titulo: "", url: null, recarga: 0 };
