import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaLectura";
import { gastoLegible } from "../lecturaUtils";
import { momento } from "../utils";

const Cuenta = ({ valor, nombre, destacada }) => (
  <div className={`se-lec-cuenta${destacada ? " se-lec-cuenta--destacada" : ""}`}>
    <dt>{nombre}</dt>
    <dd className="se-ent-num">{valor}</dd>
  </div>
);

Cuenta.propTypes = { valor: PropTypes.number.isRequired, nombre: PropTypes.string.isRequired, destacada: PropTypes.bool };

/**
 * Arriba de «Lectura de noticias»: si la lectura automática está encendida (y el botón de
 * encenderla o apagarla, solo para el Admin: gasta), si la IA puede leer, lo gastado en el
 * mes y las cuentas de lo leído.
 */
export const EstadoDeLectura = ({ estado, esAdmin, ocupado, onEncender }) => {
  const { activa, ia, publicaciones, hechos, asuntos, por_vuelta: porVuelta, ultima_lectura: ultima } = estado;
  return (
    <section className="se-ent-bloque se-lec-estado" aria-label="Estado de la lectura" {...ancla("estado")}>
      <div className="se-lec-estado__arriba">
        <div>
          <p className={`se-lec-luz se-lec-luz--${activa ? "encendida" : "apagada"}`}>
            <span className="se-lec-luz__punto" aria-hidden="true" />
            Lectura automática {activa ? "encendida" : "apagada"}
          </p>
          <p className="se-ent-dato">
            {activa
              ? `Cada diez minutos entra lo que se publica sobre Venezuela y la IA lee hasta ${porVuelta} noticias pendientes.`
              : "Nada se lee ni se gasta hasta que un Admin la encienda."}
            {ultima ? ` Última lectura: ${momento(ultima)}.` : ""}
          </p>
          {!ia.disponible && <p className="se-lec-alerta">{ia.motivo}</p>}
        </div>
        {esAdmin && (
          <button type="button" className={`se-btn se-btn--small ${activa ? "se-btn--secondary" : "se-btn--primary"}`} disabled={ocupado} onClick={() => onEncender(!activa)}>
            {ocupado ? "Un momento…" : activa ? "Apagar la lectura" : "Encender la lectura"}
          </button>
        )}
      </div>
      <dl className="se-lec-cuentas">
        <Cuenta valor={publicaciones.pendiente} nombre="Por leer" />
        <Cuenta valor={publicaciones.clasificada + publicaciones.ajena} nombre="Leídas" />
        <Cuenta valor={hechos.por_revisar} nombre="Hechos por revisar" destacada={hechos.por_revisar > 0} />
        <Cuenta valor={hechos.aplicados_solos} nombre="Aplicados solos" />
        <Cuenta valor={hechos.aprobados} nombre="Aprobados" />
        <Cuenta valor={asuntos} nombre="Asuntos abiertos" />
      </dl>
      <p className="se-ent-dato se-lec-gasto">
        Gasto de la lectura este mes: <strong className="se-ent-num">{gastoLegible(ia)}</strong>
        {ia.modelo ? ` · modelo ${ia.modelo}` : ""}
        {publicaciones.error > 0 ? ` · ${publicaciones.error} noticia(s) que la IA no pudo leer` : ""}
      </p>
    </section>
  );
};

EstadoDeLectura.propTypes = {
  estado: PropTypes.shape({
    activa: PropTypes.bool.isRequired,
    por_vuelta: PropTypes.number,
    ultima_lectura: PropTypes.string,
    ia: PropTypes.object.isRequired,
    publicaciones: PropTypes.object.isRequired,
    hechos: PropTypes.object.isRequired,
    asuntos: PropTypes.number.isRequired,
  }).isRequired,
  esAdmin: PropTypes.bool.isRequired,
  ocupado: PropTypes.bool.isRequired,
  onEncender: PropTypes.func.isRequired,
};
