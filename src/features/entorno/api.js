/**
 * Lo que el sitio le pide al Termómetro, sin sesión (`/termometro/…`, `queries/publico.py`
 * en el backend). Lo del panel va en `admin/api.js`. Apagado en el panel, el resumen llega
 * vacío (`null`) y las demás dan 404.
 *
 * La primera lectura de cada página ya viene en su HTML (`api/termometro.js`), con la
 * misma forma que devuelve `pedirPagina`.
 */
import { userPublicRequest } from "../../lib/userApi";

const pedir = (que) => userPublicRequest(`/termometro/${que}`);

/** El resumen de hoy, o `null` si el Termómetro no está publicado. */
export const getResumen = async () => {
  const resumen = await pedir("resumen");
  return resumen?.general ? resumen : null;
};

/** La curva desde 2019, para el módulo de la portada. */
export const getHistoria = () => pedir("historia");

/** Lo que necesita cada página: `portada`, `tasa`, `metodologia` o el id de un área. */
export const pedirPagina = async (pagina) => {
  if (pagina === "portada") {
    const [resumen, historia] = await Promise.all([getResumen(), getHistoria()]);
    // Se apagó entre una respuesta y la otra: como si no existiera, no una página a medias.
    if (!resumen) throw Object.assign(new Error("termometro-apagado"), { status: 404 });
    return { resumen, historia };
  }
  if (pagina === "tasa" || pagina === "metodologia") return pedir(pagina);
  return pedir(`areas/${pagina.toLowerCase()}`);
};
