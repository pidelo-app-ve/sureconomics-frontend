import PropTypes from "prop-types";
import { BRAND } from "../../config/sitio";
import { formatearNumero } from "../../i18n/motor";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { Escudo } from "./MarcadorLvbp";

/**
 * La tabla de `/lvbp`, según la ronda que se juega (`ronda`, lo dice el servidor):
 *
 * - **Ronda regular y comodín**: la de los ocho equipos.
 * - **Round Robin** (desde enero): la de los cinco clasificados, que empiezan de cero, con
 *   una línea bajo el segundo, que es el último que va a la final. Debajo, plegada, cómo
 *   terminó la ronda regular.
 * - **Final**: encima de todo, cuántos juegos ha ganado cada finalista.
 */

/** Juegos detrás como en el béisbol: «—» el líder, «½», «1», «1½»… (nunca «0½»). */
export const juegosDetras = (jd) => {
  if (!jd) return "—";
  const enteros = Math.floor(jd);
  const medio = jd - enteros >= 0.5 ? "½" : "";
  return `${enteros || ""}${medio}` || "—";
};

const COLUMNAS = ["jj", "g", "p", "pct", "jd"];

/** Los que van a la final: los dos primeros del Round Robin. */
const A_LA_FINAL = 2;

const jugados = (filas = []) => filas.some((f) => f.g + f.p > 0);

const Tabla = ({ filas, corte, titulo }) => {
  const { t } = useIdioma();
  return (
    <div className="se-lvbp-pagina__tabla-caja">
      <table className="se-lvbp-tabla" aria-labelledby={titulo}>
        <thead>
          <tr>
            <th scope="col" className="se-lvbp-tabla__equipo">{t("lvbp.tabla.equipo")}</th>
            {COLUMNAS.map((c) => (
              <th key={c} scope="col">{t(`lvbp.tabla.${c}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr
              key={f.sigla}
              className={[
                f.posicion === corte ? "se-lvbp-tabla__corte" : "",
                f.clasificado === false ? "se-lvbp-tabla__fuera" : "",
              ].filter(Boolean).join(" ") || undefined}
            >
              <th scope="row" className="se-lvbp-tabla__equipo">
                <span className="se-lvbp-tabla__pos">{f.posicion}</span>
                <Escudo sigla={f.sigla} tamano={24} />
                <span>
                  <span className="se-lvbp-tabla__nombre" title={f.nombre}>{f.corto}</span>
                  {f.clasificado === false ? <span className="se-lvbp-tabla__nota">{t("lvbp.rondas.eliminado")}</span> : null}
                </span>
              </th>
              <td>{formatearNumero(f.g + f.p)}</td>
              <td>{formatearNumero(f.g)}</td>
              <td>{formatearNumero(f.p)}</td>
              <td>{f.pct_texto}</td>
              <td>{juegosDetras(f.jd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
Tabla.propTypes = {
  filas: PropTypes.arrayOf(PropTypes.object).isRequired,
  corte: PropTypes.number,
  titulo: PropTypes.string.isRequired,
};
Tabla.defaultProps = { corte: null };

/** Cómo va la final: los dos equipos y los juegos que ha ganado cada uno. */
const SerieFinal = ({ final }) => {
  const { t } = useIdioma();
  const campeon = final.equipos.find((e) => e.sigla === final.campeon);
  return (
    <section className="se-lvbp-final" aria-labelledby="lvbp-final">
      <h2 id="lvbp-final" className="se-lvbp-pagina__h2">{t("lvbp.rondas.final.titulo")}</h2>
      <ol className="se-lvbp-final__equipos">
        {final.equipos.map((e) => (
          <li key={e.sigla} className={`se-lvbp-final__equipo${campeon && campeon !== e ? " se-lvbp-final__equipo--fuera" : ""}`}>
            <Escudo sigla={e.sigla} tamano={40} />
            <span className="se-lvbp-final__nombre">{e.nombre}</span>
            <span className="se-lvbp-final__ganados">{formatearNumero(e.ganados)}</span>
          </li>
        ))}
      </ol>
      <p className="se-lvbp-pagina__leyenda">
        {campeon ? t("lvbp.rondas.final.campeon", { equipo: campeon.nombre }) : t("lvbp.rondas.final.nota")}
      </p>
    </section>
  );
};
SerieFinal.propTypes = {
  final: PropTypes.shape({
    equipos: PropTypes.arrayOf(PropTypes.object).isRequired,
    campeon: PropTypes.string,
  }).isRequired,
};

/** La columna de la derecha de `/lvbp`. */
export const TablasLvbp = ({ datos }) => {
  const { t } = useIdioma();
  const regular = datos.tabla_regular ?? [];
  const deCinco = regular.length > 0;
  return (
    <aside className="se-lvbp-pagina__tabla" aria-labelledby="lvbp-tabla">
      {datos.final ? <SerieFinal final={datos.final} /> : null}
      <h2 id="lvbp-tabla" className="se-lvbp-pagina__h2">{deCinco ? t("lvbp.ronda.round_robin") : t("lvbp.tabla.titulo")}</h2>
      {deCinco ? <p className="se-lvbp-pagina__leyenda">{t("lvbp.rondas.queEs")}</p> : null}
      <Tabla filas={datos.tabla ?? []} corte={deCinco && jugados(datos.tabla) ? A_LA_FINAL : null} titulo="lvbp-tabla" />
      {datos.ronda === "desempate" ? <p className="se-lvbp-pagina__leyenda">{t("lvbp.rondas.extra")}</p> : null}
      {deCinco ? (
        <details className="se-lvbp-regular">
          <summary id="lvbp-regular">{t("lvbp.rondas.regularCerrada")}</summary>
          <p className="se-lvbp-pagina__leyenda">{t("lvbp.rondas.comoSeClasifica")}</p>
          <Tabla filas={regular} titulo="lvbp-regular" />
        </details>
      ) : null}
      <p className="se-lvbp-pagina__leyenda">{t("lvbp.tabla.leyenda")}</p>
      <p className="se-lvbp-pagina__leyenda">{t("lvbp.tabla.nota", { marca: BRAND.name })}</p>
    </aside>
  );
};
TablasLvbp.propTypes = { datos: PropTypes.object.isRequired };
