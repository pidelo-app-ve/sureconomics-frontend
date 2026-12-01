/**
 * Publicar una pieza desde el listado (`AdminPostsList`), sin abrir el editor. Sin lugar
 * no sale: el servidor no lo frena en esta puerta (es también la del bot de Saúl). El
 * botón, en `PublicarDesdeLaLista.jsx`.
 */
import { lugarQueFaltaAlPublicar } from "./editorDePieza/derivadosDeLaPieza";

/**
 * Publica una fila del listado. `d`: `publicar` (la API), `recargar`, `setActionId` y
 * `setActionFeedback` del listado. Sin lugar, dice por qué y no llama.
 */
export const publicarFila = async (fila, d) => {
  const aviso = lugarQueFaltaAlPublicar(fila);
  if (aviso) {
    d.setActionFeedback({ status: "error", message: "", error: new Error(aviso) });
    return;
  }
  const id = String(fila?.id ?? "");
  d.setActionId(id);
  d.setActionFeedback({ status: "idle", message: "", error: null });
  try {
    await d.publicar(id);
    await d.recargar();
    d.setActionFeedback({ status: "success", message: `«${fila?.title || "(sin título)"}» se publicó correctamente.`, error: null });
  } catch (err) {
    d.setActionFeedback({ status: "error", message: "", error: err });
  } finally {
    d.setActionId(null);
  }
};
