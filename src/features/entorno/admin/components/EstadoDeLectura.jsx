import PropTypes from "prop-types";
import { ancla } from "../../../../lib/guias/guiaLectura";
import { gastoLegible } from "../lecturaUtils";
import { momento, numero } from "../utils";

const Cuenta = ({ valor, nombre, destacada }) => (
  <div className={`se-lec-cuenta${destacada ? " se-lec-cuenta--destacada" : ""}`}>
    <dt>{nombre}</dt>
    <dd className="se-ent-num">{valor}</dd>
  </div>
);

Cuenta.propTypes = { valor: PropTypes.number.isRequired, nombre: PropTypes.string.isRequired, destacada: PropTypes.bool };

/** Un interruptor del Admin: lo que hace, y a la derecha el botón que lo cambia. */
const Interruptor = ({ children, encendido, ocupado, encender, apagar, onCambiar }) => (
  <div className="se-lec-estado__arriba">
    <div>{children}</div>
    {onCambiar && (
      <button type="button" className={`se-btn se-btn--small ${encendido ? "se-btn--secondary" : "se-btn--primary"}`} disabled={ocupado} onClick={() => onCambiar(!encendido)}>
        {ocupado ? "Un momento…" : encendido ? apagar : encender}
      </button>
    )}
  </div>
);

Interruptor.propTypes = {
  children: PropTypes.node.isRequired,
  encendido: PropTypes.bool.isRequired,
  ocupado: PropTypes.bool.isRequired,
  encender: PropTypes.string.isRequired,
  apagar: PropTypes.string.isRequired,
  onCambiar: PropTypes.func,
};

/** Lo que la IA no pudo leer, con su último fallo y, para el Admin, el botón de reintentar. */
const Fallos = ({ sinLeer, ultimoError, ocupado, onReintentar }) => {
  if (!sinLeer && !ultimoError) return null;
  return (
    <div className="se-lec-alerta se-lec-fallos" role="status">
      <p>
        {sinLeer > 0
          ? `${sinLeer} noticia${sinLeer === 1 ? "" : "s"} que la IA no pudo leer después de tres intentos.`
          : "La IA falló en su último intento; lo vuelve a intentar sola en la próxima vuelta."}
        {ultimoError ? ` Lo que contestó: «${ultimoError}».` : ""}
      </p>
      {sinLeer > 0 && onReintentar && (
        <button type="button" className="se-btn se-btn--small se-btn--secondary" disabled={ocupado} onClick={onReintentar}>
          {ocupado ? "Un momento…" : "Reintentar"}
        </button>
      )}
    </div>
  );
};

Fallos.propTypes = { sinLeer: PropTypes.number.isRequired, ultimoError: PropTypes.string, ocupado: PropTypes.bool.isRequired, onReintentar: PropTypes.func };

/**
 * Arriba de «Lectura de noticias»: si la lectura automática está encendida y si entran
 * también los titulares de Última hora y las noticias de los medios que Última hora no
 * publicó (los tres botones, solo para el Admin: gastan), si
 * la IA puede leer, lo gastado en el mes, las cuentas de lo leído y lo que falló.
 * `ocupado` dice qué botón está trabajando: «activa», «titulares», «medios» o «reintentar».
 */
export const EstadoDeLectura = ({ estado, esAdmin, ocupado, onEncender, onTitulares, onMedios, onReintentar }) => {
  const { activa, titulares, medios, ia, publicaciones, hechos, asuntos, origenes, por_vuelta: porVuelta, ultima_lectura: ultima } = estado;
  return (
    <section className="se-ent-bloque se-lec-estado" aria-label="Estado de la lectura" {...ancla("estado")}>
      <Interruptor encendido={activa} ocupado={ocupado === "activa"} encender="Encender la lectura" apagar="Apagar la lectura" onCambiar={esAdmin ? onEncender : undefined}>
        <p className={`se-lec-luz se-lec-luz--${activa ? "encendida" : "apagada"}`}>
          <span className="se-lec-luz__punto" aria-hidden="true" />
          Lectura automática {activa ? "encendida" : "apagada"}
        </p>
        <p className="se-ent-dato">
          {activa
            ? `Entra lo que se publica sobre Venezuela y la IA lee hasta ${porVuelta} noticias por vuelta: cada dos minutos mientras queda cola, cada diez después.`
            : "Nada se lee ni se gasta hasta que un Admin la encienda."}
          {ultima ? ` Última lectura: ${momento(ultima)}.` : ""}
        </p>
        {!ia.disponible && <p className="se-lec-alerta">{ia.motivo}</p>}
      </Interruptor>
      <div className="se-lec-titulares" {...ancla("titulares")}>
        <Interruptor encendido={titulares} ocupado={ocupado === "titulares"} encender="Sumar los titulares" apagar="Dejar de sumarlos" onCambiar={esAdmin ? onTitulares : undefined}>
          <p className="se-lec-titulares__nombre">Titulares de Última hora: {titulares ? "entran" : "no entran"}</p>
          <p className="se-ent-dato">
            {titulares
              ? "Cada titular sobre Venezuela entra como un hecho contado por varios medios. Al dejar de sumarlos, los que no se hayan leído salen de la cola."
              : "Son varias veces más que las noticias del sitio, así que el gasto de la IA sube en la misma medida. Cuentan solo con la lectura encendida."}
          </p>
        </Interruptor>
      </div>
      {typeof medios === "boolean" && (
        <div className="se-lec-titulares" {...ancla("medios")}>
          <Interruptor encendido={medios} ocupado={ocupado === "medios"} encender="Sumar los medios" apagar="Dejar de sumarlos" onCambiar={esAdmin ? onMedios : undefined}>
            <p className="se-lec-titulares__nombre">Noticias de los medios: {medios ? "entran" : "no entran"}</p>
            <p className="se-ent-dato">
              {medios
                ? "Lo que cuentan varios medios sobre Venezuela entra aunque Última hora no lo publique, con un tope al día. Al dejar de sumarlo, lo que no se haya leído sale de la cola."
                : "El termómetro solo ve lo que publica el sitio y lo que sale en Última hora. Cuentan solo con la lectura encendida."}
            </p>
          </Interruptor>
        </div>
      )}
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
        {origenes ? ` · han entrado ${numero(origenes.sitio, 0)} del sitio, ${numero(origenes.titulares, 0)} de Última hora y ${numero(origenes.medios ?? 0, 0)} de los medios` : ""}
        {publicaciones.repetida > 0 ? ` · ${numero(publicaciones.repetida, 0)} ${publicaciones.repetida === 1 ? "publicación repetida" : "publicaciones repetidas"}, que no se leen: otra ya cuenta lo mismo` : ""}
      </p>
      <Fallos sinLeer={publicaciones.error} ultimoError={estado.ultimo_error} ocupado={ocupado === "reintentar"} onReintentar={esAdmin ? onReintentar : undefined} />
    </section>
  );
};

EstadoDeLectura.propTypes = {
  estado: PropTypes.shape({
    activa: PropTypes.bool.isRequired,
    titulares: PropTypes.bool,
    medios: PropTypes.bool,
    por_vuelta: PropTypes.number,
    ultima_lectura: PropTypes.string,
    ultimo_error: PropTypes.string,
    ia: PropTypes.object.isRequired,
    publicaciones: PropTypes.object.isRequired,
    origenes: PropTypes.object,
    hechos: PropTypes.object.isRequired,
    asuntos: PropTypes.number.isRequired,
  }).isRequired,
  esAdmin: PropTypes.bool.isRequired,
  ocupado: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onEncender: PropTypes.func.isRequired,
  onTitulares: PropTypes.func.isRequired,
  onMedios: PropTypes.func.isRequired,
  onReintentar: PropTypes.func.isRequired,
};
