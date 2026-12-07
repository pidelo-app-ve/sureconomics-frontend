import PropTypes from "prop-types";
import { ErrorState, LoadingState } from "../../../../ui";
import { Plegable } from "../../../../components/admin/Plegable";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import {
  SIN_TASA,
  alAnio,
  avisoDelEmbi,
  curvaDeTasa,
  fechaCorta,
  insumosDeLaTasa,
  lecturasDeLaTasa,
  peso,
  pp,
  ppConSigno,
} from "../utils";
import { useDecimales } from "../decimales";
import { Curva } from "./Curva";

/** Las cuatro lecturas con su peso; la que no tiene dato lo dice y su peso pasa a las demás. */
const Lecturas = ({ tasa }) => {
  const dec = useDecimales();
  return (
    <table className="se-ent-tabla">
      <caption className="se-ent-subtitulo">Las cuatro lecturas, en puntos porcentuales (pp)</caption>
      <thead>
        <tr>
          <th scope="col">Lectura</th>
          <th scope="col">Valor</th>
          <th scope="col">Peso en el método</th>
          <th scope="col">Peso que le toca hoy</th>
        </tr>
      </thead>
      <tbody>
        {lecturasDeLaTasa(tasa).map((l) => (
          <tr key={l.clave} className={l.sinDato ? "is-vacia" : ""}>
            <th scope="row">
              {l.nombre}
              <span className="se-ent-dato">{l.explica}</span>
            </th>
            {l.sinDato ? (
              <td colSpan={3}>Sin dato; su peso ({peso(l.peso)}) se reparte entre las demás</td>
            ) : (
              <>
                <td>{pp(l.valor, dec)}</td>
                <td>{peso(l.peso)}</td>
                <td>{l.efectivo === null ? "—" : peso(l.efectivo)}</td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

Lecturas.propTypes = { tasa: PropTypes.object.isRequired };

/** El aviso de que el último riesgo país se está quedando viejo; en rojo si ya pierde peso. */
const AvisoDelEmbi = ({ tasa }) => {
  const aviso = avisoDelEmbi(tasa);
  if (!aviso) return null;
  return (
    <p className={`se-ent-nota se-ent-aviso-embi${aviso.grave ? " is-grave" : ""}`} role={aviso.grave ? "alert" : "status"}>
      {aviso.texto}
    </p>
  );
};

AvisoDelEmbi.propTypes = { tasa: PropTypes.object.isRequired };

/** De la base a la tasa, como una cuenta, y lo que debe rendir un proyecto. */
const Cuenta = ({ tasa }) => {
  const dec = useDecimales();
  return (
    <>
      <dl className="se-ent-cuenta">
        <div>
          <dt>Base (las lecturas, con su peso)</dt>
          <dd>{pp(tasa.base, 2)}</dd>
        </div>
        <div>
          <dt>Ajuste por el entorno</dt>
          <dd>{ppConSigno(tasa.ajuste_entorno, 2)}</dd>
        </div>
        <div>
          <dt>Ajuste por la moneda</dt>
          <dd>{ppConSigno(tasa.ajuste_moneda, 2)}</dd>
        </div>
        <div className="se-ent-cuenta__total">
          <dt>Tasa de Riesgo Venezuela</dt>
          <dd>{pp(tasa.tasa, 2)}</dd>
        </div>
        <div>
          <dt>Rango</dt>
          <dd>
            {pp(tasa.rango?.[0], dec)} a {pp(tasa.rango?.[1], dec)}
          </dd>
        </div>
        <div>
          <dt>Rendimiento mínimo exigido en dólares</dt>
          <dd>{alAnio(tasa.rendimiento_minimo_usd, undefined, dec)}</dd>
        </div>
        <div>
          <dt>Rendimiento mínimo exigido en bolívares</dt>
          <dd>{alAnio(tasa.rendimiento_bolivares, "Sin dato de inflación para ese día", dec)}</dd>
        </div>
      </dl>
      {tasa.rendimiento_bolivares !== null && tasa.rendimiento_bolivares !== undefined ? (
        <p className="se-ent-nota se-ent-cuenta__nota">
          En bolívares sale tan alto por la inflación: además de lo que pide en dólares, el proyecto tiene que ganar lo que el bolívar
          pierde por la subida de precios.
        </p>
      ) : null}
    </>
  );
};

Cuenta.propTypes = { tasa: PropTypes.object.isRequired };

/**
 * La Tasa de Riesgo desglosada (`/tasa` del día elegido) y su curva con el rango
 * (`/tasa/historia`). Cada mitad tiene su propio estado: si falla la curva, la cuenta se ve.
 */
export const TasaDesglosada = ({ pedido, historia, fecha, comparada, onFecha }) => {
  const dec = useDecimales();
  const tasa = pedido.datos;
  const curva = historia.datos ? curvaDeTasa(historia.datos) : null;
  const describir = (i) => {
    const p = historia.datos.serie[i];
    if (p.tasa === null || p.tasa === undefined) return ["Sin tasa ese día"];
    return [`Tasa: ${pp(p.tasa, dec)}`, `Base: ${pp(p.base, dec)}`, `Rango: ${pp(p.minimo, dec)} a ${pp(p.maximo, dec)}`];
  };

  return (
    <section className="se-ent-bloque" aria-labelledby="se-ent-desglose-t" {...ancla("desglose")}>
      <h2 className="se-ent-bloque__titulo" id="se-ent-desglose-t">
        La Tasa de Riesgo por dentro
      </h2>
      <div className="se-ent-desglose">
        <div aria-busy={pedido.estado === "cargando"}>
          {/* Un 404 es un día sin tasa, no un fallo: se dice en su sitio y la página sigue. */}
          {pedido.estado === "error" && pedido.error?.status === 404 ? (
            <p className="se-ent-nota">{SIN_TASA}</p>
          ) : pedido.estado === "error" ? (
            <ErrorState title="No se pudo cargar la tasa de ese día." error={adminErrorMessage(pedido.error)} onRetry={pedido.recargar} />
          ) : !tasa ? (
            <LoadingState title="Cargando la tasa…" />
          ) : (
            <>
              <Lecturas tasa={tasa} />
              <AvisoDelEmbi tasa={tasa} />
              <Cuenta tasa={tasa} />
              <Plegable titulo="Datos de entrada" resumen={`Del ${fechaCorta(tasa.fecha, true)}`}>
                <dl className="se-ent-pares se-ent-pares--lista">
                  {insumosDeLaTasa(tasa.insumos).map(([nombre, valor]) => (
                    <div key={nombre}>
                      <dt>{nombre}</dt>
                      <dd>{valor}</dd>
                    </div>
                  ))}
                </dl>
              </Plegable>
            </>
          )}
        </div>
        <div>
          <h3 className="se-ent-subtitulo">La tasa día a día</h3>
          {historia.estado === "error" ? (
            <ErrorState
              title="No se pudo cargar la curva de la tasa."
              error={adminErrorMessage(historia.error)}
              onRetry={historia.recargar}
            />
          ) : !curva ? (
            <LoadingState title="Cargando la curva…" />
          ) : (
            <>
              <ul className="se-ent-leyenda">
                <li className="se-ent-leyenda__tasa">Tasa</li>
                <li className="se-ent-leyenda__base">Base</li>
                <li className="se-ent-leyenda__rango">Rango</li>
              </ul>
              <Curva
                fechas={curva.fechas}
                series={curva.series}
                banda={curva.banda}
                fechaElegida={fecha}
                fechaComparada={comparada}
                onElegir={onFecha}
                alto={220}
                etiqueta="Tasa de Riesgo Venezuela día a día, en puntos porcentuales, con su rango"
                describir={describir}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
};

TasaDesglosada.propTypes = {
  pedido: PropTypes.shape({ estado: PropTypes.string, datos: PropTypes.object, error: PropTypes.any, recargar: PropTypes.func }).isRequired,
  historia: PropTypes.shape({ estado: PropTypes.string, datos: PropTypes.object, error: PropTypes.any, recargar: PropTypes.func })
    .isRequired,
  fecha: PropTypes.string,
  comparada: PropTypes.string,
  onFecha: PropTypes.func.isRequired,
};

TasaDesglosada.defaultProps = { fecha: null, comparada: null };
