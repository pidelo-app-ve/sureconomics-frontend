import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { tablaDelDia } from "../comparar";
import { fechaCorta } from "../utils";
import { IconoCopiar } from "./Iconos";

/** Copia un texto al portapapeles; si el navegador no deja, con una caja de texto oculta. */
const copiar = async (texto) => {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const caja = document.createElement("textarea");
    caja.value = texto;
    caja.setAttribute("readonly", "");
    caja.style.position = "absolute";
    caja.style.left = "-9999px";
    document.body.appendChild(caja);
    caja.select();
    const hecho = document.execCommand("copy");
    caja.remove();
    return hecho;
  }
};

/**
 * Para comprobar contra el prototipo: «Ver más decimales» (dos en todos los números) y
 * «Copiar números del día», una tabla de texto con el día (dos decimales siempre). Mientras
 * el día no ha llegado del servidor (`dia.pendiente`), copiar espera.
 */
export const Herramientas = ({ dia, decimales, onDecimales }) => {
  const [aviso, setAviso] = useState("");
  useEffect(() => {
    if (!aviso) return undefined;
    const t = window.setTimeout(() => setAviso(""), 2500);
    return () => window.clearTimeout(t);
  }, [aviso]);

  return (
    <div className="se-ent-herramientas" {...ancla("herramientas")}>
      <label className="se-ent-interruptor">
        <input type="checkbox" checked={decimales === 2} onChange={(e) => onDecimales(e.target.checked ? 2 : 1)} />
        <span className="se-ent-interruptor__pista" aria-hidden="true" />
        Ver más decimales
      </label>
      <button
        type="button"
        className="se-ent-boton"
        disabled={!dia || dia.pendiente}
        onClick={async () => setAviso((await copiar(tablaDelDia(dia))) ? `Copiados los números del ${fechaCorta(dia.fecha, true)}` : "No se pudo copiar")}
      >
        <IconoCopiar />
        Copiar números del día
      </button>
      <span className="se-ent-herramientas__aviso" role="status" aria-live="polite">
        {aviso}
      </span>
    </div>
  );
};

Herramientas.propTypes = {
  dia: PropTypes.shape({ fecha: PropTypes.string, pendiente: PropTypes.bool }),
  decimales: PropTypes.number.isRequired,
  onDecimales: PropTypes.func.isRequired,
};
Herramientas.defaultProps = { dia: null };
