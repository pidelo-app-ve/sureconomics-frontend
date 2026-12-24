import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { trasLaFoto } from "../../../lib/trasLaFoto";
import { RUTA, datosDeFranja } from "../basico";
import { pedirResumen, resumenYa } from "../resumenDePortada";
import "../niveles.css";
import "./termometroEnCabecera.css";

/** Lo más que espera a la foto de la página antes de pedir el dato. */
const ESPERA_MS = 1200;
/** El tubo del dibujo: dónde acaba por arriba y cuánto mide de 0 a 100. */
const TUBO = { arriba: 4, alto: 15 };

/** Un termómetro de vidrio, lleno hasta `valor` (de 0 a 100). */
const Icono = ({ valor }) => {
  const lleno = (TUBO.alto * valor) / 100;
  return (
    <svg viewBox="0 0 14 30" className="se-termo-cab__icono" aria-hidden="true" focusable="false">
      <path className="se-termo-cab__vidrio" d="M3.75 18.6V4.25a3.25 3.25 0 0 1 6.5 0V18.6a5.5 5.5 0 1 1-6.5 0z" />
      <circle className="se-termo-cab__nivel" cx="7" cy="23" r="3.4" />
      <rect className="se-termo-cab__nivel" x="5.6" y={TUBO.arriba + TUBO.alto - lleno} width="2.8" height={lleno + 2} rx="1.2" />
    </svg>
  );
};

Icono.propTypes = { valor: PropTypes.number.isRequired };

/**
 * El Termómetro en la cabecera del sitio, en todas las páginas: un termómetro lleno hasta el
 * número de hoy, del color de su nivel, y la cifra al lado; el nivel va en el rótulo. Lleva a `/termometro`. Sin publicar, o si
 * el dato no llega, no se pinta.
 */
export const TermometroEnCabecera = () => {
  const { lang } = useIdioma();
  const [resumen, setResumen] = useState(resumenYa);
  useEffect(() => {
    let vivo = true;
    trasLaFoto(ESPERA_MS)
      .then(() => (vivo ? pedirResumen() : null))
      .then((r) => vivo && setResumen(r))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  const d = datosDeFranja(resumen, lang);
  if (!d) return null;
  return (
    <Enlace className="se-termo-cab" to={RUTA} data-nivel={d.nivel} aria-label={d.leido} title={d.leido}>
      <Icono valor={d.valor} />
      <span className="se-termo-cab__numero">{d.numero}</span>
    </Enlace>
  );
};
