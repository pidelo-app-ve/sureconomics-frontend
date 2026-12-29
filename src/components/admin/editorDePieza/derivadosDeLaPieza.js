/**
 * Lo que se deriva del formulario para enseñarlo: cómo va la versión en inglés, qué
 * falta para publicar, el resumen del estado y la lista «Antes de publicar». Sin React.
 */
import { destacadaHastaDe, fechaDeCaracas, palabras, textoPlano } from "./formulario";
import { claseDePieza, tieneEsencial } from "../../../lib/estructuraDePieza";
import {
    FOTO_ANCHO_BUENO,
    TITULAR_BUENO,
    TITULAR_MAX,
    etiquetaDelTitular,
    largoDe,
    titularQueFalla,
    titularQueFallaAlPublicar,
    vaGritado,
} from "./titular";

// Cómo va la versión en inglés. Sale en /en con título y cuerpo; con uno solo es una
// traducción a medias, y la pieza sigue saliendo en español: se dice aquí, no se
// descubre en el sitio.
export const estadoDelIngles = (form) => {
    const hayTituloEn = Boolean(form.title_en.trim());
    const hayCuerpoEn = Boolean(textoPlano(form.content_en));
    return (
        hayTituloEn && hayCuerpoEn
            ? {
                  resumen: form.traduccion_automatica ? "Traducción automática, sin revisar" : "Lista",
                  estado: "ok",
                  aviso: null,
              }
            : hayTituloEn || hayCuerpoEn
              ? {
                    resumen: "A medias",
                    estado: "falta",
                    aviso: hayTituloEn
                        ? "Falta el cuerpo en inglés: hasta que lo tenga, en /en la pieza sale en español."
                        : "Falta el título en inglés: hasta que lo tenga, en /en la pieza sale en español.",
                }
              : { resumen: "Sin versión en inglés", estado: undefined, aviso: null }
    );
};

/** Lo que se le dice a quien intenta publicar o programar una pieza sin lugar. */
export const AVISO_SIN_LUGAR = "Falta el lugar: elija un país o una región.";

const EN_EL_SITIO = new Set(["published", "scheduled"]);
const mismosLugares = (a, b) => JSON.stringify((a ?? []).map(String)) === JSON.stringify((b ?? []).map(String));

/**
 * Si guardar (o publicar, con `publicar`) dejaría la pieza en el sitio sin lugar:
 * `AVISO_SIN_LUGAR` si sí, `null` si no. Cualquier lugar vale: un país, una región, un
 * continente o «Mundo».
 *
 * Es la misma regla que el servidor aplica al tema y, desde el 21-dic-2026, al lugar
 * (`_exigir_tema` y `exigir_lugar` en `piezas/reglas.py`), con su misma excepción; aquí
 * se dice antes de pulsar. Se pide al publicar, al programar y al quitarle los lugares a una que
 * ya está publicada; **no** al corregir una errata de una pieza vieja que se publicó sin
 * lugar, que sigue pudiendo guardarse (el editor se lo señala en «Antes de publicar»).
 *
 * La errata vale solo para una que **ya salió** y sigue publicada (decisión de la
 * revisión del 1-dic-2026): una programada todavía no ha salido, así que sin lugar no se
 * guarda, ni para cambiarle la fecha; y pasar a «Programada» una publicada sin lugar
 * también lo pide. No hay formatos que se libren, como tampoco del tema.
 */
export const lugarQueFalta = ({ form, base, publicar = false }) => {
    if ((form.place_ids ?? []).length) return null;
    if (publicar) return AVISO_SIN_LUGAR;
    if (!EN_EL_SITIO.has(form.status)) return null;
    const errata =
        form.status === "published" && base?.status === "published" && mismosLugares(form.place_ids, base?.place_ids);
    return errata ? null : AVISO_SIN_LUGAR;
};

/**
 * Lo mismo para una pieza tal como la manda el servidor (la fila del listado, con sus
 * `places`), al publicarla sin abrir el editor: `AVISO_SIN_LUGAR` si no tiene lugar,
 * `null` si lo tiene. Ver `PublicarDesdeLaLista.jsx`.
 */
export const lugarQueFaltaAlPublicar = (pieza) =>
    (pieza?.places ?? pieza?.place_ids ?? []).length ? null : AVISO_SIN_LUGAR;

/**
 * Por qué no se puede publicar una fila del listado sin abrirla: el lugar primero y, si lo
 * tiene, el titular (`titular.js`). `null` si puede salir. El servidor pide lo mismo
 * (`piezas/reglas.py`); decirlo aquí ahorra el viaje y apaga el botón con su porqué.
 */
export const loQueImpidePublicar = (pieza) => lugarQueFaltaAlPublicar(pieza) || titularQueFallaAlPublicar(pieza);

/** Lo mismo en dos palabras, para la etiqueta de la fila: «sin lugar», «titular largo»… o `null` (y `null` si ya salió). */
export const etiquetaDeLoQueImpide = (pieza) =>
    pieza?.status === "published" ? null : lugarQueFaltaAlPublicar(pieza) ? "sin lugar" : etiquetaDelTitular(pieza);

/** La fila «Título» de «Antes de publicar». `frena`: el aviso de `titularQueFalla`, si lo hay. */
const filaDelTitulo = (titulo, frena) => {
    const n = largoDe(titulo);
    if (!n) return { nivel: "falta", texto: "Título" };
    if (vaGritado(titulo))
        return {
            nivel: frena ? "falta" : "conviene",
            texto: "Título",
            detalle: " Va en mayúsculas: escríbalo en tipo oración (mayúscula solo al inicio, en nombres propios y en siglas).",
        };
    if (n > TITULAR_MAX)
        return {
            nivel: frena ? "falta" : "conviene",
            texto: "Título",
            detalle: ` ${n} caracteres: con más de ${TITULAR_MAX} no se puede publicar. Google enseña ${TITULAR_BUENO}.`,
        };
    if (n > TITULAR_BUENO)
        return { nivel: "conviene", texto: "Título", detalle: ` ${n} caracteres: Google corta lo que pasa de ${TITULAR_BUENO}.` };
    return { nivel: "bien", texto: "Título", detalle: ` ${n} caracteres` };
};

/** La fila «Foto»: si no hay, conviene; si mide menos de lo que Google pide para enseñarla en grande, también. */
const filaDeLaFoto = (tieneImagen, ancho) =>
    !tieneImagen
        ? { nivel: "conviene", texto: "Foto" }
        : ancho && ancho < FOTO_ANCHO_BUENO
          ? {
                nivel: "conviene",
                texto: "Foto",
                detalle: ` Mide ${ancho} px de ancho: con menos de ${FOTO_ANCHO_BUENO}, Google no la enseña en grande.`,
            }
          : { nivel: "bien", texto: "Foto" };

/**
 * La fila «Inglés»: solo si la pieza tiene versión en inglés. Una traducción automática
 * sin revisar sale en /en con `noindex` (Google no la enseña, playbook 2027, lámina 5):
 * se dice aquí para que no se quede así por descuido. No frena publicar.
 */
const filaDelIngles = (form) => {
    const ingles = estadoDelIngles(form);
    if (!ingles.estado) return null;
    if (ingles.aviso) return { nivel: "conviene", texto: "Inglés", detalle: ` ${ingles.aviso}` };
    return form.traduccion_automatica
        ? {
              nivel: "conviene",
              texto: "Inglés",
              detalle:
                  " Traducción automática sin revisar: no sale en Google hasta que alguien la lea y marque «Ya revisé la traducción automática».",
          }
        : { nivel: "bien", texto: "Inglés", detalle: " Revisada: sale en Google en /en." };
};

/** La fila «Texto»: cuántas palabras lleva y qué clase de pieza es, con las que le tocan (playbook 2027, lámina 18). */
const filaDelTexto = (form, nPalabras, sinTexto) => {
    if (!nPalabras) return { nivel: sinTexto ? "falta" : "conviene", texto: "Texto" };
    const clase = claseDePieza(form.format, nPalabras);
    const detalle = ` ${nPalabras} palabras · ${Math.max(1, Math.round(nPalabras / 200))} min de lectura`;
    if (!clase || clase.clase === "D") return { nivel: "bien", texto: "Texto", detalle };
    const corta = nPalabras < clase.minimo;
    const rango = `${clase.nombre} (clase ${clase.clase}): de ${clase.minimo} a ${clase.maximo} palabras`;
    return { nivel: corta || nPalabras > clase.maximo ? "conviene" : "bien", texto: "Texto", detalle: `${detalle}. ${rango}.` };
};

/** La fila «Lo esencial»: en las noticias y los artículos, para que Google y las IA la citen. No frena publicar. */
const filaDelEsencial = (form, nPalabras) =>
    !nPalabras || !["noticia", "articulo"].includes(form.format)
        ? null
        : tieneEsencial(form.content)
          ? { nivel: "bien", texto: "Lo esencial" }
          : { nivel: "conviene", texto: "Lo esencial", detalle: " Tres puntos con cifras al principio: los pone «Ajustar a la guía»." };

/** Lo que se le dice a quien intenta publicar una pieza de la IA que nadie ha leído. */
export const AVISO_IA_SIN_REVISAR = "La escribió la IA: léala y marque «Revisé el texto» antes de publicarla.";

/**
 * Si publicar (o guardar con estado de publicada o programada) lo frenaría la revisión de
 * lo que escribió la IA: el aviso si sí, `null` si no. Es la regla del servidor
 * (`exigir_revision` en `app/domains/revision`): solo la primera vez que sale; a la que
 * ya salió no se le pide al corregir una errata. ``ia``: `{con_ia, revisada}` o `null`.
 */
export const iaQueFalla = ({ form, base, ia, publicar = false }) => {
    if (!ia?.con_ia || ia.revisada) return null;
    const sale = publicar || EN_EL_SITIO.has(form?.status);
    const yaSalio = EN_EL_SITIO.has(base?.status);
    return sale && !yaSalio ? AVISO_IA_SIN_REVISAR : null;
};

/** La fila «Revisión»: solo en lo que escribió la IA. */
const filaDeLaRevision = (ia, yaSalio) =>
    !ia?.con_ia
        ? null
        : ia.revisada
          ? { nivel: "bien", texto: "Revisión", detalle: ` La escribió la IA y la revisó ${ia.revisada_por || "la redacción"}.` }
          : { nivel: yaSalio ? "conviene" : "falta", texto: "Revisión", detalle: ` ${AVISO_IA_SIN_REVISAR}` };

/** Lo que el editor enseña sobre la pieza: faltas, resumen del estado y la comprobación. */
export const estadoDeLaPieza = ({ form, base, requiredMedia, canPublish, programada, legacyImage, topics, placeGroups, imagen, ia }) => {
    /** Whether publishing would be refused for a missing file, said before trying. */
    const missingMedia =
        (requiredMedia === "video" && !form.video_asset_id) ||
        (requiredMedia === "document" && !form.document_asset_id) ||
        (requiredMedia === "audio" && !form.audio_asset_id);

    const nombresDe = (ids, lista) => {
        const porId = new Map(lista.map((x) => [String(x.id), x.name]));
        return (ids ?? []).map((i) => porId.get(String(i))).filter(Boolean);
    };
    const temasElegidos = nombresDe(form.topic_ids, topics ?? []);
    const lugaresElegidos = nombresDe(
        form.place_ids,
        (placeGroups ?? []).flatMap((g) => g.children ?? []),
    );
    const nPalabras = palabras(form.content);
    const nFuentes = (form.sources ?? []).filter((f) => (f.name ?? "").trim()).length;
    // La portada: a quien puede publicar, o a cualquiera si la pieza ya está fijada,
    // para que al menos lo vea y pueda soltarla. Decidir qué abre el sitio es del
    // mismo rango que decidir qué se publica.
    const muestraPortada = canPublish || form.portada;
    const faltaFechaDePortada = form.portada && form.portada_durante === "fecha" && !form.portada_hasta;
    // El «hasta» que se va a mandar, para decirlo antes de guardar. Con horas se cuenta
    // desde ahora, así que el texto es una estimación por unos segundos, no una promesa.
    const portadaHastaIso = form.portada ? destacadaHastaDe(form) : null;
    const resumenDeEstado = [
        form.status === "published"
            ? "Publicado"
            : programada
              ? `Programado · ${fechaDeCaracas(form.published_at) || "falta la fecha"}`
              : "Borrador",
        form.portada ? "Abre la portada" : null,
    ]
        .filter(Boolean)
        .join(" · ");
    // Lo que impediría publicar, dicho en la barra fija de abajo antes de intentarlo.
    const sinTema = !(form.topic_ids ?? []).length;
    // Y el lugar, igual que el tema (ver `lugarQueFalta`).
    const sinLugar = !(form.place_ids ?? []).length;
    // El texto solo se pide donde la pieza ES el texto: una entrevista o un podcast son su video o su audio.
    const sinTexto = requiredMedia === "none" && !nPalabras;
    // El titular: lo que frena publicar (o guardar, si ya está en el sitio y se lo cambian).
    const titulo = form.title.trim();
    const yaSalio = form.status === "published" && base?.status === "published";
    const titularFrena = titularQueFalla({ form, base, publicar: !yaSalio });
    const faltas = [
        !titulo ? "título" : null,
        titularFrena ? (vaGritado(titulo) ? "titular sin mayúsculas" : `titular de ${TITULAR_MAX} caracteres o menos`) : null,
        sinTexto ? "texto" : null,
        sinTema ? "tema" : null,
        sinLugar ? "lugar" : null,
        missingMedia
            ? requiredMedia === "video"
                ? "video"
                : requiredMedia === "audio"
                  ? "audio"
                  : "documento"
            : null,
        programada && !form.published_at ? "fecha" : null,
        faltaFechaDePortada ? "hasta cuándo abre la portada" : null,
        iaQueFalla({ form, base, ia, publicar: !EN_EL_SITIO.has(base?.status) }) ? "revisar el texto de la IA" : null,
    ].filter(Boolean);

    // «Antes de publicar»: lo que bloquea, lo que conviene y lo que ya está, de un vistazo.
    const tieneImagen = Boolean(form.image_asset_id || legacyImage);
    const chequeo = [
        filaDelTitulo(titulo, titularFrena),
        filaDelTexto(form, nPalabras, sinTexto),
        filaDelEsencial(form, nPalabras),
        missingMedia || requiredMedia !== "none"
            ? {
                  nivel: missingMedia ? "falta" : "bien",
                  texto: requiredMedia === "video" ? "Video" : requiredMedia === "audio" ? "Audio" : "Documento",
              }
            : null,
        sinTema
            ? { nivel: "falta", texto: "Tema", detalle: " Sin tema no se puede publicar." }
            : { nivel: "bien", texto: "Tema", detalle: ` ${temasElegidos.join(", ")}` },
        sinLugar
            ? { nivel: "falta", texto: "Lugar", detalle: ` ${AVISO_SIN_LUGAR}` }
            : { nivel: "bien", texto: "Lugar", detalle: ` ${lugaresElegidos.join(", ")}` },
        filaDeLaFoto(tieneImagen, imagen?.width),
        { nivel: nFuentes ? "bien" : "conviene", texto: "Fuente" },
        filaDelIngles(form),
        filaDeLaRevision(ia, EN_EL_SITIO.has(base?.status)),
    ].filter(Boolean);

    return {
        missingMedia,
        temasElegidos,
        lugaresElegidos,
        nPalabras,
        nFuentes,
        muestraPortada,
        faltaFechaDePortada,
        portadaHastaIso,
        resumenDeEstado,
        faltas,
        chequeo,
        // Lo que apaga «Guardar»/«Programar» y «Publicar», con su porqué (`BotonesDeLaPieza`).
        bloqueos: {
            guardar: lugarQueFalta({ form, base }) || titularQueFalla({ form, base }) || iaQueFalla({ form, base, ia }),
            publicar:
                lugarQueFalta({ form, base, publicar: true }) ||
                titularQueFalla({ form, base, publicar: true }) ||
                iaQueFalla({ form, base, ia, publicar: true }),
        },
    };
};
