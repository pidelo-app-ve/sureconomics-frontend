import PropTypes from "prop-types";
import { loQueImpidePublicar } from "./editorDePieza/derivadosDeLaPieza";

/**
 * «Publicar» y «Publicar ya» del listado de piezas (`AdminPostsList`), sin abrir el
 * editor. Sin lugar, o con un titular largo o en mayúsculas, la pieza no sale: lo frena el
 * servidor (`piezas/reglas.py`) y, antes, el panel, igual que en el editor
 * (`loQueImpidePublicar`). Dos veces: el botón se apaga con el porqué, y `publicarFila`
 * (`publicarFila.js`, aparte para que la prueba de pantalla del listado pueda cambiar el
 * botón por uno siempre encendido y siga usando esta) lo vuelve a mirar antes de llamar,
 * por si el botón llega encendido (una fila vieja).
 */

/** El botón, igual en las tarjetas del teléfono y en la tabla; cambia la clase y la etiqueta. */
export const BotonPublicarDeLaLista = ({ fila, busy, onPublicar, className, etiqueta }) => {
  const aviso = loQueImpidePublicar(fila);
  return (
    <button
      type="button"
      className={className}
      disabled={busy || Boolean(aviso)}
      title={aviso || undefined}
      aria-label={etiqueta}
      onClick={() => onPublicar(fila)}
    >
      {busy ? "Publicando…" : fila?.status === "scheduled" ? "Publicar ya" : "Publicar"}
    </button>
  );
};

BotonPublicarDeLaLista.propTypes = {
  fila: PropTypes.object.isRequired,
  busy: PropTypes.bool,
  onPublicar: PropTypes.func.isRequired,
  className: PropTypes.string,
  etiqueta: PropTypes.string,
};
