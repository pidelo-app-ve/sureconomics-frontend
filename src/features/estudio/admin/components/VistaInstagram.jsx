import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { dibujarPost } from "../dibujo";
import { ALTO, ANCHO, cortarComoInstagram } from "../utils";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

/** Iconos propios, de trazo, a la manera de los del feed (sin imágenes de Meta). */
const Icono = ({ d, etiqueta }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" role="img" aria-label={etiqueta} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

Icono.propTypes = { d: PropTypes.string.isRequired, etiqueta: PropTypes.string.isRequired };

const CORAZON = "M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z";
const BURBUJA = "M20.5 12a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.1-4.2A8.5 8.5 0 1 1 20.5 12z";
const AVION = "M21.5 3.5 10.2 13.8M21.5 3.5 14.6 20.5l-4.4-6.7-6.7-4.4z";
const MARCADOR = "M6 3.5h12v17l-6-4.6-6 4.6z";

/**
 * Cómo se verá el post en el feed de Instagram: un teléfono dibujado con CSS, la cabecera
 * con el avatar y «sur_economics», la imagen (el mismo post, dibujado aparte para que no
 * salga el contorno de lo que se está moviendo), los botones y el copy cortado con «… más»
 * como lo corta Instagram (se despliega al pulsarlo).
 */
export const VistaInstagram = ({ datos, copy, avatarUrl }) => {
  const mini = useRef(null);
  const [abierto, setAbierto] = useState(false);
  const { visible, cortado } = cortarComoInstagram(copy);

  useEffect(() => {
    if (mini.current) dibujarPost(mini.current.getContext("2d"), { ...datos, seleccion: null });
  }, [datos]);

  useEffect(() => setAbierto(false), [copy]);

  return (
    <section className="se-estudio-bloque" aria-labelledby="estudio-vista-titulo" {...ancla("vista")}>
      <h2 id="estudio-vista-titulo" className="se-heading-card">
        Así se verá en Instagram
      </h2>
      <div className="se-ig-telefono">
        <div className="se-ig-pantalla">
          <div className="se-ig-cabecera">
            <span className="se-ig-avatar" aria-hidden="true">
              {avatarUrl ? <img src={avatarUrl} alt="" /> : "SurE"}
            </span>
            <strong>sur_economics</strong>
            <span className="se-ig-mas" aria-hidden="true">
              ···
            </span>
          </div>
          <canvas ref={mini} width={ANCHO} height={ALTO} className="se-ig-imagen" role="img" aria-label="La imagen del post" />
          <div className="se-ig-acciones">
            <Icono d={CORAZON} etiqueta="Me gusta" />
            <Icono d={BURBUJA} etiqueta="Comentar" />
            <Icono d={AVION} etiqueta="Compartir" />
            <span className="se-ig-guardar">
              <Icono d={MARCADOR} etiqueta="Guardar" />
            </span>
          </div>
          <p className="se-ig-copy">
            <strong>sur_economics</strong> {abierto || !cortado ? copy : visible}
            {cortado && !abierto ? (
              <>
                {"… "}
                <button type="button" className="se-ig-mas-texto" onClick={() => setAbierto(true)}>
                  más
                </button>
              </>
            ) : null}
          </p>
        </div>
      </div>
    </section>
  );
};

VistaInstagram.propTypes = {
  datos: PropTypes.object.isRequired,
  copy: PropTypes.string.isRequired,
  avatarUrl: PropTypes.string,
};

VistaInstagram.defaultProps = { avatarUrl: null };
