/**
 * La foto de la apertura de la portada, pedida desde la cabecera (`<link rel=preload>`)
 * en cuanto se sabe cuál es. Vivía en la primera plana; está aquí porque la piden dos:
 * `hooks/usePieces.js`, al llegar la primera página, y `PrimeraPlana`, que quita las
 * precargas al desmontarse. Así ninguno de los dos importa al otro (ni por la puerta de
 * la portada, que cerraba un ciclo Home → usePieces → puerta → Home).
 *
 * Solo para el navegador: sin `document`, `precargarApertura` no hace nada.
 */
import { elegirApertura, precargaDeLaApertura } from "./apertura";
import { alLlegarLaFoto } from "./trasLaFoto";

const precargadas = new Set();
/** Los `<link rel=preload>` puestos en la cabecera, para quitarlos cuando ya no sirven. */
const enlaces = new Set();

/** Quita las precargas: al llegar la foto ya no hacen nada, y fuera de la portada, menos. */
export const quitarPrecargas = () => {
  enlaces.forEach((enlace) => enlace.remove());
  enlaces.clear();
};

/**
 * La foto de la apertura, pedida en cuanto se sabe cuál es: al llegar la primera página
 * (`usePieces`), y no cuando React llega a pintarla, después de armar la portada entera
 * (en un teléfono lento, un rato que no se ha medido). Con el mismo `srcset` y `sizes`
 * que pinta `CardMedia`, así que el navegador elige la misma talla y la `<img>` la
 * encuentra ya pedida.
 *
 * Sin `href` cuando hay `srcset`, a propósito: un navegador que no entiende
 * `imagesrcset` se salta la precarga entera, en vez de bajar la talla grande y luego otra
 * para la `<img>`. Ante la duda (un short, sin foto) no se precarga nada.
 *
 * El enlace se quita al llegar la foto (`alLlegarLaFoto`) o al salir de la portada
 * (`PrimeraPlana` al desmontarse).
 */
export const precargarApertura = (piezas) => {
  if (typeof document === "undefined") return;
  const precarga = precargaDeLaApertura(elegirApertura(piezas).principal);
  if (!precarga || precargadas.has(precarga.clave)) return;
  precargadas.add(precarga.clave);
  const enlace = document.createElement("link");
  enlace.setAttribute("rel", "preload");
  enlace.setAttribute("as", "image");
  if (precarga.imagesrcset) {
    enlace.setAttribute("imagesrcset", precarga.imagesrcset);
    enlace.setAttribute("imagesizes", precarga.imagesizes);
  } else {
    enlace.setAttribute("href", precarga.href);
  }
  enlace.setAttribute("fetchpriority", "high");
  document.head.appendChild(enlace);
  enlaces.add(enlace);
  alLlegarLaFoto(quitarPrecargas);
};
