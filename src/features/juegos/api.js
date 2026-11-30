import { userPublicRequest, userRequest } from "../../lib/userApi";

/**
 * El Analista, lo que pide la página `/el-analista` (`ElAnalista.jsx`): el ranking y anotar una
 * carrera. Lo del panel (moderar el ranking) está en `admin/apiDelAnalista.js`.
 */

/** El ranking de El Analista: la mejor carrera de cada cuenta, en la forma que lee el juego. */
export const obtenerRegistro = async (tope = 20) => {
  const datos = await userPublicRequest("/analista/registro", { query: { tope } });
  return Array.isArray(datos) ? datos : [];
};

/**
 * Anota una carrera con la cuenta del lector. `clave` es la de idempotencia: la misma en
 * cada reintento, para que un doble toque o una respuesta perdida no sumen dos veces.
 * Devuelve `{ carrera, registro }`, con el ranking ya actualizado.
 */
export const anotarCarrera = (entrada, clave, version) =>
  userRequest("/analista/carreras", {
    method: "POST",
    json: { ...entrada, version },
    idempotencyKey: clave,
  });
