/**
 * Baja el reproductor del video de portada (`ReproductorDeVideo`), una vez: la precarga al
 * acercar el ratón y el toque de ▶ comparten la misma petición. Aparte de la fachada para
 * que una prueba pueda hacer que falle, como fallaría sin red o tras un despliegue con la
 * página abierta (el trozo de antes ya no existe).
 */
let pedido = null;

export const cargarReproductor = () => {
  if (!pedido) {
    pedido = import("./ReproductorDeVideo.jsx").catch((err) => {
      pedido = null; // que el próximo toque lo intente otra vez
      throw err;
    });
  }
  return pedido;
};
