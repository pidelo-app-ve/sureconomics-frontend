import { useState } from "react";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { RUTA, datosDeFranja } from "../basico";
import { resumenYa } from "../resumenDePortada";
import "../niveles.css";
import "./franjaDelTermometro.css";

/**
 * El Termómetro junto a la fecha de la portada, donde un diario pone el tiempo: el número de
 * hoy, su nivel, la regla y la Tasa de Riesgo. Toda la franja lleva a `/termometro`.
 *
 * Solo sale si el dato ya está al montar (viene en el HTML, `api/portada.js`, o se leyó
 * antes en esta visita): va encima de la foto, y aparecer después empujaría la página. La
 * misma franja la pinta el servidor (`franjaEnHtml`); si cambia una, cambia la otra.
 */
export const FranjaDelTermometro = () => {
  const { lang } = useIdioma();
  const [resumen] = useState(resumenYa);
  const d = datosDeFranja(resumen, lang);
  if (!d) return null;
  return (
    <Enlace className="se-franja" to={RUTA} data-nivel={d.nivel}>
      <span className="se-franja__que">
        <span className="se-franja__nombre">{d.nombre}</span>
        <span className="se-franja__entrada">{d.entrada}</span>
      </span>
      <span className="se-franja__numero">{d.numero}</span>
      <span className="se-franja__escala">
        <span className="se-franja__nivel">
          <strong>{d.banda}</strong>
          {d.cambio ? <span>{d.cambio}</span> : null}
        </span>
        <span className="se-franja__tubo" style={{ "--valor": d.valor }} aria-hidden="true">
          <span />
        </span>
      </span>
      {d.tasa ? (
        <span className="se-franja__tasa">
          <span className="se-franja__tasa-nombre">{d.tasa.nombre}</span>
          <span className="se-franja__tasa-numero">{d.tasa.numero}</span>
          <span className="se-franja__tasa-puntos">{d.tasa.puntos}</span>
        </span>
      ) : null}
    </Enlace>
  );
};
