/**
 * El titular con el que una pieza puede salir (playbook 2027, lámina 28): de 70 caracteres
 * como mucho y en tipo oración, no en mayúsculas sostenidas. Sin React.
 *
 * Es la misma regla que aplica el servidor (`exigir_titular` en `piezas/reglas.py` y
 * `exceso_de_mayusculas` en `titulares/rules/estilo.py`): el servidor es quien manda, y
 * esto existe para decirlo antes de pulsar y apagar el botón con su porqué. Si se cambia
 * allí, se cambia aquí.
 */

/** El titular más largo que se deja publicar. */
export const TITULAR_MAX = 70;
/** Lo que Google enseña entero: lo que se busca es 50-65. */
export const TITULAR_BUENO = 65;
/** El ancho de foto que Google pide para enseñarla en grande (Discover). Se avisa, no frena. */
export const FOTO_ANCHO_BUENO = 1200;

/**
 * Cuántos caracteres tiene un titular, contados como los cuenta el servidor (`len` de
 * Python): un emoji es uno, no los dos que diría `.length`.
 */
export const largoDe = (texto) => [...String(texto ?? "").trim()].length;

export const AVISO_TITULAR_GRITADO =
    "El titular va en mayúsculas: escríbalo en tipo oración (mayúscula solo al inicio, en nombres propios y en siglas).";
export const avisoTitularLargo = (n) =>
    `El titular tiene ${n} caracteres: déjelo en ${TITULAR_MAX} como mucho (Google enseña ${TITULAR_BUENO}).`;

// Las siglas del glosario de la casa (`GLOSARIO` en `estilo.py`): no cuentan como gritar.
const SIGLAS = new Set(["BCV", "BVC", "PDVSA", "FMI", "IMF", "SENIAT", "CEPAL", "ECLAC", "SUDEBAN", "OPEP", "OPEC", "OFAC", "IGTF"]);
const GRITADAS_MIN = 3;
const GRITADAS_PARTE = 0.7;
const GRITADA_LARGA = 6;
const PALABRA = /\p{L}+/gu;
const enMayusculas = (p) => p === p.toUpperCase() && p !== p.toLowerCase();

/**
 * Si un texto va en mayúsculas sostenidas: al menos 3 palabras enteras en mayúscula (de
 * tres letras o más, sin las siglas del glosario), que sean al menos el 70 % de las suyas
 * y con alguna de 6 letras o más. «UCAB, CANTV y SIDOR firman acuerdo» no lo es.
 */
export const vaGritado = (texto) => {
    const palabras = (String(texto ?? "").match(PALABRA) ?? []).filter((p) => p.length >= 3 && !SIGLAS.has(p));
    const gritadas = palabras.filter(enMayusculas);
    return (
        gritadas.length >= GRITADAS_MIN &&
        gritadas.length >= GRITADAS_PARTE * palabras.length &&
        gritadas.some((p) => p.length >= GRITADA_LARGA)
    );
};

const enMinusculas = (p) => p === p.toLowerCase() && p !== p.toUpperCase();
const empiezaEnMayuscula = (p) => enMayusculas(p.slice(0, 1));

/**
 * El titular en tipo oración si va gritado (si no, tal cual): lo que trae el motor de
 * Saúl, arreglado con un toque. Es `a_tipo_oracion` de `estilo.py`: las siglas del
 * glosario se quedan; las demás palabras, como las escribe el propio texto de la pieza
 * (`referencias`: el resumen y el cuerpo, con o sin HTML), así «MADURO» pasa a «Maduro» y
 * «PIB» se queda si el cuerpo lo escribe así. Lo que no sale en ningún sitio, en minúscula.
 */
export const aTipoOracion = (texto, referencias = []) => {
    if (!vaGritado(texto)) return texto;
    const plano = referencias.map((r) => String(r ?? "").replace(/<[^>]*>/g, " ")).join(" ");
    const vistas = plano.match(PALABRA) ?? [];
    const enMinuscula = new Set(vistas.filter(enMinusculas));
    const comoSeEscribe = new Map();
    for (const p of vistas) {
        if (empiezaEnMayuscula(p) && !enMinuscula.has(p.toLowerCase())) comoSeEscribe.set(p.toLowerCase(), p);
    }
    const salida = String(texto).replace(PALABRA, (p) =>
        !enMayusculas(p) || SIGLAS.has(p) ? p : (comoSeEscribe.get(p.toLowerCase()) ?? p.toLowerCase()),
    );
    return salida.replace(/\p{L}/u, (c) => c.toUpperCase());
};

const EN_EL_SITIO = new Set(["published", "scheduled"]);

/**
 * Si guardar (o publicar, con `publicar`) lo frenaría el titular: el aviso si sí, `null`
 * si no. Se pide siempre que la pieza sale o va a salir (publicar, programar, guardar una
 * programada). La manga ancha es solo para la que **ya salió y sigue publicada**: a esa se
 * le pide solo cuando le cambian el titular, y entonces basta con que no vaya gritado y no
 * crezca: el archivo tiene cientos de titulares de 90 caracteres, y pasarlos a tipo
 * oración o quitarles una errata tiene que poder guardarse.
 */
export const titularQueFalla = ({ form, base, publicar = false }) => {
    const titulo = (form?.title ?? "").trim();
    if (!titulo) return null; // de eso avisa «Falta: título»
    const sale = publicar || EN_EL_SITIO.has(form.status);
    if (!sale) return null;
    const yaSalio = base?.status === "published" && (publicar || form.status === "published");
    const antes = (base?.title ?? "").trim();
    if (yaSalio && titulo === antes) return null;
    if (vaGritado(titulo)) return AVISO_TITULAR_GRITADO;
    const n = largoDe(titulo);
    const cabe = n <= TITULAR_MAX || (yaSalio && n <= largoDe(antes));
    return cabe ? null : avisoTitularLargo(n);
};

/** Lo mismo para una fila del listado, al publicarla sin abrir el editor. */
export const titularQueFallaAlPublicar = (pieza) => {
    if (pieza?.status === "published") return null;
    const titulo = (pieza?.title ?? "").trim();
    if (vaGritado(titulo)) return AVISO_TITULAR_GRITADO;
    return largoDe(titulo) > TITULAR_MAX ? avisoTitularLargo(largoDe(titulo)) : null;
};

/** En dos palabras, para la etiqueta del listado: «titular en mayúsculas», «titular largo» o `null`. */
export const etiquetaDelTitular = (pieza) => {
    const aviso = titularQueFallaAlPublicar(pieza);
    return !aviso ? null : aviso === AVISO_TITULAR_GRITADO ? "titular en mayúsculas" : "titular largo";
};
