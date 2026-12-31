/**
 * Lo que la cuenta del lector le pide al servidor: registro, entrar, el código del correo,
 * el perfil, salir (de aquí o de todas partes), las guías ya vistas y Google.
 */
import { userPublicRequest, userRequest } from "../../lib/userApi";
import { registrarCuenta } from "../analitica";

const pickTokens = (data) => {
  if (!data || typeof data !== "object") return null;
  const root = data.access_token || data.accessToken ? data : data.data ?? data.user ?? data;
  if (!root || typeof root !== "object") return null;
  const access = root.access_token ?? root.accessToken ?? data.access_token ?? data.accessToken;
  const refresh = root.refresh_token ?? root.refreshToken ?? data.refresh_token ?? data.refreshToken;
  if (!access || !refresh) return null;
  return {
    accessToken: access,
    refreshToken: refresh,
    expiresIn: root.expires_in ?? root.expiresIn ?? data.expires_in ?? data.expiresIn,
  };
};

const normalizeProfile = (raw) => {
  if (!raw || typeof raw !== "object") {
    return {
      firstName: "",
      lastName: "",
      email: "",
      isEmailVerified: false,
      age: "",
      sex: "",
      country: "",
      city: "",
      occupation: "",
      phoneNumber: "",
    };
  }
  return {
    id: raw.id ?? null,
    firstName: String(raw.first_name ?? raw.firstName ?? ""),
    lastName: String(raw.last_name ?? raw.lastName ?? ""),
    email: String(raw.email ?? ""),
    isEmailVerified: Boolean(raw.is_email_verified ?? raw.email_verified ?? raw.isEmailVerified),
    age: raw.age != null ? String(raw.age) : "",
    sex: String(raw.sex ?? raw.gender ?? ""),
    country: String(raw.country ?? ""),
    city: String(raw.city ?? ""),
    occupation: String(raw.occupation ?? ""),
    phoneNumber: String(raw.phone_number ?? raw.phoneNumber ?? ""),
    photoId: raw.photo_id ?? null,
    photoUrl: raw.photo_url ?? null,
    // Las guías de bienvenida que ya vio (en el servidor: sobrevive al cierre de sesión).
    recorridosVistos: Array.isArray(raw.recorridos_vistos) ? raw.recorridos_vistos : [],
  };
};

const userFromRegisterPayload = (data) => {
  if (!data || typeof data !== "object") return null;
  const user = data.user ?? data.data?.user;
  if (!user || typeof user !== "object") return null;
  return user;
};

/**
 * @param {{
 *   email: string,
 *   password: string,
 *   firstName: string,
 *   lastName: string,
 *   age: number,
 *   sex: string,
 *   country: string,
 *   city: string,
 *   occupation: string,
 *   phoneNumber: string,
 * }} payload
 */
export const registerUser = async (payload) => {
  const { email, password, firstName, lastName, website = "", turnstile = "" } = payload;

  // Cuatro campos. Los otros seis -- edad, sexo, pais, ciudad, ocupacion y telefono --
  // eran obligatorios en el esquema del servidor y por eso el formulario no se podia
  // acortar; ya son opcionales alli y se piden en el perfil, cuando la persona tiene un
  // motivo para darlos. Ni siquiera se mandan vacios: un `""` guardado es un dato falso
  // que luego hay que distinguir de "no lo dijo".
  const json = {
    email: String(email ?? "").trim(),
    password,
    first_name: String(firstName ?? "").trim(),
    last_name: String(lastName ?? "").trim(),
    // Contra los robots: la trampa y el token de Turnstile (`hooks/useVerificacionHumana`).
    website,
    turnstile,
  };

  const data = await userPublicRequest("/user-auth/register", {
    method: "POST",
    json,
  });
  // Aquí y no en la pantalla, como el alta del boletín: ningún registro se queda sin contar.
  registrarCuenta("correo");
  const userRaw = userFromRegisterPayload(data);
  return {
    data,
    tokens: pickTokens(data),
    user: userRaw ? normalizeProfile(userRaw) : null,
    verification:
      data?.verification ??
      data?.data?.verification ??
      null,
  };
};

export const loginUser = async (email, password) => {
  const data = await userPublicRequest("/user-auth/login", {
    method: "POST",
    json: { email, password },
  });
  return { data, tokens: pickTokens(data) };
};

export const verifyUserEmail = async ({ email, code, password = "" }) => {
  // `password`: la cuenta la pide además del código, para que verificar no abra la
  // cuenta a quien registró el correo de otro (el servidor la exige si la cuenta la tiene).
  const data = await userPublicRequest("/user-auth/verify-email", {
    method: "POST",
    json: password ? { email, code, password } : { email, code },
  });
  return { data, tokens: pickTokens(data) };
};

export const resendVerificationCode = async ({ email, website = "", turnstile = "" }) =>
  userPublicRequest("/user-auth/resend-verification-code", {
    method: "POST",
    json: { email, website, turnstile },
  });

export const fetchMe = async () => {
  const data = await userRequest("/user-auth/me", { method: "GET" });
  return normalizeProfile(data);
};

/** Apunta en el servidor que esta persona ya vio la guía `nombre` (p. ej. «cuenta»). */
export const marcarRecorridoVisto = (nombre) =>
  userRequest(`/user-auth/me/recorridos/${encodeURIComponent(nombre)}`, { method: "PUT", json: {} });

/** «Cerrar sesión en todos los aparatos»: el servidor deja sin valor todos los tokens de
 *  esta cuenta, también los de este aparato. Ver `lib/cerrarTodasLasSesiones.js`. */
export const cerrarTodasLasSesionesRemoto = () =>
  userRequest("/user-auth/logout-all", { method: "POST", json: {} });

export const logoutUserRemote = async () => {
  try {
    await userRequest("/user-auth/logout", { method: "POST", json: {} });
  } catch {
    /* endpoint optional */
  }
};

/**
 * Guarda los datos del perfil.
 *
 * Manda **solo lo que llega** y no el objeto entero: el servidor distingue "no viene el
 * campo" de "viene vacio", y son dos cosas distintas -- lo primero es no tocarlo, lo
 * segundo es borrarlo. Enviar siempre los diez convertiria cualquier guardado parcial en
 * un borrado silencioso del resto.
 */
export const actualizarMiPerfil = async (datos) => {
  const mapa = {
    firstName: "first_name",
    lastName: "last_name",
    age: "age",
    sex: "sex",
    country: "country",
    city: "city",
    occupation: "occupation",
    phoneNumber: "phone_number",
    photoId: "photo_id",
  };
  const json = {};
  for (const [nuestro, suyo] of Object.entries(mapa)) {
    if (datos[nuestro] !== undefined) json[suyo] = datos[nuestro];
  }
  return normalizeProfile(await userRequest("/user-auth/me", { method: "PATCH", json }));
};

/**
 * Si el sitio puede ofrecer «entrar con Google», y con qué Client ID.
 *
 * El Client ID lo sirve la API en vez de venir de una variable del frontend. No es un
 * secreto —el botón lo necesita en el navegador— y tenerlo en un solo sitio evita que
 * las dos configuraciones se separen: el día que cambie, cambia en un lado.
 */
export const googleDisponible = async () => {
  try {
    const d = await userPublicRequest("/user-auth/google/disponible");
    return { disponible: Boolean(d?.disponible), clientId: d?.client_id || null };
  } catch {
    // Que no se pueda preguntar no es un error que mostrar: simplemente no se ofrece.
    return { disponible: false, clientId: null };
  }
};

/**
 * Cambia el token de Google por nuestra propia sesión.
 *
 * Devuelve los tokens sin guardarlos, igual que `loginUser` y por lo mismo: quien los
 * persiste es el contexto, que además recarga el perfil. Guardarlos aquí dejaría dos
 * sitios haciendo el mismo trabajo, y uno de los dos acabaría olvidándose de un paso.
 */
export const entrarConGoogle = async (credential) => {
  const data = await userPublicRequest("/user-auth/google", {
    method: "POST",
    json: { credential },
  });
  // El mismo botón sirve para entrar y para registrarse: solo el servidor sabe cuál fue.
  if (data?.nueva) registrarCuenta("google");
  return { data, tokens: pickTokens(data) };
};
